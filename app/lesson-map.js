// Map practice topics to curriculum lessons so a problem can point back at the concept.
export const lessonForTag = {
  array: 'arrays-loops',
  string: 'strings-regex',
  'hash-table': 'hash-maps',
  'two-pointers': 'two-pointers',
  'sliding-window': 'sliding-window',
  'binary-search': 'binary-search',
  stack: 'hash-maps',
  'linked-list': 'trees-graphs',
  tree: 'trees-graphs',
  graph: 'trees-graphs',
  'dynamic-programming': 'dynamic-programming',
  backtracking: 'recursion',
  recursion: 'recursion',
  greedy: 'complexity',
  sorting: 'arrays-loops',
  math: 'complexity',
  'bit-manipulation': 'values-types'
};

// Compact title/minutes metadata for the lessons Practice links to. This keeps
// the 48 KiB Learn curriculum out of the Practice boot graph.
const lessonDetails = {
  'reading-code': { title: 'Read code like a computer', minutes: 12 },
  'values-types': { title: 'Values, types, and the console', minutes: 12 },
  'arrays-loops': { title: 'Arrays and loops without fear', minutes: 15 },
  'objects-maps': { title: 'Objects, Maps, and counting things', minutes: 15 },
  'strings-regex': { title: 'Strings and a little regex', minutes: 14 },
  'hash-maps': { title: 'Hash maps: trade memory for speed', minutes: 18 },
  'two-pointers': { title: 'Two pointers: shrink the search space', minutes: 18 },
  'sliding-window': { title: 'Sliding windows: keep a running answer', minutes: 20 },
  'binary-search': { title: 'Binary search beyond sorted arrays', minutes: 20 },
  'trees-graphs': { title: 'Trees and graphs: visit everything once', minutes: 25 },
  'dynamic-programming': { title: 'Dynamic programming: reuse a subanswer', minutes: 25 },
  'recursion': { title: 'Recursion and backtracking, one frame at a time', minutes: 22 },
  'complexity': { title: 'Complexity you can defend', minutes: 16 }
};

export function lessonMeta(id) {
  const details = lessonDetails[id];
  return details ? { id, ...details } : null;
}

export function relatedLessons(tags = []) {
  return [...new Set(tags.map(tag => lessonForTag[String(tag).toLowerCase().replace(/\s+/g, '-')]).filter(Boolean))];
}
