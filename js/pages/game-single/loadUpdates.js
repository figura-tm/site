import { createNewsCard } from '../../components/news-card.js';
import { getGameNews } from '../../components/news-data.js';
import { renderNewsPost } from '../../components/news-post.js';

document.addEventListener('DOMContentLoaded', initializeGameNews);

async function initializeGameNews() {
  const gameId = new URLSearchParams(window.location.search).get('id');
  if (!gameId) return;

  const newsSection = document.getElementById('game-news-section');
  const newsContainer = document.getElementById('game-news-container');
  const newsToggle = document.getElementById('game-news-toggle');
  const modal = document.getElementById('update-modal');
  const modalClose = document.getElementById('update-modal-close');
  const modalContent = document.getElementById('update-modal-content');
  if (!newsSection || !newsContainer || !newsToggle || !modal || !modalClose || !modalContent) return;

  let scrollLockY = 0;
  let closeTimer = null;
  let previousFocus = null;
  let isMobile = window.matchMedia('(max-width: 768px)').matches;
  let canToggleActivities = false;

  try {
    const response = await fetch('json/games.json');
    if (!response.ok) throw new Error(`Не удалось загрузить json/games.json: ${response.status}`);
    const data = await response.json();
    const game = data.projects?.[gameId];
    if (!game?.visible) {
      newsSection.hidden = true;
      return;
    }

    const articles = getGameNews({ [gameId]: game })
      .sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
    if (articles.length === 0) {
      newsSection.hidden = true;
      return;
    }

    canToggleActivities = articles.length > 1;
    newsSection.classList.toggle('has-multiple-news', canToggleActivities);
    articles.forEach(article => {
      newsContainer.appendChild(createNewsCard(article, { onOpen: openArticle }));
    });
    newsSection.hidden = false;
    setActivitiesExpanded(!isMobile || !canToggleActivities);
  } catch (error) {
    console.error('Ошибка загрузки новостей игры:', error);
    newsContainer.textContent = 'Не удалось загрузить новости. Попробуйте обновить страницу.';
    newsSection.hidden = false;
    setActivitiesExpanded(true);
  }

  newsToggle.addEventListener('click', () => {
    setActivitiesExpanded(newsToggle.getAttribute('aria-expanded') !== 'true');
  });
  window.addEventListener('resize', () => {
    const nowMobile = window.matchMedia('(max-width: 768px)').matches;
    if (nowMobile === isMobile) return;
    isMobile = nowMobile;
    setActivitiesExpanded(!isMobile || !canToggleActivities);
  });

  function openArticle(article, trigger) {
    if (closeTimer) {
      clearTimeout(closeTimer);
      closeTimer = null;
    }
    previousFocus = trigger;
    renderNewsPost(article, modalContent, { showSource: false });

    scrollLockY = window.scrollY || window.pageYOffset;
    document.body.style.position = 'fixed';
    document.body.style.top = `-${scrollLockY}px`;
    document.body.style.left = '0';
    document.body.style.right = '0';
    document.body.style.width = '100%';
    modal.style.display = 'flex';
    modal.setAttribute('aria-hidden', 'false');
    modal.classList.remove('closing');
    modal.classList.add('opening');
    modalContent.scrollTop = 0;
    modalClose.focus();
  }

  function closeModal() {
    if (!modal.classList.contains('opening')) return;
    if (window.videoPlayer?.modal?.classList.contains('active')) {
      window.videoPlayer.close();
    }
    modal.classList.remove('opening');
    modal.classList.add('closing');
    closeTimer = setTimeout(() => {
      modal.style.display = 'none';
      modal.setAttribute('aria-hidden', 'true');
      modal.classList.remove('closing');
      document.body.style.position = '';
      document.body.style.top = '';
      document.body.style.left = '';
      document.body.style.right = '';
      document.body.style.width = '';
      window.scrollTo(0, scrollLockY);
      modalContent.querySelectorAll('video').forEach(video => video.pause());
      if (previousFocus && document.contains(previousFocus)) previousFocus.focus();
      closeTimer = null;
    }, 300);
  }

  modalClose.addEventListener('click', closeModal);
  modal.addEventListener('click', event => {
    if (event.target === modal) closeModal();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && modal.classList.contains('opening')) closeModal();
  });

  function setActivitiesExpanded(expanded) {
    if (isMobile) {
      newsContainer.style.maxHeight = `${newsContainer.getBoundingClientRect().height}px`;
      newsContainer.getBoundingClientRect();
    }
    newsSection.classList.toggle('is-collapsed', !expanded);
    newsToggle.setAttribute('aria-expanded', String(expanded));
    newsToggle.disabled = !isMobile || !canToggleActivities;
    newsContainer.style.maxHeight = isMobile
      ? `${expanded ? newsContainer.scrollHeight : 250}px`
      : '';
  }
}
