// Single source for the shared Codefield navigation.
//
// Keep this module free of DOM access so Node tests can verify every route
// link before the route build runs.

export const PRIMARY_GROUPS = [
  { name: 'Playground', href: './index.html', pages: ['index.html'] },
  { name: 'Learn', href: './learn.html', pages: ['learn.html', 'learn-v2.html', 'first-problem.html', 'beginner.html'] },
  { name: 'Practice', href: './problems-v2.html?mode=problem', pages: ['problems-v2.html', 'practice.html'] },
  { name: 'Programs', href: './problem-trails.html', pages: ['problem-trails.html', 'learning-paths.html', 'skill-explorer.html'] },
  { name: 'Board', href: './script-board.html', pages: ['script-board.html'] },
  { name: 'Scene Lab', href: './scene-lab.html', pages: ['scene-lab.html'] }
];

export const MORE_GROUPS = [
  { name: 'Books', href: './book-studio.html', pages: ['book-studio.html'] },
  { name: 'Web Lab', href: './web-lab.html', pages: ['web-lab.html'] },
  { name: 'Program Board', href: './program-board.html', pages: ['program-board.html'] },
  { name: 'Voice', href: './voice.html', pages: ['voice.html'] }
];

export const DESTINATION_SECTIONS = [
  {
    title: 'Learn',
    links: [
      { name: 'Learning Lab', href: './learning-lab.html' },
      { name: 'Bug Hunt', href: './bug-hunt.html' },
      { name: 'Rustlings, compared', href: './rustlings.html' },
      { name: 'Ruby Trail', href: './ruby-trail.html' },
      { name: 'Original challenges', href: './original-track.html' },
      { name: 'The Forge Line', href: './learn.html?lesson=forge-line-keeper-lamp' }
    ]
  },
  {
    title: 'Practice',
    links: [
      { name: 'Files', href: './projects.html' },
      { name: 'Problem Maker', href: './problem-maker.html' },
      { name: 'Content Pack Maker', href: './content-pack-maker.html' }
    ]
  },
  {
    title: 'Build',
    links: [
      { name: 'Algorithm Studio', href: './algorithm.html' },
      { name: 'Visual Studio', href: './visualization.html' },
      { name: 'Scene project', href: './scene-project.html' }
    ]
  },
  {
    title: 'Reference',
    links: [
      { name: 'Language reference', href: './language-reference.html' },
      { name: 'How it works', href: './how.html' },
      { name: 'Languages & runtimes', href: '#runtimes' },
      { name: 'UI history', href: './ui-history.html' },
      { name: 'Delivery board', href: './delivery-board.html' },
      { name: 'Phase One demo', href: './demo.html' },
      { name: 'Offline playground', href: './offline.html' }
    ]
  }
];

export function pageOfHref(href) {
  return String(href || '').split('?')[0].split('#')[0].replace(/^\.\//, '');
}

export function isPrimaryPage(path) {
  return PRIMARY_GROUPS.some(group => group.pages.includes(path));
}

export function isMorePage(path) {
  return MORE_GROUPS.some(group => group.pages.includes(path))
    || DESTINATION_SECTIONS.some(section => section.links.some(link => pageOfHref(link.href) === path));
}

// One coherent stroke icon set for every shared navigation destination.
// Keys match the labels in PRIMARY_GROUPS, MORE_GROUPS, DESTINATION_SECTIONS
// and the More/menu actions. The UI renders each path in a 24x24 viewBox.
export const NAV_ICONS = Object.freeze({
  Playground: 'M4 5h16v14H4zM9 9l6 3-6 3z',
  Learn: 'M4 5h6a2 2 0 0 1 2 2v12a2 2 0 0 0-2-2H4zM20 5h-6a2 2 0 0 0-2 2v12a2 2 0 0 1 2-2h6z',
  Practice: 'M9 7l-4 5 4 5M15 7l4 5-4 5M13 5l-2 14',
  Programs: 'M5 6h14M5 12h9M5 18h14M19 10v4',
  Board: 'M4 5h16v14H4zM9 5v14M15 5v14',
  'Scene Lab': 'M12 3l8 4.5v9L12 21l-8-4.5v-9zM12 12l8-4.5M12 12v9M12 12L4 7.5',
  Books: 'M5 4h10a4 4 0 0 1 4 4v12H9a4 4 0 0 1-4-4zM5 16a4 4 0 0 1 4-4h10',
  'Web Lab': 'M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18',
  'Program Board': 'M4 4h7v16H4zM13 4h7v7h-7zM13 13h7v7h-7z',
  Voice: 'M12 4a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V7a3 3 0 0 1 3-3zM5 11a7 7 0 0 0 14 0M12 18v3',
  'Learning Lab': 'M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3M8 15h8',
  'Bug Hunt': 'M8 7a4 4 0 0 1 8 0v7a4 4 0 0 1-8 0zM5 10h3M16 10h3M5 14h3M16 14h3M7 5l2 2M17 5l-2 2M7 19l2-2M17 19l-2-2M12 9v6',
  'Rustlings, compared': 'M12 3l2.5 5.5L20 10l-4.5 3.5L17 20l-5-3-5 3 1.5-6.5L4 10l5.5-1.5z',
  'Ruby Trail': 'M12 3l7 6-7 12L5 9zM5 9h14M9 9l3 12M15 9l-3 12M9 5l3 4 3-4',
  'Original challenges': 'M6 4v16M6 5h11l-2 4 2 4H6',
  'The Forge Line': 'M12 3c1 4 4 5 4 9a4 4 0 0 1-8 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 0-8zM6 20h12',
  Files: 'M3 6a2 2 0 0 1 2-2h5l2 3h7v11H3z',
  'Problem Maker': 'M12 5v14M5 12h14M4 4h16v16H4z',
  'Content Pack Maker': 'M4 8l8-4 8 4-8 4zM4 8v8l8 4 8-4V8M12 12v8',
  'Algorithm Studio': 'M5 7h14M5 12h14M5 17h14M8 4v6M16 9v6M10 14v6',
  'Visual Studio': 'M3 12s3-5 9-5 9 5 9 5-3 5-9 5-9-5-9-5zM12 9a3 3 0 1 0 0 6a3 3 0 0 0 0-6z',
  'Scene project': 'M4 6h16v12H4zM4 10h16M9 6v12',
  'Language reference': 'M8 8l-4 4 4 4M16 8l4 4-4 4M14 5l-4 14',
  'How it works': 'M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18zM12 11v6M12 7h.01',
  'Languages & runtimes': 'M7 5h10v4H7zM7 15h10v4H7zM12 9v6M4 7h3M17 7h3M4 17h3M17 17h3',
  'UI history': 'M4 12a8 8 0 1 0 3-6M4 4v5h5M12 8v5l3 2',
  'Delivery board': 'M4 5h16v14H4zM8 5v14M4 10h4M12 9h5M12 13h5',
  'Phase One demo': 'M12 4a8 8 0 1 0 0 16a8 8 0 0 0 0-16zM10 9l5 3-5 3z',
  'Offline playground': 'M5 17a4 4 0 0 1 1-8 6 6 0 0 1 11 1 4 4 0 0 1 1 7zM9 14l6 6M15 14l-6 6',
  More: 'M5 7h14M5 12h14M5 17h14',
  'Second display': 'M3 5h18v12H3zM8 21h8M12 17v4',
  'Motion mode': 'M12 3l2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5z'
});

export function navIconPath(name = '') {
  return NAV_ICONS[name] || NAV_ICONS.More;
}

/** Match a destination link, including required query values such as a lesson. */
export function destinationIsCurrent(href, locationLike = globalThis.location) {
  const raw = String(href || '').trim();
  if (!raw || raw.startsWith('#')) return false;
  const currentHref = typeof locationLike === 'string' ? locationLike : locationLike?.href || '';
  let target;
  let current;
  try {
    target = new URL(raw, 'https://codefield.local/app/');
    current = new URL(currentHref, 'https://codefield.local/app/');
  } catch {
    return false;
  }
  const targetPage = target.pathname.split('/').pop() || '';
  const currentPage = current.pathname.split('/').pop() || '';
  if (!targetPage || targetPage !== currentPage) return false;
  for (const [key, value] of target.searchParams) {
    if (value && current.searchParams.get(key) !== value) return false;
  }
  return true;
}

export const WORKSPACE_CONTEXT_KEY = 'codefield.workspace.return.v1';

const WORKSPACE_PAGES = new Set(PRIMARY_GROUPS.slice(0, 3).flatMap(group => group.pages));
const SAFE_CONTEXT_HREF = /^\.\/[A-Za-z0-9._-]+\.html(?:\?[A-Za-z0-9._~%&=+:-]*)?$/;

function contextStorage(storage) {
  if (storage) return storage;
  try { return globalThis.localStorage || null; } catch { return null; }
}

function safeContextHref(value, page) {
  const href = String(value || '').trim();
  if (!href || href.length > 1200 || !SAFE_CONTEXT_HREF.test(href) || /%(?:0[0-9a-f]|1[0-9a-f])/i.test(href)) return '';
  return pageOfHref(href) === page ? href : '';
}

/** Read the last visited task URL for each primary workspace. */
export function readWorkspaceContext(storage) {
  const target = contextStorage(storage);
  try {
    const raw = JSON.parse(target?.getItem(WORKSPACE_CONTEXT_KEY) || '{}');
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
    const context = {};
    for (const [page, href] of Object.entries(raw)) {
      if (!WORKSPACE_PAGES.has(page)) continue;
      const safe = safeContextHref(href, page);
      if (safe) context[page] = safe;
    }
    return context;
  } catch {
    return {};
  }
}

/** Store the current workspace task URL so the shared nav can return to it. */
export function rememberWorkspaceLocation(storage, locationLike = globalThis.location) {
  const target = contextStorage(storage);
  let url;
  try {
    url = new URL(String(locationLike?.href || ''), 'https://codefield.local/app/');
  } catch {
    return '';
  }
  const page = url.pathname.split('/').pop() || 'index.html';
  if (!WORKSPACE_PAGES.has(page)) return '';
  const href = safeContextHref('./' + page + url.search, page);
  if (!href || !target) return '';
  try {
    const context = readWorkspaceContext(target);
    context[page] = href;
    target.setItem(WORKSPACE_CONTEXT_KEY, JSON.stringify(context));
    return href;
  } catch {
    return '';
  }
}

/** Prefer the saved task URL for a primary group, then the default route. */
export function workspaceHrefFor(group, storage) {
  if (!group || typeof group !== 'object') return './index.html';
  const context = readWorkspaceContext(storage);
  for (const page of Array.isArray(group.pages) ? group.pages : []) {
    const saved = safeContextHref(context[page], page);
    if (saved) return saved;
  }
  return group.href || './index.html';
}
