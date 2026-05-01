const express = require('express');
const path = require('path');
const cors = require('cors');
const http = require('http');
const socketIo = require('socket.io');
require('dotenv').config();

const authRoutes = require('./routes/authRoutes');
const postRoutes = require('./routes/postRoutes');
const messageRoutes = require('./routes/messageRoutes');
const storyRoutes = require('./routes/storyRoutes');
const userRoutes = require('./routes/userRoutes');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
    cors: {
        origin: "http://localhost:8080",
        methods: ["GET", "POST"],
        credentials: true
    }
});

const PORT = process.env.PORT || 8080;

// Store online users
const onlineUsers = new Map();

// Socket.IO connection handling
io.on('connection', (socket) => {
    console.log('New client connected:', socket.id);
    
    // User joins with their userId
    socket.on('user-online', (userId) => {
        onlineUsers.set(userId, socket.id);
        socket.userId = userId;
        console.log(`User ${userId} is online`);
        
        // Broadcast online status to all connected users
        io.emit('user-status-update', Array.from(onlineUsers.keys()));
    });
    
    // Handle private messages
    socket.on('private-message', async (data) => {
        const { receiverId, message } = data;
        const receiverSocketId = onlineUsers.get(receiverId);
        
        if (receiverSocketId) {
            // User is online, send real-time
            io.to(receiverSocketId).emit('new-message', {
                ...message,
                isOnline: true
            });
        }
        
        // Also emit to sender for confirmation
        socket.emit('message-sent', message);
    });
    
    // Handle typing status
    socket.on('typing', (data) => {
        const { receiverId, isTyping } = data;
        const receiverSocketId = onlineUsers.get(receiverId);
        if (receiverSocketId) {
            io.to(receiverSocketId).emit('user-typing', {
                userId: socket.userId,
                isTyping
            });
        }
    });
    
    // Handle message read receipt
    socket.on('mark-read', (data) => {
        const { senderId } = data;
        const senderSocketId = onlineUsers.get(senderId);
        if (senderSocketId) {
            io.to(senderSocketId).emit('message-read', {
                userId: socket.userId
            });
        }
    });
    
    // Handle disconnection
    socket.on('disconnect', () => {
        if (socket.userId) {
            onlineUsers.delete(socket.userId);
            io.emit('user-status-update', Array.from(onlineUsers.keys()));
            console.log(`User ${socket.userId} disconnected`);
        }
    });
});

// Make io accessible to routes
app.set('io', io);

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Static files
app.use(express.static(path.join(__dirname, '../frontend/pages')));
app.use('/css', express.static(path.join(__dirname, '../frontend/css')));
app.use('/js', express.static(path.join(__dirname, '../frontend/js')));
app.use('/assets', express.static(path.join(__dirname, '../frontend/assets')));
app.use('/pages', express.static(path.join(__dirname, '../frontend/pages')));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// API Routes
app.use('/api', authRoutes);
app.use('/api/posts', postRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/stories', storyRoutes);
app.use('/api/users', userRoutes);

// Serve HTML pages
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '../frontend/pages/index.html'));
});

app.get('/dashboard', (req, res) => {
    res.sendFile(path.join(__dirname, '../frontend/pages/dashboard.html'));
});

// Error handling middleware
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({ error: 'Something went wrong!' });
});

// Start server
server.listen(PORT, () => {
    console.log(`\n🚀 Server running on http://localhost:${PORT}`);
    console.log(`📱 Frontend: http://localhost:${PORT}`);
    console.log(`📡 API: http://localhost:${PORT}/api`);
    console.log(`🔌 WebSocket: Socket.IO enabled\n`);
});