import axios from 'axios'
import { useEffect, useRef } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { serverUrl } from '../config'
import { setCity, setLocationStatus } from '../redux/userSlice'

function useGetCity() {
    const dispatch = useDispatch()
    const userData = useSelector(state => state.user.userData)
    const role = userData?.role?.toLowerCase()
    const userId = userData?._id
    const locationRetryCount = useSelector(state => state.user.locationRetryCount)
    const lastRetryCount = useRef(locationRetryCount)

    useEffect(() => {
        const explicitRetry = locationRetryCount > lastRetryCount.current
        lastRetryCount.current = locationRetryCount

        if (role !== 'user') {
            dispatch(setLocationStatus('idle'))
            return
        }

        let isActive = true
        const finishLookup = status => {
            if (isActive) dispatch(setLocationStatus(status))
        }

        dispatch(setLocationStatus('loading'))

        if (!navigator.geolocation) {
            console.error('Geolocation is not supported by this browser.')
            finishLookup('error')
            return () => {
                isActive = false
            }
        }

        navigator.geolocation.getCurrentPosition(async ({ coords }) => {
            if (!isActive) return

            let status = 'error'
            try {
                const result = await axios.post(`${serverUrl}/api/user/reverse-geocode`, {
                    latitude: coords.latitude,
                    longitude: coords.longitude,
                    retry: explicitRetry
                }, { withCredentials: true })
                const city = typeof result.data?.city === 'string' ? result.data.city.trim() : ''

                if (city) {
                    dispatch(setCity(city))
                    status = 'ready'
                } else {
                    console.error('Reverse geocoding did not return a city.')
                }
            } catch (error) {
                console.error('Failed to resolve the current city:', {
                    status: error.response?.status,
                    message: error.response?.data?.message || error.message
                })
            } finally {
                finishLookup(status)
            }
        }, (error) => {
            console.error('Failed to get the current location:', error)
            finishLookup('error')
        }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 })

        return () => {
            isActive = false
        }
    }, [dispatch, role, userId, locationRetryCount])
}

export default useGetCity
