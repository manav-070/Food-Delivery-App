import React, { useEffect, useState, useRef } from 'react';
import axios from 'axios';
import { serverUrl } from '../config';
import { FaLocationDot, FaUser, FaCircleInfo, FaCheck, FaXmark, FaWallet, FaArrowRightFromBracket } from 'react-icons/fa6';
import { MdDeliveryDining, MdOutlineReceiptLong } from 'react-icons/md';
import { useSelector, useDispatch } from 'react-redux';
import { setUserData } from '../redux/userSlice';
import { useNavigate } from 'react-router-dom';
import { ClipLoader } from 'react-spinners';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

const getStableDistance = (order) => {
    // Generate a deterministic distance in km between 2.5 and 15.0 based on order ID
    const orderId = order._id;
    let hash = 0;
    for (let i = 0; i < orderId.length; i++) {
        hash = orderId.charCodeAt(i) + ((hash << 5) - hash);
    }
    const min = 2.5; 
    const max = 15.0; 
    const distance = min + (Math.abs(hash) % 100) / 100 * (max - min);
    return parseFloat(distance.toFixed(1));
};

const getDeliveryEarnings = (order) => {
    const distance = getStableDistance(order);
    return parseFloat((distance * 10).toFixed(0));
};

const DeliveryBoyDashboard = () => {
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const userData = useSelector((state) => state.user?.userData);

    const [activeTab, setActiveTab] = useState('available');
    const [availableOrders, setAvailableOrders] = useState([]);
    const [myOrders, setMyOrders] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [todayEarnings, setTodayEarnings] = useState(0);
    const [completedToday, setCompletedToday] = useState(0);

    const [trackingOrderId, setTrackingOrderId] = useState(null);
    const [mapCoords, setMapCoords] = useState(null);
    const [shopCoords, setShopCoords] = useState(null);
    const [boyCoords, setBoyCoords] = useState(null);
    const [loadingMap, setLoadingMap] = useState(false);

    // OTP verification modal states
    const [verifyingOrderId, setVerifyingOrderId] = useState(null);
    const [enteredOtp, setEnteredOtp] = useState('');
    const [otpError, setOtpError] = useState('');
    const [otpLoading, setOtpLoading] = useState(false);

    const modalMapRef = useRef(null);
    const modalMapInstance = useRef(null);
    const lastMapGeocodeKey = useRef('');

    const trackingOrder = 
        activeTab === 'available' 
            ? availableOrders.find(o => o._id === trackingOrderId) 
            : myOrders.find(o => o._id === trackingOrderId);

    const fetchAvailable = async (showLoading = false) => {
        if (showLoading) setLoading(true);
        try {
            const response = await axios.get(`${serverUrl}/api/order/available-deliveries`, {
                withCredentials: true
            });
            setAvailableOrders(response.data);
        } catch (err) {
            console.error("Failed to fetch available deliveries:", err);
            if (showLoading) setError('Failed to load available deliveries.');
        } finally {
            if (showLoading) setLoading(false);
        }
    };

    const fetchMyDeliveries = async (showLoading = false) => {
        if (showLoading) setLoading(true);
        try {
            const response = await axios.get(`${serverUrl}/api/order/my-deliveries`, {
                withCredentials: true
            });
            setMyOrders(response.data);
        } catch (err) {
            console.error("Failed to fetch my deliveries:", err);
            if (showLoading) setError('Failed to load your deliveries.');
        } finally {
            if (showLoading) setLoading(false);
        }
    };

    const fetchTodayEarnings = async () => {
        try {
            const response = await axios.get(`${serverUrl}/api/order/today-earnings`, {
                withCredentials: true
            });
            setTodayEarnings(response.data.todayEarnings);
            setCompletedToday(response.data.completedToday);
        } catch (err) {
            console.error("Failed to fetch today earnings:", err);
        }
    };

    // Live update polling
    useEffect(() => {
        fetchAvailable(true);
        fetchMyDeliveries(true);
        fetchTodayEarnings();

        const interval = setInterval(() => {
            fetchAvailable(false);
            fetchMyDeliveries(false);
            fetchTodayEarnings();
        }, 3000); // 3 seconds poll

        return () => clearInterval(interval);
    }, []);

    // Update delivery boy live location periodically when there are active deliveries
    useEffect(() => {
        const activeDeliveries = myOrders.filter(o => o.status === 'Out for Delivery');
        if (activeDeliveries.length === 0) return;

        const updateLocations = () => {
            if (!navigator.geolocation) return;

            navigator.geolocation.getCurrentPosition((position) => {
                const lat = position.coords.latitude;
                const lng = position.coords.longitude;

                activeDeliveries.forEach(async (order) => {
                    try {
                        await axios.put(`${serverUrl}/api/order/update-rider-location/${order._id}`, {
                            lat,
                            lng
                        }, {
                            withCredentials: true
                        });
                    } catch (err) {
                        console.error("Failed to update rider location for order:", order._id, err);
                    }
                });
            }, (err) => {
                console.error("Geolocation error in DeliveryBoyDashboard:", err);
            }, {
                enableHighAccuracy: true
            });
        };

        // Run immediately, then every 5 seconds
        updateLocations();
        const interval = setInterval(updateLocations, 5000);
        return () => clearInterval(interval);
    }, [myOrders]);

    // Geocode addresses when map modal is opened
    useEffect(() => {
        if (!trackingOrderId) {
            setMapCoords(null);
            setShopCoords(null);
            setBoyCoords(null);
            lastMapGeocodeKey.current = '';
            return;
        }

        const currentOrder = 
            availableOrders.find(o => o._id === trackingOrderId) || 
            myOrders.find(o => o._id === trackingOrderId);

        if (!currentOrder) return;

        const shopAddress = currentOrder.shop?.address || currentOrder.items?.[0]?.shop?.address || '';
        const geocodeKey = [
            currentOrder._id,
            currentOrder.address,
            currentOrder.city,
            currentOrder.state,
            shopAddress
        ].join('|');
        if (lastMapGeocodeKey.current === geocodeKey) return;
        lastMapGeocodeKey.current = geocodeKey;

        const fetchCoords = async () => {
            setLoadingMap(true);
            setMapCoords(null);
            setShopCoords(null);
            try {
                // 1. Geocode customer location
                const query = `${currentOrder.address}, ${currentOrder.city}, ${currentOrder.state}`;
                const response = await axios.post(`${serverUrl}/api/user/geocode`, {
                    query
                }, { withCredentials: true });
                const userCoordinates = response.data?.coordinates;
                const userLatLon = Array.isArray(userCoordinates) ? userCoordinates : null;
                setMapCoords(userLatLon);

                // 2. Geocode shop location
                if (shopAddress) {
                    const shopQuery = `${shopAddress}, ${currentOrder.city}, ${currentOrder.state}`;
                    const shopRes = await axios.post(`${serverUrl}/api/user/geocode`, {
                        query: shopQuery
                    }, { withCredentials: true });
                    if (Array.isArray(shopRes.data?.coordinates)) {
                        setShopCoords(shopRes.data.coordinates);
                    } else {
                        setShopCoords(null);
                    }
                } else {
                    setShopCoords(null);
                }

                // 3. Get live rider position
                if (navigator.geolocation) {
                    navigator.geolocation.getCurrentPosition((pos) => {
                        setBoyCoords([pos.coords.latitude, pos.coords.longitude]);
                    }, (err) => {
                        console.error("Live rider coordinate map loading error:", err);
                    });
                }
            } catch (err) {
                console.error("Geocoding error:", err);
                setMapCoords(null);
                setShopCoords(null);
            } finally {
                setLoadingMap(false);
            }
        };
        fetchCoords();
    }, [trackingOrderId, availableOrders, myOrders]);

    // Initialize map with multi-marker pickup, delivery, live rider position, and connecting route line
    useEffect(() => {
        if (!mapCoords || !shopCoords || !modalMapRef.current) return;

        const currentOrder = 
            availableOrders.find(o => o._id === trackingOrderId) || 
            myOrders.find(o => o._id === trackingOrderId);

        if (!currentOrder) return;

        if (modalMapInstance.current) {
            modalMapInstance.current.remove();
        }

        // Configure custom DivIcons
        const restaurantIcon = L.divIcon({
            html: `<div style="background-color: #ff4d2d; color: white; padding: 6px; border-radius: 50%; width: 32px; height: 32px; display: flex; align-items: center; justify-content: center; border: 2px solid white; box-shadow: 0 2px 4px rgba(0,0,0,0.3); font-size: 14px;">🏪</div>`,
            className: 'custom-div-icon',
            iconSize: [32, 32],
            iconAnchor: [16, 16]
        });

        const homeIcon = L.divIcon({
            html: `<div style="background-color: #10b981; color: white; padding: 6px; border-radius: 50%; width: 32px; height: 32px; display: flex; align-items: center; justify-content: center; border: 2px solid white; box-shadow: 0 2px 4px rgba(0,0,0,0.3); font-size: 14px;">🏠</div>`,
            className: 'custom-div-icon',
            iconSize: [32, 32],
            iconAnchor: [16, 16]
        });

        // Centering midpoint
        const midpoint = [
            (mapCoords[0] + shopCoords[0]) / 2,
            (mapCoords[1] + shopCoords[1]) / 2
        ];

        const map = L.map(modalMapRef.current).setView(midpoint, 14);
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '&copy; OpenStreetMap contributors'
        }).addTo(map);

        // Restaurant Marker
        L.marker(shopCoords, { icon: restaurantIcon }).addTo(map)
            .bindPopup(`<b>Pickup Point:</b><br/>${currentOrder.shop?.name || 'Restaurant'}`);

        // Customer Marker
        L.marker(mapCoords, { icon: homeIcon }).addTo(map)
            .bindPopup(`<b>Delivery Address:</b><br/>${currentOrder.address}`);

        // Live Rider Marker
        if (boyCoords) {
            const riderIcon = L.divIcon({
                html: `<div style="background-color: #3b82f6; color: white; padding: 6px; border-radius: 50%; width: 32px; height: 32px; display: flex; align-items: center; justify-content: center; border: 2px solid white; box-shadow: 0 2px 4px rgba(0,0,0,0.3); font-size: 14px;">🚴</div>`,
                className: 'custom-div-icon',
                iconSize: [32, 32],
                iconAnchor: [16, 16]
            });
            L.marker(boyCoords, { icon: riderIcon }).addTo(map)
                .bindPopup(`<b>My Location</b>`);
        }

        // Route Polyline
        L.polyline([shopCoords, mapCoords], {
            color: '#ff4d2d',
            weight: 3,
            opacity: 0.7,
            dashArray: '5, 8'
        }).addTo(map);

        modalMapInstance.current = map;

        return () => {
            if (modalMapInstance.current) {
                modalMapInstance.current.remove();
                modalMapInstance.current = null;
            }
        };
    }, [mapCoords, shopCoords, boyCoords]);

    const handleAccept = async (orderId) => {
        try {
            await axios.put(`${serverUrl}/api/order/accept-delivery/${orderId}`, {}, {
                withCredentials: true
            });
            fetchAvailable(false);
            fetchMyDeliveries(false);
        } catch (err) {
            alert(err?.response?.data?.message || 'Failed to accept order.');
        }
    };

    const handleComplete = (orderId) => {
        setVerifyingOrderId(orderId);
        setEnteredOtp('');
        setOtpError('');
    };

    const submitOtpVerification = async (e) => {
        e.preventDefault();
        if (!enteredOtp || enteredOtp.trim().length !== 4) {
            setOtpError("Please enter a valid 4-digit OTP.");
            return;
        }

        setOtpLoading(true);
        setOtpError('');
        try {
            await axios.put(`${serverUrl}/api/order/complete-delivery/${verifyingOrderId}`, {
                otp: enteredOtp.trim()
            }, {
                withCredentials: true
            });
            setVerifyingOrderId(null);
            fetchAvailable(false);
            fetchMyDeliveries(false);
        } catch (err) {
            setOtpError(err?.response?.data?.message || 'Verification failed.');
        } finally {
            setOtpLoading(false);
        }
    };

    const getItemImage = (image) => {
        const imgUrl = image?.secure_url || image;
        if (!imgUrl || imgUrl === 'undefined' || imgUrl === 'null' || String(imgUrl).trim() === '') {
            return '/placeholder.png';
        }
        return imgUrl;
    };

    const formatDate = (dateStr) => {
        const d = new Date(dateStr);
        return d.toLocaleString('en-GB', { 
            day: '2-digit', 
            month: 'short', 
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    return (
        <div className="w-full min-h-screen bg-gradient-to-br from-[#fffcfb] via-[#fff9f6] to-[#fff5f1] py-28 px-4 sm:px-6 relative">
            {/* Delivery Boy Navigation Bar */}
            <div className="w-full h-20 flex items-center justify-between px-5 md:px-10 fixed top-0 left-0 z-50 bg-white/80 backdrop-blur-md shadow-sm border-b border-orange-100/30">
                <div className="flex items-center gap-2.5 cursor-pointer" onClick={() => navigate('/')}>
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-[#ff4d2d] to-[#ff7a55] flex items-center justify-center text-white shadow-md shadow-orange-500/20">
                        <MdDeliveryDining size={24} />
                    </div>
                    <h1 className="text-xl font-extrabold tracking-tight text-gray-900">
                        Bingo<span className="text-[#ff4d2d]">Rider</span>
                    </h1>
                </div>

                {/* Rider Info & Today Earnings Dashboard */}
                <div className="flex items-center gap-4 sm:gap-6">
                    {/* Basic Info */}
                    {userData && (
                        <div className="hidden md:flex flex-col text-right">
                            <span className="font-extrabold text-gray-800 text-sm">{userData.fullName}</span>
                            <span className="text-[10px] text-gray-400 font-semibold uppercase tracking-wider">ID: {userData._id?.slice(-6).toUpperCase()}</span>
                        </div>
                    )}

                    {/* Today's Earnings Card */}
                    <div className="flex items-center gap-3 px-4 py-2 bg-emerald-50/60 border border-emerald-100 rounded-xl shadow-sm text-emerald-800">
                        <div className="w-7 h-7 rounded-lg bg-emerald-500 flex items-center justify-center text-white shadow-sm shadow-emerald-500/10">
                            <FaWallet size={12} />
                        </div>
                        <div className="flex flex-col text-left leading-tight">
                            <span className="text-[9px] text-emerald-600 font-bold uppercase tracking-wider">Today's Payout</span>
                            <span className="font-black text-sm mt-0.5">₹{todayEarnings}</span>
                        </div>
                        <span className="hidden sm:inline-block text-[9px] px-2 py-0.5 bg-emerald-100 text-emerald-700 font-bold rounded-lg border border-emerald-200">
                            {completedToday} Orders
                        </span>
                    </div>

                    {/* Logout Button */}
                    <button 
                        onClick={async () => {
                            try {
                                await axios.get(`${serverUrl}/api/auth/signout`, { withCredentials: true });
                                dispatch(setUserData(null));
                                navigate('/signin');
                            } catch (err) {
                                console.error("Signout error:", err);
                            }
                        }}
                        className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-red-50 text-red-600 hover:bg-red-100 transition-colors text-xs font-bold shadow-sm cursor-pointer border border-red-200/40"
                        title="Sign Out"
                    >
                        <FaArrowRightFromBracket size={13} />
                        <span className="hidden sm:inline">Sign Out</span>
                    </button>
                </div>
            </div>

            <div className="max-w-4xl mx-auto">
                {/* Header */}
                <div className="flex justify-between items-center mb-8">
                    <div>
                        <h1 className="text-3xl font-extrabold tracking-tight text-gray-900 flex items-center gap-3">
                            <span>Rider Dashboard</span>
                        </h1>
                        <p className="text-gray-500 text-sm mt-1.5 font-medium">Manage assignments, track locations, and view payout statistics.</p>
                    </div>
                </div>

                {/* Tabs selection */}
                <div className="flex border border-gray-200 mb-8 bg-white rounded-xl shadow-sm p-1 max-w-md">
                    <button 
                        onClick={() => { setActiveTab('available'); setError(''); }}
                        className={`flex-1 py-2.5 text-center font-bold text-sm cursor-pointer transition-all rounded-lg ${activeTab === 'available' ? 'bg-[#ff4d2d] text-white shadow-md' : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'}`}
                    >
                        Available Deliveries ({availableOrders.length})
                    </button>
                    <button 
                        onClick={() => { setActiveTab('my'); setError(''); }}
                        className={`flex-1 py-2.5 text-center font-bold text-sm cursor-pointer transition-all rounded-lg ${activeTab === 'my' ? 'bg-[#ff4d2d] text-white shadow-md' : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'}`}
                    >
                        My Assignments ({myOrders.filter(o => o.status !== 'Delivered').length})
                    </button>
                </div>

                {error && (
                    <div className="mb-6 p-4 bg-red-50 border border-red-150 text-red-700 rounded-xl text-xs font-semibold">
                        {error}
                    </div>
                )}

                {/* Main list */}
                {loading && availableOrders.length === 0 && myOrders.length === 0 ? (
                    <div className="text-center py-16 bg-white rounded-2xl border border-gray-150 shadow-sm">
                        <ClipLoader size={30} color="#ff4d2d" />
                        <p className="text-gray-500 mt-4 font-semibold text-sm">Loading deliveries...</p>
                    </div>
                ) : (
                    activeTab === 'available' ? (
                        availableOrders.length === 0 ? (
                            <div className="text-center p-12 bg-white rounded-2xl border border-gray-150 shadow-sm">
                                <p className="text-gray-500 text-base font-semibold mb-1">No available deliveries at the moment.</p>
                                <p className="text-gray-400 text-xs font-medium">Keep this page open to receive live order updates.</p>
                            </div>
                        ) : (
                            <div className="space-y-6">
                                {availableOrders.map((order) => (
                                    <div key={order._id} className="bg-white border border-gray-150 rounded-2xl p-6 shadow-sm hover:shadow-md transition-all duration-300">
                                        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start pb-4 border-b border-gray-100 mb-6 gap-4">
                                            <div>
                                                <h3 className="font-extrabold text-lg text-gray-800">Order #{order._id.slice(-6).toUpperCase()}</h3>
                                                <p className="text-xs text-gray-400 font-medium mt-1">Ready since: {formatDate(order.updatedAt)}</p>
                                            </div>
                                            <div className="text-right flex flex-col sm:items-end">
                                                <span className="text-[10px] font-bold text-gray-400 tracking-wider uppercase">{order.paymentMethod}</span>
                                                <span className="text-xs text-gray-500 font-bold mt-1">Distance: {getStableDistance(order)} km</span>
                                                <div className="font-black text-green-600 text-lg sm:text-xl mt-1.5 bg-green-50 border border-green-100 rounded-lg px-2.5 py-0.5 inline-block">
                                                    ₹{getDeliveryEarnings(order)}
                                                </div>
                                            </div>
                                        </div>

                                        {/* Address and Restaurant details */}
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6 p-5 bg-orange-50/10 rounded-2xl border border-orange-50">
                                            <div>
                                                <h4 className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                                                    <FaUser className="text-[#ff4d2d]" size={10} />
                                                    <span>Customer Delivery Location</span>
                                                </h4>
                                                <p className="text-sm font-bold text-gray-800">{order.address}</p>
                                                <p className="text-xs text-gray-500 mt-1 font-semibold">{order.city}, {order.state}</p>
                                            </div>
                                            <div>
                                                <h4 className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                                                    <MdDeliveryDining className="text-[#ff4d2d]" size={12} />
                                                    <span>Restaurant Pickup Location</span>
                                                </h4>
                                                <p className="text-sm font-extrabold text-gray-800">{order.shop?.name || 'Restaurant'}</p>
                                                <p className="text-xs text-gray-500 mt-1 font-semibold">{order.shop?.address || 'N/A'}</p>
                                            </div>
                                        </div>

                                        {/* Item list */}
                                        <div className="space-y-4 mb-6">
                                            <h4 className="text-[10px] font-bold text-gray-400 uppercase tracking-wider flex items-center gap-1.5">
                                                <FaCircleInfo className="text-gray-400" size={10} />
                                                <span>Items Summary</span>
                                            </h4>
                                            <div className="flex flex-wrap gap-4">
                                                {order.items.map((item, itemIdx) => (
                                                    <div key={itemIdx} className="border border-gray-150 rounded-xl p-3 flex flex-col gap-2 w-[160px] bg-white shadow-sm flex-shrink-0">
                                                        <img 
                                                            src={getItemImage(item.image)} 
                                                            alt={item.name} 
                                                            className="w-full h-24 object-cover rounded-lg border border-gray-100"
                                                            onError={(e) => { e.target.src = '/placeholder.png' }}
                                                        />
                                                        <div className="text-left mt-1">
                                                            <div className="font-extrabold text-xs text-gray-800 truncate" title={item.name}>{item.name}</div>
                                                            <div className="text-[10px] text-gray-500 mt-1 font-bold">
                                                                Qty: {item.quantity}
                                                            </div>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>

                                        <div className="flex justify-between items-center pt-5 border-t border-gray-100 mt-6">
                                            <button 
                                                onClick={() => setTrackingOrderId(order._id)}
                                                className="px-4 py-2 bg-white border border-gray-200 text-gray-600 text-xs font-bold rounded-xl hover:bg-gray-50 hover:text-gray-800 transition-all cursor-pointer shadow-sm"
                                            >
                                                View Route Map
                                            </button>
                                            <button 
                                                onClick={() => handleAccept(order._id)}
                                                className="px-6 py-2.5 bg-gradient-to-r from-[#ff4d2d] to-[#ff7a55] text-white text-xs font-bold rounded-xl hover:from-[#e03f20] hover:to-[#ff633b] transition-all shadow-md cursor-pointer text-center"
                                            >
                                                Accept Order
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )
                    ) : (
                        myOrders.length === 0 ? (
                            <div className="text-center p-12 bg-white rounded-2xl border border-gray-150 shadow-sm">
                                <p className="text-gray-500 text-base font-semibold mb-1">You have no active deliveries assigned to you.</p>
                                <p className="text-gray-400 text-xs font-medium">Switch to the 'Available Deliveries' tab to accept new orders.</p>
                            </div>
                        ) : (
                            <div className="space-y-6">
                                {myOrders.map((order) => (
                                    <div key={order._id} className="bg-white border border-gray-150 rounded-2xl p-6 shadow-sm hover:shadow-md transition-all duration-300">
                                        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start pb-4 border-b border-gray-100 mb-6 gap-4">
                                            <div>
                                                <h3 className="font-extrabold text-lg text-gray-800">Assignment #{order._id.slice(-6).toUpperCase()}</h3>
                                                <p className="text-xs text-gray-400 font-medium mt-1">Accepted: {formatDate(order.updatedAt)}</p>
                                            </div>
                                            <div className="flex items-center gap-3.5">
                                                <span className={`px-2.5 py-1 text-[10px] font-extrabold rounded-lg border uppercase ${
                                                    order.status === 'Delivered' 
                                                        ? 'bg-green-50 text-green-700 border-green-100' 
                                                        : 'bg-yellow-50 text-yellow-700 border-yellow-100'
                                                }`}>
                                                    {order.status}
                                                </span>
                                                <div className="text-right">
                                                    <span className="text-[10px] text-gray-400 font-bold tracking-wider uppercase block">Payout</span>
                                                    <span className="text-[10px] text-gray-500 font-medium block">({getStableDistance(order)} km)</span>
                                                    <div className="font-black text-green-600 text-lg sm:text-xl mt-0.5">₹{getDeliveryEarnings(order)}</div>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Address and Details */}
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6 p-5 bg-orange-50/10 rounded-2xl border border-orange-50">
                                            <div>
                                                <h4 className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                                                    <FaUser className="text-[#ff4d2d]" size={10} />
                                                    <span>Customer Info</span>
                                                </h4>
                                                <p className="text-sm font-bold text-gray-800">{order.user?.fullName || 'N/A'}</p>
                                                <p className="text-xs text-gray-650 mt-1 font-extrabold">{order.address}</p>
                                                <p className="text-[10px] text-gray-400 font-medium mt-0.5">{order.city}, {order.state} • {order.user?.email || 'N/A'}</p>
                                            </div>
                                            <div>
                                                <h4 className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                                                    <MdDeliveryDining className="text-[#ff4d2d]" size={12} />
                                                    <span>Restaurant Info</span>
                                                </h4>
                                                <p className="text-sm font-extrabold text-gray-800">{order.shop?.name || 'Restaurant'}</p>
                                                <p className="text-xs text-gray-500 mt-1 font-semibold">{order.shop?.address || 'N/A'}</p>
                                            </div>
                                        </div>

                                        {/* Items list */}
                                        <div className="space-y-4 mb-6">
                                            <h4 className="text-[10px] font-bold text-gray-400 uppercase tracking-wider flex items-center gap-1.5">
                                                <FaCircleInfo className="text-gray-400" size={10} />
                                                <span>Items Summary</span>
                                            </h4>
                                            <div className="flex flex-wrap gap-4">
                                                {order.items.map((item, itemIdx) => (
                                                    <div key={itemIdx} className="border border-gray-150 rounded-xl p-3 flex flex-col gap-2 w-[160px] bg-white shadow-sm flex-shrink-0">
                                                        <img 
                                                            src={getItemImage(item.image)} 
                                                            alt={item.name} 
                                                            className="w-full h-24 object-cover rounded-lg border border-gray-100"
                                                            onError={(e) => { e.target.src = '/placeholder.png' }}
                                                        />
                                                        <div className="text-left mt-1">
                                                            <div className="font-extrabold text-xs text-gray-800 truncate" title={item.name}>{item.name}</div>
                                                            <div className="text-[10px] text-gray-500 mt-1 font-bold">
                                                                Qty: {item.quantity}
                                                            </div>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>

                                        {/* Actions footer */}
                                        <div className="flex justify-between items-center pt-5 border-t border-gray-100 mt-6">
                                            <button 
                                                onClick={() => setTrackingOrderId(order._id)}
                                                className="px-4 py-2 bg-white border border-gray-200 text-gray-600 text-xs font-bold rounded-xl hover:bg-gray-50 hover:text-gray-800 transition-all cursor-pointer shadow-sm"
                                            >
                                                View Route Map
                                            </button>
                                            
                                            {order.status !== 'Delivered' && (
                                                <div className="flex gap-3">
                                                    <button 
                                                        onClick={() => handleComplete(order._id)}
                                                        className="px-6 py-2.5 bg-green-600 text-white text-xs font-bold rounded-xl hover:bg-green-700 transition-all shadow-md cursor-pointer flex items-center gap-1.5"
                                                    >
                                                        <FaCheck size={10} />
                                                        <span>Mark as Delivered</span>
                                                    </button>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )
                    )
                )}
            </div>

            {/* Map Modal */}
            {trackingOrderId && trackingOrder && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
                    <div className="bg-white rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl relative flex flex-col max-h-[90vh] border border-gray-100 animate-in fade-in zoom-in-95 duration-150">
                        
                        <div className="p-6 border-b border-gray-100 flex items-center justify-between">
                            <div className="text-left">
                                <h3 className="font-extrabold text-lg text-gray-900">Delivery Route Map #{trackingOrder._id.slice(-6).toUpperCase()}</h3>
                                <p className="text-xs text-gray-400 font-semibold mt-1">{trackingOrder.address}, {trackingOrder.city}</p>
                            </div>
                            <button 
                                onClick={() => setTrackingOrderId(null)}
                                className="p-2 hover:bg-gray-100 rounded-xl transition-colors cursor-pointer text-gray-400 hover:text-gray-800"
                                aria-label="Close map modal"
                            >
                                <FaXmark size={16} />
                            </button>
                        </div>

                        <div className="p-6 overflow-y-auto space-y-6 flex-1">
                            <div className="space-y-2.5">
                                <div className="relative w-full h-[300px] rounded-xl overflow-hidden border border-gray-200 shadow-inner bg-gray-50 flex items-center justify-center">
                                    {loadingMap && (
                                        <div className="absolute z-10 text-gray-500 font-semibold text-xs animate-pulse">
                                            Geocoding address details...
                                        </div>
                                    )}
                                    {!loadingMap && (!mapCoords || !shopCoords) && (
                                        <div className="absolute z-10 px-4 text-center text-sm text-gray-500">
                                            Map locations are unavailable for this address.
                                        </div>
                                    )}
                                    <div 
                                        ref={modalMapRef} 
                                        style={{ height: '100%', width: '100%', zIndex: 1 }}
                                    />
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* OTP Verification Modal */}
            {verifyingOrderId && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-in fade-in duration-200">
                    <div className="bg-white rounded-2xl w-full max-w-sm overflow-hidden shadow-2xl relative flex flex-col border border-gray-100 animate-in fade-in zoom-in-95 duration-150">
                        
                        <div className="p-6 border-b border-gray-100 flex items-center justify-between">
                            <div className="text-left">
                                <h3 className="font-extrabold text-lg text-gray-900">Verify Order Delivery</h3>
                                <p className="text-xs text-gray-400 font-semibold mt-1">Please ask the customer for their 4-digit code.</p>
                            </div>
                            <button 
                                onClick={() => setVerifyingOrderId(null)}
                                className="p-2 hover:bg-gray-100 rounded-xl transition-colors cursor-pointer text-gray-400 hover:text-gray-800"
                                aria-label="Close OTP modal"
                            >
                                <FaXmark size={16} />
                            </button>
                        </div>

                        <form onSubmit={submitOtpVerification} className="p-6 space-y-4">
                            <div className="text-left space-y-2">
                                <label htmlFor="delivery-otp" className="block text-xs font-semibold text-gray-500 uppercase tracking-wider text-center">
                                    Delivery Verification OTP
                                </label>
                                <input 
                                    type="text" 
                                    id="delivery-otp"
                                    maxLength="4"
                                    value={enteredOtp}
                                    onChange={(e) => setEnteredOtp(e.target.value.replace(/\D/g, ''))}
                                    placeholder="Enter 4-digit OTP"
                                    className="w-full rounded-xl border border-gray-200 bg-gray-50/50 px-4 py-3 text-center text-xl font-bold tracking-widest focus:bg-white focus:border-[#ff4d2d] focus:ring-4 focus:ring-[#ff4d2d]/10 transition-all outline-none"
                                    required
                                />
                            </div>

                            {otpError && (
                                <p className="text-red-500 text-xs font-semibold text-center bg-red-50 py-2 px-3 rounded-lg border border-red-150 animate-pulse">
                                    {otpError}
                                </p>
                            )}

                            <div className="flex gap-3 pt-2">
                                <button 
                                    type="button"
                                    onClick={() => setVerifyingOrderId(null)}
                                    className="flex-1 py-2.5 bg-gray-50 hover:bg-gray-100 border border-gray-200 text-gray-600 font-bold rounded-xl text-xs transition-colors cursor-pointer"
                                >
                                    Cancel
                                </button>
                                <button 
                                    type="submit"
                                    disabled={otpLoading}
                                    className="flex-1 py-2.5 bg-gradient-to-r from-[#ff4d2d] to-[#ff7a55] hover:from-[#e03f20] hover:to-[#ff633b] text-white font-bold rounded-xl text-xs shadow-md transition-all cursor-pointer flex items-center justify-center gap-1.5"
                                >
                                    {otpLoading ? (
                                        <ClipLoader size={14} color="#fff" />
                                    ) : (
                                        <>
                                            <FaCheck size={10} />
                                            <span>Verify & Deliver</span>
                                        </>
                                    )}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default DeliveryBoyDashboard;
