import { formatNewsCardDate } from './news-data.js';

export function createNewsCard(article, { featured = false, onOpen } = {}) {
  const card = document.createElement('article');
  card.className = `no-select last-action-wrapper news-action-card${featured ? ' news-featured-card' : ''}`;
  card.tabIndex = 0;
  card.setAttribute('role', 'button');
  card.setAttribute('aria-label', `Открыть новость: ${article.title}`);

  if (featured) {
    const badge = document.createElement('div');
    badge.className = 'action-badge';
    badge.textContent = 'последнее';
    card.appendChild(badge);
  }

  const cover = document.createElement('div');
  cover.className = 'action-cover';
  const image = document.createElement('img');
  image.src = article.image || 'assets/images/default_cover.png';
  image.alt = article.title;
  image.loading = featured ? 'eager' : 'lazy';
  image.addEventListener('error', () => {
    image.src = 'assets/images/default_cover.png';
  }, { once: true });
  cover.appendChild(image);

  const info = document.createElement('div');
  info.className = 'action-info';

  const meta = document.createElement('div');
  meta.className = 'action-meta';
  const source = document.createElement('span');
  source.className = 'action-game-name';
  source.textContent = article.gameName || article.source || '';
  meta.appendChild(source);

  const title = document.createElement('h2');
  title.className = 'action-title';
  title.textContent = article.title;

  const date = document.createElement('div');
  date.className = 'action-date';
  date.textContent = formatNewsCardDate(article);

  const preview = document.createElement('p');
  preview.className = 'action-text';
  preview.textContent = article.preview || '';

  const actions = document.createElement('div');
  actions.className = 'action-actions';
  const gameLink = document.createElement('a');
  gameLink.className = 'btn action-button';
  if (article.type === 'telegram') {
    gameLink.href = article.url;
    gameLink.target = '_blank';
    gameLink.rel = 'noopener noreferrer';
  } else {
    gameLink.href = `game-single.html?id=${encodeURIComponent(article.gameId)}`;
  }
  const buttonText = document.createElement('span');
  buttonText.textContent = article.type === 'telegram' ? 'В Telegram' : 'К игре';
  const arrow = document.createElement('i');
  arrow.className = 'fas fa-arrow-right';
  arrow.setAttribute('aria-hidden', 'true');
  gameLink.append(buttonText, arrow);
  actions.appendChild(gameLink);

  info.append(meta, title, date, preview, actions);
  card.append(cover, info);

  if (typeof onOpen === 'function') {
    const open = () => onOpen(article, card);
    card.addEventListener('click', event => {
      if (event.target instanceof Element && event.target.closest('a, button')) return;
      open();
    });
    card.addEventListener('keydown', event => {
      if (event.target instanceof Element && event.target.closest('a, button')) return;
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        open();
      }
    });
  }

  return card;
}
