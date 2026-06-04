import React, { useState, useEffect } from 'react'
import { FaUtensils } from "react-icons/fa6";
import { useDispatch, useSelector } from 'react-redux';
import { setShopData } from '../redux/ownerSlice';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { serverUrl } from '../App';

const CreateEditShop = () => {

    const dispatch = useDispatch();
    const navigate = useNavigate()
    const { shopData } = useSelector(state => state.owner);
    
    const [name, setName] = useState('');
    const [image, setImage] = useState(null);
    const [address, setAddress] = useState('');
    const [city, setCity] = useState('');
    const [state, setState] = useState('');
    const [err, setErr] = useState('');

    useEffect(() => {
        if (shopData) {
            setName(shopData.name || '');
            setAddress(shopData.address || '');
            setCity(shopData.city || '');
            setState(shopData.state || '');
        }
    }, [shopData]);

    const handleCreateShop = async (e) => {
        e.preventDefault();
        try {
            const formData = new FormData();
            formData.append('name', name);
            if (image) {
                formData.append('image', image);
            }
            formData.append('address', address);
            formData.append('city', city);
            formData.append('state', state);

            const result = await axios.post(`${serverUrl}/api/shop/create-edit`, formData, { 
                withCredentials: true,
                headers: { 'Content-Type': 'multipart/form-data' }
            })

            dispatch(setShopData(result.data));
            navigate('/')

        } catch (error) {
            setErr(error?.response?.data?.message || 'An error occurred')
        }
    }
    return (
        <div className="w-full min-h-screen flex flex-col items-center bg-gradient-to-br from-[#fffcfb] via-[#fff9f6] to-[#fff5f1] py-12">
            <div className="mx-auto flex w-full max-w-6xl items-center justify-center px-4 sm:px-6">
                <div className="w-full max-w-lg rounded-2xl border border-orange-100 bg-white p-8 shadow-xl shadow-orange-950/5">
                    
                    <div className="text-center mb-8">
                        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#ffede8] text-[#ff4d2d] shadow-sm mb-4">
                            <FaUtensils className="text-2xl" />
                        </div>
                        <h2 className="text-2xl font-extrabold text-gray-900 tracking-tight">{shopData ? 'Edit Shop Details' : 'Create Your Shop'}</h2>
                        <p className="text-sm text-gray-500 mt-1">Provide your business details to receive orders</p>
                    </div>

                    {err && (
                        <div className="mb-6 p-3 bg-red-50 border border-red-150 text-red-700 rounded-xl text-xs font-semibold text-center animate-pulse">
                            {err}
                        </div>
                    )}

                    <form onSubmit={handleCreateShop} className="space-y-5">
                        <div className="text-left">
                            <label htmlFor="name" className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Shop Name</label>
                            <input 
                                type="text" 
                                id="name" 
                                name="name" 
                                placeholder="Enter shop name" 
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                className="w-full rounded-xl border border-gray-200 bg-gray-50/50 px-4 py-3 text-gray-750 focus:bg-white focus:border-[#ff4d2d] focus:ring-4 focus:ring-[#ff4d2d]/10 transition-all duration-200 outline-none" 
                                required 
                            />
                        </div>

                        <div className="text-left">
                            <label htmlFor="image" className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Shop Image</label>
                            <input 
                                type="file" 
                                id="image" 
                                name="image" 
                                accept="image/*" 
                                onChange={(e) => setImage(e.target.files[0])}
                                className="w-full rounded-xl border border-gray-200 bg-gray-50/50 px-4 py-2.5 text-gray-700 focus:bg-white focus:border-[#ff4d2d] focus:ring-4 focus:ring-[#ff4d2d]/10 transition-all duration-200 outline-none file:mr-4 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-[#ff4d2d]/10 file:text-[#ff4d2d] hover:file:bg-[#ff4d2d]/25 file:cursor-pointer" 
                                required={!shopData} 
                            />
                            {shopData && shopData.image && !image && (
                                <div className="mt-3 flex items-center gap-3 bg-orange-50/20 p-2.5 rounded-xl border border-orange-100/50">
                                    <span className="text-xs font-semibold text-gray-500">Current Image:</span>
                                    <img 
                                        src={shopData.image?.secure_url || shopData.image} 
                                        alt="Current Shop" 
                                        className="w-12 h-12 object-cover rounded-lg border border-gray-150 shadow-sm" 
                                    />
                                </div>
                            )}
                        </div>

                        <div className="text-left">
                            <label htmlFor="address" className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Street Address</label>
                            <input 
                                type="text" 
                                id="address" 
                                name="address" 
                                placeholder="Enter address" 
                                value={address}
                                onChange={(e) => setAddress(e.target.value)}
                                className="w-full rounded-xl border border-gray-200 bg-gray-50/50 px-4 py-3 text-gray-750 focus:bg-white focus:border-[#ff4d2d] focus:ring-4 focus:ring-[#ff4d2d]/10 transition-all duration-200 outline-none" 
                                required 
                            />
                        </div>

                        <div className="text-left">
                            <label htmlFor="city" className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">City</label>
                            <input 
                                type="text" 
                                id="city" 
                                name="city" 
                                placeholder="Enter city name" 
                                value={city}
                                onChange={(e) => setCity(e.target.value)}
                                className="w-full rounded-xl border border-gray-200 bg-gray-50/50 px-4 py-3 text-gray-750 focus:bg-white focus:border-[#ff4d2d] focus:ring-4 focus:ring-[#ff4d2d]/10 transition-all duration-200 outline-none" 
                                required 
                            />
                        </div>

                        <div className="text-left">
                            <label htmlFor="state" className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">State</label>
                            <input 
                                type="text" 
                                id="state" 
                                name="state" 
                                placeholder="Enter state name" 
                                value={state}
                                onChange={(e) => setState(e.target.value)}
                                className="w-full rounded-xl border border-gray-200 bg-gray-50/50 px-4 py-3 text-gray-750 focus:bg-white focus:border-[#ff4d2d] focus:ring-4 focus:ring-[#ff4d2d]/10 transition-all duration-200 outline-none" 
                                required 
                            />
                        </div>

                        <button 
                            type="submit" 
                            className="w-full mt-6 py-3 px-4 bg-gradient-to-r from-[#ff4d2d] to-[#ff7a55] text-white font-bold rounded-xl shadow-[0_4px_12px_rgba(255,77,45,0.2)] hover:shadow-[0_6px_20px_rgba(255,77,45,0.3)] hover:from-[#e03f20] hover:to-[#ff633b] active:scale-[0.98] transition-all duration-200 cursor-pointer text-center"
                        >
                            {shopData ? 'Update Shop Details' : 'Create Shop'}
                        </button>
                    </form>

                </div>
            </div>
        </div>
    )
}

export default CreateEditShop
