import { getNewsDateKey } from './news-data.js';

const RSS_URL = 'https://rsshub.rssforever.com/telegram/channel/figura_team';
const RSS_JSON_URL = `https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(RSS_URL)}`;
const MIN_TELEGRAM_DATE = Date.parse('2026-12-20T00:00:00Z');

export async function loadTelegramNews() {
  const response = await fetch(RSS_JSON_URL);
  if (!response.ok) {
    throw new Error(`Не удалось загрузить Telegram-новости: ${response.status}`);
  }

  const data = await response.json();
  if (data.status !== 'ok' || !Array.isArray(data.items)) {
    throw new Error(data.message || 'Сервис Telegram-новостей вернул неверный формат');
  }

  const articles = data.items
    .map(createTelegramArticle)
    .filter(article => article && getNewsDateKey(article))
    .filter(article => article.timestamp >= MIN_TELEGRAM_DATE);
  return articles;
}

function createTelegramArticle(item) {
  if (!item || typeof item !== 'object') return null;

  const timestamp = parseTelegramDate(item.pubDate);
  const url = getSafeHttpsUrl(item.link);
  if (!Number.isFinite(timestamp) || !url) return null;
  if (timestamp < MIN_TELEGRAM_DATE) return null;

  const content = typeof item.content === 'string' && item.content
    ? item.content
    : typeof item.description === 'string' ? item.description : '';
  const parsedContent = parseTelegramContent(content, url);
  const containsVideo = parsedContent.blocks.some(block => block.type === 'video');
  if (isNoisePost(parsedContent.preview) && !containsVideo) return null;

  const title = createTitle(item.title, parsedContent.preview, parsedContent.premiumEmoji);
  const blocks = removeTitleFromBlocks(parsedContent.blocks, title);
  const image = getSafeHttpsUrl(item.thumbnail) ||
    parsedContent.images[0] ||
    parsedContent.videoPoster ||
    'assets/images/default_cover.png';
  const galleryImages = parsedContent.images.filter(source => source !== image);

  if (galleryImages.length > 0) {
    blocks.push({
      type: 'imgs',
      content: galleryImages,
      mediaUrls: true
    });
  }
  if (blocks.length === 0 && title) blocks.push({ type: 'text', content: title });

  return {
    type: 'telegram',
    id: `telegram-${url.split('/').pop()}`,
    isFeature: false,
    gameName: 'Figura Team',
    source: 'Telegram · Figura Team',
    title,
    date: new Date(timestamp).toISOString().slice(0, 10),
    timestamp,
    image,
    preview: getBlocksPreview(blocks) || parsedContent.preview || title,
    blocks,
    url
  };
}

function createTitle(rawTitle, preview, premiumEmoji) {
  const title = typeof rawTitle === 'string'
    ? removePremiumEmojiFallbacks(rawTitle, premiumEmoji)
      .replace(/^(?:🖼|📷|📸|🎥|🎬|🎞️?|🔗)\s*/u, '')
      .replace(/(?:\.{3}|…)\s*$/, '')
    : '';
  const text = title || preview || 'Пост из Telegram';
  const sentence = text.match(/^.{1,100}?[.!?](?=\s|$)/);
  const value = sentence ? sentence[0].trim() : text;
  if (value.length <= 68) return value;
  return `${value.slice(0, 65).replace(/\s+\S*$/, '')}…`;
}

function removePremiumEmojiFallbacks(value, premiumEmoji) {
  return premiumEmoji.reduce(
    (text, emoji) => text.split(emoji).join(''),
    value
  ).replace(/\s+/g, ' ').trim();
}

function removeTitleFromBlocks(blocks, title) {
  const firstTextBlock = blocks.find(block =>
    block.type === 'text' && typeof block.content === 'string'
  );
  if (!firstTextBlock) return blocks;

  const content = firstTextBlock.content.trimStart();
  if (content.toLocaleLowerCase().startsWith(title.toLocaleLowerCase())) {
    firstTextBlock.content = content.slice(title.length).trim();
  }
  return blocks.filter(block =>
    block.type !== 'text' || typeof block.content !== 'string' || block.content.trim()
  );
}

function getBlocksPreview(blocks) {
  return blocks.flatMap(block => {
    if (block.type === 'video') return [];
    if (typeof block.content === 'string') return [block.content];
    if (Array.isArray(block.content)) return block.content;
    return [];
  }).join(' ').replace(/\s+/g, ' ').trim();
}

function isNoisePost(value) {
  const text = value.trim();
  return !text ||
    /^channel created$/i.test(text) ||
    text.replace(/[^A-Za-zА-Яа-яЁё0-9]/g, '').length < 3;
}

function parseTelegramDate(value) {
  if (typeof value !== 'string') return NaN;
  const normalized = value.trim().replace(
    /^(\d{4}-\d{2}-\d{2}) (\d{2}:\d{2}:\d{2})$/,
    '$1T$2Z'
  );
  return Date.parse(normalized);
}

function parseTelegramContent(html, postUrl) {
  const document = new DOMParser().parseFromString(html, 'text/html');
  document.querySelectorAll('.rsshub-quote').forEach(quote => quote.remove());
  document.querySelectorAll('blockquote').forEach(quote => {
    if (isLinkPreviewAttachment(quote)) quote.remove();
  });
  const premiumEmojiNodes = Array.from(document.querySelectorAll('tg-emoji'));
  const premiumEmoji = premiumEmojiNodes
    .map(emoji => emoji.textContent || '')
    .filter(Boolean);
  premiumEmojiNodes.forEach(emoji => emoji.remove());
  const blocks = parseBlocks(document.body, postUrl);
  const images = Array.from(document.querySelectorAll('img'))
    .map(image => getSafeHttpsUrl(image.getAttribute('src')))
    .filter(Boolean);
  const videoPoster = Array.from(document.querySelectorAll('video'))
    .map(video => getSafeHttpsUrl(video.getAttribute('poster')))
    .find(Boolean) || null;
  const preview = blocks.flatMap(block => {
    if (block.type === 'video') return [];
    if (typeof block.content === 'string') return [block.content];
    if (Array.isArray(block.content)) return block.content;
    return [];
  }).join(' ')
    .replace(/\*\*!\[([^\],]+),\s*https?:\/\/[^\]\s]+\]\*\*/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();

  return {
    blocks,
    images,
    videoPoster,
    preview,
    premiumEmoji
  };
}

function isLinkPreviewAttachment(quote) {
  const source = Array.from(quote.children).find(element =>
    ['B', 'STRONG'].includes(element.tagName)
  );
  const domain = source && source.textContent.trim().toLowerCase().replace(/^www\./, '');
  if (!domain || !/^(?:[\w-]+\.)+[\w-]+$/.test(domain)) return false;

  return Array.from(quote.querySelectorAll('a[href]')).some(anchor => {
    const url = getSafeHttpsUrl(anchor.getAttribute('href'));
    return url && new URL(url).hostname.toLowerCase().replace(/^www\./, '') === domain;
  });
}

function parseBlocks(parent, postUrl) {
  const blocks = [];
  let inlineText = '';

  const flushInlineText = () => {
    const content = inlineText
      .replace(/\r\n?/g, '\n')
      .replace(/[^\S\n]+/g, ' ')
      .replace(/ *\n */g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
    if (content) blocks.push({ type: 'text', content });
    inlineText = '';
  };

  Array.from(parent.childNodes).forEach(node => {
    if (node.nodeType === Node.TEXT_NODE) {
      inlineText += node.nodeValue || '';
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return;

    const tag = node.tagName.toLowerCase();
    if (tag === 'img') return;

    if (tag === 'video') {
      flushInlineText();
      const source = getSafeHttpsUrl(node.getAttribute('src')) ||
        getSafeHttpsUrl(node.querySelector('source[src]')?.getAttribute('src'));
      if (source) {
        const poster = getSafeHttpsUrl(node.getAttribute('poster'));
        blocks.push({
          type: 'video',
          content: source,
          mediaUrls: true,
          ...(poster ? { poster } : {})
        });
      }
      return;
    }

    if (tag === 'blockquote') {
      flushInlineText();
      const content = getInlineText(node, postUrl).trim();
      if (content) blocks.push({ type: 'quote', content });
      return;
    }

    if (tag === 'ul' || tag === 'ol') {
      flushInlineText();
      const content = Array.from(node.querySelectorAll(':scope > li'))
        .map(item => getInlineText(item, postUrl).trim())
        .filter(Boolean);
      if (content.length > 0) {
        blocks.push({ type: 'list', content, ordered: tag === 'ol' });
      }
      return;
    }

    if (['p', 'div', 'section', 'article'].includes(tag)) {
      flushInlineText();
      blocks.push(...parseBlocks(node, postUrl));
      return;
    }

    if (tag === 'hr') {
      flushInlineText();
      blocks.push({ type: 'divider' });
      return;
    }

    inlineText += getInlineText(node, postUrl);
  });

  flushInlineText();
  return blocks;
}

function getInlineText(node, postUrl) {
  if (node.nodeType === Node.TEXT_NODE) return node.nodeValue || '';
  if (node.nodeType !== Node.ELEMENT_NODE) return '';

  const tag = node.tagName.toLowerCase();
  if (tag === 'br') return '\n';
  if (tag === 'tg-emoji') return '';
  if (tag === 'img') return node.getAttribute('alt') || '';

  const content = Array.from(node.childNodes)
    .map(child => getInlineText(child, postUrl))
    .join('');
  if (tag === 'a') {
    const url = getSafeHttpsUrl(node.getAttribute('href'));
    if (!url || isTelegramNoiseLink(url, postUrl)) return '';
    const label = content.trim().replace(/,/g, ' ');
    return label ? `**![${label}, ${url}]**` : '';
  }
  return content;
}

function isTelegramNoiseLink(url, postUrl) {
  const linkUrl = new URL(url);
  if (linkUrl.searchParams.has('q')) return true;
  const articleUrl = new URL(postUrl);
  return linkUrl.origin === articleUrl.origin && linkUrl.pathname === articleUrl.pathname;
}

function getSafeHttpsUrl(value) {
  if (typeof value !== 'string' || !value) return null;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' ? url.href : null;
  } catch {
    return null;
  }
}