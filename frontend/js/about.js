// About page - Add interactive features
console.log('About page loaded');

// Add hover effect for social links
document.addEventListener('DOMContentLoaded', () => {
    const socialLinks = document.querySelectorAll('.social-link');
    
    socialLinks.forEach(link => {
        link.addEventListener('mouseenter', () => {
            console.log(`Hovering over: ${link.title}`);
        });
        
        link.addEventListener('click', (e) => {
            // Optional: Add analytics tracking
            console.log(`Clicked on ${link.title} link`);
        });
    });
    
    // Add welcome message
    console.log('Welcome to SocialConnect! Connect with us on social media.');
});