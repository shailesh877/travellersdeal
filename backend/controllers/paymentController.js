const Razorpay = require('razorpay');
const crypto = require('crypto');
const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.join(__dirname, '..', '.env') });

let cachedRazorpayClient = null;
let cachedCredentialsKey = '';

/**
 * Lazily creates and caches the Razorpay client when credentials are present.
 * Prevents the server from crashing at startup if Razorpay env vars are missing.
 */
const getRazorpayClient = () => {
    const keyId = process.env.RAZORPAY_KEY_ID ? process.env.RAZORPAY_KEY_ID.trim() : '';
    const keySecret = process.env.RAZORPAY_KEY_SECRET ? process.env.RAZORPAY_KEY_SECRET.trim() : '';

    if (!keyId || !keySecret) {
        return null;
    }

    const credentialsKey = `${keyId}:${keySecret}`;
    if (!cachedRazorpayClient || cachedCredentialsKey !== credentialsKey) {
        cachedRazorpayClient = new Razorpay({
            key_id: keyId,
            key_secret: keySecret,
        });
        cachedCredentialsKey = credentialsKey;
    }

    return cachedRazorpayClient;
};

// @desc    Create Razorpay Order
// @route   POST /api/payments/create-order
// @access  Private
const createOrder = async (req, res) => {
    try {
        const razorpay = getRazorpayClient();
        if (!razorpay) {
            return res.status(503).json({
                message: 'Razorpay payment gateway is not configured. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in backend/.env.',
            });
        }

        const { amount, currency } = req.body;
        const parsedAmount = Number(amount);
        if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
            return res.status(400).json({ message: 'Valid positive payment amount is required.' });
        }

        const options = {
            amount: Math.round(parsedAmount),
            currency: currency || 'INR',
            receipt: `receipt_${Date.now()}`,
        };

        const order = await razorpay.orders.create(options);
        return res.json(order);
    } catch (error) {
        return res.status(500).json({ message: error.message });
    }
};

// @desc    Verify Razorpay Payment
// @route   POST /api/payments/verify
// @access  Private
const verifyPayment = async (req, res) => {
    try {
        const keySecret = process.env.RAZORPAY_KEY_SECRET ? process.env.RAZORPAY_KEY_SECRET.trim() : '';
        if (!keySecret) {
            return res.status(503).json({
                message: 'Razorpay payment gateway is not configured. Set RAZORPAY_KEY_SECRET in backend/.env.',
            });
        }

        const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
        if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
            return res.status(400).json({
                status: 'failure',
                message: 'Missing Razorpay verification fields.',
            });
        }

        const body = `${razorpay_order_id}|${razorpay_payment_id}`;

        const expectedSignature = crypto
            .createHmac('sha256', keySecret)
            .update(body)
            .digest('hex');

        const expectedBuffer = Buffer.from(expectedSignature, 'utf8');
        const receivedBuffer = Buffer.from(String(razorpay_signature), 'utf8');
        const isSignatureValid =
            expectedBuffer.length === receivedBuffer.length &&
            crypto.timingSafeEqual(expectedBuffer, receivedBuffer);

        if (isSignatureValid) {
            return res.json({ status: 'success', message: 'Payment verified' });
        }
        return res.status(400).json({ status: 'failure', message: 'Invalid signature' });
    } catch (error) {
        return res.status(500).json({ message: error.message });
    }
};

// @desc    Get Razorpay Key ID
// @route   GET /api/payments/key
// @access  Private
const getRazorpayKey = (req, res) => {
    const keyId = process.env.RAZORPAY_KEY_ID ? process.env.RAZORPAY_KEY_ID.trim() : '';
    if (!keyId) {
        return res.status(503).json({
            message: 'Razorpay key is not configured. Set RAZORPAY_KEY_ID in backend/.env.',
        });
    }
    return res.json({ keyId });
};

module.exports = { createOrder, verifyPayment, getRazorpayKey };
