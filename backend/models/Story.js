const db = require('../config/database');

const Story = {
    create: async (userId, videoUrl) => {
        const [result] = await db.execute(
            'INSERT INTO stories (user_id, video_url) VALUES (?, ?)',
            [userId, videoUrl]
        );
        return result.insertId;
    },

    getAllActive: async () => {
        const [rows] = await db.execute(
            `SELECT s.*, u.username, u.full_name, u.profile_pic,
                    (SELECT COUNT(*) FROM story_views WHERE story_id = s.id) as view_count
             FROM stories s 
             JOIN users u ON s.user_id = u.id
             WHERE s.expires_at > NOW() 
             ORDER BY s.created_at DESC`
        );
        
        // Group by user
        const grouped = {};
        rows.forEach(story => {
            if (!grouped[story.user_id]) {
                grouped[story.user_id] = {
                    user: {
                        id: story.user_id,
                        username: story.username,
                        full_name: story.full_name,
                        profile_pic: story.profile_pic
                    },
                    stories: []
                };
            }
            grouped[story.user_id].stories.push(story);
        });
        
        return Object.values(grouped);
    },

    addView: async (storyId, userId) => {
        await db.execute(
            'INSERT IGNORE INTO story_views (story_id, user_id) VALUES (?, ?)',
            [storyId, userId]
        );
    }
};

module.exports = Story;