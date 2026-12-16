// Per-language reference docs stay out of the boot graph. Each language is a
// small lazy chunk; results are cached so repeat searches do not refetch.
const loaders = {
  "c": () => import('./content/reference/c.js'),
  "go": () => import('./content/reference/go.js'),
  "elixir": () => import('./content/reference/elixir.js'),
  "java": () => import('./content/reference/java.js'),
  "crystal": () => import('./content/reference/crystal.js'),
  "python": () => import('./content/reference/python.js'),
  "csharp": () => import('./content/reference/csharp.js'),
  "cpp": () => import('./content/reference/cpp.js'),
  "rust": () => import('./content/reference/rust.js'),
  "ruby": () => import('./content/reference/ruby.js'),
  "javascript": () => import('./content/reference/javascript.js')
};
const promises = new Map();
const loaded = new Map();
export function docsReady(language) {
  return loaded.has(language);
}
export function loadedDocs(language) {
  return loaded.get(language) || [];
}
export function loadDocs(language) {
  if (loaded.has(language)) return Promise.resolve(loaded.get(language));
  const loader = loaders[language];
  if (!loader) return Promise.resolve([]);
  if (!promises.has(language)) {
    const pending = loader().then(module => {
      const docs = Array.isArray(module.docs) ? module.docs : [];
      loaded.set(language, docs);
      promises.delete(language);
      return docs;
    }).catch(error => {
      promises.delete(language);
      throw error;
    });
    promises.set(language, pending);
  }
  return promises.get(language);
}
