import {createBoundedCache} from './search-cache.js';
import {foldSearch, normalizeQuery} from './search-text.js';

export function seedDetail(problem) {
  const params = problem.params || [];
  const snippets = {
    javascript: problem.starter || '',
    ruby: '',
    python: '',
    python3: '',
    rust: '',
    c: '',
    cpp: '',
    csharp: '',
    java: '',
    crystal: '',
    go: '',
    elixir: '',
    ...(problem.snippets || {})
  };
  return {
    id: String(problem.number),
    number: problem.number,
    title: problem.title,
    slug: problem.id,
    difficulty: problem.difficulty,
    paidOnly: false,
    content: `<p>${problem.statement}</p>`,
    examples: problem.examples || [],
    hints: problem.hints || [],
    tags: (problem.tags || []).map(name => ({ name, slug: name.toLowerCase().replace(/\s+/g, '-') })),
    snippets,
    meta: JSON.stringify({ name: problem.functionName, params, return: problem.returns }),
    exampleTestcases: '',
    tests: problem.tests,
    functionName: problem.functionName,
    params,
    returns: problem.returns,
    starter: problem.starter,
    solution: problem.solution,
    solutions: problem.solutions || {},
    language: problem.language,
    categoryTitle: 'Codefield practice',
    url: problem.url,
    source: 'seed'
  };
}

// A catalog item is normalized once (per object) instead of once per query.
// The cached record keeps its source fields so an edited item invalidates.
const itemFields = new WeakMap();
const queryCache = createBoundedCache(128);
const resultCaches = new WeakMap();

function produceFields(item) {
  const raw = item && typeof item === 'object' ? item : {};
  const rawTags = Array.isArray(raw.tags) ? raw.tags : [];
  const tagSlugs = [];
  const tagNames = [];
  const tagSet = new Set();
  for (const topic of rawTags) {
    if (!topic) continue;
    const slug = String(topic.slug || '').toLowerCase();
    const name = foldSearch(topic.name || '');
    if (slug) {
      tagSlugs.push(slug);
      tagSet.add(slug);
    }
    if (name) {
      tagNames.push(name);
      tagSet.add(name);
    }
  }
  return {
    title: raw.title,
    difficulty: raw.difficulty,
    slug: raw.slug,
    id: raw.id,
    tags: rawTags,
    tagsLength: rawTags.length,
    idValue: raw.id,
    slugKey: String(raw.slug || ''),
    titleKey: foldSearch(raw.title || ''),
    difficultyKey: String(raw.difficulty || '').toLowerCase(),
    tagSet,
    tagText: tagSlugs.length || tagNames.length ? [...tagSlugs, ...tagNames].join('\n') : ''
  };
}

function fieldsFor(item) {
  if (!item || typeof item !== 'object') return produceFields(item);
  const cached = itemFields.get(item);
  if (cached &&
      cached.title === item.title &&
      cached.difficulty === item.difficulty &&
      cached.slug === item.slug &&
      cached.id === item.id &&
      cached.tags === item.tags &&
      cached.tagsLength === (Array.isArray(item.tags) ? item.tags.length : 0)) {
    return cached;
  }
  const fields = produceFields(item);
  itemFields.set(item, fields);
  return fields;
}

function resultCacheFor(questions) {
  if (!questions || typeof questions !== 'object') return null;
  let cache = resultCaches.get(questions);
  if (!cache) {
    cache = createBoundedCache(16);
    resultCaches.set(questions, cache);
  }
  return cache;
}

export function filterCatalog(questions, {query='', difficulty='', tag='', skip=0, limit=60}) {
  const rawQuery = String(query ?? '');
  let needle = queryCache.get(rawQuery);
  if (needle === undefined) needle = queryCache.set(rawQuery, normalizeQuery(rawQuery));
  const wantedTag = String(tag || '').trim().toLowerCase();
  const difficultyKey = String(difficulty ?? '').toLowerCase();
  const key = `${needle}\u0000${difficultyKey}\u0000${wantedTag}`;
  const cache = resultCacheFor(questions);
  const length = questions.length;
  const first = questions[0];
  const last = questions[length - 1];
  const cached = cache?.get(key);
  let matches;
  if (cached && cached.length === length && cached.first === first && cached.last === last) {
    matches = cached.matches;
  } else {
    matches = questions.filter(item => {
      const fields = fieldsFor(item);
      const difficultyHit = !difficultyKey || fields.difficultyKey === difficultyKey;
      const tagHit = !wantedTag || fields.tagSet.has(wantedTag);
      const queryHit = !needle || fields.idValue === needle || fields.slugKey.includes(needle) ||
        fields.titleKey.includes(needle) || fields.tagText.includes(needle);
      return difficultyHit && tagHit && queryHit;
    });
    cache?.set(key, {length, first, last, matches});
  }
  const offset = Number(skip);
  return {total:matches.length, questions:matches.slice(offset, offset + Number(limit)), source:'snapshot'};
}
