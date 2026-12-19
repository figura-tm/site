class ImageSlider {
    constructor() {
        this.slides = document.querySelectorAll('.screen');
        this.indicators = document.querySelectorAll('.indicator');
        this.currentIndex = 0;
        this.animationDuration = 800; 
        
        this.init();
    }
    
    init() {
        
        this.slides[0].classList.add('active');
        
        
        document.querySelector('.left-arrow').addEventListener('click', () => this.prev());
        document.querySelector('.right-arrow').addEventListener('click', () => this.next());
        
        
        this.indicators.forEach(indicator => {
            indicator.addEventListener('click', () => {
                const index = parseInt(indicator.dataset.index);
                this.goTo(index);
            });
        });
        
        
        this.startAutoSlide();
        
        
        document.querySelector('.screens-container').addEventListener('mouseenter', () => {
            this.stopAutoSlide();
        });
        
        document.querySelector('.screens-container').addEventListener('mouseleave', () => {
            this.startAutoSlide();
        });
    }
    
    goTo(index) {
        if (index === this.currentIndex) return;
        
        const currentSlide = this.slides[this.currentIndex];
        const nextSlide = this.slides[index];
        
        
        currentSlide.classList.remove('active');
        nextSlide.classList.add('active');
        
        
        this.currentIndex = index;
        
        
        this.updateIndicators();
    }
    
    updateIndicators() {
        this.indicators.forEach((indicator, i) => {
            indicator.classList.toggle('active', i === this.currentIndex);
        });
    }
    
    next() {
        const nextIndex = (this.currentIndex + 1) % this.slides.length;
        this.goTo(nextIndex);
    }
    
    prev() {
        const prevIndex = (this.currentIndex - 1 + this.slides.length) % this.slides.length;
        this.goTo(prevIndex);
    }
    
    startAutoSlide() {
        this.stopAutoSlide();
        this.autoSlideInterval = setInterval(() => this.next(), 5000);
    }
    
    stopAutoSlide() {
        if (this.autoSlideInterval) {
            clearInterval(this.autoSlideInterval);
        }
    }
}


document.addEventListener('DOMContentLoaded', () => {
    new ImageSlider();
});