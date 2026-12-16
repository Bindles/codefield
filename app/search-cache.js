// Small bounded LRU-style cache for derived search and sort results.
// The oldest entry is evicted when the limit is reached, so long-lived pages
// with changing queries keep a fixed memory ceiling.
export function createBoundedCache(limit = 64) {
  const max = Math.max(1, Number(limit) || 1);
  const entries = new Map();
  return {
    get(key) {
      if (!entries.has(key)) return undefined;
      const value = entries.get(key);
      entries.delete(key);
      entries.set(key, value);
      return value;
    },
    set(key, value) {
      if (entries.has(key)) entries.delete(key);
      entries.set(key, value);
      while (entries.size > max) entries.delete(entries.keys().next().value);
      return value;
    },
    delete(key) {
      return entries.delete(key);
    },
    clear() {
      entries.clear();
    },
    get size() {
      return entries.size;
    },
    get limit() {
      return max;
    }
  };
}
