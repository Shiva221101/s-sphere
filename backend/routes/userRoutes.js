// /backend/routes/userRoutes.js
const express = require('express');
const router = express.Router();
const { 
    searchUsers, 
    getUserProfile, 
    toggleFollow, 
    updateProfile,
    getFollowers,
    getFollowing,
    getSuggestions
} = require('../controllers/userController');
const { authenticateToken } = require('../middleware/auth');
const upload = require('../middleware/upload');

router.get('/search', authenticateToken, searchUsers);
router.get('/suggestions', authenticateToken, getSuggestions);
router.get('/:username', authenticateToken, getUserProfile);
router.get('/:username/followers', authenticateToken, getFollowers);
router.get('/:username/following', authenticateToken, getFollowing);
router.post('/:id/follow', authenticateToken, toggleFollow);
router.put('/profile', authenticateToken, upload.single('profile_pic'), updateProfile);

module.exports = router;