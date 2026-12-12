import { formatNewsCardDate } from './news-data.js';

export function renderNewsPost(article, container, { showSource = true } = {}) {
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
    container
  ));
}

function renderBlock(block, gameId, title, container) {
  if (!block || typeof block !== 'object') return;

  const wrapper = document.createElement('div');
  wrapper.className = `update-block update-${block.type}`;

  if (block.type === 'imgs' && Array.isArray(block.content)) {
    const images = block.mediaUrls
      ? block.content
      : block.content.map(file => `assets/pages/games/${gameId}/imgs/screens/${file}`);
    renderImageGallery(images, title, container);
    return;
  }

  if (block.type === 'video' && typeof block.content === 'string') {
    const videoUrl = getBlockMediaUrl(block.content, block.mediaUrls, gameId);
    if (!videoUrl) return;
    renderVideo(block, videoUrl, gameId, wrapper);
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
  gallery.className = 'update-gallery';
  const slider = document.createElement('div');
  slider.className = 'update-gallery-slider';
  const item = document.createElement('div');
  item.className = 'gallery-item current-item';
  const image = document.createElement('img');
  image.alt = `${title} — изображение 1`;
  setImageSource(image, safeImages[0]);
  item.appendChild(image);
  slider.appendChild(item);

  const previous = createGalleryButton('prev-gallery', 'Предыдущее изображение', 'fa-caret-left');
  const next = createGalleryButton('next-gallery', 'Следующее изображение', 'fa-caret-right');

  let currentIndex = 0;
  let animationTimer = null;
  const showImage = direction => {
    if (safeImages.length < 2) return;
    currentIndex = (currentIndex + direction + safeImages.length) % safeImages.length;
    slider.classList.add('animating');
    if (animationTimer) clearTimeout(animationTimer);
    animationTimer = setTimeout(() => {
      setImageSource(image, safeImages[currentIndex]);
      image.alt = `${title} — изображение ${currentIndex + 1}`;
      slider.classList.remove('animating');
    }, 150);
  };
  previous.addEventListener('click', () => showImage(-1));
  next.addEventListener('click', () => showImage(1));
  if (safeImages.length < 2) {
    previous.hidden = true;
    next.hidden = true;
  }

  gallery.append(slider, previous, next);
  block.appendChild(gallery);
  container.appendChild(block);
}

function createGalleryButton(className, label, icon) {
  const button = document.createElement('button');
  button.className = `gallery-nav ${className}`;
  button.type = 'button';
  button.setAttribute('aria-label', label);
  const iconElement = document.createElement('i');
  iconElement.className = `fa-solid ${icon}`;
  iconElement.setAttribute('aria-hidden', 'true');
  button.appendChild(iconElement);
  return button;
}

function renderVideo(block, videoUrl, gameId, wrapper) {
  const player = document.createElement('div');
  player.className = 'news-video-player';
  const frame = document.createElement('div');
  frame.className = 'news-video-frame';
  frame.tabIndex = 0;
  const video = document.createElement('video');
  video.className = 'news-video';
  video.preload = 'metadata';
  video.playsInline = true;
  if (typeof block.poster === 'string') {
    const posterUrl = getBlockMediaUrl(block.poster, block.mediaUrls, gameId);
    if (posterUrl) video.poster = posterUrl;
  }
  const source = document.createElement('source');
  source.src = videoUrl;
  video.appendChild(source);

  const controls = document.createElement('div');
  controls.className = 'video-controls news-video-controls';
  const timeline = document.createElement('div');
  timeline.className = 'timeline-group';
  const progress = document.createElement('input');
  progress.className = 'progress-bar news-video-progress';
  progress.type = 'range';
  progress.min = '0';
  progress.max = '1';
  progress.step = 'any';
  progress.value = '0';
  progress.setAttribute('aria-label', 'Позиция видео');

  const row = document.createElement('div');
  row.className = 'controls-bottom';

  const leftControls = document.createElement('div');
  leftControls.className = 'control-group left-group';
  const playButton = createVideoButton('control-btn news-video-play', 'Воспроизвести', 'fa-play');
  leftControls.appendChild(playButton);

  const timeGroup = document.createElement('div');
  timeGroup.className = 'control-group time-group';
  const timeDisplay = document.createElement('div');
  timeDisplay.className = 'time-display combined-time';
  const currentTime = document.createElement('span');
  currentTime.className = 'news-video-current-time';
  currentTime.textContent = '00:00';
  const timeSeparator = document.createElement('span');
  timeSeparator.className = 'time-separator';
  timeSeparator.textContent = ' / ';
  const durationDisplay = document.createElement('span');
  durationDisplay.className = 'news-video-duration';
  durationDisplay.textContent = '00:00';
  timeDisplay.append(currentTime, timeSeparator, durationDisplay);
  timeGroup.appendChild(timeDisplay);

  const rightControls = document.createElement('div');
  rightControls.className = 'control-group right-group';
  const volumeGroup = document.createElement('div');
  volumeGroup.className = 'volume-group';
  const volumeButton = createVideoButton('control-btn news-video-mute', 'Выключить звук', 'fa-volume-up');
  const volume = document.createElement('input');
  volume.className = 'volume-bar news-video-volume';
  volume.type = 'range';
  volume.min = '0';
  volume.max = '1';
  volume.step = '0.01';
  volume.value = String(video.volume);
  volume.setAttribute('aria-label', 'Громкость');
  volumeGroup.append(volumeButton, volume);
  const fullscreenButton = createVideoButton('control-btn news-video-fullscreen', 'На весь экран', 'fa-expand');
  rightControls.append(volumeGroup, fullscreenButton);
  row.append(leftControls, timeGroup, rightControls);
  timeline.appendChild(progress);
  controls.append(timeline, row);
  frame.append(video, controls);
  player.appendChild(frame);
  wrapper.appendChild(player);

  if (typeof block.caption === 'string' && block.caption.trim()) {
    const caption = document.createElement('p');
    caption.className = 'update-video-caption';
    appendFormattedText(caption, block.caption);
    wrapper.appendChild(caption);
  }

  const updateTime = () => {
    const duration = Number.isFinite(video.duration) ? video.duration : 0;
    const position = Number.isFinite(video.currentTime) ? video.currentTime : 0;
    const value = duration ? position / duration : 0;
    progress.value = String(value);
    progress.style.setProperty('--progress', (value * 100).toFixed(2));
    currentTime.textContent = formatTime(position);
    durationDisplay.textContent = formatTime(duration);
  };
  let hideControlsTimeout = null;
  const isMobileFullscreen = () => window.matchMedia(
    '(max-width: 768px), (max-width: 900px) and (max-height: 500px)'
  ).matches &&
    (document.fullscreenElement === frame || document.webkitFullscreenElement === frame);
  const revealControls = () => {
    controls.classList.remove('hidden');
    if (hideControlsTimeout !== null) clearTimeout(hideControlsTimeout);
    hideControlsTimeout = null;
    if (video.paused || !isMobileFullscreen()) return;

    hideControlsTimeout = setTimeout(() => {
      if (!video.paused && isMobileFullscreen()) controls.classList.add('hidden');
      hideControlsTimeout = null;
    }, 1800);
  };
  const updatePlayState = () => {
    const icon = playButton.querySelector('i');
    icon.className = `fas fa-${video.paused ? 'play' : 'pause'}`;
    playButton.setAttribute('aria-label', video.paused ? 'Воспроизвести' : 'Приостановить');
    frame.classList.toggle('paused', video.paused);
    revealControls();
  };
  const updateVolumeState = () => {
    const muted = video.muted || video.volume === 0;
    const icon = volumeButton.querySelector('i');
    icon.className = `fas fa-volume-${muted ? 'mute' : 'up'}`;
    volumeButton.setAttribute('aria-label', muted ? 'Включить звук' : 'Выключить звук');
    volume.value = muted ? '0' : String(video.volume);
    volume.style.setProperty('--volume-progress', (Number(volume.value) * 100).toFixed(2));
  };
  const togglePlay = () => {
    if (video.paused) {
      video.play().catch(error => console.error('Не удалось воспроизвести видео:', error));
    } else {
      video.pause();
    }
  };

  playButton.addEventListener('click', togglePlay);
  video.addEventListener('click', togglePlay);
  frame.addEventListener('pointerdown', revealControls);
  frame.addEventListener('pointermove', () => {
    if (isMobileFullscreen()) revealControls();
  });
  frame.addEventListener('fullscreenchange', revealControls);
  frame.addEventListener('webkitfullscreenchange', revealControls);
  video.addEventListener('play', updatePlayState);
  video.addEventListener('pause', updatePlayState);
  video.addEventListener('timeupdate', updateTime);
  video.addEventListener('loadedmetadata', updateTime);
  video.addEventListener('durationchange', updateTime);
  video.addEventListener('volumechange', updateVolumeState);
  video.addEventListener('error', () => {
    console.error(`Не удалось загрузить видео: ${videoUrl}`, video.error);
  });
  progress.addEventListener('input', () => {
    if (!Number.isFinite(video.duration)) return;
    video.currentTime = video.duration * Number(progress.value);
    updateTime();
  });
  volumeButton.addEventListener('click', () => {
    video.muted = !(video.muted || video.volume === 0);
    updateVolumeState();
  });
  volume.addEventListener('input', () => {
    video.volume = Number(volume.value);
    video.muted = video.volume === 0;
    updateVolumeState();
  });
  fullscreenButton.addEventListener('click', () => {
    const isFullscreen = document.fullscreenElement === frame || document.webkitFullscreenElement === frame;
    if (isFullscreen) {
      const exitFullscreen = document.exitFullscreen || document.webkitExitFullscreen;
      if (exitFullscreen) {
        Promise.resolve(exitFullscreen.call(document))
          .catch(error => console.error('Не удалось выйти из полноэкранного режима:', error));
      }
    } else {
      const requestFullscreen = frame.requestFullscreen || frame.webkitRequestFullscreen;
      if (requestFullscreen) {
        Promise.resolve(requestFullscreen.call(frame))
          .catch(error => console.error('Не удалось включить полноэкранный режим:', error));
      }
    }
  });
  frame.addEventListener('keydown', event => {
    if (event.target === frame && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault();
      togglePlay();
    }
  });

  updateTime();
  updatePlayState();
  updateVolumeState();
}

function createVideoButton(className, label, icon) {
  const button = document.createElement('button');
  button.className = className;
  button.type = 'button';
  button.setAttribute('aria-label', label);
  const iconElement = document.createElement('i');
  iconElement.className = `fas ${icon}`;
  iconElement.setAttribute('aria-hidden', 'true');
  button.appendChild(iconElement);
  return button;
}

function formatTime(seconds) {
  const safeSeconds = Number.isFinite(seconds) ? Math.max(0, seconds) : 0;
  const minutes = Math.floor(safeSeconds / 60);
  const remainingSeconds = Math.floor(safeSeconds % 60);
  return `${String(minutes).padStart(2, '0')}:${String(remainingSeconds).padStart(2, '0')}`;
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
  return getSafeMediaUrl(`assets/pages/games/${gameId}/imgs/screens/${value}`);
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
