// Shared text folding and collation for search, filters, and sorted lists.
// One Collator instance avoids building locale rules on every comparison.
const whitespace = /\s+/g;

/** Lowercase text and collapse whitespace to hyphens (slug-style search key). */
export function foldSearch(value) {
  return String(value ?? '').toLowerCase().replace(whitespace, '-');
}

/** Normalize a user query the same way for every catalog and filter. */
export function normalizeQuery(value) {
  return foldSearch(String(value ?? '').trim());
}

export const textCollator = new Intl.Collator();

/** Locale-aware text comparison using the shared collator. */
export function compareText(left, right) {
  return textCollator.compare(String(left ?? ''), String(right ?? ''));
}
