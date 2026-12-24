// Prediction lock: commit a guess before seeing the answer or running the code.
//
// Pure functions own validation, comparison, and evidence shape. The mount
// helper renders a small accessible card, checks the answer locally, and writes
// one "predict" evidence event to the shared learner ledger. It never adds a
// second storage key and never blocks the lesson checkpoint.

import {conceptsForLesson, getConcept} from './learning-graph.js';
import {recordLearningEvidence} from './learning-evidence.js';
import {readLearnerState, writeLearnerState} from './learner-state.js';

export const PREDICTION_KINDS = Object.freeze(['choice', 'output', 'line']);
const KIND_SET = new Set(PREDICTION_KINDS);
const MAX_TEXT = 4000;

function cleanText(value, limit = MAX_TEXT) {
  return typeof value === 'string' ? value.replace(/\r\n?/g, '\n').trim().slice(0, limit) : '';
}

export function normalizePredictionText(value) {
  return String(value ?? '')
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map(line => line.replace(/[ \t]+$/g, ''))
    .join('\n')
    .trim();
}

function normalizeLineText(value) {
  return normalizePredictionText(value).replace(/\s+/g, ' ').toLowerCase();
}

function isoNow(value) {
  if (typeof value === 'string' && value.trim()) {
    const parsed = Date.parse(value);
    if (Number.isFinite(parsed)) return new Date(parsed).toISOString();
  }
  if (value instanceof Date && Number.isFinite(value.getTime())) return value.toISOString();
  if (typeof value === 'number' && Number.isFinite(value)) return new Date(value).toISOString();
  return new Date().toISOString();
}

function choiceIndexFromAnswer(raw, options) {
  if (Number.isInteger(raw) && raw >= 0 && raw < options.length) return raw;
  if (typeof raw === 'string') {
    const text = raw.trim();
    if (/^[A-Za-z]$/.test(text)) {
      const index = text.toUpperCase().charCodeAt(0) - 65;
      if (index >= 0 && index < options.length) return index;
    }
    if (/^\d+$/.test(text)) {
      const index = Number(text);
      if (Number.isInteger(index) && index >= 0 && index < options.length) return index;
    }
    const exact = options.indexOf(text);
    if (exact >= 0) return exact;
  }
  return -1;
}

function choiceIndexFromResponse(lock, response) {
  if (Number.isInteger(response) && response >= 0 && response < lock.options.length) return response;
  if (typeof response === 'string') {
    const text = response.trim();
    if (/^[A-Za-z]$/.test(text)) {
      const index = text.toUpperCase().charCodeAt(0) - 65;
      if (index >= 0 && index < lock.options.length) return index;
    }
    if (/^\d+$/.test(text)) {
      const index = Number(text);
      if (index >= 0 && index < lock.options.length) return index;
    }
    const exact = lock.options.indexOf(text);
    if (exact >= 0) return exact;
  }
  return -1;
}

function lineNumberFrom(raw) {
  if (Number.isInteger(raw) && raw > 0) return raw;
  if (typeof raw === 'string') {
    const match = raw.trim().match(/^(?:line\s*)?(\d+)$/i);
    if (match) {
      const number = Number(match[1]);
      if (Number.isInteger(number) && number > 0) return number;
    }
  }
  return -1;
}

/**
 * Validate one prediction config. Returns {ok, lock, issues}.
 * The lock object carries the answer for local checking, but the reveal flag
 * is false and predictionView() hides the answer until a commit or skip.
 */
export function createPredictionLock(config = {}) {
  const source = config && typeof config === 'object' ? config : {};
  const issues = [];
  const kind = typeof source.kind === 'string' ? source.kind.trim() : '';
  if (!KIND_SET.has(kind)) issues.push({path: 'kind', message: `must be one of ${PREDICTION_KINDS.join(', ')}`});

  const prompt = cleanText(source.prompt, 1000);
  if (!prompt) issues.push({path: 'prompt', message: 'is required'});

  const conceptId = cleanText(source.conceptId, 80);
  if (!conceptId) issues.push({path: 'conceptId', message: 'is required'});
  else if (!getConcept(conceptId)) issues.push({path: 'conceptId', message: `unknown concept "${conceptId}"`});

  const lessonId = cleanText(source.lessonId, 160);
  const explanation = cleanText(source.explanation, 2000);
  const input = typeof source.input === 'string' ? source.input.replace(/\r\n?/g, '\n').slice(0, MAX_TEXT) : '';
  const id = cleanText(source.id, 200) || `${lessonId || 'lesson'}::predict`;

  let options = [];
  let answer = null;
  let answerText = '';
  let answerType = 'text';

  if (kind === 'choice') {
    const rawOptions = Array.isArray(source.options) ? source.options : [];
    if (rawOptions.length < 2) issues.push({path: 'options', message: 'needs at least two options'});
    options = rawOptions.map((option, index) => {
      const text = cleanText(typeof option === 'string' ? option : String(option ?? ''), 500);
      if (!text) issues.push({path: `options[${index}]`, message: 'must be non-empty text'});
      return text;
    });
    const seen = new Set();
    options.forEach((option, index) => {
      if (option && seen.has(option)) issues.push({path: `options[${index}]`, message: `duplicates option "${option}"`});
      seen.add(option);
    });
    const index = choiceIndexFromAnswer(source.answer, options);
    if (index < 0) issues.push({path: 'answer', message: 'must be a valid zero-based option index or letter'});
    else {
      answer = index;
      answerText = options[index] || '';
    }
  } else if (kind === 'output') {
    const raw = source.answer;
    answerText = raw === undefined || raw === null || typeof raw === 'object' ? '' : normalizePredictionText(raw);
    if (!answerText) issues.push({path: 'answer', message: 'must be a non-empty output value'});
    answer = answerText;
  } else if (kind === 'line') {
    const raw = source.answer;
    const lineNumber = lineNumberFrom(raw);
    if (lineNumber > 0) {
      answer = lineNumber;
      answerText = `Line ${lineNumber}`;
      answerType = 'line-number';
    } else {
      answerText = cleanText(typeof raw === 'string' ? raw : '', 500);
      if (!answerText) issues.push({path: 'answer', message: 'must be a 1-based line number or line text'});
      answer = normalizeLineText(answerText);
      answerType = 'line-text';
    }
  }

  if (issues.length) return {ok: false, lock: null, issues};
  return {
    ok: true,
    lock: {
      id,
      lessonId,
      conceptId,
      prompt,
      kind,
      options,
      answer,
      answerText,
      answerType,
      explanation,
      input,
      status: 'open',
      response: '',
      committedAt: '',
      delta: '',
      revealed: false
    },
    issues: []
  };
}

function validLock(lock) {
  return lock && typeof lock === 'object' && KIND_SET.has(lock.kind) && lock.status !== undefined;
}

function optionsForNow(third) {
  if (third && typeof third === 'object') return {now: third.now};
  return {now: third};
}

function isCorrect(lock, response) {
  if (lock.kind === 'choice') return choiceIndexFromResponse(lock, response) === lock.answer;
  if (lock.kind === 'output') return normalizePredictionText(response) === lock.answer;
  if (lock.answerType === 'line-number') return lineNumberFrom(response) === lock.answer;
  return normalizeLineText(response) === lock.answer;
}

function responseText(lock, response) {
  if (lock.kind === 'choice') {
    const index = choiceIndexFromResponse(lock, response);
    return index >= 0 ? lock.options[index] : normalizePredictionText(response);
  }
  return normalizePredictionText(response);
}

/**
 * Commit a response. Empty input does not commit and returns an open lock with
 * a short prompt. A committed lock keeps the same result on repeat calls.
 */
export function commitPrediction(lock, response, third = {}) {
  if (!validLock(lock)) return lock;
  const {now} = optionsForNow(third);
  if (lock.status !== 'open') return {...lock};
  const raw = response === undefined || response === null ? '' : response;
  const text = typeof raw === 'string' ? normalizePredictionText(raw) : raw;
  if ((typeof text === 'string' && !text) || (lock.kind === 'choice' && choiceIndexFromResponse(lock, text) < 0)) {
    return {...lock, status: 'open', delta: lock.kind === 'choice' ? 'Choose one option before locking your prediction.' : 'Type a prediction before locking it.'};
  }
  const correct = isCorrect(lock, text);
  return {
    ...lock,
    status: correct ? 'correct' : 'incorrect',
    response: responseText(lock, text),
    committedAt: isoNow(now),
    delta: correct
      ? 'Prediction matched. Run or step the code to confirm it.'
      : 'Not quite. Reveal the answer, then explain the difference in one line.',
    revealed: false
  };
}

/** "Show me" or "I don't know": skip without a guess and show the answer. */
export function skipPrediction(lock, now) {
  if (!validLock(lock)) return lock;
  if (lock.status !== 'open') return {...lock};
  return {
    ...lock,
    status: 'skipped',
    response: '',
    committedAt: isoNow(now),
    delta: 'No prediction locked. Reveal the answer, then explain it in your own words.',
    revealed: false
  };
}

/** Reveal the stored answer only after a commit or skip. */
export function revealPrediction(lock) {
  if (!validLock(lock)) return lock;
  if (lock.status === 'open') {
    return {...lock, revealed: false, delta: 'Lock a prediction or choose Show me before revealing the answer.'};
  }
  return {...lock, revealed: true};
}

/** Safe, render-ready view. It hides the answer and explanation until reveal. */
export function predictionView(lock) {
  if (!validLock(lock)) {
    return {id: '', prompt: '', kind: 'choice', options: [], input: '', status: 'open', committed: false, revealed: false, response: '', answerText: '', explanation: '', delta: ''};
  }
  const committed = lock.status !== 'open';
  const revealed = committed && Boolean(lock.revealed);
  return {
    id: lock.id,
    prompt: lock.prompt || '',
    kind: lock.kind,
    options: lock.kind === 'choice' && Array.isArray(lock.options) ? [...lock.options] : [],
    input: lock.input || '',
    status: lock.status,
    committed,
    revealed,
    response: committed ? String(lock.response || '') : '',
    answerText: revealed ? String(lock.answerText || '') : '',
    explanation: revealed ? String(lock.explanation || '') : '',
    delta: String(lock.delta || '')
  };
}

/** Ledger event for a committed or skipped prediction; null while open. */
export function predictionEvidence(lock) {
  if (!validLock(lock) || lock.status === 'open') return null;
  if (!lock.conceptId || !lock.id) return null;
  const result = lock.status === 'correct' ? 'pass' : lock.status === 'incorrect' ? 'fail' : lock.status === 'skipped' ? 'partial' : '';
  if (!result) return null;
  const detail = result === 'pass'
    ? 'Prediction matched before reveal.'
    : result === 'fail'
      ? 'Prediction differed from the expected answer before reveal.'
      : 'Chose Show me before locking a prediction.';
  // Include the commit time so a later retry of the same prediction is a new
  // evidence event. A repeated click on one committed lock keeps the same
  // committedAt, so the ledger still dedupes it.
  const stamp = cleanText(lock.committedAt, 40);
  return {
    conceptId: lock.conceptId,
    level: 'predict',
    result,
    source: 'lesson',
    sourceId: stamp ? `${lock.id}@${stamp}` : lock.id,
    detail
  };
}

/** Choose the lesson's explicit prediction first, then a quiz-style fallback. */
export function predictionForLesson(lesson) {
  if (!lesson || typeof lesson !== 'object' || !lesson.id) return null;
  if (lesson.prediction !== undefined && lesson.prediction !== null) {
    if (typeof lesson.prediction !== 'object') return null;
    const explicit = createPredictionLock({lessonId: lesson.id, ...lesson.prediction});
    return explicit.ok ? explicit.lock : null;
  }
  const conceptId = cleanText(lesson.conceptId, 80) || conceptsForLesson(lesson.id)[0]?.id || '';
  if (!conceptId) return null;
  const sections = Array.isArray(lesson.sections) ? lesson.sections : [];
  for (const [index, section] of sections.entries()) {
    if (!section || section.type !== 'quiz' || !Array.isArray(section.options) || section.options.length < 2) continue;
    if (!/^(what|which|how many)\b[\s\S]*\b(print|output|return|result)/i.test(String(section.question || ''))) continue;
    const fallback = createPredictionLock({
      id: `${lesson.id}::quiz-${index}`,
      lessonId: lesson.id,
      conceptId,
      prompt: section.question,
      kind: 'choice',
      options: section.options,
      answer: section.answer,
      explanation: section.explain || ''
    });
    if (fallback.ok) return fallback.lock;
  }
  return null;
}

let mountCount = 0;

function el(tag, className, text) {
  const item = document.createElement(tag);
  if (className) item.className = className;
  if (text !== undefined) item.textContent = text;
  return item;
}

function safeName(value) {
  return String(value || 'prediction').replace(/[^A-Za-z0-9_-]/g, '-').slice(0, 80) || 'prediction';
}

function writeEvidence(storage, lock, options) {
  const evidence = predictionEvidence(lock);
  if (!evidence) return null;
  let recorded = null;
  if (storage) {
    try {
      const state = readLearnerState(storage);
      recorded = recordLearningEvidence(state, evidence, {now: lock.committedAt || isoNow(options.now)});
      if (recorded.applied) writeLearnerState(storage, recorded.state, {now: lock.committedAt || isoNow(options.now)});
    } catch {
      recorded = null;
    }
  }
  try { options.onEvidence?.(evidence, recorded); } catch {}
  return evidence;
}

/**
 * Mount the prediction card. Options: {lock, storage, onEvidence, now}.
 * Returns {lock, destroy}; the current lock is exposed as a getter.
 */
export function mountPredictionLock(host, options = {}) {
  if (!host || typeof document === 'undefined' || !validLock(options.lock)) return null;
  const instance = ++mountCount;
  const radioName = `prediction-${instance}-${safeName(options.lock.id)}`;
  let lock = options.lock;
  let draft = {value: '', choice: -1};

  function readResponse() {
    if (lock.kind === 'choice') {
      const selected = host.querySelector?.(`input[name="${radioName}"]:checked`);
      if (selected) return Number(selected.value);
      return draft.choice >= 0 ? draft.choice : '';
    }
    const input = host.querySelector?.('.prediction-input-field');
    return input ? input.value : draft.value;
  }

  function persist() {
    return writeEvidence(options.storage, lock, options);
  }

  function apply(next, {record = false} = {}) {
    if (!validLock(next)) return;
    const wasOpen = lock.status === 'open';
    lock = next;
    if (record && wasOpen && lock.status !== 'open') {
      draft = {value: '', choice: -1};
      persist();
    }
    render();
  }

  function render() {
    host.replaceChildren();
    const view = predictionView(lock);
    const section = el('section', `prediction-lock is-${view.status}`);
    section.setAttribute('aria-label', 'Prediction before you run');
    section.setAttribute('data-prediction-status', view.status);
    section.setAttribute('data-prediction-id', view.id);
    section.setAttribute('data-prediction-kind', view.kind);

    const head = el('div', 'prediction-head');
    head.append(el('p', 'prediction-kicker', 'PREDICT'), el('h3', 'prediction-prompt', view.prompt));
    section.append(head);
    if (view.input) {
      const pre = el('pre', 'prediction-code');
      pre.append(el('code', undefined, view.input));
      section.append(pre);
    }

    let field = null;
    let selectedChoice = draft.choice;
    if (view.committed && view.kind === 'choice') {
      selectedChoice = view.options.indexOf(view.response);
    }
    if (view.kind === 'choice') {
      const set = el('fieldset', 'prediction-options');
      const legend = el('legend', 'prediction-legend', 'Choose your prediction');
      set.append(legend);
      view.options.forEach((option, index) => {
        const label = el('label', 'prediction-option');
        const input = document.createElement('input');
        input.type = 'radio';
        input.name = radioName;
        input.value = String(index);
        input.disabled = view.committed;
        input.checked = index === selectedChoice;
        input.addEventListener('change', () => {
          if (input.checked) draft.choice = index;
        });
        const letter = el('b', undefined, String.fromCharCode(65 + index));
        const text = el('span', undefined, option);
        label.append(input, letter, text);
        if (view.revealed) {
          if (index === lock.answer) label.classList.add('is-correct');
          else if (index === selectedChoice) label.classList.add('is-wrong');
        }
        set.append(label);
      });
      section.append(set);
    } else {
      const fieldWrap = el('label', 'prediction-field');
      fieldWrap.append(el('span', undefined, view.kind === 'line' ? 'Which line runs or changes first? (line number or text)' : 'Your prediction'));
      const input = document.createElement('input');
      input.type = 'text';
      input.className = 'prediction-input-field';
      input.autocomplete = 'off';
      input.spellcheck = false;
      input.disabled = view.committed;
      input.placeholder = view.kind === 'line' ? 'For example: 3 or total = total + nums[i]' : 'Type what you expect before running';
      input.value = view.committed ? view.response : draft.value;
      input.setAttribute('aria-label', view.kind === 'line' ? 'Predicted line' : 'Predicted output');
      input.addEventListener('input', () => { draft.value = input.value; });
      input.addEventListener('keydown', event => {
        if (event.key === 'Enter' && !view.committed) {
          event.preventDefault();
          apply(commitPrediction(lock, input.value, {now: options.now}), {record: true});
        }
      });
      field = input;
      fieldWrap.append(input);
      section.append(fieldWrap);
    }

    const feedback = el('p', 'prediction-feedback', view.delta || 'Lock your prediction first. You can also choose Show me to see the answer.');
    feedback.setAttribute('role', 'status');
    feedback.setAttribute('aria-live', 'polite');
    section.append(feedback);

    const actions = el('div', 'prediction-actions');
    if (!view.committed) {
      const lockButton = el('button', 'prediction-primary', 'Lock prediction');
      lockButton.type = 'button';
      lockButton.addEventListener('click', () => {
        apply(commitPrediction(lock, readResponse(), {now: options.now}), {record: true});
      });
      const showButton = el('button', 'prediction-secondary', 'Show me');
      showButton.type = 'button';
      showButton.addEventListener('click', () => {
        apply(skipPrediction(lock, options.now), {record: true});
      });
      actions.append(lockButton, showButton);
    } else if (!view.revealed) {
      const revealButton = el('button', 'prediction-primary', 'Reveal answer');
      revealButton.type = 'button';
      revealButton.addEventListener('click', () => apply(revealPrediction(lock)));
      actions.append(revealButton);
    } else {
      actions.append(el('span', 'prediction-status-text', view.status === 'correct' ? '✓ Prediction matched' : view.status === 'skipped' ? 'Answer revealed' : 'Answer revealed · compare and explain'));
    }
    section.append(actions);

    if (view.revealed) {
      const answer = el('div', 'prediction-answer');
      answer.append(el('p', 'prediction-answer-label', 'Answer'), el('p', 'prediction-answer-text', view.answerText));
      if (view.explanation) answer.append(el('p', 'prediction-explanation', view.explanation));
      section.append(answer);
    }
    host.append(section);
    if (field && !view.committed) field.focus?.({preventScroll: true});
  }

  render();
  return {
    get lock() { return lock; },
    destroy() { host.replaceChildren(); }
  };
}
