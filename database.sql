
-- Create database (if not exists)
CREATE DATABASE IF NOT EXISTS social_media_db;
USE social_media_db;

-- ============================================================
-- 1. USERS TABLE
-- Stores user account information
-- ============================================================
CREATE TABLE IF NOT EXISTS users (
    id INT PRIMARY KEY AUTO_INCREMENT,
    email VARCHAR(255) NOT NULL UNIQUE,
    username VARCHAR(50) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    full_name VARCHAR(100),
    bio TEXT,
    profile_pic VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_email (email),
    INDEX idx_username (username),
    INDEX idx_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- 2. POSTS TABLE
-- Stores user posts (photos and videos)
-- ============================================================
CREATE TABLE IF NOT EXISTS posts (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    caption TEXT,
    video_url VARCHAR(255) NOT NULL,
    media_type ENUM('image', 'video') DEFAULT 'video',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_user_id (user_id),
    INDEX idx_created_at (created_at),
    INDEX idx_media_type (media_type)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- 3. LIKES TABLE
-- Tracks post likes from users
-- ============================================================
CREATE TABLE IF NOT EXISTS likes (
    id INT PRIMARY KEY AUTO_INCREMENT,
    post_id INT NOT NULL,
    user_id INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    UNIQUE KEY unique_like (post_id, user_id),
    INDEX idx_post_id (post_id),
    INDEX idx_user_id (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- 4. FOLLOWERS TABLE
-- Tracks user follow relationships
-- ============================================================
CREATE TABLE IF NOT EXISTS followers (
    id INT PRIMARY KEY AUTO_INCREMENT,
    follower_id INT NOT NULL,
    following_id INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (follower_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (following_id) REFERENCES users(id) ON DELETE CASCADE,
    UNIQUE KEY unique_follow (follower_id, following_id),
    INDEX idx_follower (follower_id),
    INDEX idx_following (following_id),
    INDEX idx_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- 5. MESSAGES TABLE
-- Stores private messages between users (with media support)
-- ============================================================
CREATE TABLE IF NOT EXISTS messages (
    id INT PRIMARY KEY AUTO_INCREMENT,
    sender_id INT NOT NULL,
    receiver_id INT NOT NULL,
    content TEXT,
    media_url VARCHAR(255),
    media_type ENUM('text', 'image', 'video') DEFAULT 'text',
    is_read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (receiver_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_sender_id (sender_id),
    INDEX idx_receiver_id (receiver_id),
    INDEX idx_created_at (created_at),
    INDEX idx_is_read (is_read),
    INDEX idx_conversation (sender_id, receiver_id, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- 6. STORIES TABLE
-- Stores user stories (videos that expire after 24 hours)
-- ============================================================
CREATE TABLE IF NOT EXISTS stories (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    video_url VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    expires_at TIMESTAMP DEFAULT (CURRENT_TIMESTAMP + INTERVAL 24 HOUR),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_user_id (user_id),
    INDEX idx_expires_at (expires_at),
    INDEX idx_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- 7. STORY_VIEWS TABLE
-- Tracks who viewed each story
-- ============================================================
CREATE TABLE IF NOT EXISTS story_views (
    id INT PRIMARY KEY AUTO_INCREMENT,
    story_id INT NOT NULL,
    user_id INT NOT NULL,
    viewed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (story_id) REFERENCES stories(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    UNIQUE KEY unique_view (story_id, user_id),
    INDEX idx_story_id (story_id),
    INDEX idx_user_id (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- 8. OTP_CODES TABLE (Optional - for persistent OTP storage)
-- Stores OTP codes for email verification and password reset
-- Note: Your current implementation uses in-memory Map,
-- but this table can be used for persistence across server restarts
-- ============================================================
CREATE TABLE IF NOT EXISTS otp_codes (
    id INT PRIMARY KEY AUTO_INCREMENT,
    email VARCHAR(255) NOT NULL,
    otp_code VARCHAR(10) NOT NULL,
    purpose ENUM('signup', 'reset_password') DEFAULT 'signup',
    expires_at TIMESTAMP NOT NULL,
    is_used BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_email (email),
    INDEX idx_expires_at (expires_at),
    INDEX idx_purpose (purpose)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- 9. NOTIFICATIONS TABLE (Optional - for future enhancements)
-- Stores user notifications
-- ============================================================
CREATE TABLE IF NOT EXISTS notifications (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    type ENUM('like', 'follow', 'message', 'story_view') NOT NULL,
    source_user_id INT,
    post_id INT,
    story_id INT,
    is_read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (source_user_id) REFERENCES users(id) ON DELETE SET NULL,
    FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE,
    FOREIGN KEY (story_id) REFERENCES stories(id) ON DELETE CASCADE,
    INDEX idx_user_id (user_id),
    INDEX idx_is_read (is_read),
    INDEX idx_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- 10. USER_SESSIONS TABLE (Optional - for session management)
-- Stores user sessions for better security
-- ============================================================
CREATE TABLE IF NOT EXISTS user_sessions (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    token VARCHAR(500) NOT NULL,
    device_info TEXT,
    ip_address VARCHAR(45),
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    expires_at TIMESTAMP NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_user_id (user_id),
    INDEX idx_token (token(255)),
    INDEX idx_expires_at (expires_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- SAMPLE DATA (Optional - for testing)
-- ============================================================

-- Insert sample users (passwords would be hashed in production)
-- Note: These are just placeholders. Use actual bcrypt hashes in production.
INSERT INTO users (email, username, password, full_name, bio) VALUES
('admin@example.com', 'admin', '$2a$10$YourHashedPasswordHere', 'Admin User', 'Platform administrator'),
('user1@example.com', 'user1', '$2a$10$YourHashedPasswordHere', 'John Doe', 'Photography enthusiast'),
('user2@example.com', 'user2', '$2a$10$YourHashedPasswordHere', 'Jane Smith', 'Travel blogger'),
('user3@example.com', 'user3', '$2a$10$YourHashedPasswordHere', 'Mike Johnson', 'Food lover');

-- ============================================================
-- HELPER VIEWS (Optional - for easier queries)
-- ============================================================

-- View: User profile with stats
CREATE OR REPLACE VIEW user_profile_stats AS
SELECT 
    u.id,
    u.username,
    u.full_name,
    u.bio,
    u.profile_pic,
    u.created_at as joined_date,
    (SELECT COUNT(*) FROM posts WHERE user_id = u.id) as post_count,
    (SELECT COUNT(*) FROM followers WHERE following_id = u.id) as follower_count,
    (SELECT COUNT(*) FROM followers WHERE follower_id = u.id) as following_count
FROM users u;

-- View: Post details with like counts
CREATE OR REPLACE VIEW post_details AS
SELECT 
    p.*,
    u.username,
    u.full_name,
    u.profile_pic,
    (SELECT COUNT(*) FROM likes WHERE post_id = p.id) as total_likes
FROM posts p
JOIN users u ON p.user_id = u.id;

-- ============================================================
-- STORED PROCEDURES (Optional)
-- ============================================================

-- Procedure: Get user conversations
DELIMITER //
CREATE PROCEDURE GetUserConversations(IN user_id_param INT)
BEGIN
    SELECT DISTINCT 
        u.id, u.username, u.full_name, u.profile_pic,
        (SELECT content FROM messages 
         WHERE (sender_id = user_id_param AND receiver_id = u.id) 
            OR (sender_id = u.id AND receiver_id = user_id_param) 
         ORDER BY created_at DESC LIMIT 1) as last_message,
        (SELECT created_at FROM messages 
         WHERE (sender_id = user_id_param AND receiver_id = u.id) 
            OR (sender_id = u.id AND receiver_id = user_id_param) 
         ORDER BY created_at DESC LIMIT 1) as last_message_time,
        (SELECT COUNT(*) FROM messages 
         WHERE receiver_id = user_id_param AND sender_id = u.id AND is_read = 0) as unread_count
    FROM users u
    WHERE u.id IN (
        SELECT DISTINCT 
            CASE WHEN sender_id = user_id_param THEN receiver_id ELSE sender_id END
        FROM messages 
        WHERE sender_id = user_id_param OR receiver_id = user_id_param
    )
    ORDER BY last_message_time DESC;
END //
DELIMITER ;

-- Procedure: Clean up expired stories
DELIMITER //
CREATE PROCEDURE CleanupExpiredStories()
BEGIN
    DELETE FROM stories WHERE expires_at < NOW();
END //
DELIMITER ;

-- Procedure: Clean up expired OTPs
DELIMITER //
CREATE PROCEDURE CleanupExpiredOTPs()
BEGIN
    DELETE FROM otp_codes WHERE expires_at < NOW();
END //
DELIMITER ;

-- ============================================================
-- TRIGGERS (Optional)
-- ============================================================

-- Trigger: Update user updated_at on profile change
DELIMITER //
CREATE TRIGGER update_user_timestamp 
BEFORE UPDATE ON users
FOR EACH ROW
BEGIN
    SET NEW.updated_at = CURRENT_TIMESTAMP;
END //
DELIMITER ;

-- Trigger: Delete orphaned likes when post is deleted
-- This is handled by ON DELETE CASCADE, but kept as example
DELIMITER //
CREATE TRIGGER cleanup_post_likes 
BEFORE DELETE ON posts
FOR EACH ROW
BEGIN
    DELETE FROM likes WHERE post_id = OLD.id;
END //
DELIMITER ;

-- ============================================================
-- INDEX OPTIMIZATION (Already included above, but here for reference)
-- ============================================================

-- Additional composite indexes for better performance
CREATE INDEX idx_messages_conversation ON messages(sender_id, receiver_id, created_at);
CREATE INDEX idx_posts_user_date ON posts(user_id, created_at);
CREATE INDEX idx_followers_pair ON followers(follower_id, following_id);

-- ============================================================
-- DATABASE HEALTH CHECKS
-- ============================================================

-- Check for orphaned records
SELECT 'Orphaned Posts' as Check_Type, COUNT(*) as Count 
FROM posts p LEFT JOIN users u ON p.user_id = u.id WHERE u.id IS NULL
UNION ALL
SELECT 'Orphaned Likes', COUNT(*) 
FROM likes l LEFT JOIN posts p ON l.post_id = p.id WHERE p.id IS NULL
UNION ALL
SELECT 'Orphaned Messages', COUNT(*) 
FROM messages m LEFT JOIN users u ON m.sender_id = u.id WHERE u.id IS NULL;

-- ============================================================
-- END OF SCHEMA
-- ============================================================