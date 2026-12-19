document.addEventListener('DOMContentLoaded', function() {
    
    const bannerCount = 3; 
    
    
    const randomBannerNumber = Math.floor(Math.random() * bannerCount) + 1;
    
    
    const bannerPath = `imgs/banners/${randomBannerNumber}.png`; 
    
    
    const bannerElement = document.querySelector('img.banner');
    if (bannerElement) {
        bannerElement.src = bannerPath;
        
        bannerElement.alt = `Promotional Banner ${randomBannerNumber}`;
    }
});