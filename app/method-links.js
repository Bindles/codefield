// Cross-language method links (DOC07).
//
// Links carry language, page, type, method and a scroll hint in query
// parameters. The language reference uses these values on initial load and on
// popstate so Back restores the method filter and the reading position.

const BASE = 'https://codefield.local/';

export function methodReferenceHref({
  language = '',
  type = '',
  name = '',
  doc = '',
  topic = '',
  scroll = null,
  base = './language-reference.html'
} = {}) {
  const params = new URLSearchParams();
  const clean = value => String(value ?? '').trim();
  const target = clean(doc) || clean(topic);
  if (clean(language)) params.set('language', clean(language));
  if (target) params.set('doc', target);
  if (clean(type)) params.set('type', clean(type));
  if (clean(name)) params.set('method', clean(name));
  if (scroll !== null && scroll !== undefined && Number.isFinite(Number(scroll))) {
    params.set('scroll', String(Math.max(0, Math.round(Number(scroll)))));
  }
  const query = params.toString();
  const path = clean(base) || './language-reference.html';
  return query ? `${path}?${query}` : path;
}

export function parseMethodReferenceHref(href = '') {
  try {
    const url = new URL(String(href || ''), BASE);
    const params = url.searchParams;
    const rawScroll = params.get('scroll');
    const scrollNumber = rawScroll === null || rawScroll.trim() === '' ? NaN : Number(rawScroll);
    return {
      language: params.get('language') || '',
      doc: params.get('doc') || '',
      topic: params.get('topic') || '',
      type: params.get('type') || '',
      name: params.get('method') || '',
      scroll: Number.isFinite(scrollNumber) ? Math.max(0, Math.round(scrollNumber)) : null
    };
  } catch {
    return {language: '', doc: '', topic: '', type: '', name: '', scroll: null};
  }
}

export function methodReferenceState({language = '', type = '', name = '', doc = '', scroll = null} = {}) {
  const target = String(doc || '').trim();
  const cleanName = String(name || '').trim();
  const cleanType = String(type || '').trim();
  return {
    language: String(language || '').trim(),
    doc: target,
    topic: target.startsWith('codefield://') ? '' : target,
    type: cleanName ? cleanType : '',
    name: cleanName,
    scroll: cleanName && Number.isFinite(Number(scroll)) ? Math.max(0, Math.round(Number(scroll))) : null
  };
}
