const nodemailer = require('nodemailer');

const otpStore = new Map();

// Create transporter only if Gmail credentials are provided
let transporter = null;

try {
    if (process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD) {
        transporter = nodemailer.createTransport({
            service: 'gmail',
            auth: {
                user: process.env.GMAIL_USER,
                pass: process.env.GMAIL_APP_PASSWORD
            }
        });
        console.log('✅ Email service configured');
    } else {
        console.log('⚠️ Email credentials not found. OTP will be logged to console.');
    }
} catch (error) {
    console.log('⚠️ Email service not configured');
}

const sendOTP = async (email, otp) => {
    // Log OTP to console for development
    console.log(`\n📧 OTP for ${email}: ${otp}\n`);
    
    // If email is configured, send actual email
    if (transporter) {
        try {
            await transporter.sendMail({
                from: process.env.GMAIL_USER,
                to: email,
                subject: 'Your OTP for SocialConnect',
                html: `
                    <div style="font-family: Arial, sans-serif; max-width: 500px; margin: 0 auto;">
                        <h2 style="color: #667eea;">SocialConnect</h2>
                        <h3>Your OTP Code</h3>
                        <p>Use the following code to complete your registration:</p>
                        <div style="font-size: 32px; font-weight: bold; color: #667eea; padding: 20px; background: #f5f7fa; border-radius: 10px; text-align: center;">
                            ${otp}
                        </div>
                        <p>This OTP is valid for 10 minutes.</p>
                        <p>If you didn't request this, please ignore this email.</p>
                    </div>
                `
            });
        } catch (error) {
            console.log('Failed to send email, but OTP is logged above');
        }
    }
};

const storeOTP = (email, otp) => {
    otpStore.set(email, { otp, expiresAt: Date.now() + 10 * 60000 });
    // Auto-cleanup after 10 minutes
    setTimeout(() => {
        if (otpStore.get(email)?.otp === otp) {
            otpStore.delete(email);
        }
    }, 10 * 60000);
};

const verifyOTP = (email, otp) => {
    const stored = otpStore.get(email);
    if (!stored || stored.otp !== otp || stored.expiresAt < Date.now()) {
        return false;
    }
    otpStore.delete(email);
    return true;
};

module.exports = { sendOTP, storeOTP, verifyOTP };