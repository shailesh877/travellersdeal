import React, { useState, useEffect, useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { API_URL } from '../config/api';
import { AuthContext } from '../context/AuthContext';
import {
    FaArrowLeft,
    FaEnvelope,
    FaTrashAlt,
    FaExclamationTriangle,
    FaCheckCircle,
    FaShieldAlt,
    FaKey,
    FaRedoAlt
} from 'react-icons/fa';

const DeleteAccount = () => {
    const { user, logout } = useContext(AuthContext);
    const navigate = useNavigate();

    // Step management: 1 = Email, 2 = OTP, 3 = Success
    const [step, setStep] = useState(1);

    const [email, setEmail] = useState('');
    const [otp, setOtp] = useState('');
    const [acknowledged, setAcknowledged] = useState(false);

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [message, setMessage] = useState('');

    // Timer for Resend OTP (60 seconds countdown)
    const [resendTimer, setResendTimer] = useState(0);

    // Auto-fill logged-in user's email
    useEffect(() => {
        if (user && user.email) {
            setEmail(user.email);
        }
    }, [user]);

    // Handle resend countdown timer
    useEffect(() => {
        let timer;
        if (resendTimer > 0) {
            timer = setTimeout(() => setResendTimer(resendTimer - 1), 1000);
        }
        return () => clearTimeout(timer);
    }, [resendTimer]);

    // Step 1: Send OTP to Email
    const handleSendOtp = async (e) => {
        if (e) e.preventDefault();
        setError('');
        setMessage('');

        if (!email.trim()) {
            setError('Please enter your email address.');
            return;
        }

        if (!acknowledged) {
            setError('Please acknowledge that you understand this action is permanent.');
            return;
        }

        setLoading(true);

        try {
            const { data } = await axios.post(`${API_URL}/auth/send-delete-otp`, {
                email: email.trim()
            });

            setMessage(data.message || 'Verification code sent to your email.');
            setStep(2);
            setResendTimer(60); // 60s cooldown
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to send OTP. Please check the email and try again.');
        } finally {
            setLoading(false);
        }
    };

    // Resend OTP handler
    const handleResendOtp = async () => {
        if (resendTimer > 0 || loading) return;
        setError('');
        setMessage('');
        setLoading(true);

        try {
            const { data } = await axios.post(`${API_URL}/auth/send-delete-otp`, {
                email: email.trim()
            });
            setMessage(data.message || 'A new verification code has been sent.');
            setResendTimer(60);
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to resend OTP. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    // Step 2: Verify OTP and Delete Account
    const handleVerifyAndDelete = async (e) => {
        e.preventDefault();
        setError('');
        setMessage('');

        if (!otp.trim() || otp.trim().length !== 6) {
            setError('Please enter a valid 6-digit OTP code.');
            return;
        }

        const confirmFinal = window.confirm(
            'FINAL CONFIRMATION: Are you absolutely sure you want to permanently delete your account? This action CANNOT be reversed.'
        );
        if (!confirmFinal) return;

        setLoading(true);

        try {
            const { data } = await axios.post(`${API_URL}/auth/verify-delete-account`, {
                email: email.trim(),
                otp: otp.trim()
            });

            // Log out user if current logged-in user matches deleted account
            if (user && user.email?.toLowerCase() === email.trim().toLowerCase()) {
                logout();
            }

            setMessage(data.message || 'Your account has been permanently deleted.');
            setStep(3);
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to delete account. The OTP may be invalid or expired.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-[#f8fafc] flex flex-col justify-center items-center py-16 px-4 sm:px-6 lg:px-8">
            <div className="w-full max-w-lg">
                {/* Back navigation */}
                <div className="mb-6 flex items-center justify-between">
                    <Link
                        to="/"
                        className="inline-flex items-center text-sm font-semibold text-gray-500 hover:text-primary transition-colors"
                    >
                        <FaArrowLeft className="mr-2 text-xs" /> Back to Home
                    </Link>
                    <span className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                        Account Privacy & Security
                    </span>
                </div>

                {/* Main Card */}
                <div className="bg-white rounded-3xl shadow-xl shadow-gray-200/50 border border-gray-100 overflow-hidden">
                    {/* Header banner */}
                    <div className="bg-gradient-to-r from-red-600 to-rose-700 px-6 py-8 text-white relative overflow-hidden">
                        <div className="absolute right-0 top-0 translate-x-4 -translate-y-4 opacity-10 text-9xl pointer-events-none">
                            <FaTrashAlt />
                        </div>
                        <div className="flex items-center gap-3 mb-2">
                            <div className="p-2.5 bg-white/20 backdrop-blur-md rounded-xl inline-flex text-white text-lg">
                                <FaShieldAlt />
                            </div>
                            <span className="text-xs font-bold uppercase tracking-wider text-red-200 bg-red-900/40 px-2.5 py-1 rounded-full">
                                Permanent Action
                            </span>
                        </div>
                        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Delete Account</h1>
                        <p className="text-red-100 text-sm mt-1 max-w-md">
                            Verify your identity with an OTP to permanently delete your Travellers Deal account.
                        </p>
                    </div>

                    {/* Step indicator */}
                    <div className="flex items-center border-b border-gray-100 px-6 py-3.5 bg-gray-50/70 text-xs font-semibold text-gray-500">
                        <div className={`flex items-center gap-1.5 ${step === 1 ? 'text-red-600 font-bold' : step > 1 ? 'text-green-600' : ''}`}>
                            <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] ${step === 1 ? 'bg-red-600 text-white' : step > 1 ? 'bg-green-600 text-white' : 'bg-gray-200 text-gray-600'}`}>
                                1
                            </span>
                            <span>Enter Email</span>
                        </div>
                        <span className="mx-3 text-gray-300">/</span>
                        <div className={`flex items-center gap-1.5 ${step === 2 ? 'text-red-600 font-bold' : step > 2 ? 'text-green-600' : ''}`}>
                            <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] ${step === 2 ? 'bg-red-600 text-white' : step > 2 ? 'bg-green-600 text-white' : 'bg-gray-200 text-gray-600'}`}>
                                2
                            </span>
                            <span>Verify OTP</span>
                        </div>
                        <span className="mx-3 text-gray-300">/</span>
                        <div className={`flex items-center gap-1.5 ${step === 3 ? 'text-green-600 font-bold' : ''}`}>
                            <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] ${step === 3 ? 'bg-green-600 text-white' : 'bg-gray-200 text-gray-600'}`}>
                                3
                            </span>
                            <span>Completed</span>
                        </div>
                    </div>

                    <div className="p-6 sm:p-8">
                        {/* Alerts */}
                        {error && (
                            <div className="mb-6 p-4 bg-red-50 border border-red-200 text-red-700 rounded-2xl text-sm flex items-start gap-3">
                                <FaExclamationTriangle className="text-red-500 mt-0.5 shrink-0 text-base" />
                                <div>
                                    <span className="font-semibold block">Error</span>
                                    {error}
                                </div>
                            </div>
                        )}

                        {message && step !== 3 && (
                            <div className="mb-6 p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl text-sm flex items-start gap-3">
                                <FaCheckCircle className="text-emerald-500 mt-0.5 shrink-0 text-base" />
                                <div>
                                    <span className="font-semibold block">Success</span>
                                    {message}
                                </div>
                            </div>
                        )}

                        {/* STEP 1: Enter Email */}
                        {step === 1 && (
                            <form onSubmit={handleSendOtp} className="space-y-5">
                                {/* Warning box */}
                                <div className="p-4 bg-amber-50 border border-amber-200/80 rounded-2xl text-amber-900 text-xs sm:text-sm space-y-2">
                                    <div className="flex items-center gap-2 font-bold text-amber-800">
                                        <FaExclamationTriangle className="text-amber-600" />
                                        <span>What will be deleted:</span>
                                    </div>
                                    <ul className="list-disc pl-5 space-y-1 text-amber-900/90 leading-relaxed">
                                        <li>Your personal profile details, login access, and email records.</li>
                                        <li>Your saved wishlist, cart items, and notifications.</li>
                                        <li>Vendor listings or provider records linked to your account.</li>
                                        <li>This action is <strong>irreversible</strong> and cannot be undone.</li>
                                    </ul>
                                </div>

                                <div>
                                    <label className="block text-sm font-bold text-gray-800 mb-1.5">
                                        Your Registered Email Address
                                    </label>
                                    <div className="relative">
                                        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
                                            <FaEnvelope />
                                        </div>
                                        <input
                                            type="email"
                                            value={email}
                                            onChange={(e) => setEmail(e.target.value)}
                                            placeholder="e.g. name@example.com"
                                            className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:border-red-500 focus:ring-2 focus:ring-red-100 text-gray-900 transition-all font-medium text-sm"
                                            required
                                            disabled={loading}
                                        />
                                    </div>
                                    <p className="text-xs text-gray-500 mt-1.5">
                                        We will send a 6-digit confirmation code (OTP) to this email.
                                    </p>
                                </div>

                                <div className="pt-2">
                                    <label className="flex items-start gap-3 cursor-pointer select-none">
                                        <input
                                            type="checkbox"
                                            checked={acknowledged}
                                            onChange={(e) => setAcknowledged(e.target.checked)}
                                            className="mt-1 h-4 w-4 rounded border-gray-300 text-red-600 focus:ring-red-500"
                                        />
                                        <span className="text-xs sm:text-sm text-gray-600 leading-snug">
                                            I understand that deleting my account is permanent and all associated personal data will be completely deleted.
                                        </span>
                                    </label>
                                </div>

                                <button
                                    type="submit"
                                    disabled={loading || !acknowledged || !email}
                                    className="w-full mt-4 bg-red-600 hover:bg-red-700 active:bg-red-800 text-white font-bold py-3.5 px-4 rounded-xl shadow-lg shadow-red-600/20 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 text-sm"
                                >
                                    {loading ? (
                                        <>
                                            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                            <span>Sending OTP...</span>
                                        </>
                                    ) : (
                                        <>
                                            <FaTrashAlt className="text-xs" />
                                            <span>Send Verification Code (OTP)</span>
                                        </>
                                    )}
                                </button>
                            </form>
                        )}

                        {/* STEP 2: Enter OTP */}
                        {step === 2 && (
                            <form onSubmit={handleVerifyAndDelete} className="space-y-6">
                                <div className="bg-red-50/70 border border-red-100 p-4 rounded-2xl text-center">
                                    <div className="w-12 h-12 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto mb-2 text-lg">
                                        <FaKey />
                                    </div>
                                    <h3 className="font-bold text-gray-900 text-base">Enter Verification Code</h3>
                                    <p className="text-xs text-gray-600 mt-1">
                                        We have sent a 6-digit verification code to:
                                    </p>
                                    <div className="font-bold text-gray-900 text-sm mt-1 bg-white inline-block px-3 py-1 rounded-lg border border-red-200">
                                        {email}
                                    </div>
                                    <div className="mt-2">
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setStep(1);
                                                setOtp('');
                                                setError('');
                                            }}
                                            className="text-xs text-red-600 hover:text-red-700 font-semibold underline"
                                        >
                                            Change Email
                                        </button>
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-sm font-bold text-gray-800 mb-2 text-center">
                                        6-Digit OTP Code
                                    </label>
                                    <input
                                        type="text"
                                        inputMode="numeric"
                                        pattern="[0-9]*"
                                        maxLength={6}
                                        value={otp}
                                        onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                                        placeholder="000000"
                                        className="w-full text-center text-3xl font-mono tracking-[0.5em] py-3.5 px-4 border-2 border-gray-300 rounded-2xl focus:outline-none focus:border-red-600 focus:ring-4 focus:ring-red-100 text-gray-900 font-bold transition-all"
                                        required
                                        autoFocus
                                    />
                                    <p className="text-center text-xs text-gray-500 mt-2">
                                        Code expires in 10 minutes. Please check your spam folder if you haven't received it.
                                    </p>
                                </div>

                                <div className="flex items-center justify-between text-xs text-gray-600 pt-1">
                                    <span>Didn't receive the email?</span>
                                    {resendTimer > 0 ? (
                                        <span className="font-semibold text-gray-400">
                                            Resend in {resendTimer}s
                                        </span>
                                    ) : (
                                        <button
                                            type="button"
                                            onClick={handleResendOtp}
                                            disabled={loading}
                                            className="inline-flex items-center gap-1.5 text-red-600 font-bold hover:underline"
                                        >
                                            <FaRedoAlt className="text-[10px]" /> Resend OTP
                                        </button>
                                    )}
                                </div>

                                <div className="p-3.5 bg-red-100/60 border border-red-200 rounded-xl text-red-800 text-xs">
                                    <strong>Final Alert:</strong> Clicking the button below will immediately wipe your account data.
                                </div>

                                <div className="flex flex-col gap-3">
                                    <button
                                        type="submit"
                                        disabled={loading || otp.length !== 6}
                                        className="w-full bg-red-600 hover:bg-red-700 active:bg-red-800 text-white font-bold py-3.5 px-4 rounded-xl shadow-lg shadow-red-600/30 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 text-sm"
                                    >
                                        {loading ? (
                                            <>
                                                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                                <span>Verifying & Deleting...</span>
                                            </>
                                        ) : (
                                            <>
                                                <FaTrashAlt className="text-xs" />
                                                <span>Verify & Permanently Delete Account</span>
                                            </>
                                        )}
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => {
                                            setStep(1);
                                            setOtp('');
                                            setError('');
                                        }}
                                        className="w-full bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold py-2.5 rounded-xl transition-colors text-xs"
                                    >
                                        Cancel & Go Back
                                    </button>
                                </div>
                            </form>
                        )}

                        {/* STEP 3: Completed Success Screen */}
                        {step === 3 && (
                            <div className="text-center py-6 space-y-5">
                                <div className="w-20 h-20 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto text-4xl shadow-inner">
                                    <FaCheckCircle />
                                </div>

                                <div>
                                    <h2 className="text-2xl font-black text-gray-900">Account Deleted</h2>
                                    <p className="text-gray-600 text-sm mt-2 max-w-sm mx-auto leading-relaxed">
                                        Your account associated with <strong>{email}</strong> and all personal data have been permanently removed from Travellers Deal.
                                    </p>
                                </div>

                                <div className="p-4 bg-gray-50 border border-gray-100 rounded-2xl text-xs text-gray-500 text-left space-y-1">
                                    <p>• Your login credentials are now invalid.</p>
                                    <p>• Your active sessions have been signed out.</p>
                                    <p>• We're sad to see you go! You are welcome to create a fresh account anytime.</p>
                                </div>

                                <div className="pt-4">
                                    <Link
                                        to="/"
                                        className="w-full inline-block bg-primary hover:bg-cyan-600 text-white font-bold py-3.5 px-6 rounded-xl transition-all shadow-md text-sm"
                                    >
                                        Return to Homepage
                                    </Link>
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                {/* Additional Help Section */}
                <div className="mt-8 text-center text-xs text-gray-500">
                    <p>
                        Need help or have questions regarding data privacy?{' '}
                        <Link to="/contact" className="text-primary hover:underline font-semibold">
                            Contact Support
                        </Link>
                    </p>
                </div>
            </div>
        </div>
    );
};

export default DeleteAccount;