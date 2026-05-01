const db = require('../config/database');

const Post = {
    create: async (userId, caption, mediaUrl, mediaType) => {
        const [result] = await db.execute(
            'INSERT INTO posts (user_id, caption, video_url, media_type) VALUES (?, ?, ?, ?)',
            [userId, caption || '', mediaUrl, mediaType || 'video']
        );
        return result.insertId;
    },

    getById: async (postId) => {
        const [rows] = await db.execute(
            'SELECT * FROM posts WHERE id = ?',
            [postId]
        );
        return rows[0];
    },

    delete: async (postId) => {
        const [result] = await db.execute(
            'DELETE FROM posts WHERE id = ?',
            [postId]
        );
        return result;
    },

    getAllWithUserInfo: async (currentUserId) => {
        const [rows] = await db.execute(
            `SELECT p.*, u.username, u.full_name, u.profile_pic,
                    (SELECT COUNT(*) FROM likes WHERE post_id = p.id) as like_count,
                    (SELECT COUNT(*) FROM likes WHERE post_id = p.id AND user_id = ?) as user_liked
             FROM posts p 
             JOIN users u ON p.user_id = u.id 
             ORDER BY p.created_at DESC`,
            [currentUserId]
        );
        return rows;
    },

    getByUserId: async (userId, currentUserId) => {
        const [rows] = await db.execute(
            `SELECT p.*, u.username, u.full_name, u.profile_pic,
                    (SELECT COUNT(*) FROM likes WHERE post_id = p.id) as like_count
             FROM posts p 
             JOIN users u ON p.user_id = u.id 
             WHERE p.user_id = ?
             ORDER BY p.created_at DESC`,
            [userId]
        );
        return rows;
    },

    toggleLike: async (postId, userId) => {
        const [existing] = await db.execute(
            'SELECT id FROM likes WHERE post_id = ? AND user_id = ?',
            [postId, userId]
        );
        
        if (existing.length > 0) {
            await db.execute('DELETE FROM likes WHERE post_id = ? AND user_id = ?', [postId, userId]);
            return { liked: false };
        } else {
            await db.execute('INSERT INTO likes (post_id, user_id) VALUES (?, ?)', [postId, userId]);
            return { liked: true };
        }
    }
};

module.exports = Post;