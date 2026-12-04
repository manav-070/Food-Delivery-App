import axios from 'axios'
import { useEffect } from 'react'
import { serverUrl } from '../config'
import { useDispatch, useSelector } from 'react-redux'
import { setItemInMyCity } from '../redux/userSlice'


function useItemByCity() {
    const dispatch = useDispatch()
    const { city } = useSelector(state => state.user)
    const { userData } = useSelector(state => state.user)

    useEffect(() => {
        const role = userData?.role?.toLowerCase()

        // Owners don't need city shops, they use useGetShop
        if (role === 'owner') {
            dispatch(setItemInMyCity(null))
            return
        }

        // Only fetch if user is not owner and city exists
        if (!city) {
            dispatch(setItemInMyCity(null))
            return
        }

        const fetchItem = async () => {
            try {
                const result = await axios.get(`${serverUrl}/api/item/get-by-city/${city}`, { withCredentials: true })
                dispatch(setItemInMyCity(result.data))
                console.log(result.data)
            } catch (error) {
                const statusCode = error?.response?.status

                if (statusCode === 404 || statusCode === 401) {
                    dispatch(setItemInMyCity(null))
                    return
                }

                console.log(error)
            }
        }

        fetchItem();
    }, [dispatch, userData, city])
}

export default useItemByCity
