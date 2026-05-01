const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { sendOTP, verifyOTP, storeOTP } = require('../utils/emailService');

const JWT_SECRET = process.env.JWT_SECRET || 'secret-key';

const sendOtp = async (req, res) => {
    const { email } = req.body;
    
    if (!email) {
        return res.status(400).json({ error: 'Email required' });
    }
    
    const otp = Math.floor(1000 + Math.random() * 9000).toString();
    storeOTP(email, otp);
    
    try {
        await sendOTP(email, otp);
        res.json({ message: 'OTP sent successfully' });
    } catch (error) {
        console.error('Email error:', error);
        res.status(500).json({ error: 'Failed to send OTP' });
    }
};

// Send OTP for password reset
const sendResetOtp = async (req, res) => {
    const { email } = req.body;
    
    if (!email) {
        return res.status(400).json({ error: 'Email required' });
    }
    
    // Check if user exists
    const user = await User.findByEmail(email);
    if (!user) {
        return res.status(404).json({ error: 'No account found with this email' });
    }
    
    const otp = Math.floor(1000 + Math.random() * 9000).toString();
    storeOTP(email, otp);
    
    try {
        await sendOTP(email, otp);
        res.json({ message: 'Reset OTP sent successfully' });
    } catch (error) {
        console.error('Email error:', error);
        res.status(500).json({ error: 'Failed to send OTP' });
    }
};

// Reset password using OTP
const resetPassword = async (req, res) => {
    const { email, otp, newPassword } = req.body;
    
    // Verify OTP
    if (!verifyOTP(email, otp)) {
        return res.status(400).json({ error: 'Invalid or expired OTP' });
    }
    
    // Check if user exists
    const user = await User.findByEmail(email);
    if (!user) {
        return res.status(404).json({ error: 'User not found' });
    }
    
    // Hash new password
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    
    // Update password
    await User.updatePassword(email, hashedPassword);
    
    res.json({ message: 'Password reset successfully! Please login with your new password.' });
};

const signup = async (req, res) => {
    const { email, username, password, otp, fullName, bio } = req.body;
    
    // Verify OTP
    if (!verifyOTP(email, otp)) {
        return res.status(400).json({ error: 'Invalid or expired OTP' });
    }
    
    // Check if username exists
    const existingUser = await User.findByUsername(username);
    if (existingUser) {
        return res.status(400).json({ error: 'Username already taken' });
    }
    
    // Check if email exists
    const existingEmail = await User.findByEmail(email);
    if (existingEmail) {
        return res.status(400).json({ error: 'Email already registered' });
    }
    
    const hashedPassword = await bcrypt.hash(password, 10);
    const userId = await User.create({
        email,
        username,
        password: hashedPassword,
        full_name: fullName,
        bio
    });
    
    const token = jwt.sign(
        { userId, email, username },
        JWT_SECRET,
        { expiresIn: '7d' }
    );
    
    res.json({
        message: 'Signup successful',
        token,
        user: { id: userId, email, username }
    });
};

const login = async (req, res) => {
    const { email, password } = req.body;
    
    const user = await User.findByEmail(email);
    if (!user) {
        return res.status(401).json({ error: 'Invalid credentials' });
    }
    
    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) {
        return res.status(401).json({ error: 'Invalid credentials' });
    }
    
    const token = jwt.sign(
        { userId: user.id, email: user.email, username: user.username },
        JWT_SECRET,
        { expiresIn: '7d' }
    );
    
    res.json({
        message: 'Login successful',
        token,
        user: {
            id: user.id,
            email: user.email,
            username: user.username,
            full_name: user.full_name,
            bio: user.bio,
            profile_pic: user.profile_pic
        }
    });
};

const getMe = async (req, res) => {
    const user = await User.findById(req.user.userId);
    if (!user) {
        return res.status(404).json({ error: 'User not found' });
    }
    res.json(user);
};

module.exports = { sendOtp, sendResetOtp, resetPassword, signup, login, getMe };