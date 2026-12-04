import axios from 'axios'
import { useEffect } from 'react'
import { serverUrl } from '../config'
import { useDispatch, useSelector } from 'react-redux'
import { setShopData } from '../redux/ownerSlice'


function useGetShop() {
    const dispatch = useDispatch()
    const { userData } = useSelector(state => state.user)

    useEffect(() => {
        const role = userData?.role?.toLowerCase()

        if (role !== 'owner') {
            dispatch(setShopData(null))
            return
        }

        const fetchShop = async () => {
            try {
                const result = await axios.get(`${serverUrl}/api/shop/get-my`, { withCredentials: true })
                dispatch(setShopData(result.data))
            } catch (error) {
                const statusCode = error?.response?.status

                if (statusCode === 404 || statusCode === 401) {
                    dispatch(setShopData(null))
                    return
                }

                console.log(error)
            }
        }

        fetchShop();
    }, [dispatch, userData])
}

export default useGetShop
