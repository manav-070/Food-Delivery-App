import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import { getCityFromCoordinates } from './location.controller.js'

const originalFetch = globalThis.fetch
const originalConsoleError = console.error
const originalConsoleWarn = console.warn

afterEach(() => {
    globalThis.fetch = originalFetch
    console.error = originalConsoleError
    console.warn = originalConsoleWarn
})

const invokeController = async body => {
    const response = {
        statusCode: 200,
        body: null,
        status(statusCode) {
            this.statusCode = statusCode
            return this
        },
        json(body) {
            this.body = body
            return this
        }
    }

    await getCityFromCoordinates({ body }, response)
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
    globalThis.fetch = async (url, options) => {
        const requestUrl = new URL(url)
        assert.equal(requestUrl.origin, 'https://nominatim.openstreetmap.org')
        assert.equal(requestUrl.pathname, '/reverse')
        assert.equal(requestUrl.searchParams.get('format'), 'jsonv2')
        assert.equal(requestUrl.searchParams.get('lat'), '1.2345')
        assert.equal(requestUrl.searchParams.get('lon'), '-2.3456')
        assert.match(options.headers['User-Agent'], /^Food-Delivery-App\/1\.0/)
        assert.equal(options.headers.Accept, 'application/json')
        assert.ok(options.signal)

        return new Response(JSON.stringify({ address: { town: 'Testville' } }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' }
        })
    }

    const response = await invokeController({ latitude: 1.2345, longitude: -2.3456 })

    assert.equal(response.statusCode, 200)
    assert.deepEqual(response.body, { city: 'Testville' })
})

test('reports Nominatim rate limiting as temporary unavailability without retrying', async () => {
    let requestCount = 0
    globalThis.fetch = async () => {
        requestCount += 1
        return new Response('{}', { status: 429, headers: { 'Retry-After': '60' } })
    }
    console.warn = () => {}

    const response = await invokeController({ latitude: 2, longitude: 3 })

    assert.equal(requestCount, 1)
    assert.equal(response.statusCode, 503)
})

test('reports upstream timeouts as gateway timeouts', async () => {
    globalThis.fetch = async () => {
        throw new DOMException('The operation timed out', 'TimeoutError')
    }
    console.error = () => {}

    const response = await invokeController({ latitude: 4, longitude: 5 })

    assert.equal(response.statusCode, 504)
})

test('rejects malformed Nominatim JSON as an upstream error', async () => {
    globalThis.fetch = async () => new Response('not json', { status: 200 })
    console.error = () => {}

    const response = await invokeController({ latitude: 6, longitude: 7 })

    assert.equal(response.statusCode, 502)
    assert.match(response.body.message, /invalid response/)
})
