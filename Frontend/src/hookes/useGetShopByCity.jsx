import axios from 'axios'
import { useEffect } from 'react'
import { serverUrl } from '../config'
import { useDispatch, useSelector } from 'react-redux'
import { setShopInMyCity } from '../redux/userSlice'


function useGetShopByCity() {
    const dispatch = useDispatch()
    const { city } = useSelector(state => state.user)
    const { userData } = useSelector(state => state.user)

    useEffect(() => {
        const role = userData?.role?.toLowerCase()

        // Owners don't need city shops, they use useGetShop
        if (role === 'owner') {
            dispatch(setShopInMyCity(null))
            return
        }

        // Only fetch if user is not owner and city exists
        if (!city) {
            dispatch(setShopInMyCity(null))
            return
        }

        const fetchShop = async () => {
            try {
                const result = await axios.get(`${serverUrl}/api/shop/get-shop-city/${encodeURIComponent(city)}`, { withCredentials: true })
                dispatch(setShopInMyCity(result.data))
            } catch (error) {
                const statusCode = error?.response?.status

                if (statusCode === 404 || statusCode === 401) {
                    dispatch(setShopInMyCity(null))
                    return
                }

                console.log(error)
            }
        }

        fetchShop();
    }, [dispatch, userData, city])
}

export default useGetShopByCity
