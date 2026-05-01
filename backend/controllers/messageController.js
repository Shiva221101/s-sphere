const Message = require('../models/Message');
const User = require('../models/User');

const sendMessage = async (req, res) => {
    const { receiver_id, content } = req.body;
    let mediaUrl = null;
    let mediaType = 'text';
    
    // Check if media file is uploaded
    if (req.file) {
        mediaUrl = req.file.filename;
        mediaType = req.file.mimetype.startsWith('image/') ? 'image' : 'video';
    }
    
    // Either content or media must be provided
    if (!content && !mediaUrl) {
        return res.status(400).json({ error: 'Message content or media required' });
    }
    
    const messageId = await Message.send(req.user.userId, receiver_id, content || '', mediaUrl, mediaType);
    
    // Get the complete message with sender info
    const newMessage = await Message.getMessageById(messageId);
    const sender = await User.findById(req.user.userId);
    
    const messageData = {
        id: messageId,
        sender_id: req.user.userId,
        receiver_id: receiver_id,
        content: content || '',
        media_url: mediaUrl,
        media_type: mediaType,
        created_at: new Date(),
        sender_username: sender.username,
        sender_full_name: sender.full_name,
        sender_profile_pic: sender.profile_pic
    };
    
    // Emit via Socket.IO if available
    const io = req.app.get('io');
    if (io) {
        const receiverSocketId = onlineUsersMap.get(parseInt(receiver_id));
        if (receiverSocketId) {
            io.to(receiverSocketId).emit('new-message', messageData);
        }
        // Also emit to sender
        const senderSocketId = onlineUsersMap.get(req.user.userId);
        if (senderSocketId) {
            io.to(senderSocketId).emit('message-sent', messageData);
        }
    }
    
    res.json({ 
        message: 'Message sent', 
        message_data: messageData,
        media_url: mediaUrl, 
        media_type: mediaType 
    });
};

const getConversations = async (req, res) => {
    const conversations = await Message.getConversations(req.user.userId);
    res.json(conversations);
};

const getMessages = async (req, res) => {
    const messages = await Message.getConversation(req.user.userId, req.params.userId);
    res.json(messages);
};

const getFollowersForMessaging = async (req, res) => {
    try {
        const db = require('../config/database');
        
        // Simplified query - just get followers who are following the current user
        const [followers] = await db.execute(
            `SELECT u.id, u.username, u.full_name, u.bio, u.profile_pic
             FROM users u
             INNER JOIN followers f ON f.follower_id = u.id
             WHERE f.following_id = ?
             ORDER BY u.full_name ASC`,
            [req.user.userId]
        );
        
        // For each follower, check if they have messaged before
        const followersWithStatus = await Promise.all(followers.map(async (follower) => {
            const [messages] = await db.execute(
                `SELECT id FROM messages 
                 WHERE (sender_id = ? AND receiver_id = ?) 
                    OR (sender_id = ? AND receiver_id = ?)
                 LIMIT 1`,
                [req.user.userId, follower.id, follower.id, req.user.userId]
            );
            return {
                ...follower,
                has_messaged: messages.length > 0
            };
        }));
        
        res.json(followersWithStatus);
    } catch (error) {
        console.error('Error getting followers for messaging:', error);
        res.status(500).json({ error: 'Failed to get followers' });
    }
};

// Store online users globally
const onlineUsersMap = new Map();

const updateOnlineStatus = (userId, socketId, isOnline) => {
    if (isOnline) {
        onlineUsersMap.set(parseInt(userId), socketId);
    } else {
        onlineUsersMap.delete(parseInt(userId));
    }
};

const getOnlineUsers = () => {
    return Array.from(onlineUsersMap.keys());
};

module.exports = { 
    sendMessage, 
    getConversations, 
    getMessages, 
    getFollowersForMessaging,
    updateOnlineStatus,
    getOnlineUsers,
    onlineUsersMap
};
const markMessagesAsRead = async (req, res) => {
    try {
        const db = require('../config/database');
        const { userId } = req.params;
        const currentUserId = req.user.userId;
        
        await db.execute(
            'UPDATE messages SET is_read = 1 WHERE sender_id = ? AND receiver_id = ? AND is_read = 0',
            [userId, currentUserId]
        );
        
        res.json({ message: 'Messages marked as read' });
    } catch (error) {
        console.error('Error marking messages as read:', error);
        res.status(500).json({ error: 'Failed to mark messages as read' });
    }
};

module.exports = { 
    sendMessage, 
    getConversations, 
    getMessages, 
    getFollowersForMessaging,
    markMessagesAsRead,
    updateOnlineStatus,
    getOnlineUsers,
    onlineUsersMap
};