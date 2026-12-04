import React from 'react'

import { MdEdit } from 'react-icons/md'
import { GoTrash } from "react-icons/go";
import { FaStar } from 'react-icons/fa6';
import { useNavigate } from 'react-router-dom'
import axios from 'axios';
import { serverUrl } from '../config';
import { useDispatch, useSelector } from 'react-redux';
import { setShopData } from '../redux/ownerSlice';
import { useState } from 'react';

const OwnerItemCard = ({ data }) => {

    const navigate = useNavigate();
    const dispatch = useDispatch()
    const { shopData } = useSelector((state) => state.owner)
    const [deleting, setDeleting] = useState(false)

    const handleEditItem = () => {
        navigate(`/edit-item/${data._id}`)
    }

    const handleDelete = async () => {
        if (deleting) {
            return;
        }

        const previousShopData = shopData;

        if (shopData?.items) {
            const updatedShopData = {
                ...shopData,
                items: shopData.items.filter((item) => item._id !== data._id)
            };
            dispatch(setShopData(updatedShopData));
        }

        setDeleting(true)
        try {
            const result = await axios.get(`${serverUrl}/api/item/delete-item/${data._id}`,{withCredentials: true})
            dispatch(setShopData(result.data))
        } catch {
            if (previousShopData) {
                dispatch(setShopData(previousShopData));
            }
        } finally {
            setDeleting(false)
        }
    }
    return (
        <div className="relative flex w-full max-w-3xl items-center gap-4 rounded-2xl border border-gray-150 bg-white p-4 shadow-sm hover:shadow-md transition-all duration-300 sm:gap-5 sm:p-5 hover:-translate-y-0.5">
            <div className="h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-gray-50 border border-gray-100 sm:h-28 sm:w-28 shadow-inner">
                <img
                    src={data.image}
                    alt={data.name}
                    className="h-full w-full object-cover"
                />
            </div>

            <div className="flex min-w-0 flex-1 flex-col gap-2">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
                    <div className="min-w-0">
                        <p className="truncate text-lg font-extrabold text-gray-800 sm:text-xl">
                            {data.name}
                        </p>
                        <p className="mt-1 text-xs font-semibold text-gray-400 uppercase tracking-wider">
                            {data.category}
                        </p>
                        {data?.ratingCount > 0 ? (
                            <div className="flex items-center gap-1 mt-1 text-xs text-orange-500 font-bold">
                                <FaStar className="fill-orange-500 text-orange-500" size={11} />
                                <span>{data.averageRating}</span>
                                <span className="text-gray-400 font-normal">({data.ratingCount} reviews)</span>
                            </div>
                        ) : (
                            <div className="flex items-center gap-1 mt-1 text-xs text-gray-300 font-semibold">
                                <FaStar className="fill-gray-200 text-gray-300" size={11} />
                                <span className="text-gray-400 font-normal">No reviews yet</span>
                            </div>
                        )}
                    </div>

                    <div className="flex items-center gap-2 self-start mt-1 sm:mt-0">
                        <div className="inline-flex w-fit items-center rounded-xl bg-orange-50 px-3 py-1.5 text-xs font-extrabold text-[#ff4d2d] border border-orange-100/50">
                            ₹{data.price}
                        </div>

                        <button 
                            type="button"
                            onClick={handleEditItem}
                            className="w-8.5 h-8.5 cursor-pointer bg-white hover:bg-orange-50 text-gray-500 hover:text-[#ff4d2d] border border-gray-200 rounded-xl shadow-sm flex items-center justify-center transition-all hover:scale-105 active:scale-95"
                            title="Edit Item"
                        >
                            <MdEdit size={15} />
                        </button>
                        <button 
                            type="button"
                            onClick={handleDelete}
                            disabled={deleting}
                            className={`w-8.5 h-8.5 bg-white hover:bg-red-50 text-gray-500 hover:text-red-650 border border-gray-200 rounded-xl shadow-sm flex items-center justify-center transition-all hover:scale-105 active:scale-95 ${deleting ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
                            title="Delete Item"
                        >
                            <GoTrash size={15} />
                        </button>
                    </div>
                </div>

                <div className="flex items-center gap-2 mt-1">
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                        data.foodType?.toLowerCase() === 'veg' 
                            ? 'bg-green-50 text-green-700 border border-green-100' 
                            : 'bg-red-50/50 text-red-700 border border-red-100/40'
                    }`}>
                        {data.foodType?.toUpperCase()}
                    </span>
                </div>

            </div>
        </div>
    )
}

export default OwnerItemCard
