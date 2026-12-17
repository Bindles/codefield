// Deferred language tokenizers. JavaScript is the default Playground language
// and stays in the boot graph; every other highlighter loads on first use.
// Until a language module arrives, the editor paints plain source. When the
// module arrives, onTokenizerChange tells open editors to repaint with the
// loaded tokenizer.
import { tokenizeJavaScript } from './javascript.js';

const loaded = { javascript: tokenizeJavaScript };
const loaders = {
  ruby: () => import('./ruby.js').then(module => ({ ruby: module.tokenizeRuby, crystal: module.tokenizeRuby })),
  python: () => import('./python.js').then(module => ({ python: module.tokenizePython })),
  rust: () => import('./rust.js').then(module => ({ rust: module.tokenizeRust })),
  cpp: () => import('./cpp.js').then(module => ({ c: module.tokenizeCpp, cpp: module.tokenizeCpp, csharp: module.tokenizeCpp, java: module.tokenizeCpp })),
  go: () => import('./go-elixir.js').then(module => ({ go: module.tokenizeGo, elixir: module.tokenizeElixir }))
};
const groupOf = {
  javascript: 'javascript',
  ruby: 'ruby', crystal: 'ruby',
  python: 'python',
  rust: 'rust',
  c: 'cpp', cpp: 'cpp', csharp: 'cpp', java: 'cpp',
  go: 'go', elixir: 'go'
};
const pending = new Map();
const listeners = new Set();

export function onTokenizerChange(listener) {
  if (typeof listener !== 'function') return () => {};
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function tokenizerReady(language) {
  return Boolean(loaded[language]);
}

export function loadTokenizer(language) {
  const group = groupOf[language];
  if (!group) return Promise.resolve(null);
  if (loaded[language]) return Promise.resolve(loaded[language]);
  if (!pending.has(group)) {
    pending.set(group, loaders[group]().then(map => {
      Object.assign(loaded, map);
      pending.delete(group);
      for (const listener of [...listeners]) {
        try { listener(language); } catch {}
      }
    }).catch(error => {
      pending.delete(group);
      throw error;
    }));
  }
  return pending.get(group).then(() => loaded[language] || null);
}

function tokenizeWith(language, source, options) {
  const tokenizer = loaded[language];
  if (tokenizer) return tokenizer(source, options);
  void loadTokenizer(language).catch(() => {});
  return [{ text: String(source) }];
}

export const lazyTokenizers = Object.freeze(Object.fromEntries(
  Object.keys(groupOf).map(language => [language, source => tokenizeWith(language, source)])
));

export const lazyPlaygroundTokenizers = Object.freeze({
  ...lazyTokenizers,
  ruby: source => tokenizeWith('ruby', source, { autoInfer: false }),
  crystal: source => tokenizeWith('crystal', source, { autoInfer: false })
});
