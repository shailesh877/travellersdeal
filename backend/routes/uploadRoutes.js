const express = require('express');
const router = express.Router();
const upload = require('../middleware/uploadMiddleware');
const { protect, admin } = require('../middleware/authMiddleware');

router.post('/', upload.single('image'), (req, res) => {
    if (!req.file) {
        return res.status(400).json({ message: 'No image file uploaded' });
    }
    return res.send({
        message: 'Image uploaded',
        // Return valid URL path regardless of file system path
        image: `/uploadsbyvenders/${req.file.filename}`,
    });
});

router.post('/multiple', protect, admin, upload.array('images', 10), (req, res) => {
    if (!req.files || req.files.length === 0) {
        return res.status(400).json({ message: 'No image files uploaded' });
    }
    const images = req.files.map((file) => `/uploadsbyvenders/${file.filename}`);
    return res.json({
        message: 'Images uploaded',
        images,
    });
});

module.exports = router;
