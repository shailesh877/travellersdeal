const express = require('express');
const router = express.Router();
const {
    registerUser,
    loginUser,
    googleLogin,
    facebookLogin,
    forgotPassword,
    resetPassword,
    continueWithEmail,
    sendDeleteAccountOtp,
    verifyAndDeleteAccount
} = require('../controllers/authController');

router.post('/register', registerUser);
router.post('/login', loginUser);
router.post('/continue', continueWithEmail);
router.post('/google', googleLogin);
router.post('/facebook', facebookLogin);
router.post('/forgotpassword', forgotPassword);
router.put('/resetpassword/:token', resetPassword);

// Delete Account via Email + OTP
router.post('/send-delete-otp', sendDeleteAccountOtp);
router.post('/verify-delete-account', verifyAndDeleteAccount);

module.exports = router;
