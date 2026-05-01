const express = require('express');
const router = express.Router();
const { createPost, getPosts, toggleLike, deletePost } = require('../controllers/postController');
const { authenticateToken } = require('../middleware/auth');
const upload = require('../middleware/upload');

router.post('/', authenticateToken, upload.single('media'), createPost);
router.get('/', authenticateToken, getPosts);
router.post('/:id/like', authenticateToken, toggleLike);
router.delete('/:id', authenticateToken, deletePost);

module.exports = router;