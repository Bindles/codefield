// Load a dialog stylesheet once, the first time its feature is used.
const pending = new Map();

export function loadLazyStylesheet(href, datasetKey) {
  if (typeof document === 'undefined') return Promise.resolve();
  if (pending.has(href)) return pending.get(href);
  const selector = `link[data-${datasetKey.replace(/[A-Z]/g, letter => '-' + letter.toLowerCase())}]`;
  if (document.querySelector(selector)) return Promise.resolve();
  const promise = new Promise(resolve => {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = href;
    link.dataset[datasetKey] = '';
    link.addEventListener('load', resolve, { once: true });
    link.addEventListener('error', resolve, { once: true });
    document.head.append(link);
  });
  pending.set(href, promise);
  return promise;
}
