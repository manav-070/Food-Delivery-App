const cityCache = new Map()
const CACHE_DURATION_MS = 24 * 60 * 60 * 1000
const MIN_REQUEST_INTERVAL_MS = 1000
const REQUEST_TIMEOUT_MS = 10000

let lastRequestAt = 0
let requestQueue = Promise.resolve()

const isRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value)

const parseCoordinate = value => {
    if (typeof value === 'number') return value
    if (typeof value === 'string' && value.trim() !== '') return Number(value)
    return NaN
}

const requestNominatim = (url) => {
    const request = requestQueue.then(async () => {
        const delay = Math.max(0, MIN_REQUEST_INTERVAL_MS - (Date.now() - lastRequestAt))
        if (delay > 0) {
            await new Promise(resolve => setTimeout(resolve, delay))
        }

        lastRequestAt = Date.now()
        return fetch(url, {
            headers: {
                'User-Agent': 'Food-Delivery-App/1.0 (https://github.com/manav-070/Food-Delivery-App)',
                'Accept': 'application/json',
                'Accept-Language': 'en'
            },
            signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS)
        })
    })

    requestQueue = request.catch(() => {})
    return request
}

export const getCityFromCoordinates = async (req, res) => {
    const latitude = parseCoordinate(req.body?.latitude)
    const longitude = parseCoordinate(req.body?.longitude)

    if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90 ||
        !Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
        return res.status(400).json({ message: 'Valid latitude and longitude are required.' })
    }

    const cacheKey = `${latitude.toFixed(3)},${longitude.toFixed(3)}`
    const cachedCity = cityCache.get(cacheKey)
    if (cachedCity && cachedCity.expiresAt > Date.now()) {
        return res.status(200).json({ city: cachedCity.city })
    }
    if (cachedCity) cityCache.delete(cacheKey)

    try {
        const params = new URLSearchParams({
            format: 'jsonv2',
            lat: String(latitude),
            lon: String(longitude),
            zoom: '10',
            addressdetails: '1'
        })
        const response = await requestNominatim(`https://nominatim.openstreetmap.org/reverse?${params}`)

        if (response.status === 429) {
            const retryAfter = response.headers.get('retry-after')
            console.warn('Nominatim rate-limited a reverse geocoding request.', { retryAfter })
            return res.status(503).json({ message: 'Location lookup is temporarily busy. Please try again later.' })
        }

        if (!response.ok) {
            console.error('Nominatim reverse geocoding returned an unsuccessful status.', {
                status: response.status
            })
            return res.status(502).json({ message: 'The location service could not resolve this request.' })
        }

        let result
        try {
            result = await response.json()
        } catch (error) {
            console.error('Nominatim returned invalid JSON for a reverse geocoding request.', {
                name: error instanceof Error ? error.name : 'UnknownError'
            })
            return res.status(502).json({ message: 'The location service returned an invalid response.' })
        }

        if (!isRecord(result)) {
            console.error('Nominatim returned an unexpected reverse geocoding response.')
            return res.status(502).json({ message: 'The location service returned an invalid response.' })
        }

        if (typeof result.error === 'string' && result.error) {
            console.error('Nominatim returned an error response.', { message: result.error.slice(0, 200) })
            return res.status(502).json({ message: 'The location service could not resolve this request.' })
        }

        if (!isRecord(result.address)) {
            console.error('Nominatim returned a response without a valid address object.')
            return res.status(502).json({ message: 'The location service returned an invalid response.' })
        }

        const address = result.address
        const cityValue = address.city || address.town || address.village || address.municipality || address.hamlet
        const city = typeof cityValue === 'string' ? cityValue.trim() : ''

        if (!city) {
            return res.status(404).json({ message: 'No city or locality was found for these coordinates.' })
        }

        cityCache.set(cacheKey, { city, expiresAt: Date.now() + CACHE_DURATION_MS })
        if (cityCache.size > 1000) {
            cityCache.delete(cityCache.keys().next().value)
        }

        return res.status(200).json({ city })
    } catch (error) {
        const errorName = error instanceof Error ? error.name : 'UnknownError'
        if (errorName === 'TimeoutError' || errorName === 'AbortError') {
            console.error('Nominatim reverse geocoding request timed out.')
            return res.status(504).json({ message: 'The location service took too long to respond.' })
        }

        console.error('Nominatim reverse geocoding request failed.', {
            name: errorName,
            code: error?.cause?.code,
            message: error instanceof Error ? error.message : String(error)
        })
        return res.status(502).json({ message: 'Could not resolve a city from the current location.' })
    }
}
