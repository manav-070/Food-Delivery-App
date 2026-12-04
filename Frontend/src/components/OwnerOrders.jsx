import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { serverUrl } from '../config';
import { FaArrowLeft, FaLocationDot, FaUser, FaCircleInfo } from 'react-icons/fa6';
import { MdDeliveryDining } from 'react-icons/md';
import { ClipLoader } from 'react-spinners';


const statusRanks = {
    "Pending": 0,
    "Confirmed": 0,
    "Preparing": 1,
    "Out for Delivery": 2,
    "Delivered": 3,
    "Cancelled": 4
};

const OwnerOrders = () => {
    const navigate = useNavigate();
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const fetchShopOrders = async (showLoading = false) => {
        if (showLoading) {
            setLoading(true);
            setError('');
        }
        try {
            const response = await axios.get(`${serverUrl}/api/order/get-shop`, {
                withCredentials: true
            });
            setOrders(response.data);
        } catch (err) {
            console.error("Failed to fetch shop orders:", err);
            if (showLoading) {
                setError(err?.response?.data?.message || 'Failed to load shop orders.');
            }
        } finally {
            if (showLoading) {
                setLoading(false);
            }
        }
    };

    useEffect(() => {
        fetchShopOrders(true);
        const interval = setInterval(() => {
            fetchShopOrders(false);
        }, 3000); // Live update every 3 seconds
        return () => clearInterval(interval);
    }, []);

    const handleStatusChange = async (orderId, newStatus) => {
        try {
            await axios.put(`${serverUrl}/api/order/update-status/${orderId}`, {
                status: newStatus
            }, {
                withCredentials: true
            });
            fetchShopOrders(false);
        } catch (err) {
            alert(err?.response?.data?.message || 'Failed to update order status.');
            console.error(err);
        }
    };

    const formatDate = (dateStr) => {
        const d = new Date(dateStr);
        return d.toLocaleString('en-GB', { 
            day: '2-digit', 
            month: 'short', 
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    const getItemImage = (image) => {
        const imgUrl = image?.secure_url || image;
        if (!imgUrl || imgUrl === 'undefined' || imgUrl === 'null' || String(imgUrl).trim() === '') {
            return '/placeholder.png';
        }
        return imgUrl;
    };

    const getStatusColor = (status) => {
        switch (status?.toLowerCase()) {
            case 'pending': return 'text-blue-500 border-blue-200 bg-blue-50/30';
            case 'confirmed': return 'text-indigo-600 border-indigo-200 bg-indigo-50/30';
            case 'preparing': return 'text-purple-600 border-purple-200 bg-purple-50/30';
            case 'out for delivery': return 'text-yellow-600 border-yellow-200 bg-yellow-50/30';
            case 'delivered': return 'text-green-600 border-green-200 bg-green-50/30';
            case 'cancelled': return 'text-red-600 border-red-200 bg-red-50/30';
            default: return 'text-gray-600 border-gray-200 bg-gray-50/30';
        }
    };

    const activeOrders = orders.filter(order => order.status?.toLowerCase()?.trim() !== 'cancelled');

    return (
        <div className="w-full min-h-screen bg-gradient-to-br from-[#fffcfb] via-[#fff9f6] to-[#fff5f1] py-24 px-4 sm:px-6">
            <div className="max-w-4xl mx-auto">
                <button 
                    onClick={() => navigate('/')} 
                    className="flex items-center gap-2 text-xs font-bold text-gray-500 uppercase tracking-wider hover:text-gray-800 transition-colors mb-8 cursor-pointer bg-white border border-gray-200 px-4 py-2.5 rounded-xl shadow-sm hover:shadow transition-all"
                >
                    <FaArrowLeft />
                    <span>Back to Dashboard</span>
                </button>

                <div className="flex justify-between items-center mb-8">
                    <div>
                        <h1 className="text-3xl font-extrabold tracking-tight text-gray-900">Incoming Orders</h1>
                        <p className="text-sm text-gray-500 mt-1">Manage kitchen workflow and update order status</p>
                    </div>
                    <span className="px-4 py-2 bg-orange-50 border border-orange-100 text-[#ff4d2d] rounded-xl text-xs font-extrabold shadow-sm">
                        ACTIVE: {activeOrders.length}
                    </span>
                </div>

                {error && (
                    <div className="mb-6 p-4 bg-red-50 border border-red-150 text-red-700 rounded-xl text-xs font-semibold text-center animate-pulse">
                        {error}
                    </div>
                )}

                {loading && orders.length === 0 ? (
                    <div className="text-center py-16 bg-white rounded-2xl border border-gray-150 shadow-sm">
                        <ClipLoader size={30} color="#ff4d2d" />
                        <p className="text-gray-500 mt-4 font-semibold text-sm">Loading incoming orders...</p>
                    </div>
                ) : activeOrders.length === 0 ? (
                    <div className="text-center p-12 bg-white rounded-2xl border border-gray-150 shadow-sm">
                        <p className="text-gray-500 text-base font-semibold">No active orders at your shop right now.</p>
                    </div>
                ) : (
                    <div className="space-y-6">
                        {activeOrders.map((order) => (
                            <div key={order._id} className="bg-white border border-gray-150 rounded-2xl p-6 shadow-sm hover:shadow-md transition-all duration-300">
                                {/* Header: Order ID, Payment Method, Status dropdown */}
                                <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start pb-4 border-b border-gray-100 mb-6 gap-4">
                                    <div>
                                        <h3 className="font-extrabold text-lg text-gray-800">Order #{order._id.slice(-6).toUpperCase()}</h3>
                                        <p className="text-xs text-gray-400 font-medium mt-1">Received: {formatDate(order.createdAt)}</p>
                                    </div>
                                    <div className="flex flex-wrap items-center gap-3 sm:self-start">
                                        <div className="text-right">
                                            <span className="text-[10px] font-bold text-gray-400 tracking-wider block uppercase">{order.paymentMethod}</span>
                                            <span className="text-xs text-gray-500 font-semibold">Status:</span>
                                        </div>
                                        <select
                                            value={order.status}
                                            disabled={order.status === 'Delivered'}
                                            onChange={(e) => handleStatusChange(order._id, e.target.value)}
                                            className={`rounded-xl border px-3 py-1.5 text-xs font-bold focus:border-[#ff4d2d] focus:outline-none bg-white cursor-pointer shadow-sm transition-all ${getStatusColor(order.status)}`}
                                        >
                                            <option value="Pending" disabled={(statusRanks[order.status] ?? 0) > 0}>Pending</option>
                                            <option value="Preparing" disabled={(statusRanks[order.status] ?? 0) > 1}>Preparing</option>
                                            <option value="Out for Delivery" disabled={(statusRanks[order.status] ?? 0) > 2}>Out for Delivery</option>
                                            {order.status === 'Delivered' && <option value="Delivered">Delivered</option>}
                                            <option value="Cancelled" disabled={(statusRanks[order.status] ?? 0) > 0}>Cancelled</option>
                                        </select>
                                    </div>
                                </div>

                                {/* Body: Customer Details, Delivery Address, and Rider Info */}
                                <div className={`grid grid-cols-1 ${order.deliveryBoy ? 'md:grid-cols-3' : 'md:grid-cols-2'} gap-6 mb-6 p-4 bg-gray-50/50 rounded-xl border border-gray-100`}>
                                    <div>
                                        <h4 className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                                            <FaUser size={11} className="text-gray-400" />
                                            <span>Customer Details</span>
                                        </h4>
                                        <p className="text-sm font-extrabold text-gray-800">{order.user?.fullName || 'Customer Name'}</p>
                                        <p className="text-xs text-gray-500 font-semibold mt-1">{order.user?.mobile ? `Call: ${order.user.mobile}` : 'No Mobile'}</p>
                                        <p className="text-xs text-gray-400 font-semibold mt-0.5">{order.user?.email || 'N/A'}</p>
                                    </div>
                                    <div>
                                        <h4 className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                                            <FaLocationDot size={11} className="text-gray-400" />
                                            <span>Delivery Address</span>
                                        </h4>
                                        <p className="text-sm font-bold text-gray-800 leading-tight">{order.address}</p>
                                        <p className="text-xs text-gray-400 font-semibold mt-1">{order.city}, {order.state}</p>
                                    </div>
                                    {order.deliveryBoy && (
                                        <div>
                                            <h4 className="text-[10px] font-bold text-[#ff4d2d] uppercase tracking-wider mb-2 flex items-center gap-1.5">
                                                <MdDeliveryDining size={12} className="text-[#ff4d2d]" />
                                                <span>Delivery Partner</span>
                                            </h4>
                                            <p className="text-sm font-extrabold text-gray-850">{order.deliveryBoy.fullName}</p>
                                            <p className="text-xs text-gray-400 font-semibold mt-1">Call: {order.deliveryBoy.mobile}</p>
                                        </div>
                                    )}
                                </div>

                                {/* Items List */}
                                <div className="space-y-3">
                                    <h4 className="text-[10px] font-bold text-gray-400 uppercase tracking-wider flex items-center gap-1.5">
                                        <FaCircleInfo size={11} className="text-gray-400" />
                                        <span>Order Items</span>
                                    </h4>
                                    <div className="flex flex-wrap gap-4">
                                        {order.items.map((item, itemIdx) => (
                                            <div key={itemIdx} className="border border-gray-150 rounded-xl p-3 flex flex-col gap-2 w-[160px] bg-white flex-shrink-0 shadow-sm">
                                                <img 
                                                    src={getItemImage(item.image)} 
                                                    alt={item.name} 
                                                    className="w-full h-24 object-cover rounded-lg border border-gray-100"
                                                    onError={(e) => { e.target.src = '/placeholder.png' }}
                                                />
                                                <div className="text-left mt-1">
                                                    <div className="font-extrabold text-xs text-gray-800 truncate" title={item.name}>{item.name}</div>
                                                    <div className="text-[10px] text-gray-500 mt-1 font-semibold">
                                                        Qty: {item.quantity} × ₹{item.price}
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                {/* Footer: Revenue */}
                                <div className="flex justify-between items-center pt-5 border-t border-gray-100 mt-6">
                                    <span className="text-[10px] text-gray-400 font-medium">Ref ID: {order._id}</span>
                                    <div className="text-right">
                                        <span className="text-[10px] text-gray-450 font-bold block uppercase tracking-wider">Revenue</span>
                                        <div className="font-black text-green-600 text-xl mt-0.5">₹{order.totalAmount}</div>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
};

export default OwnerOrders;
