import React, { useState } from 'react'
import { FaUtensils } from "react-icons/fa6";
import { useDispatch } from 'react-redux';
import { setShopData } from '../redux/ownerSlice';
import { useNavigate } from 'react-router-dom';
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

const CreateItem = () => {
    const dispatch = useDispatch();
    const navigate = useNavigate()

    const [name, setName] = useState('');
    const [image, setImage] = useState(null);
    const [category, setCategory] = useState('Snacks');
    const [price, setPrice] = useState('');
    const [foodType, setFoodType] = useState('veg');
    const [err, setErr] = useState('');
    const [loading, setLoading] = useState(false);

    const handleCreateItem = async (e) => {
        e.preventDefault();
        setLoading(true);
        setErr('');
        try {
            const formData = new FormData();
            formData.append('name', name);
            formData.append('image', image);
            formData.append('category', category);
            formData.append('price', price);
            formData.append('foodType', foodType);

            const result = await axios.post(`${serverUrl}/api/item/add-item`, formData, {
                withCredentials: true,
                headers: { 'Content-Type': 'multipart/form-data' }
            })

            dispatch(setShopData(result.data));
            navigate('/')

        } catch (error) {
            setErr(error?.response?.data?.message || 'An error occurred')
        } finally {
            setLoading(false);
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
                        <h2 className="text-2xl font-extrabold text-gray-900 tracking-tight">Add Food Item</h2>
                        <p className="text-sm text-gray-500 mt-1">List a new item on your shop's menu</p>
                    </div>

                    {err && (
                        <div className="mb-6 p-3 bg-red-50 border border-red-150 text-red-700 rounded-xl text-xs font-semibold text-center animate-pulse">
                            {err}
                        </div>
                    )}

                    <form onSubmit={handleCreateItem} className="space-y-5">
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
                            <label htmlFor="image" className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Item Image</label>
                            <input
                                type="file"
                                id="image"
                                name="image"
                                accept="image/*"
                                onChange={(e) => setImage(e.target.files[0])}
                                className="w-full rounded-xl border border-gray-200 bg-gray-50/50 px-4 py-2.5 text-gray-700 focus:bg-white focus:border-[#ff4d2d] focus:ring-4 focus:ring-[#ff4d2d]/10 transition-all duration-200 outline-none file:mr-4 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-[#ff4d2d]/10 file:text-[#ff4d2d] hover:file:bg-[#ff4d2d]/25 file:cursor-pointer"
                                required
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
                                placeholder="Enter item price"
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
                                className="w-full rounded-xl border border-gray-200 bg-gray-50/50 px-4 py-3 text-gray-700 focus:bg-white focus:border-[#ff4d2d] focus:ring-4 focus:ring-[#ff4d2d]/10 transition-all duration-200 outline-none cursor-pointer animate-none"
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
                            {loading ? <ClipLoader size={20} color="#fff" /> : 'Create Item'}
                        </button>
                    </form>

                </div>
            </div>
        </div>
    )
}

export default CreateItem
