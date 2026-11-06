const User = require('../models/User');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const sendEmail = require('../utils/sendEmail');

const generateToken = (id) => {
    return jwt.sign({ id }, process.env.JWT_SECRET, {
        expiresIn: '30d',
    });
};

// @desc    Register a new user
// @route   POST /api/auth/register
// @access  Public
const registerUser = async (req, res) => {
    try {
        const { name, email, password, role, vendorDetails } = req.body;

        const userExists = await User.findOne({ email });
        if (userExists) {
            return res.status(400).json({ message: 'User already exists' });
        }

        const user = await User.create({
            name,
            email,
            password,
            role: role || 'traveler',
            vendorDetails: role === 'vendor' ? vendorDetails : undefined,
        });

        if (user) {
            res.status(201).json({
                _id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                isSuperAdmin: user.isSuperAdmin,
                adminPermissions: user.adminPermissions,
                isVerified: user.isVerified,
                isActive: user.isActive,
                token: generateToken(user._id),
            });
        } else {
            res.status(400).json({ message: 'Invalid user data' });
        }
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Auth user & get token
// @route   POST /api/auth/login
// @access  Public
const loginUser = async (req, res) => {
    try {
        const { email, password } = req.body;

        const user = await User.findOne({ email });

        if (user && (await user.matchPassword(password))) {
            if (user.isActive === false) {
                return res.status(403).json({ message: 'Your account has been blocked by the administrator.' });
            }

            res.json({
                _id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                isSuperAdmin: user.isSuperAdmin,
                adminPermissions: user.adminPermissions,
                isVerified: user.isVerified,
                isActive: user.isActive,
                token: generateToken(user._id),
            });
        } else {
            res.status(401).json({ message: 'Invalid email or password' });
        }
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

const { OAuth2Client } = require('google-auth-library');
const axios = require('axios');

const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

// @desc    Google Login
// @route   POST /api/auth/google
// @access  Public
const googleLogin = async (req, res) => {
    try {
        const { token } = req.body;
        const ticket = await client.verifyIdToken({
            idToken: token,
            audience: process.env.GOOGLE_CLIENT_ID,
        });

        const { name, email, picture } = ticket.getPayload();

        let user = await User.findOne({ email });

        if (user) {
            if (user.isActive === false) {
                return res.status(403).json({ message: 'Your account has been blocked by the administrator.' });
            }

            // If user exists, update provider if needed or just login
            // Note: We are not merging accounts for security without verification, 
            // but for simplicity here we assume email ownership is enough from Google.
            res.json({
                _id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                isSuperAdmin: user.isSuperAdmin,
                adminPermissions: user.adminPermissions,
                token: generateToken(user._id),
            });
        } else {
            // Create new user
            const randomPassword = Math.random().toString(36).slice(-8);
            user = await User.create({
                name,
                email,
                password: randomPassword,
                provider: 'google',
                isVerified: true // Google emails are verified
            });

            res.status(201).json({
                _id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                isSuperAdmin: user.isSuperAdmin,
                adminPermissions: user.adminPermissions,
                token: generateToken(user._id),
            });
        }

    } catch (error) {
        res.status(400).json({ message: 'Google Login Failed: ' + error.message });
    }
};

// @desc    Facebook Login
// @route   POST /api/auth/facebook
// @access  Public
const facebookLogin = async (req, res) => {
    try {
        const { accessToken, userID } = req.body;
        const url = `https://graph.facebook.com/v2.11/${userID}/?fields=id,name,email,picture&access_token=${accessToken}`;

        const { data } = await axios.get(url);
        const { email, name } = data;

        if (!email) {
            return res.status(400).json({ message: 'Facebook account does not have an email.' });
        }

        let user = await User.findOne({ email });

        if (user) {
            if (user.isActive === false) {
                return res.status(403).json({ message: 'Your account has been blocked by the administrator.' });
            }

            res.json({
                _id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                isSuperAdmin: user.isSuperAdmin,
                adminPermissions: user.adminPermissions,
                token: generateToken(user._id),
            });
        } else {
            const randomPassword = Math.random().toString(36).slice(-8);
            user = await User.create({
                name,
                email,
                password: randomPassword,
                provider: 'facebook',
                isVerified: true
            });

            res.status(201).json({
                _id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                isSuperAdmin: user.isSuperAdmin,
                adminPermissions: user.adminPermissions,
                token: generateToken(user._id),
            });
        }

    } catch (error) {
        res.status(400).json({ message: 'Facebook Login Failed: ' + error.message });
    }
};

// @desc    Forgot Password
// @route   POST /api/auth/forgotpassword
// @access  Public
const forgotPassword = async (req, res) => {
    try {
        const user = await User.findOne({ email: req.body.email });

        if (!user) {
            return res.status(404).json({ message: 'There is no user with that email' });
        }

        if (user.isActive === false) {
            return res.status(403).json({ message: 'Your account has been blocked by the administrator.' });
        }

        // Get reset token (this also sets the hashed token and expiration on the user object)
        const resetToken = user.getResetPasswordToken();

        // Save the updated user object (with reset token fields)
        await user.save({ validateBeforeSave: false });

        // Frontend URL for the reset page
        // Format: http://localhost:5173/reset-password/:token
        const resetUrl = `${process.env.FRONTEND_URL || 'http://localhost:5173'}/reset-password/${resetToken}`;

        const message = `You are receiving this email because you (or someone else) has requested the reset of a password. Please make a PUT request to: \n\n ${resetUrl}`;

        try {
            await sendEmail({
                email: user.email,
                subject: 'Password reset token',
                message,
            });

            res.status(200).json({ success: true, message: 'Email sent' });
        } catch (error) {
            console.error(error);
            // Reset fields since email failed
            user.resetPasswordToken = undefined;
            user.resetPasswordExpire = undefined;
            await user.save({ validateBeforeSave: false });

            return res.status(500).json({ message: 'Email could not be sent' });
        }
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Reset Password
// @route   PUT /api/auth/resetpassword/:token
// @access  Public
const resetPassword = async (req, res) => {
    try {
        // Recreate the hash from the token in URL
        const resetPasswordToken = crypto
            .createHash('sha256')
            .update(req.params.token)
            .digest('hex');

        // Find user by hashed token & check expiration
        const user = await User.findOne({
            resetPasswordToken,
            resetPasswordExpire: { $gt: Date.now() },
        });

        if (!user) {
            return res.status(400).json({ message: 'Invalid or expired token' });
        }

        // Set new password
        user.password = req.body.password;
        // Hash it immediately or let pre-save hook do it (we have pre-save hook in user model)

        // Clear reset fields
        user.resetPasswordToken = undefined;
        user.resetPasswordExpire = undefined;

        await user.save();

        res.status(200).json({
            success: true,
            message: 'Password reset successful',
            token: generateToken(user._id),
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Continue with Email (Smart Login/Register)
// @route   POST /api/auth/continue
// @access  Public
const continueWithEmail = async (req, res) => {
    try {
        const { name, email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ message: 'Email and password are required' });
        }

        let user = await User.findOne({ email });

        if (user) {
            // Login flow
            if (await user.matchPassword(password)) {
                if (user.isActive === false) {
                    return res.status(403).json({ message: 'Your account has been blocked by the administrator.' });
                }
                return res.json({
                    _id: user._id,
                    name: user.name,
                    email: user.email,
                    role: user.role,
                    isSuperAdmin: user.isSuperAdmin,
                    adminPermissions: user.adminPermissions,
                    isVerified: user.isVerified,
                    isActive: user.isActive,
                    token: generateToken(user._id),
                });
            } else {
                return res.status(401).json({ message: 'Invalid email or password' });
            }
        } else {
            // Register flow
            user = await User.create({
                name: name || email.split('@')[0],
                email,
                password,
                role: 'traveler',
            });

            if (user) {
                return res.status(201).json({
                    _id: user._id,
                    name: user.name,
                    email: user.email,
                    role: user.role,
                    isSuperAdmin: user.isSuperAdmin,
                    adminPermissions: user.adminPermissions,
                    isVerified: user.isVerified,
                    isActive: user.isActive,
                    token: generateToken(user._id),
                });
            } else {
                return res.status(400).json({ message: 'Invalid user data' });
            }
        }
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Send OTP for account deletion
// @route   POST /api/auth/send-delete-otp
// @access  Public
const sendDeleteAccountOtp = async (req, res) => {
    try {
        const { email } = req.body;

        if (!email) {
            return res.status(400).json({ message: 'Email address is required.' });
        }

        const normalizedEmail = email.toLowerCase().trim();
        const user = await User.findOne({ email: normalizedEmail });

        if (!user) {
            return res.status(404).json({ message: 'No account found with this email address.' });
        }

        if (user.isSuperAdmin) {
            return res.status(403).json({ message: 'Super Admin accounts cannot be deleted.' });
        }

        // Generate 6-digit numeric OTP
        const otp = Math.floor(100000 + Math.random() * 900000).toString();

        // Hash the OTP with SHA-256 before storing
        const hashedOtp = crypto.createHash('sha256').update(otp).digest('hex');

        user.deleteAccountOtp = hashedOtp;
        user.deleteAccountOtpExpire = Date.now() + 10 * 60 * 1000; // 10 minutes validity

        await user.save({ validateBeforeSave: false });

        // Prepare email
        const subject = 'Account Deletion Verification Code - Travellers Deal';
        const textMessage = `Hello ${user.name},\n\nYou have requested to delete your Travellers Deal account (${user.email}).\n\nYour 6-digit OTP verification code is: ${otp}\n\nThis OTP is valid for 10 minutes.\n\nWARNING: Once verified, your account and profile data will be permanently deleted.\n\nIf you did not request this, please ignore this email.\n\nTravellers Deal Team`;

        const htmlMessage = `
            <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 560px; margin: 0 auto; background: #ffffff; border: 1px solid #e5e7eb; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.05);">
                <div style="background: #e11d48; padding: 24px; text-align: center; color: #ffffff;">
                    <h1 style="margin: 0; font-size: 22px; font-weight: bold; letter-spacing: 0.5px;">Travellers Deal</h1>
                    <p style="margin: 6px 0 0 0; font-size: 14px; opacity: 0.9;">Account Deletion Request</p>
                </div>
                <div style="padding: 28px 24px; color: #374151; font-size: 15px; line-height: 1.6;">
                    <p style="margin-top: 0;">Hello <strong>${user.name}</strong>,</p>
                    <p>We received a request to permanently delete your <strong>Travellers Deal</strong> account associated with <strong>${user.email}</strong>.</p>
                    <p>To confirm this action, please enter the one-time verification code below:</p>
                    
                    <div style="background: #f8fafc; border: 2px dashed #cbd5e1; border-radius: 8px; text-align: center; padding: 18px; margin: 24px 0;">
                        <span style="font-size: 32px; font-weight: 800; letter-spacing: 8px; color: #e11d48; font-family: monospace;">${otp}</span>
                        <div style="margin-top: 6px; font-size: 12px; color: #64748b;">Valid for 10 minutes</div>
                    </div>

                    <div style="background: #fef2f2; border-left: 4px solid #ef4444; padding: 12px 14px; border-radius: 4px; margin-bottom: 20px;">
                        <p style="margin: 0; color: #991b1b; font-size: 13px;">
                            <strong>Permanent Action Warning:</strong> Once confirmed, this action cannot be undone. All your account details, cart items, and notifications will be permanently deleted.
                        </p>
                    </div>

                    <p style="font-size: 13px; color: #6b7280;">If you didn't request this deletion, you can ignore this email. Your account remains completely secure.</p>
                </div>
                <div style="background: #f9fafb; padding: 16px; text-align: center; font-size: 12px; color: #9ca3af; border-top: 1px solid #f3f4f6;">
                    &copy; ${new Date().getFullYear()} Travellers Deal. All rights reserved.
                </div>
            </div>
        `;

        try {
            await sendEmail({
                email: user.email,
                subject,
                message: textMessage,
                html: htmlMessage,
            });

            return res.status(200).json({
                success: true,
                message: 'Verification OTP has been sent to your email.'
            });
        } catch (emailError) {
            console.error('Error sending delete OTP email:', emailError);
            user.deleteAccountOtp = undefined;
            user.deleteAccountOtpExpire = undefined;
            await user.save({ validateBeforeSave: false });

            return res.status(500).json({
                message: 'Failed to send OTP to your email. Please try again later.'
            });
        }
    } catch (error) {
        console.error('sendDeleteAccountOtp error:', error);
        return res.status(500).json({ message: error.message || 'Server error while sending OTP.' });
    }
};

// @desc    Verify OTP and permanently delete user account
// @route   POST /api/auth/verify-delete-account
// @access  Public
const verifyAndDeleteAccount = async (req, res) => {
    try {
        const { email, otp } = req.body;

        if (!email || !otp) {
            return res.status(400).json({ message: 'Email and OTP are required.' });
        }

        const normalizedEmail = email.toLowerCase().trim();
        const user = await User.findOne({ email: normalizedEmail });

        if (!user) {
            return res.status(404).json({ message: 'No account found with this email address.' });
        }

        if (user.isSuperAdmin) {
            return res.status(403).json({ message: 'Super Admin accounts cannot be deleted.' });
        }

        if (!user.deleteAccountOtp || !user.deleteAccountOtpExpire) {
            return res.status(400).json({ message: 'No OTP requested or it has already been used. Please request a new code.' });
        }

        if (user.deleteAccountOtpExpire < Date.now()) {
            user.deleteAccountOtp = undefined;
            user.deleteAccountOtpExpire = undefined;
            await user.save({ validateBeforeSave: false });
            return res.status(400).json({ message: 'OTP has expired. Please request a new code.' });
        }

        const enteredHash = crypto.createHash('sha256').update(otp.toString().trim()).digest('hex');
        if (user.deleteAccountOtp !== enteredHash) {
            return res.status(400).json({ message: 'Invalid OTP code. Please enter the correct 6-digit code.' });
        }

        const userId = user._id;

        // Clean up related data
        try {
            const Cart = require('../models/Cart');
            await Cart.deleteMany({ user: userId });
        } catch (e) {
            console.error('Error deleting user cart:', e);
        }

        try {
            const Notification = require('../models/Notification');
            await Notification.deleteMany({ user: userId });
        } catch (e) {
            console.error('Error deleting user notifications:', e);
        }

        try {
            if (user.role === 'vendor') {
                const Experience = require('../models/Experience');
                await Experience.updateMany({ vendor: userId }, { isActive: false, status: 'rejected' });
            }
        } catch (e) {
            console.error('Error disabling vendor experiences:', e);
        }

        // Permanently delete user
        await User.findByIdAndDelete(userId);

        return res.status(200).json({
            success: true,
            message: 'Your account and associated profile data have been permanently deleted.'
        });
    } catch (error) {
        console.error('verifyAndDeleteAccount error:', error);
        return res.status(500).json({ message: error.message || 'Server error while deleting account.' });
    }
};

module.exports = {
    registerUser,
    loginUser,
    googleLogin,
    facebookLogin,
    forgotPassword,
    resetPassword,
    continueWithEmail,
    sendDeleteAccountOtp,
    verifyAndDeleteAccount
};
