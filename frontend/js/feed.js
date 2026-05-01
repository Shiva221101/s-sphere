// /frontend/js/feed.js
const API_URL = 'http://localhost:8080/api';
const token = localStorage.getItem('token');
const currentUser = JSON.parse(localStorage.getItem('user') || '{}');

async function loadFeed() {
    try {
        const response = await fetch(`${API_URL}/posts`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const posts = await response.json();
        
        const container = document.getElementById('feedPosts');
        if (posts.length === 0) {
            container.innerHTML = '<div class="loading">No posts yet. Create your first post!</div>';
            return;
        }
        
        container.innerHTML = posts.map(post => `
            <div class="post-card">
                <div class="post-header">
                    <div class="post-avatar" id="postAvatar-${post.id}" onclick="window.parent.loadProfile('${post.username}')">
                        <img src="${post.profile_pic ? `http://localhost:8080/uploads/profile_pics/${post.profile_pic}` : ''}" 
                             onerror="this.style.display='none'; document.getElementById('postAvatar-${post.id}').setAttribute('data-initial', '${(post.full_name || post.username).charAt(0).toUpperCase()}')"
                             style="width: 100%; height: 100%; border-radius: 50%; object-fit: cover;">
                        <span class="avatar-initial" style="display: ${post.profile_pic ? 'none' : 'flex'}">${(post.full_name || post.username).charAt(0).toUpperCase()}</span>
                    </div>
                    <div>
                        <div class="post-username" onclick="window.parent.loadProfile('${post.username}')">${escapeHtml(post.full_name || post.username)}</div>
                        <div class="post-time">${new Date(post.created_at).toLocaleString()}</div>
                    </div>
                    ${post.user_id === currentUser.id ? 
                        `<button class="delete-btn" onclick="window.parent.deletePost(${post.id})" style="margin-left: auto;">
                            <i class="fas fa-trash"></i> Delete
                        </button>` : ''}
                </div>
                ${post.caption ? `<div class="post-caption">${escapeHtml(post.caption)}</div>` : ''}
                ${post.media_type === 'image' ? 
                    `<img src="http://localhost:8080/uploads/posts/${post.video_url}" class="post-image" alt="Post image">` :
                    `<video src="http://localhost:8080/uploads/posts/${post.video_url}" controls class="post-video"></video>`
                }
                <div class="post-actions">
                    <button class="like-btn ${post.user_liked ? 'liked' : ''}" onclick="window.parent.toggleLike(${post.id})">
                        ❤️ ${post.like_count}
                    </button>
                </div>
            </div>
        `).join('');
        
        // Initialize post avatars after they're added to DOM
        setTimeout(() => {
            document.querySelectorAll('#feedPosts .post-avatar').forEach(avatar => {
                const img = avatar.querySelector('img');
                const initialSpan = avatar.querySelector('.avatar-initial');
                if (img && img.src && !img.src.includes('null') && img.src !== 'http://localhost:8080/uploads/profile_pics/') {
                    img.style.display = 'block';
                    if (initialSpan) initialSpan.style.display = 'none';
                } else {
                    if (img) img.style.display = 'none';
                    if (initialSpan) initialSpan.style.display = 'flex';
                }
            });
        }, 100);
        
    } catch (error) {
        console.error('Error loading feed:', error);
        document.getElementById('feedPosts').innerHTML = '<div class="loading">Error loading posts. Please try again.</div>';
    }
}

function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Load feed when page loads
loadFeed();