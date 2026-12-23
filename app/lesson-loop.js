// Codefield 2.0 lesson loop: dedicated Learn UI for v2 pack content.
//
// The v2 packs carry steps, practice items, trace fixtures and projects on the
// lesson data (plus pack-level projects). This module turns that data into a
// focused section below the lesson notes: the seven-step move list, self-check
// practice with hints and gated answers, runnable trace fixtures and project
// milestones. Self-checks write to the one learner ledger through
// learning-evidence.js; no new storage key is added.

import {listLearningEvidence, recordLearningEvidence} from './learning-evidence.js';
import {readLearnerState, writeLearnerState} from './learner-state.js';
import {practiceHarnessSupport, practiceTestCases} from './practice-harness.js';
import {highlightCode} from './code-tokens.js';

export const LESSON_STEP_TYPES = Object.freeze(['read', 'predict', 'trace', 'debug', 'build', 'explain', 'quiz']);
export const LESSON_MEDIA_TYPES = Object.freeze(['diagram', 'narration', 'image', 'chart']);
export const LESSON_REVIEW_KINDS = Object.freeze(['quiz', 'predict', 'next-step', 'spot-bug', 'write', 'explain']);

export const REVIEW_LEVELS = Object.freeze({
  quiz: 'recognize',
  predict: 'predict',
  'next-step': 'recognize',
  'spot-bug': 'debug',
  write: 'build',
  explain: 'explain'
});
export const LESSON_PRACTICE_KINDS = Object.freeze(['predict', 'trace', 'write', 'debug', 'explain', 'extend']);

export const STEP_LEVELS = Object.freeze({
  read: 'recognize',
  predict: 'predict',
  trace: 'trace',
  debug: 'debug',
  build: 'build',
  explain: 'explain',
  quiz: 'recognize'
});

export const PRACTICE_LEVELS = Object.freeze({
  predict: 'predict',
  trace: 'trace',
  write: 'build',
  debug: 'debug',
  explain: 'explain',
  extend: 'transfer'
});

const STEP_LABELS = Object.freeze({
  read: 'Read',
  predict: 'Predict',
  trace: 'Trace',
  debug: 'Debug',
  build: 'Build',
  explain: 'Explain',
  quiz: 'Quiz'
});

const PRACTICE_LABELS = Object.freeze({
  predict: 'Predict',
  trace: 'Trace',
  write: 'Write',
  debug: 'Debug',
  explain: 'Explain',
  extend: 'Extend'
});

const STEP_SET = new Set(LESSON_STEP_TYPES);
const PRACTICE_SET = new Set(LESSON_PRACTICE_KINDS);
const MEDIA_SET = new Set(LESSON_MEDIA_TYPES);
const REVIEW_SET = new Set(LESSON_REVIEW_KINDS);

function list(value) {
  return Array.isArray(value) ? value : [];
}

function cleanText(value, limit = 900) {
  return String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, limit);
}

function cleanCode(value, limit = 8000) {
  return String(value ?? '').replace(/\r\n?/g, '\n').replace(/\s+$/, '').slice(0, limit);
}

function cleanMultiline(value, limit = 1200) {
  return String(value ?? '').replace(/\r\n?/g, '\n').replace(/[ \t]+\n/g, '\n').trim().slice(0, limit);
}

function textList(value, limit = 500, count = 40) {
  return list(value).map(item => cleanText(item, limit)).filter(Boolean).slice(0, count);
}

function jsonText(value) {
  try {
    return JSON.stringify(value);
  } catch {
    return String(value ?? '');
  }
}

function formatTest(test) {
  if (typeof test === 'string') return cleanText(test, 400);
  if (!test || typeof test !== 'object') return '';
  if (test.command) {
    const name = cleanText(test.name, 160);
    const command = cleanText(test.command, 300);
    return name ? `${name}: ${command}` : command;
  }
  if (Object.hasOwn(test, 'args') || Object.hasOwn(test, 'expected')) {
    const args = Array.isArray(test.args) ? test.args : [test.args];
    const readableArgs = args.map(item => jsonText(item)).join(', ');
    return `Input ${readableArgs || '(none)'} → expected ${jsonText(test.expected)}`;
  }
  return cleanText(test.name || test.title || '', 300);
}

function testList(value) {
  return list(value).map(formatTest).filter(Boolean).slice(0, 12);
}

function normalizeHints(value) {
  return list(value).map(hint => cleanText(typeof hint === 'string' ? hint : hint?.text, 700)).filter(Boolean).slice(0, 8);
}

function answerIndexFor(answer, options) {
  if (options.length < 2) return -1;
  if (Number.isInteger(answer) && answer >= 0 && answer < options.length) return answer;
  if (typeof answer !== 'string') return -1;
  const text = cleanText(answer, 500);
  if (!text) return -1;
  const exact = options.findIndex(option => option === text);
  if (exact >= 0) return exact;
  if (/^[A-Za-z]$/.test(text)) {
    const index = text.toUpperCase().charCodeAt(0) - 65;
    if (index >= 0 && index < options.length) return index;
  }
  if (/^\d+$/.test(text)) {
    const index = Number(text);
    if (index >= 0 && index < options.length) return index;
  }
  return -1;
}

function normalizeStep(step, index) {
  if (!step || typeof step !== 'object') return null;
  const type = cleanText(step.type, 30).toLowerCase();
  if (!STEP_SET.has(type)) return null;
  const prompt = cleanText(step.prompt, 700);
  const title = cleanText(step.title, 160) || (STEP_LABELS[type] || type);
  if (type !== 'read' && !prompt) return null;
  return {
    id: cleanText(step.id, 120) || `step-${index + 1}`,
    type,
    label: STEP_LABELS[type] || type,
    title,
    prompt,
    conceptId: cleanText(step.conceptId, 80),
    required: step.required !== false,
    level: STEP_LEVELS[type]
  };
}

function normalizePractice(item, index, lesson) {
  if (!item || typeof item !== 'object') return null;
  const kind = cleanText(item.kind, 30).toLowerCase();
  if (!PRACTICE_SET.has(kind)) return null;
  const prompt = cleanMultiline(item.prompt, 700);
  if (!prompt) return null;
  const options = textList(item.options, 300, 8);
  const answerIndex = answerIndexFor(item.answer, options);
  let answer = '';
  if (answerIndex >= 0) answer = options[answerIndex];
  else if (item.answer !== undefined && item.answer !== null) {
    answer = typeof item.answer === 'string' ? cleanMultiline(item.answer, 900) : cleanText(jsonText(item.answer), 900);
  }
  const rawId = cleanText(item.id, 140) || `${kind}-${index + 1}`;
  return {
    id: rawId,
    kind,
    label: PRACTICE_LABELS[kind] || kind,
    level: PRACTICE_LEVELS[kind],
    conceptId: cleanText(item.conceptId, 80) || cleanText(list(lesson.conceptIds)[0], 80),
    prompt,
    language: cleanText(item.language || lesson.language || 'python', 30),
    starter: cleanCode(item.starter, 5000),
    solution: cleanCode(item.solution, 5000),
    hints: normalizeHints(item.hints),
    tests: testList(item.tests),
    testCases: practiceTestCases(item.tests),
    rubric: textList(item.rubric, 400, 10),
    options,
    answerIndex,
    answer
  };
}

function normalizeTrace(fixture, index, lesson) {
  if (!fixture || typeof fixture !== 'object') return null;
  const code = cleanCode(fixture.code, 8000);
  if (!code) return null;
  const expected = fixture.expected && typeof fixture.expected === 'object' ? fixture.expected : {};
  const minSteps = Number.isInteger(expected.minSteps) && expected.minSteps > 0 ? expected.minSteps : 0;
  const traceStep = list(lesson.steps).find(step => step.type === 'trace');
  return {
    id: cleanText(fixture.id, 140) || `trace-${index + 1}`,
    title: cleanText(fixture.title, 160) || cleanText(traceStep?.title, 160) || `Trace fixture ${index + 1}`,
    conceptId: cleanText(fixture.conceptId, 80) || cleanText(list(lesson.conceptIds)[0], 80),
    language: cleanText(fixture.language || lesson.language || 'python', 30),
    code,
    expected: {
      output: cleanMultiline(expected.output, 1200),
      minSteps,
      facts: textList(expected.facts, 500, 12)
    }
  };
}

function normalizeMilestone(milestone, index) {
  if (!milestone || typeof milestone !== 'object') return null;
  const title = cleanText(milestone.title, 200);
  if (!title) return null;
  return {
    id: cleanText(milestone.id, 120) || `milestone-${index + 1}`,
    title,
    doneWhen: cleanText(milestone.doneWhen, 600),
    tests: testList(milestone.tests),
    reflectionPrompt: cleanText(milestone.reflectionPrompt, 500)
  };
}

function projectConcepts(project) {
  return [...new Set([
    ...list(project?.concepts),
    ...list(project?.conceptIds)
  ].map(item => cleanText(item, 80)).filter(Boolean))];
}

function normalizeProject(project) {
  if (!project || typeof project !== 'object') return null;
  const id = cleanText(project.id, 120);
  const title = cleanText(project.title, 200);
  if (!id || !title) return null;
  const milestones = list(project.milestones).map(normalizeMilestone).filter(Boolean).slice(0, 8);
  if (!milestones.length) return null;
  return {
    id,
    title,
    goal: cleanText(project.goal, 900),
    language: cleanText(project.language, 30),
    estimateMinutes: Number.isFinite(Number(project.estimateMinutes)) && Number(project.estimateMinutes) > 0
      ? Math.trunc(Number(project.estimateMinutes))
      : 0,
    concepts: projectConcepts(project),
    milestones,
    tests: testList(project.tests),
    rubric: textList(project.rubric, 400, 12),
    artifact: {
      type: cleanText(project.artifact?.type, 60),
      description: cleanText(project.artifact?.description, 600)
    },
    tools: textList(project.tools, 80, 12)
  };
}

function projectsForLesson(lesson, projects) {
  const lessonConcepts = new Set(list(lesson.conceptIds).map(item => cleanText(item, 80)).filter(Boolean));
  const projectIds = new Set(list(lesson.projectIds).map(item => cleanText(item, 120)).filter(Boolean));
  const matched = [];
  for (const raw of list(projects)) {
    const project = normalizeProject(raw);
    if (!project) continue;
    const linked = projectIds.has(project.id)
      || project.concepts.some(concept => lessonConcepts.has(concept));
    if (linked) matched.push(project);
    if (matched.length >= 4) break;
  }
  return matched;
}

function normalizeMedia(item, lessonId) {
  if (!item || typeof item !== 'object') return null;
  const id = cleanText(item.id, 120);
  const type = cleanText(item.type, 40).toLowerCase();
  if (!id || !MEDIA_SET.has(type)) return null;
  const tutorialId = cleanText(item.tutorialId, 120);
  if (tutorialId && tutorialId !== lessonId) return null;
  const alt = cleanText(item.alt, 500);
  const transcript = cleanMultiline(item.transcript, 1600);
  if (type === 'narration' && !transcript) return null;
  if (type !== 'narration' && !alt) return null;
  const src = cleanText(item.src, 500);
  return {
    id,
    type,
    tutorialId,
    alt,
    caption: cleanText(item.caption, 300),
    transcript,
    captions: cleanMultiline(item.captions, 1600),
    src: /^(?:https?:\/\/|\/|\.\/)/i.test(src) ? src : ''
  };
}

function normalizeReview(item, lessonId, lesson) {
  if (!item || typeof item !== 'object') return null;
  const id = cleanText(item.id, 120);
  const kind = cleanText(item.kind, 40).toLowerCase();
  if (!id || !REVIEW_SET.has(kind)) return null;
  const tutorialId = cleanText(item.tutorialId, 120);
  if (tutorialId && tutorialId !== lessonId) return null;
  const prompt = cleanText(item.prompt, 600);
  if (!prompt) return null;
  const options = textList(item.options, 200, 6);
  const choiceCapable = ['quiz', 'predict', 'next-step'].includes(kind) && options.length >= 2;
  const answerIndex = choiceCapable ? answerIndexFor(item.answer, options) : -1;
  if (kind === 'quiz' && answerIndex < 0) return null;
  const openAnswer = answerIndex >= 0 ? options[answerIndex] : cleanText(item.answer, 1200);
  if (!openAnswer) return null;
  const rawDays = Math.trunc(Number(item.intervalDays));
  const intervalDays = Number.isFinite(rawDays) && rawDays > 0 ? Math.min(365, rawDays) : 1;
  const conceptId = cleanText(item.conceptId, 80) || cleanText(list(lesson?.conceptIds)[0], 80);
  return {
    id,
    tutorialId,
    conceptId,
    kind,
    prompt,
    options: answerIndex >= 0 ? options : [],
    answer: openAnswer,
    answerIndex,
    intervalDays
  };
}

function normalizeReviewList(value, lessonId, lesson) {
  const seen = new Set();
  const out = [];
  for (const item of list(value)) {
    const review = normalizeReview(item, lessonId, lesson);
    if (!review || seen.has(review.id)) continue;
    seen.add(review.id);
    out.push(review);
    if (out.length >= 20) break;
  }
  return out;
}

function normalizeMediaList(value, lessonId) {
  const seen = new Set();
  const out = [];
  for (const item of list(value)) {
    const media = normalizeMedia(item, lessonId);
    if (!media || seen.has(media.id)) continue;
    seen.add(media.id);
    out.push(media);
    if (out.length >= 12) break;
  }
  return out;
}

/**
 * Pure lesson-loop model. Returns null when a lesson has no v2 loop content.
 */
export function lessonLoopModel(lesson, {projects = [], media = [], review = []} = {}) {
  if (!lesson || typeof lesson !== 'object') return null;
  const lessonId = cleanText(lesson.id, 160);
  const steps = list(lesson.steps).map(normalizeStep).filter(Boolean).slice(0, 20);
  const practice = list(lesson.practice).map((item, index) => normalizePractice(item, index, lesson)).filter(Boolean).slice(0, 20);
  const traces = list(lesson.traceFixtures).map((fixture, index) => normalizeTrace(fixture, index, lesson)).filter(Boolean).slice(0, 10);
  const matchedProjects = projectsForLesson(lesson, projects);
  const mediaItems = normalizeMediaList(media, lessonId);
  const reviewItems = normalizeReviewList(review, lessonId, lesson);
  if (!steps.length && !practice.length && !traces.length && !matchedProjects.length && !mediaItems.length && !reviewItems.length) return null;
  return {
    lessonId,
    concepts: [...new Set(list(lesson.conceptIds).map(item => cleanText(item, 80)).filter(Boolean))],
    steps,
    practice,
    traces,
    media: mediaItems,
    reviews: reviewItems,
    projects: matchedProjects
  };
}

/** Evidence event for one review card, recorded as Recall evidence in the ledger. */
export function reviewEvidence(lesson, review, {result = 'pass', attempt = ''} = {}) {
  const outcome = result === 'fail' || result === 'partial' ? result : 'pass';
  const conceptId = cleanText(review?.conceptId, 80) || cleanText(list(lesson?.conceptIds)[0], 80);
  const reviewId = cleanText(review?.id, 120) || 'review';
  const kind = cleanText(review?.kind, 40) || 'quiz';
  const suffix = attempt ? `@${cleanText(attempt, 60)}` : '';
  return {
    conceptId,
    level: REVIEW_LEVELS[kind] || 'recognize',
    result: outcome,
    source: 'recall',
    sourceId: `${cleanText(lesson?.id, 120) || 'lesson'}::review:${reviewId}${suffix}`,
    detail: cleanText(`Review ${kind}: ${outcome}`, 700)
  };
}

/** Evidence event for one practice check (auto-checked or self-check). */
export function practiceEvidence(lesson, item, {result = 'pass', attempt = '', mode = 'self-check'} = {}) {
  const outcome = result === 'fail' || result === 'partial' ? result : 'pass';
  const conceptId = cleanText(item?.conceptId, 80) || cleanText(list(lesson?.conceptIds)[0], 80);
  const itemId = cleanText(item?.id, 140) || 'practice';
  const suffix = attempt ? `@${cleanText(attempt, 60)}` : '';
  const checkMode = mode === 'auto-checked' || mode === 'auto-check' ? 'auto-checked' : 'self-check';
  return {
    conceptId,
    level: PRACTICE_LEVELS[item?.kind] || 'predict',
    result: outcome,
    source: 'practice',
    sourceId: `${cleanText(lesson?.id, 120) || 'lesson'}::${itemId}${suffix}`,
    detail: cleanText(`${PRACTICE_LABELS[item?.kind] || item?.kind || 'Practice'} ${checkMode}: ${outcome}`, 700)
  };
}

/** Evidence event for a trace fixture run; output and minimum steps are checked. */
export function traceEvidence(lesson, trace, {output = '', steps = 0, attempt = ''} = {}) {
  const conceptId = cleanText(trace?.conceptId, 80) || cleanText(list(lesson?.conceptIds)[0], 80);
  const normalize = value => String(value ?? '').replace(/\r\n?/g, '\n').trim();
  const expectedOutput = normalize(trace?.expected?.output);
  const observed = normalize(output);
  const expectedMinSteps = Math.max(0, Math.trunc(Number(trace?.expected?.minSteps) || 0));
  const stepCount = Math.max(0, Math.trunc(Number(steps) || 0));
  const outputMatches = !expectedOutput || observed === expectedOutput;
  const stepsMatch = !expectedMinSteps || stepCount >= expectedMinSteps;
  let result = 'pass';
  if (!outputMatches) result = 'fail';
  else if (!stepsMatch) result = expectedOutput ? 'partial' : 'fail';
  else if (!expectedOutput && !expectedMinSteps) result = 'fail';
  const suffix = attempt ? `@${cleanText(attempt, 60)}` : '';
  const detail = [
    `Trace fixture ${cleanText(trace?.id, 120) || 'trace'}: ${result}`,
    expectedOutput ? `output ${observed === expectedOutput ? 'matched' : 'did not match'}` : '',
    expectedMinSteps ? `${stepCount} steps (minimum ${expectedMinSteps})` : `${stepCount} steps`
  ].filter(Boolean).join('; ');
  return {
    conceptId,
    level: 'trace',
    result,
    source: 'trace',
    sourceId: `${cleanText(lesson?.id, 120) || 'lesson'}::trace:${cleanText(trace?.id, 120) || 'trace'}${suffix}`,
    detail: cleanText(detail, 700)
  };
}

/** Stable source id for a project milestone, shared by the writer and the reader. */
export function milestoneSourceId(projectId, milestoneId) {
  return `project:${cleanText(projectId, 100) || 'project'}:${cleanText(milestoneId, 120) || 'milestone'}`;
}

/** Evidence event for a finished project milestone. */
export function milestoneEvidence(lesson, project, milestone) {
  const concepts = projectConcepts(project);
  const lessonConcepts = list(lesson?.conceptIds).map(item => cleanText(item, 80)).filter(Boolean);
  const conceptId = concepts.find(concept => lessonConcepts.includes(concept))
    || concepts[0]
    || lessonConcepts[0]
    || '';
  return {
    conceptId,
    level: 'build',
    result: 'pass',
    source: 'project',
    sourceId: milestoneSourceId(project?.id, milestone?.id),
    detail: cleanText(`Milestone done (self-check): ${milestone?.title || ''}`, 700)
  };
}

function writeEvidence(storage, input, {now, onEvidence} = {}) {
  let recorded = null;
  const at = typeof now === 'function' ? now() : now || new Date().toISOString();
  if (storage) {
    try {
      const ledger = readLearnerState(storage);
      recorded = recordLearningEvidence(ledger, input, {now: at});
      if (recorded.applied) writeLearnerState(storage, recorded.state, {now: at});
    } catch {
      recorded = null;
    }
  }
  try {
    onEvidence?.(input, recorded);
  } catch {}
  return recorded;
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function optionLetter(index) {
  return String.fromCharCode(65 + index);
}

const PRACTICE_EXTENSIONS = Object.freeze({
  python: 'py', javascript: 'js', ruby: 'rb', go: 'go', rust: 'rs', c: 'c', cpp: 'cpp', csharp: 'cs', java: 'java', sql: 'sql', bash: 'sh', shell: 'sh'
});

function practiceLanguageLabel(language) {
  const key = String(language || 'python').toLowerCase();
  const labels = {
    python: 'Python', javascript: 'JavaScript', ruby: 'Ruby', go: 'Go', rust: 'Rust', c: 'C', cpp: 'C++', csharp: 'C#', java: 'Java', sql: 'SQL', bash: 'Shell', shell: 'Shell'
  };
  return labels[key] || key.toUpperCase();
}

function practiceFileName(kind, language) {
  const key = String(language || 'python').toLowerCase();
  const stem = kind === 'debug' ? 'debug' : kind === 'extend' ? 'extend' : kind === 'write' ? 'solution' : 'practice';
  return `${stem}.${PRACTICE_EXTENSIONS[key] || 'txt'}`;
}

function lineNumbers(value) {
  const count = Math.max(1, String(value ?? '').split('\n').length);
  return Array.from({length: count}, (_, index) => String(index + 1)).join('\n');
}

let mountCount = 0;

function hintsNode(item) {
  if (!item.hints.length) return null;
  const wrap = el('div', 'lesson-loop-hints');
  const button = el('button', 'lesson-loop-action', `Show hint (0/${item.hints.length})`);
  button.type = 'button';
  const listNode = el('ol', 'lesson-loop-hint-list');
  listNode.hidden = true;
  let shown = 0;
  button.onclick = () => {
    if (shown >= item.hints.length) return;
    const hint = el('li', 'lesson-loop-hint', item.hints[shown]);
    listNode.append(hint);
    listNode.hidden = false;
    shown += 1;
    button.textContent = shown >= item.hints.length
      ? 'All hints shown'
      : `Show hint (${shown}/${item.hints.length})`;
    if (shown >= item.hints.length) button.disabled = true;
  };
  wrap.append(button, listNode);
  return wrap;
}

function detailsNode(summary, items, className) {
  if (!items.length) return null;
  const details = el('details', `lesson-loop-details ${className || ''}`.trim());
  details.append(el('summary', '', summary));
  const listNode = el('ul', 'lesson-loop-detail-list');
  for (const item of items) listNode.append(el('li', '', item));
  details.append(listNode);
  return details;
}

function codeNode(code, label, {open = false} = {}) {
  if (!code) return null;
  const details = el('details', 'lesson-loop-code-wrap');
  details.open = open;
  details.append(el('summary', '', label));
  const pre = el('pre', 'lesson-loop-code');
  pre.tabIndex = 0;
  pre.append(el('code', '', code));
  details.append(pre);
  return details;
}

function runtimeFailureSummary(result) {
  const raw = [result?.error, result?.output].filter(Boolean).join('\n');
  const lines = raw.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  const errorLine = [...lines].reverse().find(line => /^[A-Za-z_][A-Za-z0-9_.]*(?:Error|Exception):/.test(line)) || lines[lines.length - 1] || '';
  return cleanText(errorLine || raw || 'The runtime failed.', 300);
}

async function runPracticeTests({item, code, signal}) {
  try {
    const [{buildPracticeHarness, parsePracticeHarnessOutput}, {runProgram}] = await Promise.all([
      import('./practice-harness.js'), import('./languages.js')
    ]);
    const harness = buildPracticeHarness(item, code);
    if (!harness?.ok) {
      return {
        ok: false,
        blocked: true,
        passed: 0,
        total: Number.isInteger(harness?.testCount) ? harness.testCount : 0,
        results: [],
        error: cleanText(harness?.error || 'Auto-check is not available for this task.', 400)
      };
    }
    if (signal?.aborted) return {ok: false, passed: 0, total: harness.testCount, results: [], error: 'Cancelled.'};
    const result = await runProgram(harness.language, harness.source, {signal});
    if (signal?.aborted) return {ok: false, passed: 0, total: harness.testCount, results: [], error: 'Cancelled.'};
    if (!result || !result.ok) {
      return {
        ok: false,
        passed: 0,
        total: harness.testCount,
        results: [],
        error: runtimeFailureSummary(result)
      };
    }
    const parsed = parsePracticeHarnessOutput(result.output || '', {testCount: harness.testCount});
    if (!parsed?.parsed) {
      return {
        ok: false,
        passed: 0,
        total: harness.testCount,
        results: [],
        error: cleanText(parsed?.error || 'The test results could not be read.', 500)
      };
    }
    return {
      ok: true,
      passed: parsed.passed,
      total: parsed.total,
      results: parsed.results,
      error: parsed.error || ''
    };
  } catch (error) {
    return {
      ok: false,
      passed: 0,
      total: 0,
      results: [],
      error: cleanText(error?.message || 'The tests could not run.', 400)
    };
  }
}

function renderPracticeItem(item, lesson, context) {
  const card = el('article', 'lesson-loop-card lesson-loop-practice');
  card.dataset.practiceId = item.id;
  const head = el('div', 'lesson-loop-card-head');
  const kind = el('span', `lesson-loop-kind lesson-loop-kind--${item.kind}`, item.label);
  const isOptionCheck = item.options.length >= 2 && item.answerIndex >= 0;
  const harnessSupport = practiceHarnessSupport({...item, tests: item.testCases});
  const isAutoChecked = harnessSupport.supported;
  const checkMode = isOptionCheck || isAutoChecked ? 'auto-checked' : 'self-check';
  const level = el('span', 'lesson-loop-meta', `Evidence: ${item.level} · ${checkMode}`);
  head.append(kind, level);
  card.append(head, el('h4', 'lesson-loop-prompt', item.prompt));

  let editor = null;
  if (isAutoChecked) {
    const editorId = `loop-code-${context.instance}-${context.safe(item.id)}`;
    const frame = el('div', 'lesson-loop-editor');
    const bar = el('div', 'lesson-loop-editor-bar');
    const tab = el('label', 'lesson-loop-editor-tab');
    tab.setAttribute('for', editorId);
    const dot = el('i', 'lesson-loop-editor-dot');
    dot.setAttribute('aria-hidden', 'true');
    tab.append(dot, el('span', '', practiceFileName(item.kind, item.language)));
    bar.append(tab, el('span', 'lesson-loop-editor-lang', practiceLanguageLabel(item.language)));
    const body = el('div', 'lesson-loop-editor-body');
    const gutter = el('pre', 'lesson-loop-editor-gutter');
    gutter.setAttribute('aria-hidden', 'true');
    const highlight = el('pre', 'lesson-loop-editor-highlight');
    highlight.setAttribute('aria-hidden', 'true');
    editor = document.createElement('textarea');
    editor.id = editorId;
    editor.className = 'lesson-loop-code-input';
    editor.value = item.starter || item.solution || '';
    editor.spellcheck = false;
    editor.wrap = 'off';
    editor.rows = Math.min(12, Math.max(4, editor.value.split('\n').length + 1));
    editor.setAttribute('aria-label', `Your code for: ${item.prompt.slice(0, 120)}`);
    gutter.textContent = lineNumbers(editor.value);
    highlight.innerHTML = highlightCode(editor.value, item.language);
    const syncGutter = () => {
      const numbers = lineNumbers(editor.value);
      if (gutter.textContent !== numbers) gutter.textContent = numbers;
    };
    const paintHighlight = () => {
      highlight.innerHTML = highlightCode(editor.value, item.language);
    };
    const syncScroll = () => {
      if (!('scrollTop' in editor)) return;
      gutter.scrollTop = editor.scrollTop || 0;
      highlight.scrollTop = editor.scrollTop || 0;
      highlight.scrollLeft = editor.scrollLeft || 0;
    };
    const refreshEditor = () => {
      syncGutter();
      paintHighlight();
      syncScroll();
    };
    editor.oninput = refreshEditor;
    editor.onscroll = syncScroll;
    editor.onkeydown = event => {
      if (!event || event.key !== 'Enter' || event.shiftKey || event.ctrlKey || event.metaKey || event.altKey || event.isComposing) return;
      const value = editor.value;
      const start = Number.isInteger(editor.selectionStart) ? editor.selectionStart : value.length;
      const end = Number.isInteger(editor.selectionEnd) ? editor.selectionEnd : start;
      const lineStart = value.lastIndexOf('\n', start - 1) + 1;
      const before = value.slice(lineStart, start);
      const indent = before.match(/^[ \t]*/)?.[0] || '';
      const extra = /[:{[(]$/.test(before.trimEnd()) ? '    ' : '';
      if (!indent && !extra) return;
      event.preventDefault();
      const insert = `\n${indent}${extra}`;
      editor.value = value.slice(0, start) + insert + value.slice(end);
      const caret = start + insert.length;
      if (typeof editor.setSelectionRange === 'function') editor.setSelectionRange(caret, caret);
      if (typeof editor.dispatchEvent === 'function' && typeof Event === 'function') editor.dispatchEvent(new Event('input', {bubbles: true}));
      else refreshEditor();
    };
    body.append(gutter, highlight, editor);
    const foot = el('div', 'lesson-loop-editor-foot');
    foot.append(el('span', 'lesson-loop-editor-status', 'Tests run locally'), el('span', '', 'Spaces: 4'));
    frame.append(bar, body, foot);
    card.append(frame);
  } else {
    const starter = codeNode(item.starter, item.kind === 'write' || item.kind === 'debug' || item.kind === 'extend' ? 'Starter code' : 'Code to inspect', {open: true});
    if (starter) card.append(starter);
  }

  const status = el('p', 'lesson-loop-status');
  status.setAttribute('role', 'status');

  if (isOptionCheck) {
    const fieldset = el('fieldset', 'lesson-loop-options');
    const legend = el('legend', 'lesson-loop-legend', 'Choose one');
    fieldset.append(legend);
    const name = `loop-${context.instance}-${context.safe(item.id)}`;
    const labels = [];
    for (const [index, option] of item.options.entries()) {
      const label = el('label', 'lesson-loop-option');
      const radio = document.createElement('input');
      radio.type = 'radio';
      radio.name = name;
      radio.value = String(index);
      label.append(radio, el('b', '', optionLetter(index)), el('span', '', option));
      fieldset.append(label);
      labels.push({label, radio});
    }
    card.append(fieldset);
    const actions = el('div', 'lesson-loop-actions');
    const check = el('button', 'lesson-loop-action lesson-loop-action--primary', 'Check answer');
    check.type = 'button';
    const retry = el('button', 'lesson-loop-action', 'Try again');
    retry.type = 'button';
    retry.hidden = true;
    actions.append(check, retry);
    card.append(actions);
    let checked = false;
    check.onclick = () => {
      if (checked) return;
      const selected = labels.findIndex(entry => entry.radio.checked);
      if (selected < 0) {
        status.textContent = 'Choose an answer first.';
        return;
      }
      checked = true;
      const passed = selected === item.answerIndex;
      for (const [index, entry] of labels.entries()) {
        entry.radio.disabled = true;
        if (index === item.answerIndex) entry.label.classList.add('is-correct');
        else if (index === selected) entry.label.classList.add('is-wrong');
      }
      check.disabled = true;
      retry.hidden = passed;
      status.classList.toggle('is-wrong', !passed);
      status.textContent = passed
        ? 'Correct. Saved as a practice self-check.'
        : `Not quite. The answer is ${optionLetter(item.answerIndex)}: ${item.options[item.answerIndex]}. Saved so you can retry.`;
      context.record(practiceEvidence(lesson, item, {result: passed ? 'pass' : 'fail', attempt: context.attempt(), mode: 'auto-checked'}));
    };
    retry.onclick = () => {
      if (!checked) return;
      checked = false;
      for (const entry of labels) {
        entry.radio.disabled = false;
        entry.radio.checked = false;
        entry.label.classList.remove('is-correct', 'is-wrong');
      }
      check.disabled = false;
      retry.hidden = true;
      status.classList.remove('is-wrong');
      status.textContent = 'Pick another answer. A new check saves new evidence.';
    };
    card.append(status);
  } else if (isAutoChecked) {
    let attempted = false;
    let revealed = false;
    let running = false;
    const actions = el('div', 'lesson-loop-actions');
    const run = el('button', 'lesson-loop-action lesson-loop-action--primary', 'Run tests');
    run.type = 'button';
    const reveal = el('button', 'lesson-loop-action', 'Show solution');
    reveal.type = 'button';
    reveal.disabled = true;
    if (!item.solution) reveal.hidden = true;
    actions.append(run, reveal);
    card.append(actions);
    const resultsHost = el('ul', 'lesson-loop-test-results');
    resultsHost.hidden = true;
    const revealHost = el('div', 'lesson-loop-answer');
    revealHost.hidden = true;
    card.append(resultsHost, revealHost, status);

    const resultRow = (result, index) => {
      const row = el('li', `lesson-loop-test-result ${result?.pass ? 'is-correct' : 'is-wrong'}`);
      row.append(el('strong', '', `Test ${index + 1}: ${result?.pass ? 'passed' : 'failed'}`));
      if (!result?.pass) {
        const caseData = item.testCases[index];
        if (result?.error) row.append(el('span', '', ` ${cleanText(result.error, 300)}`));
        else if (caseData) {
          row.append(el('span', '', ` Expected ${jsonText(caseData.expected)}, got ${cleanText(result?.actual ?? '(no value)', 200)}.`));
        } else if (result?.actual !== undefined) {
          row.append(el('span', '', ` Got ${cleanText(result.actual, 200)}.`));
        }
      }
      return row;
    };

    reveal.onclick = () => {
      if (!attempted) return;
      revealed = !revealed;
      revealHost.hidden = !revealed;
      reveal.textContent = revealed ? 'Hide solution' : 'Show solution';
      if (revealed) {
        revealHost.replaceChildren();
        revealHost.append(el('strong', '', 'Solution:'));
        const pre = el('pre', 'lesson-loop-code');
        pre.tabIndex = 0;
        pre.append(el('code', '', item.solution || 'No solution is available.'));
        revealHost.append(pre);
      }
    };

    let activeController = null;
    context.cleanup(() => activeController?.abort());
    run.onclick = async () => {
      if (running) return;
      running = true;
      run.disabled = true;
      editor.disabled = true;
      const controller = new AbortController();
      activeController = controller;
      status.classList.remove('is-wrong');
      status.textContent = 'Running tests…';
      resultsHost.replaceChildren();
      resultsHost.hidden = true;
      let outcome;
      try {
        outcome = await context.runPractice({
          item: {...item, tests: item.testCases},
          code: editor.value,
          signal: controller.signal
        });
      } catch (error) {
        outcome = {ok: false, passed: 0, total: 0, results: [], error: cleanText(error?.message || 'The tests could not run.', 400)};
      }
      if (controller.signal.aborted) return;
      if (activeController === controller) activeController = null;
      running = false;
      run.disabled = false;
      editor.disabled = false;
      if (!outcome || outcome.ok !== true) {
        const errorText = cleanText(outcome?.error || 'The tests could not run.', 400);
        status.classList.add('is-wrong');
        status.textContent = outcome?.blocked
          ? `Auto-check is not available: ${errorText} Try again later or check the setup.`
          : `Tests could not run: ${errorText}`;
        return;
      }
      const results = Array.isArray(outcome.results) ? outcome.results : [];
      const declaredTotal = Number.isFinite(Number(outcome.total)) ? Math.max(0, Math.trunc(Number(outcome.total))) : 0;
      const total = Math.max(declaredTotal, results.length);
      if (!total) {
        status.classList.add('is-wrong');
        status.textContent = 'Tests could not run: No test results were returned.';
        return;
      }
      attempted = true;
      reveal.disabled = false;
      const rawPassed = Number.isFinite(Number(outcome.passed))
        ? Math.max(0, Math.trunc(Number(outcome.passed)))
        : results.filter(entry => entry?.pass).length;
      const passed = Math.min(total, rawPassed);
      resultsHost.hidden = false;
      resultsHost.replaceChildren();
      for (let index = 0; index < total; index += 1) {
        const entry = results[index] || {index, pass: false, actual: '', error: 'No result was returned for this test.'};
        resultsHost.append(resultRow(entry, index));
      }
      const result = passed === total ? 'pass' : passed > 0 ? 'partial' : 'fail';
      status.classList.toggle('is-wrong', result !== 'pass');
      status.textContent = `${passed} of ${total} tests passed. ${result === 'pass'
        ? 'Saved as auto-checked practice evidence.'
        : result === 'partial'
          ? 'Partly passed. Fix the failing tests and run again.'
          : 'No tests passed yet. Fix the code and run again.'}`;
      context.record(practiceEvidence(lesson, item, {result, attempt: context.attempt(), mode: 'auto-checked'}));
    };
  } else {
    let attempted = false;
    let revealed = false;
    let rated = false;
    const actions = el('div', 'lesson-loop-actions');
    const attempt = el('button', 'lesson-loop-action', 'I tried this');
    attempt.type = 'button';
    const reveal = el('button', 'lesson-loop-action', item.answer ? 'Show answer' : 'Show solution');
    reveal.type = 'button';
    reveal.disabled = true;
    const pass = el('button', 'lesson-loop-action lesson-loop-action--primary', 'Got it');
    pass.type = 'button';
    pass.disabled = true;
    const fail = el('button', 'lesson-loop-action', 'Not yet');
    fail.type = 'button';
    fail.disabled = true;
    const revealHost = el('div', 'lesson-loop-answer');
    revealHost.hidden = true;
    const canReveal = Boolean(item.answer || item.solution);
    if (!canReveal) reveal.hidden = true;
    actions.append(attempt, reveal, pass, fail);
    card.append(actions);
    attempt.onclick = () => {
      if (attempted) return;
      attempted = true;
      attempt.disabled = true;
      attempt.textContent = 'Attempt marked ✓';
      if (canReveal) reveal.disabled = false;
      pass.disabled = false;
      fail.disabled = false;
      status.textContent = 'Attempt saved for this check. Reveal the answer after you commit to one.';
    };
    reveal.onclick = () => {
      if (!attempted || !canReveal) return;
      revealed = !revealed;
      revealHost.hidden = !revealed;
      reveal.textContent = revealed ? (item.answer ? 'Hide answer' : 'Hide solution') : (item.answer ? 'Show answer' : 'Show solution');
      if (revealed) {
        revealHost.replaceChildren();
        if (item.answer) revealHost.append(el('strong', '', 'Answer: '), document.createTextNode(item.answer));
        else {
          revealHost.append(el('strong', '', 'Solution:'));
          const pre = el('pre', 'lesson-loop-code');
          pre.tabIndex = 0;
          pre.append(el('code', '', item.solution));
          revealHost.append(pre);
        }
      }
    };
    pass.onclick = () => {
      if (!attempted || rated) return;
      rated = true;
      pass.disabled = fail.disabled = true;
      status.classList.remove('is-wrong');
      status.textContent = 'Marked as understood. Saved as a self-check, not an auto-graded run.';
      context.record(practiceEvidence(lesson, item, {result: 'pass', attempt: context.attempt()}));
    };
    fail.onclick = () => {
      if (!attempted || rated) return;
      rated = true;
      pass.disabled = fail.disabled = true;
      status.classList.add('is-wrong');
      status.textContent = 'Marked for another try. Saved as a self-check so the loop can bring it back.';
      context.record(practiceEvidence(lesson, item, {result: 'fail', attempt: context.attempt()}));
    };
    card.append(revealHost, status);
  }

  const hints = hintsNode(item);
  if (hints) card.append(hints);
  const tests = detailsNode(`Tests (${item.tests.length})`, item.tests, 'lesson-loop-tests');
  if (tests) card.append(tests);
  const rubric = detailsNode('Rubric', item.rubric, 'lesson-loop-rubric');
  if (rubric) card.append(rubric);
  return card;
}

function renderTrace(trace, context, lesson) {
  const card = el('article', 'lesson-loop-card lesson-loop-trace');
  card.dataset.traceId = trace.id;
  const head = el('div', 'lesson-loop-card-head');
  head.append(el('span', 'lesson-loop-kind lesson-loop-kind--trace', 'Trace'), el('span', 'lesson-loop-meta', `Evidence: trace · run-checked · ${trace.language}`));
  card.append(head, el('h4', 'lesson-loop-prompt', trace.title));
  card.append(codeNode(trace.code, 'Trace code', {open: true}));
  const expected = [];
  if (trace.expected.output) expected.push(`Output: ${trace.expected.output}`);
  if (trace.expected.minSteps) expected.push(`At least ${trace.expected.minSteps} steps.`);
  expected.push(...trace.expected.facts);
  const details = detailsNode('Expected result and facts', expected, 'lesson-loop-expected');
  if (details) card.append(details);
  card.append(el('p', 'lesson-loop-meta', 'The run checks output and minimum steps. Compare the execution scene facts yourself.'));
  const actions = el('div', 'lesson-loop-actions');
  const run = el('button', 'lesson-loop-action lesson-loop-action--primary', 'Record trace');
  run.type = 'button';
  actions.append(run);
  card.append(actions);
  const status = el('p', 'lesson-loop-status');
  status.setAttribute('role', 'status');
  const host = el('div', 'lesson-loop-trace-host');
  host.hidden = true;
  card.append(status, host);
  run.onclick = async () => {
    run.disabled = true;
    const controller = new AbortController();
    context.cleanup(() => controller.abort());
    host.hidden = false;
    host.replaceChildren();
    status.classList.remove('is-wrong');
    status.textContent = 'Recording this example…';
    try {
      const [{recordExecution}, {mountExecutionScene}] = await Promise.all([
        import('./record-trace.js'), import('./execution-scene.js')
      ]);
      if (controller.signal.aborted) return;
      const result = await recordExecution(null, trace.language, trace.code, {signal: controller.signal, lessonId: lesson.id, fixtureId: trace.id});
      if (controller.signal.aborted) return;
      const observed = result.output ? `Observed output:\n${result.output}` : 'Observed output: (no output)';
      const extra = result.error ? `\nRun error: ${result.error}` : '';
      if (!result.trace?.steps.some(step => !['start', 'end'].includes(step.event))) {
        status.textContent = `${observed}${extra}\nThis example did not capture execution steps.`;
        run.disabled = false;
        run.textContent = 'Run trace again';
        return;
      }
      const stepCount = result.trace.steps.length;
      const evidence = traceEvidence(lesson, trace, {
        output: result.output || '',
        steps: stepCount,
        attempt: context.attempt()
      });
      const checkText = [
        trace.expected.output ? `Output ${evidence.detail.includes('output matched') ? 'matched expected' : `did not match expected (${trace.expected.output})`}.` : '',
        trace.expected.minSteps ? `Steps: ${stepCount} (minimum ${trace.expected.minSteps}).` : `Steps: ${stepCount}.`
      ].filter(Boolean).join('\n');
      status.classList.toggle('is-wrong', evidence.result === 'fail');
      status.textContent = [observed + extra, checkText, `Saved trace evidence (${evidence.result}).`].filter(Boolean).join('\n');
      context.record(evidence);
      run.disabled = false;
      run.textContent = 'Run trace again';
      const scene = mountExecutionScene(host, {
        title: trace.title,
        subtitle: 'Step through the fixture and compare it with the expected facts.',
        captions: true
      });
      context.cleanup(() => scene.destroy());
      scene.setTrace(result.trace, {startAt: 0});
    } catch {
      if (!controller.signal.aborted) {
        status.classList.add('is-wrong');
        status.textContent = 'The trace could not load. Try again, or run the example in the editor.';
        run.disabled = false;
        run.textContent = 'Run trace again';
      }
    }
  };
  return card;
}

function renderMedia(item) {
  const card = el('article', 'lesson-loop-card lesson-loop-media');
  card.dataset.mediaId = item.id;
  const head = el('div', 'lesson-loop-card-head');
  const label = item.type.charAt(0).toUpperCase() + item.type.slice(1);
  head.append(el('span', `lesson-loop-kind lesson-loop-kind--media lesson-loop-kind--${item.type}`, 'Media'), el('span', 'lesson-loop-meta', label));
  card.append(head);
  card.append(el('h4', 'lesson-loop-prompt', item.caption || `Lesson ${item.type}`));
  if (item.alt) card.append(el('p', 'lesson-loop-text lesson-loop-media-alt', `Alt text: ${item.alt}`));
  if (item.transcript) card.append(el('p', 'lesson-loop-text lesson-loop-transcript', `Transcript: ${item.transcript}`));
  if (item.captions) card.append(el('p', 'lesson-loop-text lesson-loop-captions', `Captions: ${item.captions}`));
  if (item.src) card.append(el('p', 'lesson-loop-meta lesson-loop-media-source', `Source: ${item.src}`));
  return card;
}

function renderReview(item, lesson, context) {
  const card = el('article', 'lesson-loop-card lesson-loop-review');
  card.dataset.reviewId = item.id;
  const head = el('div', 'lesson-loop-card-head');
  const dayLabel = item.intervalDays === 1 ? 'day' : 'days';
  const label = item.kind.charAt(0).toUpperCase() + item.kind.slice(1);
  head.append(el('span', 'lesson-loop-kind lesson-loop-kind--review', 'Review'), el('span', 'lesson-loop-meta', `${label} · every ${item.intervalDays} ${dayLabel}`));
  card.append(head, el('h4', 'lesson-loop-prompt', item.prompt));

  let selected = -1;
  const reveal = el('button', 'lesson-loop-action', 'Show answer');
  reveal.type = 'button';
  if (item.answerIndex >= 0) {
    reveal.disabled = true;
    const fieldset = el('fieldset', 'lesson-loop-options');
    fieldset.append(el('legend', 'lesson-loop-legend', 'Choose one'));
    const name = `review-${context.instance}-${context.safe(item.id)}`;
    for (const [index, option] of item.options.entries()) {
      const optionLabel = el('label', 'lesson-loop-option');
      const radio = document.createElement('input');
      radio.type = 'radio';
      radio.name = name;
      radio.value = String(index);
      radio.onclick = () => {
        selected = index;
        reveal.disabled = false;
      };
      optionLabel.append(radio, el('span', '', option));
      fieldset.append(optionLabel);
    }
    card.append(fieldset);
  }

  const actions = el('div', 'lesson-loop-actions');
  actions.append(reveal);
  card.append(actions);
  const answerHost = el('div', 'lesson-loop-review-answer lesson-loop-text');
  answerHost.hidden = true;
  card.append(answerHost);
  const status = el('p', 'lesson-loop-status');
  status.setAttribute('role', 'status');
  card.append(status);

  let rated = false;
  let revealed = false;
  reveal.onclick = () => {
    if (revealed) return;
    if (item.answerIndex >= 0 && selected < 0) return;
    revealed = true;
    reveal.disabled = true;
    answerHost.hidden = false;
    answerHost.replaceChildren(el('strong', '', 'Answer: '), document.createTextNode(item.answer));
    const right = el('button', 'lesson-loop-action lesson-loop-action--primary', 'I got it right');
    const wrong = el('button', 'lesson-loop-action', 'I got it wrong');
    right.type = 'button';
    wrong.type = 'button';
    const rate = result => {
      if (rated) return;
      rated = true;
      right.disabled = true;
      wrong.disabled = true;
      const evidence = reviewEvidence(lesson, item, {result, attempt: context.attempt()});
      context.record(evidence);
      status.classList.toggle('is-wrong', result === 'fail');
      status.textContent = `Saved review evidence (${result}). Review again in ${item.intervalDays} ${dayLabel}.`;
    };
    right.onclick = () => rate('pass');
    wrong.onclick = () => rate('fail');
    actions.append(right, wrong);
  };
  return card;
}

function renderProject(project, lesson, context) {
  const card = el('article', 'lesson-loop-card lesson-loop-project');
  card.dataset.projectId = project.id;
  const head = el('div', 'lesson-loop-card-head');
  head.append(el('span', 'lesson-loop-kind lesson-loop-kind--project', 'Project'), el('span', 'lesson-loop-meta', 'Evidence: build · milestone self-check'));
  card.append(head, el('h4', 'lesson-loop-prompt', project.title));
  if (project.goal) card.append(el('p', 'lesson-loop-text', project.goal));
  const meta = [
    project.language ? `Language: ${project.language}` : '',
    project.estimateMinutes ? `Estimate: ${project.estimateMinutes} min` : ''
  ].filter(Boolean).join(' · ');
  if (meta) card.append(el('p', 'lesson-loop-meta', meta));
  if (project.artifact.description) {
    card.append(el('p', 'lesson-loop-text', `Artifact${project.artifact.type ? ` (${project.artifact.type})` : ''}: ${project.artifact.description}`));
  }
  let existing = [];
  if (context.storage) {
    try { existing = listLearningEvidence(readLearnerState(context.storage)); } catch { existing = []; }
  }
  const milestones = el('ol', 'lesson-loop-milestones');
  for (const milestone of project.milestones) {
    const item = el('li', 'lesson-loop-milestone');
    item.append(el('strong', 'lesson-loop-milestone-title', milestone.title));
    if (milestone.doneWhen) item.append(el('p', 'lesson-loop-text', `Done when: ${milestone.doneWhen}`));
    if (milestone.tests.length) {
      const tests = el('ul', 'lesson-loop-detail-list');
      for (const test of milestone.tests) tests.append(el('li', '', test));
      const details = el('details', 'lesson-loop-details');
      details.append(el('summary', '', `Milestone tests (${milestone.tests.length})`), tests);
      item.append(details);
    }
    if (milestone.reflectionPrompt) item.append(el('p', 'lesson-loop-meta', `Reflect: ${milestone.reflectionPrompt}`));
    const evidenceId = milestoneSourceId(project.id, milestone.id);
    const done = existing.some(entry => entry.source === 'project' && entry.sourceId === evidenceId);
    const doneButton = el('button', 'lesson-loop-action lesson-loop-action--primary', done ? 'Milestone done ✓' : 'I finished this milestone (self-check)');
    doneButton.type = 'button';
    doneButton.disabled = done;
    doneButton.onclick = () => {
      if (doneButton.disabled) return;
      doneButton.disabled = true;
      doneButton.textContent = 'Milestone done ✓';
      const input = milestoneEvidence(lesson, project, milestone);
      context.record(input);
      context.status(`${milestone.title} saved as project evidence.`);
    };
    item.append(doneButton);
    milestones.append(item);
  }
  card.append(milestones);
  const tests = detailsNode(`Project tests (${project.tests.length})`, project.tests, 'lesson-loop-tests');
  if (tests) card.append(tests);
  const rubric = detailsNode('Rubric', project.rubric, 'lesson-loop-rubric');
  if (rubric) card.append(rubric);
  if (project.tools.length) card.append(el('p', 'lesson-loop-meta', `Tools: ${project.tools.join(', ')}`));
  return card;
}

/**
 * Mount the 2.0 lesson loop section. Returns null when the lesson has no v2
 * fields. Options: {lesson, projects, storage, now, onEvidence, runPractice}.
 * `runPractice` is injectable for tests; the default runner uses the browser
 * worker for the item language (Python or JavaScript) through
 * practice-harness.js and languages.js.
 */
export function mountLessonLoop(host, options = {}) {
  if (!host || typeof document === 'undefined') return null;
  const model = lessonLoopModel(options.lesson, {projects: options.projects || [], media: options.media || [], review: options.review || []});
  if (!model) return null;
  const instance = ++mountCount;
  const cleanups = [];
  const root = el('section', 'lesson-loop');
  const headingId = `lesson-loop-title-${instance}`;
  root.setAttribute('aria-labelledby', headingId);
  const head = el('div', 'lesson-loop-head');
  head.append(el('p', 'lesson-loop-kicker', 'CODEFIELD 2.0 · GUIDED LOOP'));
  const heading = el('h2', 'lesson-loop-heading', 'Practice this lesson');
  heading.id = headingId;
  head.append(heading);
  head.append(el('p', 'lesson-loop-intro', 'Use the pack steps, checked practice, trace fixtures and project milestones. Progress stays in this browser.'));
  root.append(head);

  let attemptCount = 0;
  const context = {
    instance,
    storage: options.storage,
    safe: value => String(value || 'item').replace(/[^A-Za-z0-9_-]/g, '-').slice(0, 80) || 'item',
    attempt: () => {
      attemptCount += 1;
      const stamp = typeof options.now === 'function' ? options.now() : new Date().toISOString();
      return `${String(stamp).replace(/[^0-9A-Za-z]/g, '').slice(0, 24)}-${attemptCount}`;
    },
    record: input => writeEvidence(options.storage, input, {now: options.now, onEvidence: options.onEvidence}),
    runPractice: typeof options.runPractice === 'function' ? options.runPractice : runPracticeTests,
    cleanup: fn => cleanups.push(fn),
    status: text => {
      const status = root.querySelector('.lesson-loop-global-status');
      if (status) status.textContent = text;
    }
  };

  if (model.steps.length) {
    const block = el('div', 'lesson-loop-block');
    block.append(el('h3', 'lesson-loop-group-title', `Loop steps (${model.steps.length})`));
    const listNode = el('ol', 'lesson-loop-steps');
    for (const step of model.steps) {
      const item = el('li', 'lesson-loop-step');
      item.dataset.stepId = step.id;
      const row = el('div', 'lesson-loop-step-head');
      row.append(el('span', `lesson-loop-step-type lesson-loop-step-type--${step.type}`, step.label));
      row.append(el('strong', 'lesson-loop-step-title', step.title));
      item.append(row);
      if (step.prompt) item.append(el('p', 'lesson-loop-step-prompt', step.prompt));
      const meta = [
        `Evidence: ${step.level}`,
        step.required ? 'Required' : 'Optional',
        step.conceptId ? `Concept: ${step.conceptId}` : ''
      ].filter(Boolean).join(' · ');
      item.append(el('p', 'lesson-loop-meta', meta));
      listNode.append(item);
    }
    block.append(listNode);
    root.append(block);
  }

  const globalStatus = el('p', 'lesson-loop-status lesson-loop-global-status');
  globalStatus.setAttribute('role', 'status');

  if (model.practice.length) {
    const block = el('div', 'lesson-loop-block');
    block.append(el('h3', 'lesson-loop-group-title', `Practice (${model.practice.length})`));
    for (const item of model.practice) block.append(renderPracticeItem(item, options.lesson, context));
    root.append(block);
  }

  if (model.traces.length) {
    const block = el('div', 'lesson-loop-block');
    block.append(el('h3', 'lesson-loop-group-title', `Trace fixtures (${model.traces.length})`));
    for (const trace of model.traces) block.append(renderTrace(trace, context, options.lesson));
    root.append(block);
  }

  if (model.media.length) {
    const block = el('div', 'lesson-loop-block');
    block.append(el('h3', 'lesson-loop-group-title', `Lesson media (${model.media.length})`));
    for (const item of model.media) block.append(renderMedia(item));
    root.append(block);
  }

  if (model.reviews.length) {
    const block = el('div', 'lesson-loop-block');
    block.append(el('h3', 'lesson-loop-group-title', `Review cards (${model.reviews.length})`));
    for (const item of model.reviews) block.append(renderReview(item, options.lesson, context));
    root.append(block);
  }

  if (model.projects.length) {
    const block = el('div', 'lesson-loop-block');
    block.append(el('h3', 'lesson-loop-group-title', 'Project milestones'));
    for (const project of model.projects) block.append(renderProject(project, options.lesson, context));
    root.append(block);
  }

  root.append(globalStatus);
  host.append(root);

  return {
    model,
    destroy() {
      while (cleanups.length) {
        const cleanup = cleanups.pop();
        try { cleanup(); } catch {}
      }
      root.remove();
    }
  };
}
