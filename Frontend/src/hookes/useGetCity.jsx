import axios from 'axios'
import { useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { serverUrl } from '../config'
import { setCity } from '../redux/userSlice'

function useGetCity() {
    const dispatch = useDispatch()
    const userData = useSelector(state => state.user.userData)
    const role = userData?.role?.toLowerCase()
    const userId = userData?._id

    useEffect(() => {
        if (role !== 'user') return
        if (!navigator.geolocation) {
            console.error('Geolocation is not supported by this browser.')
            return
        }

        let isActive = true
        navigator.geolocation.getCurrentPosition(async ({ coords }) => {
            if (!isActive) return

            try {
                const result = await axios.post(`${serverUrl}/api/user/reverse-geocode`, {
                    latitude: coords.latitude,
                    longitude: coords.longitude
                }, { withCredentials: true })
                const city = result.data.city

                if (city) {
                    if (isActive) dispatch(setCity(city))
                } else {
                    console.error('Reverse geocoding did not return a city.')
                }
            } catch (error) {
                console.error('Failed to resolve the current city:', error)
            }
        }, (error) => {
            console.error('Failed to get the current location:', error)
        }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 })

        return () => {
            isActive = false
        }
    }, [dispatch, role, userId])
}

export default useGetCity
