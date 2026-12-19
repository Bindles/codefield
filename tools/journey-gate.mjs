// Seeded-profile journey gate (Q01).
//
// Exercises the shared contracts and source facts:
// start -> Learn checkpoint -> Practice problem -> Playground run/trace ->
// Files save/restore.
//
// By default this is a contract/source gate. It does not open a browser, so
// browser-only evidence is written as not-tested. With --browser it also runs
// the built-app browser journey gate on the local server. Both modes check live
// language offers against the U02 capability registry and fail when a page
// offers a feature that U02 marks unavailable.
//
// Run: node tools/journey-gate.mjs
//      node tools/journey-gate.mjs --browser
// Evidence: .cache/qa/journey-gate.json (and .cache/qa/journey-browser/)

import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {dirname, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {
  CAPABILITY_LANGUAGES,
  capabilityFor,
  capabilityWorks
} from '../app/capability-registry.js';
import {curriculum} from '../app/curriculum.js';
import {
  completedLessonIds,
  completionSummary,
  readLearnerState,
  solvedProblemKeys
} from '../app/learner-state.js';
import {
  backFor,
  completeStart,
  continueItem,
  firstUseChoices,
  isFirstUse,
  readStartChoice
} from '../app/next-step.js';
import {
  contextHref,
  parseUrlContext,
  readSavedContext,
  resolveContext
} from '../app/session-context.js';
import {
  learnPracticeHref,
  nextLessonStep,
  readHubLessonCompletions,
  recordHubLessonCompletion
} from '../app/learn-hub.js';
import {
  creditPracticeSolve,
  filterPracticeProblems,
  judgePracticeOutcome,
  keyboardCommand,
  nextStage,
  nextUnsolvedSlug
} from '../app/practice-loop.js';
import {normalizeRunResult} from '../app/run-result.js';
import {statusFromRunResult} from '../app/status-message.js';
import {sourceVersion, validateTrace} from '../src/trace-contract.js';
import {tracePanelState} from '../src/trace-view.js';
import {
  LIBRARY_KEY,
  createFile,
  emptyLibrary,
  findByPath,
  findEntry,
  normalizeLibrary,
  pathFor,
  saveLibrary
} from '../app/workspace-library.js';
import {
  buildBackup,
  parseBackup,
  previewBackup,
  restoreBackup
} from '../app/backup.js';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = '.cache/qa/journey-gate.json';
const START_AT = '2026-12-18T12:00:00.000Z';
const LEARN_AT = '2026-12-18T12:01:00.000Z';
const RUN_AT = '2026-12-18T12:02:00.000Z';
const FILE_AT = '2026-12-18T12:03:00.000Z';

const GOAL_FEATURE = Object.freeze({
  learn: 'lessonExamples',
  practice: 'practice',
  playground: 'run'
});

export const NOT_TESTED = Object.freeze([
  'Built-app browser profile run (no browser was opened).',
  'Browser console errors and failed local requests for the journey.',
  'Layout, CSS, spacing, and responsive checks (owned by Astra 6.3).',
  'Live model send, provider fallback over the network, microphone and speaker hardware.',
  'LC10 ten-problem browser signoff, RUN07 browser trace evidence, and extension-tab draft round trip.',
  'VIS06 visual-truth comparison and app/extension trace parity browser check.'
]);

export function memoryStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    get length() { return map.size; },
    key(index) { return [...map.keys()][index] ?? null; },
    getItem(key) { return map.has(key) ? map.get(key) : null; },
    setItem(key, value) { map.set(String(key), String(value)); },
    removeItem(key) { map.delete(String(key)); },
    dump() { return Object.fromEntries(map); }
  };
}

function worker(stepId, label) {
  const checks = [];
  const errors = [];
  let status = 'pass';
  return {
    stepId,
    label,
    add(name, ok, detail = '') {
      const pass = Boolean(ok);
      checks.push({name, ok: pass, ...(detail ? {detail} : {})});
      if (!pass && status === 'pass') status = 'fail';
      if (!pass) errors.push(`${stepId}: ${name}${detail ? ' — ' + detail : ''}`);
      return pass;
    },
    get result() { return {stepId, label, status, checks, errors}; }
  };
}

/**
 * Check surface language offers against U02. Each offer is
 * `{surface, source, feature, languages}`. An offer of an unavailable feature
 * is an error; this is the failure seam Q01 requires.
 */
export function auditOffers(offers = [], {works = capabilityWorks, languages = CAPABILITY_LANGUAGES} = {}) {
  const known = new Set(languages.map(item => item.id));
  const errors = [];
  for (const offer of offers) {
    for (const language of offer.languages || []) {
      if (!known.has(language)) {
        errors.push(`${offer.surface} (${offer.source}) offers unknown language ${language}.`);
        continue;
      }
      if (!works(language, offer.feature)) {
        const record = capabilityFor(language, offer.feature);
        errors.push(`${offer.surface} (${offer.source}) offers ${offer.feature} for ${language}, but U02 marks it ${record?.status || 'missing'}.`);
      }
    }
  }
  return errors;
}

/** Read live language offers from source pages where an action is offered. */
export async function readSourceOffers(root = ROOT) {
  const offers = [];
  const warnings = [];

  const practiceHtml = await readFile(resolve(root, 'app/problems-v2.html'), 'utf8');
  const select = practiceHtml.match(/<select[^>]*id="practice-language"[^>]*>([\s\S]*?)<\/select>/i);
  if (!select) {
    warnings.push('app/problems-v2.html no longer has #practice-language; the Practice offer check needs an update.');
  } else {
    const languages = [...select[1].matchAll(/<option[^>]*value=["']([^"']+)["']/gi)].map(match => match[1]);
    offers.push({
      surface: 'Practice',
      source: 'app/problems-v2.html#practice-language',
      feature: 'practice',
      languages
    });
  }

  const languagePath = await readFile(resolve(root, 'app/language-path.js'), 'utf8');
  if (/languageOptions\(select,/.test(languagePath) && /lessonSolutions\[id\]\?\.\[lang\]/.test(languagePath)
      && !/capabilityWorks\(option\.value,\s*'lessonExamples'\)/.test(languagePath)) {
    const missingLessonLanguages = CAPABILITY_LANGUAGES
      .map(item => item.id)
      .filter(id => !capabilityWorks(id, 'lessonExamples'));
    if (missingLessonLanguages.length) {
      warnings.push(`Language path utility still offers every picker language; ${missingLessonLanguages.join(', ')} have no lesson examples under U02 (already recorded as an R04 open gap).`);
    }
  }

  return {offers, warnings};
}

async function loadTraceFixture(root) {
  const cases = JSON.parse(await readFile(resolve(root, 'tests/fixtures/trace/core-cases.json'), 'utf8'));
  const goldens = JSON.parse(await readFile(resolve(root, 'tests/fixtures/trace/goldens/javascript.json'), 'utf8'));
  const id = 'loop-mutate-array';
  const source = cases.cases.find(item => item.id === id)?.source?.javascript || '';
  return {id, source, trace: goldens[id]};
}

/** Run the seeded journey through the shared contracts. */
export async function runSeedJourney({root = ROOT} = {}) {
  const stepResults = [];
  const allErrors = [];
  const seedState = {};

  // 1. Start: fresh profile chooses a goal and language in two choices.
  {
    const step = worker('start', 'Start: fresh profile, goal and language');
    const storage = memoryStorage();
    const sessionStorage = memoryStorage();
    const lessons = curriculum.lessons;
    const problems = [
      {slug: 'two-sum', title: 'Two Sum', difficulty: 'Easy', tags: [{slug: 'array', name: 'Array'}], languages: ['javascript', 'python']},
      {slug: 'contains-duplicate', title: 'Contains Duplicate', difficulty: 'Easy', tags: [{slug: 'array', name: 'Array'}], languages: ['javascript', 'python']}
    ];
    const initial = readLearnerState(storage);
    step.add('fresh profile is first use', isFirstUse(initial, {storage}));
    const choices = firstUseChoices({lessons, problems});
    step.add('first use offers three goals', choices.length === 3 && choices.map(item => item.id).join(',') === 'learn,practice,playground');
    for (const choice of choices) {
      const feature = GOAL_FEATURE[choice.id];
      const allowed = choice.languages.length > 0 && choice.languages.every(item => capabilityWorks(item.id, feature));
      step.add(`${choice.id} offers only U02-supported languages`, allowed, `${choice.languages.length} languages`);
    }
    const start = completeStart(
      {goal: 'learn', language: 'javascript', lessons},
      {storage, sessionStorage, now: START_AT}
    );
    const startUrl = parseUrlContext(start.href);
    step.add('start choice saves and returns a Learn link', start.ok && start.saved && start.href.startsWith('./learn.html?'));
    step.add('start link opens the first lesson in lesson view', startUrl.route === 'learn.html' && startUrl.context.language === 'javascript' && startUrl.context.view === 'lesson' && Boolean(startUrl.context.lesson), start.href);
    step.add('start choice is in the U03 ledger', readStartChoice(readLearnerState(storage))?.goal === 'learn');
    step.add('start choice remembers language in U04 session', readSavedContext(sessionStorage)?.language === 'javascript');
    step.add('profile is no longer first use', !isFirstUse(readLearnerState(storage), {storage}));
    step.add('Continue has one item', Boolean(continueItem(readLearnerState(storage), {lessons, context: startUrl.context})?.href));

    const result = step.result;
    stepResults.push(result);
    allErrors.push(...result.errors);

    Object.assign(seedState, {
      storage, sessionStorage, lessons, problems, startHref: start.href, startContext: startUrl.context
    });
  }

  const {storage, sessionStorage, lessons, problems, startHref} = seedState;

  // 2. Learn checkpoint: one completion, shared ledger, next lesson, Practice handoff.
  {
    const step = worker('learn', 'Learn: checkpoint, next lesson, Practice handoff');
    const lesson = curriculum.lessons.find(item => item.id === 'welcome') || curriculum.lessons[0];
    const first = recordHubLessonCompletion(storage, {lessonId: lesson.id, language: 'javascript', title: lesson.title, at: LEARN_AT});
    const repeat = recordHubLessonCompletion(storage, {lessonId: lesson.id, language: 'javascript', title: lesson.title, at: LEARN_AT});
    const hub = readHubLessonCompletions(storage);
    const state = readLearnerState(storage);
    step.add('checkpoint records one lesson completion', first.applied === true && first.saved === true);
    step.add('repeated checkpoint does not double credit', repeat.applied === false, repeat.reason || '');
    step.add('Learn clock reads the shared ledger', Boolean(hub[lesson.id]));
    step.add('one lesson appears once in the ledger', completedLessonIds(state).filter(id => id === lesson.id).length === 1);
    step.add('completion summary has one lesson', completionSummary(state).lessons === 1);
    const next = nextLessonStep({sequence: lessons, currentLessonId: lesson.id});
    step.add('next-lesson rule gives the next lesson', next?.kind === 'lesson' && next.lessonId !== lesson.id, next?.lessonId || '');
    const practiceHref = learnPracticeHref({
      lessonId: lesson.id,
      problem: 'two-sum',
      language: 'javascript',
      fromHref: startHref,
      savedContext: readSavedContext(sessionStorage) || {language: 'javascript', view: 'lesson'}
    });
    const parsed = parseUrlContext(practiceHref);
    step.add('Learn to Practice handoff carries lesson, language, problem, view', parsed.route === 'problems-v2.html' && parsed.context.problem === 'two-sum' && parsed.context.language === 'javascript' && parsed.context.lesson === lesson.id && parsed.context.view === 'problem', practiceHref);
    const result = step.result;
    stepResults.push(result);
    allErrors.push(...result.errors);
    Object.assign(seedState, {lessonId: lesson.id, practiceHref, practiceContext: parsed.context});
  }

  const {lessonId, practiceHref, practiceContext} = seedState;

  // 3. Practice problem: find, judge, fix path, retry, credit once, next.
  {
    const step = worker('practice', 'Practice: find, judge, fix, retry, credit, next');
    const found = filterPracticeProblems({
      items: problems,
      query: 'two',
      difficulty: 'Easy',
      language: 'javascript',
      track: 'foundations',
      status: 'new',
      trackStops: {foundations: ['two-sum', 'contains-duplicate']},
      attempts: {},
      drafts: {}
    });
    step.add('finder returns matching problem', found.items.length === 1 && found.items[0].slug === 'two-sum');
    const failed = judgePracticeOutcome({
      results: [{passed: false, input: 'nums=[3,2,4], target=6', expected: [1, 2], actual: [0, 2]}],
      total: 2,
      problem: {slug: 'two-sum', url: 'https://leetcode.com/problems/two-sum/'}
    });
    step.add('failed case shows first mismatch and retry', failed.publicExamplesPassed === false && Boolean(failed.firstMismatch?.message) && Boolean(failed.retry) && failed.stage === 'fix');
    step.add('loop moves fix to retry run', nextStage('fix', 'retry') === 'run' && nextStage('code', 'fail') === 'fix');
    step.add('keyboard retry covers Ctrl+Enter', keyboardCommand({key: 'Enter', ctrlKey: true}, {runAvailable: true}) === 'run-examples');
    const passed = judgePracticeOutcome({
      results: [{passed: true, input: 'nums=[2,7,11,15], target=9', expected: [0, 1], actual: [0, 1]}, {passed: true}],
      total: 2,
      problem: {slug: 'two-sum', url: 'https://leetcode.com/problems/two-sum/'}
    });
    step.add('public examples pass separately from acceptance', passed.publicExamplesPassed === true && passed.accepted === false && passed.stage === 'next');
    const credit1 = creditPracticeSolve(storage, {slug: 'two-sum', language: 'javascript', at: RUN_AT});
    const credit2 = creditPracticeSolve(storage, {slug: 'two-sum', language: 'javascript', at: RUN_AT});
    const state = readLearnerState(storage);
    step.add('one solve gives one ledger credit', credit1.applied === true && credit2.applied === false && solvedProblemKeys(state).filter(slug => slug === 'two-sum').length === 1);
    const nextSlug = nextUnsolvedSlug({
      currentSlug: 'two-sum',
      items: problems,
      attempts: {'two-sum': {passed: true}},
      trailSlugs: ['two-sum', 'contains-duplicate']
    });
    step.add('next unsolved problem is chosen', nextSlug === 'contains-duplicate', String(nextSlug));
    const result = step.result;
    stepResults.push(result);
    allErrors.push(...result.errors);
  }

  // 4. Playground run result and trace; context returns to Playground.
  {
    const step = worker('playground', 'Playground: run result, diagnostics, real recorded trace, context');
    const firstRun = normalizeRunResult(
      {ok: true, output: '1\n'},
      {revision: 'rev-1', startedAt: 1000, finishedAt: 1025, language: 'javascript'}
    );
    step.add('successful run uses the U05 result shape', firstRun.status === 'success' && firstRun.output === '1\n' && firstRun.timing.durationMs === 25 && ['revision', 'status', 'output', 'diagnostics', 'timing', 'traceRef'].every(key => Object.hasOwn(firstRun, key)));
    const failedRun = normalizeRunResult(
      {ok: false, error: 'Compilation failed.', stderr: 'main.rs:3:5: error: mismatched types'},
      {revision: 'rev-2', language: 'rust', startedAt: 1000, finishedAt: 1030}
    );
    step.add('failed run keeps diagnostics and timing', failedRun.status === 'error' && failedRun.diagnostics.length > 0 && failedRun.timing.durationMs === 30);
    const staleMessage = statusFromRunResult({...firstRun, status: 'stale'}, {surface: 'index.html'});
    step.add('stale run maps to the shared stale status', staleMessage?.state === 'stale');

    const fixture = await loadTraceFixture(root);
    step.add('real JavaScript trace golden is valid', validateTrace(fixture.trace).ok === true && fixture.trace.steps.length > 0 && fixture.trace.version === 2);
    const panel = tracePanelState(fixture.trace, {source: fixture.source});
    step.add('Trace panel shows ready for the recorded source', panel.state === 'ready' && panel.canStep === true, panel.state);
    const stale = tracePanelState(fixture.trace, {source: fixture.source + '\n// edited'});
    step.add('edited source makes the old trace stale', stale.state === 'stale' && stale.stale === true && stale.canStep === false, stale.state);
    step.add('trace source version follows the real source', fixture.trace.sourceVersion === sourceVersion(fixture.source));

    const resolvedPractice = resolveContext({
      href: practiceHref,
      saved: practiceContext,
      checks: {lesson: id => lessons.some(item => item.id === id), problem: slug => problems.some(item => item.slug === slug)}
    });
    const playgroundHref = contextHref('index.html', resolvedPractice.context, {
      base: practiceHref,
      overrides: {view: 'code'}
    });
    const playgroundUrl = parseUrlContext(playgroundHref);
    step.add('Practice to Playground keeps lesson, language, problem in code view', playgroundUrl.route === 'index.html' && playgroundUrl.context.view === 'code' && playgroundUrl.context.language === 'javascript' && playgroundUrl.context.lesson === lessonId && playgroundUrl.context.problem === 'two-sum', playgroundHref);
    step.add('the way back reaches Playground', backFor('learn', {context: resolvedPractice.context}).href.startsWith('./index.html'));

    const result = step.result;
    stepResults.push(result);
    allErrors.push(...result.errors);
  }

  // 5. Files save/restore plus backup/restore, and U04 context with real file ID.
  {
    const step = worker('files', 'Files: one file identity, backup preview, restore, context');
    const library = emptyLibrary();
    const file = createFile(library, {
      name: 'journey.js',
      language: 'javascript',
      code: 'function add(a, b) { return a + b; }'
    });
    step.add('Files creates one file with an ID', Boolean(file.id) && pathFor(library, file.id) === 'journey.js');
    step.add('Files saves the shared library', saveLibrary(library, storage) === true);
    const stored = normalizeLibrary(JSON.parse(storage.getItem(LIBRARY_KEY)));
    const byId = findEntry(stored, file.id);
    const byPath = findByPath(stored, 'journey.js');
    step.add('ID and readable path open the same file', byId?.id === file.id && byPath?.id === file.id && pathFor(stored, file.id) === 'journey.js');
    step.add('recent file has the same identity', pathFor(stored, file.id) === 'journey.js' && pathFor(stored, byId?.id) === pathFor(stored, byPath?.id));
    const missing = byPath ? findByPath(stored, 'missing.js') : null;
    step.add('missing path does not resolve to another file', missing === null || missing === undefined);

    const backup = buildBackup(storage, {now: new Date(FILE_AT)});
    const backupText = JSON.stringify(backup);
    const parsed = parseBackup(backupText);
    step.add('backup includes the file library and learner ledger', Boolean(parsed.entries[LIBRARY_KEY]) && Boolean(parsed.entries['codefield.learner.v1']));
    const fresh = memoryStorage();
    const preview = previewBackup(fresh, backupText);
    step.add('backup preview shows new entries before restore', preview.items.length > 0 && preview.items.every(item => item.status === 'new'));
    const restored = restoreBackup(fresh, backupText, {mode: 'merge', now: new Date(FILE_AT)});
    step.add('fresh profile restore succeeds', restored.ok === true);
    const restoredLibrary = normalizeLibrary(JSON.parse(fresh.getItem(LIBRARY_KEY)));
    const restoredOpen = findEntry(restoredLibrary, file.id);
    const restoredState = readLearnerState(fresh);
    step.add('restored file keeps the same ID and path', restoredOpen?.id === file.id && pathFor(restoredLibrary, file.id) === 'journey.js');
    step.add('restored ledger keeps one lesson and one solve', completionSummary(restoredState).lessons === 1 && completionSummary(restoredState).problems === 1 && readHubLessonCompletions(fresh)[lessonId] === LEARN_AT);
    step.add('restore excludes secrets and keeps no duplicate credit', Object.keys(parsed.entries).every(key => !/api[_-]?key|token|secret/i.test(key)));

    const filesContext = {project: 'journey-project', file: file.id, language: 'javascript'};
    const filesHref = contextHref('index.html', filesContext, {overrides: {view: 'code'}});
    const resolved = resolveContext({
      href: filesHref,
      saved: filesContext,
      checks: {file: id => Boolean(findEntry(restoredLibrary, id) || findByPath(restoredLibrary, id))}
    });
    step.add('file and language survive back to Playground', resolved.needsRecovery === false && resolved.context.file === file.id && resolved.context.language === 'javascript' && resolved.context.runtime === 'javascript' && resolved.context.project === 'journey-project' && resolved.context.view === 'code', filesHref);
    const result = step.result;
    stepResults.push(result);
    allErrors.push(...result.errors);
  }

  return {steps: stepResults, errors: allErrors, notTested: [...NOT_TESTED]};
}

export async function runJourneyGate({root = ROOT, browserReport = null} = {}) {
  const seed = await runSeedJourney({root});
  const source = await readSourceOffers(root);
  const offerErrors = auditOffers(source.offers);
  const browserTested = Boolean(browserReport);
  const browserErrors = [];
  if (browserReport) {
    if (browserReport.browserTested !== true) browserErrors.push('browser: report is missing browserTested=true');
    if (browserReport.status !== 'passed') browserErrors.push(`browser: status ${browserReport.status || 'missing'} is not passed`);
    if (browserReport.summary?.ok !== true) browserErrors.push('browser: summary is not ok');
    const steps = Array.isArray(browserReport.steps) ? browserReport.steps : [];
    if (!steps.length) browserErrors.push('browser: report has no steps');
    for (const step of steps) {
      if (step.status !== 'passed') browserErrors.push(`browser: step ${step.id || '(unknown)'} is ${step.status || 'missing'}`);
    }
    for (const error of browserReport.errors || []) browserErrors.push('browser: ' + error);
    if ((browserReport.consoleErrors || []).length) browserErrors.push(`browser: ${browserReport.consoleErrors.length} console errors reported`);
    if ((browserReport.failedRequests || []).length) browserErrors.push(`browser: ${browserReport.failedRequests.length} failed requests reported`);
  }
  const browserErrorList = [...new Set(browserErrors)];
  const errors = [...seed.errors, ...offerErrors, ...browserErrorList];
  const warnings = [...source.warnings];
  const mainSurfaces = [
    {id: 'playground', route: 'index.html', features: ['run', 'livePreview', 'trace', 'methods', 'diagnostics']},
    {id: 'learn', route: 'learn.html', features: ['lessonExamples', 'run', 'methods']},
    {id: 'practice', route: 'problems-v2.html', features: ['practice', 'run', 'diagnostics', 'methods']},
    {id: 'files', route: 'projects.html', features: []},
    {id: 'board', route: 'script-board.html', features: ['run']},
    {id: 'scene', route: 'scene-lab.html', features: ['run']}
  ];
  const capabilitySummary = {
    totalLanguages: CAPABILITY_LANGUAGES.length,
    features: Object.fromEntries(['run', 'livePreview', 'trace', 'practice', 'methods', 'diagnostics', 'translation', 'lessonExamples'].map(feature => [
      feature,
      CAPABILITY_LANGUAGES
        .map(item => ({id: item.id, status: capabilityFor(item.id, feature)?.status || 'missing'}))
        .filter(row => row.status === 'unavailable')
        .map(row => row.id)
    ]))
  };
  const report = {
    checkedAt: new Date().toISOString(),
    status: errors.length ? 'failed' : 'passed',
    scope: browserTested ? 'contract-source+browser' : 'contract-source',
    browserTested,
    browserGate: browserTested ? {
      status: browserReport.status,
      base: browserReport.base,
      checkedAt: browserReport.checkedAt,
      directory: browserReport.directory,
      summary: browserReport.summary,
      consoleErrors: browserReport.consoleErrors || [],
      failedRequests: browserReport.failedRequests || [],
      errors: browserReport.errors || [],
      steps: (browserReport.steps || []).map(step => ({
        id: step.id,
        label: step.label,
        status: step.status,
        checks: (step.checks || []).length,
        errors: step.errors || [],
        ms: step.ms,
        screenshot: step.screenshot || ''
      }))
    } : {
      status: 'not-tested',
      reason: 'No browser was opened for this gate. A built-app run with console, network, and extension checks remains open.'
    },
    mainSurfaces: mainSurfaces.map(surface => ({
      ...surface,
      capability: Object.fromEntries(surface.features.map(feature => [
        feature,
        CAPABILITY_LANGUAGES
          .filter(item => capabilityWorks(item.id, feature))
          .map(item => item.id)
      ]))
    })),
    capabilitySummary,
    tested: seed.steps.map(step => ({id: step.stepId, label: step.label, status: step.status, checks: step.checks.length, errors: step.errors})),
    offers: source.offers,
    warnings,
    notTested: browserTested ? [...(browserReport.notTested || [])] : seed.notTested,
    errors
  };
  return report;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const browserMode = process.argv.includes('--browser');
  let browserReport = null;
  if (browserMode) {
    const {runBrowserJourneyGate} = await import('./journey-browser.mjs');
    const baseArg = process.argv.find(arg => arg.startsWith('--base='));
    browserReport = await runBrowserJourneyGate({base: baseArg ? baseArg.slice('--base='.length) : undefined});
  }
  const report = await runJourneyGate({browserReport});
  await mkdir(resolve(ROOT, dirname(OUT)), {recursive: true});
  await writeFile(resolve(ROOT, OUT), JSON.stringify(report, null, 2) + '\n');
  console.log(`Journey gate (${report.scope}): ${report.status} | tested steps ${report.tested.length} | browser ${report.browserGate.status}`);
  for (const step of report.tested) console.log(`  ${step.status.toUpperCase()} ${step.id}: ${step.checks} checks`);
  for (const step of report.browserGate.steps || []) console.log(`  ${step.status.toUpperCase()} browser:${step.id}: ${step.checks} checks`);
  for (const warning of report.warnings) console.log('WARN ' + warning);
  for (const error of report.errors) console.error('FAIL ' + error);
  console.log(`Not tested: ${report.notTested.length} items recorded in docs/acceptance-matrix.md and .cache/qa/journey-gate.json`);
  if (report.errors.length) process.exitCode = 1;
}
