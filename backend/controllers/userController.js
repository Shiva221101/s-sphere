// /backend/controllers/userController.js
const User = require('../models/User');
const Follower = require('../models/Follower');

const searchUsers = async (req, res) => {
    const { q } = req.query;
    if (!q) {
        return res.json([]);
    }
    const users = await User.search(q, req.user.userId);
    res.json(users);
};

const getSuggestions = async (req, res) => {
    try {
        const suggestions = await User.getSuggestions(req.user.userId);
        res.json(suggestions);
    } catch (error) {
        console.error('Get suggestions error:', error);
        res.status(500).json({ error: 'Failed to get suggestions' });
    }
};

const getUserProfile = async (req, res) => {
    try {
        const user = await User.findByUsername(req.params.username);
        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }
        
        const profile = await User.getProfileStats(user.id, req.user.userId);
        
        // Ensure profile_pic is included and properly formatted
        if (profile) {
            // Log for debugging
            console.log(`Profile data for ${profile.username}:`, {
                id: profile.id,
                profile_pic: profile.profile_pic,
                has_profile_pic: !!profile.profile_pic
            });
        }
        
        res.json(profile);
    } catch (error) {
        console.error('Get user profile error:', error);
        res.status(500).json({ error: 'Failed to get user profile' });
    }
};

const getFollowers = async (req, res) => {
    const user = await User.findByUsername(req.params.username);
    if (!user) {
        return res.status(404).json({ error: 'User not found' });
    }
    
    const followers = await Follower.getFollowers(user.id);
    res.json(followers);
};

const getFollowing = async (req, res) => {
    const user = await User.findByUsername(req.params.username);
    if (!user) {
        return res.status(404).json({ error: 'User not found' });
    }
    
    const following = await Follower.getFollowing(user.id);
    res.json(following);
};

const toggleFollow = async (req, res) => {
    if (req.params.id == req.user.userId) {
        return res.status(400).json({ error: 'Cannot follow yourself' });
    }
    
    const result = await Follower.toggleFollow(req.user.userId, req.params.id);
    res.json(result);
};

const updateProfile = async (req, res) => {
    try {
        const updates = {
            full_name: req.body.full_name,
            bio: req.body.bio,
            username: req.body.username,
            profile_pic: req.file ? req.file.filename : null
        };
        
        Object.keys(updates).forEach(key => updates[key] === undefined && delete updates[key]);
        
        if (Object.keys(updates).length === 0) {
            return res.json({ message: 'No changes to update' });
        }
        
        await User.updateProfile(req.user.userId, updates);
        
        const updatedUser = await User.findById(req.user.userId);
        res.json({ 
            message: 'Profile updated successfully',
            user: updatedUser
        });
    } catch (error) {
        console.error('Update profile error:', error);
        res.status(500).json({ error: 'Failed to update profile' });
    }
};

module.exports = { searchUsers, getSuggestions, getUserProfile, getFollowers, getFollowing, toggleFollow, updateProfile };