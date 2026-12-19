document.addEventListener('DOMContentLoaded', () => {
  async function applyPosterGradient(posterPath) {
    try {
      const image = new Image();
      image.src = posterPath;
      await image.decode();

      const scale = Math.min(1, 64 / Math.max(image.naturalWidth, image.naturalHeight));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      const context = canvas.getContext('2d');
      if (!context) throw new Error('Не удалось создать canvas для постера');

      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
      let red = 0;
      let green = 0;
      let blue = 0;
      let count = 0;

      for (let i = 0; i < pixels.length; i += 4) {
        const brightness = (pixels[i] * 299 + pixels[i + 1] * 587 + pixels[i + 2] * 114) / 1000;
        if (pixels[i + 3] === 0 || brightness < 48) continue;
        red += pixels[i];
        green += pixels[i + 1];
        blue += pixels[i + 2];
        count++;
      }

      if (count === 0) throw new Error('В постере нет непрозрачных пикселей');

      red = Math.round(red / count);
      green = Math.round(green / count);
      blue = Math.round(blue / count);
      document.body.style.setProperty('--game-poster-average-color', `${red}, ${green}, ${blue}`);
    } catch (error) {
      console.error('Не удалось создать градиент по цвету постера:', error);
    }
  }

  const urlParams = new URLSearchParams(window.location.search);
  const gameId = urlParams.get('id');

  if (!gameId) {
    document.getElementById('game-title').textContent = 'Игра не найдена';
    throw new Error('No game ID provided');
  }

  const gameInfoContainer = document.querySelector('.game-info');
  const rightPart = document.querySelector('.right-part');

  const downloadModal = document.getElementById('download-modal');
  const downloadModalClose = document.getElementById('download-modal-close');
  const directOption = document.getElementById('direct-option');
  const minecraftInsideOption = document.getElementById('minecraft-inside-option');
  const gameLink = document.getElementById('game-link');
  let downloadModalTrigger = null;

  const GITHUB_OWNER = 'mijaster';
  const GITHUB_REPO = 'projects';
  const GITHUB_BRANCH = 'main';
  const RATINGS_URL = 'https://raw.githubusercontent.com/figura-tm/game_reviews/main/ratings.json';

  function closeDownloadModal() {
    downloadModal.classList.remove('open');
    setTimeout(() => {
      downloadModal.style.display = 'none';
      downloadModal.setAttribute('aria-hidden', 'true');
      unlockBodyScroll();
      if (downloadModalTrigger && document.contains(downloadModalTrigger)) {
        downloadModalTrigger.focus();
      }
    }, 300);
  }

  downloadModalClose.addEventListener('click', closeDownloadModal);

  downloadModal.addEventListener('click', (e) => {
    if (e.target === downloadModal) {
      closeDownloadModal();
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && downloadModal.classList.contains('open')) {
      closeDownloadModal();
    }
  });

  let _dl_lockY = 0;
  function lockBodyScroll() {
    _dl_lockY = window.scrollY || window.pageYOffset;
    document.body.style.position = 'fixed';
    document.body.style.top = `-${_dl_lockY}px`;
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
    window.scrollTo(0, _dl_lockY || 0);
  }

  function getGitHubDownloadLink(filename, gameId) {
    if (filename.startsWith('http')) {
      return filename;
    }

    return `https://raw.githubusercontent.com/${GITHUB_OWNER}/${GITHUB_REPO}/${GITHUB_BRANCH}/${filename}`;
  }

  async function getFileSize(url, gameId) {
    try {
      let finalUrl = url;
      if (!url.startsWith('http')) {
        finalUrl = getGitHubDownloadLink(url, gameId);
      } else if (url.includes('drive.google.com')) {
        const idMatch = url.match(/file\/d\/([^\/]+)/);
        if (idMatch && idMatch[1]) {
          finalUrl = `https://drive.google.com/uc?export=download&id=${idMatch[1]}`;
        }
      }

      const response = await fetch(finalUrl, { method: 'HEAD' });
      const size = response.headers.get('content-length');
      if (size) {
        const num = parseInt(size, 10);
        if (num < 1024) return `${num} Б`;
        else if (num < 1048576) return `${(num / 1024).toFixed(1)} КБ`;
        else if (num < 1073741824) return `${(num / 1048576).toFixed(1)} МБ`;
        else return `${(num / 1073741824).toFixed(1)} ГБ`;
      }
    } catch (e) {
      console.warn('Не удалось получить размер файла:', e);
    }
    return '';
  }

  function getDirectDownloadLink(url, gameId) {
    if (url.includes('drive.google.com/file/d/')) {
      const idMatch = url.match(/file\/d\/([^\/]+)/);
      if (idMatch && idMatch[1]) {
        return `https://drive.google.com/uc?export=download&id=${idMatch[1]}`;
      }
    }

    if (!url.startsWith('http')) {
      return getGitHubDownloadLink(url, gameId);
    }

    return url;
  }

  gameLink.addEventListener('click', async function (e) {
    e.preventDefault();

    const game = window.currentGameData;

    if (!game || !game.downloadable) return;

    gameLink.classList.add('loading');

    const direct = game.downloadLinks?.direct;
    const minecraftInside = game.downloadLinks?.["minecraft-inside"];

    try {
      if (direct && !minecraftInside) {
        let finalUrl = direct;
        if (!direct.startsWith('http')) {
          finalUrl = getGitHubDownloadLink(direct, gameId);
        } else {
          finalUrl = getDirectDownloadLink(direct, gameId);
        }

        setTimeout(() => {
          window.open(finalUrl, '_blank');
          gameLink.classList.remove('loading');
        }, 500);

      } else if (!direct && minecraftInside) {
        setTimeout(() => {
          window.open(minecraftInside, '_blank');
          gameLink.classList.remove('loading');
        }, 500);

      } else if (direct && minecraftInside) {
        downloadModalTrigger = document.activeElement;
        let directUrl = direct;
        if (!direct.startsWith('http')) {
          directUrl = getGitHubDownloadLink(direct, gameId);
        } else {
          directUrl = getDirectDownloadLink(direct, gameId);
        }

        directOption.href = directUrl;
        minecraftInsideOption.href = minecraftInside;
        directOption.target = minecraftInsideOption.target = '_blank';

        const directSize = await getFileSize(direct, gameId);
        const directDescription = directOption.querySelector('.download-option-description');
        directDescription.textContent = directSize;

        downloadModal.style.display = 'flex';
        downloadModal.setAttribute('aria-hidden', 'false');
        lockBodyScroll();

        gameLink.classList.remove('loading');

        requestAnimationFrame(() => {
          downloadModal.classList.add('open');
          downloadModalClose.focus();
        });
      }
    } catch (error) {
      console.error("Ошибка при подготовке скачивания:", error);
      gameLink.classList.remove('loading');
    }
  });

  function addAdditionalInfo(game, devsData) {
    if (!game.description || game.description === "") {
      const descriptionEl = document.getElementById('game-description');
      descriptionEl.style.display = "none";
    }

    if (game.dev && Array.isArray(game.dev) && game.dev.length > 0) {
      const devContainer = document.createElement('p');
      devContainer.innerHTML = `<p class="dev-title">Разработчик:</p>`;
      devContainer.classList.add('game-info-item', 'devs-container');
      gameInfoContainer.insertBefore(devContainer, rightPart);

      game.dev.forEach(devId => {
        const dev = devsData[devId];
        if (!dev) return;

        const devLink = document.createElement('a');
        devLink.href = 'dev-single.html?id=' + devId;
        devLink.rel = 'noopener noreferrer';
        devLink.classList.add('dev-link');

        const logo = document.createElement('img');
        logo.src = `assets/pages/devs/${devId}/logos/${dev.logo}`;
        logo.alt = dev.name;
        logo.classList.add('dev-logo');
        logo.onerror = () => (logo.style.display = 'none');

        const name = document.createElement('span');
        name.textContent = dev.name;

        devLink.appendChild(logo);
        devLink.appendChild(name);
        devContainer.appendChild(devLink);
      });
    }
    if (game.version) {
      const versionEl = document.createElement('p');
      versionEl.innerHTML = `<p>Версия: ${game.version}</p>`;
      versionEl.classList.add('game-info-item');
      gameInfoContainer.insertBefore(versionEl, rightPart);
    }
    if (game.players) {
      if (typeof game.players === 'string' && game.players.trim()) {
        const playersEl = document.createElement('p');
        playersEl.textContent = `Кол-во игроков: ${game.players}`;
        playersEl.classList.add('game-info-item');
        gameInfoContainer.insertBefore(playersEl, rightPart);
      }
    }

    if (game.releaseDate) {
      const releaseEl = document.createElement('p');
      releaseEl.innerHTML = `<p>Дата выхода: ${game.releaseDate}</p>`;
      releaseEl.classList.add('game-info-item');
      gameInfoContainer.insertBefore(releaseEl, rightPart);
    }
  }

  function renderGameRating(ratingInfo) {
    const titleEl = document.getElementById('game-title');
    if (!titleEl) return;

    const old = titleEl.parentNode.querySelector('.game-rating');
    if (old) old.remove();

    if (!ratingInfo) return;

    const rating = Number(ratingInfo.rating) || 0;
    const count = Number(ratingInfo.count) || 0;
    const clamped = Math.max(0, Math.min(5, rating));

    if (count < 3) return;

    const ratingEl = document.createElement('div');
    ratingEl.classList.add('game-rating');
    if (count === 0) ratingEl.classList.add('game-rating-empty');
    ratingEl.title = count > 0
      ? `Оценка участников нашего Discord-сервера`
      : 'Игру ещё никто не оценил';

    const starsEl = document.createElement('div');
    starsEl.classList.add('game-rating-stars');

    for (let i = 1; i <= 5; i++) {
      const star = document.createElement('i');
      if (clamped >= i) {
        star.className = 'fa-solid fa-star';
      } else if (clamped >= i - 0.5) {
        star.className = 'fa-solid fa-star-half-stroke';
      } else {
        star.className = 'fa-regular fa-star';
      }
      starsEl.appendChild(star);
    }

    ratingEl.appendChild(starsEl);

    const valueEl = document.createElement('span');
    valueEl.classList.add('game-rating-value');
    valueEl.textContent = count > 0 ? clamped.toFixed(1) : '—';
    ratingEl.appendChild(valueEl);

    const wrapper = document.createElement('div');
    wrapper.classList.add('game-title-wrap');
    titleEl.parentNode.insertBefore(wrapper, titleEl);
    wrapper.appendChild(titleEl);
    wrapper.appendChild(ratingEl);

    titleEl.style.display = 'block';
  }

  fetch('json/games.json')
    .then(res => {
      if (!res.ok) throw new Error('Не удалось загрузить games.json');
      return res.json();
    })
    .then(async data => {
      const game = data.projects[gameId];

      if (!game || !game.visible) {
        document.getElementById('game-title').textContent = 'Игра не найдена или скрыта';
        return;
      }

      document.title = data.projects[gameId].name + " " + (data.projects[gameId].status ? data.projects[gameId].status : "");

      const [devsRes, ratingsRes] = await Promise.all([
        fetch('json/devs.json'),
        fetch(RATINGS_URL).catch(() => null)
      ]);

      if (!devsRes.ok) throw new Error('Не удалось загрузить devs.json');
      const devsData = await devsRes.json();

      let ratingsData = {};
      if (ratingsRes && ratingsRes.ok) {
        try {
          ratingsData = await ratingsRes.json();
        } catch (e) {
          console.warn('Не удалось распарсить ratings.json:', e);
        }
      }

      document.getElementById('game-title').textContent = game.name;

      renderGameRating(ratingsData[gameId]);

      if (game.status) {
        document.getElementById('game-status').textContent = game.status;
      } else {
        document.getElementById('game-status').style.display = "none";
      }

      const poster = document.getElementById('game-poster');
      const posterPath = `assets/pages/games/${gameId}/poster.png`;
      poster.style.backgroundImage = `url("${posterPath}")`;
      applyPosterGradient(posterPath);

      const tagsContainer = document.getElementById('game-tags');
      tagsContainer.innerHTML = game.tags.map(tag => `<li>${tag}</li>`).join('');

      document.getElementById('game-description').innerHTML = game.description.replace(/<br>/g, '<br style="text-indent: 20px;">');

      const downloadLinks = game.downloadLinks || {};

      if (!game.downloadable || (!downloadLinks.direct && !downloadLinks["minecraft-inside"])) {
        gameLink.hidden = false;
        gameLink.textContent = 'недоступно';
        gameLink.removeAttribute('href');
        gameLink.removeAttribute('target');
        gameLink.classList.add('disabled-link');
        gameLink.onclick = e => e.preventDefault();
      } else {
        gameLink.hidden = false;
        gameLink.href = '#';
        gameLink.setAttribute('target', '_self');

        if (downloadLinks.direct && !downloadLinks["minecraft-inside"]) {
          let directUrl = downloadLinks.direct;
          if (!directUrl.startsWith('http')) {
            directUrl = getGitHubDownloadLink(downloadLinks.direct, gameId);
          } else {
            directUrl = getDirectDownloadLink(downloadLinks.direct, gameId);
          }
          const size = await getFileSize(downloadLinks.direct, gameId);
          if (size) {
            gameLink.textContent = `скачать [${size}]`;
          }
        }
      }

      addAdditionalInfo(game, devsData);
      window.currentGameData = game;
    })
    .catch(err => {
      console.error('Ошибка:', err);
      document.getElementById('game-title').textContent = 'Ошибка загрузки данных';
    });
});