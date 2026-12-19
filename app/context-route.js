// Shared URL and route normalization for the U04 flow core and full contract.

const BASE_URL = 'https://codefield.local/';

export function contextUrl(href = '') {
  const raw = String(href ?? '').trim();
  if (!raw) return new URL(BASE_URL);
  try {
    const url = new URL(raw, BASE_URL);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
    return url;
  } catch {
    return null;
  }
}

export function routeKeyFromHref(href = '') {
  const url = contextUrl(href);
  if (!url) return '';
  let path = url.pathname.replace(/^\/+/, '');
  if (path.startsWith('app/')) path = path.slice(4);
  return path;
}
