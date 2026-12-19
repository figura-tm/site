class VideoPlayer {
  constructor() {
    this.ready = new Promise(resolve => {
      this.resolveReady = resolve;
    });
    this._scrollLockY = 0;
    this._bodyScrollLock = null;
    this._previousBodyOverflow = null;
    this.modal = document.getElementById('video-modal');
    this.video = document.getElementById('video-player');
    this.closeBtn = document.getElementById('video-modal-close');
    this.playPauseBtn = document.getElementById('play-pause-btn');
    this.progressBar = document.getElementById('progress-bar');
    this.currentTimeEl = document.getElementById('current-time');
    this.durationEl = document.getElementById('duration');
    this.muteBtn = document.getElementById('mute-btn');
    this.volumeBar = document.getElementById('volume-bar');
    this.fullscreenBtn = document.getElementById('fullscreen-btn');
    this.controls = document.getElementById('video-controls') || document.querySelector('.video-controls');
    this.prevTrailerBtn = document.getElementById('prev-trailer');
    this.nextTrailerBtn = document.getElementById('next-trailer');
    this.fullscreenContainer = document.getElementById('video-fullscreen-container');
    this.videoContainer = document.querySelector('.video-container');
    this.mobilePlayOverlay = document.getElementById('mobile-play-overlay');
    this.rotateHint = document.getElementById('rotate-hint-overlay');
    this.endOverlay = document.getElementById('video-end-overlay');
    this.endOverlayCover = document.getElementById('video-end-overlay-cover');
    this.endOverlayTitle = document.getElementById('video-end-overlay-title');
    this.endOverlayButton = document.getElementById('video-end-overlay-button');
    this.currentGameId = null;
    this.currentGameName = '';
    this.currentVideoTitle = '';
    this.currentPoster = '';
    this.isTrailersPage = window.location.pathname.endsWith('/trailers.html');
    this.ignoreVideoClickUntil = 0;

    this.hideControlsTimeout = null;

    if (!this.modal || !this.video) {
      this.waitForElements();
      return;
    }

    this.initEvents();
    this.resolveReady(this);
  }

  isMobileDevice() {
    try {
      const ua = navigator.userAgent || '';
      const smallScreen = Math.min(window.innerWidth, window.innerHeight) <= 768;
      const touch = ('ontouchstart' in window) || (navigator.maxTouchPoints && navigator.maxTouchPoints > 0);
      const mobileUA = /Mobi|Android|iPhone|iPad|iPod/i.test(ua);
      return touch && (mobileUA || smallScreen);
    } catch (e) {
      return false;
    }
  }

  waitForElements() {
    const observer = new MutationObserver(() => {
      this.modal = document.getElementById('video-modal');
      this.video = document.getElementById('video-player');
      this.closeBtn = document.getElementById('video-modal-close');
      this.playPauseBtn = document.getElementById('play-pause-btn');
      this.progressBar = document.getElementById('progress-bar');
      this.currentTimeEl = document.getElementById('current-time');
      this.durationEl = document.getElementById('duration');
      this.muteBtn = document.getElementById('mute-btn');
      this.volumeBar = document.getElementById('volume-bar');
      this.fullscreenBtn = document.getElementById('fullscreen-btn');
      this.controls = document.getElementById('video-controls') || document.querySelector('.video-controls');
      this.prevTrailerBtn = document.getElementById('prev-trailer');
      this.nextTrailerBtn = document.getElementById('next-trailer');
      this.fullscreenContainer = document.getElementById('video-fullscreen-container');
      this.videoContainer = document.querySelector('.video-container');
      this.mobilePlayOverlay = document.getElementById('mobile-play-overlay');
      this.rotateHint = document.getElementById('rotate-hint-overlay');
      this.endOverlay = document.getElementById('video-end-overlay');
      this.endOverlayCover = document.getElementById('video-end-overlay-cover');
      this.endOverlayTitle = document.getElementById('video-end-overlay-title');
      this.endOverlayButton = document.getElementById('video-end-overlay-button');

      if (this.modal && this.video && this.fullscreenContainer) {
        observer.disconnect();
        this.initEvents();
        this.resolveReady(this);
      }
    });
    observer.observe(document.body, { childList: true, subtree: true });
  }

  initEvents() {
    this.closeBtn.addEventListener('click', () => this.close());
    this.modal.addEventListener('click', (e) => {
      if (e.target === this.modal) this.close();
    });

    
    this.video.addEventListener('click', () => {
      if (Date.now() < this.ignoreVideoClickUntil) {
        this.ignoreVideoClickUntil = 0;
        return;
      }
      this.handleVideoClick();
    });

    if (this.videoContainer) {
      this.videoContainer.addEventListener('touchend', (e) => {
        if (!this.isMobileDevice() || !this.isFullscreen() || e.changedTouches.length !== 1) return;
        if (this.endOverlay && this.endOverlay.contains(e.target)) return;
        e.preventDefault();
        this.ignoreVideoClickUntil = Date.now() + 750;
        this.handleVideoClick();
      }, { passive: false });
    }
    this.playPauseBtn.addEventListener('click', () => this.togglePlay());

    this.video.addEventListener('play', () => {
      this.hideEndOverlay();
      this.playPauseBtn.innerHTML = '<i class="fas fa-pause"></i>';
      this.playPauseBtn.setAttribute('aria-label', 'Пауза');
      if (this.videoContainer) this.videoContainer.classList.remove('paused');
      this.showControls();
    });

    this.video.addEventListener('pause', () => {
      this.playPauseBtn.innerHTML = '<i class="fas fa-play"></i>';
      this.playPauseBtn.setAttribute('aria-label', 'Воспроизвести');
      if (this.videoContainer && !this.video.ended) this.videoContainer.classList.add('paused');
      this.showControls();
      if (this.fullscreenContainer) {
        this.fullscreenContainer.classList.remove('hide-left');
        this.fullscreenContainer.classList.add('controls-visible');
      }
    });

    this.video.addEventListener('ended', () => {
      if (this.videoContainer) this.videoContainer.classList.remove('paused');
      if (this.isTrailersPage) this.showEndOverlay();
    });

    this.video.addEventListener('seeking', () => {
      if (this.endOverlay && this.endOverlay.classList.contains('active')) {
        this.hideEndOverlay();
      }
    });

    this.video.addEventListener('timeupdate', () => {
      const value = (this.video.currentTime / this.video.duration) || 0;
      this.progressBar.value = value;
      this.progressBar.style.setProperty('--progress', (value * 100).toFixed(2));
      this.currentTimeEl.textContent = this.formatTime(this.video.currentTime);
    });

    this.video.addEventListener('loadedmetadata', () => {
      this.durationEl.textContent = this.formatTime(this.video.duration);
    });

    this.progressBar.addEventListener('input', () => {
      this.video.currentTime = this.video.duration * this.progressBar.value;
      this.progressBar.style.setProperty('--progress', (this.progressBar.value * 100).toFixed(2));
    });

    this.muteBtn.addEventListener('click', () => {
      this.video.muted = !this.video.muted;
      this.updateMuteIcon();
    });

    this.volumeBar.addEventListener('input', () => {
      this.video.volume = this.volumeBar.value;
      this.video.muted = this.volumeBar.value == 0;
      this.updateMuteIcon();
      this.volumeBar.style.setProperty('--volume-progress', (this.volumeBar.value * 100).toFixed(2));
    });

    this.fullscreenBtn.addEventListener('click', () => {
      if (this.isMobileDevice()) {
        this.close();
      } else {
        this.toggleFullscreen();
      }
    });

    document.addEventListener('mousemove', (e) => this.handleMouseMove(e));
    const handleTouchActivity = (e) => {
      if (this.videoContainer && this.videoContainer.contains(e.target)) return;
      this.handleMouseMove(e);
    };
    document.addEventListener('touchstart', handleTouchActivity, { passive: true });
    document.addEventListener('touchmove', handleTouchActivity, { passive: true });
    document.addEventListener('keydown', (e) => this.handleKeydown(e));

    if (this.endOverlayButton) {
      this.endOverlayButton.addEventListener('click', (e) => {
        if (!this.currentGameId) {
          e.preventDefault();
        }
      });
    }

    document.addEventListener('fullscreenchange', () => this.onFullscreenChange());
    document.addEventListener('webkitfullscreenchange', () => this.onFullscreenChange());

    window.addEventListener('orientationchange', () => this.handleOrientation());
    window.addEventListener('resize', () => this.handleOrientation());

    this.updateMuteIcon();
    this.volumeBar.value = 1;
    this.video.volume = 1;
    this.volumeBar.style.setProperty('--volume-progress', '100');

  }

  updateMuteIcon() {
    const icon = this.video.muted ? 'fa-volume-mute' : 'fa-volume-up';
    this.muteBtn.innerHTML = `<i class="fas ${icon}"></i>`;
    this.muteBtn.setAttribute('aria-label', this.video.muted ? 'Включить звук' : 'Выключить звук');
  }

  handleMouseMove(e) {
    const isFs = this.isFullscreen();

    let x = null;
    if (e) {
      if (typeof e.clientX === 'number') x = e.clientX;
      else if (e.touches && e.touches[0]) x = e.touches[0].clientX;
      else if (e.changedTouches && e.changedTouches[0]) x = e.changedTouches[0].clientX;
    }

    
    if (isFs && x !== null) {
      const threshold = Math.min(5, Math.floor(window.innerWidth * 0.18));
      if (x < threshold) {
        if (this.controls) this.controls.classList.add('hidden');
        if (this.fullscreenContainer) {
          this.fullscreenContainer.classList.remove('controls-visible');
          this.fullscreenContainer.classList.add('hide-left');
        }
        this.clearHideTimeout();
        return;
      } else {
        if (this.fullscreenContainer) this.fullscreenContainer.classList.remove('hide-left');
      }
    }

    this.showControls();
  }

  showControls() {
    const isFullscreen = this.isFullscreen();

    this.controls.classList.remove('hidden');
    if (this.fullscreenContainer) this.fullscreenContainer.classList.add('controls-visible');
    this.fullscreenContainer.classList.remove('hide-cursor');

    this.clearHideTimeout();
    if (isFullscreen) {
      this.hideControlsTimeout = setTimeout(() => {
        if (!this.video.paused) {
          this.hideControls();
        }
      }, 3500);
    }
  }

  hideControls() {
    this.clearHideTimeout();
    this.controls.classList.add('hidden');
    this.fullscreenContainer.classList.remove('controls-visible');
    this.fullscreenContainer.classList.add('hide-cursor');
  }

  clearHideTimeout() {
    if (this.hideControlsTimeout) {
      clearTimeout(this.hideControlsTimeout);
      this.hideControlsTimeout = null;
    }
  }

  showEndOverlay() {
    if (!this.endOverlay) return;

    if (this.videoContainer) this.videoContainer.classList.add('video-ended');
    this.endOverlay.classList.add('active');

    if (this.endOverlayCover) {
      const poster = this.currentGameId
        ? `assets/pages/games/${this.currentGameId}/poster.png`
        : this.currentPoster;
      if (poster) {
        this.endOverlayCover.src = poster;
        this.endOverlayCover.alt = `${this.currentGameName || this.currentVideoTitle || 'Игра'} — обложка`;
        this.endOverlayCover.style.display = 'block';
      } else {
        this.endOverlayCover.style.display = 'none';
      }
    }

    if (this.endOverlayTitle) {
      this.endOverlayTitle.textContent = this.currentGameName || this.currentVideoTitle || 'Видео закончилось';
    }

    if (this.endOverlayButton) {
      if (this.currentGameId) {
        this.endOverlayButton.href = `game-single.html?id=${this.currentGameId}`;
        this.endOverlayButton.style.display = 'inline-flex';
      } else {
        this.endOverlayButton.style.display = 'none';
      }
    }
  }

  hideEndOverlay() {
    if (this.endOverlay) {
      this.endOverlay.classList.remove('active');
    }
    if (this.videoContainer) this.videoContainer.classList.remove('video-ended');
  }

  togglePlay() {
    if (this.video.paused) {
      this.video.play().catch(() => {});
    } else {
      this.video.pause();
    }
    this.showControls();
  }

  handleVideoClick() {
    if (!this.isMobileDevice() || !this.isFullscreen()) {
      this.togglePlay();
      return;
    }

    if (this.video.paused) {
      this.togglePlay();
      return;
    }

    const controlsVisible = this.fullscreenContainer.classList.contains('controls-visible') &&
      !this.controls.classList.contains('hidden');
    if (controlsVisible) {
      this.hideControls();
    } else {
      this.showControls();
    }
  }

  formatTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }

  toggleFullscreen() {
    if (this.isMobileDevice()) {
      const isMobileFullscreen = this.fullscreenContainer.classList.contains('mobile-fullscreen');
      if (isMobileFullscreen && document.fullscreenElement === this.modal && document.exitFullscreen) {
        document.exitFullscreen();
      } else if (isMobileFullscreen && document.webkitFullscreenElement === this.modal && document.webkitExitFullscreen) {
        document.webkitExitFullscreen();
      }
      this.handleMobileFullscreenFallback(!isMobileFullscreen);
      if (isMobileFullscreen) this.exitLandscape();
      return;
    }

    const isFullscreen = this.isFullscreen();

    if (!isFullscreen) {
      if (this.fullscreenContainer.requestFullscreen) {
        this.fullscreenContainer.requestFullscreen()
          .then(() => this.enterLandscape())
          .catch(e => {
            console.warn("Fullscreen failed:", e);
            this.handleMobileFullscreenFallback(true);
            this.handleOrientation();
          });
      } else if (this.fullscreenContainer.webkitRequestFullscreen) {
        this.fullscreenContainer.webkitRequestFullscreen();
        this.enterLandscape();
      } else {
        this.handleMobileFullscreenFallback(true);
        this.handleOrientation();
      }
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen();
      } else if (document.webkitExitFullscreen) {
        document.webkitExitFullscreen();
      } else {
        this.handleMobileFullscreenFallback(false);
      }
      this.exitLandscape();
    }
  }

  isFullscreen() {
    return !!document.fullscreenElement ||
           !!document.webkitFullscreenElement ||
           this.fullscreenContainer.classList.contains('mobile-fullscreen');
  }

  handleMobileFullscreenFallback(enable) {
    this.modal.classList.toggle('mobile-player', enable && this.isMobileDevice());

    if (enable) {
      this.fullscreenContainer.classList.add('mobile-fullscreen');
      if (this._previousBodyOverflow === null) {
        this._previousBodyOverflow = document.body.style.overflow;
      }
      document.body.style.overflow = 'hidden';
      if (this.isMobileDevice()) {
        const requestFullscreen = this.modal.requestFullscreen || this.modal.webkitRequestFullscreen;
        if (requestFullscreen) {
          try {
            const result = requestFullscreen.call(this.modal);
            if (result && typeof result.then === 'function') {
              result.then(() => this.enterLandscape()).catch(error => {
                console.warn('Native fullscreen unavailable; using the mobile fullscreen layout.', error);
                this.enterLandscape();
              });
            } else {
              this.enterLandscape();
            }
          } catch (error) {
            console.warn('Native fullscreen unavailable; using the mobile fullscreen layout.', error);
            this.enterLandscape();
          }
        } else {
          this.enterLandscape();
        }
      }
    } else {
      this.fullscreenContainer.classList.remove('mobile-fullscreen');
      if (this._previousBodyOverflow !== null) {
        document.body.style.overflow = this._previousBodyOverflow;
        this._previousBodyOverflow = null;
      }
    }
    
    this.updateMobileRotation();
    this.onFullscreenChange();
  }

  updateMobileRotation() {
    if (!this.isMobileDevice() || !this.fullscreenContainer) return;
    const shouldRotate = this.fullscreenContainer.classList.contains('mobile-fullscreen') &&
      window.innerHeight > window.innerWidth;
    this.fullscreenContainer.classList.toggle('mobile-rotated', shouldRotate);
  }

  onFullscreenChange() {
    const isFullscreen = this.isFullscreen();
    const isMobile = this.isMobileDevice();
    const icon = isMobile ? 'fa-times' : isFullscreen ? 'fa-compress' : 'fa-expand';
    this.fullscreenBtn.innerHTML = `<i class="fas ${icon}"></i>`;
    const fullscreenLabel = isMobile
      ? 'Закрыть видео'
      : isFullscreen
        ? 'Выйти из полноэкранного режима'
        : 'На весь экран';
    this.fullscreenBtn.setAttribute('aria-label', fullscreenLabel);
    this.showControls();
    this.handleOrientation();
    this.updateMobileRotation();
  }

  enterLandscape() {
    if (screen.orientation && typeof screen.orientation.lock === 'function') {
      try {
        const result = screen.orientation.lock('landscape');
        if (result && typeof result.catch === 'function') {
          result.catch(() => this.handleOrientation());
        } else {
          this.handleOrientation();
        }
      } catch (error) {
        console.warn('Screen orientation lock unavailable; using the fullscreen layout.', error);
        this.handleOrientation();
      }
    } else {
      this.handleOrientation();
    }
  }

  exitLandscape() {
    if (screen.orientation && typeof screen.orientation.unlock === 'function') {
      try {
        screen.orientation.unlock();
      } catch (error) {
        console.warn('Could not unlock screen orientation.', error);
      }
    }
    this.hideRotateHint();
  }

  handleOrientation() {
    const isMobile = window.innerWidth <= 768;
    const isPortrait = window.innerHeight > window.innerWidth;
    this.updateMobileRotation();

    if (isMobile && this.modal.classList.contains('active')) {
      if (isPortrait && !this.isFullscreen()) {
        this.showRotateHint();
      } else {
        this.hideRotateHint();
      }
    } else {
      this.hideRotateHint();
    }

  }

  showRotateHint() {
    if (this.rotateHint) {
      this.rotateHint.style.display = 'flex';
    }
  }

  hideRotateHint() {
    if (this.rotateHint) {
      this.rotateHint.style.display = 'none';
    }
  }

  play(src, poster = '', title = 'Видео', gameId = null, showNav = false, gameName = '') {
    this.currentGameId = gameId;
    this.currentGameName = gameName;
    this.currentVideoTitle = title;
    this.currentPoster = poster;

    this.video.src = src;
    this.video.poster = poster;

    if (this.endOverlayCover) {
      this.endOverlayCover.src = poster || '';
      this.endOverlayCover.alt = `${gameName || title || 'Игра'} — обложка`;
    }

    if (this.endOverlayTitle) {
      this.endOverlayTitle.textContent = gameName || title || 'Видео';
    }

    if (this.endOverlayButton) {
      if (gameId) {
        this.endOverlayButton.href = `game-single.html?id=${gameId}`;
        this.endOverlayButton.style.display = 'inline-flex';
      } else {
        this.endOverlayButton.style.display = 'none';
      }
    }

    this.hideEndOverlay();

    this.prevTrailerBtn.style.display = showNav ? 'flex' : 'none';
    this.nextTrailerBtn.style.display = showNav ? 'flex' : 'none';

    this.progressBar.value = 0;
    this.progressBar.style.setProperty('--progress', '0');
    this.currentTimeEl.textContent = '00:00';

    this.lockBodyScroll();
    this.modal.classList.add('active');
    if (this.isMobileDevice()) {
      this.handleMobileFullscreenFallback(true);
    } else {
      this.onFullscreenChange();
    }
    this.video.load();

    if (this.videoContainer) {
      this.videoContainer.classList.add('paused');
    }

    this.video.onloadedmetadata = () => {
      this.durationEl.textContent = this.formatTime(this.video.duration);
      this.progressBar.value = 0;
      this.progressBar.style.setProperty('--progress', '0');
      this.currentTimeEl.textContent = '00:00';
    };

    this.playPauseBtn.innerHTML = '<i class="fas fa-play"></i>';
    this.playPauseBtn.setAttribute('aria-label', 'Воспроизвести');
    this.showControls();
    this.handleOrientation();
  }

  close() {
    const exitFullscreen = document.exitFullscreen || document.webkitExitFullscreen;
    if ((document.fullscreenElement || document.webkitFullscreenElement) && exitFullscreen) {
      try {
        const result = exitFullscreen.call(document);
        if (result && typeof result.catch === 'function') {
          result.catch(error => console.warn('Fullscreen exit failed.', error));
        }
      } catch (error) {
        console.warn('Fullscreen exit failed.', error);
      }
    }

    this.handleMobileFullscreenFallback(false);
    this.exitLandscape();

    this.video.pause();
    this.video.currentTime = 0;
    if (this.progressBar) {
      this.progressBar.value = 0;
      this.progressBar.style.setProperty('--progress', '0');
    }
    if (this.currentTimeEl) this.currentTimeEl.textContent = '00:00';
    if (this.videoContainer) this.videoContainer.classList.remove('paused');
    this.modal.classList.remove('active');
    this.clearHideTimeout();
    this.hideEndOverlay();
    this.video.src = '';
    this.unlockBodyScroll();
  }

  lockBodyScroll() {
    try {
      if (this._bodyScrollLock) return;

      const body = document.body;
      this._scrollLockY = window.scrollY || window.pageYOffset;
      this._bodyScrollLock = {
        alreadyLocked: body.style.position === 'fixed',
        position: body.style.position,
        top: body.style.top,
        left: body.style.left,
        right: body.style.right,
        width: body.style.width
      };

      if (!this._bodyScrollLock.alreadyLocked) {
        body.style.position = 'fixed';
        body.style.top = `-${this._scrollLockY}px`;
        body.style.left = '0';
        body.style.right = '0';
        body.style.width = '100%';
      }
    } catch (error) {
      console.warn('Failed to lock body scroll', error);
    }
  }

  unlockBodyScroll() {
    try {
      const previousLock = this._bodyScrollLock;
      if (!previousLock) return;

      const body = document.body;
      body.style.position = previousLock.position;
      body.style.top = previousLock.top;
      body.style.left = previousLock.left;
      body.style.right = previousLock.right;
      body.style.width = previousLock.width;
      this._bodyScrollLock = null;

      if (!previousLock.alreadyLocked) {
        window.scrollTo(0, this._scrollLockY || 0);
      }
    } catch (error) {
      console.warn('Failed to unlock body scroll', error);
    }
  }

  handleKeydown(e) {
    if (!this.modal.classList.contains('active')) return;
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;

    let handled = false;

    switch (e.code) {
      case 'Space':
        e.preventDefault();
        this.togglePlay();
        handled = true;
        break;

      case 'ArrowLeft':
        e.preventDefault();
        this.video.currentTime = Math.max(0, this.video.currentTime - 5);
        handled = true;
        break;

      case 'ArrowRight':
        e.preventDefault();
        this.video.currentTime = Math.min(this.video.duration || Infinity, this.video.currentTime + 5);
        handled = true;
        break;

      case 'ArrowUp':
        e.preventDefault();
        this.video.volume = Math.min(1, this.video.volume + 0.1);
        this.video.muted = (this.video.volume === 0);
        this.volumeBar.value = this.video.volume;
        this.volumeBar.style.setProperty('--volume-progress', (this.video.volume * 100).toFixed(2));
        this.updateMuteIcon();
        handled = true;
        break;

      case 'ArrowDown':
        e.preventDefault();
        this.video.volume = Math.max(0, this.video.volume - 0.1);
        this.video.muted = (this.video.volume === 0);
        this.volumeBar.value = this.video.volume;
        this.volumeBar.style.setProperty('--volume-progress', (this.video.volume * 100).toFixed(2));
        this.updateMuteIcon();
        handled = true;
        break;

      case 'KeyM':
        e.preventDefault();
        this.video.muted = !this.video.muted;
        this.updateMuteIcon();
        handled = true;
        break;

      case 'KeyF':
        e.preventDefault();
        this.toggleFullscreen();
        handled = true;
        break;

      case 'Escape':
        if (this.isMobileDevice()) {
          this.close();
        } else if (this.isFullscreen()) {
          
          this.showControls();
          if (this.fullscreenContainer) {
            this.fullscreenContainer.classList.remove('hide-left');
            this.fullscreenContainer.classList.add('controls-visible');
          }
          this.toggleFullscreen();
        } else {
          this.close();
        }
        handled = true;
        break;
    }

    if (handled) {
      this.showControls();
    }
  }
}

document.addEventListener('DOMContentLoaded', () => {
  window.videoPlayer = new VideoPlayer();
});