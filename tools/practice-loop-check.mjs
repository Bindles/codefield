// Check the C02 Practice loop contract and its source wiring.
//
// Run: node tools/practice-loop-check.mjs
// Evidence: .cache/qa/practice-loop.json

import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {dirname, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {
  creditPracticeSolve,
  creditTrailRound,
  filterPracticeProblems,
  judgePracticeOutcome,
  keyboardCommand,
  nextUnsolvedSlug,
  nextStage,
  roundTripPracticeDraft
} from '../app/practice-loop.js';
import {readLearnerState, completionSummary} from '../app/learner-state.js';
import {LEARNER_STATE_KEY} from '../app/learner-state.js';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = '.cache/qa/practice-loop.json';

function memoryStorage() {
  const values = new Map();
  return {
    getItem: key => values.has(key) ? values.get(key) : null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: key => values.delete(key)
  };
}

async function readSource(relative) {
  return readFile(resolve(ROOT, relative), 'utf8');
}

export async function runCheck() {
  const errors = [];
  const warnings = [];
  const facts = {};

  for (const relative of ['app/practice.js', 'app/practice.ts', 'app/problem-trails.js', 'app/practice-feedback.js', 'app/practice-drafts.js', 'app/practice-score.js']) {
    if (relative === 'app/practice.ts') continue;
    try { await readSource(relative); }
    catch { errors.push('missing source file: ' + relative); }
  }

  const [practice, trails, feedback, drafts, practiceHtml] = await Promise.all([
    readSource('app/practice.js'),
    readSource('app/problem-trails.js'),
    readSource('app/practice-feedback.js'),
    readSource('app/practice-drafts.js'),
    readSource('app/problems-v2.html')
  ]);

  facts.loopImport = /from '\.\/practice-loop\.js'/.test(practice);
  facts.solveCredits = (practice.match(/creditPracticeSolve\(/g) || []).length;
  facts.nextUnsolvedModel = /nextUnsolvedSlug\(/.test(practice);
  facts.keyboardRetry = /keyboardCommand\(/.test(practice) && /results-next-card/.test(practice);
  facts.feedbackExport = /export function describeMismatch/.test(feedback) && /export function successExplanation/.test(feedback);
  facts.successSplitUsed = /successExplanation\(\{/.test(practice) && /externalAcceptance/.test(practice) && /dataset\.examplePass/.test(practice);
  facts.draftRoundTrip = /export function readDraft/.test(drafts) && /export function writeDraft/.test(drafts) && /flushPracticeDraft/.test(practice);
  facts.trailLedger = /from '\.\/learner-state(?:-migrate)?\.js'/.test(trails);
  facts.trailCredit = /creditTrailRound\(/.test(trails);
  facts.finderControls = /filterPracticeProblems\(/.test(practice)
    && /\$\(['"]#problem-language['"]\)/.test(practice)
    && /\$\(['"]#problem-track['"]\)/.test(practice)
    && /<select id="problem-language">/.test(practiceHtml)
    && /<select id="problem-track">/.test(practiceHtml);

  if (!facts.loopImport) errors.push('app/practice.js does not import app/practice-loop.js');
  if (facts.solveCredits < 3) errors.push('app/practice.js credits solves in ' + facts.solveCredits + ' pass paths; expected 3 (live, compiled, JavaScript)');
  if (!facts.nextUnsolvedModel) errors.push('app/practice.js does not use nextUnsolvedSlug');
  if (!facts.keyboardRetry) errors.push('app/practice.js does not share keyboardCommand for retry/next');
  if (!facts.feedbackExport) errors.push('practice-feedback.js is missing mismatch/success exports');
  if (!facts.successSplitUsed) errors.push('practice.js does not render the public-examples vs external-acceptance split');
  if (!facts.draftRoundTrip) errors.push('practice draft save/restore wiring is missing');
  if (!facts.trailLedger) errors.push('problem-trails.js does not read the shared learner ledger');
  if (!facts.trailCredit) errors.push('problem-trails.js does not credit a completed trail round');
  if (!facts.finderControls) errors.push('Practice finder does not wire the language and track controls through filterPracticeProblems');

  // Self-checks for the pure loop decisions.
  if (nextStage('code', 'fail') !== 'fix' || nextStage('fix', 'retry') !== 'run' || nextStage('run', 'pass') !== 'next') {
    errors.push('loop stage transitions do not match find -> read -> code -> run -> judge -> fix -> next');
  }
  const items = [
    {slug: 'two-sum', title: 'Two Sum', difficulty: 'Easy', tags: [{slug: 'array', name: 'Array'}], languages: ['javascript', 'python']},
    {slug: 'median', title: 'Median of Two Sorted Arrays', difficulty: 'Hard', tags: [{slug: 'array', name: 'Array'}], languages: ['python']}
  ];
  const found = filterPracticeProblems({
    items, difficulty: 'Easy', language: 'python', track: 'foundations',
    status: 'new', trackStops: {foundations: ['two-sum']}, attempts: {}, drafts: []
  });
  if (found.items.length !== 1 || found.items[0].slug !== 'two-sum') errors.push('finder filters fail language/track/status/difficulty');
  const failed = judgePracticeOutcome({
    results: [{passed: true}, {passed: false, input: 'nums=[3,2,4]', expected: [1, 2], actual: [0, 2]}],
    total: 2, problem: {slug: 'two-sum', url: 'https://leetcode.com/problems/two-sum/'}
  });
  if (failed.publicExamplesPassed || failed.accepted || !failed.firstMismatch?.message) {
    errors.push('failed run must show first mismatch and must not claim acceptance');
  }
  const passed = judgePracticeOutcome({
    results: [{passed: true}, {passed: true}], total: 2,
    problem: {slug: 'two-sum', url: 'https://leetcode.com/problems/two-sum/'}
  });
  if (!passed.publicExamplesPassed || passed.accepted || passed.stage !== 'next') {
    errors.push('example pass must stay separate from external acceptance');
  }
  if (keyboardCommand({key: 'Enter', ctrlKey: true}, {runAvailable: true}) !== 'run-examples') errors.push('Ctrl+Enter retry shortcut is missing');
  if (nextUnsolvedSlug({currentSlug: 'two-sum', items, attempts: {}}) !== 'median') errors.push('next unsolved selection drifted');
  const roundTrip = roundTripPracticeDraft({drafts: {}}, {
    slug: 'two-sum', language: 'python', variant: false, code: 'def two_sum(): pass', cursor: {start: 3, end: 5}
  });
  if (roundTrip.draft?.code !== 'def two_sum(): pass' || roundTrip.draft?.cursor.start !== 3) errors.push('draft round trip lost code or cursor');
  const storage = memoryStorage();
  creditPracticeSolve(storage, {slug: 'two-sum', language: 'python'});
  creditPracticeSolve(storage, {slug: 'two-sum', language: 'python'});
  creditTrailRound(storage, {trailKey: 'foundations'});
  creditTrailRound(storage, {trailKey: 'foundations'});
  const ledger = readLearnerState(storage);
  const summary = completionSummary(ledger);
  if (summary.problems !== 1 || summary.trails !== 1 || !storage.getItem(LEARNER_STATE_KEY)) {
    errors.push('one solve or trail round did not credit exactly once in the shared ledger');
  }

  warnings.push('LC10 ten-problem browser signoff not run here; this check records model and source wiring only.');
  const result = {
    ok: errors.length === 0,
    errors,
    warnings,
    facts,
    lc: {
      LC02: facts.feedbackExport ? 'source-verified' : 'missing',
      LC03: facts.successSplitUsed ? 'source-verified' : 'missing',
      LC04: facts.draftRoundTrip ? 'source-verified' : 'missing',
      LC06: facts.finderControls ? 'source-verified' : 'missing',
      LC07: facts.keyboardRetry ? 'source-verified' : 'missing',
      LC08: roundTrip.draft ? 'model-verified; browser extension tab not run' : 'missing',
      LC09: facts.trailLedger && facts.trailCredit ? 'source-verified' : 'missing',
      LC10: 'not-run'
    }
  };
  try {
    await mkdir(resolve(ROOT, '.cache/qa'), {recursive: true});
    await writeFile(resolve(ROOT, OUT), JSON.stringify(result, null, 2) + '\n');
  } catch {}
  return result;
}

async function main() {
  const result = await runCheck();
  console.log(`Practice loop: ${Object.values(result.facts).filter(Boolean).length}/${Object.keys(result.facts).length} wiring facts | Errors: ${result.errors.length}`);
  for (const error of result.errors) console.log('  ERROR ' + error);
  for (const warning of result.warnings) console.log('  NOTE ' + warning);
  if (!result.ok) process.exitCode = 1;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
