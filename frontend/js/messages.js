const API_URL = 'http://localhost:8080/api';
const token = localStorage.getItem('token');
const currentUser = JSON.parse(localStorage.getItem('user') || '{}');
let currentChatUser = null;
let pendingMediaFile = null;
let socket = null;
let onlineUserIds = new Set();
let typingTimeout = null;
let searchTimeout = null;

// Initialize Socket.IO connection
function initSocket() {
    socket = io('http://localhost:8080', {
        transports: ['websocket', 'polling']
    });
    
    socket.on('connect', () => {
        console.log('Socket connected');
        socket.emit('user-online', currentUser.id);
    });
    
    socket.on('user-status-update', (onlineUsers) => {
        onlineUserIds = new Set(onlineUsers);
        updateOnlineStatuses();
    });
    
    socket.on('new-message', (message) => {
        if (currentChatUser && message.sender_id === currentChatUser.id) {
            appendMessage(message);
            markMessagesAsRead(message.sender_id);
        }
        loadConversations();
        playNotificationSound();
    });
    
    socket.on('message-sent', (message) => {
        if (currentChatUser && message.receiver_id === currentChatUser.id) {
            appendMessage(message);
        }
    });
    
    socket.on('user-typing', (data) => {
        const typingIndicator = document.getElementById('typingIndicator');
        if (data.userId === currentChatUser?.id) {
            if (data.isTyping) {
                if (!typingIndicator) {
                    const header = document.getElementById('chatHeader');
                    const indicator = document.createElement('div');
                    indicator.id = 'typingIndicator';
                    indicator.className = 'typing-indicator';
                    indicator.innerHTML = '<span></span><span></span><span></span>';
                    header.appendChild(indicator);
                }
            } else {
                if (typingIndicator) typingIndicator.remove();
            }
        }
    });
    
    socket.on('message-read', (data) => {
        if (data.userId === currentChatUser?.id) {
            markMessagesAsRead(currentChatUser.id);
        }
    });
    
    socket.on('disconnect', () => {
        console.log('Socket disconnected');
    });
}

function updateOnlineStatuses() {
    document.querySelectorAll('.conversation-item, .follower-item, .search-user-item').forEach(item => {
        const userId = parseInt(item.dataset.userId);
        const onlineDot = item.querySelector('.online-dot');
        if (onlineUserIds.has(userId)) {
            if (onlineDot) onlineDot.style.display = 'block';
        } else {
            if (onlineDot) onlineDot.style.display = 'none';
        }
    });
    
    if (currentChatUser && onlineUserIds.has(currentChatUser.id)) {
        const onlineStatus = document.getElementById('chatOnlineStatus');
        if (onlineStatus) {
            onlineStatus.style.display = 'inline';
            onlineStatus.title = 'Online';
        }
    }
}

function playNotificationSound() {
    try {
        const audio = new Audio('/assets/notification.mp3');
        audio.play().catch(e => console.log('Audio play failed'));
    } catch(e) {}
}

async function markMessagesAsRead(userId) {
    try {
        const response = await fetch(`${API_URL}/messages/${userId}/read`, {
            method: 'POST',
            headers: { 
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });
        
        if (!response.ok) {
            console.error('Failed to mark messages as read');
        }
    } catch(e) {
        console.error('Error marking messages as read:', e);
    }
}

// Tab switching
document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        const tab = btn.dataset.tab;
        document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        document.querySelectorAll('.sidebar-tab-content').forEach(content => content.classList.remove('active'));
        document.getElementById(`${tab}Tab`).classList.add('active');
        
        if (tab === 'followers') {
            loadFollowersForMessaging();
        } else if (tab === 'search') {
            // Clear and show empty state
            const searchInput = document.getElementById('searchAllUsers');
            if (searchInput && searchInput.value === '') {
                document.getElementById('allUsersList').innerHTML = '<div class="loading-message">Type to search for users...</div>';
            }
        }
    });
});

// Search chats
document.getElementById('searchChats')?.addEventListener('input', (e) => {
    const query = e.target.value.toLowerCase();
    document.querySelectorAll('.conversation-item').forEach(item => {
        const name = item.querySelector('.conversation-name')?.textContent.toLowerCase() || '';
        const username = item.dataset.username?.toLowerCase() || '';
        item.style.display = (name.includes(query) || username.includes(query)) ? 'flex' : 'none';
    });
});

// Search followers
document.getElementById('searchFollowers')?.addEventListener('input', (e) => {
    const query = e.target.value.toLowerCase();
    document.querySelectorAll('.follower-item').forEach(item => {
        const name = item.querySelector('.follower-name')?.textContent.toLowerCase() || '';
        const username = item.dataset.username?.toLowerCase() || '';
        item.style.display = (name.includes(query) || username.includes(query)) ? 'flex' : 'none';
    });
});

// Search all users (for messaging)
document.getElementById('searchAllUsers')?.addEventListener('input', (e) => {
    clearTimeout(searchTimeout);
    const query = e.target.value.trim();
    
    if (query === '') {
        document.getElementById('allUsersList').innerHTML = '<div class="loading-message">Type to search for users...</div>';
        return;
    }
    
    searchTimeout = setTimeout(() => {
        searchAllUsers(query);
    }, 500);
});

async function searchAllUsers(query) {
    try {
        const response = await fetch(`${API_URL}/users/search?q=${encodeURIComponent(query)}`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const users = await response.json();
        
        const container = document.getElementById('allUsersList');
        if (users.length === 0) {
            container.innerHTML = '<div class="loading-message">No users found</div>';
            return;
        }
        
        container.innerHTML = users.map(user => `
            <div class="search-user-item" data-user-id="${user.id}" data-username="${user.username}" onclick="startNewChat(${user.id}, '${escapeHtml(user.username)}', '${escapeHtml(user.full_name || user.username)}')">
                <div class="avatar-small" id="searchUserAvatar-${user.id}">
                    <img src="${user.profile_pic ? `http://localhost:8080/uploads/profile_pics/${user.profile_pic}` : ''}" 
                         onerror="this.style.display='none'">
                    <span class="avatar-initial">${(user.full_name || user.username).charAt(0).toUpperCase()}</span>
                </div>
                <div class="search-user-info">
                    <div class="search-user-name"><strong>${escapeHtml(user.full_name || user.username)}</strong></div>
                    <div class="search-user-username">@${user.username}</div>
                    ${user.bio ? `<div class="search-user-bio">${escapeHtml(user.bio.substring(0, 60))}</div>` : ''}
                </div>
                <div class="search-user-actions">
                    <div class="online-dot ${onlineUserIds.has(user.id) ? 'online' : ''}" style="display: ${onlineUserIds.has(user.id) ? 'block' : 'none'}"></div>
                    <button class="start-chat-btn" onclick="event.stopPropagation(); startNewChat(${user.id}, '${escapeHtml(user.username)}', '${escapeHtml(user.full_name || user.username)}')">
                        <i class="fas fa-comment"></i>
                    </button>
                </div>
            </div>
        `).join('');
        
        // Initialize avatars
        users.forEach(user => {
            const avatarDiv = document.getElementById(`searchUserAvatar-${user.id}`);
            if (avatarDiv) {
                const img = avatarDiv.querySelector('img');
                const initialSpan = avatarDiv.querySelector('.avatar-initial');
                if (img && img.src && !img.src.includes('null') && img.src !== 'http://localhost:8080/uploads/profile_pics/') {
                    img.style.display = 'block';
                    if (initialSpan) initialSpan.style.display = 'none';
                } else {
                    if (img) img.style.display = 'none';
                    if (initialSpan) initialSpan.style.display = 'flex';
                }
            }
        });
        
    } catch (error) {
        console.error('Error searching users:', error);
        document.getElementById('allUsersList').innerHTML = '<div class="loading-message">Error searching users</div>';
    }
}

// New Message Modal functionality
document.getElementById('newMessageBtn')?.addEventListener('click', () => {
    const modal = document.getElementById('newMessageModal');
    modal.style.display = 'block';
    document.getElementById('modalUserSearch').value = '';
    document.getElementById('modalSearchResults').innerHTML = '<div class="loading-message">Search for users to start a conversation...</div>';
    document.getElementById('modalUserSearch').focus();
});

document.querySelector('.close-modal')?.addEventListener('click', () => {
    document.getElementById('newMessageModal').style.display = 'none';
});

document.getElementById('modalUserSearch')?.addEventListener('input', (e) => {
    clearTimeout(searchTimeout);
    const query = e.target.value.trim();
    
    if (query === '') {
        document.getElementById('modalSearchResults').innerHTML = '<div class="loading-message">Search for users to start a conversation...</div>';
        return;
    }
    
    searchTimeout = setTimeout(() => {
        searchModalUsers(query);
    }, 500);
});

async function searchModalUsers(query) {
    try {
        const response = await fetch(`${API_URL}/users/search?q=${encodeURIComponent(query)}`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const users = await response.json();
        
        const container = document.getElementById('modalSearchResults');
        if (users.length === 0) {
            container.innerHTML = '<div class="loading-message">No users found</div>';
            return;
        }
        
        container.innerHTML = users.map(user => `
            <div class="modal-user-item" onclick="startNewChat(${user.id}, '${escapeHtml(user.username)}', '${escapeHtml(user.full_name || user.username)}'); document.getElementById('newMessageModal').style.display = 'none';">
                <div class="avatar-small">
                    <img src="${user.profile_pic ? `http://localhost:8080/uploads/profile_pics/${user.profile_pic}` : ''}" 
                         onerror="this.style.display='none'">
                    <span class="avatar-initial">${(user.full_name || user.username).charAt(0).toUpperCase()}</span>
                </div>
                <div class="modal-user-info">
                    <div class="modal-user-name"><strong>${escapeHtml(user.full_name || user.username)}</strong></div>
                    <div class="modal-user-username">@${user.username}</div>
                    ${user.bio ? `<div class="modal-user-bio">${escapeHtml(user.bio.substring(0, 60))}</div>` : ''}
                </div>
            </div>
        `).join('');
        
    } catch (error) {
        console.error('Error searching users:', error);
    }
}

// Close modal on outside click
window.onclick = function(event) {
    const modal = document.getElementById('newMessageModal');
    if (event.target === modal) {
        modal.style.display = 'none';
    }
};

async function loadConversations() {
    try {
        const response = await fetch(`${API_URL}/messages/conversations`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const conversations = await response.json();
        
        const container = document.getElementById('conversationsList');
        if (conversations.length === 0) {
            container.innerHTML = '<div class="loading">No conversations yet. Click "New Message" to start chatting!</div>';
            return;
        }
        
        container.innerHTML = conversations.map(conv => `
            <div class="conversation-item" data-user-id="${conv.id}" data-username="${conv.username}" onclick="openChat(${conv.id}, '${escapeHtml(conv.username)}')">
                <div class="avatar-small" id="convAvatar-${conv.id}">
                    <img src="${conv.profile_pic ? `http://localhost:8080/uploads/profile_pics/${conv.profile_pic}` : ''}" 
                         onerror="this.style.display='none'">
                    <span class="avatar-initial">${(conv.full_name || conv.username).charAt(0).toUpperCase()}</span>
                </div>
                <div class="conversation-info">
                    <div class="conversation-name"><strong>${escapeHtml(conv.full_name || conv.username)}</strong></div>
                    <div class="conversation-last-message">
                        ${conv.last_media_type === 'image' ? '<i class="fas fa-image"></i> Photo' : 
                          conv.last_media_type === 'video' ? '<i class="fas fa-video"></i> Video' : 
                          escapeHtml((conv.last_message || 'No messages').substring(0, 40))}
                    </div>
                </div>
                <div class="conversation-meta">
                    ${conv.unread_count > 0 ? `<span class="unread-badge">${conv.unread_count}</span>` : ''}
                    <div class="online-dot ${onlineUserIds.has(conv.id) ? 'online' : ''}" style="display: ${onlineUserIds.has(conv.id) ? 'block' : 'none'}"></div>
                </div>
            </div>
        `).join('');
        
        // Initialize avatars
        conversations.forEach(conv => {
            const avatarDiv = document.getElementById(`convAvatar-${conv.id}`);
            const img = avatarDiv?.querySelector('img');
            const initialSpan = avatarDiv?.querySelector('.avatar-initial');
            if (img && img.src && !img.src.includes('null') && img.src !== 'http://localhost:8080/uploads/profile_pics/') {
                img.style.display = 'block';
                if (initialSpan) initialSpan.style.display = 'none';
            } else {
                if (img) img.style.display = 'none';
                if (initialSpan) initialSpan.style.display = 'flex';
            }
        });
        
    } catch (error) {
        console.error('Error loading conversations:', error);
    }
}

async function loadFollowersForMessaging() {
    try {
        const response = await fetch(`${API_URL}/messages/followers`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (!response.ok) {
            const errorData = await response.json();
            console.error('Server error:', errorData);
            throw new Error(errorData.error || 'Failed to load followers');
        }
        
        const followers = await response.json();
        
        if (!Array.isArray(followers)) {
            console.error('Followers is not an array:', followers);
            document.getElementById('followersList').innerHTML = '<div class="loading">Error loading followers</div>';
            return;
        }
        
        const container = document.getElementById('followersList');
        if (followers.length === 0) {
            container.innerHTML = '<div class="loading">No followers yet. Share your profile to get followers!</div>';
            return;
        }
        
        container.innerHTML = followers.map(follower => `
            <div class="follower-item" data-user-id="${follower.id}" data-username="${follower.username}" onclick="openChat(${follower.id}, '${escapeHtml(follower.username)}')">
                <div class="avatar-small" id="followerAvatar-${follower.id}">
                    <img src="${follower.profile_pic ? `http://localhost:8080/uploads/profile_pics/${follower.profile_pic}` : ''}" 
                         onerror="this.style.display='none'">
                    <span class="avatar-initial">${(follower.full_name || follower.username).charAt(0).toUpperCase()}</span>
                </div>
                <div class="follower-info">
                    <div class="follower-name"><strong>${escapeHtml(follower.full_name || follower.username)}</strong></div>
                    <div class="follower-username">@${follower.username}</div>
                    ${follower.bio ? `<div class="follower-bio">${escapeHtml(follower.bio.substring(0, 60))}</div>` : ''}
                </div>
                <div class="conversation-meta">
                    <div class="online-dot ${onlineUserIds.has(follower.id) ? 'online' : ''}" style="display: ${onlineUserIds.has(follower.id) ? 'block' : 'none'}"></div>
                    <i class="fas fa-comment-dots message-icon"></i>
                </div>
            </div>
        `).join('');
        
        // Initialize avatars
        followers.forEach(follower => {
            const avatarDiv = document.getElementById(`followerAvatar-${follower.id}`);
            if (avatarDiv) {
                const img = avatarDiv?.querySelector('img');
                const initialSpan = avatarDiv?.querySelector('.avatar-initial');
                if (img && img.src && !img.src.includes('null') && img.src !== 'http://localhost:8080/uploads/profile_pics/') {
                    img.style.display = 'block';
                    if (initialSpan) initialSpan.style.display = 'none';
                } else {
                    if (img) img.style.display = 'none';
                    if (initialSpan) initialSpan.style.display = 'flex';
                }
            }
        });
        
    } catch (error) {
        console.error('Error loading followers:', error);
        document.getElementById('followersList').innerHTML = '<div class="loading">Error loading followers</div>';
    }
}

// Open chat with any user (not just followers)
async function openChat(userId, username) {
    // First get user details to display properly
    try {
        const userResponse = await fetch(`${API_URL}/users/${username}`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const userDetails = await userResponse.json();
        
        currentChatUser = { 
            id: userId, 
            username: username,
            full_name: userDetails.full_name,
            profile_pic: userDetails.profile_pic
        };
        
        document.getElementById('emptyChat').style.display = 'none';
        document.getElementById('chatArea').style.display = 'flex';
        
        const isOnline = onlineUserIds.has(userId);
        document.getElementById('chatHeader').innerHTML = `
            <div class="chat-header-info" onclick="window.parent.loadProfile('${username}')">
                <div class="avatar-small" id="chatAvatar">
                    ${currentChatUser.profile_pic ? 
                        `<img src="http://localhost:8080/uploads/profile_pics/${currentChatUser.profile_pic}" style="width:100%;height:100%;border-radius:50%;object-fit:cover">` :
                        `<span class="avatar-initial" style="display: flex; font-size: 18px;">${(currentChatUser.full_name || username).charAt(0).toUpperCase()}</span>`
                    }
                </div>
                <div>
                    <div><strong>${escapeHtml(currentChatUser.full_name || username)}</strong></div>
                    <div class="online-status ${isOnline ? 'online' : ''}" id="chatOnlineStatus">
                        ${isOnline ? '● Online' : '○ Offline'}
                    </div>
                </div>
            </div>
            <button class="close-chat-btn" onclick="closeChat()">
                <i class="fas fa-times"></i>
            </button>
        `;
        
        clearMediaPreview();
        await loadMessages(userId);
        
        // Switch to chats tab
        document.querySelector('.tab-btn[data-tab="chats"]').click();
        
    } catch (error) {
        console.error('Error opening chat:', error);
    }
}

// Start new chat (for non-followers)
window.startNewChat = async (userId, username, fullName) => {
    const isOnline = onlineUserIds.has(userId);
    
    currentChatUser = { 
        id: userId, 
        username: username,
        full_name: fullName
    };
    
    document.getElementById('emptyChat').style.display = 'none';
    document.getElementById('chatArea').style.display = 'flex';
    
    document.getElementById('chatHeader').innerHTML = `
        <div class="chat-header-info" onclick="window.parent.loadProfile('${username}')">
            <div class="avatar-small" id="chatAvatar">
                <span class="avatar-initial" style="display: flex; font-size: 18px;">${fullName.charAt(0).toUpperCase()}</span>
            </div>
            <div>
                <div><strong>${escapeHtml(fullName)}</strong></div>
                <div class="online-status ${isOnline ? 'online' : ''}" id="chatOnlineStatus">
                    ${isOnline ? '● Online' : '○ Offline'}
                </div>
            </div>
        </div>
        <button class="close-chat-btn" onclick="closeChat()">
            <i class="fas fa-times"></i>
        </button>
    `;
    
    // Try to fetch profile picture
    try {
        const userResponse = await fetch(`${API_URL}/users/${username}`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const userDetails = await userResponse.json();
        if (userDetails.profile_pic) {
            const avatarDiv = document.getElementById('chatAvatar');
            avatarDiv.innerHTML = `<img src="http://localhost:8080/uploads/profile_pics/${userDetails.profile_pic}" style="width:100%;height:100%;border-radius:50%;object-fit:cover">`;
            currentChatUser.profile_pic = userDetails.profile_pic;
            currentChatUser.full_name = userDetails.full_name || fullName;
        }
    } catch(e) {}
    
    clearMediaPreview();
    await loadMessages(userId);
    
    // Switch to chats tab
    document.querySelector('.tab-btn[data-tab="chats"]').click();
};

function closeChat() {
    currentChatUser = null;
    document.getElementById('chatArea').style.display = 'none';
    document.getElementById('emptyChat').style.display = 'flex';
}

async function loadMessages(userId) {
    try {
        const response = await fetch(`${API_URL}/messages/${userId}`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const messages = await response.json();
        
        const container = document.getElementById('chatMessages');
        container.innerHTML = '';
        
        messages.forEach(msg => {
            appendMessage(msg);
        });
        
        container.scrollTop = container.scrollHeight;
        
        // Notify that messages are read
        if (socket) {
            socket.emit('mark-read', { senderId: userId });
        }
        
    } catch (error) {
        console.error('Error loading messages:', error);
    }
}

function appendMessage(msg) {
    const container = document.getElementById('chatMessages');
    const isSent = msg.sender_id === currentUser.id;
    
    let mediaHtml = '';
    if (msg.media_url) {
        if (msg.media_type === 'image') {
            mediaHtml = `<div class="message-media">
                            <img src="http://localhost:8080/uploads/messages/${msg.media_url}" 
                                 class="message-image" 
                                 onclick="openMediaFullscreen(this.src)"
                                 alt="Image">
                         </div>`;
        } else if (msg.media_type === 'video') {
            mediaHtml = `<div class="message-media">
                            <video src="http://localhost:8080/uploads/messages/${msg.media_url}" 
                                   controls 
                                   class="message-video"></video>
                         </div>`;
        }
    }
    
    const messageDiv = document.createElement('div');
    messageDiv.className = `message-bubble ${isSent ? 'sent' : 'received'}`;
    messageDiv.innerHTML = `
        <div class="message-content">
            ${msg.content ? `<div class="message-text">${escapeHtml(msg.content)}</div>` : ''}
            ${mediaHtml}
            <div class="message-time">${new Date(msg.created_at).toLocaleTimeString()}</div>
        </div>
    `;
    
    container.appendChild(messageDiv);
    container.scrollTop = container.scrollHeight;
}

// Handle typing indicator
document.getElementById('messageInput')?.addEventListener('input', (e) => {
    if (!currentChatUser || !socket) return;
    
    socket.emit('typing', {
        receiverId: currentChatUser.id,
        isTyping: true
    });
    
    clearTimeout(typingTimeout);
    typingTimeout = setTimeout(() => {
        socket.emit('typing', {
            receiverId: currentChatUser.id,
            isTyping: false
        });
    }, 1000);
});

// Handle media file selection
document.getElementById('messageMedia')?.addEventListener('change', function(e) {
    const file = e.target.files[0];
    if (file) {
        pendingMediaFile = file;
        showMediaPreview(file);
    }
});

function showMediaPreview(file) {
    const previewContainer = document.getElementById('messageMediaPreview');
    const previewContent = document.getElementById('previewContent');
    const url = URL.createObjectURL(file);
    
    if (file.type.startsWith('image/')) {
        previewContent.innerHTML = `<img src="${url}" alt="Preview" class="preview-image">`;
    } else if (file.type.startsWith('video/')) {
        previewContent.innerHTML = `<video src="${url}" controls class="preview-video"></video>`;
    }
    
    previewContainer.style.display = 'block';
}

function clearMediaPreview() {
    pendingMediaFile = null;
    const previewContainer = document.getElementById('messageMediaPreview');
    const previewContent = document.getElementById('previewContent');
    const mediaInput = document.getElementById('messageMedia');
    
    previewContent.innerHTML = '';
    previewContainer.style.display = 'none';
    if (mediaInput) mediaInput.value = '';
}

// Send message
document.getElementById('sendMessageBtn').addEventListener('click', async () => {
    if (!currentChatUser) return;
    
    const content = document.getElementById('messageInput').value;
    if (!content.trim() && !pendingMediaFile) return;
    
    const formData = new FormData();
    formData.append('receiver_id', currentChatUser.id);
    if (content.trim()) formData.append('content', content);
    if (pendingMediaFile) formData.append('media', pendingMediaFile);
    
    try {
        const response = await fetch(`${API_URL}/messages`, {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${token}` },
            body: formData
        });
        
        if (response.ok) {
            const data = await response.json();
            document.getElementById('messageInput').value = '';
            clearMediaPreview();
            
            if (data.message_data) {
                appendMessage(data.message_data);
            }
            loadConversations();
            
            // Clear typing indicator
            if (socket && currentChatUser) {
                socket.emit('typing', {
                    receiverId: currentChatUser.id,
                    isTyping: false
                });
            }
        } else {
            const error = await response.json();
            alert(error.error || 'Failed to send message');
        }
    } catch (error) {
        console.error('Error sending message:', error);
        alert('Failed to send message');
    }
});

// Send message on Enter key
document.getElementById('messageInput')?.addEventListener('keypress', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        document.getElementById('sendMessageBtn').click();
    }
});

// Fullscreen media viewer
window.openMediaFullscreen = (src) => {
    let modal = document.getElementById('fullscreenMediaModal');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'fullscreenMediaModal';
        modal.className = 'fullscreen-modal';
        modal.innerHTML = `
            <div class="fullscreen-modal-content">
                <span class="fullscreen-close">&times;</span>
                <img id="fullscreenImage" src="" style="display: none; max-width: 90%; max-height: 90%;">
                <video id="fullscreenVideo" controls style="display: none; max-width: 90%; max-height: 90%;"></video>
            </div>
        `;
        document.body.appendChild(modal);
        
        modal.querySelector('.fullscreen-close').onclick = () => {
            modal.style.display = 'none';
        };
        modal.onclick = (e) => {
            if (e.target === modal) modal.style.display = 'none';
        };
    }
    
    const img = document.getElementById('fullscreenImage');
    const video = document.getElementById('fullscreenVideo');
    
    img.style.display = 'none';
    video.style.display = 'none';
    
    if (src.match(/\.(jpg|jpeg|png|gif|webp)$/i)) {
        img.src = src;
        img.style.display = 'block';
    } else {
        video.src = src;
        video.style.display = 'block';
        video.load();
    }
    
    modal.style.display = 'flex';
};

function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Initialize
initSocket();
loadConversations();
loadFollowersForMessaging();