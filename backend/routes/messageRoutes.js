const express = require('express');
const router = express.Router();
const { sendMessage, getConversations, getMessages, getFollowersForMessaging, markMessagesAsRead } = require('../controllers/messageController');
const { authenticateToken } = require('../middleware/auth');
const upload = require('../middleware/upload');

router.post('/', authenticateToken, upload.single('media'), sendMessage);
router.get('/conversations', authenticateToken, getConversations);
router.get('/followers', authenticateToken, getFollowersForMessaging);
router.get('/:userId', authenticateToken, getMessages);
router.post('/:userId/read', authenticateToken, markMessagesAsRead);

module.exports = router;