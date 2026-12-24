import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

import {
  TODAY_NOTE,
  TODAY_UPDATED_EVENT,
  mountLearnToday,
  todayViewModel
} from '../app/learn-today.js';
import {normalizeRecallState} from '../app/recall-model.js';
import {recordLearningEvidence} from '../app/learning-evidence.js';

const NOW = new Date('2026-12-18T12:00:00.000Z').getTime();
const DAY = 24 * 60 * 60 * 1000;

const lessons = [
  {id: 'welcome', title: 'Welcome', minutes: 8, level: 'beginner', language: 'javascript', summary: 'Run a line.'},
  {id: 'reading-code', title: 'Reading code', minutes: 10, level: 'beginner', language: 'javascript', summary: 'Read a program.'}
];

function dueState() {
  return normalizeRecallState({
    cards: {
      'welcome::q0': {
        kind: 'quiz', seen: true, attempts: 1, correct: 1,
        reviewedAt: NOW - 3 * DAY, dueAt: NOW - DAY, intervals: 1,
        intervalMinutes: 60, repetitions: 1, ease: 2.5, lastResult: 'correct'
      }
    }
  });
}

function weakLedgerState() {
  const first = recordLearningEvidence({}, {
    conceptId: 'arrays-and-loops',
    level: 'predict',
    result: 'fail',
    source: 'lesson',
    sourceId: 'arrays-loops',
    at: '2026-12-17T10:00:00.000Z',
    detail: 'Predicted 40, expected 43.'
  });
  assert.equal(first.applied, true);
  return first.state;
}

function cardsForDue() {
  return [{
    id: 'welcome::q0',
    kind: 'quiz',
    lessonId: 'welcome',
    lessonTitle: 'Welcome',
    language: 'javascript',
    question: 'What prints?',
    options: ['A', 'B'],
    answer: 0
  }];
}

function baseOptions(overrides = {}) {
  return {
    state: normalizeRecallState(),
    cards: [],
    lessons,
    completedIds: new Set(),
    currentLessonId: 'welcome',
    language: 'javascript',
    hrefs: {recall: './learn.html?recall=1', learn: './learn.html', practice: './problems-v2.html', bug: './bug-hunt.html'},
    now: NOW,
    ...overrides
  };
}

test('todayViewModel wraps next action, due review, weak spot, project, and plan without inventing data', () => {
  const empty = todayViewModel(baseOptions());
  assert.equal(empty.due.count, 0);
  assert.equal(empty.due.minutes, 0);
  assert.equal(empty.due.showLink, false);
  assert.equal(empty.weakConcept, null);
  assert.equal(empty.activeProject, null);
  assert.equal(empty.plan, null);
  assert.match(empty.continueAction.title, /Reading code|Welcome/);
  assert.ok(empty.continueAction.why);
  assert.equal(empty.note, TODAY_NOTE);

  const state = dueState();
  const due = todayViewModel(baseOptions({state, cards: cardsForDue()}));
  assert.equal(due.due.count, 1);
  assert.equal(due.due.minutes, 2);
  assert.equal(due.due.showLink, true);
  assert.equal(due.due.href, './learn.html?recall=1');

  const ledger = weakLedgerState();
  const weakOptions = baseOptions();
  weakOptions.state = {...weakOptions.state, version: ledger.version, activity: ledger.activity, progress: ledger.progress};
  const weak = todayViewModel(weakOptions);
  assert.ok(weak.weakConcept);
  assert.equal(weak.weakConcept.conceptId, 'arrays-and-loops');
  assert.equal(weak.weakConcept.nextLevel, 'predict');
  assert.match(weak.weakConcept.why, /failed|partly/);
  assert.match(weak.weakConcept.href, /lesson=arrays-loops/);

  const rich = todayViewModel(baseOptions({
    activeProject: {
      id: 'bookbot',
      title: 'BookBot',
      milestone: 'Count the words',
      nextTest: 'missing file returns a clear error',
      href: './projects.html?project=bookbot',
      lastEditedAt: new Date(NOW - 2 * 60 * 60 * 1000).toISOString()
    },
    plan: {weeklyIntent: 'Finish Stage 1', minutes: 90},
    state: {...weakOptions.state, version: 1, activity: {
      ...ledger.activity,
      trace1: {
        id: 'trace1',
        kind: 'learning.evidence',
        surface: 'learn',
        targetId: 'tracing-state::reading-code',
        at: '2026-12-17T12:00:00.000Z',
        meta: {
          conceptId: 'tracing-state', level: 'trace', result: 'pass', source: 'lesson',
          sourceId: 'reading-code', at: '2026-12-17T12:00:00.000Z',
          detail: 'total changes on line 4 because nums[2] is 6.'
        }
      }
    }}
  }));
  assert.equal(rich.activeProject.title, 'BookBot');
  assert.equal(rich.activeProject.detail, 'Milestone: Count the words · Next test: missing file returns a clear error');
  assert.equal(rich.activeProject.lastEditedText, '2 hours ago');
  assert.equal(rich.activeProject.href, './projects.html?project=bookbot');
  assert.equal(rich.plan.text, 'Finish Stage 1 · 90 min this week');
  assert.equal(rich.recentTraceInsight, 'total changes on line 4 because nums[2] is 6.');
});

test('unsafe due review links fall back to the safe Learn recall link', () => {
  const view = todayViewModel(baseOptions({
    state: dueState(),
    cards: cardsForDue(),
    hrefs: {recall: 'javascript:alert(1)'}
  }));
  assert.equal(view.due.showLink, true);
  assert.equal(view.due.href, './learn.html?recall=1');
  const project = todayViewModel(baseOptions({
    activeProject: {title: 'P', nextTest: 't', href: 'javascript:alert(1)'}
  }));
  assert.equal(project.activeProject.href, './projects.html');
});

class FakeNode {
  constructor(tag) {
    this.tagName = String(tag).toUpperCase();
    this.children = [];
    this.attrs = {};
    this.listeners = {};
    this.className = '';
    this.textContent = '';
    this.href = '';
    this.id = '';
    this.isConnected = true;
  }
  append(...nodes) {
    for (const item of nodes) if (item && item.tagName) this.children.push(item);
  }
  replaceChildren(...nodes) { this.children = []; this.append(...nodes); }
  setAttribute(name, value) { this.attrs[name] = String(value); if (name === 'id') this.id = String(value); }
  getAttribute(name) { return this.attrs[name] ?? null; }
  addEventListener(type, handler) { (this.listeners[type] ||= []).push(handler); }
  removeEventListener(type, handler) {
    this.listeners[type] = (this.listeners[type] || []).filter(item => item !== handler);
  }
  dispatchEvent(event) { this.dispatched = event; return true; }
}

function installEnvironment() {
  const previousDocument = globalThis.document;
  const previousWindow = globalThis.window;
  const windowListeners = {};
  globalThis.document = {createElement: tag => new FakeNode(tag)};
  globalThis.window = {
    addEventListener(type, handler) { (windowListeners[type] ||= []).push(handler); },
    removeEventListener(type, handler) {
      windowListeners[type] = (windowListeners[type] || []).filter(item => item !== handler);
    },
    dispatch(type) { for (const handler of [...(windowListeners[type] || [])]) handler({type}); }
  };
  return {
    windowListeners,
    restore() {
      if (previousDocument === undefined) delete globalThis.document;
      else globalThis.document = previousDocument;
      if (previousWindow === undefined) delete globalThis.window;
      else globalThis.window = previousWindow;
    }
  };
}

function allNodes(node) {
  const found = [node];
  for (const child of node.children || []) found.push(...allNodes(child));
  return found;
}

function textOf(node) {
  let text = String(node.textContent || '');
  for (const child of node.children || []) text += ` ${textOf(child)}`;
  return text;
}

function rowsByKind(host, kind) {
  return allNodes(host).filter(node => node.tagName === 'LI' && node.attrs['data-kind'] === kind);
}

test('mountLearnToday renders the visible command center and hides absent optional rows', () => {
  const env = installEnvironment();
  try {
    const host = new FakeNode('div');
    const mounted = mountLearnToday(host, () => baseOptions({
      state: {...dueState(), ...(() => {
        const ledger = weakLedgerState();
        return {version: ledger.version, activity: ledger.activity, progress: ledger.progress};
      })()},
      cards: cardsForDue()
    }));
    assert.ok(mounted);
    const text = textOf(host);
    assert.match(text, /TODAY/);
    assert.match(text, /Review due/);
    assert.match(text, /1 due · 2 min mixed drill/);
    assert.match(text, /One weak spot/);
    assert.match(text, /arrays-and-loops|Arrays and loops/);
    assert.match(text, new RegExp(TODAY_NOTE));
    assert.equal(rowsByKind(host, 'project').length, 0);
    assert.equal(rowsByKind(host, 'plan').length, 0);
    assert.equal(rowsByKind(host, 'trace').length, 0);

    const dueRow = rowsByKind(host, 'due')[0];
    const links = allNodes(dueRow).filter(node => node.tagName === 'A');
    assert.equal(links.length, 1);
    assert.equal(links[0].href, './learn.html?recall=1');
    assert.match(textOf(links[0]), /Start the review/);

    const weakRow = rowsByKind(host, 'weak')[0];
    const weakLinks = allNodes(weakRow).filter(node => node.tagName === 'A');
    assert.equal(weakLinks.length, 1);
    assert.match(weakLinks[0].href, /^\.\/learn\.html\?lesson=arrays-loops/);
    assert.match(textOf(weakLinks[0]), /Practice this concept/);
    assert.equal(allNodes(host).some(node => node.tagName === 'A' && /^javascript:/i.test(node.href)), false);
  } finally {
    env.restore();
  }
});

test('mountLearnToday shows optional project, plan, and trace rows only when supplied and refreshes on events', () => {
  const env = installEnvironment();
  try {
    const host = new FakeNode('div');
    let options = baseOptions();
    const mounted = mountLearnToday(host, () => options);
    assert.equal(rowsByKind(host, 'due').length, 1);
    assert.equal(allNodes(rowsByKind(host, 'due')[0]).filter(node => node.tagName === 'A').length, 0);
    assert.match(textOf(host), /No reviews due right now/);
    assert.equal(rowsByKind(host, 'weak').length, 0);

    options = baseOptions({
      activeProject: {title: 'BookBot', milestone: 'Count words', nextTest: 'missing file', href: './projects.html?project=bookbot'},
      plan: {weeklyIntent: 'Two short sessions', minutes: 40},
      state: {...dueState(), version: 1, activity: weakLedgerState().activity}
    });
    globalThis.window.dispatch('codefield:loop-updated');
    const text = textOf(host);
    assert.match(text, /Active project/);
    assert.match(text, /BookBot/);
    assert.match(text, /Two short sessions · 40 min this week/);
    assert.equal(rowsByKind(host, 'project').length, 1);
    assert.equal(rowsByKind(host, 'plan').length, 1);
    assert.equal(rowsByKind(host, 'weak').length, 1);
    assert.ok(mounted.model);

    // A recall update also refreshes the due row.
    options = baseOptions({state: dueState(), cards: cardsForDue()});
    globalThis.window.dispatch('codefield:recall-updated');
    assert.match(textOf(host), /1 due · 2 min mixed drill/);
    assert.equal(allNodes(rowsByKind(host, 'due')[0]).filter(node => node.tagName === 'A').length, 1);

    const listenersBefore = (env.windowListeners['codefield:loop-updated'] || []).length;
    mounted.destroy();
    assert.equal(host.children.length, 0);
    assert.equal((env.windowListeners['codefield:loop-updated'] || []).length, listenersBefore - 1);
    assert.equal((env.windowListeners['codefield:recall-updated'] || []).length, 0);
  } finally {
    env.restore();
  }
});

test('Learn source mounts Today, merges ledger evidence, keeps prediction CSS, and adds its own deferred CSS', () => {
  const root = new URL('../', import.meta.url);
  const learnJs = readFileSync(new URL('app/learn.js', root), 'utf8');
  const todayJs = readFileSync(new URL('app/learn-today.js', root), 'utf8');
  const learnHtml = readFileSync(new URL('app/learn.html', root), 'utf8');
  const css = readFileSync(new URL('app/learn-today.css', root), 'utf8');

  assert.match(learnJs, /import \{ mountLearnToday \} from '\.\/learn-today\.js'/);
  assert.match(learnJs, /learnToday = mountLearnToday\(todayHost, \(\) => learnLoopOptions\(lesson\)\)/);
  assert.match(learnJs, /learnToday\?\.destroy\(\)/);
  assert.match(learnJs, /learnToday\?\.refresh\?\.\(\)/);
  assert.match(learnJs, /activity: ledger\.activity \|\| \{\}/);
  assert.match(learnJs, /import \{ resolveActiveProject \} from '\.\/active-project\.js'/);
  assert.match(learnJs, /activeProject: resolveActiveProject\(\{progress, now: Date\.now\(\)\}\),\n    plan: null,/);
  assert.match(todayJs, /addEventListener\?\.\(name, refresh\)/);
  assert.match(todayJs, /removeEventListener\?\.\(name, refresh\)/);
  assert.match(todayJs, /RECALL_UPDATED_EVENT/);
  assert.match(todayJs, /LEARN_LOOP_UPDATED_EVENT/);
  assert.match(learnJs, /version: ledger\.version \|\| 1/);
  assert.ok(learnJs.includes('RECALL_UPDATED_EVENT') && learnJs.includes('learn-today.js'));
  assert.match(learnJs, /import \{ mountPredictionLock, predictionForLesson \} from '\.\/prediction-lock\.js'/);

  assert.match(learnHtml, /data-sources="\.\/learning-board\.css,\.\/recall-deck\.css,\.\/learning-loop\.css,\.\/prediction-lock\.css,\.\/learn-today\.css,\.\/lesson-loop\.css"/);
  assert.equal((learnHtml.match(/<link rel="stylesheet" href="\.\/route-learn/g) || []).length, 2);
  assert.equal(css.includes('.learn-today'), true);
  assert.equal(css.includes('.learn-today-link'), true);
  assert.equal(TODAY_UPDATED_EVENT, 'codefield:today-updated');
});
