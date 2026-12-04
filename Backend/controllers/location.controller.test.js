import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import { getCityFromCoordinates, getCoordinatesFromAddress } from './location.controller.js'

const originalFetch = globalThis.fetch
const originalConsoleError = console.error
const originalConsoleWarn = console.warn
const RETRY_DELAY_MS = 1100

afterEach(() => {
    globalThis.fetch = originalFetch
    console.error = originalConsoleError
    console.warn = originalConsoleWarn
})

const invokeController = async (body, handler = getCityFromCoordinates) => {
    const response = {
        statusCode: 200,
        body: null,
        headers: {},
        status(statusCode) {
            this.statusCode = statusCode
            return this
        },
        set(name, value) {
            this.headers[name.toLowerCase()] = value
            return this
        },
        json(body) {
            this.body = body
            return this
        }
    }

    await handler({ body }, response)
    return response
}

test('rejects missing or invalid coordinates before contacting Nominatim', async () => {
    globalThis.fetch = async () => {
        throw new Error('Fetch must not be called for invalid coordinates.')
    }

    const response = await invokeController({ latitude: '', longitude: 0 })

    assert.equal(response.statusCode, 400)
    assert.match(response.body.message, /latitude and longitude/)
})

test('requests JSON from Nominatim and returns a city', async () => {
    let requestCount = 0
    globalThis.fetch = async (url, options) => {
        requestCount += 1
        const requestUrl = new URL(url)
        assert.equal(requestUrl.origin, 'https://nominatim.openstreetmap.org')
        assert.equal(requestUrl.pathname, '/reverse')
        assert.equal(requestUrl.searchParams.get('format'), 'jsonv2')
        assert.equal(requestUrl.searchParams.get('lat'), '11.1122')
        assert.equal(requestUrl.searchParams.get('lon'), '-22.2233')
        assert.match(options.headers['User-Agent'], /^BingoFoodDelivery\/1\.0/)
        assert.match(options.headers.Referer, /^https:\/\/food-delivery-app-tawny-eight\.vercel\.app\//)
        assert.equal(options.headers.Accept, 'application/json')
        assert.ok(options.signal)

        return new Response(JSON.stringify({ address: { town: 'Testville' } }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' }
        })
    }

    const body = { latitude: 11.1122, longitude: -22.2233 }
    const response = await invokeController(body)
    const cachedResponse = await invokeController(body)

    assert.equal(response.statusCode, 200)
    assert.deepEqual(response.body, { city: 'Testville', address: { town: 'Testville' } })
    assert.equal(cachedResponse.statusCode, 200)
    assert.deepEqual(cachedResponse.body, { city: 'Testville', address: { town: 'Testville' } })
    assert.equal(requestCount, 1)
})

test('proxies and caches address searches through the shared Nominatim client', async () => {
    let requestCount = 0
    globalThis.fetch = async url => {
        requestCount += 1
        const requestUrl = new URL(url)
        assert.equal(requestUrl.pathname, '/search')
        assert.equal(requestUrl.searchParams.get('format'), 'jsonv2')
        assert.equal(requestUrl.searchParams.get('q'), 'Example Place, Region')
        assert.equal(requestUrl.searchParams.get('limit'), '1')
        return new Response(JSON.stringify([{ lat: '1.25', lon: '-2.5' }]), {
            status: 200,
            headers: { 'Content-Type': 'application/json' }
        })
    }

    const first = await invokeController(
        { query: '  Example Place, Region  ' },
        getCoordinatesFromAddress
    )
    const cached = await invokeController(
        { query: 'example place, region' },
        getCoordinatesFromAddress
    )

    assert.deepEqual(first.body, { coordinates: [1.25, -2.5] })
    assert.deepEqual(cached.body, { coordinates: [1.25, -2.5] })
    assert.equal(requestCount, 1)
})

test('returns not-found for an address search with no coordinates', async () => {
    globalThis.fetch = async () => new Response('[]', {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
    })

    const response = await invokeController(
        { query: 'Unmatched Test Address' },
        getCoordinatesFromAddress
    )

    assert.equal(response.statusCode, 404)
    assert.match(response.body.message, /No matching location/)
})

test('coalesces concurrent requests for the same coordinates', async () => {
    let requestCount = 0
    let resolveFetch
    let signalFetchStarted
    const fetchStarted = new Promise(resolve => {
        signalFetchStarted = resolve
    })
    globalThis.fetch = () => {
        requestCount += 1
        signalFetchStarted()
        return new Promise(resolve => {
            resolveFetch = resolve
        })
    }

    const body = { latitude: 12.1212, longitude: -23.2323 }
    const first = invokeController(body)
    const second = invokeController(body)
    await fetchStarted
    resolveFetch(new Response(JSON.stringify({ address: { city: 'Sharedville' } }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
    }))
    const responses = await Promise.all([first, second])

    assert.equal(requestCount, 1)
    assert.deepEqual(responses.map(response => response.body.city), ['Sharedville', 'Sharedville'])
})

test('limits requests for different coordinates to one per second', async () => {
    const requestTimes = []
    globalThis.fetch = async url => {
        requestTimes.push(Date.now())
        if (new URL(url).pathname === '/reverse') {
            return new Response(JSON.stringify({ address: { city: 'Throttledville' } }), {
                status: 200,
                headers: { 'Content-Type': 'application/json' }
            })
        }
        return new Response(JSON.stringify([{ lat: '2', lon: '3' }]), {
            status: 200,
            headers: { 'Content-Type': 'application/json' }
        })
    }

    await invokeController({ latitude: 12.3434, longitude: -23.4545 })
    await invokeController({ query: 'Another Example Place' }, getCoordinatesFromAddress)

    assert.equal(requestTimes.length, 2)
    assert.ok(requestTimes[1] - requestTimes[0] >= 950)
})

test('reports HTTP 629 with safe response evidence and honors Retry-After', async () => {
    let requestCount = 0
    const logs = []
    globalThis.fetch = async () => {
        requestCount += 1
        return {
            status: 629,
            ok: false,
            headers: new Headers({
                'Content-Type': 'text/plain',
                'Retry-After': '1',
                'X-Request-Id': 'test-request-id'
            }),
            text: async () => 'upstream diagnostic for 13.3333,-24.4444'
        }
    }
    console.error = (...args) => logs.push(args)

    const body = { latitude: 13.3333, longitude: -24.4444 }
    const response = await invokeController(body)
    const cachedResponse = await invokeController(body)
    const explicitRetry = await invokeController({ ...body, retry: true })
    const logText = JSON.stringify(logs)

    assert.equal(response.statusCode, 502)
    assert.equal(response.headers['retry-after'], '1')
    assert.equal(cachedResponse.statusCode, 502)
    assert.equal(explicitRetry.statusCode, 503)
    assert.equal(requestCount, 1)
    assert.match(logText, /629/)
    assert.match(logText, /test-request-id/)
    assert.match(logText, /upstream diagnostic/)
    assert.doesNotMatch(logText, /13\.3333|-24\.4444/)

    await new Promise(resolve => setTimeout(resolve, RETRY_DELAY_MS))
})

test('maps HTTP 429 to temporary unavailability', async () => {
    let requestCount = 0
    globalThis.fetch = async () => {
        requestCount += 1
        return new Response('{}', { status: 429, headers: { 'Retry-After': '0' } })
    }

    const response = await invokeController({ latitude: 14.1414, longitude: -25.2525 })

    assert.equal(requestCount, 1)
    assert.equal(response.statusCode, 503)
})

test('reports upstream timeouts as gateway timeouts', async () => {
    globalThis.fetch = async () => {
        throw new DOMException('The operation timed out', 'TimeoutError')
    }
    console.error = () => {}

    const response = await invokeController({ latitude: 15.1515, longitude: -26.2626 })

    assert.equal(response.statusCode, 504)
})

test('rejects malformed Nominatim JSON as an upstream error', async () => {
    globalThis.fetch = async () => new Response('not json', { status: 200 })
    console.error = () => {}

    const response = await invokeController({ latitude: 16.1616, longitude: -27.2727 })

    assert.equal(response.statusCode, 502)
    assert.match(response.body.message, /invalid response/)
})

test('handles Nominatim JSON error payloads as upstream failures', async () => {
    globalThis.fetch = async () => new Response(JSON.stringify({ error: 'Unable to geocode' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
    })
    console.error = () => {}

    const response = await invokeController({ latitude: 17.1717, longitude: -28.2828 })

    assert.equal(response.statusCode, 502)
    assert.match(response.body.message, /location service could not resolve/)
})
