import { formatNewsCardDate } from './news-data.js';

const activeGalleryCleanups = new Set();

export function renderNewsPost(article, container, { showSource = true } = {}) {
  activeGalleryCleanups.forEach(cleanup => cleanup(false));
  activeGalleryCleanups.clear();
  container.querySelectorAll('video').forEach(video => video.pause());
  container.replaceChildren();

  const cover = document.createElement('div');
  cover.className = 'update-modal-cover';
  const coverImage = document.createElement('img');
  coverImage.className = 'update-modal-image';
  coverImage.alt = '';
  coverImage.setAttribute('aria-hidden', 'true');
  setImageSource(coverImage, article.image);
  cover.appendChild(coverImage);

  const overlay = document.createElement('div');
  overlay.className = 'update-modal-title-overlay';
  const title = document.createElement('h2');
  title.className = 'update-modal-title';
  title.id = 'update-modal-title';
  title.textContent = article.title;
  overlay.appendChild(title);
  if (showSource) {
    const source = document.createElement('div');
    source.className = 'update-modal-source';
    source.textContent = article.source || article.gameName || '';
    overlay.appendChild(source);
  }
  const date = document.createElement('div');
  date.className = 'update-modal-date';
  date.textContent = formatNewsCardDate(article);
  overlay.appendChild(date);
  cover.appendChild(overlay);
  container.appendChild(cover);

  (article.blocks || []).forEach(block => renderBlock(
    block,
    article.gameId,
    article.title,
    article.gameName,
    container
  ));
}

function renderBlock(block, gameId, title, gameName, container) {
  if (!block || typeof block !== 'object') return;

  const wrapper = document.createElement('div');
  wrapper.className = `update-block update-${block.type}`;

  if (block.type === 'imgs' && Array.isArray(block.content)) {
    const images = block.mediaUrls
      ? block.content
      : block.content.map(file => `assets/pages/games/${gameId}/news/${file}`);
    renderImageGallery(images, title, container);
    return;
  }

  if (block.type === 'video' && typeof block.content === 'string') {
    const videoUrl = getBlockMediaUrl(block.content, block.mediaUrls, gameId);
    if (!videoUrl) return;
    renderVideo(block, videoUrl, gameId, title, gameName, wrapper);
    container.appendChild(wrapper);
    return;
  }

  if (block.type === 'list' && (Array.isArray(block.content) || Array.isArray(block.htmlItems))) {
    const list = document.createElement(block.ordered ? 'ol' : 'ul');
    const items = block.htmlItems || block.content;
    items.forEach(item => {
      const listItem = document.createElement('li');
      if (Array.isArray(block.htmlItems)) listItem.innerHTML = item;
      else appendFormattedText(listItem, String(item));
      list.appendChild(listItem);
    });
    wrapper.appendChild(list);
  } else if (block.type === 'quote' && typeof block.content === 'string') {
    const quote = document.createElement('blockquote');
    appendFormattedText(quote, block.content);
    wrapper.appendChild(quote);
  } else if (block.type === 'divider') {
    wrapper.appendChild(document.createElement('hr'));
  } else if (block.type === 'link' && typeof block.content === 'string') {
    const url = getSafeLinkUrl(block.content);
    if (!url) return;
    const link = document.createElement('a');
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = typeof block.label === 'string' && block.label.trim()
      ? block.label
      : block.content;
    wrapper.appendChild(link);
  } else if (['text', 'lable', 'title'].includes(block.type) &&
      (typeof block.content === 'string' || typeof block.htmlContent === 'string')) {
    const element = document.createElement(block.type === 'text' ? 'p' : block.type === 'title' ? 'h2' : 'h4');
    if (typeof block.htmlContent === 'string') element.innerHTML = block.htmlContent;
    else if (block.type === 'text') appendFormattedText(element, block.content);
    else element.textContent = block.content;
    wrapper.appendChild(element);
  } else {
    return;
  }

  container.appendChild(wrapper);
}

function renderImageGallery(images, title, container) {
  const safeImages = images.map(getSafeMediaUrl).filter(Boolean);
  if (safeImages.length === 0) return;

  const block = document.createElement('div');
  block.className = 'update-block update-imgs';
  const gallery = document.createElement('div');
  gallery.className = 'screenshots-section full-width news-image-gallery';
  const sliderContainer = document.createElement('div');
  sliderContainer.className = 'screenshots-slider-container full';
  const slider = document.createElement('div');
  slider.className = 'screenshots-slider';
  const canOpenLightbox = safeImages.length > 1;
  const lightbox = canOpenLightbox ? createImageLightbox(safeImages, title) : null;
  const previous = createGalleryButton('slider-btn prev-btn', 'Предыдущее изображение', 'fa-caret-left');
  const next = createGalleryButton('slider-btn next-btn', 'Следующее изображение', 'fa-caret-right');

  safeImages.forEach((src, index) => {
    const item = document.createElement('div');
    item.className = 'screenshot-item';
    item.classList.toggle('is-static', !canOpenLightbox);

    const image = document.createElement('img');
    image.alt = `${title} — изображение ${index + 1}`;
    image.loading = 'lazy';
    setImageSource(image, src);
    item.appendChild(image);

    if (canOpenLightbox) {
      item.setAttribute('role', 'button');
      item.setAttribute('tabindex', '0');
      item.setAttribute('aria-label', `Открыть изображение ${index + 1} из ${safeImages.length}`);
      item.addEventListener('click', () => lightbox.open(index, item));
      item.addEventListener('keydown', event => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          lightbox.open(index, item);
        }
      });
    }

    slider.appendChild(item);
  });

  const updateSliderButtons = () => {
    const fits = slider.scrollWidth <= slider.clientWidth + 1;
    slider.classList.toggle('is-centered', fits);
    previous.disabled = slider.scrollLeft <= 0;
    next.disabled = slider.scrollLeft + slider.clientWidth >= slider.scrollWidth - 1;
  };

  previous.addEventListener('click', () => {
    slider.scrollTo({ left: slider.scrollLeft - slider.clientWidth * 0.85, behavior: 'smooth' });
  });
  next.addEventListener('click', () => {
    slider.scrollTo({ left: slider.scrollLeft + slider.clientWidth * 0.85, behavior: 'smooth' });
  });
  slider.addEventListener('scroll', updateSliderButtons);
  const cleanupSlider = () => {
    window.removeEventListener('resize', updateSliderButtons);
    activeGalleryCleanups.delete(cleanupSlider);
  };
  window.addEventListener('resize', updateSliderButtons);
  activeGalleryCleanups.add(cleanupSlider);

  if (safeImages.length < 2) {
    previous.style.display = 'none';
    next.style.display = 'none';
  }

  sliderContainer.append(previous, slider, next);
  if (canOpenLightbox) {
    const tapHint = document.createElement('div');
    tapHint.className = 'mobile-tap-hint';
    tapHint.setAttribute('aria-hidden', 'true');
    const hintIcon = document.createElement('i');
    hintIcon.className = 'fa-solid fa-hand-pointer';
    tapHint.appendChild(hintIcon);
    sliderContainer.appendChild(tapHint);
  }

  gallery.appendChild(sliderContainer);
  block.appendChild(gallery);
  container.appendChild(block);
  updateSliderButtons();
  requestAnimationFrame(updateSliderButtons);
}

function createGalleryButton(className, label, icon) {
  const button = document.createElement('button');
  button.className = className;
  button.type = 'button';
  button.setAttribute('aria-label', label);
  const iconElement = document.createElement('i');
  iconElement.className = `fa-solid ${icon}`;
  iconElement.setAttribute('aria-hidden', 'true');
  button.appendChild(iconElement);
  return button;
}

function createImageLightbox(images, title) {
  const modal = document.createElement('div');
  modal.className = 'modal no-select news-gallery-lightbox';
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  modal.setAttribute('aria-label', `${title} — изображения`);

  const closeButton = document.createElement('button');
  closeButton.className = 'modal-close';
  closeButton.type = 'button';
  closeButton.setAttribute('aria-label', 'Закрыть галерею');
  closeButton.textContent = '×';

  const image = document.createElement('img');
  image.className = 'modal-content';
  image.alt = '';

  const previous = createGalleryButton('modal-nav prev-modal', 'Предыдущее изображение', 'fa-caret-left');
  const next = createGalleryButton('modal-nav next-modal', 'Следующее изображение', 'fa-caret-right');
  const counter = document.createElement('div');
  counter.className = 'modal-counter';
  const thumbnailsContainer = document.createElement('div');
  thumbnailsContainer.className = 'modal-thumbnails-container';
  const thumbnails = document.createElement('div');
  thumbnails.className = 'modal-thumbnails-slider';

  const thumbnailItems = images.map((src, index) => {
    const item = document.createElement('div');
    item.className = 'modal-screenshot-item';
    item.setAttribute('role', 'button');
    item.setAttribute('tabindex', '0');
    item.setAttribute('aria-label', `Показать изображение ${index + 1}`);
    const thumbnail = document.createElement('img');
    thumbnail.alt = `Миниатюра ${index + 1}`;
    thumbnail.loading = 'lazy';
    setImageSource(thumbnail, src);
    item.appendChild(thumbnail);
    item.addEventListener('click', () => showImage(index));
    item.addEventListener('keydown', event => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        showImage(index);
      }
    });
    thumbnails.appendChild(item);
    return item;
  });

  thumbnailsContainer.appendChild(thumbnails);
  modal.append(closeButton, previous, image, next, counter, thumbnailsContainer);
  document.body.appendChild(modal);

  let currentIndex = 0;
  let trigger = null;
  let closeTimer = null;
  let touchStartX = 0;
  const updateImage = () => {
    image.style.opacity = '0';
    image.src = images[currentIndex];
    image.alt = `${title} — изображение ${currentIndex + 1} из ${images.length}`;
    image.onload = () => {
      image.style.opacity = '1';
    };
    if (image.complete) image.style.opacity = '1';
    counter.textContent = `${currentIndex + 1} / ${images.length}`;
    thumbnailItems.forEach((item, index) => {
      const active = index === currentIndex;
      item.classList.toggle('active', active);
      item.setAttribute('aria-current', active ? 'true' : 'false');
    });
    const activeThumbnail = thumbnailItems[currentIndex];
    if (activeThumbnail) {
      const thumbnailsRect = thumbnails.getBoundingClientRect();
      const thumbnailRect = activeThumbnail.getBoundingClientRect();
      const centeredScrollLeft = thumbnails.scrollLeft +
        thumbnailRect.left + thumbnailRect.width / 2 -
        (thumbnailsRect.left + thumbnailsRect.width / 2);
      const maxScrollLeft = thumbnails.scrollWidth - thumbnails.clientWidth;
      thumbnails.scrollTo({
        left: Math.min(Math.max(centeredScrollLeft, 0), maxScrollLeft),
        behavior: 'smooth'
      });
    }
  };
  const showImage = index => {
    currentIndex = (index + images.length) % images.length;
    updateImage();
  };
  const finishClose = () => {
    modal.style.display = 'none';
    modal.classList.remove('closing');
    closeTimer = null;
    if (trigger?.isConnected) trigger.focus({ preventScroll: true });
    trigger = null;
  };
  const close = () => {
    if (!modal.classList.contains('opening')) return;
    modal.classList.remove('opening');
    modal.classList.add('closing');
    closeTimer = setTimeout(finishClose, 300);
  };
  const onKeyDown = event => {
    if (!modal.classList.contains('opening')) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopImmediatePropagation();
      close();
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      event.stopImmediatePropagation();
      showImage(currentIndex + (event.key === 'ArrowRight' ? 1 : -1));
    }
  };
  const dispose = () => {
    if (closeTimer) clearTimeout(closeTimer);
    window.removeEventListener('keydown', onKeyDown, true);
    modal.remove();
    activeGalleryCleanups.delete(dispose);
  };

  previous.addEventListener('click', () => showImage(currentIndex - 1));
  next.addEventListener('click', () => showImage(currentIndex + 1));
  closeButton.addEventListener('click', close);
  modal.addEventListener('click', event => {
    if (event.target === modal) close();
  });
  image.addEventListener('touchstart', event => {
    touchStartX = event.touches[0].clientX;
  }, { passive: true });
  image.addEventListener('touchend', event => {
    const difference = touchStartX - event.changedTouches[0].clientX;
    if (Math.abs(difference) > 50) showImage(currentIndex + (difference > 0 ? 1 : -1));
  }, { passive: true });
  window.addEventListener('keydown', onKeyDown, true);
  if (images.length < 2) {
    previous.style.display = 'none';
    next.style.display = 'none';
  }
  activeGalleryCleanups.add(dispose);

  return {
    open(index, source) {
      if (closeTimer) clearTimeout(closeTimer);
      trigger = source;
      showImage(index);
      modal.classList.remove('closing');
      modal.style.display = 'flex';
      modal.classList.add('opening');
      closeButton.focus({ preventScroll: true });
    }
  };
}

function renderVideo(block, videoUrl, gameId, title, gameName, wrapper) {
  const player = document.createElement('div');
  player.className = 'news-video-player';
  const launch = document.createElement('button');
  launch.className = 'news-video-launch';
  launch.type = 'button';
  launch.setAttribute('aria-label', `Воспроизвести видео: ${title}`);
  const preview = document.createElement('video');
  preview.className = 'news-video-preview';
  preview.preload = 'metadata';
  preview.muted = true;
  preview.playsInline = true;
  const posterUrl = getBlockMediaUrl(block.poster, block.mediaUrls, gameId);
  if (posterUrl) preview.poster = posterUrl;
  preview.setAttribute('aria-hidden', 'true');
  preview.tabIndex = -1;
  preview.addEventListener('loadedmetadata', () => {
    if (!Number.isFinite(preview.duration) || preview.duration <= 0) return;
    const middleStart = preview.duration * 0.4;
    const middleEnd = preview.duration * 0.6;
    preview.currentTime = middleStart + Math.random() * (middleEnd - middleStart);
  }, { once: true });
  preview.addEventListener('seeked', () => {
    preview.classList.add('is-ready');
  }, { once: true });
  preview.addEventListener('error', () => {
    console.error(`Не удалось загрузить кадр предпросмотра видео: ${videoUrl}`, preview.error);
  }, { once: true });
  preview.src = videoUrl;
  launch.appendChild(preview);

  const playIcon = document.createElement('span');
  playIcon.className = 'news-video-play-icon';
  const icon = document.createElement('i');
  icon.className = 'fa-solid fa-play';
  icon.setAttribute('aria-hidden', 'true');
  playIcon.appendChild(icon);
  launch.appendChild(playIcon);
  launch.addEventListener('click', () => {
    const videoPlayer = window.videoPlayer;
    if (!videoPlayer) {
      console.error('Видеоплеер новостей ещё не загружен.');
      return;
    }
    videoPlayer.ready.then(playerInstance => {
      playerInstance.play(videoUrl, posterUrl || '', title, gameId, false, gameName || '');
    }).catch(error => {
      console.error('Не удалось открыть видео в общем видеоплеере:', error);
    });
  });
  player.appendChild(launch);
  wrapper.appendChild(player);

  if (typeof block.caption === 'string' && block.caption.trim()) {
    const caption = document.createElement('p');
    caption.className = 'update-video-caption';
    appendFormattedText(caption, block.caption);
    wrapper.appendChild(caption);
  }

}

function appendFormattedText(element, value) {
  const pattern = /\*\*!\[([\s\S]+?),\s*(https?:\/\/[^\s\]]+)\]\*\*|!\[([\s\S]+?),\s*(https?:\/\/[^\s\]]+)\]|\*\*([\s\S]+?)\*\*|\*([^*\n]+)\*|(https?:\/\/[^\s]+)/g;
  let cursor = 0;
  let match;

  while ((match = pattern.exec(value)) !== null) {
    element.appendChild(document.createTextNode(value.slice(cursor, match.index)));
    if (match[1]) {
      appendLinkOrText(element, match[2], match[1]);
    } else if (match[3]) {
      appendLinkOrText(element, match[4], match[3]);
    } else if (match[5]) {
      const strong = document.createElement('strong');
      strong.textContent = match[5];
      element.appendChild(strong);
    } else if (match[6]) {
      const emphasis = document.createElement('em');
      emphasis.textContent = match[6];
      element.appendChild(emphasis);
    } else if (match[7]) {
      appendLinkOrText(element, match[7], match[7]);
    }
    cursor = pattern.lastIndex;
  }
  element.appendChild(document.createTextNode(value.slice(cursor)));
}

function appendLinkOrText(element, urlValue, label) {
  const url = getSafeLinkUrl(urlValue);
  if (!url) {
    element.appendChild(document.createTextNode(label));
    return;
  }
  const link = document.createElement('a');
  link.href = url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.textContent = label;
  element.appendChild(link);
}

function getBlockMediaUrl(value, external, gameId) {
  if (external) return getSafeMediaUrl(value);
  if (typeof value !== 'string' || !gameId) return null;
  return getSafeMediaUrl(`assets/pages/games/${gameId}/news/${value}`);
}

function setImageSource(image, value) {
  image.src = getSafeMediaUrl(value) || 'assets/images/default_cover.png';
  image.addEventListener('error', () => {
    image.src = 'assets/images/default_cover.png';
  }, { once: true });
}

function getSafeMediaUrl(value) {
  if (typeof value !== 'string' || !value) return null;
  try {
    const url = new URL(value, window.location.href);
    if (url.origin === window.location.origin || url.protocol === 'https:') return url.href;
  } catch {
    return null;
  }
  return null;
}

function getSafeLinkUrl(value) {
  if (typeof value !== 'string' || !value) return null;
  try {
    const url = new URL(value, window.location.href);
    if (url.origin === window.location.origin || url.protocol === 'https:' || url.protocol === 'http:') {
      return url.href;
    }
  } catch {
    return null;
  }
  return null;
}

