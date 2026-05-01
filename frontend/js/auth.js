const API_URL = 'http://localhost:8080/api';

// Tab switching - FIXED
document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        const tab = btn.dataset.tab;
        
        // Update tab buttons
        document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        
        // Hide all forms
        document.querySelectorAll('.auth-form').forEach(form => {
            form.classList.remove('active');
        });
        
        // Hide forgot password form if visible
        const forgotForm = document.getElementById('forgotPasswordForm');
        if (forgotForm) {
            forgotForm.style.display = 'none';
        }
        
        // Show selected form
        if (tab === 'login') {
            document.getElementById('loginForm').classList.add('active');
        } else if (tab === 'signup') {
            document.getElementById('signupForm').classList.add('active');
        }
    });
});

// Forgot Password Link
document.getElementById('forgotPasswordLink')?.addEventListener('click', (e) => {
    e.preventDefault();
    document.getElementById('loginForm').classList.remove('active');
    document.getElementById('forgotPasswordForm').style.display = 'block';
});

// Back to Login Link
document.getElementById('backToLoginLink')?.addEventListener('click', (e) => {
    e.preventDefault();
    document.getElementById('forgotPasswordForm').style.display = 'none';
    document.getElementById('loginForm').classList.add('active');
    
    // Reset forgot password form
    document.getElementById('resetEmail').value = '';
    document.getElementById('resetOtpCode').value = '';
    document.getElementById('newPassword').value = '';
    document.getElementById('confirmPassword').value = '';
    document.getElementById('resetOtpSection').style.display = 'none';
    document.getElementById('sendResetOtpBtn').style.display = 'block';
});

// Send Reset OTP
document.getElementById('sendResetOtpBtn')?.addEventListener('click', async () => {
    const email = document.getElementById('resetEmail').value;
    if (!email) {
        showMessage('Please enter your email', 'error');
        return;
    }

    try {
        const response = await fetch(`${API_URL}/send-reset-otp`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email })
        });
        
        const data = await response.json();
        if (response.ok) {
            showMessage('Reset OTP sent! Check your email or console for OTP', 'success');
            document.getElementById('resetOtpSection').style.display = 'block';
            document.getElementById('sendResetOtpBtn').style.display = 'none';
        } else {
            showMessage(data.error, 'error');
        }
    } catch (error) {
        showMessage('Failed to send reset OTP', 'error');
    }
});

// Reset Password
document.getElementById('resetPasswordBtn')?.addEventListener('click', async () => {
    const email = document.getElementById('resetEmail').value;
    const otp = document.getElementById('resetOtpCode').value;
    const newPassword = document.getElementById('newPassword').value;
    const confirmPassword = document.getElementById('confirmPassword').value;
    
    if (!otp) {
        showMessage('Please enter OTP', 'error');
        return;
    }
    
    if (!newPassword || newPassword.length < 6) {
        showMessage('Password must be at least 6 characters', 'error');
        return;
    }
    
    if (newPassword !== confirmPassword) {
        showMessage('Passwords do not match', 'error');
        return;
    }

    try {
        const response = await fetch(`${API_URL}/reset-password`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, otp, newPassword })
        });
        
        const data = await response.json();
        if (response.ok) {
            showMessage('Password reset successfully! Please login with your new password.', 'success');
            // Clear form
            document.getElementById('resetEmail').value = '';
            document.getElementById('resetOtpCode').value = '';
            document.getElementById('newPassword').value = '';
            document.getElementById('confirmPassword').value = '';
            document.getElementById('resetOtpSection').style.display = 'none';
            document.getElementById('sendResetOtpBtn').style.display = 'block';
            // Go back to login after 2 seconds
            setTimeout(() => {
                document.getElementById('forgotPasswordForm').style.display = 'none';
                document.getElementById('loginForm').classList.add('active');
                // Reset tab active state
                document.querySelectorAll('.tab-btn').forEach(btn => {
                    btn.classList.remove('active');
                });
                document.querySelector('.tab-btn[data-tab="login"]').classList.add('active');
            }, 2000);
        } else {
            showMessage(data.error, 'error');
        }
    } catch (error) {
        showMessage('Password reset failed', 'error');
    }
});

// Send OTP for Signup
document.getElementById('sendOtpBtn')?.addEventListener('click', async () => {
    const email = document.getElementById('signupEmail').value;
    if (!email) {
        showMessage('Please enter email', 'error');
        return;
    }

    try {
        const response = await fetch(`${API_URL}/send-otp`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email })
        });
        
        const data = await response.json();
        if (response.ok) {
            showMessage('OTP sent! Check your email or console for OTP', 'success');
            document.getElementById('otpSection').style.display = 'block';
            document.getElementById('sendOtpBtn').style.display = 'none';
            document.getElementById('verifySignupBtn').style.display = 'block';
        } else {
            showMessage(data.error, 'error');
        }
    } catch (error) {
        showMessage('Failed to send OTP', 'error');
    }
});

// Signup
document.getElementById('signupForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const email = document.getElementById('signupEmail').value;
    const username = document.getElementById('signupUsername').value;
    const password = document.getElementById('signupPassword').value;
    const fullName = document.getElementById('signupFullName').value;
    const bio = document.getElementById('signupBio').value;
    const otp = document.getElementById('otpCode').value;

    if (!otp) {
        showMessage('Please enter OTP', 'error');
        return;
    }

    try {
        const response = await fetch(`${API_URL}/signup`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, username, password, otp, fullName, bio })
        });
        
        const data = await response.json();
        if (response.ok) {
            localStorage.setItem('token', data.token);
            localStorage.setItem('user', JSON.stringify(data.user));
            showMessage('Signup successful! Redirecting...', 'success');
            setTimeout(() => {
                window.location.href = '/dashboard';
            }, 1500);
        } else {
            showMessage(data.error, 'error');
        }
    } catch (error) {
        showMessage('Signup failed', 'error');
    }
});

// Login
document.getElementById('loginForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const email = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPassword').value;

    try {
        const response = await fetch(`${API_URL}/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });
        
        const data = await response.json();
        if (response.ok) {
            localStorage.setItem('token', data.token);
            localStorage.setItem('user', JSON.stringify(data.user));
            showMessage('Login successful! Redirecting...', 'success');
            setTimeout(() => {
                window.location.href = '/dashboard';
            }, 1000);
        } else {
            showMessage(data.error, 'error');
        }
    } catch (error) {
        showMessage('Login failed', 'error');
    }
});

function showMessage(msg, type) {
    const messageDiv = document.getElementById('message');
    messageDiv.textContent = msg;
    messageDiv.className = `message ${type}`;
    setTimeout(() => {
        messageDiv.textContent = '';
        messageDiv.className = 'message';
    }, 3000);
}