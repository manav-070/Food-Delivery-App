import React, { useState, useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { FaLocationDot } from "react-icons/fa6";
import { IoIosSearch } from "react-icons/io";
import { BsCart } from "react-icons/bs";
import { RxCross2 } from "react-icons/rx";
import axios from 'axios';
import { serverUrl } from '../config';
import { setUserData } from '../redux/userSlice';
import { FaPlus } from "react-icons/fa6";
import { MdOutlineReceiptLong } from "react-icons/md";
import { useNavigate } from 'react-router-dom';

const Nav = ({ searchQuery, setSearchQuery, onSuggestionSelect }) => {
    const dispatch = useDispatch()
    const navigate = useNavigate()
    const { userData, city, cartItems = [], itemInMyCity = [] } = useSelector(state => state.user)
    const { shopData } = useSelector(state => state.owner)
    const role = userData?.role?.toLowerCase()
    const isUser = role === 'user'
    const isOwner = role === 'owner'
    const [showInfo, setShowInfo] = useState(false)
    const [showSearch, setShowSearch] = useState(false)
    const [showDropdown, setShowDropdown] = useState(false)
    const [pendingCount, setPendingCount] = useState(0)

    const cartCount = cartItems.reduce((total, item) => total + item.quantity, 0)

    useEffect(() => {
        if (isOwner) {
            const fetchPendingOrders = async () => {
                try {
                    const response = await axios.get(`${serverUrl}/api/order/get-shop`, {
                        withCredentials: true
                    });
                    const active = response.data.filter(order => {
                        const s = order.status?.toLowerCase()?.trim();
                        return s !== 'delivered' && s !== 'cancelled';
                    });
                    setPendingCount(active.length);
                } catch (err) {
                    console.error("Failed to fetch pending count in navbar:", err);
                }
            };
            fetchPendingOrders();
            const interval = setInterval(fetchPendingOrders, 5000); // Live update pending count every 5 seconds
            return () => clearInterval(interval);
        }
    }, [isOwner]);

    const items = Array.isArray(itemInMyCity) ? itemInMyCity : []
    const filteredSuggestions = items.filter(item => 
        (item.name || '').toLowerCase().includes((searchQuery || '').toLowerCase())
    )

    const handleLogOut = async () => {
        try {
            await axios.get(`${serverUrl}/api/auth/signout`, { withCredentials: true })
            dispatch(setUserData(null))
        } catch (error) {
            console.log(error)
        }
    }

    const handleMyOrder = () => {
        navigate('/pending-order')
    }
    return (
        <div className="w-full h-20 flex items-center justify-between md:justify-center gap-8 px-6 fixed top-0 z-9999 bg-white/80 backdrop-blur-md border-b border-orange-50/50 shadow-sm shadow-orange-950/2 overflow-visible">

            {showSearch && isUser && (
                <div className="w-[90%] h-12 bg-white border border-gray-200 shadow-lg rounded-xl items-center gap-3 flex fixed md:hidden top-20 left-[5%] z-9999 px-3" >
                    <div className="flex items-center w-[35%] overflow-hidden gap-2 border-r border-gray-200 pr-2">
                        <FaLocationDot className="text-[#ff4d2d]" size={16} />
                        <div className="truncate text-xs font-semibold text-gray-500" >
                            {city || 'Locating...'}
                        </div>
                    </div>
                    <div className="flex items-center flex-1">
                        <IoIosSearch className="text-[#ff4d2d] mr-1" size={18} />
                        <input 
                            type="text" 
                            placeholder="Search food, shops..." 
                            className="outline-none w-full text-xs text-gray-700 bg-transparent" 
                            value={searchQuery || ''}
                            onChange={(e) => {
                                setSearchQuery && setSearchQuery(e.target.value)
                                setShowDropdown(true)
                            }}
                            onFocus={() => setShowDropdown(true)}
                            onBlur={() => setTimeout(() => setShowDropdown(false), 200)}
                        />
                    </div>

                    {/* Dropdown Suggestions */}
                    {searchQuery && showDropdown && filteredSuggestions.length > 0 && (
                        <div className="absolute top-[110%] left-0 w-full bg-white shadow-2xl rounded-xl border border-gray-100 max-h-60 overflow-y-auto z-9999 py-2">
                            {filteredSuggestions.map((item) => (
                                <div 
                                    key={item._id} 
                                    onClick={() => {
                                        if (onSuggestionSelect) {
                                            onSuggestionSelect(item)
                                        } else {
                                            setSearchQuery && setSearchQuery(item.name)
                                            setShowDropdown(false)
                                        }
                                    }}
                                    className="flex items-center gap-3 px-4 py-2 hover:bg-orange-50 cursor-pointer transition-colors"
                                >
                                    <img src={item.image?.secure_url || item.image || '/placeholder.png'} alt={item.name} className="w-10 h-10 object-cover rounded-lg border border-gray-100" />
                                    <div className="flex-1 text-left">
                                        <div className="text-xs font-bold text-gray-800">{item.name}</div>
                                        <div className="text-[10px] text-gray-400 font-medium">{item.category} • ₹{item.price}</div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}


            <h1 className="text-2xl font-black text-gray-900 tracking-tight cursor-pointer" onClick={() => navigate('/')}>
                <span className="bg-gradient-to-r from-[#ff4d2d] to-[#ff7a55] bg-clip-text text-transparent">Bingo</span>
            </h1>

            {isUser && (
                <div className="md:w-[45%] lg:w-[35%] h-12 bg-gray-50 border border-gray-200/80 shadow-inner rounded-xl items-center gap-3 md:flex hidden relative focus-within:bg-white focus-within:border-[#ff4d2d] focus-within:ring-4 focus-within:ring-[#ff4d2d]/10 transition-all duration-200 px-3" >
                    <div className="flex items-center w-[30%] overflow-hidden gap-2 border-r border-gray-200 pr-2">
                        <FaLocationDot className="text-[#ff4d2d]" size={16} />
                        <div className="truncate text-xs font-bold text-gray-500" >
                            {city || 'Locating...'}
                        </div>
                    </div>
                    <div className="flex items-center flex-1">
                        <IoIosSearch className="text-gray-400 mr-1" size={18} />
                        <input 
                            type="text" 
                            placeholder="Search food, cuisines..." 
                            className="outline-none w-full text-xs text-gray-700 bg-transparent font-medium" 
                            value={searchQuery || ''}
                            onChange={(e) => {
                                setSearchQuery && setSearchQuery(e.target.value)
                                setShowDropdown(true)
                            }}
                            onFocus={() => setShowDropdown(true)}
                            onBlur={() => setTimeout(() => setShowDropdown(false), 200)}
                        />
                    </div>

                    {/* Dropdown Suggestions */}
                    {searchQuery && showDropdown && filteredSuggestions.length > 0 && (
                        <div className="absolute top-[110%] left-0 w-full bg-white shadow-2xl rounded-xl border border-gray-100 max-h-60 overflow-y-auto z-9999 py-2">
                            {filteredSuggestions.map((item) => (
                                <div 
                                    key={item._id} 
                                    onClick={() => {
                                        if (onSuggestionSelect) {
                                            onSuggestionSelect(item)
                                        } else {
                                            setSearchQuery && setSearchQuery(item.name)
                                            setShowDropdown(false)
                                        }
                                    }}
                                    className="flex items-center gap-3 px-4 py-2.5 hover:bg-orange-50/50 cursor-pointer transition-colors"
                                >
                                    <img src={item.image?.secure_url || item.image || '/placeholder.png'} alt={item.name} className="w-10 h-10 object-cover rounded-lg border border-gray-150" />
                                    <div className="flex-1 text-left">
                                        <div className="text-xs font-bold text-gray-800">{item.name}</div>
                                        <div className="text-[10px] text-gray-400 font-medium">{item.category} • ₹{item.price}</div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}



            <div className="flex items-center gap-4">

                {isUser && (showSearch ? <RxCross2 className="text-[#ff4d2d] cursor-pointer md:hidden" size={20} onClick={() => { setShowSearch(false); setSearchQuery && setSearchQuery(''); }} /> : <IoIosSearch className="text-[#ff4d2d] cursor-pointer md:hidden" size={20} onClick={() => setShowSearch(true)} />)}

                {isOwner && (
                    <>
                        {shopData && (
                            <>
                                <button className="hidden md:flex items-center gap-2 px-4 py-2 rounded-xl bg-orange-50 hover:bg-[#ffede8] text-[#ff4d2d] font-bold text-xs shadow-sm cursor-pointer border border-orange-100/50 transition-colors" onClick={() => navigate('/add-item')}>
                                    <FaPlus size={14} />
                                    <span>Add Food Item</span>
                                </button>

                                <button className="md:hidden flex items-center px-3 py-2 rounded-xl bg-orange-50 text-[#ff4d2d] cursor-pointer border border-orange-100/50" onClick={() => navigate('/add-item')}>
                                    <FaPlus size={14} />
                                </button>
                            </>
                        )}

                        <div onClick={() => navigate('/pending-order')} className="hidden md:flex relative items-center gap-2 px-4 py-2 rounded-xl bg-orange-50 hover:bg-[#ffede8] text-[#ff4d2d] font-bold text-xs shadow-sm cursor-pointer border border-orange-100/50 transition-colors">
                            <MdOutlineReceiptLong size={16} />
                            <span>Pending Orders</span>
                            <span className="absolute -top-1.5 -right-1.5 rounded-full bg-[#ff4d2d] text-white text-[10px] font-extrabold px-1.5 py-0.5 shadow-sm border border-white">{pendingCount}</span>
                        </div>

                        <div onClick={() => navigate('/pending-order')} className="md:hidden flex relative items-center gap-2 px-3 py-2 rounded-xl bg-orange-50 text-[#ff4d2d] cursor-pointer border border-orange-100/50">
                            <MdOutlineReceiptLong size={16} />
                            <span className="absolute -top-1.5 -right-1.5 rounded-full bg-[#ff4d2d] text-white text-[10px] font-extrabold px-1.5 py-0.5 shadow-sm border border-white">{pendingCount}</span>
                        </div>
                    </>
                )}

                {isUser && (
                    <>
                        <div className="relative cursor-pointer mr-1 md:hidden" onClick={() => navigate('/pending-order')}>
                            <BsCart size={22} className="text-[#ff4d2d]" />
                            {cartCount > 0 && (
                                <span className="absolute -right-1.5 -top-1.5 text-white bg-[#ff4d2d] rounded-full text-[9px] font-extrabold w-4 h-4 flex items-center justify-center shadow-sm">
                                    {cartCount}
                                </span>
                            )}
                        </div>

                        <button className="text-[#ff4d2d] hidden md:flex items-center px-4 py-2 rounded-xl bg-orange-50 hover:bg-[#ffede8] cursor-pointer font-bold text-xs shadow-sm border border-orange-100/50 transition-colors relative" onClick={handleMyOrder}>
                            <span>My Order</span>
                            {cartCount > 0 && (
                                <span className="absolute -top-1.5 -right-1.5 rounded-full bg-[#ff4d2d] text-white text-[9px] font-extrabold w-4.5 h-4.5 flex items-center justify-center shadow-sm border border-white">
                                    {cartCount}
                                </span>
                            )}
                        </button>
                    </>
                )}



                <div className="w-10 h-10 cursor-pointer bg-gradient-to-tr from-[#ff4d2d] to-[#ff7a55] rounded-full shadow-[0_2px_8px_rgba(255,77,45,0.3)] flex items-center text-white justify-center text-sm font-extrabold hover:scale-105 active:scale-95 transition-all duration-200" onClick={() => setShowInfo(prev => !prev)}>
                    {userData?.fullName?.slice(0, 1).toUpperCase()}
                </div>

                {showInfo && (
                    <div className="absolute top-22 right-4 md:right-[5%] lg:right-[15%] w-52 bg-white shadow-2xl rounded-2xl p-4 flex flex-col gap-2 z-9999 border border-gray-150 animate-in fade-in slide-in-from-top-2 duration-200">
                        <div className="font-extrabold text-sm border-b border-gray-100 pb-2 text-gray-800">
                            {userData?.fullName}
                        </div>

                        {isUser && (
                            <div className="text-xs font-bold text-gray-600 hover:text-[#ff4d2d] cursor-pointer md:hidden py-1 transition-colors" onClick={handleMyOrder}>
                                My Order
                            </div>
                        )}

                        <div className="text-xs font-bold text-[#ff4d2d] hover:text-[#e03f20] cursor-pointer py-1 transition-colors" onClick={handleLogOut}>
                            Log Out
                        </div>
                    </div>
                )}

            </div>
        </div>
    )
}

export default Nav
