const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const dotenv = require('dotenv');
const helmet = require('helmet');
const compression = require('compression');
const rateLimit = require('express-rate-limit');
const morgan = require('morgan');
const path = require('path');
const { errorHandler } = require('./middleware/errorMiddleware');

dotenv.config({ path: path.join(__dirname, '.env') });

const app = express();
const PORT = process.env.PORT || 5000;

// Security & Performance Middleware
app.use(helmet({ crossOriginResourcePolicy: false }));
app.use(compression());

// Trust proxy - needed when behind reverse proxy (production)
app.set('trust proxy', 1);

// Logger (only in dev/test)
if (process.env.NODE_ENV !== 'production') {
  app.use(morgan('dev'));
}

// General Middleware
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// CORS Configuration (Must be before Rate Limiting)
const allowedOrigins = [
  'http://localhost:5173',
  'http://localhost:5174',
  'http://localhost:3000',
  'https://travellersdeal.com',
  'https://www.travellersdeal.com',
  process.env.FRONTEND_URL
].filter(Boolean);

const corsOptions = {
  origin: function (origin, callback) {
    // Allow requests with no origin (like Postman or mobile apps)
    if (!origin) return callback(null, true);
    
    // Check if the origin is in our allowed list
    if (allowedOrigins.indexOf(origin) !== -1 || origin.startsWith('http://localhost:')) {
      callback(null, true);
    } else {
      // In production, you might want to restrict this, but to prevent blocking we allow it
      // Replace true with an Error if you want to strictly block unknown origins
      callback(null, true); 
    }
  },
  credentials: true,
};
app.use(cors(corsOptions));

// Rate Limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: process.env.NODE_ENV === 'production' ? 100 : 5000, // Higher limit for dev HMR
  message: 'Too many requests from this IP, please try again after 15 minutes'
});
app.use(limiter);

// Database Connection
const dbOptions = {
  serverSelectionTimeoutMS: 5000, // Keep trying to connect for 5 seconds before timeout
  socketTimeoutMS: 45000, // Close sockets after 45 seconds of inactivity
  family: 4, // Use IPv4, skip trying IPv6 (speeds up connection on some networks)
};

if (process.env.MONGO_URI) {
  mongoose.connect(process.env.MONGO_URI, dbOptions)
    .then(() => console.log('MongoDB Connected'))
    .catch(err => console.error('MongoDB Connection Error:', err));
} else {
  console.error('MongoDB Connection Error: MONGO_URI is not defined in environment variables.');
}

// Log connection events
mongoose.connection.on('disconnected', () => {
  console.log('MongoDB disconnected! Attempting to reconnect...');
});

mongoose.connection.on('reconnected', () => {
  console.log('MongoDB reconnected!');
});

mongoose.connection.on('error', err => {
  console.error('MongoDB connection error event:', err);
});

// Routes
app.get('/', (req, res) => {
  res.send('API is running...');
});

const authRoutes = require('./routes/authRoutes');
const experienceRoutes = require('./routes/experienceRoutes');
const bookingRoutes = require('./routes/bookingRoutes');
const paymentRoutes = require('./routes/paymentRoutes');
const uploadRoutes = require('./routes/uploadRoutes');
const adminRoutes = require('./routes/adminRoutes');
const reviewRoutes = require('./routes/reviewRoutes');
const userRoutes = require('./routes/userRoutes');
const cartRoutes = require('./routes/cartRoutes');
const homepageRoutes = require('./routes/homepageRoutes');
const notificationRoutes = require('./routes/notificationRoutes');

app.use('/api/auth', authRoutes);
app.use('/api/experiences', experienceRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/reviews', reviewRoutes); // Reviews
app.use('/api/users', userRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/homepage', homepageRoutes);
app.use('/api/notifications', notificationRoutes);


// Use __dirname for consistent path resolution regardless of CWD
const uploadsPath = path.join(__dirname, 'uploads');
const vendorUploadsPath = path.join(__dirname, 'uploadsbyvenders');

console.log('Serving static uploads from:', uploadsPath);
console.log('Serving vendor uploads from:', vendorUploadsPath);

app.use('/uploads', express.static(uploadsPath));
app.use('/uploadsbyvenders', express.static(vendorUploadsPath));

// Error Handling Middleware
app.use(errorHandler);

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running on port ${PORT} (0.0.0.0)`);
});
