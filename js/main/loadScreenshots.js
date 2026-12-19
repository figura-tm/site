document.addEventListener('DOMContentLoaded', async () => {
  const urlParams = new URLSearchParams(window.location.search);
  const id = urlParams.get('id');

  if (!id) return;

  const slider = document.getElementById('screenshots-slider');
  const prevBtn = document.getElementById('prev-screenshot');
  const nextBtn = document.getElementById('next-screenshot');
  const modal = document.getElementById('screenshot-modal');
  const modalImg = document.getElementById('modal-img');
  const modalClose = document.getElementById('modal-close');
  const modalSlider = document.getElementById('modal-screenshots-slider');
  const prevModalBtn = document.getElementById('prev-modal');
  const nextModalBtn = document.getElementById('next-modal');
  const screenshotsSection = document.getElementById('screenshots-section');
  const counter = document.getElementById('modal-counter');
  const maxRandomGameScreenshots = 10;

  if (!slider || !modal || !modalImg || !modalClose || !modalSlider) return;

  let currentModalIndex = 0;
  let screenshots = [];
  let modalTrigger = null;

  const isGamePage = window.location.pathname.includes('game-single');

  try {
    const response = await fetch('json/games.json');
    if (!response.ok) throw new Error(`Failed: ${response.status}`);

    const data = await response.json();
    const projects = data.projects || {};

    if (isGamePage) {
      const game = projects[id];
      if (!game || !Array.isArray(game.screens)) {
        screenshotsSection.style.display = 'none';
        return;
      }

      screenshots = game.screens
        .filter(screen => typeof screen === 'string' && screen.trim())
        .map(screen => `assets/pages/games/${id}/screenshots/${screen}`);
    } else {
      const devsResponse = await fetch('json/devs.json');
      if (!devsResponse.ok) throw new Error(`Failed to load developers: ${devsResponse.status}`);
      const devs = await devsResponse.json();
      const configuredScreens = Array.isArray(devs[id]?.screens)
        ? devs[id].screens
          .filter(screen => typeof screen === 'string' && screen.trim())
          .map(screen => `assets/pages/devs/${id}/screenshots/${screen}`)
        : [];
      const configuredScreenSet = new Set(configuredScreens);
      const gameScreens = Object.entries(projects)
        .filter(([, game]) => Array.isArray(game.dev) && game.dev.includes(id))
        .flatMap(([gameId, game]) => (Array.isArray(game.screens) ? game.screens : [])
          .filter(screen => typeof screen === 'string' && screen.trim())
          .map(screen => `assets/pages/games/${gameId}/screenshots/${screen}`))
        .filter(screen => !configuredScreenSet.has(screen));

      const randomGameScreens = [...new Set(gameScreens)];
      for (let i = randomGameScreens.length - 1; i > 0; i--) {
        const randomIndex = Math.floor(Math.random() * (i + 1));
        [randomGameScreens[i], randomGameScreens[randomIndex]] = [randomGameScreens[randomIndex], randomGameScreens[i]];
      }
      screenshots = [...new Set(configuredScreens), ...randomGameScreens.slice(0, maxRandomGameScreenshots)];
    }

    if (screenshots.length === 0) {
      screenshotsSection.style.display = 'none';
      return;
    }

    slider.innerHTML = '';
    screenshots.forEach((src, index) => {
      const item = document.createElement('div');
      item.className = 'screenshot-item';
      item.setAttribute('role', 'button');
      item.setAttribute('tabindex', '0');
      item.setAttribute('aria-label', `РћС‚РєСЂС‹С‚СЊ СЃРєСЂРёРЅС€РѕС‚ ${index + 1} РёР· ${screenshots.length}`);
      item.innerHTML = `<img src="${src}" alt="РЎРєСЂРёРЅС€РѕС‚ РёРіСЂС‹" loading="lazy">`;
      item.addEventListener('click', () => openModal(src, item));
      item.addEventListener('keydown', event => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          openModal(src, item);
        }
      });
      slider.appendChild(item);
    });

    screenshotsSection.style.display = 'block';
    screenshotsSection.classList.remove('empty');

    const hideNav = screenshots.length <= 1;
    if (prevBtn) prevBtn.style.display = hideNav ? 'none' : '';
    if (nextBtn) nextBtn.style.display = hideNav ? 'none' : '';

    const scrollAmount = 380;

    const updateButtons = () => {
      const fits = slider.scrollWidth <= slider.clientWidth + 1;
      slider.classList.toggle('is-centered', fits);
      if (prevBtn) prevBtn.disabled = slider.scrollLeft === 0;
      if (nextBtn) nextBtn.disabled = slider.scrollLeft + slider.clientWidth >= slider.scrollWidth - 10;
    };

    nextBtn?.addEventListener('click', () => {
      slider.scrollTo({ left: slider.scrollLeft + scrollAmount, behavior: 'smooth' });
    });

    prevBtn?.addEventListener('click', () => {
      slider.scrollTo({ left: slider.scrollLeft - scrollAmount, behavior: 'smooth' });
    });

    slider.addEventListener('scroll', updateButtons);
    updateButtons();
    window.addEventListener('resize', updateButtons);

    const openModal = (src, trigger) => {
      currentModalIndex = screenshots.indexOf(src);
      if (currentModalIndex === -1) currentModalIndex = 0;
      modalTrigger = trigger || null;

      modalImg.src = screenshots[currentModalIndex];
      modalImg.alt = `РЎРєСЂРёРЅС€РѕС‚ ${currentModalIndex + 1} РёР· ${screenshots.length}`;
      lockBodyScroll();
      modal.classList.remove('closing');
      modal.classList.add('opening');
      modal.style.display = 'flex';
      modalClose.focus({ preventScroll: true });

      if (counter) counter.textContent = `${currentModalIndex + 1} / ${screenshots.length}`;

      const galleryKey = screenshots.join('\n');
      if (modalSlider.dataset.galleryKey !== galleryKey) {
        modalSlider.replaceChildren();
        modalSlider.dataset.galleryKey = galleryKey;

        screenshots.forEach((imgSrc, i) => {
          const item = document.createElement('div');
          item.className = 'modal-screenshot-item';
          item.setAttribute('role', 'button');
          item.setAttribute('tabindex', '0');
          item.setAttribute('aria-label', `РџРѕРєР°Р·Р°С‚СЊ СЃРєСЂРёРЅС€РѕС‚ ${i + 1}`);
          item.innerHTML = `<img src="${imgSrc}" alt="РџСЂРµРІСЊСЋ ${i + 1}" loading="lazy">`;

          item.addEventListener('click', (e) => {
            e.stopPropagation();
            if (i === currentModalIndex) return;
            currentModalIndex = i;
            updateModalImage();
          });

          item.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              if (i !== currentModalIndex) {
                currentModalIndex = i;
                updateModalImage();
              }
            }
          });

          modalSlider.appendChild(item);
        });
      }

      updateActiveThumbnail();
      scrollToActiveThumbnail();
    };

    const updateModalImage = () => {
      modalImg.style.opacity = 0;
      setTimeout(() => {
        modalImg.src = screenshots[currentModalIndex];
        modalImg.alt = `РЎРєСЂРёРЅС€РѕС‚ ${currentModalIndex + 1} РёР· ${screenshots.length}`;
        modalImg.onload = () => modalImg.style.opacity = 1;
        if (modalImg.complete) modalImg.style.opacity = 1;

        updateActiveThumbnail();
        scrollToActiveThumbnail();
        if (counter) counter.textContent = `${currentModalIndex + 1} / ${screenshots.length}`;
      }, 150);
    };

    const updateActiveThumbnail = () => {
      document.querySelectorAll('.modal-screenshot-item').forEach((item, i) => {
        item.classList.toggle('active', i === currentModalIndex);
        item.setAttribute('aria-current', i === currentModalIndex ? 'true' : 'false');
      });
    };

    const scrollToActiveThumbnail = () => {
      const items = modalSlider.querySelectorAll('.modal-screenshot-item');
      if (!items[currentModalIndex]) return;
      const activeItem = items[currentModalIndex];
      const containerRect = modalSlider.getBoundingClientRect();
      const itemRect = activeItem.getBoundingClientRect();
      const centeredScrollLeft = modalSlider.scrollLeft +
        itemRect.left + itemRect.width / 2 -
        (containerRect.left + containerRect.width / 2);
      const maxScrollLeft = modalSlider.scrollWidth - modalSlider.clientWidth;
      modalSlider.scrollTo({
        left: Math.min(Math.max(centeredScrollLeft, 0), maxScrollLeft),
        behavior: 'smooth'
      });
    };

    const closeModal = () => {
      modal.classList.remove('opening');
      modal.classList.add('closing');
      setTimeout(() => {
        if (modal.classList.contains('closing')) {
          modal.style.display = 'none';
          modal.classList.remove('closing');
          unlockBodyScroll();
          if (modalTrigger?.isConnected) modalTrigger.focus();
          modalTrigger = null;
        }
      }, 300);
    };

    prevModalBtn?.addEventListener('click', () => {
      currentModalIndex = (currentModalIndex - 1 + screenshots.length) % screenshots.length;
      updateModalImage();
    });

    nextModalBtn?.addEventListener('click', () => {
      currentModalIndex = (currentModalIndex + 1) % screenshots.length;
      updateModalImage();
    });

    modalClose.addEventListener('click', (e) => {
      e.stopPropagation();
      closeModal();
    });

    modalImg.addEventListener('click', (e) => e.stopPropagation());
    modalClose.addEventListener('click', (e) => e.stopPropagation());
    document.querySelectorAll('.modal-nav, .modal-screenshot-item').forEach(el => {
      el.addEventListener('click', (e) => e.stopPropagation());
    });

    modal.addEventListener('click', (e) => {
      if (e.target === modal) {
        closeModal();
      }
    });

    window.addEventListener('keydown', (e) => {
      if (modal.style.display !== 'flex') return;
      if (e.key === 'Escape') {
        closeModal();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        currentModalIndex = (currentModalIndex - 1 + screenshots.length) % screenshots.length;
        updateModalImage();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        currentModalIndex = (currentModalIndex + 1) % screenshots.length;
        updateModalImage();
      }
    });

    let startX = 0;

    modalImg.addEventListener('touchstart', (e) => {
      startX = e.touches[0].clientX;
    }, { passive: true });

    modalImg.addEventListener('touchend', (e) => {
      const endX = e.changedTouches[0].clientX;
      const diff = startX - endX;

      if (Math.abs(diff) > 50) {
        if (diff > 0) {
          currentModalIndex = (currentModalIndex + 1) % screenshots.length;
        } else {
          currentModalIndex = (currentModalIndex - 1 + screenshots.length) % screenshots.length;
        }
        updateModalImage();
      }
    }, { passive: true });

  } catch (error) {
    console.error('Error loading screenshots:', error);
    screenshotsSection.style.display = 'none';
  }
});


let _ss_lockY = 0;
function lockBodyScroll() {
  _ss_lockY = window.scrollY || window.pageYOffset;
  document.body.style.position = 'fixed';
  document.body.style.top = `-${_ss_lockY}px`;
  document.body.style.left = '0';
  document.body.style.right = '0';
  document.body.style.width = '100%';
}

function unlockBodyScroll() {
  document.body.style.position = '';
  document.body.style.top = '';
  document.body.style.left = '';
  document.body.style.right = '';
  document.body.style.width = '';
  window.scrollTo(0, _ss_lockY || 0);
}

