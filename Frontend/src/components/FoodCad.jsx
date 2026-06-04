import React, { useState, useEffect } from 'react'
import { BsCart } from 'react-icons/bs'
import { FaMinus, FaPlus, FaStar } from 'react-icons/fa6'
import { FaLeaf } from "react-icons/fa";
import { useDispatch, useSelector } from 'react-redux'
import { addItem, updateCartQuantity, removeItem } from '../redux/userSlice';
import { GiChickenLeg } from "react-icons/gi";


const FoodCad = ({ data, onAddToCart }) => {
    const dispatch = useDispatch()
    const cartItems = useSelector((state) => state.user?.cartItems || [])
    const cartItem = cartItems.find(item => item.id === data._id)
    const isInCart = !!cartItem

    const [quantity, setQuantity] = useState(0)

    useEffect(() => {
        if (cartItem) {
            setQuantity(cartItem.quantity)
        } else {
            setQuantity(0)
        }
    }, [cartItem?.quantity])

    const imageSrc = data?.image?.secure_url || data?.image || '/placeholder.png'
    const foodType = (data?.foodType || '').toLowerCase()
    const isVeg = foodType === 'veg'

    const handleDecrease = () => {
        setQuantity((currentQuantity) => Math.max(0, currentQuantity - 1))
    }

    const handleIncrease = () => {
        setQuantity((currentQuantity) => Math.min(5, currentQuantity + 1))
    }

    const handleAddToCart = () => {
       if (quantity === 0) {
           if (isInCart) {
               dispatch(removeItem(data._id))
           }
           return
       }
       if (isInCart) {
           dispatch(updateCartQuantity({ id: data._id, quantity }))
       } else {
           dispatch(addItem({
             id : data._id,
             name : data.name,
             price : data.price,
             image : data.image,
             shop : data.shop,
             quantity,
             foodType : data.foodType
           }))
       }
    }

    return (
        <div className="w-full max-w-[220px] rounded-2xl border border-gray-100 bg-white p-2.5 shadow-md shadow-orange-950/2 hover:shadow-lg hover:-translate-y-0.5 transition-all duration-300 flex flex-col">
            <div className="relative overflow-hidden rounded-xl bg-gray-50">
                <img
                    src={imageSrc}
                    alt={data?.name || 'Food item'}
                    className="h-36 w-full object-cover hover:scale-105 transform transition-transform duration-300"
                    onError={(event) => {
                        event.currentTarget.src = '/placeholder.png'
                    }}
                />
                
                <div className="absolute right-2 top-2 flex items-center gap-1 rounded-lg bg-white/95 px-2 py-1 text-[10px] font-bold shadow-sm">
                    {isVeg ? (
                        <span className="flex items-center gap-1 text-green-600">
                            <FaLeaf size={11} />
                            <span>VEG</span>
                        </span>
                    ) : (
                        <span className="flex items-center gap-1 text-red-650">
                            <GiChickenLeg size={11} />
                            <span>NON-VEG</span>
                        </span>
                    )}
                </div>
            </div>

            <div className="px-1.5 pb-1 pt-3 flex-1 flex flex-col justify-between">
                <div>
                    <h3 className="truncate text-sm font-extrabold text-gray-800 leading-snug">{data?.name || 'Food item'}</h3>
                    
                    {data?.ratingCount > 0 ? (
                        <div className="flex items-center gap-1 mt-1 text-xs text-orange-500 font-bold">
                            <FaStar size={11} className="fill-orange-500 text-orange-500" />
                            <span>{data.averageRating}</span>
                            <span className="text-gray-400 font-normal">({data.ratingCount})</span>
                        </div>
                    ) : (
                        <div className="flex items-center gap-1 mt-1 text-xs text-gray-300 font-bold">
                            <FaStar size={11} className="fill-gray-200 text-gray-300" />
                            <span className="text-gray-400 font-medium">No reviews</span>
                        </div>
                    )}
                </div>

                <div className="mt-4 flex items-center justify-between gap-1.5 pt-2.5 border-t border-gray-50">
                    <div>
                        <p className="text-base font-extrabold text-gray-900">₹{data?.price ?? 0}</p>
                    </div>

                    <div className="flex items-center overflow-hidden rounded-xl border border-gray-200 bg-gray-50/50 h-8">
                        <button
                            type="button"
                            onClick={handleDecrease}
                            className="flex h-full w-6.5 items-center justify-center text-gray-500 hover:bg-gray-200/50 hover:text-gray-800 transition-colors"
                            aria-label="Decrease quantity"
                        >
                            <FaMinus size={8} />
                        </button>

                        <span className="flex h-full min-w-5 items-center justify-center text-xs font-bold text-gray-800">
                            {quantity}
                        </span>

                        <button
                            type="button"
                            onClick={handleIncrease}
                            className={`flex h-full w-6.5 items-center justify-center text-gray-500 hover:bg-gray-200/50 hover:text-gray-800 transition-colors ${quantity >= 5 ? 'opacity-50 cursor-not-allowed' : ''}`}
                            disabled={quantity >= 5}
                            aria-label="Increase quantity"
                        >
                            <FaPlus size={8} />
                        </button>

                        <button
                            type="button"
                            onClick={handleAddToCart}
                            className={`flex h-full w-9 items-center justify-center text-white ${isInCart ? 'bg-green-600 hover:bg-green-700' : 'bg-gradient-to-r from-[#ff4d2d] to-[#ff7a55] hover:from-[#e03f20] hover:to-[#ff633b]'} transition-all cursor-pointer`}
                            aria-label="Add to cart"
                        >
                            <BsCart size={13} />
                        </button>
                    </div>
                </div>
            </div>
        </div>
    )
}

export default FoodCad
