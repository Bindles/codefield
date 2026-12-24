import test from 'node:test';
import assert from 'node:assert/strict';

import {
  LESSON_PRACTICE_KINDS,
  PRACTICE_LEVELS,
  STEP_LEVELS,
  lessonLoopModel,
  milestoneEvidence,
  milestoneSourceId,
  mountLessonLoop,
  practiceEvidence,
  traceEvidence,
  reviewEvidence
} from '../app/lesson-loop.js';
import { contentCurriculum } from '../app/content-sdk.js';
import { bundledContent } from '../app/content/index.js';
import { bookbotPack } from '../app/content/bookbot-path.js';
import { fixItPack } from '../app/content/fix-it-pack-path.js';
import { learningLoopV2Pack } from '../app/content/learning-loop-v2-path.js';
import { listLearningEvidence, recordLearningEvidence } from '../app/learning-evidence.js';
import { emptyLearnerState, readLearnerState } from '../app/learner-state.js';

const content = contentCurriculum(bundledContent);
const lesson = id => content.lessons.find(item => item.id === id);

test('contentCurriculum carries pack-level v2 projects with lessons', () => {
  assert.deepEqual(contentCurriculum(bookbotPack).projects.map(project => project.id), ['bookbot']);
  assert.deepEqual(contentCurriculum(fixItPack).projects, []);
  assert.ok(contentCurriculum(learningLoopV2Pack).projects.some(project => project.id === 'bookbot'));
});

test('lessonLoopModel returns null for a normal lesson without v2 fields', () => {
  const plain = { id: 'ruby-hello', title: 'Hello', language: 'ruby', sections: [{ type: 'prose', html: '<p>Hi</p>' }] };
  assert.equal(lessonLoopModel(plain), null);
  assert.equal(lessonLoopModel(null), null);
});

test('lessonLoopModel builds steps, practice, traces and projects for v2 lessons', () => {
  const loop = lesson('py-predict-before-run');
  const model = lessonLoopModel(loop, { projects: content.projects });
  assert.ok(model);
  assert.equal(model.lessonId, 'py-predict-before-run');
  assert.deepEqual(model.concepts, ['predict-before-run']);
  assert.equal(model.steps.length, 5);
  assert.deepEqual(model.steps.map(step => step.type), ['read', 'predict', 'trace', 'explain', 'quiz']);
  assert.deepEqual(model.steps.map(step => step.level), ['recognize', 'predict', 'trace', 'explain', 'recognize']);
  assert.equal(model.steps[0].required, true);
  assert.equal(model.practice.length, 3);
  assert.deepEqual(model.practice.map(item => item.level), ['predict', 'build', 'explain']);
  assert.equal(model.practice[0].answer, '6');
  assert.equal(model.traces.length, 1);
  assert.equal(model.traces[0].language, 'python');
  assert.match(model.traces[0].expected.output, /^6$/);
  assert.ok(model.traces[0].expected.facts.length >= 2);
  assert.deepEqual(model.projects.map(project => project.id), ['bookbot']);
  assert.equal(model.projects[0].milestones.length, 3);
});

test('lessonLoopModel resolves multiple-choice answers and keeps hints, tests and rubrics', () => {
  const model = lessonLoopModel(lesson('bookbot-guide'), { projects: content.projects });
  assert.equal(model.steps.length, 7);
  const predict = model.practice.find(item => item.id === 'bookbot-practice-predict');
  assert.deepEqual(predict.options, ['4', '5', '6']);
  assert.equal(predict.answerIndex, 2);
  assert.equal(predict.answer, '6');
  assert.equal(predict.hints.length, 2);
  assert.equal(predict.level, 'predict');
  const write = model.practice.find(item => item.id === 'bookbot-practice-write-top-word');
  assert.equal(write.level, 'build');
  assert.equal(write.tests.length, 3);
  assert.ok(write.tests[0].includes('Input'));
  assert.equal(write.testCases.length, 3);
  assert.deepEqual(write.testCases[0], { args: [{ the: 2, whale: 1 }], expected: 'the' });
  assert.ok(write.rubric.length >= 1);
  assert.equal(write.solution.includes('def top_word'), true);
  assert.equal(model.traces.length, 2);
  assert.ok(model.traces[0].expected.minSteps > 0);
});

test('lessonLoopModel matches only projects tied to the lesson concepts', () => {
  const model = lessonLoopModel(lesson('fix-off-by-one'), { projects: content.projects });
  assert.deepEqual(model.projects, []);
  const projects = [{ id: 'other', title: 'Other', concepts: ['unrelated'], milestones: [{ id: 'm1', title: 'One' }] }];
  assert.deepEqual(lessonLoopModel(lesson('fix-off-by-one'), { projects }).projects, []);
  assert.equal(lessonLoopModel({ id: 'only-project', conceptIds: ['something-else'] }, { projects }), null);
});

test('lessonLoopModel rejects bad entries and bounds long text', () => {
  const raw = {
    id: 'demo',
    language: 'python',
    conceptIds: ['predict-before-run'],
    steps: [
      { id: 'bad', type: 'watch', title: 'No' },
      { id: 'predict', type: 'predict', title: 'Guess', prompt: 'What prints?', required: false },
      { id: 'empty', type: 'explain', title: 'No prompt' }
    ],
    practice: [
      { id: 'bad-kind', kind: 'watch', prompt: 'No' },
      { id: 'good', kind: 'trace', prompt: 'What changes?', answer: 'x', hints: ['first', { text: 'second' }] }
    ],
    traceFixtures: [{ id: 'none', expected: { output: '1' } }],
    projects: [{
      id: 'p1',
      title: 'Project',
      concepts: ['predict-before-run'],
      milestones: [{ id: 'm1', title: 'Do it', doneWhen: 'Tests pass' }],
      goal: 'g'.repeat(2000)
    }]
  };
  const model = lessonLoopModel(raw, { projects: raw.projects });
  assert.equal(model.steps.length, 1);
  assert.equal(model.steps[0].required, false);
  assert.equal(model.steps[0].level, STEP_LEVELS.predict);
  assert.equal(model.practice.length, 1);
  assert.equal(model.practice[0].level, PRACTICE_LEVELS.trace);
  assert.deepEqual(model.practice[0].hints, ['first', 'second']);
  assert.equal(model.traces.length, 0);
  assert.equal(model.projects.length, 1);
  assert.ok(model.projects[0].goal.length <= 900);
});

test('practice levels cover every supported kind', () => {
  for (const kind of LESSON_PRACTICE_KINDS) {
    assert.ok(PRACTICE_LEVELS[kind], `missing level for ${kind}`);
  }
  assert.equal(PRACTICE_LEVELS.write, 'build');
  assert.equal(PRACTICE_LEVELS.extend, 'transfer');
  assert.equal(STEP_LEVELS.quiz, 'recognize');
});

test('practiceEvidence records valid duplicate-safe evidence and retries with a new attempt', () => {
  const loop = lesson('bookbot-guide');
  const item = {
    id: 'bookbot-practice-predict',
    kind: 'predict',
    conceptId: 'predict-before-run',
    level: 'predict',
    prompt: 'How many words?'
  };
  const first = practiceEvidence(loop, item, { result: 'fail', attempt: 'a1' });
  assert.equal(first.source, 'practice');
  assert.equal(first.level, 'predict');
  assert.equal(first.result, 'fail');
  assert.equal(first.sourceId, 'bookbot-guide::bookbot-practice-predict@a1');

  const state = emptyLearnerState();
  const recorded = recordLearningEvidence(state, first, { now: '2026-12-20T00:00:00.000Z' });
  assert.equal(recorded.applied, true);
  assert.equal(recorded.evidence.conceptId, 'predict-before-run');
  const duplicate = recordLearningEvidence(recorded.state, first, { now: '2026-12-20T00:00:01.000Z' });
  assert.equal(duplicate.applied, false);
  assert.equal(duplicate.reason, 'duplicate');

  const retry = practiceEvidence(loop, item, { result: 'pass', attempt: 'a2' });
  const second = recordLearningEvidence(recorded.state, retry, { now: '2026-12-20T00:00:02.000Z' });
  assert.equal(second.applied, true);
  assert.equal(second.evidence.result, 'pass');
  assert.equal(first.detail, 'Predict self-check: fail');
  const auto = practiceEvidence(loop, { ...item, kind: 'debug' }, { result: 'partial', attempt: 'a3', mode: 'auto-checked' });
  assert.equal(auto.detail, 'Debug auto-checked: partial');
  assert.equal(practiceEvidence(loop, item, { result: 'pass', mode: 'auto-check' }).detail, 'Predict auto-checked: pass');
});

test('practiceEvidence maps every practice kind to a valid evidence level', () => {
  const loop = lesson('learning-loop-path') || { id: 'demo', conceptIds: ['predict-before-run'] };
  for (const kind of LESSON_PRACTICE_KINDS) {
    const evidence = practiceEvidence(loop, { id: `${kind}-1`, kind, conceptId: 'predict-before-run' }, { result: 'pass', attempt: 'x' });
    assert.equal(evidence.level, PRACTICE_LEVELS[kind]);
    const recorded = recordLearningEvidence(emptyLearnerState(), evidence, { now: '2026-12-20T00:00:00.000Z' });
    assert.equal(recorded.applied, true, `evidence for ${kind} should validate`);
  }
});

test('milestoneEvidence records a stable project build event', () => {
  const project = { id: 'bookbot', concepts: ['files-and-errors'] };
  const milestone = { id: 'bookbot-parse', title: 'Read and parse the book' };
  const evidence = milestoneEvidence({ conceptIds: ['predict-before-run'] }, project, milestone);
  assert.deepEqual({
    conceptId: evidence.conceptId,
    level: evidence.level,
    result: evidence.result,
    source: evidence.source,
    sourceId: evidence.sourceId
  }, {
    conceptId: 'files-and-errors',
    level: 'build',
    result: 'pass',
    source: 'project',
    sourceId: 'project:bookbot:bookbot-parse'
  });
  assert.equal(evidence.sourceId, milestoneSourceId('bookbot', 'bookbot-parse'));
  assert.match(evidence.detail, /self-check/);
  const first = recordLearningEvidence(emptyLearnerState(), evidence, { now: '2026-12-20T00:00:00.000Z' });
  assert.equal(first.applied, true);
  const second = recordLearningEvidence(first.state, evidence, { now: '2026-12-20T00:00:05.000Z' });
  assert.equal(second.applied, false);
  assert.equal(second.reason, 'duplicate');
});

test('milestoneEvidence credits a concept shared with the lesson', () => {
  const project = { id: 'bookbot', concepts: ['files-and-errors', 'predict-before-run'] };
  const milestone = { id: 'm1', title: 'Parse the book' };
  const loopLesson = { conceptIds: ['predict-before-run'] };
  assert.equal(milestoneEvidence(loopLesson, project, milestone).conceptId, 'predict-before-run');
  const guide = lesson('bookbot-guide');
  assert.equal(milestoneEvidence(guide, content.projects[0], milestone).conceptId, 'files-and-errors');
  assert.equal(milestoneEvidence({ conceptIds: ['other'] }, project, milestone).conceptId, 'files-and-errors');
});

test('traceEvidence checks output and minimum steps and records fresh attempts', () => {
  const loop = lesson('py-predict-before-run');
  const trace = lessonLoopModel(loop, { projects: content.projects }).traces[0];
  const pass = traceEvidence(loop, trace, { output: '6\n', steps: 5, attempt: 't1' });
  assert.deepEqual({
    conceptId: pass.conceptId, level: pass.level, result: pass.result, source: pass.source, sourceId: pass.sourceId
  }, {
    conceptId: 'predict-before-run',
    level: 'trace',
    result: 'pass',
    source: 'trace',
    sourceId: 'py-predict-before-run::trace:sum-loop-trace@t1'
  });
  const partial = traceEvidence(loop, trace, { output: '6', steps: 2, attempt: 't2' });
  assert.equal(partial.result, 'partial');
  assert.match(partial.detail, /2 steps \(minimum 5\)/);
  const fail = traceEvidence(loop, trace, { output: '5', steps: 6, attempt: 't3' });
  assert.equal(fail.result, 'fail');
  const first = recordLearningEvidence(emptyLearnerState(), pass, { now: '2026-12-20T00:00:00.000Z' });
  assert.equal(first.applied, true);
  const retry = traceEvidence(loop, trace, { output: '6', steps: 5, attempt: 't4' });
  const second = recordLearningEvidence(first.state, retry, { now: '2026-12-20T00:00:01.000Z' });
  assert.equal(second.applied, true);
});

function fakeStorage() {
  const map = new Map();
  return {
    map,
    getItem: key => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => { map.set(key, String(value)); },
    removeItem: key => { map.delete(key); }
  };
}

class FakeText {
  constructor(text) {
    this.nodeText = String(text);
    this.tagName = null;
  }
  get textContent() { return this.nodeText; }
}

class FakeNode {
  constructor(tag) {
    this.tagName = String(tag).toUpperCase();
    this.childNodes = [];
    this.parentNode = null;
    this.attributes = {};
    this.dataset = {};
    this._text = '';
    this._classes = new Set();
    this.classList = {
      add: (...names) => names.forEach(name => name && this._classes.add(name)),
      remove: (...names) => names.forEach(name => this._classes.delete(name)),
      toggle: (name, force) => {
        const on = force === undefined ? !this._classes.has(name) : Boolean(force);
        if (on) this._classes.add(name);
        else this._classes.delete(name);
        return on;
      },
      contains: name => this._classes.has(name)
    };
    this.hidden = false;
    this.disabled = false;
    this.checked = false;
    this.open = false;
    this.type = '';
    this.value = '';
    this.name = '';
    this.id = '';
    this.rows = 0;
    this.spellcheck = true;
    this.tabIndex = -1;
    this.onclick = null;
    this.oninput = null;
  }
  get className() { return [...this._classes].join(' '); }
  set className(value) {
    this._classes = new Set(String(value || '').split(/\s+/).filter(Boolean));
  }
  get textContent() {
    if (this.childNodes.length) return this.childNodes.map(child => child.textContent).join('');
    return this._text;
  }
  set textContent(value) {
    this.childNodes = [];
    this._text = String(value ?? '');
  }
  setAttribute(name, value) {
    this.attributes[name] = String(value);
    if (name === 'id') this.id = String(value);
  }
  append(...nodes) {
    for (const node of nodes) {
      const child = typeof node === 'string' ? new FakeText(node) : node;
      if (!child) continue;
      child.parentNode = this;
      this.childNodes.push(child);
    }
  }
  replaceChildren(...nodes) {
    this.childNodes = [];
    this._text = '';
    this.append(...nodes);
  }
  remove() {
    if (!this.parentNode) return;
    this.parentNode.childNodes = this.parentNode.childNodes.filter(child => child !== this);
    this.parentNode = null;
  }
  querySelector(selector) {
    if (!selector.startsWith('.')) return null;
    return descendants(this).find(node => node.classList.contains(selector.slice(1))) || null;
  }
  click() {
    if (this.disabled) return undefined;
    return this.onclick?.();
  }
}

function descendants(root) {
  const out = [];
  const visit = node => {
    for (const child of node.childNodes || []) {
      if (!child.tagName) continue;
      out.push(child);
      visit(child);
    }
  };
  visit(root);
  return out;
}

const all = (root, cls) => descendants(root).filter(node => node.classList.contains(cls));
const byTag = (root, tag) => descendants(root).filter(node => node.tagName === tag.toUpperCase());
const findByText = (root, cls, text) => all(root, cls).find(node => node.textContent === text);

async function withFakeDocument(fn) {
  const previous = globalThis.document;
  globalThis.document = {
    createElement: tag => new FakeNode(tag),
    createTextNode: text => new FakeText(text)
  };
  try { return await fn(); }
  finally {
    if (previous === undefined) delete globalThis.document;
    else globalThis.document = previous;
  }
}

// Stands in for workspace-editor.createEditor in the fake DOM: records the
// options the lesson loop gives the shared editor and exposes the small API
// the loop uses (read the code, lock it while tests run, destroy on unmount).
function fakeLessonEditor(instances) {
  return (host, options) => {
    const textarea = new FakeNode('textarea');
    textarea.className = 'code-input';
    textarea.value = String(options.value ?? '');
    host.append(textarea);
    const instance = {
      host,
      options,
      textarea,
      getValue: () => textarea.value,
      setValue: value => { textarea.value = String(value); },
      setDisabled: disabled => { textarea.disabled = Boolean(disabled); },
      destroy: () => { textarea.remove(); }
    };
    instances.push(instance);
    return instance;
  };
}

test('mountLessonLoop offers an in-session retry after a wrong option and records both attempts', () => withFakeDocument(() => {
  const storage = fakeStorage();
  let tick = 0;
  const host = new FakeNode('div');
  const mounted = mountLessonLoop(host, {
    lesson: lesson('bookbot-guide'),
    projects: content.projects,
    storage,
    now: () => `2026-12-20T00:00:0${tick++}.000Z`
  });
  assert.ok(mounted);
  assert.equal(host.childNodes.length, 1);
  assert.equal(all(host, 'lesson-loop-step').length, 7);
  const card = all(host, 'lesson-loop-practice').find(node => node.dataset.practiceId === 'bookbot-practice-predict');
  assert.ok(card);
  assert.match(card.textContent, /self-check|auto-check/);
  assert.match(all(card, 'lesson-loop-meta')[0].textContent, /auto-check/);
  const radios = byTag(card, 'input');
  const check = findByText(card, 'lesson-loop-action', 'Check answer');
  const retry = findByText(card, 'lesson-loop-action', 'Try again');
  const status = all(card, 'lesson-loop-status')[0];
  assert.equal(retry.hidden, true);
  radios[0].checked = true;
  check.click();
  assert.match(status.textContent, /^Not quite\. The answer is C: 6\./);
  assert.equal(retry.hidden, false);
  assert.equal(radios.every(radio => radio.disabled), true);
  retry.click();
  assert.equal(retry.hidden, true);
  assert.equal(check.disabled, false);
  assert.equal(radios.every(radio => !radio.disabled && !radio.checked), true);
  assert.equal(all(card, 'lesson-loop-option').some(label => label.classList.contains('is-correct')), false);
  radios[2].checked = true;
  check.click();
  assert.match(status.textContent, /^Correct\. Saved as a practice self-check\./);
  assert.match(all(card, 'lesson-loop-meta')[0].textContent, /auto-checked/);
  assert.equal(retry.hidden, true);
  const evidence = listLearningEvidence(readLearnerState(storage))
    .filter(item => item.source === 'practice' && item.sourceId.startsWith('bookbot-guide::bookbot-practice-predict@'));
  assert.deepEqual(evidence.map(item => item.result), ['fail', 'pass']);
  assert.equal(new Set(evidence.map(item => item.sourceId)).size, 2);
  mounted.destroy();
  assert.equal(host.childNodes.length, 0);
}));

test('mountLessonLoop gates answers on an attempt and shows hints one at a time', () => withFakeDocument(() => {
  const storage = fakeStorage();
  const host = new FakeNode('div');
  const mounted = mountLessonLoop(host, {
    lesson: lesson('py-predict-before-run'),
    projects: content.projects,
    storage,
    now: () => '2026-12-20T00:00:00.000Z'
  });
  const item = mounted.model.practice.find(entry => entry.kind === 'explain');
  const card = all(host, 'lesson-loop-practice').find(node => node.dataset.practiceId === item.id);
  assert.ok(card);
  assert.match(all(card, 'lesson-loop-meta')[0].textContent, /self-check/);
  const attempt = findByText(card, 'lesson-loop-action', 'I tried this');
  const reveal = findByText(card, 'lesson-loop-action', 'Show answer');
  const pass = findByText(card, 'lesson-loop-action', 'Got it');
  assert.equal(reveal.disabled, true);
  assert.equal(pass.disabled, true);
  const hint = findByText(card, 'lesson-loop-action', `Show hint (0/${item.hints.length})`);
  assert.ok(hint);
  hint.click();
  assert.equal(all(card, 'lesson-loop-hint').length, 1);
  attempt.click();
  assert.equal(reveal.disabled, false);
  assert.equal(pass.disabled, false);
  reveal.click();
  const answer = all(card, 'lesson-loop-answer')[0];
  assert.equal(answer.tagName, 'DIV');
  assert.equal(answer.hidden, false);
  assert.match(answer.textContent, /Answer:/);
  assert.match(answer.textContent, /loop adds each value/);
  pass.click();
  assert.match(all(card, 'lesson-loop-status')[0].textContent, /self-check, not an auto-graded run/);
  const evidence = listLearningEvidence(readLearnerState(storage));
  assert.equal(evidence.length, 1);
  assert.equal(evidence[0].source, 'practice');
  assert.equal(evidence[0].result, 'pass');
  mounted.destroy();
}));

test('mountLessonLoop auto-checks written code, shows test results, and records fresh retry evidence', () => withFakeDocument(async () => {
  const storage = fakeStorage();
  const calls = [];
  let passAll = false;
  const runPractice = async ({ item, code, signal }) => {
    calls.push({ item, code, signal });
    if (!passAll) {
      return {
        ok: true,
        passed: 1,
        total: 3,
        results: [
          { index: 0, pass: true, actual: '"the"', error: '' },
          { index: 1, pass: false, actual: '"b"', error: '' },
          { index: 2, pass: false, actual: '', error: 'KeyError: empty' }
        ]
      };
    }
    return {
      ok: true,
      passed: 3,
      total: 3,
      results: [
        { index: 0, pass: true, actual: '"the"', error: '' },
        { index: 1, pass: true, actual: '"a"', error: '' },
        { index: 2, pass: true, actual: '""', error: '' }
      ]
    };
  };
  const host = new FakeNode('div');
  const created = [];
  const mounted = mountLessonLoop(host, {
    lesson: lesson('bookbot-guide'),
    projects: content.projects,
    storage,
    now: () => '2026-12-20T00:00:00.000Z',
    runPractice,
    createEditor: fakeLessonEditor(created)
  });
  const item = mounted.model.practice.find(entry => entry.id === 'bookbot-practice-write-top-word');
  const card = all(host, 'lesson-loop-practice').find(node => node.dataset.practiceId === item.id);
  assert.ok(card);
  assert.match(all(card, 'lesson-loop-meta')[0].textContent, /auto-checked/);
  const editor = created[0].textarea;
  assert.ok(editor);
  assert.equal(editor.value, item.starter);
  assert.equal(editor.disabled, false);
  assert.equal(findByText(card, 'lesson-loop-action', 'I tried this'), undefined);
  assert.equal(findByText(card, 'lesson-loop-action', 'Got it'), undefined);
  const run = findByText(card, 'lesson-loop-action', 'Run tests');
  const reveal = findByText(card, 'lesson-loop-action', 'Show solution');
  const status = all(card, 'lesson-loop-status')[0];
  assert.ok(run);
  assert.equal(reveal.disabled, true);
  assert.equal(all(card, 'lesson-loop-test-results')[0].hidden, true);

  const typed = 'def top_word(counts):\n    return "the"';
  editor.value = typed;
  await run.click();
  assert.equal(calls.length, 1);
  assert.equal(calls[0].code, typed);
  assert.equal(calls[0].item.id, item.id);
  assert.equal(calls[0].item.tests.length, 3);
  assert.equal(editor.value, typed);
  assert.equal(editor.disabled, false);
  assert.equal(run.disabled, false);
  assert.match(status.textContent, /^1 of 3 tests passed\./);
  assert.match(status.textContent, /Partly passed/);
  assert.equal(reveal.disabled, false);
  const rows = all(card, 'lesson-loop-test-result');
  assert.equal(rows.length, 3);
  assert.equal(rows[0].classList.contains('is-correct'), true);
  assert.equal(rows[1].classList.contains('is-wrong'), true);
  assert.match(rows[1].textContent, /Test 2: failed/);
  assert.match(rows[1].textContent, /Expected "a", got "b"\./);
  assert.match(rows[2].textContent, /KeyError: empty/);
  assert.equal(all(card, 'lesson-loop-test-results')[0].hidden, false);

  let evidence = listLearningEvidence(readLearnerState(storage));
  assert.equal(evidence.length, 1);
  assert.equal(evidence[0].source, 'practice');
  assert.equal(evidence[0].level, 'build');
  assert.equal(evidence[0].result, 'partial');
  assert.equal(evidence[0].detail, 'Write auto-checked: partial');
  assert.equal(evidence[0].sourceId.startsWith('bookbot-guide::bookbot-practice-write-top-word@'), true);

  reveal.click();
  assert.equal(reveal.textContent, 'Hide solution');
  const answer = all(card, 'lesson-loop-answer')[0];
  assert.equal(answer.hidden, false);
  assert.match(byTag(answer, 'code')[0].textContent, /def top_word/);

  passAll = true;
  await run.click();
  assert.equal(calls.length, 2);
  assert.equal(calls[1].code, typed);
  assert.match(status.textContent, /^3 of 3 tests passed\./);
  assert.match(status.textContent, /auto-checked practice evidence/);
  assert.equal(all(card, 'lesson-loop-test-result').every(row => row.classList.contains('is-correct')), true);
  evidence = listLearningEvidence(readLearnerState(storage));
  assert.deepEqual(evidence.map(entry => entry.result), ['partial', 'pass']);
  assert.equal(evidence[1].detail, 'Write auto-checked: pass');
  assert.equal(new Set(evidence.map(entry => entry.sourceId)).size, 2);
  mounted.destroy();
  assert.equal(host.childNodes.length, 0);
}));

test('mountLessonLoop records no evidence on blocked or failed test runs and aborts pending runs on destroy', () => withFakeDocument(async () => {
  const storage = fakeStorage();
  const signals = [];
  let mode = 'blocked';
  let resolvePending;
  const runPractice = ({ signal }) => {
    signals.push(signal);
    if (mode === 'blocked') {
      return Promise.resolve({ ok: false, blocked: true, passed: 0, total: 3, results: [], error: 'The Python runtime is unavailable.' });
    }
    if (mode === 'runtime') {
      return Promise.resolve({ ok: false, passed: 0, total: 3, results: [], error: 'Runtime crashed.' });
    }
    return new Promise(resolve => { resolvePending = resolve; });
  };
  const host = new FakeNode('div');
  const created = [];
  const mounted = mountLessonLoop(host, {
    lesson: lesson('bookbot-guide'),
    projects: content.projects,
    storage,
    now: () => '2026-12-20T00:00:00.000Z',
    runPractice,
    createEditor: fakeLessonEditor(created)
  });
  const card = all(host, 'lesson-loop-practice').find(node => node.dataset.practiceId === 'bookbot-practice-write-top-word');
  const editor = created[0].textarea;
  const run = findByText(card, 'lesson-loop-action', 'Run tests');
  const reveal = findByText(card, 'lesson-loop-action', 'Show solution');
  const status = all(card, 'lesson-loop-status')[0];

  await run.click();
  assert.match(status.textContent, /^Auto-check is not available: The Python runtime is unavailable\./);
  assert.equal(status.classList.contains('is-wrong'), true);
  assert.equal(reveal.disabled, true);
  assert.equal(run.disabled, false);
  assert.equal(editor.disabled, false);
  assert.equal(all(card, 'lesson-loop-test-results')[0].hidden, true);
  assert.equal(listLearningEvidence(readLearnerState(storage)).length, 0);

  mode = 'runtime';
  editor.value = 'def top_word(counts):\n    return 1 / 0';
  await run.click();
  assert.match(status.textContent, /^Tests could not run: Runtime crashed\./);
  assert.equal(reveal.disabled, true);
  assert.equal(listLearningEvidence(readLearnerState(storage)).length, 0);
  assert.equal(editor.value, 'def top_word(counts):\n    return 1 / 0');

  mode = 'pending';
  const pending = run.click();
  assert.equal(run.disabled, true);
  assert.equal(editor.disabled, true);
  assert.equal(status.textContent, 'Running tests…');
  assert.equal(signals.length, 3);
  assert.equal(signals[2].aborted, false);
  mounted.destroy();
  assert.equal(host.childNodes.length, 0);
  assert.equal(signals[2].aborted, true);
  resolvePending({
    ok: true,
    passed: 1,
    total: 3,
    results: [{ index: 0, pass: true, actual: '', error: '' }]
  });
  await pending;
  assert.equal(listLearningEvidence(readLearnerState(storage)).length, 0);
}));

test('code practice mounts the shared Codefield editor inside the lesson editor frame', () => withFakeDocument(() => {
  const storage = fakeStorage();
  const host = new FakeNode('div');
  const created = [];
  const mounted = mountLessonLoop(host, { lesson: lesson('bookbot-guide'), projects: content.projects, storage, createEditor: fakeLessonEditor(created) });
  const item = mounted.model.practice.find(entry => entry.id === 'bookbot-practice-write-top-word');
  const card = all(host, 'lesson-loop-practice').find(node => node.dataset.practiceId === 'bookbot-practice-write-top-word');
  const frame = all(card, 'lesson-loop-editor')[0];
  const tab = all(card, 'lesson-loop-editor-tab')[0];
  assert.ok(frame, 'practice code sits in an editor frame');
  assert.equal(tab.textContent, 'solution.py');
  assert.equal(all(card, 'lesson-loop-editor-lang')[0].textContent, 'Python');
  assert.equal(all(card, 'lesson-loop-editor-status')[0].textContent, 'Tests run locally');
  assert.equal(created.length, all(host, 'lesson-loop-editor').length, 'each auto-checked item mounts one shared editor');
  const editor = created.find(instance => descendants(card).includes(instance.host));
  assert.ok(editor, 'the card owns one shared editor instance');
  assert.equal(editor.options.language, 'python');
  assert.equal(editor.options.surface, 'learn');
  assert.equal(editor.options.autoIndent, true);
  assert.equal(editor.options.value, item.starter);
  assert.equal(editor.options.label, `Your code for: ${item.prompt.slice(0, 120)}`);
  assert.equal(typeof editor.options.tokenize, 'function', 'the language tokenizer is passed to the shared editor');
  const editorHost = all(frame, 'lesson-loop-editor-host')[0];
  assert.ok(editorHost && editorHost.childNodes.includes(editor.textarea), 'the shared editor mounts in the host');
  assert.equal(all(frame, 'lesson-loop-editor-loading').length, 0, 'the loading note is removed after mount');
  assert.equal(all(frame, 'lesson-loop-editor-gutter').length, 0, 'the old hand-rolled gutter is gone');
  mounted.destroy();
  assert.equal(editorHost.childNodes.includes(editor.textarea), false, 'unmount destroys the shared editor');
}));

test('mountLessonLoop records milestones once, restores them on reload, and destroys cleanly', () => withFakeDocument(() => {
  const storage = fakeStorage();
  const loopLesson = lesson('py-predict-before-run');
  const open = () => {
    const host = new FakeNode('div');
    const mounted = mountLessonLoop(host, { lesson: loopLesson, projects: content.projects, storage });
    return { host, mounted };
  };
  const first = open();
  const card = all(first.host, 'lesson-loop-project')[0];
  const button = findByText(card, 'lesson-loop-action', 'I finished this milestone (self-check)');
  assert.ok(button);
  button.click();
  assert.equal(button.disabled, true);
  assert.equal(button.textContent, 'Milestone done ✓');
  assert.match(all(first.host, 'lesson-loop-global-status')[0].textContent, /saved as project evidence/);
  const evidence = listLearningEvidence(readLearnerState(storage));
  assert.equal(evidence.length, 1);
  assert.equal(evidence[0].conceptId, 'predict-before-run');
  assert.equal(evidence[0].source, 'project');
  assert.equal(evidence[0].sourceId, milestoneSourceId('bookbot', first.mounted.model.projects[0].milestones[0].id));
  assert.match(evidence[0].detail, /self-check/);
  first.mounted.destroy();
  assert.equal(first.host.childNodes.length, 0);
  first.mounted.destroy();
  const second = open();
  assert.equal(findByText(all(second.host, 'lesson-loop-project')[0], 'lesson-loop-action', 'Milestone done ✓').disabled, true);
  second.mounted.destroy();
}));

test('lessonLoopModel normalizes pack media for one lesson with bounds and rejects invalid entries', () => {
  const loopLesson = lesson('py-predict-before-run');
  const model = lessonLoopModel(loopLesson, { media: content.media });
  assert.deepEqual(model.media.map(item => item.id), ['predict-narration', 'loop-diagram']);
  assert.equal(model.media[0].type, 'narration');
  assert.equal(model.media[0].caption, 'Short narration for the loop lesson.');
  assert.match(model.media[0].transcript, /The last line prints 6/);
  assert.match(model.media[0].captions, /00:00 Predict before you run/);
  assert.equal(model.media[1].type, 'diagram');
  assert.match(model.media[1].alt, /running total/);
  assert.equal(contentCurriculum(learningLoopV2Pack).media.length, 2);
  assert.equal(contentCurriculum(learningLoopV2Pack).review.length, 2);

  const raw = {
    id: 'media-only',
    conceptIds: ['predict-before-run'],
    media: [
      {id: 'ok', type: 'diagram', tutorialId: 'media-only', alt: 'A loop.', caption: 'Passes.', src: '/diagram.svg'},
      {id: 'bad-type', type: 'video', tutorialId: 'media-only', alt: 'No.'},
      {id: 'no-transcript', type: 'narration', tutorialId: 'media-only', caption: 'No transcript.'},
      {id: 'no-alt', type: 'image', tutorialId: 'media-only', caption: 'No alt.'},
      {id: 'other-lesson', type: 'diagram', tutorialId: 'another', alt: 'Elsewhere.'},
      {id: 'shared', type: 'chart', alt: 'Untagged chart.', caption: 'Shared.'},
      {type: 'diagram', alt: 'Missing id.'}
    ]
  };
  const media = lessonLoopModel(raw, { media: raw.media }).media;
  assert.deepEqual(media.map(item => item.id), ['ok', 'shared']);
  assert.equal(media[0].src, '/diagram.svg');
  assert.equal(media[1].tutorialId, '');
  const many = Array.from({length: 20}, (_, index) => ({id: `m${index}`, type: 'diagram', tutorialId: 'many', alt: `Alt ${index}`}));
  assert.equal(lessonLoopModel({id: 'many'}, {media: many}).media.length, 12);
});

test('lessonLoopModel bounds long media text and drops media for a lesson without matching entries', () => {
  const raw = {
    id: 'long-media',
    conceptIds: ['predict-before-run'],
    media: [{id: 'long', type: 'narration', tutorialId: 'long-media', caption: 'c'.repeat(900), transcript: 't'.repeat(5000), captions: 's'.repeat(4000)}]
  };
  const item = lessonLoopModel(raw, {media: raw.media}).media[0];
  assert.ok(item.caption.length <= 300);
  assert.ok(item.transcript.length <= 1600);
  assert.ok(item.captions.length <= 1600);
  assert.equal(lessonLoopModel({id: 'other-lesson'}, {media: content.media}), null);
});

test('mountLessonLoop renders dedicated media with alt text, captions and transcript as text only', () => withFakeDocument(() => {
  const storage = fakeStorage();
  const host = new FakeNode('div');
  const mounted = mountLessonLoop(host, {
    lesson: lesson('py-predict-before-run'),
    projects: content.projects,
    media: content.media,
    storage
  });
  const cards = all(host, 'lesson-loop-media');
  assert.equal(cards.length, 2);
  assert.deepEqual(cards.map(card => card.dataset.mediaId), ['predict-narration', 'loop-diagram']);
  assert.match(cards[0].textContent, /Transcript: First predict what total/);
  assert.match(cards[0].textContent, /Captions: 00:00 Predict before you run/);
  assert.match(cards[0].textContent, /Short narration for the loop lesson/);
  assert.match(cards[1].textContent, /Alt text: A loop passes values 1, 2, and 3 into a running total/);
  assert.equal(byTag(host, 'img').length, 0);
  assert.equal(byTag(host, 'iframe').length, 0);
  assert.equal(listLearningEvidence(readLearnerState(storage)).length, 0);
  mounted.destroy();
}));

test('Learn and content curriculum pass pack media from the loaded track to the lesson loop', async () => {
  const fs = await import('node:fs/promises');
  const root = new URL('../', import.meta.url);
  const learnSource = await fs.readFile(new URL('app/learn.js', root), 'utf8');
  const sdkSource = await fs.readFile(new URL('app/content-sdk.js', root), 'utf8');
  assert.match(learnSource, /trackMedia/);
  assert.match(learnSource, /media: trackMedia\.get\(lesson\.track\)/);
  assert.match(sdkSource, /media: Array\.isArray\(pack\.media\)/);
});

test('lessonLoopModel normalizes pack review cards for one lesson with bounds and rejects invalid entries', () => {
  const loopLesson = lesson('py-predict-before-run');
  const model = lessonLoopModel(loopLesson, { review: content.review });
  assert.deepEqual(model.reviews.map(item => item.id), ['review-predict-output', 'review-explain-total']);
  const [quiz, explain] = model.reviews;
  assert.equal(quiz.kind, 'quiz');
  assert.equal(quiz.conceptId, 'predict-before-run');
  assert.deepEqual(quiz.options, ['3', '6', '10']);
  assert.equal(quiz.answerIndex, 1);
  assert.equal(quiz.answer, '6');
  assert.equal(quiz.intervalDays, 3);
  assert.equal(explain.kind, 'explain');
  assert.equal(explain.answerIndex, -1);
  assert.match(explain.answer, /0 \+ 1 = 1/);
  assert.equal(explain.intervalDays, 7);

  const raw = {
    id: 'review-lesson',
    conceptIds: ['predict-before-run'],
    review: [
      {id: 'ok-quiz', tutorialId: 'review-lesson', conceptId: 'predict-before-run', kind: 'quiz', prompt: 'Pick B.', answer: 'B', options: ['A', 'B'], intervalDays: 5},
      {id: 'ok-explain', tutorialId: 'review-lesson', kind: 'explain', prompt: 'Why?', answer: 'Because.', intervalDays: 999},
      {id: 'ok-predict', kind: 'predict', prompt: 'What prints?', answer: '4', options: ['2', '4'], intervalDays: 0},
      {id: 'bad-kind', tutorialId: 'review-lesson', kind: 'video', prompt: 'No.', answer: 'No.'},
      {id: 'no-prompt', tutorialId: 'review-lesson', kind: 'explain', answer: 'No prompt.'},
      {id: 'bad-quiz-answer', tutorialId: 'review-lesson', kind: 'quiz', prompt: 'No answer.', options: ['A', 'B'], answer: 5},
      {id: 'one-option', tutorialId: 'review-lesson', kind: 'quiz', prompt: 'One option.', options: ['A'], answer: 0},
      {id: 'no-answer', tutorialId: 'review-lesson', kind: 'explain', prompt: 'No answer.'},
      {id: 'other-lesson', tutorialId: 'another', kind: 'explain', prompt: 'Elsewhere.', answer: 'Elsewhere.'},
      {id: 'ok-quiz', tutorialId: 'review-lesson', kind: 'explain', prompt: 'Duplicate.', answer: 'Drop.'},
      {tutorialId: 'review-lesson', kind: 'explain', prompt: 'Missing id.', answer: 'Drop.'}
    ]
  };
  const reviews = lessonLoopModel(raw, { review: raw.review }).reviews;
  assert.deepEqual(reviews.map(item => item.id), ['ok-quiz', 'ok-explain', 'ok-predict']);
  assert.equal(reviews[0].answerIndex, 1);
  assert.equal(reviews[0].answer, 'B');
  assert.equal(reviews[1].intervalDays, 365);
  assert.equal(reviews[2].conceptId, 'predict-before-run');
  assert.equal(reviews[2].answerIndex, 1);
  assert.equal(reviews[2].answer, '4');
  assert.equal(reviews[2].intervalDays, 1);
  const many = Array.from({length: 30}, (_, index) => ({id: `r${index}`, tutorialId: 'many', kind: 'explain', prompt: `Prompt ${index}`, answer: 'Yes.'}));
  assert.equal(lessonLoopModel({id: 'many'}, {review: many}).reviews.length, 20);
  const long = lessonLoopModel({id: 'long', conceptIds: ['predict-before-run']}, {review: [{id: 'long', tutorialId: 'long', kind: 'explain', prompt: 'p'.repeat(900), answer: 'a'.repeat(3000)}]}).reviews[0];
  assert.ok(long.prompt.length <= 600);
  assert.ok(long.answer.length <= 1200);
});

test('reviewEvidence records bounded recall evidence with retry-safe source ids', () => {
  const loopLesson = lesson('py-predict-before-run');
  const quiz = {id: 'review-predict-output', kind: 'quiz', conceptId: 'predict-before-run'};
  const pass = reviewEvidence(loopLesson, quiz, {result: 'pass', attempt: 'a1'});
  assert.deepEqual({
    conceptId: pass.conceptId, level: pass.level, result: pass.result, source: pass.source, sourceId: pass.sourceId
  }, {
    conceptId: 'predict-before-run',
    level: 'recognize',
    result: 'pass',
    source: 'recall',
    sourceId: 'py-predict-before-run::review:review-predict-output@a1'
  });
  assert.equal(pass.detail, 'Review quiz: pass');
  assert.equal(reviewEvidence(loopLesson, {id: 'e', kind: 'explain', conceptId: 'predict-before-run'}, {result: 'wrong'}).level, 'explain');
  assert.equal(reviewEvidence(loopLesson, {id: 'p', kind: 'predict', conceptId: 'predict-before-run'}, {}).level, 'predict');
  assert.equal(reviewEvidence(loopLesson, {id: 'd', kind: 'spot-bug', conceptId: 'predict-before-run'}, {}).level, 'debug');
  assert.equal(reviewEvidence(loopLesson, {id: 'w', kind: 'write', conceptId: 'predict-before-run'}, {}).level, 'build');
  const wrong = reviewEvidence(loopLesson, {id: 'x', kind: 'explain', conceptId: 'predict-before-run'}, {result: 'fail'});
  assert.equal(wrong.result, 'fail');
  const stored = emptyLearnerState();
  const first = recordLearningEvidence(stored, pass, {now: '2026-12-20T00:00:00.000Z'});
  assert.equal(first.applied, true);
  const retry = recordLearningEvidence(first.state, reviewEvidence(loopLesson, quiz, {result: 'fail', attempt: 'a2'}), {now: '2026-12-20T00:00:01.000Z'});
  assert.equal(retry.applied, true);
});

test('mountLessonLoop renders review cards, reveals answers and records pass or fail evidence once', () => withFakeDocument(() => {
  const storage = fakeStorage();
  const host = new FakeNode('div');
  const mounted = mountLessonLoop(host, {
    lesson: lesson('py-predict-before-run'),
    projects: content.projects,
    review: content.review,
    storage,
    now: () => '2026-12-20T00:00:00.000Z'
  });
  const cards = all(host, 'lesson-loop-review');
  assert.equal(cards.length, 2);
  assert.deepEqual(cards.map(card => card.dataset.reviewId), ['review-predict-output', 'review-explain-total']);
  const quizCard = cards[0];
  assert.match(quizCard.textContent, /What does the loop print for \[1, 2, 3\]\?/);
  assert.match(quizCard.textContent, /every 3 days/);
  const reveal = findByText(quizCard, 'lesson-loop-action', 'Show answer');
  assert.equal(reveal.disabled, true, 'quiz requires a choice before revealing');
  const answerHost = all(quizCard, 'lesson-loop-review-answer')[0];
  assert.equal(answerHost.hidden, true);
  assert.doesNotMatch(answerHost.textContent, /Answer: 6/);
  const radios = byTag(quizCard, 'input').filter(node => node.type === 'radio');
  assert.equal(radios.length, 3);
  radios[1].click();
  assert.equal(reveal.disabled, false);
  reveal.click();
  assert.equal(answerHost.hidden, false);
  assert.match(answerHost.textContent, /Answer: 6/);
  const right = findByText(quizCard, 'lesson-loop-action', 'I got it right');
  const wrong = findByText(quizCard, 'lesson-loop-action', 'I got it wrong');
  assert.ok(right && wrong);
  right.click();
  assert.equal(right.disabled, true);
  assert.equal(wrong.disabled, true);
  assert.match(quizCard.textContent, /Saved review evidence \(pass\)/);
  let evidence = listLearningEvidence(readLearnerState(storage));
  assert.equal(evidence.length, 1);
  assert.equal(evidence[0].source, 'recall');
  assert.equal(evidence[0].sourceId, 'py-predict-before-run::review:review-predict-output@20261220T000000000Z-1');
  assert.equal(evidence[0].level, 'recognize');
  assert.equal(evidence[0].result, 'pass');
  right.click();
  assert.equal(listLearningEvidence(readLearnerState(storage)).length, 1);

  const explainCard = cards[1];
  assert.match(explainCard.textContent, /every 7 days/);
  const revealExplain = findByText(explainCard, 'lesson-loop-action', 'Show answer');
  assert.equal(revealExplain.disabled, false, 'open review can reveal without options');
  revealExplain.click();
  assert.match(all(explainCard, 'lesson-loop-review-answer')[0].textContent, /Answer: The loop adds each value/);
  findByText(explainCard, 'lesson-loop-action', 'I got it wrong').click();
  evidence = listLearningEvidence(readLearnerState(storage));
  assert.equal(evidence.length, 2);
  const explainEvidence = evidence.find(item => item.level === 'explain');
  assert.ok(explainEvidence, 'explain review records explain-level evidence');
  assert.equal(explainEvidence.conceptId, 'predict-before-run');
  assert.equal(explainEvidence.result, 'fail');
  mounted.destroy();
}));

test('mountLessonLoop auto-checks JavaScript write, debug and extend practice items and records evidence', () => withFakeDocument(async () => {
  const storage = fakeStorage();
  const calls = [];
  const runPractice = async ({ item, code, signal }) => {
    calls.push({ item, code, signal });
    return {
      ok: true,
      passed: 2,
      total: 2,
      results: [
        { index: 0, pass: true, actual: '6', error: '' },
        { index: 1, pass: true, actual: '0', error: '' }
      ]
    };
  };
  const tests = [{ args: [[1, 2, 3]], expected: 6 }, { args: [[]], expected: 0 }];
  const jsLesson = {
    id: 'js-loop-demo',
    language: 'javascript',
    conceptIds: ['predict-before-run'],
    steps: [{ type: 'predict', title: 'Predict', prompt: 'What prints?' }],
    practice: [
      {
        id: 'js-write', kind: 'write', prompt: 'Write sumAll.', conceptId: 'predict-before-run',
        starter: 'function sumAll(values) {\n  \n}\n',
        solution: 'function sumAll(values) {\n  return values.reduce((total, value) => total + value, 0);\n}\n',
        tests
      },
      {
        id: 'js-debug', kind: 'debug', prompt: 'Fix sumAll.', conceptId: 'predict-before-run',
        starter: 'function sumAll(values) {\n  return 0;\n}\n',
        solution: 'function sumAll(values) {\n  return values.reduce((total, value) => total + value, 0);\n}\n',
        tests
      },
      {
        id: 'js-extend', kind: 'extend', prompt: 'Extend sumAll for an offset.', conceptId: 'predict-before-run',
        starter: 'function sumAll(values) {\n  return 0;\n}\n',
        tests
      }
    ]
  };
  const host = new FakeNode('div');
  const created = [];
  const mounted = mountLessonLoop(host, {
    lesson: jsLesson,
    projects: [],
    storage,
    now: () => '2026-12-20T00:00:00.000Z',
    runPractice,
    createEditor: fakeLessonEditor(created)
  });
  const cards = all(host, 'lesson-loop-practice');
  assert.equal(cards.length, 3);
  const expectedFiles = { 'js-write': 'solution.js', 'js-debug': 'debug.js', 'js-extend': 'extend.js' };
  for (const [index, card] of cards.entries()) {
    const id = card.dataset.practiceId;
    assert.match(all(card, 'lesson-loop-meta')[0].textContent, /auto-checked/, id);
    assert.equal(all(card, 'lesson-loop-editor-tab')[0].textContent, expectedFiles[id]);
    assert.equal(all(card, 'lesson-loop-editor-lang')[0].textContent, 'JavaScript');
    assert.equal(created[index].options.language, 'javascript', `${id} uses the shared editor`);
    assert.equal(created[index].options.surface, 'learn');
    const editor = created[index].textarea;
    assert.ok(editor, `${id} has a code editor`);
    assert.equal(findByText(card, 'lesson-loop-action', 'I tried this'), undefined);
    editor.value = 'function sumAll(values) {\n  return values.reduce((total, value) => total + value, 0);\n}\n';
    await findByText(card, 'lesson-loop-action', 'Run tests').click();
    const status = all(card, 'lesson-loop-status')[0];
    assert.match(status.textContent, /^2 of 2 tests passed\./);
    assert.equal(all(card, 'lesson-loop-test-result').length, 2);
  }
  assert.equal(calls.length, 3);
  assert.deepEqual(calls.map(call => call.item.language), ['javascript', 'javascript', 'javascript']);
  assert.deepEqual(calls.map(call => call.item.kind), ['write', 'debug', 'extend']);
  const evidence = listLearningEvidence(readLearnerState(storage));
  assert.deepEqual(evidence.map(entry => entry.detail), [
    'Write auto-checked: pass',
    'Debug auto-checked: pass',
    'Extend auto-checked: pass'
  ]);
  mounted.destroy();
}));

test('Learn passes pack review cards from the loaded track to the lesson loop', async () => {
  const fs = await import('node:fs/promises');
  const root = new URL('../', import.meta.url);
  const learnSource = await fs.readFile(new URL('app/learn.js', root), 'utf8');
  const sdkSource = await fs.readFile(new URL('app/content-sdk.js', root), 'utf8');
  assert.match(learnSource, /trackReviews/);
  assert.match(learnSource, /review: trackReviews\.get\(lesson\.track\)/);
  assert.match(sdkSource, /review: Array\.isArray\(pack\.review\)/);
});
