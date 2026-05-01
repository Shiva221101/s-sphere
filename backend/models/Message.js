const db = require('../config/database');

const Message = {
    send: async (senderId, receiverId, content, mediaUrl = null, mediaType = 'text') => {
        const [result] = await db.execute(
            'INSERT INTO messages (sender_id, receiver_id, content, media_url, media_type) VALUES (?, ?, ?, ?, ?)',
            [senderId, receiverId, content || '', mediaUrl, mediaType]
        );
        return result.insertId;
    },
    
    getMessageById: async (messageId) => {
        const [rows] = await db.execute(
            'SELECT * FROM messages WHERE id = ?',
            [messageId]
        );
        return rows[0];
    },

    getConversations: async (userId) => {
        const [rows] = await db.execute(
            `SELECT DISTINCT u.id, u.username, u.full_name, u.profile_pic,
                    (SELECT content FROM messages 
                     WHERE (sender_id = ? AND receiver_id = u.id) 
                        OR (sender_id = u.id AND receiver_id = ?) 
                     ORDER BY created_at DESC LIMIT 1) as last_message,
                    (SELECT media_type FROM messages 
                     WHERE (sender_id = ? AND receiver_id = u.id) 
                        OR (sender_id = u.id AND receiver_id = ?) 
                     ORDER BY created_at DESC LIMIT 1) as last_media_type,
                    (SELECT media_url FROM messages 
                     WHERE (sender_id = ? AND receiver_id = u.id) 
                        OR (sender_id = u.id AND receiver_id = ?) 
                     ORDER BY created_at DESC LIMIT 1) as last_media_url,
                    (SELECT COUNT(*) FROM messages 
                     WHERE receiver_id = ? AND sender_id = u.id AND is_read = 0) as unread_count,
                    (SELECT created_at FROM messages 
                     WHERE (sender_id = ? AND receiver_id = u.id) 
                        OR (sender_id = u.id AND receiver_id = ?) 
                     ORDER BY created_at DESC LIMIT 1) as last_message_time
             FROM users u 
             WHERE u.id IN (
                 SELECT DISTINCT 
                     CASE WHEN sender_id = ? THEN receiver_id ELSE sender_id END
                 FROM messages 
                 WHERE sender_id = ? OR receiver_id = ?
             )
             ORDER BY last_message_time DESC`,
            [userId, userId, userId, userId, userId, userId, userId, userId, userId, userId, userId, userId]
        );
        return rows;
    },

    getConversation: async (userId, otherUserId) => {
        const [rows] = await db.execute(
            `SELECT m.*, u.username, u.full_name, u.profile_pic
             FROM messages m
             JOIN users u ON u.id = m.sender_id
             WHERE (m.sender_id = ? AND m.receiver_id = ?) 
                OR (m.sender_id = ? AND m.receiver_id = ?)
             ORDER BY m.created_at ASC`,
            [userId, otherUserId, otherUserId, userId]
        );
        
        // Mark messages as read
        await db.execute(
            'UPDATE messages SET is_read = 1 WHERE sender_id = ? AND receiver_id = ? AND is_read = 0',
            [otherUserId, userId]
        );
        
        return rows;
    }
};

module.exports = Message;