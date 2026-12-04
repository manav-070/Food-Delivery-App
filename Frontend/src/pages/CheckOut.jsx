import React, { useState, useEffect, useRef } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { serverUrl } from '../config';
import { clearCart } from '../redux/userSlice';
import { addOrder } from '../redux/orderSlice';
import { FaArrowLeft, FaLocationDot } from 'react-icons/fa6';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

const CheckOut = () => {
    const navigate = useNavigate();
    const dispatch = useDispatch();
    const { cartItems = [], userData } = useSelector(state => state.user);

    const [address, setAddress] = useState('');
    const [city, setCity] = useState('');
    const [state, setState] = useState('');
    const [paymentMethod, setPaymentMethod] = useState('COD');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState(false);

    const [locating, setLocating] = useState(false);
    const [geocoding, setGeocoding] = useState(false);

    const mapRef = useRef(null);
    const mapInstanceRef = useRef(null);
    const markerInstanceRef = useRef(null);

    const totalAmount = cartItems.reduce((total, item) => total + (item.price * item.quantity), 0);

    const updateMarkerAndFetchAddress = async (lat, lng) => {
        if (!mapInstanceRef.current) return;

        // Move or create marker
        if (markerInstanceRef.current) {
            markerInstanceRef.current.setLatLng([lat, lng]);
        } else {
            const marker = L.marker([lat, lng], { draggable: true }).addTo(mapInstanceRef.current);
            markerInstanceRef.current = marker;
            
            // Dragend handler to update address after dragging
            marker.on('dragend', async () => {
                const position = marker.getLatLng();
                updateMarkerAndFetchAddress(position.lat, position.lng);
            });
        }

        // Reverse geocoding using Nominatim
        setGeocoding(true);
        try {
            const response = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&addressdetails=1`, {
                headers: {
                    'Accept-Language': 'en'
                }
            });
            const data = await response.json();
            if (data && data.address) {
                const addr = data.address;
                // Build street address from road, neighborhood, suburb, etc.
                const streetParts = [
                    addr.house_number || addr.flat || '',
                    addr.building || '',
                    addr.road || addr.suburb || addr.neighbourhood || ''
                ].filter(Boolean);
                const streetAddress = streetParts.join(', ');
                
                const cityVal = addr.city || addr.town || addr.village || addr.municipality || '';
                const stateVal = addr.state || '';

                if (streetAddress) setAddress(streetAddress);
                if (cityVal) setCity(cityVal);
                if (stateVal) setState(stateVal);
            }
        } catch (err) {
            console.error('Error reverse geocoding:', err);
        } finally {
            setGeocoding(false);
        }
    };

    const handleLocateUser = () => {
        if (!navigator.geolocation) {
            setError("Geolocation is not supported by your browser.");
            return;
        }

        setLocating(true);
        navigator.geolocation.getCurrentPosition(
            (position) => {
                const { latitude, longitude } = position.coords;
                setLocating(false);
                
                if (mapInstanceRef.current) {
                    mapInstanceRef.current.setView([latitude, longitude], 16);
                    updateMarkerAndFetchAddress(latitude, longitude);
                }
            },
            (err) => {
                setLocating(false);
                setError("Unable to retrieve your location. Please select it manually on the map.");
                console.error(err);
            },
            {
                enableHighAccuracy: true,
                timeout: 10000,
                maximumAge: 0
            }
        );
    };

    useEffect(() => {
        // Overwrite default icon urls to fix Vite path issues
        delete L.Icon.Default.prototype._getIconUrl;
        L.Icon.Default.mergeOptions({
            iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
            iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
            shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
        });

        // Initialize map
        if (mapRef.current && !mapInstanceRef.current) {
            // Default center: India (20.5937, 78.9629)
            const map = L.map(mapRef.current).setView([20.5937, 78.9629], 5);
            
            L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            }).addTo(map);

            mapInstanceRef.current = map;

            // Handle manual clicking on map to pin custom location
            map.on('click', async (e) => {
                const { lat, lng } = e.latlng;
                updateMarkerAndFetchAddress(lat, lng);
            });
        }

        // Cleanup on unmount
        return () => {
            if (mapInstanceRef.current) {
                mapInstanceRef.current.remove();
                mapInstanceRef.current = null;
                markerInstanceRef.current = null;
            }
        };
    }, []);

    const loadRazorpayScript = () => {
        return new Promise((resolve) => {
            if (window.Razorpay) {
                resolve(true);
                return;
            }
            const script = document.createElement('script');
            script.src = 'https://checkout.razorpay.com/v1/checkout.js';
            script.onload = () => resolve(true);
            script.onerror = () => resolve(false);
            document.body.appendChild(script);
        });
    };

    const handlePlaceOrder = async (e) => {
        e.preventDefault();
        if (cartItems.length === 0) {
            setError("Your cart is empty.");
            return;
        }

        setLoading(true);
        setError('');

        try {
            const orderData = {
                items: cartItems,
                address,
                city,
                state,
                paymentMethod,
                totalAmount
            };

            if (paymentMethod === 'Online') {
                const scriptLoaded = await loadRazorpayScript();
                if (!scriptLoaded) {
                    setError("Failed to load Razorpay SDK. Please check your internet connection.");
                    setLoading(false);
                    return;
                }

                const result = await axios.post(`${serverUrl}/api/order/create`, orderData, {
                    withCredentials: true
                });

                const { _id, razorpayOrder } = result.data;

                if (!razorpayOrder) {
                    setError("Razorpay order details not generated.");
                    setLoading(false);
                    return;
                }

                const options = {
                    key: razorpayOrder.key,
                    amount: razorpayOrder.amount,
                    currency: 'INR',
                    name: 'Bingo Food Delivery',
                    description: 'Order Payment',
                    order_id: razorpayOrder.id,
                    handler: async function (response) {
                        try {
                            const verifyRes = await axios.post(
                                `${serverUrl}/api/order/verify-payment/${_id}`,
                                {
                                    razorpay_payment_id: response.razorpay_payment_id,
                                    razorpay_order_id: response.razorpay_order_id,
                                    razorpay_signature: response.razorpay_signature
                                },
                                { withCredentials: true }
                            );

                            dispatch(addOrder(verifyRes.data.order));
                            dispatch(clearCart());
                            setSuccess(true);

                            setTimeout(() => {
                                navigate('/');
                            }, 3000);
                        } catch (verifyErr) {
                            setError(verifyErr?.response?.data?.message || 'Payment verification failed.');
                            setLoading(false);
                        }
                    },
                    prefill: {
                        name: userData?.fullName || '',
                        email: userData?.email || '',
                        contact: userData?.mobile || ''
                    },
                    theme: {
                        color: '#ff4d2d'
                    },
                    modal: {
                        ondismiss: function () {
                            setLoading(false);
                            setError('Payment cancelled by user.');
                        }
                    }
                };

                const rzp = new window.Razorpay(options);
                rzp.open();
            } else {
                const result = await axios.post(`${serverUrl}/api/order/create`, orderData, {
                    withCredentials: true
                });

                dispatch(addOrder(result.data));
                dispatch(clearCart());
                setSuccess(true);

                setTimeout(() => {
                    navigate('/');
                }, 3000);
            }
        } catch (err) {
            setError(err?.response?.data?.message || 'Failed to place order. Please try again.');
            setLoading(false);
        }
    };

    if (success) {
        return (
            <div className='w-full min-h-screen flex flex-col items-center justify-center bg-[#fff9f6] px-4'>
                <div className='w-full max-w-md bg-white border border-orange-100 rounded-3xl p-8 text-center shadow-lg'>
                    <div className='mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-green-100 text-green-600 mb-6'>
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="2.5" stroke="currentColor" className="w-8 h-8">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                        </svg>
                    </div>
                    <h2 className='text-2xl font-bold text-gray-800 mb-2'>Order Placed!</h2>
                    <p className='text-gray-600 mb-4'>Thank you for ordering with Bingo. Your order has been placed successfully.</p>
                    <p className='text-sm text-gray-400'>Redirecting you to the home page...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="w-full min-h-screen bg-gradient-to-br from-[#fffcfb] via-[#fff9f6] to-[#fff5f1] py-12 px-4 sm:px-6">
            <div className="max-w-4xl mx-auto mt-10">
                <button 
                    onClick={() => navigate(-1)} 
                    className="flex items-center gap-2 text-xs font-bold text-gray-500 uppercase tracking-wider hover:text-gray-805 transition-colors mb-6 cursor-pointer bg-white border border-gray-200 px-4 py-2.5 rounded-xl shadow-sm hover:shadow transition-all w-fit"
                >
                    <FaArrowLeft />
                    <span>Back</span>
                </button>

                <div className="mb-8">
                    <h1 className="text-3xl font-extrabold tracking-tight text-gray-900">Secure Checkout</h1>
                    <p className="text-sm text-gray-500 mt-1">Review your order details and delivery destination</p>
                </div>

                {error && (
                    <div className="mb-6 p-4 bg-red-50 border border-red-150 text-red-700 rounded-xl text-xs font-semibold text-center animate-pulse">
                        {error}
                    </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    {/* Left: Delivery Details Form */}
                    <div className="bg-white border border-gray-150 rounded-2xl p-6 shadow-md shadow-orange-950/2 h-fit">
                        <h2 className="text-lg font-extrabold text-gray-900 mb-6 flex items-center gap-2">
                            <FaLocationDot className="text-[#ff4d2d]" size={16} />
                            <span>Delivery Destination</span>
                        </h2>

                        <form onSubmit={handlePlaceOrder} className="space-y-4">
                            {/* Map & Geolocation Section */}
                            <div>
                                <div className="flex items-center justify-between mb-2">
                                    <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">Pin Location</span>
                                    <button
                                        type="button"
                                        onClick={handleLocateUser}
                                        disabled={locating}
                                        className="text-[11px] font-bold bg-orange-50 border border-orange-100 text-[#ff4d2d] px-3 py-1.5 rounded-xl hover:bg-[#ffede8] transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                                    >
                                        <FaLocationDot className={locating ? 'animate-bounce' : ''} size={11} />
                                        {locating ? 'Locating...' : 'Use Current Location'}
                                    </button>
                                </div>
                                <div 
                                    ref={mapRef} 
                                    style={{ height: '220px', zIndex: 1 }} 
                                    className="w-full rounded-xl border border-gray-200 shadow-inner"
                                />
                                <div className="flex justify-between items-center mt-2 px-1">
                                    <p className="text-[10px] text-gray-400 font-medium">
                                        Drag the marker or click on map to adjust
                                    </p>
                                    {geocoding && (
                                        <span className="text-[10px] text-[#ff4d2d] font-bold animate-pulse">
                                            Fetching address...
                                        </span>
                                    )}
                                </div>
                            </div>

                            <div className="text-left">
                                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Street Address</label>
                                <input 
                                    type="text" 
                                    required 
                                    placeholder="Flat/house no., colony, street name"
                                    value={address}
                                    onChange={(e) => setAddress(e.target.value)}
                                    className="w-full rounded-xl border border-gray-200 bg-gray-50/50 px-4 py-3 text-gray-750 focus:bg-white focus:border-[#ff4d2d] focus:ring-4 focus:ring-[#ff4d2d]/10 transition-all duration-200 outline-none"
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div className="text-left">
                                    <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">City</label>
                                    <input 
                                        type="text" 
                                        required 
                                        placeholder="City"
                                        value={city}
                                        onChange={(e) => setCity(e.target.value)}
                                        className="w-full rounded-xl border border-gray-200 bg-gray-50/50 px-4 py-3 text-gray-755 focus:bg-white focus:border-[#ff4d2d] focus:ring-4 focus:ring-[#ff4d2d]/10 transition-all duration-200 outline-none"
                                    />
                                </div>
                                <div className="text-left">
                                    <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">State</label>
                                    <input 
                                        type="text" 
                                        required 
                                        placeholder="State"
                                        value={state}
                                        onChange={(e) => setState(e.target.value)}
                                        className="w-full rounded-xl border border-gray-200 bg-gray-50/50 px-4 py-3 text-gray-755 focus:bg-white focus:border-[#ff4d2d] focus:ring-4 focus:ring-[#ff4d2d]/10 transition-all duration-200 outline-none"
                                    />
                                </div>
                            </div>

                            <h2 className="text-base font-extrabold text-gray-900 pt-4 border-t border-gray-100 mt-6 mb-3">Payment Method</h2>
                            
                            <div className="flex flex-col gap-3">
                                <label className={`flex items-center gap-3.5 p-3.5 border rounded-xl cursor-pointer hover:bg-gray-50/55 transition-all duration-200 ${
                                    paymentMethod === 'COD' 
                                        ? 'border-[#ff4d2d] bg-orange-50/10 shadow-[0_2px_8px_rgba(255,77,45,0.05)]' 
                                        : 'border-gray-200 bg-white'
                                }`}>
                                    <input 
                                        type="radio" 
                                        name="paymentMethod" 
                                        value="COD" 
                                        checked={paymentMethod === 'COD'}
                                        onChange={() => setPaymentMethod('COD')}
                                        className="accent-[#ff4d2d] h-4 w-4"
                                    />
                                    <div>
                                        <div className="font-extrabold text-sm text-gray-800">Cash on Delivery (COD)</div>
                                        <div className="text-[10px] text-gray-400 font-semibold mt-0.5">Pay in cash when your order arrives</div>
                                    </div>
                                </label>

                                <label className={`flex items-center gap-3.5 p-3.5 border rounded-xl cursor-pointer hover:bg-gray-50/55 transition-all duration-205 ${
                                    paymentMethod === 'Online' 
                                        ? 'border-[#ff4d2d] bg-orange-50/10 shadow-[0_2px_8px_rgba(255,77,45,0.05)]' 
                                        : 'border-gray-200 bg-white'
                                }`}>
                                    <input 
                                        type="radio" 
                                        name="paymentMethod" 
                                        value="Online" 
                                        checked={paymentMethod === 'Online'}
                                        onChange={() => setPaymentMethod('Online')}
                                        className="accent-[#ff4d2d] h-4 w-4"
                                    />
                                    <div>
                                        <div className="font-extrabold text-sm text-gray-800">Card / UPI / NetBanking</div>
                                        <div className="text-[10px] text-gray-400 font-semibold mt-0.5">Pay online using Razorpay checkout</div>
                                    </div>
                                </label>
                            </div>

                            <button 
                                type="submit" 
                                disabled={loading || cartItems.length === 0}
                                className="w-full mt-6 py-3.5 px-4 bg-gradient-to-r from-[#ff4d2d] to-[#ff7a55] text-white font-bold rounded-xl shadow-[0_4px_12px_rgba(255,77,45,0.2)] hover:shadow-[0_6px_20px_rgba(255,77,45,0.3)] hover:from-[#e03f20] hover:to-[#ff633b] active:scale-[0.98] transition-all duration-200 cursor-pointer disabled:opacity-70 disabled:cursor-not-allowed"
                            >
                                {loading ? 'Processing Order...' : 'Place Order'}
                            </button>
                        </form>
                    </div>

                    {/* Right: Order Summary */}
                    <div className="bg-white border border-gray-150 rounded-2xl p-6 shadow-md shadow-orange-950/2 h-fit">
                        <h2 className="text-lg font-extrabold text-gray-900 mb-6">Order Items</h2>

                        <ul className="divide-y divide-gray-100 max-h-80 overflow-y-auto mb-6 pr-2">
                            {cartItems.map((item) => (
                                <li key={item.id} className="py-4 flex items-center gap-4">
                                    <img 
                                        src={item.image?.secure_url || item.image || '/placeholder.png'} 
                                        alt={item.name} 
                                        className="w-16 h-16 object-cover rounded-xl border border-gray-150"
                                    />
                                    <div className="flex-1 min-w-0 text-left">
                                        <div className="font-extrabold text-sm text-gray-800 truncate">{item.name}</div>
                                        <div className="text-xs text-gray-400 mt-1 font-semibold">
                                            ₹{item.price} × {item.quantity}
                                        </div>
                                    </div>
                                    <div className="font-extrabold text-sm text-gray-900">
                                        ₹{item.price * item.quantity}
                                    </div>
                                </li>
                            ))}
                        </ul>

                        <div className="border-t border-gray-100 pt-6 space-y-3">
                            <div className="flex justify-between text-gray-500 text-xs font-semibold">
                                <span>Subtotal</span>
                                <span>₹{totalAmount}</span>
                            </div>
                            <div className="flex justify-between text-gray-500 text-xs font-semibold">
                                <span>Delivery Fee</span>
                                <span className="text-green-600 font-bold tracking-wider">FREE</span>
                            </div>
                            <div className="flex justify-between text-gray-850 text-base font-extrabold pt-3.5 border-t border-dashed border-gray-200">
                                <span>Total To Pay</span>
                                <span className="text-green-600 text-lg">₹{totalAmount}</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default CheckOut;
