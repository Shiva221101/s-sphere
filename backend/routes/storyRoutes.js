const express = require('express');
const router = express.Router();
const { createStory, getStories, viewStory } = require('../controllers/storyController');
const { authenticateToken } = require('../middleware/auth');
const upload = require('../middleware/upload');

router.post('/', authenticateToken, upload.single('story_video'), createStory);
router.get('/', authenticateToken, getStories);
router.post('/:id/view', authenticateToken, viewStory);

module.exports = router;