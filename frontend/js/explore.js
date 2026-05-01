// /frontend/js/explore.js
const API_URL = 'http://localhost:8080/api';
const token = localStorage.getItem('token');
const currentUser = JSON.parse(localStorage.getItem('user') || '{}');

let searchTimeout;

// Load suggestions on page load
document.addEventListener('DOMContentLoaded', () => {
    loadSuggestions();
});

// Refresh suggestions button
document.getElementById('refreshSuggestions')?.addEventListener('click', () => {
    loadSuggestions();
});

async function loadSuggestions() {
    try {
        const response = await fetch(`${API_URL}/users/suggestions`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const users = await response.json();
        
        const container = document.getElementById('suggestedUsers');
        if (users.length === 0) {
            container.innerHTML = '<div class="loading">No suggestions available</div>';
            return;
        }
        
        container.innerHTML = users.map(user => `
            <div class="suggested-user-item" data-username="${user.username}" data-user-id="${user.id}">
                <div class="suggested-user-avatar">
                    <img src="${user.profile_pic ? `http://localhost:8080/uploads/profile_pics/${user.profile_pic}` : ''}" 
                         onerror="this.style.display='none'; this.parentElement.setAttribute('data-initial', '${(user.full_name || user.username).charAt(0).toUpperCase()}')"
                         style="width: 100%; height: 100%; border-radius: 50%; object-fit: cover;">
                    <span class="avatar-initial">${!user.profile_pic ? (user.full_name || user.username).charAt(0).toUpperCase() : ''}</span>
                </div>
                <div class="suggested-user-info">
                    <div class="suggested-user-name">${escapeHtml(user.full_name || user.username)}</div>
                    <div class="suggested-user-username">@${user.username}</div>
                    ${user.bio ? `<div class="suggested-user-bio">${escapeHtml(user.bio.substring(0, 60))}${user.bio.length > 60 ? '...' : ''}</div>` : ''}
                </div>
                <button class="follow-suggestion-btn ${user.is_following ? 'following' : ''}" data-user-id="${user.id}" data-following="${user.is_following}">
                    <i class="fas ${user.is_following ? 'fa-user-check' : 'fa-user-plus'}"></i>
                    ${user.is_following ? 'Following' : 'Follow'}
                </button>
            </div>
        `).join('');
        
        // Initialize avatar images
        document.querySelectorAll('.suggested-user-avatar').forEach(avatar => {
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
        
        // Add click handlers for follow buttons
        document.querySelectorAll('.follow-suggestion-btn').forEach(btn => {
            btn.addEventListener('click', async (e) => {
                e.stopPropagation();
                const userId = btn.dataset.userId;
                const isFollowing = btn.dataset.following === 'true';
                await toggleFollow(userId, btn);
            });
        });
        
        // Add click handlers for user items to load profile in explore page
        document.querySelectorAll('.suggested-user-item').forEach(item => {
            item.addEventListener('click', (e) => {
                if (e.target.closest('.follow-suggestion-btn')) return;
                const username = item.dataset.username;
                loadUserProfileInExplore(username);
            });
        });
        
    } catch (error) {
        console.error('Error loading suggestions:', error);
    }
}

async function toggleFollow(userId, button) {
    try {
        const response = await fetch(`${API_URL}/users/${userId}/follow`, {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (response.ok) {
            const isFollowing = button.dataset.following === 'true';
            button.dataset.following = !isFollowing;
            button.innerHTML = !isFollowing ? 
                '<i class="fas fa-user-check"></i> Following' : 
                '<i class="fas fa-user-plus"></i> Follow';
            button.classList.toggle('following', !isFollowing);
            
            // Refresh suggestions to update follow status
            loadSuggestions();
        }
    } catch (error) {
        console.error('Error toggling follow:', error);
    }
}

async function loadUserProfileInExplore(username) {
    try {
        const response = await fetch(`${API_URL}/users/${username}`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const user = await response.json();
        
        // Hide search results and suggestions, show profile view
        const searchResults = document.getElementById('searchResults');
        const suggestedSection = document.getElementById('suggestedSection');
        const searchBar = document.querySelector('.search-bar');
        
        // Store original content
        if (!document.getElementById('profileViewInExplore')) {
            suggestedSection.style.display = 'none';
            searchBar.style.display = 'none';
            
            const profileView = document.createElement('div');
            profileView.id = 'profileViewInExplore';
            profileView.className = 'explore-profile-view';
            profileView.innerHTML = `
                <button id="backToExplore" class="back-to-explore">
                    <i class="fas fa-arrow-left"></i> Back to Explore
                </button>
                <div class="profile-card">
                    <div class="profile-cover"></div>
                    <div class="profile-info">
                        <div class="profile-avatar" id="exploreProfileAvatar">
                            <img src="${user.profile_pic ? `http://localhost:8080/uploads/profile_pics/${user.profile_pic}` : ''}" 
                                 onerror="this.style.display='none'; this.parentElement.setAttribute('data-initial', '${(user.full_name || user.username).charAt(0).toUpperCase()}')"
                                 style="width: 100%; height: 100%; border-radius: 50%; object-fit: cover;">
                            <span class="avatar-initial">${!user.profile_pic ? (user.full_name || user.username).charAt(0).toUpperCase() : ''}</span>
                        </div>
                        <div id="profileActionsExplore"></div>
                        <h2>${escapeHtml(user.full_name || user.username)}</h2>
                        <p>@${user.username}</p>
                        <p>${escapeHtml(user.bio || 'No bio yet')}</p>
                        <div class="profile-stats">
                            <div class="stat" id="exploreFollowersStat">
                                <strong>${user.follower_count || 0}</strong>
                                <span>Followers</span>
                            </div>
                            <div class="stat" id="exploreFollowingStat">
                                <strong>${user.following_count || 0}</strong>
                                <span>Following</span>
                            </div>
                            <div class="stat">
                                <strong>${user.post_count || 0}</strong>
                                <span>Posts</span>
                            </div>
                        </div>
                    </div>
                </div>
                <div id="userPostsInExplore"></div>
            `;
            
            searchResults.parentNode.insertBefore(profileView, searchResults.nextSibling);
            
            // Initialize avatar
            const avatarDiv = document.getElementById('exploreProfileAvatar');
            const img = avatarDiv.querySelector('img');
            const initialSpan = avatarDiv.querySelector('.avatar-initial');
            if (img && img.src && !img.src.includes('null') && img.src !== 'http://localhost:8080/uploads/profile_pics/') {
                img.style.display = 'block';
                if (initialSpan) initialSpan.style.display = 'none';
            } else {
                if (img) img.style.display = 'none';
                if (initialSpan) initialSpan.style.display = 'flex';
            }
            
            document.getElementById('backToExplore').addEventListener('click', () => {
                profileView.remove();
                suggestedSection.style.display = 'block';
                searchBar.style.display = 'block';
                // Clear search results when going back
                document.getElementById('searchResults').innerHTML = '';
                document.getElementById('searchUsers').value = '';
                loadSuggestions();
            });
            
            // Add follow button if not current user
            const profileActions = document.getElementById('profileActionsExplore');
            if (user.id !== currentUser.id) {
                profileActions.innerHTML = `<button id="followBtnInExplore" class="follow-btn">
                    <i class="fas ${user.is_following ? 'fa-user-check' : 'fa-user-plus'}"></i> 
                    ${user.is_following ? 'Following' : 'Follow'}
                </button>`;
                
                document.getElementById('followBtnInExplore').addEventListener('click', async () => {
                    const followResponse = await fetch(`${API_URL}/users/${user.id}/follow`, {
                        method: 'POST',
                        headers: { 'Authorization': `Bearer ${token}` }
                    });
                    if (followResponse.ok) {
                        loadUserProfileInExplore(username);
                        loadSuggestions();
                    }
                });
            }
            
            // Add click handlers for followers/following stats
            setTimeout(() => {
                const followersStat = document.getElementById('exploreFollowersStat');
                const followingStat = document.getElementById('exploreFollowingStat');
                
                if (followersStat) {
                    followersStat.style.cursor = 'pointer';
                    followersStat.onclick = () => {
                        showExploreFollowList('followers', user.username);
                    };
                }
                
                if (followingStat) {
                    followingStat.style.cursor = 'pointer';
                    followingStat.onclick = () => {
                        showExploreFollowList('following', user.username);
                    };
                }
            }, 100);
            
            // Load user posts
            await loadUserPostsInExplore(user.id);
        }
    } catch (error) {
        console.error('Error loading profile:', error);
    }
}

async function showExploreFollowList(type, username) {
    try {
        const url = `${API_URL}/users/${username}/${type}`;
        const response = await fetch(url, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const users = await response.json();
        
        // Create modal dynamically for explore page
        let modal = document.getElementById('exploreFollowModal');
        if (!modal) {
            modal = document.createElement('div');
            modal.id = 'exploreFollowModal';
            modal.className = 'modal';
            modal.innerHTML = `
                <div class="modal-content follow-list-modal">
                    <div class="modal-header">
                        <h2 id="exploreFollowListTitle">Followers</h2>
                        <span class="close-explore-modal">&times;</span>
                    </div>
                    <div id="exploreFollowListContent" class="follow-list-content"></div>
                </div>
            `;
            document.body.appendChild(modal);
            
            // Close button handler
            modal.querySelector('.close-explore-modal').onclick = () => {
                modal.style.display = 'none';
            };
            
            // Close on outside click
            modal.onclick = (e) => {
                if (e.target === modal) {
                    modal.style.display = 'none';
                }
            };
        }
        
        const title = document.getElementById('exploreFollowListTitle');
        const content = document.getElementById('exploreFollowListContent');
        
        title.textContent = type === 'followers' ? 'Followers' : 'Following';
        
        if (users.length === 0) {
            content.innerHTML = `<div class="loading">No ${type === 'followers' ? 'followers' : 'following'} yet</div>`;
        } else {
            content.innerHTML = users.map(user => `
                <div class="follow-item" onclick="closeExploreModal(); window.parent.loadProfile('${user.username}');">
                    <div class="follow-avatar">
                        <img src="${user.profile_pic ? `http://localhost:8080/uploads/profile_pics/${user.profile_pic}` : ''}" 
                             onerror="this.style.display='none'; this.parentElement.setAttribute('data-initial', '${(user.full_name || user.username).charAt(0).toUpperCase()}')"
                             style="width: 100%; height: 100%; border-radius: 50%; object-fit: cover;">
                        <span class="avatar-initial">${!user.profile_pic ? (user.full_name || user.username).charAt(0).toUpperCase() : ''}</span>
                    </div>
                    <div class="follow-info">
                        <div class="follow-name">${escapeHtml(user.full_name || user.username)}</div>
                        <div class="follow-username">@${user.username}</div>
                        ${user.bio ? `<div class="follow-bio">${escapeHtml(user.bio.substring(0, 100))}</div>` : ''}
                    </div>
                </div>
            `).join('');
            
            // Initialize avatars
            setTimeout(() => {
                const followAvatars = document.querySelectorAll('#exploreFollowListContent .follow-avatar');
                followAvatars.forEach(avatar => {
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
        }
        
        modal.style.display = 'block';
    } catch (error) {
        console.error(`Error loading ${type}:`, error);
        alert(`Failed to load ${type}`);
    }
}

function closeExploreModal() {
    const modal = document.getElementById('exploreFollowModal');
    if (modal) {
        modal.style.display = 'none';
    }
}

async function loadUserPostsInExplore(userId) {
    try {
        const response = await fetch(`${API_URL}/posts`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const allPosts = await response.json();
        const userPosts = allPosts.filter(post => post.user_id === userId);
        
        const container = document.getElementById('userPostsInExplore');
        if (userPosts.length === 0) {
            container.innerHTML = '<div class="loading">No posts yet</div>';
            return;
        }
        
        container.innerHTML = userPosts.map(post => `
            <div class="post-card">
                <div class="post-header">
                    <div class="post-avatar">
                        <img src="${post.profile_pic ? `http://localhost:8080/uploads/profile_pics/${post.profile_pic}` : ''}" 
                             onerror="this.style.display='none'; this.parentElement.setAttribute('data-initial', '${(post.full_name || post.username).charAt(0).toUpperCase()}')"
                             style="width: 100%; height: 100%; border-radius: 50%; object-fit: cover;">
                        <span class="avatar-initial">${!post.profile_pic ? (post.full_name || post.username).charAt(0).toUpperCase() : ''}</span>
                    </div>
                    <div>
                        <div class="post-username">${escapeHtml(post.full_name || post.username)}</div>
                        <div class="post-time">${new Date(post.created_at).toLocaleString()}</div>
                    </div>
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
        
        // Initialize post avatars
        setTimeout(() => {
            document.querySelectorAll('#userPostsInExplore .post-avatar').forEach(avatar => {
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
        console.error('Error loading user posts:', error);
    }
}

// Search functionality
document.getElementById('searchUsers').addEventListener('input', (e) => {
    clearTimeout(searchTimeout);
    const query = e.target.value;
    
    // Hide suggestions section when searching
    const suggestedSection = document.getElementById('suggestedSection');
    if (query.trim() !== '') {
        suggestedSection.style.display = 'none';
    } else {
        suggestedSection.style.display = 'block';
        document.getElementById('searchResults').innerHTML = '';
        loadSuggestions();
    }
    
    searchTimeout = setTimeout(() => {
        searchUsers(query);
    }, 500);
});

async function searchUsers(query) {
    if (!query) {
        document.getElementById('searchResults').innerHTML = '';
        return;
    }
    
    try {
        const response = await fetch(`${API_URL}/users/search?q=${encodeURIComponent(query)}`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const users = await response.json();
        
        const container = document.getElementById('searchResults');
        if (users.length === 0) {
            container.innerHTML = '<div class="loading">No users found</div>';
            return;
        }
        
        container.innerHTML = users.map(user => `
            <div class="conversation-item search-result-item" data-username="${user.username}" data-user-id="${user.id}">
                <div class="avatar-small">
                    <img src="${user.profile_pic ? `http://localhost:8080/uploads/profile_pics/${user.profile_pic}` : ''}" 
                         onerror="this.style.display='none'; this.parentElement.setAttribute('data-initial', '${(user.full_name || user.username).charAt(0).toUpperCase()}')"
                         style="width: 100%; height: 100%; border-radius: 50%; object-fit: cover;">
                    <span class="avatar-initial">${!user.profile_pic ? (user.full_name || user.username).charAt(0).toUpperCase() : ''}</span>
                </div>
                <div>
                    <div><strong>${escapeHtml(user.full_name || user.username)}</strong></div>
                    <div style="font-size: 12px; color: #999;">@${user.username}</div>
                    <div style="font-size: 12px;">${escapeHtml(user.bio || '')}</div>
                </div>
            </div>
        `).join('');
        
        // Initialize search result avatars
        setTimeout(() => {
            document.querySelectorAll('.search-result-item .avatar-small').forEach(avatar => {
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
        
        // Add click handlers for search results
        document.querySelectorAll('.search-result-item').forEach(item => {
            item.addEventListener('click', () => {
                const username = item.dataset.username;
                loadUserProfileInExplore(username);
            });
        });
        
    } catch (error) {
        console.error('Error searching users:', error);
    }
}

function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Make close function available globally
window.closeExploreModal = closeExploreModal;