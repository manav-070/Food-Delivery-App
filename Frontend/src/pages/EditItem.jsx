import React, { useEffect, useMemo, useState } from 'react'
import { FaUtensils } from "react-icons/fa6";
import { useDispatch, useSelector } from 'react-redux';
import { setShopData } from '../redux/ownerSlice';
import { useNavigate, useParams } from 'react-router-dom';
import axios from 'axios';
import { serverUrl } from '../config';
import { ClipLoader } from 'react-spinners'

const CATEGORIES = [
    "Snacks",
    "Main Course",
    "Desserts",
    "Pizza",
    "Burgers",
    "Sandwiches",
    "South Indian",
    "North Indian",
    "Chinese",
    "Fast Food",
    "Others"
];

const EditItem = () => {
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const { itemId } = useParams();
    const { shopData } = useSelector((state) => state.owner);

    const [name, setName] = useState('');
    const [image, setImage] = useState(null);
    const [category, setCategory] = useState('Snacks');
    const [price, setPrice] = useState('');
    const [foodType, setFoodType] = useState('veg');
    const [err, setErr] = useState('');
    const [loading, setLoading] = useState(false);

    const currentItem = useMemo(() => {
        return shopData?.items?.find((item) => item._id === itemId);
    }, [shopData, itemId]);

    useEffect(() => {
        if (!currentItem) {
            return;
        }

        setName(currentItem.name || '');
        setCategory(currentItem.category || 'Snacks');
        setPrice(currentItem.price ?? '');
        setFoodType(currentItem.foodType || 'veg');
    }, [currentItem]);

    const handleEditItem = async (e) => {
        e.preventDefault();
        setErr('');
        setLoading(true);

        try {
            const formData = new FormData();
            formData.append('name', name);
            formData.append('category', category);
            formData.append('price', price);
            formData.append('foodType', foodType);

            if (image) {
                formData.append('image', image);
            }

            const result = await axios.post(`${serverUrl}/api/item/edit-item/${itemId}`, formData, {
                withCredentials: true,
                headers: { 'Content-Type': 'multipart/form-data' }
            });

            if (shopData?.items) {
                const updatedShop = {
                    ...shopData,
                    items: shopData.items.map((item) => item._id === itemId ? result.data : item)
                };
                dispatch(setShopData(updatedShop));
            }

            navigate('/');
        } catch (error) {
            setErr(error?.response?.data?.message || 'An error occurred');
        } finally {
            setLoading(false);
        }
    };

    if (!shopData) {
        return (
            <div className="w-full min-h-screen flex items-center justify-center bg-gradient-to-br from-[#fffcfb] via-[#fff9f6] to-[#fff5f1] text-gray-500 font-semibold">
                <div className="flex flex-col items-center gap-3">
                    <ClipLoader size={30} color="#ff4d2d" />
                    <span>Loading item details...</span>
                </div>
            </div>
        );
    }

    if (!currentItem) {
        return (
            <div className="w-full min-h-screen flex items-center justify-center bg-gradient-to-br from-[#fffcfb] via-[#fff9f6] to-[#fff5f1]">
                <div className="rounded-2xl border border-orange-100 bg-white p-8 shadow-xl shadow-orange-950/5 text-center max-w-sm">
                    <p className="text-gray-700 mb-5 font-semibold text-lg">Item not found.</p>
                    <button
                        onClick={() => navigate('/')}
                        className="px-6 py-2.5 bg-[#ff4d2d] text-white font-bold rounded-xl hover:bg-[#e03f20] shadow-md transition-colors cursor-pointer"
                    >
                        Go Home
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="w-full min-h-screen flex flex-col items-center bg-gradient-to-br from-[#fffcfb] via-[#fff9f6] to-[#fff5f1] py-12">
            <div className="mx-auto flex w-full max-w-6xl items-center justify-center px-4 sm:px-6">
                <div className="w-full max-w-lg rounded-2xl border border-orange-100 bg-white p-8 shadow-xl shadow-orange-950/5">
                    
                    <div className="text-center mb-8">
                        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#ffede8] text-[#ff4d2d] shadow-sm mb-4">
                            <FaUtensils className="text-2xl" />
                        </div>
                        <h2 className="text-2xl font-extrabold text-gray-900 tracking-tight">Edit Item</h2>
                        <p className="text-sm text-gray-500 mt-1">Update the details of your menu item</p>
                    </div>

                    {err && (
                        <div className="mb-6 p-3 bg-red-50 border border-red-150 text-red-700 rounded-xl text-xs font-semibold text-center animate-pulse">
                            {err}
                        </div>
                    )}

                    <form onSubmit={handleEditItem} className="space-y-5">
                        <div className="text-left">
                            <label htmlFor="name" className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Item Name</label>
                            <input
                                type="text"
                                id="name"
                                name="name"
                                placeholder="Enter item name"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                className="w-full rounded-xl border border-gray-200 bg-gray-50/50 px-4 py-3 text-gray-750 focus:bg-white focus:border-[#ff4d2d] focus:ring-4 focus:ring-[#ff4d2d]/10 transition-all duration-200 outline-none"
                                required
                            />
                        </div>

                        <div className="text-left">
                            <label htmlFor="image" className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">New Item Image (optional)</label>
                            <input
                                type="file"
                                id="image"
                                name="image"
                                accept="image/*"
                                onChange={(e) => setImage(e.target.files[0])}
                                className="w-full rounded-xl border border-gray-200 bg-gray-50/50 px-4 py-2.5 text-gray-700 focus:bg-white focus:border-[#ff4d2d] focus:ring-4 focus:ring-[#ff4d2d]/10 transition-all duration-200 outline-none file:mr-4 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-[#ff4d2d]/10 file:text-[#ff4d2d] hover:file:bg-[#ff4d2d]/25 file:cursor-pointer"
                            />
                        </div>

                        <div className="text-left">
                            <label htmlFor="category" className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Category</label>
                            <select
                                id="category"
                                name="category"
                                value={category}
                                onChange={(e) => setCategory(e.target.value)}
                                className="w-full rounded-xl border border-gray-200 bg-gray-50/50 px-4 py-3 text-gray-700 focus:bg-white focus:border-[#ff4d2d] focus:ring-4 focus:ring-[#ff4d2d]/10 transition-all duration-200 outline-none cursor-pointer"
                                required
                            >
                                {CATEGORIES.map((value) => (
                                    <option key={value} value={value}>{value}</option>
                                ))}
                            </select>
                        </div>

                        <div className="text-left">
                            <label htmlFor="price" className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Price (INR)</label>
                            <input
                                type="number"
                                id="price"
                                name="price"
                                placeholder="Enter price"
                                min={0}
                                value={price}
                                onChange={(e) => setPrice(e.target.value)}
                                className="w-full rounded-xl border border-gray-200 bg-gray-50/50 px-4 py-3 text-gray-750 focus:bg-white focus:border-[#ff4d2d] focus:ring-4 focus:ring-[#ff4d2d]/10 transition-all duration-200 outline-none"
                                required
                            />
                        </div>

                        <div className="text-left">
                            <label htmlFor="foodType" className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Food Type</label>
                            <select
                                id="foodType"
                                name="foodType"
                                value={foodType}
                                onChange={(e) => setFoodType(e.target.value)}
                                className="w-full rounded-xl border border-gray-200 bg-gray-50/50 px-4 py-3 text-gray-700 focus:bg-white focus:border-[#ff4d2d] focus:ring-4 focus:ring-[#ff4d2d]/10 transition-all duration-200 outline-none cursor-pointer"
                                required
                            >
                                <option value="veg">Veg (Pure Vegetarian)</option>
                                <option value="non veg">Non-Veg</option>
                            </select>
                        </div>

                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full mt-6 py-3 px-4 bg-gradient-to-r from-[#ff4d2d] to-[#ff7a55] text-white font-bold rounded-xl shadow-[0_4px_12px_rgba(255,77,45,0.2)] hover:shadow-[0_6px_20px_rgba(255,77,45,0.3)] hover:from-[#e03f20] hover:to-[#ff633b] active:scale-[0.98] transition-all duration-200 cursor-pointer flex items-center justify-center disabled:opacity-75 disabled:cursor-not-allowed"
                        >
                            {loading ? <ClipLoader size={20} color="#fff" /> : 'Update Item'}
                        </button>
                    </form>
                </div>
            </div>
        </div>
    )
}

export default EditItem
