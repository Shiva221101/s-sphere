const express = require('express');
const router = express.Router();
const { sendOtp, sendResetOtp, resetPassword, signup, login, getMe } = require('../controllers/authController');
const { authenticateToken } = require('../middleware/auth');

// Make sure all handlers are defined
router.post('/send-otp', sendOtp);
router.post('/send-reset-otp', sendResetOtp);
router.post('/reset-password', resetPassword);
router.post('/signup', signup);
router.post('/login', login);
router.get('/me', authenticateToken, getMe);

module.exports = router;