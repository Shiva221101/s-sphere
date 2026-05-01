const db = require('../config/database');

const Follower = {
    toggleFollow: async (followerId, followingId) => {
        const [existing] = await db.execute(
            'SELECT id FROM followers WHERE follower_id = ? AND following_id = ?',
            [followerId, followingId]
        );
        
        if (existing.length > 0) {
            await db.execute(
                'DELETE FROM followers WHERE follower_id = ? AND following_id = ?',
                [followerId, followingId]
            );
            return { following: false };
        } else {
            await db.execute(
                'INSERT INTO followers (follower_id, following_id) VALUES (?, ?)',
                [followerId, followingId]
            );
            return { following: true };
        }
    },
    
    getFollowers: async (userId) => {
        const [rows] = await db.execute(
            `SELECT u.id, u.username, u.full_name, u.bio, u.profile_pic
             FROM users u
             JOIN followers f ON f.follower_id = u.id
             WHERE f.following_id = ?
             ORDER BY f.created_at DESC`,
            [userId]
        );
        return rows;
    },
    
    getFollowing: async (userId) => {
        const [rows] = await db.execute(
            `SELECT u.id, u.username, u.full_name, u.bio, u.profile_pic
             FROM users u
             JOIN followers f ON f.following_id = u.id
             WHERE f.follower_id = ?
             ORDER BY f.created_at DESC`,
            [userId]
        );
        return rows;
    }
};

module.exports = Follower;