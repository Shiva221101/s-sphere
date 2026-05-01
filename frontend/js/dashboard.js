// /frontend/js/dashboard.js - Complete updated version
const API_URL = 'http://localhost:8080/api';
let token = localStorage.getItem('token');
let currentUser = JSON.parse(localStorage.getItem('user') || '{}');
let currentChatUser = null;
let currentViewingProfile = null;

if (!token) {
    window.location.href = '/';
}

// Page navigation using iframe
document.querySelectorAll('.nav-item').forEach(item => {
    item.addEventListener('click', () => {
        const page = item.dataset.page;
        document.querySelectorAll('.nav-item').forEach(nav => nav.classList.remove('active'));
        item.classList.add('active');
        
        const frame = document.getElementById('pageFrame');
        frame.src = `/pages/${page}.html`;
        
        // Store current page
        localStorage.setItem('currentPage', page);
    });
});

// Load initial page
const savedPage = localStorage.getItem('currentPage') || 'feed';
document.querySelector(`.nav-item[data-page="${savedPage}"]`).click();

// Logout
document.getElementById('logoutBtn').addEventListener('click', () => {
    localStorage.clear();
    window.location.href = '/';
});

// Make functions available to iframes
window.toggleLike = async (postId) => {
    try {
        const response = await fetch(`${API_URL}/posts/${postId}/like`, {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${token}` }
        });
        if (response.ok) {
            // Refresh feed iframe
            const frame = document.getElementById('pageFrame');
            if (frame.src.includes('feed.html')) {
                frame.contentWindow.location.reload();
            }
        }
    } catch (error) {
        console.error('Error toggling like:', error);
    }
};

window.deletePost = async (postId) => {
    if (!confirm('Are you sure you want to delete this post?')) return;
    
    try {
        const response = await fetch(`${API_URL}/posts/${postId}`, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (response.ok) {
            alert('Post deleted successfully');
            const frame = document.getElementById('pageFrame');
            if (frame.src.includes('feed.html')) {
                frame.contentWindow.location.reload();
            } else if (frame.src.includes('profile.html')) {
                frame.contentWindow.location.reload();
            }
        } else {
            alert('Failed to delete post');
        }
    } catch (error) {
        console.error('Error deleting post:', error);
    }
};

window.loadProfile = async (username) => {
    currentViewingProfile = username;
    // Switch to profile page
    document.querySelector('.nav-item[data-page="profile"]').click();
    
    // Wait for iframe to load then load profile
    setTimeout(() => {
        const frame = document.getElementById('pageFrame');
        if (frame.contentWindow.loadUserProfile) {
            frame.contentWindow.loadUserProfile(username);
        }
    }, 100);
};

// Updated showFollowersList function
window.showFollowersList = async () => {
    if (!currentViewingProfile) return;
    await showFollowListModal('followers', currentViewingProfile);
};

// Updated showFollowingList function
window.showFollowingList = async () => {
    if (!currentViewingProfile) return;
    await showFollowListModal('following', currentViewingProfile);
};

// Helper function to show follow list modal
async function showFollowListModal(type, username) {
    try {
        const response = await fetch(`${API_URL}/users/${username}/${type}`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const users = await response.json();
        
        document.getElementById('followListTitle').textContent = type === 'followers' ? 'Followers' : 'Following';
        const content = document.getElementById('followListContent');
        
        if (users.length === 0) {
            content.innerHTML = `<div class="loading">No ${type === 'followers' ? 'followers' : 'following'} yet</div>`;
        } else {
            content.innerHTML = users.map(user => `
                <div class="follow-item" onclick="window.loadProfile('${user.username}'); window.closeFollowModal();">
                    <div class="follow-avatar" id="followAvatar-${user.id}">
                        <img src="${user.profile_pic ? `http://localhost:8080/uploads/profile_pics/${user.profile_pic}` : ''}" 
                             onerror="this.style.display='none'; document.getElementById('followAvatar-${user.id}').setAttribute('data-initial', '${(user.full_name || user.username).charAt(0).toUpperCase()}')"
                             style="width: 100%; height: 100%; border-radius: 50%; object-fit: cover;">
                        <span class="avatar-initial" style="display: ${user.profile_pic ? 'none' : 'flex'}">${(user.full_name || user.username).charAt(0).toUpperCase()}</span>
                    </div>
                    <div class="follow-info">
                        <div class="follow-name">${escapeHtml(user.full_name || user.username)}</div>
                        <div class="follow-username">@${user.username}</div>
                        ${user.bio ? `<div class="follow-bio">${escapeHtml(user.bio.substring(0, 100))}</div>` : ''}
                    </div>
                </div>
            `).join('');
        }
        
        document.getElementById('followListModal').style.display = 'block';
    } catch (error) {
        console.error(`Error loading ${type}:`, error);
        alert(`Failed to load ${type}`);
    }
}

window.closeFollowModal = () => {
    document.getElementById('followListModal').style.display = 'none';
};

// Edit Profile Modal Functions
window.openEditProfileModal = () => {
    document.getElementById('editFullName').value = currentUser.full_name || '';
    document.getElementById('editUsername').value = currentUser.username;
    document.getElementById('editBio').value = currentUser.bio || '';
    document.getElementById('editProfileModal').style.display = 'block';
};

document.querySelector('.close').addEventListener('click', () => {
    document.getElementById('editProfileModal').style.display = 'none';
});

document.querySelector('.close-follow-modal').addEventListener('click', () => {
    document.getElementById('followListModal').style.display = 'none';
});

document.getElementById('editProfileForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const formData = new FormData();
    formData.append('full_name', document.getElementById('editFullName').value);
    formData.append('username', document.getElementById('editUsername').value);
    formData.append('bio', document.getElementById('editBio').value);
    
    const profilePic = document.getElementById('editProfilePic').files[0];
    if (profilePic) {
        formData.append('profile_pic', profilePic);
    }
    
    try {
        const response = await fetch(`${API_URL}/users/profile`, {
            method: 'PUT',
            headers: { 'Authorization': `Bearer ${token}` },
            body: formData
        });
        
        const data = await response.json();
        if (response.ok) {
            alert('Profile updated successfully!');
            localStorage.setItem('user', JSON.stringify(data.user));
            currentUser = data.user;
            document.getElementById('editProfileModal').style.display = 'none';
            
            // Refresh profile iframe
            const frame = document.getElementById('pageFrame');
            if (frame.src.includes('profile.html')) {
                frame.contentWindow.location.reload();
            }
        } else {
            alert(data.error || 'Failed to update profile');
        }
    } catch (error) {
        console.error('Error updating profile:', error);
        alert('Failed to update profile');
    }
});

document.getElementById('editProfilePic').addEventListener('change', function(e) {
    const file = e.target.files[0];
    if (file) {
        document.getElementById('profilePicName').textContent = file.name;
    } else {
        document.getElementById('profilePicName').textContent = 'No file chosen';
    }
});

function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Close modals when clicking outside
window.onclick = function(event) {
    const editModal = document.getElementById('editProfileModal');
    const followModal = document.getElementById('followListModal');
    if (event.target === editModal) {
        editModal.style.display = 'none';
    }
    if (event.target === followModal) {
        followModal.style.display = 'none';
    }
};

// Export functions for iframe access
window.showFollowListModal = showFollowListModal;