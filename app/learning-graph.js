// Codefield 2.0 learning graph: pure concept catalog and lookups.
//
// No DOM, no storage, no scheduling. The graph names shared concepts, their
// prerequisites, and the evidence levels a learner can reach. Existing
// learning-loop-model.js owns mastery projection and next-best-action; this
// module only provides the concept catalog they read.

export const CONCEPT_LEVELS = Object.freeze([
  {id: 'recognize', label: 'Recognize', rank: 1, description: 'Choose the right idea in a quiz or match.'},
  {id: 'predict', label: 'Predict', rank: 2, description: 'Commit to output or next state before running.'},
  {id: 'trace', label: 'Trace', rank: 3, description: 'Read a real trace and explain what changed and why.'},
  {id: 'debug', label: 'Debug', rank: 4, description: 'Find and fix a cause with a test or trace.'},
  {id: 'build', label: 'Build', rank: 5, description: 'Write a working program that passes tests.'},
  {id: 'explain', label: 'Explain', rank: 6, description: 'Teach the idea back in plain words.'},
  {id: 'transfer', label: 'Transfer', rank: 7, description: 'Use the idea later in a new context or language.'}
]);

export const EVIDENCE_RESULTS = Object.freeze(['pass', 'fail', 'partial']);

export const STAGE_DEFINITIONS = Object.freeze([
  {id: 0, slug: 'start', title: 'Start and study', hours: 2},
  {id: 1, slug: 'foundations', title: 'Programming foundations', hours: 28},
  {id: 2, slug: 'read-trace-debug', title: 'Read, trace, debug', hours: 16},
  {id: 3, slug: 'data-patterns', title: 'Data and patterns', hours: 34},
  {id: 4, slug: 'sql-data', title: 'SQL and data modeling', hours: 18},
  {id: 5, slug: 'backend', title: 'Git, Linux, and HTTP backend', hours: 36},
  {id: 6, slug: 'systems', title: 'Systems language and concurrency', hours: 32},
  {id: 7, slug: 'production', title: 'Production and capstone', hours: 40},
  {id: 8, slug: 'career', title: 'Interview and career', hours: 18}
]);

const LEVEL_IDS = CONCEPT_LEVELS.map(item => item.id);
const LEVEL_RANK = new Map(CONCEPT_LEVELS.map(item => [item.id, item.rank]));
const STAGE_BY_ID = new Map(STAGE_DEFINITIONS.map(item => [item.id, item]));
const SLUG_PATTERN = /^[a-z][a-z0-9-]*$/;

function concept(definition) {
  return Object.freeze({
    id: definition.id,
    title: definition.title,
    stage: definition.stage,
    prerequisites: Object.freeze([...(definition.prerequisites || [])]),
    languageNeutral: definition.languageNeutral !== false,
    misconceptions: Object.freeze([...(definition.misconceptions || [])]),
    resourceRefs: Object.freeze([...(definition.resourceRefs || [])]),
    lessonIds: Object.freeze([...(definition.lessonIds || [])]),
    projectIds: Object.freeze([...(definition.projectIds || [])])
  });
}

// Stage 0–2 seed concepts. Later stages are added by the same shape when their
// lessons are migrated; the catalog stays valid when a stage is still empty.
export const CONCEPTS = Object.freeze([
  concept({
    id: 'run-and-read',
    title: 'Run code and read its output',
    stage: 0,
    prerequisites: [],
    misconceptions: ['The editor runs code as soon as I type.'],
    resourceRefs: ['https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Scripting/What_is_JavaScript'],
    lessonIds: ['welcome', 'reading-code']
  }),
  concept({
    id: 'predict-before-run',
    title: 'Predict before you run',
    stage: 0,
    prerequisites: ['run-and-read'],
    misconceptions: ['Reading the output is the same as predicting it.'],
    resourceRefs: ['https://journals.sagepub.com/doi/full/10.1177/1529100612453266'],
    lessonIds: ['welcome']
  }),
  concept({
    id: 'study-loop',
    title: 'Use a predict, review, explain study loop',
    stage: 0,
    prerequisites: [],
    misconceptions: ['Rereading is the best way to remember.'],
    resourceRefs: ['https://www.nature.com/articles/s44159-022-00089-1'],
    lessonIds: ['ltl-01-loop', 'ltl-05-retrieval', 'ltl-06-spacing']
  }),
  concept({
    id: 'values-and-types',
    title: 'Values and types',
    stage: 1,
    prerequisites: ['run-and-read'],
    misconceptions: ['All numbers are the same kind of value.', 'A string that looks like a number is a number.'],
    resourceRefs: ['https://developer.mozilla.org/en-US/docs/Web/JavaScript/Data_structures'],
    lessonIds: ['values-types', 'bd-py-types']
  }),
  concept({
    id: 'variables-and-mutation',
    title: 'Variables and mutation',
    stage: 1,
    prerequisites: ['values-and-types'],
    misconceptions: ['Assignment compares two values instead of storing one.'],
    resourceRefs: ['https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/Assignment'],
    lessonIds: ['values-types', 'bd-py-variables']
  }),
  concept({
    id: 'functions-and-scope',
    title: 'Functions, returns, and scope',
    stage: 1,
    prerequisites: ['variables-and-mutation'],
    misconceptions: ['Printing a value is the same as returning it.', 'A parameter is visible outside the function.'],
    resourceRefs: ['https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Functions'],
    lessonIds: ['functions-scope', 'bd-py-functions', 'bd-py-scope']
  }),
  concept({
    id: 'arrays-and-loops',
    title: 'Arrays and loops',
    stage: 1,
    prerequisites: ['variables-and-mutation'],
    misconceptions: ['A loop always visits the last item.', 'Changing a copy changes the original array.'],
    resourceRefs: ['https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Loops_and_iteration'],
    lessonIds: ['arrays-loops', 'bd-py-lists']
  }),
  concept({
    id: 'objects-and-maps',
    title: 'Objects and maps',
    stage: 1,
    prerequisites: ['arrays-and-loops'],
    misconceptions: ['A missing object key throws an error immediately.', 'Two equal-looking objects are the same reference.'],
    resourceRefs: ['https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Working_with_objects'],
    lessonIds: ['objects-maps', 'bd-py-dicts']
  }),
  concept({
    id: 'strings-and-text',
    title: 'Strings and text processing',
    stage: 1,
    prerequisites: ['arrays-and-loops'],
    misconceptions: ['Strings are arrays you can change in place.'],
    resourceRefs: ['https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Text_formatting'],
    lessonIds: ['strings-regex', 'bd-py-strings']
  }),
  concept({
    id: 'problem-contract',
    title: 'Read a function contract and test it',
    stage: 1,
    prerequisites: ['functions-and-scope'],
    misconceptions: ['Passing the sample input means the function is correct.'],
    resourceRefs: ['https://developer.mozilla.org/en-US/docs/Glossary/Parameter'],
    lessonIds: ['problem-contract']
  }),
  concept({
    id: 'files-and-errors',
    title: 'Read input files and handle errors',
    stage: 1,
    prerequisites: ['functions-and-scope'],
    misconceptions: ['A missing file returns an empty string.'],
    resourceRefs: ['https://docs.ruby-lang.org/en/master/File.html'],
    lessonIds: ['ruby-files', 'bd-py-files', 'bd-py-files-missing'],
    projectIds: ['bookbot']
  }),
  concept({
    id: 'tracing-state',
    title: 'Trace state line by line',
    stage: 2,
    prerequisites: ['variables-and-mutation', 'arrays-and-loops'],
    misconceptions: ['A trace only shows the final output.'],
    resourceRefs: ['https://pythontutor.com/render.html'],
    lessonIds: ['reading-code', 'debugging-tests', 'bd-debug-errors', 'bd-debug-error-types', 'bd-debug-frames', 'bd-debug-logs', 'bd-debug-structured-logs', 'bd-debug-assertions']
  }),
  concept({
    id: 'aliasing-and-references',
    title: 'Aliasing and shared references',
    stage: 2,
    prerequisites: ['tracing-state', 'objects-and-maps'],
    misconceptions: ['Assigning one object to another makes an independent copy.'],
    resourceRefs: ['https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object'],
    lessonIds: ['objects-maps', 'bd-models-references']
  }),
  concept({
    id: 'debugging-with-tests',
    title: 'Debug with a failing test and a trace',
    stage: 2,
    prerequisites: ['tracing-state', 'functions-and-scope'],
    misconceptions: ['Changing code until the sample passes is a fix.'],
    resourceRefs: ['https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Scripting/Debugging_JavaScript'],
    lessonIds: ['debugging-tests', 'bd-debug-reproduce'],
    projectIds: ['fix-it-pack']
  }),
  concept({
    id: 'recursion-basics',
    title: 'Recursion: base case and call stack',
    stage: 2,
    prerequisites: ['functions-and-scope'],
    misconceptions: ['Recursion runs every call at the same time.'],
    resourceRefs: ['https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Functions#recursion'],
    lessonIds: ['recursion']
  }),
  concept({
    id: 'complexity-basics',
    title: 'Describe time and space cost',
    stage: 2,
    prerequisites: ['arrays-and-loops'],
    misconceptions: ['A faster computer removes the need to choose a better algorithm.'],
    resourceRefs: ['https://developer.mozilla.org/en-US/docs/Glossary/Time_complexity'],
    lessonIds: ['complexity']
  }),
  concept({
    id: 'arrays-hash-maps-sets',
    title: 'Arrays, hash maps and sets',
    stage: 3,
    prerequisites: ['arrays-and-loops', 'objects-and-maps'],
    misconceptions: ['A hash map keeps the order of insertion for every operation.'],
    resourceRefs: ['https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Map']
  }),
  concept({
    id: 'two-pointers',
    title: 'Two pointers over a sequence',
    stage: 3,
    prerequisites: ['arrays-and-loops', 'complexity-basics'],
    misconceptions: ['Moving both pointers forward always skips no valid answer.'],
    resourceRefs: ['https://leetcode.com/articles/two-pointer-technique/']
  }),
  concept({
    id: 'sliding-window',
    title: 'Sliding window',
    stage: 3,
    prerequisites: ['two-pointers', 'arrays-hash-maps-sets'],
    misconceptions: ['A window sum must be recomputed from the start on every step.'],
    resourceRefs: ['https://en.wikipedia.org/wiki/Two_pointers']
  }),
  concept({
    id: 'binary-search',
    title: 'Binary search and invariants',
    stage: 3,
    prerequisites: ['arrays-and-loops', 'complexity-basics'],
    misconceptions: ['Binary search needs no sorted input.'],
    resourceRefs: ['https://en.wikipedia.org/wiki/Binary_search']
  }),
  concept({
    id: 'stacks-queues-linked-lists',
    title: 'Stacks, queues and linked lists',
    stage: 3,
    prerequisites: ['arrays-hash-maps-sets', 'aliasing-and-references'],
    misconceptions: ['A linked list lets you find the nth node in one step.'],
    resourceRefs: ['https://en.wikipedia.org/wiki/Queue_(abstract_data_type)']
  }),
  concept({
    id: 'trees-and-graphs',
    title: 'Trees, graphs, BFS and DFS',
    stage: 3,
    prerequisites: ['stacks-queues-linked-lists', 'recursion-basics'],
    misconceptions: ['Visiting nodes without a visited set always terminates.'],
    resourceRefs: ['https://en.wikipedia.org/wiki/Depth-first_search']
  }),
  concept({
    id: 'backtracking-and-dp-basics',
    title: 'Backtracking and dynamic programming basics',
    stage: 3,
    prerequisites: ['trees-and-graphs', 'recursion-basics'],
    misconceptions: ['Memoization changes the result instead of only the cost.'],
    resourceRefs: ['https://en.wikipedia.org/wiki/Dynamic_programming']
  }),
  concept({
    id: 'sql-tables-and-keys',
    title: 'Tables, keys and relationships',
    stage: 4,
    prerequisites: ['arrays-hash-maps-sets'],
    misconceptions: ['A primary key is only a unique label with no constraint.'],
    resourceRefs: ['https://www.sqlite.org/lang_createtable.html'],
    lessonIds: ['bd-sql-relations', 'bd-sql-payments', 'bd-sql-constraints', 'bd-sql-crud']
  }),
  concept({
    id: 'sql-select-filter-sort',
    title: 'SELECT, filter, sort and limit',
    stage: 4,
    prerequisites: ['sql-tables-and-keys'],
    misconceptions: ['WHERE runs after GROUP BY because it is written first.'],
    resourceRefs: ['https://www.sqlite.org/lang_select.html'],
    lessonIds: ['bd-sql-where']
  }),
  concept({
    id: 'sql-joins-and-aggregation',
    title: 'Joins and GROUP BY aggregation',
    stage: 4,
    prerequisites: ['sql-select-filter-sort'],
    misconceptions: ['INNER JOIN keeps unmatched rows.'],
    resourceRefs: ['https://www.sqlite.org/lang_select.html#fromclause'],
    lessonIds: ['bd-sql-join']
  }),
  concept({
    id: 'sql-null-cte-indexes',
    title: 'NULL rules, CTEs, indexes and transactions',
    stage: 4,
    prerequisites: ['sql-joins-and-aggregation'],
    misconceptions: ['An index always makes an insert faster.'],
    resourceRefs: ['https://www.sqlite.org/lang_with.html'],
    lessonIds: ['bd-sql-indexes']
  }),
  concept({
    id: 'shell-and-files',
    title: 'Shell navigation, permissions and processes',
    stage: 5,
    prerequisites: ['run-and-read'],
    misconceptions: ['A relative path starts at the filesystem root.'],
    resourceRefs: ['https://www.gnu.org/software/coreutils/manual/coreutils.html'],
    lessonIds: ['bd-linux-files', 'bd-linux-pipes', 'bd-linux-permissions', 'bd-linux-find', 'bd-linux-packages', 'bd-linux-ls', 'bd-linux-quotes']
  }),
  concept({
    id: 'git-commits-branches-merges',
    title: 'Git commits, branches, merges and conflicts',
    stage: 5,
    prerequisites: ['shell-and-files'],
    misconceptions: ['A merge always keeps the newer file byte for byte.'],
    resourceRefs: ['https://git-scm.com/book/en/v2'],
    lessonIds: ['bd-git-commit', 'bd-git-branch', 'bd-git-merge', 'bd-git-init', 'bd-git-stage', 'bd-git-message', 'bd-git-history']
  }),
  concept({
    id: 'http-methods-and-status',
    title: 'HTTP methods, status codes and headers',
    stage: 5,
    prerequisites: ['shell-and-files'],
    misconceptions: ['A 200 status means the request did what the caller wanted.'],
    resourceRefs: ['https://developer.mozilla.org/en-US/docs/Web/HTTP/Status']
  }),
  concept({
    id: 'rest-validation-auth',
    title: 'REST, validation, auth and sessions',
    stage: 5,
    prerequisites: ['http-methods-and-status', 'sql-tables-and-keys'],
    misconceptions: ['A client-side check removes the need for a server-side check.'],
    resourceRefs: ['https://owasp.org/www-project-top-ten/']
  }),
  concept({
    id: 'memory-and-ownership',
    title: 'Stack, heap and ownership',
    stage: 6,
    prerequisites: ['aliasing-and-references'],
    misconceptions: ['Copying a reference copies the value behind it.'],
    resourceRefs: ['https://doc.rust-lang.org/book/ch04-00-understanding-ownership.html'],
    lessonIds: ['bd-models-stack', 'bd-models-bits', 'bd-models-integers', 'bd-models-floats', 'bd-models-text', 'bd-models-values', 'bd-models-memory']
  }),
  concept({
    id: 'concurrency-and-races',
    title: 'Concurrency, races and benchmarking',
    stage: 6,
    prerequisites: ['memory-and-ownership', 'complexity-basics'],
    misconceptions: ['Concurrent tasks always observe each other\'s writes in order.'],
    resourceRefs: ['https://go.dev/doc/effective_go#concurrency'],
    lessonIds: ['bd-go-concurrency']
  }),
  concept({
    id: 'config-and-secrets',
    title: 'Configuration, secrets and environment variables',
    stage: 7,
    prerequisites: ['shell-and-files'],
    misconceptions: ['Secrets committed to git can be removed by a later commit.'],
    resourceRefs: ['https://12factor.net/config']
  }),
  concept({
    id: 'ci-logging-observability',
    title: 'Tests in CI, structured logs and health checks',
    stage: 7,
    prerequisites: ['git-commits-branches-merges', 'rest-validation-auth'],
    misconceptions: ['A passing test run proves production is healthy.'],
    resourceRefs: ['https://12factor.net/logs']
  }),
  concept({
    id: 'deploy-backup-recovery',
    title: 'Deployment, backup and recovery',
    stage: 7,
    prerequisites: ['ci-logging-observability', 'config-and-secrets'],
    misconceptions: ['A backup is safe before someone restores it once.'],
    resourceRefs: ['https://12factor.net/backing-services']
  }),
  concept({
    id: 'communicate-and-interview',
    title: 'Solve aloud, clarify and explain tradeoffs',
    stage: 8,
    prerequisites: ['complexity-basics', 'tracing-state'],
    misconceptions: ['Starting to code before clarifying requirements saves time.'],
    resourceRefs: ['https://en.wikipedia.org/wiki/System_design']
  }),
  concept({
    id: 'portfolio-evidence',
    title: 'Portfolio and evidence of work',
    stage: 8,
    prerequisites: ['communicate-and-interview', 'deploy-backup-recovery'],
    misconceptions: ['A list of projects replaces measured evidence.'],
    resourceRefs: ['https://github.com/readme/guides']
  }),
  concept({
    id: 'python-control-flow',
    title: 'Conditionals and loops in Python',
    stage: 1,
    prerequisites: ['variables-and-mutation'],
    misconceptions: ['Every if line in a chain runs.'],
    resourceRefs: ['https://docs.python.org/3/tutorial/controlflow.html'],
    lessonIds: ['bd-py-conditionals', 'bd-py-bug-hunt-branch', 'bd-py-loops', 'bd-py-while-until', 'bd-py-early-return']
  }),
  concept({
    id: 'python-classes-and-objects',
    title: 'Classes and objects in Python',
    stage: 1,
    prerequisites: ['functions-and-scope'],
    misconceptions: ['self is a special variable passed by the caller.'],
    resourceRefs: ['https://docs.python.org/3/tutorial/classes.html'],
    lessonIds: ['bd-py-oop-intro', 'bd-py-classes']
  }),
  concept({
    id: 'go-types-and-errors',
    title: 'Go types and error handling',
    stage: 6,
    prerequisites: ['functions-and-scope'],
    misconceptions: ['An ignored Go error can be handled later.'],
    resourceRefs: ['https://go.dev/doc/effective_go'],
    lessonIds: ['bd-go-basics', 'bd-go-errors', 'bd-go-variables', 'bd-go-functions', 'bd-go-if', 'bd-go-for', 'bd-go-switch']
  })
]);

const CONCEPT_BY_ID = new Map(CONCEPTS.map(item => [item.id, item]));

export function normalizeLevelId(value) {
  return LEVEL_IDS.includes(value) ? value : '';
}

export function isEvidenceResult(value) {
  return EVIDENCE_RESULTS.includes(value);
}

export function evidenceRank(level) {
  return LEVEL_RANK.get(level) || 0;
}

export function listConcepts({stage = null} = {}) {
  if (stage === null || stage === undefined) return [...CONCEPTS];
  return CONCEPTS.filter(item => item.stage === Number(stage));
}

export function getConcept(id) {
  return CONCEPT_BY_ID.get(String(id || '')) || null;
}

export function stageForConcept(id) {
  const item = getConcept(id);
  return item ? STAGE_BY_ID.get(item.stage) || null : null;
}

export function conceptsForLesson(lessonId) {
  const id = String(lessonId || '');
  if (!id) return [];
  return CONCEPTS.filter(item => item.lessonIds.includes(id));
}

/** Direct prerequisite concepts, in catalog order. */
export function prerequisitesFor(id) {
  const item = getConcept(id);
  if (!item) return [];
  return item.prerequisites.map(prereq => CONCEPT_BY_ID.get(prereq)).filter(Boolean);
}

/** All prerequisite ids in prerequisite-first order, without the concept itself. */
export function conceptOrder(id) {
  const ordered = [];
  const visiting = new Set();
  const visited = new Set();
  const visit = currentId => {
    if (visited.has(currentId) || visiting.has(currentId)) return;
    const current = getConcept(currentId);
    if (!current) return;
    visiting.add(currentId);
    for (const prereq of current.prerequisites) visit(prereq);
    visiting.delete(currentId);
    visited.add(currentId);
    ordered.push(currentId);
  };
  visit(String(id || ''));
  return ordered.filter(item => item !== id);
}

function slug(value) {
  return typeof value === 'string' && SLUG_PATTERN.test(value) && value.length <= 80;
}

/**
 * Validate a concept catalog. Returns every issue it can find. The shipped
 * catalog must always pass; pack authors can call this on their own concepts.
 */
export function validateConceptCatalog(concepts = CONCEPTS) {
  const issues = [];
  if (!Array.isArray(concepts) || !concepts.length) {
    return {ok: false, issues: [{path: '', message: 'concept catalog must be a non-empty array'}]};
  }
  const ids = new Set();
  concepts.forEach((item, index) => {
    const path = `concepts[${index}]`;
    if (!item || typeof item !== 'object') {
      issues.push({path, message: 'must be an object'});
      return;
    }
    if (!slug(item.id)) issues.push({path: `${path}.id`, message: 'must be a lowercase slug'});
    else if (ids.has(item.id)) issues.push({path: `${path}.id`, message: `duplicates concept id "${item.id}"`});
    else ids.add(item.id);
    if (typeof item.title !== 'string' || !item.title.trim()) issues.push({path: `${path}.title`, message: 'is required'});
    if (!Number.isInteger(item.stage) || !STAGE_BY_ID.has(item.stage)) {
      issues.push({path: `${path}.stage`, message: 'must be an integer from 0 to 8'});
    }
    for (const field of ['prerequisites', 'misconceptions', 'resourceRefs', 'lessonIds', 'projectIds']) {
      if (item[field] !== undefined && !Array.isArray(item[field])) {
        issues.push({path: `${path}.${field}`, message: 'must be an array'});
      }
    }
    if (item.languageNeutral !== undefined && typeof item.languageNeutral !== 'boolean') {
      issues.push({path: `${path}.languageNeutral`, message: 'must be true or false'});
    }
  });
  const byId = new Map(concepts.filter(item => item && slug(item.id)).map(item => [item.id, item]));
  for (const item of byId.values()) {
    const prereqs = Array.isArray(item.prerequisites) ? item.prerequisites : [];
    for (const prereq of prereqs) {
      if (prereq === item.id) issues.push({path: `concepts.${item.id}.prerequisites`, message: 'cannot list itself'});
      else if (!byId.has(prereq)) issues.push({path: `concepts.${item.id}.prerequisites`, message: `references missing concept "${prereq}"`});
    }
  }
  const state = new Map();
  const stack = [];
  const visit = id => {
    const status = state.get(id);
    if (status === 2) return;
    if (status === 1) {
      const start = stack.indexOf(id);
      const cycle = [...stack.slice(start < 0 ? 0 : start), id];
      issues.push({path: `concepts.${id}.prerequisites`, message: `creates a cycle: ${cycle.join(' -> ')}`});
      return;
    }
    state.set(id, 1);
    stack.push(id);
    const item = byId.get(id);
    for (const prereq of Array.isArray(item?.prerequisites) ? item.prerequisites : []) {
      if (byId.has(prereq) && prereq !== id) visit(prereq);
    }
    stack.pop();
    state.set(id, 2);
  };
  for (const id of byId.keys()) visit(id);
  return {ok: issues.length === 0, issues};
}
