// /backend/models/User.js
const db = require('../config/database');

const User = {
    create: async (userData) => {
        const { email, username, password, full_name, bio } = userData;
        const [result] = await db.execute(
            'INSERT INTO users (email, username, password, full_name, bio) VALUES (?, ?, ?, ?, ?)',
            [email, username, password, full_name || username, bio || '']
        );
        return result.insertId;
    },

    findByEmail: async (email) => {
        const [rows] = await db.execute('SELECT * FROM users WHERE email = ?', [email]);
        return rows[0];
    },

    findByUsername: async (username) => {
        const [rows] = await db.execute('SELECT * FROM users WHERE username = ?', [username]);
        return rows[0];
    },

    findById: async (id) => {
        const [rows] = await db.execute(
            'SELECT id, email, username, full_name, bio, profile_pic, created_at FROM users WHERE id = ?',
            [id]
        );
        return rows[0];
    },

    search: async (query, excludeUserId) => {
        const [rows] = await db.execute(
            `SELECT id, username, full_name, profile_pic, bio 
             FROM users 
             WHERE (username LIKE ? OR full_name LIKE ?) AND id != ? 
             LIMIT 20`,
            [`%${query}%`, `%${query}%`, excludeUserId]
        );
        return rows;
    },

    getSuggestions: async (userId) => {
        const [rows] = await db.execute(
            `SELECT u.id, u.username, u.full_name, u.bio, u.profile_pic,
                    CASE WHEN f.follower_id IS NOT NULL THEN 1 ELSE 0 END as is_following
             FROM users u
             LEFT JOIN followers f ON f.following_id = u.id AND f.follower_id = ?
             WHERE u.id != ?
             AND u.id NOT IN (
                 SELECT following_id FROM followers WHERE follower_id = ?
             )
             ORDER BY RAND()
             LIMIT 10`,
            [userId, userId, userId]
        );
        return rows;
    },

    // Add this function to the User object in models/User.js

    updatePassword: async (email, newHashedPassword) => {
        const [result] = await db.execute(
            'UPDATE users SET password = ? WHERE email = ?',
            [newHashedPassword, email]
        );
        return result;
    },

    updateProfile: async (userId, updates) => {
        const fields = [];
        const values = [];
        
        if (updates.full_name) {
            fields.push('full_name = ?');
            values.push(updates.full_name);
        }
        if (updates.bio !== undefined) {
            fields.push('bio = ?');
            values.push(updates.bio);
        }
        if (updates.username) {
            fields.push('username = ?');
            values.push(updates.username);
        }
        if (updates.profile_pic) {
            fields.push('profile_pic = ?');
            values.push(updates.profile_pic);
        }
        
        if (fields.length === 0) return null;
        
        values.push(userId);
        const [result] = await db.execute(
            `UPDATE users SET ${fields.join(', ')} WHERE id = ?`,
            values
        );
        return result;
    },

    getProfileStats: async (userId, currentUserId) => {
        const [rows] = await db.execute(
            `SELECT 
                u.id, 
                u.username, 
                u.full_name, 
                u.bio, 
                u.profile_pic, 
                u.created_at,
                (SELECT COUNT(*) FROM posts WHERE user_id = u.id) as post_count,
                (SELECT COUNT(*) FROM followers WHERE following_id = u.id) as follower_count,
                (SELECT COUNT(*) FROM followers WHERE follower_id = u.id) as following_count,
                (SELECT COUNT(*) FROM followers WHERE follower_id = ? AND following_id = u.id) as is_following
             FROM users u 
             WHERE u.id = ?`,
            [currentUserId, userId]
        );
        
        // Return the first row with all fields properly set
        const user = rows[0];
        if (user) {
            // Ensure profile_pic is properly formatted
            if (user.profile_pic) {
                // If profile_pic already has the full path, don't modify
                if (!user.profile_pic.startsWith('http')) {
                    // Keep just the filename, frontend will add the URL
                    user.profile_pic = user.profile_pic;
                }
            }
        }
        return user;
    }
};

module.exports = User;