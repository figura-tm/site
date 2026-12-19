function loadComponent(url, containerId, callback) {
  fetch(url)
    .then(response => {
      if (!response.ok) throw new Error(`Ошибка загрузки ${url}: ${response.status}`);
      return response.text();
    })
    .then(html => {
      const container = document.getElementById(containerId);
      if (container) {
        container.innerHTML = html;
        if (callback) callback();
      }
    })
    .catch(err => console.error(err));
}

function loadComponentToSelector(url, selector, callback) {
  fetch(url)
    .then(response => {
      if (!response.ok) throw new Error(`Ошибка загрузки ${url}: ${response.status}`);
      return response.text();
    })
    .then(html => {
      const target = document.querySelector(selector);
      if (target) {
        target.insertAdjacentHTML('beforeend', html);
        if (callback) callback();
      }
    })
    .catch(err => console.error(err));
}

function checkChristmasPeriod() {
  const now = new Date();
  const currentMonth = now.getMonth();
  const currentDate = now.getDate();
  
  const christmasIcon = document.querySelector('.christmas-icon');
  
  if (!christmasIcon) return;
  
  const isDecember = currentMonth === 11 && currentDate >= 15;
  const isJanuary = currentMonth === 0 && currentDate <= 3;
  
  if (isDecember || isJanuary) {
    christmasIcon.style.display = 'inline-block';
  } else {
    christmasIcon.style.display = 'none';
  }
}

function loadComponents() {
  loadComponent('header.html', 'header-container', () => {
    checkChristmasPeriod();
    setInterval(checkChristmasPeriod, 60 * 60 * 1000);
    if (typeof initBurgerMenu === 'function') initBurgerMenu();
    if (typeof initGamesDropdown === 'function') initGamesDropdown();
  });

  loadComponent('footer.html', 'footer-container');
  loadComponent('preloader.html', 'preloader-container');

  if (document.getElementById('video-player-container')) {
    loadComponentToSelector('video-player.html', 'body', () => {
      console.log('Видеоплеер загружен');
    });
  }
}

document.addEventListener('DOMContentLoaded', loadComponents);