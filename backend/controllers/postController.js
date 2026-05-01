const Post = require('../models/Post');
const fs = require('fs');
const path = require('path');

const createPost = async (req, res) => {
    const file = req.file;
    
    if (!file) {
        return res.status(400).json({ error: 'Media file (photo or video) required' });
    }
    
    try {
        const mediaType = file.mimetype.startsWith('image/') ? 'image' : 'video';
        
        const postId = await Post.create(
            req.user.userId, 
            req.body.caption || '', 
            file.filename, 
            mediaType
        );
        
        res.json({ 
            message: 'Post created successfully',
            post: {
                id: postId,
                media_url: file.filename,
                media_type: mediaType
            }
        });
    } catch (error) {
        console.error('Create post error:', error);
        res.status(500).json({ error: 'Failed to create post' });
    }
};

const getPosts = async (req, res) => {
    try {
        const posts = await Post.getAllWithUserInfo(req.user.userId);
        res.json(posts);
    } catch (error) {
        console.error('Get posts error:', error);
        res.status(500).json({ error: 'Failed to fetch posts' });
    }
};

const toggleLike = async (req, res) => {
    try {
        const result = await Post.toggleLike(req.params.id, req.user.userId);
        res.json(result);
    } catch (error) {
        console.error('Toggle like error:', error);
        res.status(500).json({ error: 'Failed to toggle like' });
    }
};

const deletePost = async (req, res) => {
    try {
        const post = await Post.getById(req.params.id);
        
        if (!post) {
            return res.status(404).json({ error: 'Post not found' });
        }
        
        if (post.user_id !== req.user.userId) {
            return res.status(403).json({ error: 'Unauthorized to delete this post' });
        }
        
        const mediaPath = path.join(__dirname, '../uploads/posts/', post.video_url);
        if (fs.existsSync(mediaPath)) {
            fs.unlinkSync(mediaPath);
        }
        
        await Post.delete(req.params.id);
        res.json({ message: 'Post deleted successfully' });
    } catch (error) {
        console.error('Delete post error:', error);
        res.status(500).json({ error: 'Failed to delete post' });
    }
};

module.exports = { createPost, getPosts, toggleLike, deletePost };