import React, { useState } from 'react'
import { useNavigate } from "react-router-dom";
import { IoMdEye, IoMdEyeOff } from "react-icons/io";
import { FcGoogle } from "react-icons/fc";
import axios from 'axios'
import { serverUrl } from '../config.js'
import { GoogleAuthProvider, signInWithPopup } from "firebase/auth";
import { auth } from '../../firebase.js';
import { ClipLoader } from 'react-spinners'
import { useDispatch } from 'react-redux';
import { setUserData } from '../redux/userSlice.js';

function Signup() {
    const [showpass, setShowpass] = useState(false)
    const [role, setRole] = useState('user')
    const navigate = useNavigate();
    const [fullName, setFullName] = useState('')
    const [email, setEmail] = useState('')

    const [mobile, setMobile] = useState('')
    const [password, setPassword] = useState('')
    const [err, setErr] = useState("")
    const [loading, setLoading] = useState(false);
    const dispatch = useDispatch();

    const handleSignup = async () => {
        setLoading(true)
        try {
            const result = await axios.post(`${serverUrl}/api/auth/signup`, {
                fullName, email, password, mobile, role
            }, { withCredentials: true })
            dispatch(setUserData(result.data))
            setLoading(false)
        } catch (error) {
            setErr(error?.response?.data?.message)
            setLoading(false)
        }
    }

    const handleGoogleauth = async () => {
        if (!mobile) {
            return setErr("Mobile no. required.")
        }

        try {
            if (!auth) {
                setErr("Google sign-in is unavailable. Configure VITE_FIREBASE_APIKEY to enable it.")
                return
            }

            const provider = new GoogleAuthProvider();
            const result = await signInWithPopup(auth, provider);
            const { data } = await axios.post(`${serverUrl}/api/auth/googleauth`, {
                fullName: result.user.displayName,
                email: result.user.email,
                role,
                mobile
            }, { withCredentials: true })

             dispatch(setUserData(data))
        } catch (error) {
            setErr(error?.response?.data?.message || error?.message || "Google sign-up failed.")
        }
    }

    return (
        <div className="min-h-screen p-4 w-full flex items-center justify-center bg-gradient-to-br from-[#fffcfb] via-[#fff9f6] to-[#fff5f1]">
            <div className="bg-white/95 backdrop-blur-md rounded-2xl shadow-xl shadow-orange-950/5 w-full max-w-md p-8 border border-orange-100/50">

                <div className="text-center mb-8">
                    <h1 className="text-3xl font-extrabold tracking-tight text-gray-900 mb-2">
                        Create an <span className="bg-gradient-to-r from-[#ff4d2d] to-[#ff7a55] bg-clip-text text-transparent">Account</span>
                    </h1>
                    <p className="text-sm text-gray-500">Join Bingo for delicious food deliveries or register your business</p>
                </div>

                {/* Full Name */}
                <div className="mb-4">
                    <label htmlFor="fullName" className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Full Name</label>
                    <input 
                        type="text" 
                        id="fullName"
                        className="w-full rounded-xl border border-gray-200 bg-gray-50/50 px-4 py-3 text-gray-700 placeholder-gray-400 focus:bg-white focus:border-[#ff4d2d] focus:ring-4 focus:ring-[#ff4d2d]/10 transition-all duration-200 outline-none"
                        onChange={(e) => setFullName(e.target.value)}
                        value={fullName}
                        placeholder="John Doe" 
                        required 
                    />
                </div>

                {/* Email */}
                <div className="mb-4">
                    <label htmlFor="email" className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Email Address</label>
                    <input 
                        type="email" 
                        id="email"
                        className="w-full rounded-xl border border-gray-200 bg-gray-50/50 px-4 py-3 text-gray-700 placeholder-gray-400 focus:bg-white focus:border-[#ff4d2d] focus:ring-4 focus:ring-[#ff4d2d]/10 transition-all duration-200 outline-none"
                        onChange={(e) => setEmail(e.target.value)}
                        value={email}
                        placeholder="name@example.com" 
                        required 
                    />
                </div>

                {/* Password */}
                <div className="mb-4">
                    <label htmlFor="password" className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Password</label>
                    <div className="relative">
                        <input 
                            type={showpass ? "text" : "password"} 
                            id="password"
                            className="w-full rounded-xl border border-gray-200 bg-gray-50/50 px-4 py-3 text-gray-700 placeholder-gray-400 focus:bg-white focus:border-[#ff4d2d] focus:ring-4 focus:ring-[#ff4d2d]/10 transition-all duration-200 outline-none"
                            placeholder="Min 6 characters"
                            onChange={(e) => setPassword(e.target.value)}
                            value={password}
                            required 
                        />
                        <button 
                            type="button"
                            className="absolute right-4 top-3.5 text-gray-400 hover:text-gray-600 cursor-pointer transition-colors" 
                            onClick={() => { setShowpass(prev => !prev) }}
                        >
                            {showpass ? <IoMdEyeOff size={18} /> : <IoMdEye size={18} />}
                        </button>
                    </div>
                </div>

                {/* Mobile */}
                <div className="mb-4">
                    <label htmlFor="mobile" className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Mobile Number</label>
                    <input 
                        type="tel" 
                        id="mobile"
                        className="w-full rounded-xl border border-gray-200 bg-gray-50/50 px-4 py-3 text-gray-700 placeholder-gray-400 focus:bg-white focus:border-[#ff4d2d] focus:ring-4 focus:ring-[#ff4d2d]/10 transition-all duration-200 outline-none"
                        placeholder="e.g. +91 9876543210"
                        onChange={(e) => setMobile(e.target.value)}
                        value={mobile}
                        required 
                    />
                </div>

                {/* Role */}
                <div className="mb-6">
                    <label htmlFor="role" className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Choose Role</label>
                    <div className="flex gap-2">
                        {[
                            { label: 'Customer', value: 'user' },
                            { label: 'Shop Owner', value: 'owner' },
                            { label: 'Rider', value: 'deliveryBoy' }
                        ].map((r) => (
                            <button 
                                key={r.value}
                                className={`flex-1 rounded-xl border py-2.5 text-center font-bold text-xs sm:text-sm transition-all duration-200 cursor-pointer ${
                                    role === r.value 
                                        ? 'bg-[#ff4d2d] text-white border-transparent shadow-[0_2px_8px_rgba(255,77,45,0.2)]' 
                                        : 'bg-white border-gray-200 text-gray-500 hover:bg-gray-50 hover:text-gray-700'
                                }`}
                                onClick={() => setRole(r.value)}
                                type="button"
                            >
                                {r.label}
                            </button>
                        ))}
                    </div>
                </div>

                <button 
                    type="button"
                    className="w-full py-3 px-4 bg-gradient-to-r from-[#ff4d2d] to-[#ff7a55] text-white font-bold rounded-xl shadow-[0_4px_12px_rgba(255,77,45,0.2)] hover:shadow-[0_6px_20px_rgba(255,77,45,0.3)] hover:from-[#e03f20] hover:to-[#ff633b] active:scale-[0.98] transition-all duration-200 cursor-pointer flex items-center justify-center gap-2"
                    onClick={handleSignup} 
                    disabled={loading}
                >
                    {loading ? <ClipLoader size={20} color="#fff" /> : "Sign Up"}
                </button>

                {err && (
                    <p className="text-red-500 text-xs font-semibold text-center mt-3 bg-red-50 py-2 px-3 rounded-lg border border-red-150 animate-pulse">
                        {err}
                    </p>
                )}

                <div className="relative my-6">
                    <div className="absolute inset-0 flex items-center">
                        <div className="w-full border-t border-gray-150"></div>
                    </div>
                    <div className="relative flex justify-center text-xs uppercase">
                        <span className="bg-white px-3 text-gray-400 font-semibold tracking-wider">Or continue with</span>
                    </div>
                </div>

                <button 
                    type="button"
                    className="w-full py-2.5 px-4 border border-gray-200 rounded-xl bg-white text-gray-700 font-semibold hover:bg-gray-50 active:scale-[0.98] shadow-sm hover:shadow transition-all duration-200 cursor-pointer flex items-center justify-center gap-2.5" 
                    onClick={handleGoogleauth}
                >
                    <FcGoogle size={20} />
                    <span>Sign up with Google</span>
                </button>

                <p className="text-center text-sm text-gray-500 mt-8">
                    Already have an account? &nbsp;
                    <span 
                        className="text-[#ff4d2d] hover:text-[#e03f20] font-bold cursor-pointer transition-colors"
                        onClick={() => navigate("/signin")}
                    >
                        Sign In
                    </span>
                </p>

            </div>
        </div>
    )
}

export default Signup
