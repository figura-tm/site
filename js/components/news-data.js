export function getGameNews(projects) {
  return Object.entries(projects).flatMap(([gameId, game]) => {
    if (!game.visible || !Array.isArray(game.activities)) return [];

    return game.activities.map((activity, index) => {
      const blocks = Array.isArray(activity.blocks) ? activity.blocks : [];
      const images = blocks
        .filter(block => block && block.type === 'imgs' && Array.isArray(block.content))
        .flatMap(block => block.content.map(file => `assets/pages/games/${gameId}/imgs/screens/${file}`));
      const image = activity.cover
        ? `assets/pages/games/${gameId}/imgs/${activity.cover}`
        : images[0] || 'assets/images/default_cover.png';

      return {
        type: 'game',
        id: `game-${gameId}-${index}`,
        isFeature: Boolean(activity.isFeature),
        gameId,
        gameName: game.name || gameId,
        source: `Игра · ${game.name || gameId}`,
        title: activity.title || game.name || 'Новость игры',
        date: activity.date,
        timestamp: parseNewsDate(activity.date),
        image,
        preview: getNewsPreview(blocks),
        blocks
      };
    });
  });
}

export function parseNewsDate(value) {
  if (typeof value === 'number') return value;
  if (typeof value !== 'string') return NaN;

  const dotDate = value.trim().match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/);
  if (dotDate) {
    return Date.UTC(Number(dotDate[3]), Number(dotDate[2]) - 1, Number(dotDate[1]));
  }
  return Date.parse(value);
}

export function getNewsDateKey(article) {
  const timestamp = Number.isFinite(article.timestamp)
    ? article.timestamp
    : parseNewsDate(article.date);
  if (!Number.isFinite(timestamp)) return null;
  return new Date(timestamp).toISOString().slice(0, 10);
}

export function excludeSameDayArticles(websiteArticles, externalArticles) {
  const websiteDates = new Set(
    websiteArticles.map(getNewsDateKey).filter(Boolean)
  );
  return externalArticles.filter(article => !websiteDates.has(getNewsDateKey(article)));
}

export function formatNewsDate(article) {
  return formatDate(article, {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });
}

export function formatNewsCardDate(article) {
  return formatDate(article, {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  });
}

function formatDate(article, options) {
  if (!Number.isFinite(article.timestamp)) return article.date || '';
  return new Intl.DateTimeFormat('ru-RU', {
    ...options,
    timeZone: 'UTC'
  }).format(new Date(article.timestamp));
}

function getNewsPreview(blocks) {
  const text = blocks.flatMap(block => {
    if (!block || typeof block !== 'object') return [];
    if (['text', 'quote'].includes(block.type) && typeof block.content === 'string') {
      return [block.content];
    }
    if (block.type === 'list' && Array.isArray(block.content)) return block.content;
    return [];
  }).join(' ').replace(/\s+/g, ' ').trim();

  if (text.length <= 180) return text;
  return `${text.slice(0, 180).replace(/\s+$/, '')}...`;
}
