import { createNewsCard } from '../../components/news-card.js';
import { excludeSameDayArticles, getGameNews } from '../../components/news-data.js';
import { renderNewsPost } from '../../components/news-post.js';
import { loadTelegramNews } from '../../components/telegram-news.js';

document.addEventListener('DOMContentLoaded', initializeNews);

async function initializeNews() {
  const featuredContainer = document.getElementById('featured-news-container');
  const newsContainer = document.getElementById('news-container');
  const modal = document.getElementById('update-modal');
  const modalContent = document.getElementById('update-modal-content');
  const modalClose = document.getElementById('update-modal-close');
  let scrollLockY = 0;
  let closeTimer = null;
  let previousFocus = null;

  const [gamesResult, telegramResult] = await Promise.allSettled([
    fetchJson('json/games.json'),
    loadTelegramNews()
  ]);
  if (gamesResult.status === 'rejected') {
    console.error('Ошибка загрузки новостей:', gamesResult.reason);
    featuredContainer.textContent = 'Не удалось загрузить новости. Попробуйте обновить страницу.';
    return;
  }

  const websiteArticles = getGameNews(gamesResult.value.projects || {})
    .filter(article => Number.isFinite(article.timestamp));
  let telegramArticles = [];
  if (telegramResult.status === 'fulfilled') {
    telegramArticles = excludeSameDayArticles(websiteArticles, telegramResult.value);
  } else {
    console.error('Ошибка загрузки новостей из Telegram:', telegramResult.reason);
  }

  const articles = [...websiteArticles, ...telegramArticles]
    .filter(article => Number.isFinite(article.timestamp))
    .sort((a, b) => b.timestamp - a.timestamp);

  if (articles.length === 0) {
    featuredContainer.textContent = 'Пока нет новостей.';
    return;
  }

  featuredContainer.appendChild(createNewsCard(articles[0], {
    featured: true,
    onOpen: openArticle
  }));
  articles.slice(1).forEach(article => {
    newsContainer.appendChild(createNewsCard(article, { onOpen: openArticle }));
  });

  function openArticle(article, trigger) {
    if (closeTimer) {
      clearTimeout(closeTimer);
      closeTimer = null;
    }
    previousFocus = trigger;
    renderNewsPost(article, modalContent);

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
}

async function fetchJson(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Не удалось загрузить ${url}: ${response.status}`);
  return response.json();
}
