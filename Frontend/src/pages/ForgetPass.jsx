import axios from 'axios';
import React, { useState } from 'react'
import { IoIosArrowBack } from "react-icons/io";
import { useNavigate } from 'react-router-dom';
import { serverUrl } from '../App';

const ForgetPass = () => {
    const [steps, setSteps] = useState(1);
    const [email, setEmail] = useState('')
    const bgColor = "#fff9f6";
    const borderColor = "#ddd";
    const navigate = useNavigate();
    const [otp, setOtp] = useState("");
    const [newpass, setNewpass] = useState("")
    const [confpass, setConfpass] = useState("")
    const [err, setErr] = useState("")


    const handlestep1 = async () => {
        try {
            const result = await axios.post(`${serverUrl}/api/auth/send-otp`, { email }, { withCredentials: true })
            console.log(result);
            setSteps(2);
            setErr("");
        } catch (error) {
            setErr(error.response.data.message)
        }
    }
    const handlestep2 = async () => {
        try {
            const result = await axios.post(`${serverUrl}/api/auth/verify`, { email, otp }, { withCredentials: true })
            console.log(result);
            setSteps(3);
            setErr("");
        } catch (error) {
            setErr(error.response.data.message)
        }
    }
    const handlestep3 = async () => {
        if (newpass != confpass) {
            return null
        }
        try {
            await axios.post(`${serverUrl}/api/auth/reset-pass`, { email, newpassword: newpass }, { withCredentials: true })
            setSteps(1);
            navigate("/signin");
            setErr("");
        } catch (error) {
            setErr(error.response.data.message)
        }
    }
    return (
        <div className="min-h-screen p-4 w-full flex items-center justify-center bg-gradient-to-br from-[#fffcfb] via-[#fff9f6] to-[#fff5f1]">
            <div className="bg-white/95 backdrop-blur-md rounded-2xl shadow-xl shadow-orange-950/5 w-full max-w-md p-8 border border-orange-100/50">

                <div className="flex items-center gap-3 mb-6">
                    <button 
                        type="button"
                        onClick={() => navigate("/signin")}
                        className="p-2 hover:bg-orange-50 rounded-xl text-[#ff4d2d] transition-colors cursor-pointer"
                        aria-label="Go back"
                    >
                        <IoIosArrowBack size={24} />
                    </button>
                    <h1 className="text-2xl font-extrabold text-gray-900 tracking-tight">Reset Password</h1>
                </div>

                {
                    steps == 1
                    &&
                    <div>
                        <p className="text-sm text-gray-500 mb-6">Enter your registered email address and we'll send you a verification code.</p>
                        <div className="mb-5">
                            <label htmlFor="email" className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Email Address</label>
                            <input 
                                type="email" 
                                id="email"
                                className="w-full rounded-xl border border-gray-200 bg-gray-50/50 px-4 py-3 text-gray-700 placeholder-gray-400 focus:bg-white focus:border-[#ff4d2d] focus:ring-4 focus:ring-[#ff4d2d]/10 transition-all duration-200 outline-none"
                                onChange={(e) => setEmail(e.target.value)}
                                value={email}
                                placeholder="name@example.com"
                            />
                        </div>

                        <button 
                            className="w-full mt-4 py-3 px-4 bg-gradient-to-r from-[#ff4d2d] to-[#ff7a55] text-white font-bold rounded-xl shadow-[0_4px_12px_rgba(255,77,45,0.2)] hover:shadow-[0_6px_20px_rgba(255,77,45,0.3)] hover:from-[#e03f20] hover:to-[#ff633b] active:scale-[0.98] transition-all duration-200 cursor-pointer flex items-center justify-center"
                            onClick={() => handlestep1()}
                        >
                            Send Verification Code
                        </button>

                        {err && (
                            <p className="text-red-500 text-xs font-semibold text-center mt-3 bg-red-50 py-2 px-3 rounded-lg border border-red-150 animate-pulse">
                                {err}
                            </p>
                        )}
                    </div>
                }

                {
                    steps == 2
                    &&
                    <div>
                        <p className="text-sm text-gray-500 mb-6">We've sent a 6-digit verification code to <span className="font-semibold text-gray-800">{email}</span>.</p>
                        <div className="mb-5">
                            <label htmlFor="otp" className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Verification Code (OTP)</label>
                            <input 
                                type="text" 
                                id="otp"
                                className="w-full rounded-xl border border-gray-200 bg-gray-50/50 px-4 py-3 text-gray-700 placeholder-gray-400 focus:bg-white focus:border-[#ff4d2d] focus:ring-4 focus:ring-[#ff4d2d]/10 transition-all duration-200 outline-none text-center text-lg font-bold tracking-widest"
                                onChange={(e) => setOtp(e.target.value)}
                                value={otp}
                                placeholder="------"
                            />
                        </div>

                        <button 
                            className="w-full mt-4 py-3 px-4 bg-gradient-to-r from-[#ff4d2d] to-[#ff7a55] text-white font-bold rounded-xl shadow-[0_4px_12px_rgba(255,77,45,0.2)] hover:shadow-[0_6px_20px_rgba(255,77,45,0.3)] hover:from-[#e03f20] hover:to-[#ff633b] active:scale-[0.98] transition-all duration-200 cursor-pointer flex items-center justify-center"
                            onClick={() => handlestep2()}
                        >
                            Verify Code
                        </button>

                        {err && (
                            <p className="text-red-500 text-xs font-semibold text-center mt-3 bg-red-50 py-2 px-3 rounded-lg border border-red-150 animate-pulse">
                                {err}
                            </p>
                        )}
                    </div>
                }

                {
                    steps == 3
                    &&
                    <div>
                        <p className="text-sm text-gray-500 mb-6">Code verified successfully. Please choose a new secure password.</p>
                        <div className="mb-4">
                            <label htmlFor="newpass" className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">New Password</label>
                            <input 
                                type="password" 
                                id="newpass"
                                className="w-full rounded-xl border border-gray-200 bg-gray-50/50 px-4 py-3 text-gray-700 placeholder-gray-400 focus:bg-white focus:border-[#ff4d2d] focus:ring-4 focus:ring-[#ff4d2d]/10 transition-all duration-200 outline-none"
                                onChange={(e) => setNewpass(e.target.value)}
                                value={newpass}
                                placeholder="Enter new password"
                            />
                        </div>
                        <div className="mb-5">
                            <label htmlFor="confpass" className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Confirm New Password</label>
                            <input 
                                type="password" 
                                id="confpass"
                                className="w-full rounded-xl border border-gray-200 bg-gray-50/50 px-4 py-3 text-gray-700 placeholder-gray-400 focus:bg-white focus:border-[#ff4d2d] focus:ring-4 focus:ring-[#ff4d2d]/10 transition-all duration-200 outline-none"
                                onChange={(e) => setConfpass(e.target.value)}
                                value={confpass}
                                placeholder="Confirm new password"
                            />
                        </div>

                        <button 
                            className="w-full mt-4 py-3 px-4 bg-gradient-to-r from-[#ff4d2d] to-[#ff7a55] text-white font-bold rounded-xl shadow-[0_4px_12px_rgba(255,77,45,0.2)] hover:shadow-[0_6px_20px_rgba(255,77,45,0.3)] hover:from-[#e03f20] hover:to-[#ff633b] active:scale-[0.98] transition-all duration-200 cursor-pointer flex items-center justify-center"
                            onClick={() => handlestep3()}
                        >
                            Reset Password
                        </button>

                        {err && (
                            <p className="text-red-500 text-xs font-semibold text-center mt-3 bg-red-50 py-2 px-3 rounded-lg border border-red-150 animate-pulse">
                                {err}
                            </p>
                        )}
                    </div>
                }

            </div>
        </div>
    )
}

export default ForgetPass
