// /frontend/js/profile.js - FIXED VERSION
const API_URL = 'http://localhost:8080/api';
const token = localStorage.getItem('token');
const currentUser = JSON.parse(localStorage.getItem('user') || '{}');
let currentViewingProfile = null;

window.loadUserProfile = async (username) => {
    currentViewingProfile = username;
    try {
        const response = await fetch(`${API_URL}/users/${username}`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const user = await response.json();
        
        console.log('Profile data received:', user);
        console.log('Profile picture value:', user.profile_pic);
        
        // Set profile avatar with image or initial
        const profileAvatar = document.getElementById('profileAvatar');
        profileAvatar.innerHTML = '';
        
        // FIX: Better profile picture detection
        let hasValidProfilePic = false;
        let profilePicUrl = '';
        
        if (user.profile_pic && user.profile_pic !== 'null' && user.profile_pic !== '' && user.profile_pic !== 'undefined') {
            // Handle both full URL and just filename
            if (user.profile_pic.startsWith('http')) {
                profilePicUrl = user.profile_pic;
            } else if (user.profile_pic.startsWith('/uploads/')) {
                profilePicUrl = `http://localhost:8080${user.profile_pic}`;
            } else {
                profilePicUrl = `http://localhost:8080/uploads/profile_pics/${user.profile_pic}`;
            }
            
            console.log('Attempting to load profile image from:', profilePicUrl);
            hasValidProfilePic = true;
        }
        
        if (hasValidProfilePic) {
            const img = document.createElement('img');
            img.src = profilePicUrl;
            img.style.width = '100%';
            img.style.height = '100%';
            img.style.borderRadius = '50%';
            img.style.objectFit = 'cover';
            img.style.position = 'absolute';
            img.style.top = '0';
            img.style.left = '0';
            img.style.display = 'block';
            
            img.onload = () => {
                console.log('Profile image loaded successfully');
                profileAvatar.style.background = 'none';
                profileAvatar.style.display = 'flex';
                profileAvatar.style.alignItems = 'center';
                profileAvatar.style.justifyContent = 'center';
                profileAvatar.style.position = 'relative';
                profileAvatar.style.overflow = 'hidden';
            };
            
            img.onerror = () => {
                console.error('Failed to load profile image from:', profilePicUrl);
                showInitialAvatar(profileAvatar, user);
            };
            
            profileAvatar.appendChild(img);
            profileAvatar.style.position = 'relative';
            profileAvatar.style.overflow = 'hidden';
            profileAvatar.style.padding = '0';
            profileAvatar.style.background = 'none';
        } else {
            console.log('No profile picture found, showing initial letter');
            showInitialAvatar(profileAvatar, user);
        }
        
        function showInitialAvatar(avatarElement, userData) {
            avatarElement.innerHTML = '';
            const initial = (userData.full_name || userData.username).charAt(0).toUpperCase();
            avatarElement.textContent = initial;
            avatarElement.style.background = 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)';
            avatarElement.style.display = 'flex';
            avatarElement.style.alignItems = 'center';
            avatarElement.style.justifyContent = 'center';
            avatarElement.style.fontSize = '48px';
            avatarElement.style.fontWeight = 'bold';
            avatarElement.style.color = 'white';
            avatarElement.style.position = 'relative';
        }
        
        document.getElementById('profileName').textContent = user.full_name || user.username;
        document.getElementById('profileUsername').textContent = `@${user.username}`;
        document.getElementById('profileBio').textContent = user.bio || 'No bio yet';
        document.getElementById('postCount').textContent = user.post_count || 0;
        document.getElementById('followerCount').textContent = user.follower_count || 0;
        document.getElementById('followingCount').textContent = user.following_count || 0;
        
        // Store current viewing user info for follow list functions
        window.currentViewingUserId = user.id;
        window.currentViewingUsername = user.username;
        
        const profileActions = document.getElementById('profileActions');
        if (user.id === currentUser.id) {
            profileActions.innerHTML = '<button id="editProfileBtn" class="edit-profile-btn" onclick="window.parent.openEditProfileModal()"><i class="fas fa-edit"></i> Edit Profile</button>';
        } else {
            profileActions.innerHTML = `<button id="followBtn" class="follow-btn" onclick="toggleFollow(${user.id})">
                <i class="fas ${user.is_following ? 'fa-user-check' : 'fa-user-plus'}"></i> 
                ${user.is_following ? 'Following' : 'Follow'}
            </button>`;
        }
        
        // Remove existing event listeners and add new ones for followers and following stats
        const followerStat = document.querySelector('#followerCount').parentElement;
        const followingStat = document.querySelector('#followingCount').parentElement;
        
        // Clone and replace to remove old event listeners
        const newFollowerStat = followerStat.cloneNode(true);
        const newFollowingStat = followingStat.cloneNode(true);
        followerStat.parentNode.replaceChild(newFollowerStat, followerStat);
        followingStat.parentNode.replaceChild(newFollowingStat, followingStat);
        
        // Add click handlers
        newFollowerStat.onclick = () => {
            showFollowList('followers', user.username);
        };
        
        newFollowingStat.onclick = () => {
            showFollowList('following', user.username);
        };
        
        // Load user's posts
        const postsResponse = await fetch(`${API_URL}/posts`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const allPosts = await postsResponse.json();
        const userPosts = allPosts.filter(post => post.user_id === user.id);
        
        const postsContainer = document.getElementById('userPosts');
        if (userPosts.length === 0) {
            postsContainer.innerHTML = '<div class="loading">No posts yet</div>';
        } else {
            postsContainer.innerHTML = userPosts.map(post => `
                <div class="post-card" data-post-id="${post.id}">
                    <div class="post-header">
                        <div class="post-avatar" id="profilePostAvatar-${post.id}" onclick="window.parent.loadProfile('${post.username}')" style="position: relative; overflow: hidden;">
                            ${loadAvatarForPost(post)}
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
                        `<img src="http://localhost:8080/uploads/posts/${post.video_url}" class="post-image" alt="Post image" onerror="this.src='https://via.placeholder.com/400?text=Image+Not+Found'">` :
                        `<video src="http://localhost:8080/uploads/posts/${post.video_url}" controls class="post-video"></video>`
                    }
                    <div class="post-actions">
                        <button class="like-btn ${post.user_liked ? 'liked' : ''}" data-post-id="${post.id}" onclick="window.parent.toggleLikeRealTime(${post.id}, this)">
                            ❤️ <span class="like-count">${post.like_count}</span>
                        </button>
                    </div>
                </div>
            `).join('');
        }
    } catch (error) {
        console.error('Error loading profile:', error);
        document.getElementById('profileName').textContent = 'Error loading profile';
    }
};

// Helper function to load avatar for post
function loadAvatarForPost(post) {
    if (post.profile_pic && post.profile_pic !== 'null' && post.profile_pic !== '') {
        let avatarUrl = post.profile_pic;
        if (!avatarUrl.startsWith('http') && !avatarUrl.startsWith('/uploads/')) {
            avatarUrl = `http://localhost:8080/uploads/profile_pics/${post.profile_pic}`;
        } else if (avatarUrl.startsWith('/uploads/')) {
            avatarUrl = `http://localhost:8080${avatarUrl}`;
        }
        
        return `
            <img src="${avatarUrl}" 
                 onerror="this.style.display='none'; this.parentElement.querySelector('.avatar-initial').style.display='flex'"
                 style="width: 100%; height: 100%; border-radius: 50%; object-fit: cover; display: block;">
            <span class="avatar-initial" style="display: none; position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%);">${(post.full_name || post.username).charAt(0).toUpperCase()}</span>
        `;
    } else {
        return `<span class="avatar-initial" style="display: flex; position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%);">${(post.full_name || post.username).charAt(0).toUpperCase()}</span>`;
    }
}

// Function to show followers/following list
async function showFollowList(type, username) {
    try {
        const url = `${API_URL}/users/${username}/${type}`;
        const response = await fetch(url, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const users = await response.json();
        
        // Get the modal from parent window (dashboard)
        const modal = window.parent.document.getElementById('followListModal');
        const title = window.parent.document.getElementById('followListTitle');
        const content = window.parent.document.getElementById('followListContent');
        
        title.textContent = type === 'followers' ? 'Followers' : 'Following';
        
        if (users.length === 0) {
            content.innerHTML = `<div class="loading">No ${type === 'followers' ? 'followers' : 'following'} yet</div>`;
        } else {
            content.innerHTML = users.map(user => `
                <div class="follow-item" onclick="window.parent.closeFollowModal(); window.parent.loadProfile('${user.username}');">
                    <div class="follow-avatar" id="followAvatar-${user.id}" style="position: relative; overflow: hidden;">
                        ${user.profile_pic && user.profile_pic !== 'null' && user.profile_pic !== '' ? 
                            `<img src="http://localhost:8080/uploads/profile_pics/${user.profile_pic}" 
                                 onerror="this.style.display='none'; this.parentElement.querySelector('.avatar-initial').style.display='flex'"
                                 style="width: 100%; height: 100%; border-radius: 50%; object-fit: cover; display: block;">
                             <span class="avatar-initial" style="display: none;">${(user.full_name || user.username).charAt(0).toUpperCase()}</span>` :
                            `<span class="avatar-initial" style="display: flex;">${(user.full_name || user.username).charAt(0).toUpperCase()}</span>`
                        }
                    </div>
                    <div class="follow-info">
                        <div class="follow-name">${escapeHtml(user.full_name || user.username)}</div>
                        <div class="follow-username">@${user.username}</div>
                        ${user.bio ? `<div class="follow-bio">${escapeHtml(user.bio.substring(0, 100))}</div>` : ''}
                    </div>
                </div>
            `).join('');
        }
        
        modal.style.display = 'block';
    } catch (error) {
        console.error(`Error loading ${type}:`, error);
        alert(`Failed to load ${type}`);
    }
}

async function toggleFollow(userId) {
    try {
        const response = await fetch(`${API_URL}/users/${userId}/follow`, {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (response.ok) {
            if (currentViewingProfile) {
                loadUserProfile(currentViewingProfile);
            }
            // Also refresh suggestions if on explore page
            if (window.parent.loadSuggestions) {
                window.parent.loadSuggestions();
            }
        }
    } catch (error) {
        console.error('Error toggling follow:', error);
    }
}

function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Load current user's profile by default
if (currentUser && currentUser.username) {
    loadUserProfile(currentUser.username);
} else {
    console.error('No current user found');
}