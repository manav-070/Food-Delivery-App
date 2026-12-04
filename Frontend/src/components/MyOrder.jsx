import React, { useEffect, useState, useRef } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { increaseQuantity, decreaseQuantity } from '../redux/userSlice';
import { setOrders } from '../redux/orderSlice';
import axios from 'axios';
import { serverUrl } from '../config';
import { FaArrowLeft, FaXmark, FaCheck, FaLocationDot, FaStar } from 'react-icons/fa6';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { MdDeliveryDining } from 'react-icons/md';
import { ClipLoader } from 'react-spinners';

const MyOrder = () => {
    const dispatch = useDispatch();
    const navigate = useNavigate();
    
    const { cartItems = [] } = useSelector(state => state.user);
    const { orders = [] } = useSelector(state => state.order);

    const [activeTab, setActiveTab] = useState(cartItems.length > 0 ? 'cart' : 'history');
    const [fetchingOrders, setFetchingOrders] = useState(false);
    const [trackingOrderId, setTrackingOrderId] = useState(null);
    const trackingOrder = orders.find(o => o._id === trackingOrderId);
    const [mapCoords, setMapCoords] = useState(null);
    const [shopCoords, setShopCoords] = useState(null);
    const [boyCoords, setBoyCoords] = useState(null);
    const [loadingMap, setLoadingMap] = useState(false);
    const [rating, setRating] = useState(0);
    const [review, setReview] = useState('');
    const [submittingRating, setSubmittingRating] = useState(false);
    const [ratingSuccess, setRatingSuccess] = useState('');
    const [ratingError, setRatingError] = useState('');

    const modalMapRef = useRef(null);
    const modalMapInstance = useRef(null);
    const shopMarkerRef = useRef(null);
    const userMarkerRef = useRef(null);
    const boyMarkerRef = useRef(null);
    const routeLineRef = useRef(null);

    const totalAmount = cartItems.reduce((total, item) => total + (item.price * item.quantity), 0);
    const activeOrders = orders.filter(order => order.status?.toLowerCase()?.trim() !== 'cancelled');

    const handleSubmitRating = async (e) => {
        e.preventDefault();
        if (rating === 0) {
            setRatingError("Please select a star rating.");
            return;
        }
        setSubmittingRating(true);
        setRatingError('');
        setRatingSuccess('');
        try {
            await axios.put(`${serverUrl}/api/order/rate/${trackingOrderId}`, {
                rating,
                review
            }, {
                withCredentials: true
            });
            setRatingSuccess("Thank you! Your rating has been submitted.");
            fetchOrders(); // Refresh order details to populate rating
        } catch (err) {
            setRatingError(err?.response?.data?.message || "Failed to submit rating.");
        } finally {
            setSubmittingRating(false);
        }
    };

    const fetchOrders = async (showLoading = false) => {
        if (showLoading) setFetchingOrders(true);
        try {
            const response = await axios.get(`${serverUrl}/api/order/get-my`, {
                withCredentials: true
            });
            dispatch(setOrders(response.data));
        } catch (err) {
            console.error("Failed to fetch orders:", err);
        } finally {
            if (showLoading) setFetchingOrders(false);
        }
    };

    useEffect(() => {
        fetchOrders(true);
        const interval = setInterval(() => {
            fetchOrders(false);
        }, 3000); // Live updates every 3 seconds
        return () => clearInterval(interval);
    }, [dispatch]);

    useEffect(() => {
        console.log("MyOrder: Loaded orders list:", orders);
    }, [orders]);

    // Geocode order and shop addresses when a tracking order is selected
    useEffect(() => {
        if (!trackingOrderId) {
            setMapCoords(null);
            setShopCoords(null);
            setRating(0);
            setReview('');
            setRatingSuccess('');
            setRatingError('');
            return;
        }

        const currentOrder = orders.find(o => o._id === trackingOrderId);
        if (!currentOrder) return;

        const fetchCoords = async () => {
            setLoadingMap(true);
            setMapCoords(null);
            setShopCoords(null);
            try {
                // 1. Geocode customer address
                const userQuery = `${currentOrder.address}, ${currentOrder.city}, ${currentOrder.state}`;
                const userRes = await axios.post(`${serverUrl}/api/user/geocode`, {
                    query: userQuery
                }, { withCredentials: true });
                const userCoordinates = userRes.data?.coordinates;
                const userLatLon = Array.isArray(userCoordinates) ? userCoordinates : null;
                setMapCoords(userLatLon);

                // 2. Geocode shop address
                const shopAddress = currentOrder.shop?.address || currentOrder.items?.[0]?.shop?.address;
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
            } catch (err) {
                console.error("Geocoding error:", err);
                setMapCoords(null);
                setShopCoords(null);
            } finally {
                setLoadingMap(false);
            }
        };
        fetchCoords();
    }, [trackingOrderId]);

    // Update rider position based on real coordinates from database
    useEffect(() => {
        if (!shopCoords || !mapCoords) {
            setBoyCoords(null);
            return;
        }

        const lat = trackingOrder?.deliveryBoyLat;
        const lng = trackingOrder?.deliveryBoyLng;

        if (lat !== undefined && lat !== null && lng !== undefined && lng !== null) {
            setBoyCoords([lat, lng]);
        } else {
            // Fallback to shop location initially if real rider location is not yet populated
            setBoyCoords(shopCoords);
        }
    }, [shopCoords, mapCoords, trackingOrder?.deliveryBoyLat, trackingOrder?.deliveryBoyLng]);

    // Create, update, or remove the rider marker dynamically based on deliveryBoy assignment and coords
    useEffect(() => {
        if (!modalMapInstance.current || !shopCoords || !mapCoords) return;

        const status = trackingOrder?.status;
        const isNotConfirmedOrInProcessing = status === 'Pending' || status === 'Confirmed' || status === 'Preparing';

        if (trackingOrder?.deliveryBoy && boyCoords && !isNotConfirmedOrInProcessing) {
            if (boyMarkerRef.current) {
                boyMarkerRef.current.setLatLng(boyCoords);
            } else {
                const riderIcon = L.divIcon({
                    html: `<div style="background-color: #3b82f6; color: white; padding: 6px; border-radius: 50%; width: 32px; height: 32px; display: flex; align-items: center; justify-content: center; border: 2px solid white; box-shadow: 0 2px 4px rgba(0,0,0,0.3); font-size: 14px;">🚴</div>`,
                    className: 'custom-div-icon',
                    iconSize: [32, 32],
                    iconAnchor: [16, 16]
                });
                const boyMarker = L.marker(boyCoords, { icon: riderIcon }).addTo(modalMapInstance.current)
                    .bindPopup(`<b>Delivery Partner:</b><br/>${trackingOrder.deliveryBoy.fullName}`);
                boyMarkerRef.current = boyMarker;
            }
        } else {
            if (boyMarkerRef.current) {
                boyMarkerRef.current.remove();
                boyMarkerRef.current = null;
            }
        }
    }, [boyCoords, trackingOrder?.deliveryBoy, trackingOrder?.status, shopCoords, mapCoords]);

    // Initialize Leaflet map with multi-marker live tracking
    useEffect(() => {
        if (!mapCoords || !shopCoords || !modalMapRef.current) return;

        if (modalMapInstance.current) {
            modalMapInstance.current.remove();
            boyMarkerRef.current = null; // Reset rider ref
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

        // Midpoint centering
        const midpoint = [
            (mapCoords[0] + shopCoords[0]) / 2,
            (mapCoords[1] + shopCoords[1]) / 2
        ];

        const map = L.map(modalMapRef.current).setView(midpoint, 14);
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '&copy; OpenStreetMap contributors'
        }).addTo(map);

        // Shop Marker
        const shopMarker = L.marker(shopCoords, { icon: restaurantIcon }).addTo(map)
            .bindPopup(`<b>Pickup:</b><br/>${trackingOrder?.shop?.name || 'Restaurant'}`);
        shopMarkerRef.current = shopMarker;

        // User Marker
        const userMarker = L.marker(mapCoords, { icon: homeIcon }).addTo(map)
            .bindPopup(`<b>Delivery Address:</b><br/>${trackingOrder?.address}`);
        userMarkerRef.current = userMarker;

        // Route Line
        const routeLine = L.polyline([shopCoords, mapCoords], {
            color: '#ff4d2d',
            weight: 3,
            opacity: 0.7,
            dashArray: '5, 8'
        }).addTo(map);
        routeLineRef.current = routeLine;

        modalMapInstance.current = map;

        return () => {
            if (modalMapInstance.current) {
                modalMapInstance.current.remove();
                modalMapInstance.current = null;
            }
        };
    }, [mapCoords, shopCoords]);

    const formatDate = (dateStr) => {
        const d = new Date(dateStr);
        return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
    };

    const getStatusColor = (status) => {
        switch (status?.toLowerCase()) {
            case 'pending': return 'text-blue-500';
            case 'confirmed': return 'text-indigo-600';
            case 'preparing': return 'text-purple-600';
            case 'out for delivery': return 'text-yellow-600';
            case 'delivered': return 'text-green-600';
            case 'cancelled': return 'text-red-600';
            default: return 'text-gray-600';
        }
    };

    const groupItemsByShop = (order) => {
        const groups = {};
        order.items.forEach(item => {
            const shopName = item.shop?.name || order.shop?.name || 'Restaurant';
            const shopId = item.shop?._id || order.shop?._id || 'unknown';
            
            if (!groups[shopId]) {
                groups[shopId] = {
                    name: shopName,
                    items: [],
                    subtotal: 0
                };
            }
            groups[shopId].items.push(item);
            groups[shopId].subtotal += item.price * item.quantity;
        });
        console.log(`MyOrder: Groups for order ${order._id}:`, Object.values(groups));
        return Object.values(groups);
    };

    const getItemImage = (image) => {
        const imgUrl = image?.secure_url || image;
        if (!imgUrl || imgUrl === 'undefined' || imgUrl === 'null' || String(imgUrl).trim() === '') {
            return '/placeholder.png';
        }
        return imgUrl;
    };

    const canCancel = (status) => {
        const s = status?.toLowerCase()?.trim();
        const cancellable = s === 'pending' || s === 'confirmed';
        console.log(`MyOrder: Status check for "${status}" -> converted to "${s}" -> canCancel:`, !!cancellable);
        return !!cancellable;
    };

    const handleCancelOrder = async (orderId) => {
        if (!window.confirm("Are you sure you want to cancel this order? (This will permanently delete it from history)")) return;

        try {
            await axios.delete(`${serverUrl}/api/order/delete/${orderId}`, {
                withCredentials: true
            });
            fetchOrders();
        } catch (err) {
            alert(err?.response?.data?.message || "Failed to cancel order.");
            console.error("Cancel order error:", err);
        }
    };

    const trackingSteps = ["Pending", "Preparing", "Out for Delivery", "Delivered"];

    return (
        <div className="w-full min-h-screen bg-gradient-to-br from-[#fffcfb] via-[#fff9f6] to-[#fff5f1] py-24 px-4 sm:px-6 relative">
            <div className="max-w-4xl mx-auto">
                <button 
                    onClick={() => navigate('/')} 
                    className="flex items-center gap-2 text-xs font-bold text-gray-500 uppercase tracking-wider hover:text-gray-800 transition-colors mb-8 cursor-pointer bg-white border border-gray-200 px-4 py-2.5 rounded-xl shadow-sm hover:shadow transition-all w-fit"
                >
                    <FaArrowLeft />
                    <span>Back to Home</span>
                </button>

                <h1 className="text-3xl font-extrabold tracking-tight text-gray-900 mb-6">My Orders</h1>

                {/* Tabs selection */}
                <div className="flex border border-gray-250 mb-8 bg-white rounded-xl shadow-sm overflow-hidden p-1 max-w-md">
                    <button 
                        onClick={() => setActiveTab('cart')}
                        className={`flex-1 py-2.5 text-center font-bold text-sm cursor-pointer transition-all rounded-lg ${activeTab === 'cart' ? 'bg-[#ff4d2d] text-white shadow-md' : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'}`}
                    >
                        Cart ({cartItems.reduce((total, item) => total + item.quantity, 0)})
                    </button>
                    <button 
                        onClick={() => {
                            setActiveTab('history');
                            fetchOrders();
                        }}
                        className={`flex-1 py-2.5 text-center font-bold text-sm cursor-pointer transition-all rounded-lg ${activeTab === 'history' ? 'bg-[#ff4d2d] text-white shadow-md' : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'}`}
                    >
                        History ({activeOrders.length})
                    </button>
                </div>

                {/* Cart View */}
                {activeTab === 'cart' && (
                    cartItems.length === 0 ? (
                        <div className="text-center p-12 bg-white rounded-2xl border border-gray-150 shadow-sm">
                            <p className="text-gray-500 text-base font-semibold mb-4">No items in your cart.</p>
                            <button 
                                onClick={() => navigate('/')}
                                className="px-6 py-2.5 bg-[#ff4d2d] text-white font-bold rounded-xl hover:bg-[#e03f20] transition-colors shadow-md cursor-pointer"
                            >
                                Browse Food
                            </button>
                        </div>
                    ) : (
                        <div className="space-y-4">
                            <ul className="space-y-4">
                                {cartItems.map(item => (
                                    <li key={item.id} className="flex flex-col sm:flex-row items-center gap-6 p-4 border border-gray-150 rounded-2xl shadow-sm bg-white hover:shadow-md transition-all">
                                        <img src={getItemImage(item.image)} alt={item.name} className="w-24 h-24 object-cover rounded-xl border border-gray-100" />
                                        <div className="flex-1 text-center sm:text-left">
                                            <div className="font-extrabold text-lg text-gray-800 mb-1">{item.name}</div>
                                            <div className="text-sm text-gray-500 font-bold mb-3">Price: ₹{item.price}</div>

                                            <div className="flex items-center justify-center sm:justify-start gap-3">
                                                <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">Qty:</span>
                                                <div className="flex items-center border border-gray-200 rounded-xl bg-white overflow-hidden shadow-sm h-8">
                                                    <button
                                                        onClick={() => dispatch(decreaseQuantity(item.id))}
                                                        className="px-3 py-0.5 text-gray-500 hover:bg-gray-100 hover:text-gray-800 transition-colors font-bold text-base cursor-pointer"
                                                        aria-label="Decrease quantity"
                                                    >
                                                        -
                                                    </button>
                                                    <span className="px-3 py-0.5 text-xs font-bold text-gray-800 bg-gray-50/50 border-x border-gray-200 min-w-8 text-center">
                                                        {item.quantity}
                                                    </span>
                                                    <button
                                                        onClick={() => dispatch(increaseQuantity(item.id))}
                                                        className={`px-3 py-0.5 text-gray-500 hover:bg-gray-100 hover:text-gray-800 transition-colors font-bold text-base cursor-pointer ${item.quantity >= 5 ? 'opacity-50 cursor-not-allowed' : ''}`}
                                                        disabled={item.quantity >= 5}
                                                        aria-label="Increase quantity"
                                                    >
                                                        +
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                        <div className="text-center sm:text-right mt-4 sm:mt-0 pr-2">
                                            <div className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Subtotal</div>
                                            <div className="font-black text-xl text-gray-900">₹{item.price * item.quantity}</div>
                                        </div>
                                    </li>
                                ))}
                            </ul>

                            <div className="mt-8 p-6 bg-white border border-gray-150 rounded-2xl flex flex-col sm:flex-row justify-between items-center shadow-sm">
                                <span className="text-base font-extrabold text-gray-850 mb-2 sm:mb-0">Total Amount To Pay</span>
                                <span className="text-2xl font-black text-green-650">₹{totalAmount}</span>
                            </div>

                            <div className="mt-6 flex justify-end">
                                <button 
                                    onClick={() => navigate('/checkout')}
                                    className="px-8 py-3 bg-gradient-to-r from-[#ff4d2d] to-[#ff7a55] text-white font-bold rounded-xl shadow-[0_4px_12px_rgba(255,77,45,0.2)] hover:shadow-[0_6px_20px_rgba(255,77,45,0.3)] hover:from-[#e03f20] hover:to-[#ff633b] transition-all cursor-pointer"
                                >
                                    Proceed to Payment
                                </button>
                            </div>
                        </div>
                    )
                )}

                {/* Order History View */}
                {activeTab === 'history' && (
                    fetchingOrders ? (
                        <div className="text-center py-16 bg-white rounded-2xl border border-gray-150 shadow-sm">
                            <ClipLoader size={30} color="#ff4d2d" />
                            <p className="text-gray-500 mt-4 font-semibold text-sm">Fetching your orders...</p>
                        </div>
                    ) : activeOrders.length === 0 ? (
                        <div className="text-center p-12 bg-white rounded-2xl border border-gray-150 shadow-sm">
                            <p className="text-gray-500 text-base font-semibold">You have no active orders in your history.</p>
                        </div>
                    ) : (
                        <div className="space-y-6">
                            {activeOrders.map((order) => (
                                <div key={order._id} className="bg-white border border-gray-150 rounded-2xl p-6 shadow-sm hover:shadow-md transition-all duration-300">
                                    {/* Order Header */}
                                    <div className="flex justify-between items-start pb-4 border-b border-gray-100 mb-6">
                                        <div>
                                            <h3 className="font-extrabold text-lg text-gray-850">Order #{order._id.slice(-6).toUpperCase()}</h3>
                                            <p className="text-xs text-gray-400 font-medium mt-1">Date: {formatDate(order.createdAt)}</p>
                                        </div>
                                        <div className="text-right">
                                            <span className="text-[10px] font-bold text-gray-400 tracking-wider uppercase block">{order.paymentMethod}</span>
                                            <div className={`text-xs font-extrabold mt-1.5 px-2.5 py-1 rounded-lg bg-gray-50 border inline-block border-gray-100 ${getStatusColor(order.status)}`}>
                                                {order.status}
                                            </div>
                                        </div>
                                    </div>

                                    {/* Grouped Shop Items */}
                                    <div className="space-y-6">
                                        {groupItemsByShop(order).map((shopGroup, sIdx) => (
                                            <div key={sIdx} className="border-b border-gray-50 last:border-0 pb-4 last:pb-0">
                                                <h4 className="font-extrabold text-gray-800 text-sm tracking-wide uppercase mb-4">{shopGroup.name}</h4>
                                                
                                                 {/* Item Wrap List (Fully visible, no horizontal scroll overflow) */}
                                                 <div className="flex flex-wrap gap-4 pb-2">
                                                     {shopGroup.items.map((item, itemIdx) => (
                                                         <div key={itemIdx} className="border border-gray-150 rounded-xl p-3 flex flex-col gap-2 w-[160px] bg-white shadow-sm flex-shrink-0">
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

                                                <div className="flex justify-between items-center py-2.5 mt-2 border-t border-gray-100/60">
                                                    <span className="font-bold text-gray-700 text-xs">Subtotal: ₹{shopGroup.subtotal}</span>
                                                    <span className={`text-[10px] font-extrabold tracking-wide uppercase ${getStatusColor(order.status)}`}>
                                                        {order.status}
                                                    </span>
                                                </div>
                                            </div>
                                        ))}
                                    </div>

                                    {/* Order Footer */}
                                    <div className="flex flex-col sm:flex-row justify-between items-center gap-4 pt-5 border-t border-gray-100 mt-4">
                                        <div className="font-black text-gray-900 text-lg">Total: ₹{order.totalAmount}</div>
                                        <div className="flex gap-3 w-full sm:w-auto">
                                            {canCancel(order.status) && (
                                                <button 
                                                    onClick={() => handleCancelOrder(order._id)}
                                                    className="flex-1 sm:flex-initial px-4 py-2 border border-red-200 text-red-650 hover:bg-red-50 text-xs font-bold rounded-xl transition-all cursor-pointer text-center"
                                                >
                                                    Cancel Order
                                                </button>
                                            )}
                                             <button 
                                                 onClick={() => setTrackingOrderId(order._id)}
                                                 className="flex-1 sm:flex-initial px-6 py-2.5 bg-gradient-to-r from-[#ff4d2d] to-[#ff7a55] text-white text-xs font-bold rounded-xl hover:from-[#e03f20] hover:to-[#ff633b] transition-all shadow-md cursor-pointer text-center"
                                             >
                                                Track Order
                                             </button>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )
                )}
            </div>

            {/* Tracking Modal Overlay */}
            {trackingOrder && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-99999">
                    <div className="bg-white rounded-2xl w-full max-w-md overflow-hidden shadow-2xl relative flex flex-col max-h-[85vh] border border-gray-100 animate-in fade-in zoom-in-95 duration-150">
                        
                        {/* Modal Header */}
                        <div className="p-6 border-b border-gray-100 flex items-center justify-between">
                            <div className="text-left">
                                <h3 className="font-extrabold text-lg text-gray-900">Track Order #{trackingOrder._id.slice(-6).toUpperCase()}</h3>
                                <p className="text-xs text-gray-400 font-semibold mt-1">
                                    {trackingOrder.address}, {trackingOrder.city}
                                </p>
                            </div>
                            <button 
                                onClick={() => setTrackingOrderId(null)}
                                className="p-2 hover:bg-gray-100 rounded-xl transition-colors cursor-pointer text-gray-400 hover:text-gray-800"
                                aria-label="Close tracking modal"
                            >
                                <FaXmark size={16} />
                            </button>
                        </div>

                        {/* Modal Body */}
                        <div className="p-6 overflow-y-auto space-y-6 flex-1">
                            {/* Stepper Status Progression */}
                            {trackingOrder.status === 'Cancelled' ? (
                                <div className="p-4 bg-red-50 border border-red-150 text-red-700 rounded-xl text-center font-bold text-sm">
                                    This order was cancelled.
                                </div>
                            ) : (
                                <div className="flex items-center justify-between gap-1 px-1">
                                    {trackingSteps.map((step, idx) => {
                                        const getStepIndex = (status) => {
                                            switch (status) {
                                                case 'Pending': return 0;
                                                case 'Confirmed': return 0;
                                                case 'Preparing': return 1;
                                                case 'Out for Delivery': return 2;
                                                case 'Delivered': return 3;
                                                default: return -1;
                                            }
                                        };
                                        const currentStepIdx = getStepIndex(trackingOrder.status);
                                        const isCompleted = idx <= currentStepIdx;
                                        const isActive = idx === currentStepIdx;
                                        return (
                                            <React.Fragment key={step}>
                                                <div className="flex flex-col items-center flex-1 relative">
                                                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
                                                        isCompleted ? 'bg-green-500 text-white shadow-md' : 'bg-gray-200 text-gray-400'
                                                    } ${isActive ? 'ring-4 ring-green-100 animate-pulse scale-105' : ''}`}>
                                                        {isCompleted ? <FaCheck size={9} /> : idx + 1}
                                                    </div>
                                                    <span className={`text-[9px] font-bold mt-2 text-center leading-tight ${
                                                        isCompleted ? 'text-green-600' : 'text-gray-400'
                                                    }`}>
                                                        {step}
                                                    </span>
                                                </div>
                                                {idx < trackingSteps.length - 1 && (
                                                    <div className={`h-[2px] flex-1 -mt-6 rounded-full transition-all duration-300 ${
                                                        idx < currentStepIdx ? 'bg-green-500' : 'bg-gray-200'
                                                    }`} />
                                                )}
                                            </React.Fragment>
                                        );
                                    })}
                                </div>
                            )}

                            {/* Delivery Boy Details Card */}
                            {trackingOrder.deliveryBoy && (
                                <div className="space-y-3">
                                    <div className="p-4 bg-gray-50 border border-gray-200 rounded-xl flex items-center justify-between gap-4">
                                        <div className="flex items-center gap-3">
                                            <div className="w-10 h-10 rounded-xl bg-orange-50 border border-orange-100/50 text-[#ff4d2d] font-bold flex items-center justify-center shadow-inner">
                                                <MdDeliveryDining size={20} />
                                            </div>
                                            <div className="text-left">
                                                <div className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Delivery Partner</div>
                                                <div className="font-extrabold text-gray-800 text-sm">{trackingOrder.deliveryBoy.fullName}</div>
                                            </div>
                                        </div>
                                        <a 
                                            href={`tel:${trackingOrder.deliveryBoy.mobile}`}
                                            className="px-3.5 py-1.5 bg-orange-50 hover:bg-[#ffede8] text-[#ff4d2d] text-xs font-bold rounded-xl border border-orange-100/50 transition-all cursor-pointer text-center"
                                        >
                                            Call: {trackingOrder.deliveryBoy.mobile}
                                        </a>
                                    </div>
                                    {trackingOrder.status !== 'Delivered' && trackingOrder.deliveryOtp && (
                                        <div className="p-3.5 bg-orange-50/20 border border-orange-100/70 rounded-xl flex items-center justify-between gap-4">
                                            <div className="text-left">
                                                <div className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Delivery Verification OTP</div>
                                                <div className="text-[11px] text-gray-500 font-medium mt-0.5">Share this code with the rider upon arrival:</div>
                                            </div>
                                            <div className="px-3 py-1 bg-white border-2 border-dashed border-[#ff4d2d] text-[#ff4d2d] font-black text-sm rounded-lg tracking-widest">
                                                {trackingOrder.deliveryOtp}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* Tracking Map or Rating Container */}
                            {trackingOrder.status === 'Delivered' ? (
                                <div className="space-y-4 p-5 bg-orange-50/15 border border-orange-100/70 rounded-2xl shadow-sm text-center">
                                    <h4 className="font-extrabold text-base text-gray-800 flex items-center justify-center gap-2">
                                        <FaStar className="text-orange-500 animate-bounce" size={16} />
                                        <span>Rate Your Meal</span>
                                    </h4>
                                    <p className="text-xs text-gray-500">
                                        Since your order has been delivered, how did you like the food?
                                    </p>

                                    {/* Success Message */}
                                    {ratingSuccess && (
                                        <div className="p-3 bg-green-50 text-green-700 text-xs font-semibold rounded-xl border border-green-150">
                                            {ratingSuccess}
                                        </div>
                                    )}

                                    {/* Error Message */}
                                    {ratingError && (
                                        <div className="p-3 bg-red-50 text-red-700 text-xs font-semibold rounded-xl border border-red-150">
                                            {ratingError}
                                        </div>
                                    )}

                                    {/* If already rated */}
                                    {trackingOrder.rating ? (
                                        <div className="space-y-2 mt-2">
                                            <div className="flex justify-center gap-1">
                                                {[1, 2, 3, 4, 5].map((star) => (
                                                    <FaStar 
                                                        key={star} 
                                                        size={22} 
                                                        className={star <= trackingOrder.rating ? 'text-orange-500' : 'text-gray-200'}
                                                    />
                                                ))}
                                            </div>
                                            <p className="text-xs text-gray-500 italic mt-2">
                                                "{trackingOrder.review || 'No written review provided'}"
                                            </p>
                                            <span className="inline-block px-3 py-1 bg-green-100 text-green-700 text-[10px] font-extrabold rounded-full mt-3 uppercase tracking-wider border border-green-200">
                                                Rating Submitted
                                            </span>
                                        </div>
                                    ) : (
                                        /* Rating form */
                                        <form onSubmit={handleSubmitRating} className="space-y-4 mt-2">
                                            {/* Stars Selector */}
                                            <div className="flex justify-center gap-2">
                                                {[1, 2, 3, 4, 5].map((star) => (
                                                    <button
                                                        type="button"
                                                        key={star}
                                                        onClick={() => { setRating(star); setRatingError(''); }}
                                                        className="transform hover:scale-110 active:scale-95 transition-all duration-150 cursor-pointer outline-none focus:outline-none"
                                                        aria-label={`Rate ${star} star`}
                                                    >
                                                        <FaStar 
                                                            size={28} 
                                                            className={star <= rating ? 'text-orange-500 fill-orange-500' : 'text-gray-200'}
                                                        />
                                                    </button>
                                                ))}
                                            </div>

                                            {/* Written Feedback Textarea */}
                                            <div className="text-left space-y-1.5">
                                                <label htmlFor="review" className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">
                                                    Written Feedback
                                                </label>
                                                <textarea
                                                    id="review"
                                                    rows="3"
                                                    value={review}
                                                    onChange={(e) => setReview(e.target.value)}
                                                    placeholder="Tell us about the flavor, portion, or service..."
                                                    className="w-full px-4 py-3 rounded-xl border border-gray-200 text-sm focus:border-[#ff4d2d] focus:ring-4 focus:ring-[#ff4d2d]/10 focus:bg-white bg-gray-50/50 text-gray-705 placeholder-gray-400 resize-none shadow-sm transition-all"
                                                />
                                            </div>

                                            {/* Submit button */}
                                            <button
                                                type="submit"
                                                disabled={submittingRating}
                                                className={`w-full py-3 bg-gradient-to-r from-[#ff4d2d] to-[#ff7a55] text-white font-bold rounded-xl hover:from-[#e03f20] hover:to-[#ff633b] transition-all shadow-md cursor-pointer flex items-center justify-center gap-2 ${
                                                    submittingRating ? 'opacity-55 cursor-not-allowed' : ''
                                                }`}
                                            >
                                                {submittingRating ? 'Submitting Rating...' : 'Submit Rating'}
                                            </button>
                                        </form>
                                    )}
                                </div>
                            ) : (
                                <div className="space-y-2.5">
                                    <span className="text-xs font-bold text-gray-400 uppercase tracking-wider flex items-center gap-1.5">
                                        <FaLocationDot className="text-[#ff4d2d]" size={14} />
                                        <span>Delivery Map Route</span>
                                    </span>
                                    <div className="relative w-full h-[240px] rounded-xl overflow-hidden border border-gray-200 shadow-inner bg-gray-50 flex items-center justify-center">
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
                                    <p className="text-[10px] text-gray-400 text-center font-medium">
                                        Live marker updates centered dynamically
                                    </p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default MyOrder;
