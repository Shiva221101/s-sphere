const multer = require('multer');
const path = require('path');
const fs = require('fs');

const uploadDirs = [
    './uploads/profile_pics',
    './uploads/posts',
    './uploads/stories',
    './uploads/messages'
];

uploadDirs.forEach(dir => {
    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
    }
});

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        if (file.fieldname === 'profile_pic') {
            cb(null, 'uploads/profile_pics/');
        } else if (file.fieldname === 'media') {
             if (req.baseUrl === '/api/messages') {
                cb(null, 'uploads/messages/');
            } else {
                cb(null, 'uploads/posts/');
            }
        } else if (file.fieldname === 'story_video') {
            cb(null, 'uploads/stories/');
        } else {
            cb(null, 'uploads/');
        }
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, uniqueSuffix + path.extname(file.originalname));
    }
});

const fileFilter = (req, file, cb) => {
    const allowedImageTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
    const allowedVideoTypes = ['video/mp4', 'video/mpeg', 'video/quicktime'];
    
    if (file.fieldname === 'media') {
        if (allowedImageTypes.includes(file.mimetype) || allowedVideoTypes.includes(file.mimetype)) {
            cb(null, true);
        } else {
            cb(new Error('Only image or video files are allowed'), false);
        }
    } else if (file.fieldname === 'profile_pic') {
        if (allowedImageTypes.includes(file.mimetype)) {
            cb(null, true);
        } else {
            cb(new Error('Only image files are allowed for profile picture'), false);
        }
    } else if (file.fieldname === 'story_video') {
        if (allowedVideoTypes.includes(file.mimetype)) {
            cb(null, true);
        } else {
            cb(new Error('Only video files are allowed for stories'), false);
        }
    } else {
        cb(null, true);
    }
};

const upload = multer({
    storage,
    limits: { fileSize: 100 * 1024 * 1024 },
    fileFilter
});

module.exports = upload;