(() => {
    const SLIDE_INTERVAL = 3000;
    const TOTAL_GAME_SCREENSHOTS = 5;
    const TOTAL_TRAILER_CYCLE_SECONDS = 9;
    const DEFAULT_TRAILER_CLIP_SECONDS = 3;

    async function fetchGamesData() {
        const response = await fetch('json/games.json');
        if (!response.ok) {
            throw new Error(`Failed to load games.json: ${response.status}`);
        }
        return response.json();
    }

    function getRandomItems(items, count) {
        const shuffled = [...items];
        for (let i = shuffled.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
        }
        return shuffled.slice(0, count);
    }

    function loadImage(src) {
        return new Promise(resolve => {
            const image = new Image();
            image.onload = () => resolve(src);
            image.onerror = () => resolve(null);
            image.src = src;
        });
    }

    function createGameSlideshow(card) {
        const imageWrapper = card.querySelector('.card-image-wrapper');
        if (!imageWrapper) return null;

        const slideshow = document.createElement('div');
        slideshow.className = 'card-slideshow';
        const layers = [];
        for (let i = 0; i < 2; i++) {
            const layer = document.createElement('div');
            layer.className = 'card-slideshow-image';
            slideshow.appendChild(layer);
            layers.push(layer);
        }
        imageWrapper.prepend(slideshow);
        card.classList.add('has-slideshow');
        return layers;
    }

    async function initGamesCard(data) {
        const gamesCard = document.querySelector('.games-card');
        if (!gamesCard) return;

        try {
            const screenPaths = [];
            for (const [gameId, game] of Object.entries(data.projects || {})) {
                if (game.visible !== true || !Array.isArray(game.screens)) continue;
                const basePath = `assets/pages/games/${gameId}/screenshots/`;
                for (const screen of game.screens) {
                    if (typeof screen === 'string' && screen.trim()) {
                        screenPaths.push(`${basePath}${screen}`);
                    }
                }
            }

            const availableScreens = (await Promise.all(screenPaths.map(loadImage))).filter(Boolean);
            if (availableScreens.length < TOTAL_GAME_SCREENSHOTS) {
                throw new Error(`Expected ${TOTAL_GAME_SCREENSHOTS} available screenshots, found ${availableScreens.length}.`);
            }

            const selectedScreens = getRandomItems(availableScreens, TOTAL_GAME_SCREENSHOTS);
            const layers = createGameSlideshow(gamesCard);
            if (!layers) return;

            let currentIndex = 0;
            let activeLayerIndex = -1;

            function showSlide(index) {
                const nextLayerIndex = activeLayerIndex === 0 ? 1 : 0;
                layers[nextLayerIndex].style.backgroundImage = `url("${selectedScreens[index]}")`;
                layers[nextLayerIndex].classList.add('is-active');
                if (activeLayerIndex !== -1) {
                    layers[activeLayerIndex].classList.remove('is-active');
                }
                activeLayerIndex = nextLayerIndex;
            }

            showSlide(currentIndex);
            setInterval(() => {
                currentIndex = (currentIndex + 1) % selectedScreens.length;
                showSlide(currentIndex);
            }, SLIDE_INTERVAL);
        } catch (error) {
            console.error('Error initializing games card slideshow:', error);
        }
    }

    function loadTrailer(src) {
        return new Promise(resolve => {
            const video = document.createElement('video');
            video.muted = true;
            video.playsInline = true;
            video.preload = 'metadata';

            let settled = false;
            const timeout = setTimeout(() => finish(null, new Error('Timed out loading trailer metadata.')), 10000);

            function finish(result, error) {
                if (settled) return;
                settled = true;
                clearTimeout(timeout);
                if (error) console.warn(`Trailer unavailable: ${src}`, error);
                if (!result) {
                    video.pause();
                    video.removeAttribute('src');
                }
                resolve(result);
            }

            video.addEventListener('loadedmetadata', () => {
                if (Number.isFinite(video.duration) && video.duration > 0) {
                    finish({ src, duration: video.duration, video });
                } else {
                    finish(null, new Error('Trailer has no usable duration.'));
                }
            }, { once: true });
            video.addEventListener('error', () => {
                finish(null, new Error('Trailer could not be loaded.'));
            }, { once: true });
            video.src = src;
        });
    }

    function showTrailerError(card, imageWrapper, videos = []) {
        if (card.classList.contains('trailers-card-error')) return;
        for (const video of videos) {
            video.pause();
            video.remove();
        }
        card.classList.remove('has-trailers-video');
        card.classList.add('trailers-card-error');

        const icon = document.createElement('i');
        icon.className = 'fa fa-face-sad-cry trailers-card-error-icon';
        icon.setAttribute('aria-hidden', 'true');
        imageWrapper.appendChild(icon);
    }

    async function initTrailersCard(data) {
        const card = document.querySelector('.trailers-card');
        const imageWrapper = card?.querySelector('.card-image-wrapper');
        if (!card || !imageWrapper) return;

        let selectedVideos = [];
        let isPlaying = true;
        let nextClipTimeout = null;

        function stopWithError(error) {
            if (!isPlaying) return;
            isPlaying = false;
            clearTimeout(nextClipTimeout);
            if (error) console.warn('Could not play trailers card video:', error);
            showTrailerError(card, imageWrapper, selectedVideos);
        }

        try {
            const trailerPaths = [];
            for (const [gameId, game] of Object.entries(data.projects || {})) {
                if (!game.visible || !Array.isArray(game.trailers)) continue;
                for (const trailer of game.trailers) {
                    if (!trailer.preview || !trailer.title || !trailer.file || trailer.addToTrailersPage === false) {
                        continue;
                    }
                    trailerPaths.push(`assets/pages/games/${gameId}/trailers/${trailer.file}`);
                }
            }

            if (trailerPaths.length === 0) {
                isPlaying = false;
                showTrailerError(card, imageWrapper);
                return;
            }

            const loadedVideos = (await Promise.all(trailerPaths.map(loadTrailer))).filter(Boolean);
            if (loadedVideos.length === 0) {
                isPlaying = false;
                showTrailerError(card, imageWrapper);
                return;
            }

            const selected = loadedVideos.length >= 3
                ? getRandomItems(loadedVideos, 3)
                : getRandomItems(loadedVideos, loadedVideos.length);
            selectedVideos = selected.map(trailer => trailer.video);
            const clipDuration = selected.length >= 3
                ? DEFAULT_TRAILER_CLIP_SECONDS
                : TOTAL_TRAILER_CYCLE_SECONDS / selected.length;
            const selectedVideoSet = new Set(selected);

            for (const loadedVideo of loadedVideos) {
                if (!selectedVideoSet.has(loadedVideo)) {
                    loadedVideo.video.pause();
                    loadedVideo.video.removeAttribute('src');
                }
            }

            const clips = selected.map(trailer => {
                const playableDuration = Math.min(clipDuration, trailer.duration);
                const start = Math.max(0, (trailer.duration - clipDuration) / 2);
                const video = trailer.video;
                video.className = 'trailers-card-video';
                video.preload = 'auto';
                video.setAttribute('aria-hidden', 'true');
                imageWrapper.appendChild(video);

                return {
                    video,
                    start,
                    end: start + playableDuration
                };
            });

            let activeClipIndex = -1;

            function loopCurrentClip(clip) {
                if (!isPlaying || clips[activeClipIndex] !== clip) return;
                if (clip.video.currentTime < clip.end - 0.08) return;
                clip.video.currentTime = clip.start;
                if (clip.video.paused) {
                    clip.video.play().catch(stopWithError);
                }
            }

            clips.forEach(clip => {
                clip.video.addEventListener('timeupdate', () => loopCurrentClip(clip));
                clip.video.addEventListener('ended', () => loopCurrentClip(clip));
                clip.video.addEventListener('error', () => {
                    if (clips[activeClipIndex] === clip) {
                        stopWithError(new Error(`Trailer playback failed: ${clip.video.currentSrc}`));
                    }
                });
            });

            function showClip(index) {
                if (!isPlaying) return;
                clearTimeout(nextClipTimeout);

                const previousClip = clips[activeClipIndex];
                if (previousClip && previousClip !== clips[index]) {
                    previousClip.video.pause();
                    previousClip.video.classList.remove('is-active');
                }

                const clip = clips[index];
                activeClipIndex = index;
                clip.video.classList.add('is-active');
                clip.video.currentTime = clip.start;

                const playbackTimeout = setTimeout(() => {
                    stopWithError(new Error('Trailer playback did not start.'));
                }, 10000);

                clip.video.play().then(() => {
                    clearTimeout(playbackTimeout);
                    if (!isPlaying) return;
                    card.classList.add('has-trailers-video');
                    nextClipTimeout = setTimeout(
                        () => showClip((index + 1) % clips.length),
                        clipDuration * 1000
                    );
                }).catch(error => {
                    clearTimeout(playbackTimeout);
                    stopWithError(error);
                });
            }

            showClip(0);
        } catch (error) {
            isPlaying = false;
            showTrailerError(card, imageWrapper, selectedVideos);
            console.error('Error initializing trailers card background:', error);
        }
    }

    document.addEventListener('DOMContentLoaded', async () => {
        let data;
        try {
            data = await fetchGamesData();
        } catch (error) {
            console.error('Error loading card backgrounds:', error);
            const card = document.querySelector('.trailers-card');
            const imageWrapper = card?.querySelector('.card-image-wrapper');
            if (card && imageWrapper) showTrailerError(card, imageWrapper);
            return;
        }

        await Promise.all([
            initGamesCard(data),
            initTrailersCard(data)
        ]);
    });
})();

