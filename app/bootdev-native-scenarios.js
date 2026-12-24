// Fixture state for the native Boot.dev shell, Git, and SQL runners.
// Everything here is deterministic and local; no host filesystem or git
// repository is touched.

export const HOME = '/home/learner';
export const SHELL_PATH = '/usr/local/bin:/usr/bin:/bin';
export const SHELL_DATE = 'Dec 19 10:00';

const FILE = (content, options = {}) => ({
  type: 'file',
  content,
  mode: options.mode || 'rw-r--r--',
  owner: options.owner || 'learner',
  group: options.group || 'staff',
  size: Number.isFinite(options.size) ? options.size : content.length,
  date: options.date || SHELL_DATE
});
const DIR = () => ({
  type: 'dir',
  mode: 'rwxr-xr-x',
  owner: 'learner',
  group: 'staff',
  size: 4096,
  date: SHELL_DATE
});

/** Fresh virtual filesystem for one shell run. */
export function createShellFiles() {
  const files = new Map();
  for (const directory of [
    '/', '/home', HOME, `${HOME}/books`, `${HOME}/notes`, `${HOME}/notes/sub`,
    `${HOME}/logs`, `${HOME}/logs/deep`
  ]) files.set(directory, DIR());
  files.set(`${HOME}/books/guide.txt`, FILE('Chapter 1\nChapter 2\n'));
  files.set(`${HOME}/notes/plan.txt`, FILE('read 20 pages\nwrite one example\n'));
  files.set(`${HOME}/notes/a.txt`, FILE('alpha\n'));
  files.set(`${HOME}/notes/b.md`, FILE('# notes\n'));
  files.set(`${HOME}/notes/sub/c.txt`, FILE('gamma\n'));
  files.set(`${HOME}/logs/app.log`, FILE('boot\n'));
  files.set(`${HOME}/logs/deep/trace.log`, FILE('deep\n'));
  files.set(`${HOME}/books.txt`, FILE('the whale\nthe sea\na bird\na whale shark\n'));
  files.set(`${HOME}/run.sh`, FILE('echo "run.sh is executable"\n', { mode: 'rwxr-xr-x', size: 84 }));
  return files;
}

// SQL base tables used by the query lessons.
export const SQL_ORDERS_SCHEMA = `CREATE TABLE orders (
  id INTEGER PRIMARY KEY,
  user_id INTEGER NOT NULL,
  total_cents INTEGER NOT NULL CHECK (total_cents >= 0)
);`;

export const SQL_ORDERS_SEED = `INSERT INTO orders (id, user_id, total_cents) VALUES
  (10, 1, 3000),
  (11, 1, 2500),
  (12, 2, 5000),
  (13, 1, 100);`;

export const SQL_RELATIONS_SCHEMA = `CREATE TABLE users (
  id INTEGER PRIMARY KEY,
  email TEXT NOT NULL UNIQUE
);

CREATE TABLE orders (
  id INTEGER PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id),
  total_cents INTEGER NOT NULL CHECK (total_cents >= 0)
);`;

export const SQL_JOIN_SETUP = `CREATE TABLE users (
  id INTEGER PRIMARY KEY,
  email TEXT NOT NULL
);
CREATE TABLE orders (
  id INTEGER PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id),
  total_cents INTEGER NOT NULL
);
INSERT INTO users (id, email) VALUES (1, 'ann@example.com'), (2, 'ben@example.com');
INSERT INTO orders (id, user_id, total_cents) VALUES (10, 1, 2500), (11, 1, 500);`;

/**
 * Setup SQL for one lesson code section. Trace fixtures are self-contained
 * scripts, so a fixture id always gets an empty setup.
 */
export function sqlSetupFor({ lessonId = '', fixtureId = '', code = '' } = {}) {
  if (fixtureId) return '';
  const source = String(code || '');
  if (lessonId === 'bd-sql-relations') {
    return /CREATE\s+TABLE/i.test(source) ? '' : SQL_RELATIONS_SCHEMA;
  }
  if (lessonId === 'bd-sql-where') {
    return `${SQL_ORDERS_SCHEMA}\n${SQL_ORDERS_SEED}`;
  }
  if (lessonId === 'bd-sql-join') {
    return SQL_JOIN_SETUP;
  }
  if (lessonId === 'bd-sql-indexes') {
    const index = 'CREATE INDEX idx_orders_user ON orders (user_id);';
    return /EXPLAIN\s+QUERY\s+PLAN/i.test(source)
      ? `${SQL_ORDERS_SCHEMA}\n${SQL_ORDERS_SEED}`
      : `${SQL_ORDERS_SCHEMA}\n${SQL_ORDERS_SEED}\n${index}`;
  }
  return '';
}

// Git lesson scenarios. The preset ids match the lesson examples so
// `git log --oneline --graph` prints the same history on every run.
export const GIT_INITIAL = '9b1e4d2';
export const GIT_NOTES = '3f2a1c9';
export const GIT_FEATURE = '4a7c9e1';

export function gitScenarioFor({ lessonId = '', fixtureId = '' } = {}) {
  const key = lessonId || String(fixtureId || '').replace(/-trace$/, '');
  if (key === 'bd-git-branch' || String(fixtureId).startsWith('bd-git-branch')) {
    const commits = new Map([
      [GIT_NOTES, { id: GIT_NOTES, message: 'Initial commit', parents: [] }]
    ]);
    return {
      kind: 'branch',
      repo: `${HOME}/notes`,
      commits,
      branches: new Map([['main', GIT_NOTES]]),
      head: 'main',
      worktree: new Map([['notes.txt', 'week 1 notes\nmore notes\n']]),
      baseFiles: new Map([['notes.txt', 'week 1 notes\n']]),
      staged: new Set(),
      conflicted: false,
      notesCommitId: GIT_FEATURE
    };
  }
  if (key === 'bd-git-merge' || String(fixtureId).startsWith('bd-git-merge')) {
    const commits = new Map([
      [GIT_INITIAL, { id: GIT_INITIAL, message: 'Base price', parents: [] }],
      [GIT_NOTES, { id: GIT_NOTES, message: 'Main sets price', parents: [GIT_INITIAL] }],
      [GIT_FEATURE, { id: GIT_FEATURE, message: 'Feature sets price', parents: [GIT_INITIAL] }]
    ]);
    return {
      kind: 'merge',
      repo: `${HOME}/notes`,
      commits,
      branches: new Map([['main', GIT_NOTES], ['feature', GIT_FEATURE]]),
      head: 'feature',
      worktree: new Map([['notes.txt', 'week 1 notes\nprice = 12\n']]),
      baseFiles: new Map([['notes.txt', 'week 1 notes\nprice = 5\n']]),
      mainFiles: new Map([['notes.txt', 'week 1 notes\nprice = 10\n']]),
      featureFiles: new Map([['notes.txt', 'week 1 notes\nprice = 12\n']]),
      staged: new Set(),
      conflicted: false,
      notesCommitId: ''
    };
  }
  // Default: bd-git-commit.
  const commits = new Map([
    [GIT_INITIAL, { id: GIT_INITIAL, message: 'Initial commit', parents: [] }]
  ]);
  return {
    kind: 'commit',
    repo: `${HOME}/notes`,
    commits,
    branches: new Map([['main', GIT_INITIAL]]),
    head: 'main',
    worktree: new Map([['notes.txt', 'week 1 notes\nread one chapter\n']]),
    baseFiles: new Map([['notes.txt', 'week 1 notes\n']]),
    staged: new Set(),
    conflicted: false,
    notesCommitId: GIT_NOTES
  };
}
