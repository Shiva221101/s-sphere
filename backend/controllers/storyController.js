const Story = require('../models/Story');

const createStory = async (req, res) => {
    if (!req.file) {
        return res.status(400).json({ error: 'Video required' });
    }
    
    await Story.create(req.user.userId, req.file.filename);
    res.json({ message: 'Story created successfully' });
};

const getStories = async (req, res) => {
    const stories = await Story.getAllActive();
    res.json(stories);
};

const viewStory = async (req, res) => {
    await Story.addView(req.params.id, req.user.userId);
    res.json({ message: 'Story viewed' });
};

module.exports = { createStory, getStories, viewStory };