
document.addEventListener('DOMContentLoaded', () => {
    if (typeof initHeaderScroll === 'function') initHeaderScroll();
    if (typeof initAnimations === 'function') initAnimations();
    if (typeof loadComponents === 'function') loadComponents();
});


if (typeof initPreloader === 'function') initPreloader();
