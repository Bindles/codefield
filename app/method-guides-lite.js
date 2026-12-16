// Sync facade for method guides. The guide data lives in method-guides.js and
// loads as its own chunk after an editor or method-detail intent. Until then,
// fall back to the language's reference doc so copy is still useful.
let full = null;
let pending = null;
export function ensureMethodGuides() {
  if (full) return Promise.resolve(full);
  if (!pending) {
    pending = import('./method-guides.js').then(module => {
      full = module;
      return module;
    }).catch(error => {
      pending = null;
      throw error;
    });
  }
  return pending;
}
export function methodGuide(language, name, doc) {
  if (full) return full.methodGuide(language, name, doc);
  void ensureMethodGuides().catch(() => {});
  return {
    description: doc?.description || ('Explore ' + name + ' in the official language reference for its behavior, arguments, and return value.'),
    example: doc?.example || null
  };
}
