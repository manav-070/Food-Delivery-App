import { createHash } from 'node:crypto'

const lookupCache = new Map()
const inFlightLookups = new Map()
const CACHE_DURATION_MS = 24 * 60 * 60 * 1000
const FAILED_LOOKUP_CACHE_MS = 5 * 60 * 1000
const MIN_REQUEST_INTERVAL_MS = 1000
const REQUEST_TIMEOUT_MS = 10000
const MAX_LOGGED_RESPONSE_LENGTH = 512
const NOMINATIM_USER_AGENT = 'BingoFoodDelivery/1.0 (+https://github.com/manav-070/Food-Delivery-App)'
const NOMINATIM_REFERER = 'https://food-delivery-app-tawny-eight.vercel.app/'

let nextRequestAt = 0
let retryNotBefore = 0
let requestQueue = Promise.resolve()

class GeocodingError extends Error {
    constructor(status, message, retryAfterAt = 0) {
        super(message)
        this.status = status
        this.retryAfterAt = retryAfterAt
    }
}

const isRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value)

const createCacheKey = value => createHash('sha256').update(value).digest('hex')

const parseCoordinate = value => {
    if (typeof value === 'number') return value
    if (typeof value === 'string' && value.trim() !== '') return Number(value)
    return NaN
}

const parseRetryAfter = (value, now = Date.now()) => {
    if (!value) return 0

    const seconds = Number(value)
    if (Number.isFinite(seconds) && seconds >= 0) {
        return now + seconds * 1000
    }

    const timestamp = Date.parse(value)
    return Number.isFinite(timestamp) ? Math.max(now, timestamp) : 0
}

const getSafeHeaders = headers => {
    const safeHeaders = {}
    for (const name of ['content-type', 'retry-after', 'server', 'date', 'via', 'x-request-id', 'cf-ray', 'cf-mitigated']) {
        const value = headers.get(name)
        if (value) safeHeaders[name] = value.slice(0, 200)
    }
    return safeHeaders
}

const sanitizeBodySnippet = (body, sensitiveValues = []) => {
    let sanitized = body
    for (const value of sensitiveValues) {
        sanitized = sanitized.split(String(value)).join('[redacted]')
    }

    return sanitized
        .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, MAX_LOGGED_RESPONSE_LENGTH)
}

const requestNominatim = url => {
    const request = requestQueue.then(async () => {
        if (Date.now() < retryNotBefore) {
            throw new GeocodingError(503, 'Location lookup is temporarily unavailable.', retryNotBefore)
        }

        const delay = Math.max(0, nextRequestAt - Date.now())
        if (delay > 0) {
            await new Promise(resolve => setTimeout(resolve, delay))
        }

        if (Date.now() < retryNotBefore) {
            throw new GeocodingError(503, 'Location lookup is temporarily unavailable.', retryNotBefore)
        }

        nextRequestAt = Date.now() + MIN_REQUEST_INTERVAL_MS

        const response = await fetch(url, {
            headers: {
                'User-Agent': NOMINATIM_USER_AGENT,
                'Referer': NOMINATIM_REFERER,
                'Accept': 'application/json',
                'Accept-Language': 'en'
            },
            signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS)
        })

        const retryAfterAt = parseRetryAfter(response.headers.get('retry-after'))
        if (retryAfterAt > Date.now()) {
            retryNotBefore = Math.max(retryNotBefore, retryAfterAt)
        }

        let body
        try {
            body = await response.text()
        } catch (error) {
            if (!response.ok) {
                console.error('Could not read the Nominatim error response body.', {
                    status: response.status,
                    headers: getSafeHeaders(response.headers),
                    name: error instanceof Error ? error.name : 'UnknownError'
                })
            }
            throw error
        }
        return { response, body, retryAfterAt }
    })

    requestQueue = request.catch(() => {})
    return request
}

const getNominatimJson = async (url, sensitiveValues) => {
    const { response, body, retryAfterAt } = await requestNominatim(url)
    if (!response.ok) {
        console.error('Nominatim returned an unsuccessful response.', {
            status: response.status,
            headers: getSafeHeaders(response.headers),
            body: sanitizeBodySnippet(body, sensitiveValues)
        })
        const status = response.status === 429 ? 503 : 502
        const message = response.status === 429
            ? 'Location lookup is temporarily busy. Please try again later.'
            : 'The location service could not resolve this request.'
        throw new GeocodingError(status, message, retryAfterAt)
    }

    try {
        return JSON.parse(body)
    } catch (error) {
        console.error('Nominatim returned invalid JSON.', {
            name: error instanceof Error ? error.name : 'UnknownError',
            body: sanitizeBodySnippet(body, sensitiveValues)
        })
        throw new GeocodingError(502, 'The location service returned an invalid response.', retryAfterAt)
    }
}

const throwForErrorPayload = (data, sensitiveValues) => {
    if (isRecord(data) && typeof data.error === 'string' && data.error) {
        console.error('Nominatim returned an error payload.', {
            message: sanitizeBodySnippet(data.error, sensitiveValues)
        })
        throw new GeocodingError(502, 'The location service could not resolve this request.')
    }
}

const cacheEntry = (key, entry) => {
    lookupCache.set(key, entry)
    if (lookupCache.size > 1000) {
        lookupCache.delete(lookupCache.keys().next().value)
    }
    return entry
}

const getCachedLookup = async (key, retry, loadLookup) => {
    const cached = lookupCache.get(key)
    if (cached && cached.expiresAt > Date.now() &&
        !(retry && ['error', 'notFound', 'reverseNoCity'].includes(cached.kind))) {
        return cached
    }
    if (cached) lookupCache.delete(key)

    const pending = inFlightLookups.get(key)
    if (pending) return pending

    const lookup = (async () => {
        try {
            const result = await loadLookup()
            return cacheEntry(key, {
                ...result,
                expiresAt: Date.now() + CACHE_DURATION_MS
            })
        } catch (error) {
            const errorName = error instanceof Error ? error.name : 'UnknownError'
            let failure

            if (error instanceof GeocodingError) {
                failure = error
            } else if (errorName === 'TimeoutError' || errorName === 'AbortError') {
                console.error('Nominatim request timed out.')
                failure = new GeocodingError(504, 'The location service took too long to respond.')
            } else {
                console.error('Nominatim request failed.', {
                    name: errorName,
                    code: error?.cause?.code
                })
                failure = new GeocodingError(502, 'Could not resolve this location.')
            }

            return cacheEntry(key, {
                kind: 'error',
                status: failure.status,
                message: failure.message,
                retryAfterAt: failure.retryAfterAt,
                expiresAt: Math.max(Date.now() + FAILED_LOOKUP_CACHE_MS, failure.retryAfterAt)
            })
        }
    })()

    inFlightLookups.set(key, lookup)
    try {
        return await lookup
    } finally {
        if (inFlightLookups.get(key) === lookup) {
            inFlightLookups.delete(key)
        }
    }
}

const respondWithLookup = (res, result) => {
    if (result.kind === 'error') {
        if (result.retryAfterAt > Date.now()) {
            res.set('Retry-After', String(Math.ceil((result.retryAfterAt - Date.now()) / 1000)))
        }
        return res.status(result.status).json({ message: result.message })
    }
    if (result.kind === 'notFound') {
        return res.status(404).json({ message: 'No matching location was found.' })
    }
    return res.status(200).json(result.response)
}

export const getCityFromCoordinates = async (req, res) => {
    const latitude = parseCoordinate(req.body?.latitude)
    const longitude = parseCoordinate(req.body?.longitude)

    if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90 ||
        !Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
        return res.status(400).json({ message: 'Valid latitude and longitude are required.' })
    }

    const cacheKey = `reverse:${createCacheKey(`${latitude.toFixed(3)},${longitude.toFixed(3)}`)}`
    const result = await getCachedLookup(cacheKey, req.body?.retry === true, async () => {
        const params = new URLSearchParams({
            format: 'jsonv2',
            lat: String(latitude),
            lon: String(longitude),
            zoom: '10',
            addressdetails: '1'
        })
        const data = await getNominatimJson(
            `https://nominatim.openstreetmap.org/reverse?${params}`,
            [latitude, longitude]
        )

        throwForErrorPayload(data, [latitude, longitude])
        if (!isRecord(data) || !isRecord(data.address)) {
            console.error('Nominatim returned an unexpected reverse geocoding response.', {
                body: sanitizeBodySnippet(JSON.stringify(data), [latitude, longitude])
            })
            throw new GeocodingError(502, 'The location service returned an invalid response.')
        }

        const address = data.address
        const cityValue = address.city || address.town || address.village || address.municipality || address.hamlet
        const city = typeof cityValue === 'string' ? cityValue.trim() : null
        const checkoutAddress = {}
        for (const field of [
            'house_number', 'flat', 'building', 'road', 'suburb',
            'neighbourhood', 'city', 'town', 'village', 'municipality', 'state'
        ]) {
            if (typeof address[field] === 'string') checkoutAddress[field] = address[field]
        }

        return {
            kind: city ? 'city' : 'reverseNoCity',
            response: { city, address: checkoutAddress }
        }
    })

    return respondWithLookup(res, result)
}

export const getCoordinatesFromAddress = async (req, res) => {
    const query = typeof req.body?.query === 'string' ? req.body.query.trim() : ''
    if (query.length < 2 || query.length > 250) {
        return res.status(400).json({ message: 'A valid address query is required.' })
    }

    const normalizedQuery = query.toLowerCase().replace(/\s+/g, ' ')
    const cacheKey = `search:${createCacheKey(normalizedQuery)}`
    const result = await getCachedLookup(cacheKey, req.body?.retry === true, async () => {
        const params = new URLSearchParams({
            format: 'jsonv2',
            q: query,
            limit: '1'
        })
        const data = await getNominatimJson(
            `https://nominatim.openstreetmap.org/search?${params}`,
            [query]
        )

        throwForErrorPayload(data, [query])
        if (!Array.isArray(data)) {
            console.error('Nominatim returned an unexpected search response.', {
                body: sanitizeBodySnippet(JSON.stringify(data), [query])
            })
            throw new GeocodingError(502, 'The location service returned an invalid response.')
        }
        if (data.length === 0) {
            return { kind: 'notFound', response: { coordinates: null } }
        }

        const latitude = parseCoordinate(data[0]?.lat)
        const longitude = parseCoordinate(data[0]?.lon)
        if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90 ||
            !Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
            throw new GeocodingError(502, 'The location service returned invalid coordinates.')
        }

        return { kind: 'coordinates', response: { coordinates: [latitude, longitude] } }
    })

    return respondWithLookup(res, result)
}
