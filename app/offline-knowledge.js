// A retrieval tutor for the free offline coach.
//
// It is not a language model. Every answer is assembled from material this
// workspace already publishes: the authored concept lessons, the field guides,
// the generated curriculum summaries, the practice catalog and the recall
// cards. That means it can cite a real lesson or problem, works with no API
// key, and never invents an explanation or a URL.
//
// The corpus is lazy-loaded so a learner who never asks a concept question does
// not pay for it. Retrieval is deliberately small and deterministic: weighted
// token overlap over a few hundred local documents is fast enough to feel
// instant and easy to test.

import {glossaryAnswer} from './offline-glossary.js';

const QUIZ_TTL = 30 * 60 * 1000;

const STOPWORDS = new Set((
  'a an the is are was were be been being do does did done to of in on at for with and or but if then than that this these those it its as by from ' +
  'how what why when where which who whom whose can could should would will shall may might must i me my we our you your please tell explain show give want need about into over under between through during before after again ' +
  'some any more most other another such only own same so too very just also there here up down out off not no yes help understand learn learning teach teacher'
).split(/\s+/).filter(Boolean));

const LANGUAGE_ALIASES = {
  javascript: 'javascript', js: 'javascript', nodejs: 'javascript',
  python: 'python', py: 'python',
  ruby: 'ruby', rb: 'ruby',
  rust: 'rust', rs: 'rust',
  golang: 'go',
  cpp: 'cpp', 'c++': 'cpp', cplusplus: 'cpp',
  csharp: 'csharp', 'c#': 'csharp', cs: 'csharp',
  java: 'java',
  crystal: 'crystal',
  elixir: 'elixir'
};

// One plain-language definition per authored concept lesson. The lesson
// summaries explain a technique through an example; these give the learner the
// direct answer first, then the lesson supplies the worked version.
const CONCEPT_DEFINITIONS = {
  welcome: 'A program is a sequence of instructions that runs from top to bottom. Values are printed with the language\u2019s output function, so output is how you see what the program actually did.',
  'reading-code': 'Reading code means simulating it with a table of names and values. For each assignment, evaluate the right side with the current values, then update the name. A comparison produces true or false.',
  'values-types': 'Every value has a type, and the type decides which operations are valid. Text, numbers and true/false values behave differently; many bugs are a value of one type reaching code written for another.',
  'functions-scope': 'A function packages an operation behind a name. Parameters are its inputs, a return value is its result, and scope decides which names the body can see. A closure is a function that keeps access to variables from where it was created.',
  'arrays-loops': 'An array stores values in order at index positions starting at zero. A loop visits those positions so one piece of code can process every element, optionally building a result in an accumulator.',
  'objects-maps': 'A map associates keys with values. It answers \u201cwhat value belongs to this key?\u201d in roughly constant time, which makes it the usual tool for counting, grouping, and remembering something about each item.',
  'strings-regex': 'A string is an ordered sequence of characters. Indexing, slicing, splitting and regular expressions let you inspect or transform that sequence without treating text as a number.',
  'hash-maps': 'A hash map stores values under keys so a lookup by key is usually constant time. A set is the same idea with only membership, no value. That is why they replace a nested search with a single pass that remembers what it has seen.',
  'two-pointers': 'Two pointers keep one position at each end of a sorted range and move whichever one can still improve the answer. Each move discards possibilities that provably cannot be better, which turns a nested scan into a linear one.',
  'sliding-window': 'A sliding window is a contiguous range with a running summary. When the range moves, update the summary by removing the item that left and adding the item that entered instead of recomputing the whole range.',
  'binary-search': 'Binary search finds a value or a boundary in a sorted search space by checking the middle and discarding the half that cannot contain the answer. The bounds and their inclusivity must stay consistent on every step.',
  recursion: 'A recursive function solves a problem by calling itself on a smaller input. The base case stops the chain; every other call must move toward that base case, and the return values combine back up the call stack.',
  'dynamic-programming': 'Dynamic programming solves a problem by defining states, giving the smallest states base values, and computing each new state from states already solved. It pays off when the same subproblem would otherwise be recomputed many times.',
  'trees-graphs': 'A graph is a set of vertices connected by edges; a tree is a graph with no cycles. Breadth-first search uses a queue to explore nearby nodes first, depth-first search uses a stack or recursion, and a visited set prevents loops.',
  complexity: 'Time complexity describes how the amount of work grows as input size grows; space complexity describes the extra memory. Big-O keeps the dominant term, so a single pass is linear and nested passes over the same input are often quadratic.',
  'debugging-tests': 'A test states an input and the expected result. Debugging compares the observed result with that expectation and finds the first point where the program\u2019s state diverges, instead of changing lines at random.'
};

const LANGUAGE_LABELS = {
  javascript: 'JavaScript', python: 'Python', ruby: 'Ruby', rust: 'Rust', go: 'Go',
  cpp: 'C++', csharp: 'C#', java: 'Java', crystal: 'Crystal', elixir: 'Elixir', c: 'C'
};

// A tiny alias set is enough to connect the words a learner uses with the
// words the curriculum uses. Keep it narrow: a broad thesaurus creates false
// matches, which is worse than asking the learner to rephrase.
const ALIASES = new Map([
  ['hashmap', 'hash'], ['hashmaps', 'hash'], ['hash', 'hash'], ['dictionary', 'hash'], ['dictionaries', 'hash'], ['dict', 'hash'],
  ['frequency', 'count'], ['frequencies', 'count'], ['counting', 'count'], ['counts', 'count'],
  ['iterate', 'loop'], ['iterating', 'loop'], ['iteration', 'loop'], ['for', 'loop'], ['while', 'loop'], ['each', 'loop'], ['loop', 'control'], ['branch', 'control'], ['match', 'control'],
  ['closure', 'function'], ['closures', 'function'], ['scoping', 'scope'], ['scopes', 'scope'],
  ['pointer', 'pointer'], ['pointers', 'pointer'],
  ['searching', 'search'], ['bisect', 'search'],
  ['recursive', 'recursion'], ['recurse', 'recursion'],
  ['graph', 'graph'], ['graphs', 'graph'], ['tree', 'tree'], ['trees', 'tree'], ['bfs', 'graph'], ['dfs', 'graph'],
  ['bigo', 'complexity'], ['runtime', 'complexity'], ['performance', 'complexity'],
  ['bug', 'debug'], ['bugs', 'debug'], ['error', 'debug'], ['errors', 'debug'], ['exception', 'debug'], ['exceptions', 'debug'], ['testing', 'test'], ['tests', 'test'],
  ['substring', 'string'], ['strings', 'string'], ['text', 'string'], ['regex', 'string'], ['regexp', 'string'],
  ['struct', 'object'], ['structs', 'object'], ['objects', 'object'],
  ['promise', 'async'], ['promises', 'async'], ['goroutine', 'async'], ['goroutines', 'async'], ['concurrency', 'async'], ['thread', 'async'], ['threads', 'async'],
  ['sorting', 'sort'], ['ordered', 'sort'], ['ordering', 'sort'],
  ['memoization', 'dynamic'], ['memoisation', 'dynamic'], ['dp', 'dynamic'],
  ['backtracking', 'recursion'],
  ['null', 'value'], ['nil', 'value'], ['undefined', 'value'], ['types', 'type'], ['typing', 'type'],
  ['variable', 'value'], ['variables', 'value'], ['constants', 'value'], ['constant', 'value']
]);

const GENERIC_VERBS = new Set([
  'write', 'use', 'using', 'work', 'works', 'working', 'example', 'examples', 'syntax', 'learn', 'learning',
  'teach', 'teaching', 'code', 'program', 'programming', 'language', 'explain', 'create', 'make', 'implement',
  'help', 'understand', 'start', 'begin', 'good', 'best', 'correct', 'proper', 'properly', 'idiomatic', 'thing', 'stuff',
  'number', 'numbers', 'value', 'values', 'item', 'items', 'element', 'elements', 'data', 'fast', 'faster', 'efficient', 'beginner'
]);

// Prompt nouns and verbs are not topics. "Recommend a problem for my current
// level" has no subject at all and must ask for one rather than rank arbitrary
// catalog entries by the word "problem".
const ACTION_WORDS = new Set([
  ...GENERIC_VERBS,
  'recommend', 'recommendation', 'recommendations', 'suggest', 'suggestion', 'problem', 'problems', 'practice', 'practices',
  'specific', 'current', 'topic', 'level', 'challenge', 'leetcode', 'question', 'questions', 'tell', 'show', 'give',
  'hint', 'hints', 'skill', 'skills', 'first', 'next', 'study', 'plan', 'now', 'then', 'after',
  'quiz', 'flashcard', 'flashcards', 'recall'
]);

const escapeRegExp = value => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const clean = value => String(value ?? '').replace(/\r\n?/g, '\n').trim();
const oneLine = value => clean(value).replace(/\s+/g, ' ');

function stem(word) {
  if (word.length <= 3) return word;
  if (/(?:ss|us|is)$/.test(word)) return word;
  if (/ies$/.test(word)) return word.slice(0, -3) + 'y';
  if (/ses$/.test(word)) return word.slice(0, -2);
  if (/s$/.test(word)) return word.slice(0, -1);
  return word;
}

function normalise(text) {
  return String(text ?? '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[’']/g, '')
    .replace(/[^a-z0-9+#]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function terms(text) {
  const words = normalise(text).split(' ').filter(Boolean);
  const output = new Set();
  for (const word of words) {
    if (STOPWORDS.has(word)) continue;
    const alias = ALIASES.get(word) || word;
    // Keep the learner's word and the curriculum's synonym. "closure" should
    // still match a section titled closures while "error" can find the
    // debugging material that uses the word debug.
    for (const token of new Set([word, alias])) {
      if (token.length > 2 || ['go', 'js', 'py', 'rb', 'rs', 'cs', 'dp', 'c'].includes(token)) output.add(stem(token));
    }
  }
  return output;
}

function phraseOf(text) {
  return [...terms(text)].join(' ');
}

// Keep retrieval anchored on subject words. Action words can still appear in a
// manual's scoring, but they must not turn a prompt into a topic match.
function meaningfulTerms(text) {
  const output = terms(text);
  for (const word of ACTION_WORDS) output.delete(stem(word));
  return output;
}

// A language name is not a topic. "What about in Rust?" is a follow-up about
// the current lesson, not a request for the Rust execution model.
function topicTerms(question, language = '') {
  const output = meaningfulTerms(question);
  const languages = new Set(['c']);
  for (const [alias, name] of Object.entries(LANGUAGE_ALIASES)) {
    languages.add(normalise(alias));
    languages.add(normalise(name));
  }
  if (language) languages.add(normalise(language));
  for (const name of languages) output.delete(stem(name));
  return output;
}

// A short follow-up such as "and in Rust?" has no subject of its own. Reuse the
// previous user question only when the current turn names no topic at all.
function followUpTopic(messages, question, language) {
  if (topicTerms(question, language).size) return '';
  const asked = clean(question);
  const prior = [...(Array.isArray(messages) ? messages : [])].reverse().find(message =>
    message?.role === 'user' && clean(message.content) !== asked && topicTerms(message.content, languageFrom(message.content)).size
  );
  return prior ? clean(prior.content) : '';
}

function languageFrom(question, context) {
  const fromContext = String(context?.language || '').toLowerCase();
  if (LANGUAGE_ALIASES[fromContext]) return LANGUAGE_ALIASES[fromContext];
  const text = normalise(question);
  for (const [alias, language] of Object.entries(LANGUAGE_ALIASES)) {
    if (alias.length < 2) continue;
    if (new RegExp(`(?:^| )${escapeRegExp(alias)}(?: |$)`).test(text)) return language;
  }
  // "go" is also an ordinary verb and "c" is a letter, so only accept them in
  // a phrase that is clearly naming the language.
  if (/(?:^| )(?:in|with|using|for) go(?: |$)|(?:^| )go language(?: |$)/.test(text)) return 'go';
  if (/(?:^| )c language(?: |$)|(?:^| )(?:in|with|using) c(?: |$)/.test(text)) return 'c';
  return '';
}

export function contextObject(context) {
  if (context && typeof context === 'object') return context;
  if (typeof context === 'string' && context.trim()) {
    try {
      const parsed = JSON.parse(context);
      if (parsed && typeof parsed === 'object') return parsed;
    } catch {
      return {details: context};
    }
  }
  return {};
}

function languageOfLesson(lesson) {
  return LANGUAGE_ALIASES[String(lesson?.language || '').toLowerCase()] || 'javascript';
}

function lessonHref(id, language) {
  return './learn.html?' + new URLSearchParams({lesson: id, language: language || 'javascript'});
}

function problemHref(slug, language) {
  return './problems-v2.html?' + new URLSearchParams({p: slug, language: language || 'javascript', mode: 'problem'});
}

function pathHref(id) {
  return './learning-paths.html?' + new URLSearchParams({path: id});
}

function manualHref(language) {
  return './language-reference.html?' + new URLSearchParams({language});
}

function link(label, href) {
  return `[${label}](${href})`;
}

function difficultyText(value) {
  const text = String(value || '').trim();
  return text ? ` · ${text}` : '';
}

function sentence(text, max = 320) {
  const value = oneLine(text);
  return value.length <= max ? value : value.slice(0, max - 1) + '…';
}

function overlap(query, text, weight) {
  if (!text) return 0;
  const corpus = terms(text);
  if (!corpus.size) return 0;
  let score = 0;
  for (const word of query) if (corpus.has(word)) score += weight;
  return score;
}

function phraseBoost(queryPhrase, text) {
  if (!queryPhrase || queryPhrase.length < 4) return 0;
  const haystack = ' ' + phraseOf(text) + ' ';
  return haystack.includes(' ' + queryPhrase + ' ') ? 12 : 0;
}

let corePromise = null;
let recallPromise = null;

export function loadKnowledge() {
  corePromise ??= import('./offline-index.js').then(module => module.offlineIndex);
  return corePromise;
}

export function loadRecall() {
  recallPromise ??= import('./offline-recall-index.js').then(module => module.offlineRecall || []);
  return recallPromise;
}

// Quiz state belongs to one conversation, not to the module forever. The coach
// calls this when a chat is cleared or the provider changes.
export function resetOfflineSession() {
  pendingQuiz = null;
  quizCursor = 0;
}

export function resetOfflineKnowledgeForTests() {
  corePromise = null;
  recallPromise = null;
  resetOfflineSession();
}

function contextIsSubject(question) {
  return /\b(?:this|current|here|lesson|topic|page)\b/i.test(String(question || ''));
}

// A practice problem is tagged with a broad collection (Array) and a
// distinctive technique (Hash Table, Two Pointers, Sliding Window). When both
// appear, the lesson for the technique is the useful next step, not the
// beginner array lesson.
const TOPIC_BOOSTS = [
  ['hash-maps', /\bhash\b/],
  ['two-pointers', /\btwo pointers?\b/],
  ['sliding-window', /\bsliding\b/],
  ['binary-search', /\bbinary\b/],
  ['dynamic-programming', /\b(?:dynamic|dp)\b/],
  ['trees-graphs', /\b(?:tree|graph)\b/]
];

function findConcept(index, question, context) {
  const query = meaningfulTerms(question);
  const queryPhrase = phraseOf(question);
  if (!query.size) return null;
  const contextTitle = contextIsSubject(question) ? normalise(String(context?.title || '').split(' · ')[0]) : '';
  const asked = normalise(question);
  let best = null;
  for (const entry of index.concepts) {
    const title = [entry.title, entry.conceptTitle].join(' ');
    let score = overlap(query, title, 9)
      + overlap(query, entry.idea, 4)
      + overlap(query, entry.practice, 2)
      + overlap(query, (entry.objectives || []).join(' '), 2)
      + phraseBoost(queryPhrase, title);
    // A single word shared with the body is not enough to make a lesson the
    // definition. This is what made "variable" answer a scope lesson and
    // "pointer" answer the two-pointer pattern. A title hit still wins when
    // the query starts with the title ("recursion ..."), and exact context
    // titles are handled before this loop.
    const titleTerms = terms(entry.title);
    const titleHits = [...query].filter(token => titleTerms.has(token)).length;
    const firstTitleTerm = [...titleTerms][0];
    if (!titleHits) score -= 20;
    else if (titleHits === 1 && !query.has(firstTitleTerm)) score -= 16;
    if (contextTitle && normalise(entry.title) === contextTitle) score += 18;
    if (TOPIC_BOOSTS.some(([id, pattern]) => entry.id === id && pattern.test(asked))) score += 5;
    if (score > (best?.score || 0)) best = {entry, score};
  }
  return best && best.score >= 7 ? best : null;
}

function findLesson(index, question, context, language) {
  const query = meaningfulTerms(question);
  const queryPhrase = phraseOf(question);
  if (!query.size) return null;
  const contextTitle = contextIsSubject(question) ? normalise(String(context?.title || '').split(' · ')[0]) : '';
  let best = null;
  for (const lesson of index.lessons) {
    let score = overlap(query, [lesson.title, lesson.summary, lesson.level, lesson.track, lesson.concept].join(' '), 4)
      + overlap(query, lesson.title, 6)
      + phraseBoost(queryPhrase, lesson.title);
    // A lesson whose title does not lead with the subject is often a language
    // lesson that merely mentions it ("Blocks, procs, and closures" for a
    // generic closure question). Do not let its summary outrank a definition.
    const titleTerms = terms(lesson.title);
    const titleHits = [...query].filter(token => titleTerms.has(token)).length;
    const firstTitleTerm = [...titleTerms][0];
    if (!titleHits) score -= 20;
    else if (titleHits === 1 && !query.has(firstTitleTerm)) score -= 16;
    if (contextTitle && normalise(lesson.title) === contextTitle) score += 16;
    if (language && languageOfLesson(lesson) === language) score += 3;
    if (score > (best?.score || 0)) best = {entry: lesson, score};
  }
  return best && best.score >= 8 ? best : null;
}

function findManual(index, question, language) {
  if (!language) return null;
  const query = meaningfulTerms(question);
  const queryPhrase = phraseOf(question);
  if (!query.size) return null;
  const manual = index.manuals.find(item => item.language === language);
  if (!manual) return null;
  const topics = [...query].filter(token => token !== language && !GENERIC_VERBS.has(token));
  let best = null;
  for (const section of manual.sections || []) {
    const score = overlap(query, section.title, 10)
      + overlap(query, section.lead, 4)
      + overlap(query, (section.points || []).join(' '), 2)
      + overlap(query, section.code, 1)
      + phraseBoost(queryPhrase, section.title);
    const sectionTerms = terms([section.title, section.lead, (section.points || []).join(' '), section.code].join(' '));
    const hits = topics.filter(token => sectionTerms.has(token)).length;
    // A section may share a generic verb such as "write" with the question and
    // still be the wrong answer ("reverse a linked list" matching a list
    // section only because it says "sorted(..., reverse=True)"). Every real
    // topic word must be present before the field guide is allowed to answer.
    if (topics.length && hits < topics.length) continue;
    if (score > (best?.score || 0)) best = {section, score, manual};
  }
  // The question may simply name the language ("teach me Rust"). In that case
  // the execution model is a better landing place than an arbitrary section.
  if (!topics.length && (!best || best.score < 6)) {
    const entry = manual.sections?.find(section => /execution model|getting started|values|types/i.test(section.title)) || manual.sections?.[0];
    if (entry) best = {section: entry, score: 6, manual};
  }
  if (topics.length) return best && best.score >= 4 ? best : null;
  return best && best.score >= 6 ? best : null;
}

function findProblem(index, question, context) {
  const query = meaningfulTerms(question);
  const queryPhrase = phraseOf(question);
  if (!query.size) return null;
  const contextTitle = contextIsSubject(question) ? normalise(String(context?.title || '').split(' · ')[0]) : '';
  let best = null;
  for (const problem of index.problems) {
    let score = overlap(query, [problem.title, (problem.tags || []).join(' ')].join(' '), 4)
      + overlap(query, problem.title, 6)
      + overlap(query, (problem.tags || []).join(' '), 4)
      + phraseBoost(queryPhrase, problem.title);
    if (contextTitle && normalise(problem.title) === contextTitle) score += 14;
    if (score > (best?.score || 0)) best = {entry: problem, score};
  }
  return best && best.score >= 9 ? best : null;
}

function rarity(difficulty) {
  return /easy/i.test(difficulty) ? 0 : /medium/i.test(difficulty) ? 1 : 2;
}

// A topic query ("recommend a linked list problem") shares words with many
// titles. Only call a problem "named" when every word of its title appears in
// the question, so a topic recommendation is not mislabeled as a direct hit.
function namesProblem(question, problem) {
  const asked = terms(question);
  const title = [...terms(problem.title)];
  return title.length > 0 && title.every(word => asked.has(word));
}

function requestedDifficulty(question) {
  const text = normalise(question);
  if (/\bhard\b/.test(text)) return 'Hard';
  if (/\bmedium\b/.test(text)) return 'Medium';
  if (/\beasy\b/.test(text)) return 'Easy';
  return '';
}

function manualNote(entry, language) {
  if (!language) return '';
  const manual = LANGUAGE_LABELS[language] || language;
  return `\n**${manual} field guide:** ${link('open the Language Reference', manualHref(language))} for the local execution model, collection rules and failure modes.`;
}

function practiceList(entry, language, limit = 3) {
  const stages = entry.path?.stages || [];
  const rows = [];
  for (const stage of stages) {
    for (const problem of stage.problems || []) {
      if (rows.some(row => row.slug === problem.slug)) continue;
      rows.push({...problem, brief: stage.brief, stage: stage.title});
      if (rows.length >= limit) break;
    }
    if (rows.length >= limit) break;
  }
  if (!rows.length) return '';
  return '\n**Practice next, in this order:**\n' + rows.map((problem, index) =>
    `${index + 1}. ${link(problem.title, problemHref(problem.slug, language))}${difficultyText(problem.difficulty)} — ${sentence(problem.brief, 160)}`
  ).join('\n');
}

function conceptAnswer(entry, question, language) {
  const example = entry.examples?.[0];
  const languageForLesson = languageOfLesson(entry);
  const parts = [
    `### ${entry.title}`,
    `**What it is.** ${CONCEPT_DEFINITIONS[entry.id] || entry.idea}`,
    `**${entry.conceptTitle}.** ${entry.idea}`,
    `**How to practice it.** ${entry.practice}`
  ];
  if (entry.objectives?.length) {
    parts.push('**By the end you should be able to:**\n' + entry.objectives.slice(0, 4).map(item => `- ${item}`).join('\n'));
  }
  if (example?.code) {
    parts.push(`**Worked example**${example.caption ? ` — ${oneLine(example.caption)}` : ''}\n\n\`\`\`javascript\n${example.code}\n\`\`\``);
  }
  const links = [link(entry.title, lessonHref(entry.id, languageForLesson))];
  if (entry.path) links.push(link(entry.path.title + ' path', pathHref(entry.path.id)));
  parts.push(`**Learn it here:** ${links.join(' · ')}`);
  parts.push(practiceList(entry, language, 3).replace(/^\n/, ''));
  if (entry.checkpoint) parts.push(`**Checkpoint:** ${sentence(entry.checkpoint, 220)} ${link('Open the checkpoint', lessonHref(entry.id, languageForLesson) + '#checkpoint-editor')}`);
  const note = manualNote(entry, language);
  if (note) parts.push(note.trim());
  if (entry.next) parts.push(`**Then:** ${link('the next lesson', lessonHref(entry.next, languageForLesson))}.`);
  return parts.filter(Boolean).join('\n\n');
}

function closestPracticeAnswer(entry, language) {
  return [
    '### No local concept note for that yet',
    'I do not have an authored lesson that defines it, so I will not invent a definition.',
    `**Closest practice here:** ${link(entry.title, problemHref(entry.slug, language))}${difficultyText(entry.difficulty)}. Read the statement, try it, then ask me **hint** for one next step.`,
    'You can also ask about a pattern I do cover: **hash maps**, **two pointers**, **sliding windows**, **binary search**, **recursion**, **complexity**, or **trees and graphs**.'
  ].join('\n\n');
}

function lessonAnswer(entry, language) {
  const languageForLesson = languageOfLesson(entry);
  const parts = [
    `### ${entry.title}`,
    `${entry.summary}`,
    `**Path:** ${entry.track || 'Learn'} · ${entry.level || 'all levels'} · ${entry.minutes || '—'} min · ${LANGUAGE_LABELS[languageForLesson] || entry.language || 'code'}`
  ];
  if (entry.concept) parts.push(`**Concept:** ${entry.concept}`);
  const links = [link('open the lesson', lessonHref(entry.id, languageForLesson))];
  if (entry.problem) links.push(link('practice the paired problem', problemHref(entry.problem, languageForLesson)));
  parts.push(`**Continue:** ${links.join(' · ')}`);
  const note = manualNote(entry, language);
  if (note) parts.push(note.trim());
  return parts.join('\n\n');
}

function manualAnswer(match, language) {
  const {section, manual} = match;
  const parts = [`### ${manual.title}: ${section.title}`, section.lead];
  if (section.points?.length) parts.push(section.points.slice(0, 5).map(point => `- ${point}`).join('\n'));
  if (section.code) parts.push(`\`\`\`${language}\n${section.code}\n\`\`\``);
  parts.push(`**Source:** ${link(manual.title, manualHref(language))} · ${manual.kicker || 'local field guide'}`);
  return parts.join('\n\n');
}

function recommendationAnswer(index, question, context, language) {
  // An explicit topic must win over the page. Only when the learner supplies no
  // topic at all ("recommend a problem for my current topic") may the lesson or
  // problem page be used as the subject.
  const explicit = topicTerms(question, language);
  const retrievalContext = explicit.size ? null : context;
  let concept = findConcept(index, question, retrievalContext);
  let lesson = findLesson(index, question, retrievalContext, language);
  const focus = explicit.size ? {} : currentFocus(index, '', retrievalContext);
  if (!concept && focus.concept) concept = {entry: focus.concept, score: 30};
  if (!lesson && focus.lesson) lesson = {entry: focus.lesson, score: 30};
  const problemMatch = findProblem(index, question, retrievalContext);
  const direct = problemMatch && namesProblem(question, problemMatch.entry) ? problemMatch : null;
  const difficulty = requestedDifficulty(question);
  const query = explicit.size
    ? explicit
    : meaningfulTerms([focus.concept?.title, focus.lesson?.title].filter(Boolean).join(' '));
  if (!concept && !lesson && !problemMatch && !query.size) {
    return [
      '### What should I practice?',
      'Tell me a topic or name a problem, and I will build the sequence from this workspace. For example: **hash maps**, **linked lists**, **binary search**, or **Contains Duplicate**.',
      'If you are on a lesson or problem page, open the coach there and I can use that page as the topic.'
    ].join('\n\n');
  }
  let rows = [];
  let title = 'Practice next';
  let intro = '';
  if (concept?.entry.path) {
    title = concept.entry.path.title;
    intro = concept.entry.path.intro || concept.entry.entry.practice;
    rows = concept.entry.path.stages.flatMap(stage => (stage.problems || []).map(problem => ({...problem, brief: stage.brief, stage: stage.title})));
    if (difficulty) {
      const filtered = rows.filter(row => row.difficulty === difficulty);
      if (filtered.length) rows = filtered;
    }
  } else if (lesson?.score >= 16 && lesson.entry.problem) {
    // A weak lesson match (often one shared word) makes a confident-looking but
    // irrelevant recommendation. Only a strong lesson match earns this path.
    const problem = index.problems.find(item => item.slug === lesson.entry.problem);
    if (problem) rows = [{...problem, brief: lesson.entry.summary, stage: lesson.entry.title}];
    title = lesson.entry.title;
    intro = lesson.entry.summary;
  }
  // Concepts without an authored path, and topics that are only represented in
  // the catalog (linked lists, stacks, heaps), still deserve a real sequence.
  // Rank the curated problem metadata instead of inventing a lesson match.
  if (!concept?.entry.path) {
    const related = index.problems
      .filter(problem => !rows.some(row => row.slug === problem.slug))
      .filter(problem => !difficulty || problem.difficulty === difficulty)
      .map(problem => ({...problem, score: overlap(query, [problem.title, (problem.tags || []).join(' ')].join(' '), 4)}))
      .filter(problem => problem.score > 0)
      .sort((a, b) => b.score - a.score || rarity(a.difficulty) - rarity(b.difficulty))
      .slice(0, 12);
    rows.push(...related);
  }
  // "Binary Search" is both a topic and a problem title. When the topic has an
  // authored path, do not claim the learner named a specific problem; the path
  // already puts the right problem first. Reserve "Direct match" for titles
  // that are not just the name of the broader skill.
  let namedRow = null;
  if (direct && !concept?.entry.path) {
    if (!rows.some(row => row.slug === direct.entry.slug)) {
      namedRow = {...direct.entry, brief: 'This is the problem you named.', stage: 'Direct match'};
    } else {
      namedRow = rows.find(row => row.slug === direct.entry.slug);
    }
  }
  if (namedRow) {
    rows = rows.filter(row => row.slug !== namedRow.slug);
    rows.unshift(namedRow);
    intro = 'Start with the problem you named, then try the same skill on a new shape.';
  }
  if (!rows.length) {
    const menu = index.concepts.slice(0, 8).map(entry => link(entry.title, lessonHref(entry.id, languageOfLesson(entry)))).join(' · ');
    return `### No matching practice found\n\nI could not find a curated problem for that topic. I will not invent one.\n\n**Try a topic I cover:** ${menu}.`;
  }
  const seen = new Set();
  rows = rows.filter(row => !seen.has(row.slug) && seen.add(row.slug)).slice(0, 4);
  const ordered = namedRow
    ? [rows[0], ...rows.slice(1).sort((a, b) => rarity(a.difficulty) - rarity(b.difficulty))]
    : rows.sort((a, b) => rarity(a.difficulty) - rarity(b.difficulty));
  const parts = [`### ${title}`, intro ? sentence(intro, 260) : 'A short sequence that practices one idea at a time.'];
  parts.push(ordered.map((problem, index) =>
    `${index + 1}. ${link(problem.title, problemHref(problem.slug, language))}${difficultyText(problem.difficulty)}${problem.stage ? ` · ${problem.stage}` : ''}${problem.brief ? `\n   ${sentence(problem.brief, 180)}` : ''}`
  ).join('\n'));
  if (concept) parts.push(`**Read first:** ${link(concept.entry.title, lessonHref(concept.entry.id, languageOfLesson(concept.entry)))}.`);
  parts.push('Start with the first one. If it takes more than twenty minutes, ask me for a hint instead of switching problems.');
  return parts.join('\n\n');
}

function currentFocus(index, question, context) {
  // Learn adds suffixes such as " · notebook" or " · example" to the title.
  const title = normalise(String(context?.title || '').split(' · ')[0]);
  if (title) {
    const concept = index.concepts.find(entry => normalise(entry.title) === title || normalise(entry.conceptTitle) === title);
    if (concept) return {concept};
    const lesson = index.lessons.find(entry => normalise(entry.title) === title);
    if (lesson) return {lesson};
  }
  // A practice context names the problem but not the concept. Its topic line
  // is enough to pick the matching skill and its guided practice stage.
  const topics = /^Topics:\s*(.+)$/im.exec(String(context?.details || ''))?.[1] || '';
  if (topics) {
    const fromTopics = findConcept(index, topics, context);
    if (fromTopics) return {concept: fromTopics.entry};
  }
  const concept = findConcept(index, question, context);
  if (concept) return {concept: concept.entry};
  const lesson = findLesson(index, question, context, '');
  if (lesson) return {lesson: lesson.entry};
  return {};
}

function studyPlan(index, question, context, language) {
  const explicit = topicTerms(question, language);
  // A named topic wins over the page; the page is only a fallback for a quick
  // action whose wording has no subject. Otherwise a hash-map lesson would
  // hijack "what should I learn next about recursion?"
  const focus = currentFocus(index, explicit.size ? question : '', explicit.size ? null : context);
  const concept = focus.concept;
  const lesson = focus.lesson || (concept ? index.lessons.find(item => item.id === concept.id) : null);
  if (!concept && !lesson) {
    if (!explicit.size) return null;
    const menu = index.concepts.slice(0, 8).map(entry => link(entry.title, lessonHref(entry.id, languageOfLesson(entry)))).join(' · ');
    return `### No plan for that topic yet\n\nI could not match that topic to a lesson or practice path here. I will not invent a plan for it.\n\n**Try one of these:** ${menu}.`;
  }
  const lessonLanguage = lesson ? languageOfLesson(lesson) : languageOfLesson(concept);
  const quote = lesson?.summary || concept?.idea || '';
  const problems = concept?.path?.stages?.flatMap(stage => stage.problems || []) || [];
  const first = problems[0];
  const second = problems[1];
  const parts = [
    `### Your next 30 minutes`,
    quote ? sentence(quote, 260) : 'One lesson, one checkpoint, two problems, one recall.',
    `1. **Read the idea.** ${link(lesson?.title || concept.title, lessonHref(lesson?.id || concept.id, lessonLanguage))}${lesson?.minutes ? ` (${lesson.minutes} min)` : ''}\n   Write down the one sentence you would use to explain it to someone else.`,
    concept?.checkpoint
      ? `2. **Do the checkpoint.** ${sentence(concept.checkpoint, 200)} ${link('Open it', lessonHref(concept.id, lessonLanguage) + '#checkpoint-editor')}`
      : `2. **Run one example.** Change a single value, predict the output first, then run it.`,
    first
      ? `3. **Practice.** ${link(first.title, problemHref(first.slug, language))}${difficultyText(first.difficulty)}.${second ? ` Then ${link(second.title, problemHref(second.slug, language))}.` : ''}`
      : '3. **Practice.** Open Practice and try the paired problem for this lesson.',
    `4. **Recall.** Ask me **quiz me** after the second problem. Retrieval, not rereading, is the part that sticks.`
  ];
  if (concept?.path) parts.push(`**Longer path:** ${link(concept.path.title, pathHref(concept.path.id))}.`);
  return parts.join('\n\n');
}

let quizCursor = 0;
let pendingQuiz = null;

function cardScore(card, query, quote, contextTitle, useContext = true, requireAll = false) {
  const title = card.lessonTitle || '';
  const question = card.question || '';
  const explain = card.explain || '';
  if (requireAll) {
    const cardTerms = terms([title, question, explain].join(' '));
    if (![...query].every(token => cardTerms.has(token))) return 0;
  }
  // The lesson title is the card's topic; a word in the explanation alone is a
  // weak reason to quiz someone on it.
  let score = overlap(query, title, 9)
    + overlap(query, question, 4)
    + overlap(query, explain, 1);
  // A lesson called "Recursion …" is a better match than a capstone lesson that
  // happens to use the word recursive in its title.
  const titleTerms = [...terms(title)];
  if (titleTerms.length && query.has(titleTerms[0])) score += 6;
  if (useContext && contextTitle && normalise(title) === contextTitle) score += 16;
  if (useContext && quote && normalise(title) === normalise(quote)) score += 12;
  return score;
}

const QUIZ_WORDS = new Set([
  'quiz', 'test', 'flashcard', 'flashcards', 'recall', 'question', 'questions', 'ask',
  // These point at the current context, not at a new topic.
  'this', 'current', 'here', 'lesson', 'topic', 'page'
]);

async function quizReply(index, question, context) {
  const cards = await loadRecall();
  if (!cards.length) return null;
  const query = terms(question);
  // "Quiz me" should use the current lesson; "quiz me on recursion" must not.
  // The quiz words themselves are not a topic and cannot make a card relevant.
  const topicQuery = new Set([...meaningfulTerms(question)].filter(token => !QUIZ_WORDS.has(token)));
  const explicitTopic = topicQuery.size > 0;
  const cardTokens = explicitTopic ? topicQuery : query;
  const contextTitle = normalise(String(context?.title || '').split(' · ')[0]);
  const focus = currentFocus(index, question, context);
  const quote = focus.concept?.title || focus.lesson?.title || '';
  const ranked = cards
    .map(card => ({card, score: cardScore(card, cardTokens, quote, contextTitle, !explicitTopic, explicitTopic)}))
    .filter(row => row.card.options?.length)
    .sort((a, b) => b.score - a.score);
  if (!ranked.length) return null;
  if (explicitTopic && ranked[0].score <= 0) {
    const seen = new Set();
    const available = cards
      .filter(card => !seen.has(card.lessonId) && seen.add(card.lessonId))
      .slice(0, 8)
      .map(card => link(card.lessonTitle, lessonHref(card.lessonId, languageOfLesson({language: card.language}))))
      .join(' · ');
    return `### No quiz card for that topic yet\n\nI only quiz from recall cards already written for this workspace, and none covers that topic. I will not make one up.\n\n**Try a quiz on:** ${available}.`;
  }
  const top = ranked[0].score > 0 ? ranked.filter(row => row.score === ranked[0].score) : ranked;
  const pool = top.length ? top : ranked;
  const picked = pool[quizCursor % Math.min(pool.length, 8)].card;
  quizCursor += 1;
  pendingQuiz = {card: picked, at: Date.now()};
  const options = picked.options.map((option, index) => `${index + 1}. ${option}`).join('\n');
  return [
    `### Quick check · ${picked.lessonTitle || 'this workspace'}`,
    picked.question,
    options,
    'Reply with the option number and I will check it. Say **answer** if you want the explanation now.',
    `**Review:** ${link('open the lesson', lessonHref(picked.lessonId, languageOfLesson({language: picked.language})))}`
  ].join('\n\n');
}

function parseQuizAnswer(question, options) {
  const text = oneLine(question).toLowerCase();
  if (/^(?:answer|reveal|show (?:me )?(?:the )?answer|tell me|i give up|idk|i dont know|i don't know)\b/.test(text)) return {kind: 'reveal'};
  // Only a short, whole answer counts as an option number. A real question can
  // begin with a number ("2 pointers ...") and must not consume the quiz.
  const numbered = /^(?:option\s*)?([1-9])\s*[.!)]?$/.exec(text);
  if (numbered && Number(numbered[1]) <= options.length) return {kind: 'option', index: Number(numbered[1]) - 1};
  const wanted = normalise(question);
  // A bare option body is also a valid answer ("target - x", "a Map"), but a
  // sentence that merely contains those words is a new question, not an
  // answer to the quiz. Compare the whole message instead of a substring.
  const exact = options.findIndex(option => normalise(option) === wanted);
  if (exact >= 0) return {kind: 'option', index: exact};
  return null;
}

function quizResult(question) {
  if (!pendingQuiz || Date.now() - pendingQuiz.at > QUIZ_TTL) {
    pendingQuiz = null;
    return null;
  }
  const {card} = pendingQuiz;
  const parsed = parseQuizAnswer(question, card.options);
  if (!parsed) return null;
  pendingQuiz = null;
  const correct = card.options[card.answer];
  const review = `**Review:** ${link('open the lesson', lessonHref(card.lessonId, languageOfLesson({language: card.language})))}`;
  if (parsed.kind === 'reveal') {
    return [`### Answer · ${card.lessonTitle}`, `**${card.options[card.answer]}**`, card.explain, review].join('\n\n');
  }
  const right = parsed.index === card.answer;
  return [
    `### ${right ? 'Correct' : 'Not quite'} · ${card.lessonTitle}`,
    right
      ? `**${correct}** is right.`
      : `You chose **${card.options[parsed.index]}**. The answer is **${correct}**.`,
    card.explain,
    review,
    'Ask **quiz me** for another card.'
  ].join('\n\n');
}

function asksForQuiz(question, task) {
  return task === 'quiz' || /\b(?:quiz|quiz me|test me|flashcard|recall question)\b/i.test(question);
}

function asksForRecommendation(question, task) {
  return task === 'recommend' || /\b(?:recommend|which problem|what problem|practice problem|problem to try|where do i start)\b/i.test(question);
}

function asksForPlan(question, task) {
  return /\b(?:study plan|learning plan|next 30|what should i (?:do|learn|study)|where (?:am|do) i go next|what.?s next)\b/i.test(question) || task === 'next';
}

function asksForConcept(question) {
  return /\b(?:what(?:'s|s| is| are)|explain|teach me|how does|how do|how can|tell me about|define|difference between|why does|why is|when should i use|when to use)\b/i.test(question);
}

function asksAboutCode(question) {
  return /\b(?:this|my|the) (?:code|solution|function|program|snippet|attempt|implementation|error|bug|exception|line)\b|\b(?:failing|fails|failure)\b|\bwhat(?:'s| is) wrong\b|\bstack trace\b|\btraceback\b|\bread(?:ing)? (?:this|the) code\b/i.test(question);
}

function hasFailure(context) {
  const output = typeof context.output === 'string' ? context.output : '';
  const outputObject = context.output && typeof context.output === 'object' ? context.output : {};
  const last = context.lastRun || {};
  const lastResult = last.result && typeof last.result === 'object' ? last.result : {};
  return Boolean(context.error || context.stderr || last.error || last.stderr || lastResult.error
    || outputObject.error || outputObject.stderr || (last.ok === false) || (lastResult.ok === false)
    || /Traceback|TypeError|SyntaxError|panic:|error\[|compilation failed|failed to compile/i.test(output));
}

/**
 * Decide whether this turn is a knowledge question and, if so, answer it from
 * local authored material. Returns null when the code-focused coach should
 * handle the turn instead.
 */
export async function offlineKnowledgeReply({question = '', task = 'chat', context = null, messages = [], includeCode = true} = {}) {
  const asked = clean(question);
  if (!asked) return null;
  if (pendingQuiz) {
    const result = quizResult(asked);
    if (result) return result;
  }
  // These tasks already have a focused, code-aware local format. Do not let a
  // generic field-guide match replace the answer the learner asked for.
  if (['diagnose', 'review', 'edge', 'tests', 'complexity', 'clarity', 'syntax', 'deeper', 'recap', 'hint'].includes(task)) return null;
  const current = contextObject(context);
  const hasCode = Boolean(current.code || current.selection);
  // A failed run with visible source is a diagnosis request, not a concept
  // lookup. Keep quiz and practice recommendations on the retrieval path.
  if (hasCode && includeCode !== false && hasFailure(current)
    && !asksForQuiz(asked, task) && !asksForRecommendation(asked, task)) return null;
  // With code sharing off, a question about the code must reach the sync coach,
  // which explains the no-sharing limit instead of pretending to see a file.
  if (hasCode && includeCode === false && asksAboutCode(asked)) return null;
  if (hasCode && !asksForConcept(asked) && !asksForRecommendation(asked, task) && !asksForQuiz(asked, task) && !asksForPlan(asked, task)) return null;
  const index = await loadKnowledge();
  const requestedLanguage = languageFrom(asked, {});
  const language = requestedLanguage || languageFrom(asked, current);
  // A follow-up such as "and in Rust?" names no subject. Keep the previous user
  // turn in the retrieval query so the answer stays on the same lesson.
  const priorTopic = followUpTopic(messages, asked, requestedLanguage);
  const retrievalQuestion = priorTopic ? `${priorTopic} ${asked}` : asked;
  if (asksForQuiz(asked, task)) return quizReply(index, asked, current);
  if (asksForRecommendation(asked, task)) return recommendationAnswer(index, retrievalQuestion, current, language);
  if (asksForPlan(asked, task) && !hasFailure(current)) {
    const plan = studyPlan(index, retrievalQuestion, current, language);
    if (plan) return plan;
  }
  const codeQuestion = includeCode !== false && asksAboutCode(asked);
  if (codeQuestion) {
    // "What is a stack trace?" is a definition, not a report that this run
    // failed. Only let the code analyzer own it when there is an actual failure
    // to diagnose.
    if (!hasFailure(current) && asksForConcept(asked)) {
      const direct = glossaryAnswer(retrievalQuestion);
      if (direct) return direct;
    }
    return null;
  }
  const concept = findConcept(index, retrievalQuestion, current);
  const manual = findManual(index, retrievalQuestion, language);
  const lesson = findLesson(index, retrievalQuestion, current, language);
  const problem = findProblem(index, retrievalQuestion, current);
  const conceptual = asksForConcept(retrievalQuestion);
  const conceptScore = concept?.score || 0;
  const manualScore = manual?.score || 0;
  const lessonScore = lesson?.score || 0;
  // When the learner names a language, the field guide should answer first:
  // a JavaScript example is the wrong shape for a question about Rust loops.
  if (manual && requestedLanguage && manualScore >= 4) return manualAnswer(manual, language);
  if (manual && manualScore >= 7 && manualScore >= conceptScore * 0.75) return manualAnswer(manual, language);
  // The shared glossary covers common terms whose name is smaller than a
  // lesson. It is more honest than a language-specific exercise that happens to
  // mention the word ("Rustlings · Variables" for a generic variable question).
  // Do not let it shadow a problem the learner names in full: "Reverse Linked
  // List" is a practice task, not a request for the linked-list definition.
  if (!(problem && namesProblem(retrievalQuestion, problem.entry))) {
    const glossary = glossaryAnswer(retrievalQuestion);
    if (glossary) return glossary;
  }
  // A strong lesson title is a better definition than a concept whose body
  // merely mentions the word ("variable" in a functions lesson).
  if (lesson && lessonScore >= (conceptual ? 28 : 12) && lessonScore >= conceptScore) return lessonAnswer(lesson.entry, language);
  if (concept && conceptScore >= 8) return conceptAnswer(concept.entry, asked, language);
  // A "what is" question can share every word with a problem title ("linked
  // list" / "Reverse Linked List") without asking for the problem. Do not sell
  // a practice prompt as a definition; point at it as the closest practice.
  if (conceptual && !concept && !manual && problem && problem.score >= 10) {
    return closestPracticeAnswer(problem.entry, language);
  }
  // A topic such as "stack in Rust" is not a request for the first problem
  // whose tags mention stack. Point at the closest practice and say so.
  if (problem && problem.score >= 10 && !namesProblem(asked, problem.entry)) {
    return closestPracticeAnswer(problem.entry, language);
  }
  // A named problem is the most specific possible answer ("reverse a linked
  // list" is a real catalog problem, not a lesson that happens to say list).
  if (problem && problem.score >= 24 && namesProblem(asked, problem.entry) && problem.score >= lessonScore) {
    return [
      `### ${problem.entry.title}${difficultyText(problem.entry.difficulty)}`,
      'This problem is a direct match for your question.',
      `**Open it:** ${link(problem.entry.title, problemHref(problem.entry.slug, language))}`,
      'Ask me **hint** when you have read it and want one next step without the solution.'
    ].join('\n\n');
  }
  // A weak lesson match (one shared word, or the language bonus) should not
  // beat an honest "no local note" answer. Strong context matches still pass.
  if (lesson && lessonScore >= (conceptual ? 24 : 12)) return lessonAnswer(lesson.entry, language);
  if (problem && problem.score >= 10) {
    return closestPracticeAnswer(problem.entry, language);
  }
  // A bare follow-up such as "hash maps?" still deserves an answer.
  if (!concept && !manual && !lesson && !conceptual) return null;
  if (concept) return conceptAnswer(concept.entry, asked, language);
  if (manual) return manualAnswer(manual, language);
  if (lesson && (!conceptual || lessonScore >= 24)) return lessonAnswer(lesson.entry, language);
  if (conceptual) {
    const menu = index.concepts.slice(0, 12).map(entry => link(entry.title, lessonHref(entry.id, languageOfLesson(entry)))).join(' · ');
    return `### No local note for that yet\n\nI could not match that question to a lesson or field-guide section here. I only answer from this workspace, so I will not invent a definition.\n\n**Ask about one of these:** ${menu}.\n\nTry **What is a sliding window?**, **How do I loop in Rust?**, or **Recommend a problem for hash maps**. You can also name a problem such as **two sum** or **binary search** with an optional difficulty.`;
  }
  return null;
}


