const cityCache = new Map()
const CACHE_DURATION_MS = 24 * 60 * 60 * 1000
const MIN_REQUEST_INTERVAL_MS = 1000

let lastRequestAt = 0
let requestQueue = Promise.resolve()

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
                'Accept-Language': 'en'
            },
            signal: AbortSignal.timeout(10000)
        })
    })

    requestQueue = request.catch(() => {})
    return request
}

export const getCityFromCoordinates = async (req, res) => {
    const latitude = Number(req.body?.latitude)
    const longitude = Number(req.body?.longitude)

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

        if (!response.ok) {
            throw new Error(`Nominatim returned HTTP ${response.status}.`)
        }

        const result = await response.json()
        const address = result.address || {}
        const city = address.city || address.town || address.village || address.municipality || address.hamlet

        if (!city) {
            return res.status(404).json({ message: 'No city or locality was found for these coordinates.' })
        }

        cityCache.set(cacheKey, { city, expiresAt: Date.now() + CACHE_DURATION_MS })
        if (cityCache.size > 1000) {
            cityCache.delete(cityCache.keys().next().value)
        }

        return res.status(200).json({ city })
    } catch (error) {
        console.error('Reverse geocoding request failed:', error)
        return res.status(502).json({ message: 'Could not resolve a city from the current location.' })
    }
}
