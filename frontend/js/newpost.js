const API_URL = 'http://localhost:8080/api';
const token = localStorage.getItem('token');
const currentUser = JSON.parse(localStorage.getItem('user') || '{}');

// Set current user initial
document.getElementById('currentUserInitial').textContent = 
    (currentUser.full_name || currentUser.username).charAt(0).toUpperCase();

// Create Post
document.getElementById('createPostBtn').addEventListener('click', async () => {
    const caption = document.getElementById('postCaption').value;
    const mediaFile = document.getElementById('postMedia').files[0];
    
    if (!mediaFile) {
        alert('Please select a photo or video');
        return;
    }
    
    const formData = new FormData();
    formData.append('caption', caption);
    formData.append('media', mediaFile);
    
    try {
        const response = await fetch(`${API_URL}/posts`, {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${token}` },
            body: formData
        });
        
        const data = await response.json();
        
        if (response.ok) {
            alert('Post created successfully!');
            resetNewPostForm();
            // Redirect to feed
            window.parent.document.querySelector('.nav-item[data-page="feed"]').click();
        } else {
            alert(data.error || 'Failed to create post');
        }
    } catch (error) {
        console.error('Error creating post:', error);
        alert('Failed to create post');
    }
});

// Cancel Post
document.getElementById('cancelPostBtn').addEventListener('click', () => {
    resetNewPostForm();
    window.parent.document.querySelector('.nav-item[data-page="feed"]').click();
});

function resetNewPostForm() {
    document.getElementById('postCaption').value = '';
    document.getElementById('postMedia').value = '';
    document.getElementById('fileName').textContent = 'No file chosen';
    document.getElementById('mediaPreviewContainer').style.display = 'none';
    document.getElementById('mediaPreview').innerHTML = '';
}

// Media preview
document.getElementById('postMedia').addEventListener('change', function(e) {
    const file = e.target.files[0];
    if (file) {
        document.getElementById('fileName').textContent = file.name;
        const previewContainer = document.getElementById('mediaPreview');
        const url = URL.createObjectURL(file);
        
        if (file.type.startsWith('image/')) {
            previewContainer.innerHTML = `<img src="${url}" alt="Preview">`;
        } else if (file.type.startsWith('video/')) {
            previewContainer.innerHTML = `<video src="${url}" controls></video>`;
        }
        
        document.getElementById('mediaPreviewContainer').style.display = 'block';
    } else {
        document.getElementById('fileName').textContent = 'No file chosen';
        document.getElementById('mediaPreviewContainer').style.display = 'none';
    }
});