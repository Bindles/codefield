// Learn checkpoint replay.
//
// The comparison is deliberately driven by the canonical trace that
// recordExecution() returns. This module never parses probe output itself:
// buildSceneModel/sceneCaption supply the "what just happened" language, and
// the only splitting here is display formatting for the output comparison.

import {buildSceneModel, sceneCaption} from './execution-scene-model.js';

function node(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function normalizedLines(value) {
  const text = String(value ?? '').replace(/\r\n?/g, '\n').replace(/\n+$/, '');
  return text ? text.split('\n') : [];
}

function displayLines(value, max = 7) {
  const lines = normalizedLines(value);
  if (!lines.length) return ['(no output)'];
  if (lines.length <= max) return lines.map(line => line || '(blank line)');
  return [...lines.slice(0, max).map(line => line || '(blank line)'), `+${lines.length - max} more lines`];
}

function inline(value, limit = 120) {
  const text = String(value ?? '').replace(/\s+/g, ' ').trim();
  return text.length > limit ? text.slice(0, limit - 1) + '…' : text;
}

function readableOutput(value) {
  const lines = normalizedLines(value).filter(line => line.trim());
  if (lines.length <= 1) return inline(value);
  return lines.slice(0, 3).map(line => inline(line, 60)).join(' / ') + (lines.length > 3 ? ' / …' : '');
}

function expectation(expect = {}) {
  const kind = ['output', 'contains', 'regex', 'self'].includes(expect.kind) ? expect.kind : 'self';
  if (kind === 'output') {
    return {
      kind,
      lines: normalizedLines(expect.value),
      text: String(expect.value ?? ''),
      label: 'the expected output'
    };
  }
  if (kind === 'contains') {
    const values = Array.isArray(expect.values) ? expect.values.map(String) : [];
    return {
      kind,
      lines: values,
      text: values.join(' · '),
      label: 'output containing ' + (values.join(' and ') || 'the required values')
    };
  }
  if (kind === 'regex') {
    return {
      kind,
      lines: [],
      text: `/${expect.pattern || ''}/${expect.flags || ''}`,
      label: 'output matching ' + `/${expect.pattern || ''}/${expect.flags || ''}`
    };
  }
  return {kind, lines: [], text: '', label: 'your own review'};
}

function lastMeaningfulIndex(steps) {
  let index = Math.max(0, steps.length - 1);
  while (index > 0 && steps[index]?.event === 'end') index -= 1;
  return index;
}

function sceneFor(trace, source) {
  const steps = Array.isArray(trace?.steps) ? trace.steps : [];
  if (!steps.length) return null;
  return buildSceneModel({source, steps, index: lastMeaningfulIndex(steps)});
}

function modelSentence(model) {
  if (!model || model.empty) return '';
  const caption = String(sceneCaption(model) || '').trim();
  if (caption && !/^Run (?:started|finished)\.?$/i.test(caption) && !/^On line \d+/i.test(caption)) {
    return caption.endsWith('.') ? caption : caption + '.';
  }
  // Assignment stories still carry the named value that changed, even when a
  // newly-created binding has no previous snapshot to diff against.
  const story = String(model.story || '').replace(/^Line\s+\d+:\s*/i, '').trim();
  if (!story || /^(?:started solution|recording (?:started|ended)|no tracked value changed|line (?:begins|ended)|run (?:started|finished))/i.test(story)) return '';
  return story.endsWith('.') ? story : story + '.';
}

function narrativeScene(trace, source) {
  const steps = Array.isArray(trace?.steps) ? trace.steps : [];
  if (!steps.length) return null;
  const end = lastMeaningfulIndex(steps);
  for (let index = end; index >= 0; index -= 1) {
    const model = buildSceneModel({source, steps, index});
    if (modelSentence(model)) return model;
  }
  return sceneFor(trace, source);
}

function traceSentence(model) {
  return modelSentence(model);
}

function errorSentence(trace, error) {
  const detail = trace?.error || (typeof error === 'string' && error ? {message: error} : null);
  if (!detail) return '';
  const type = String(detail.type || '').trim();
  const message = String(detail.message || '').trim();
  const line = Number.isInteger(trace?.error?.line) ? trace.error.line : null;
  const where = line ? ` on line ${line}` : '';
  const sentence = type && message
    ? `The run stopped${where}: ${type}: ${message}`
    : message
      ? `The run stopped${where}: ${message}`
      : `The run stopped${where} before it finished.`;
  return /[.!?]$/.test(sentence) ? sentence : sentence + '.';
}

function captionFor({model, trace, error, expected, actual, passed}) {
  if (error) return errorSentence(trace, error);
  const happened = traceSentence(model);
  const printed = actual
    ? `The program printed ${readableOutput(actual)}.`
    : 'The program finished without printing anything.';
  if (passed === true) {
    const body = happened
      ? (/printed/i.test(happened) ? happened : `${happened} ${printed}`)
      : printed;
    return [body, expected.kind === 'self' ? 'The checkpoint ran.' : 'That matches the expected output.']
      .filter(Boolean).join(' ');
  }
  if (passed === false) {
    const wanted = expected.kind === 'output'
      ? (expected.lines.length ? expected.lines.map(line => inline(line, 70)).join(' / ') : '(no output)')
      : expected.label;
    const got = actual ? `the run printed ${readableOutput(actual)} instead` : 'it printed nothing';
    return [happened, `Expected ${wanted}; ${got}.`].filter(Boolean).join(' ');
  }
  return [happened || printed, 'Compare it with the goal in the prompt.'].filter(Boolean).join(' ');
}

function addCell(grid, className, text, row, label) {
  const cell = node('div', 'cpr-cell ' + className);
  cell.style.setProperty('--row', String(row));
  if (label) cell.setAttribute('aria-label', label);
  if (text === '') cell.classList.add('is-blank');
  cell.textContent = text || ' ';
  grid.append(cell);
  return cell;
}

export function mountCheckpointReplay(host) {
  if (!host) return null;
  host.replaceChildren();
  const root = node('section', 'cpr');
  root.hidden = true;
  root.setAttribute('aria-label', 'Checkpoint expected versus actual replay');

  const head = node('header', 'cpr-head');
  const headCopy = node('div', 'cpr-head-copy');
  const kicker = node('p', 'cpr-kicker', 'CHECKPOINT REPLAY');
  const title = node('strong', 'cpr-title', 'Expected vs actual');
  headCopy.append(kicker, title);
  const badges = node('div', 'cpr-badges');
  const milestoneBadge = node('span', 'cpr-milestone');
  const verdict = node('span', 'cpr-verdict', 'REVIEW');
  badges.append(milestoneBadge, verdict);
  head.append(headCopy, badges);

  const body = node('div', 'cpr-body');
  const grid = node('div', 'cpr-grid');
  const caption = node('p', 'cpr-caption');
  caption.setAttribute('aria-live', 'polite');
  const meta = node('div', 'cpr-meta');
  const inspect = node('details', 'lesson-trace');
  inspect.hidden = true;
  const inspectLabel = node('summary', '', '◇ Trace my checkpoint');
  const sceneHost = node('div', 'cpr-scene-host');
  inspect.append(inspectLabel, sceneHost);
  body.append(grid, caption, meta, inspect);
  let lastTrace = null;
  let scene = null;
  let opening = 0;
  function closeScene() {
    opening += 1;
    scene?.destroy();
    scene = null;
    sceneHost.replaceChildren();
  }
  inspect.ontoggle = async () => {
    if (!inspect.open) { closeScene(); return; }
    if (!lastTrace || scene) return;
    const request = ++opening;
    const status = node('p', '', 'Opening the checkpoint trace…');
    status.setAttribute('role', 'status');
    sceneHost.append(status);
    try {
      const {mountExecutionScene} = await import('./execution-scene.js');
      if (request !== opening || !inspect.isConnected || !inspect.open) return;
      status.remove();
      scene = mountExecutionScene(sceneHost, {title: 'Checkpoint trace', captions: true});
      scene.setTrace(lastTrace, {startAt: 0});
    } catch {
      if (request === opening) status.textContent = 'The trace could not open. Close it and try again.';
    }
  };

  root.append(head, body);
  host.append(root);

  function appendObserved(grid, model, actual, error) {
    const observed = node('div', 'cpr-generic-block cpr-single cpr-observed');
    observed.dataset.observedValues = 'true';
    observed.setAttribute('aria-label', 'Observed values from this run');
    observed.append(node('span', 'cpr-generic-label', 'OBSERVED VALUES'));
    const shownOutput = error || actual ? displayLines(error || actual).join('\n') : '(no output)';
    const output = node('pre', 'cpr-output');
    output.dataset.observedOutput = 'true';
    output.textContent = shownOutput;
    observed.append(output);
    const variables = Array.isArray(model?.variables) ? model.variables.filter(value => value && !value.missing) : [];
    const changed = variables.filter(value => value.changed).slice(0, 4);
    const rows = changed.length ? changed : variables.slice(-4);
    if (rows.length) {
      const list = node('div', 'cpr-observed-values');
      list.dataset.observedVariables = 'true';
      for (const value of rows) {
        list.append(node('span', 'cpr-meta-value', `${value.name} = ${value.display}`));
      }
      observed.append(list);
    }
    grid.append(observed);
  }

  function renderGrid(model, expected, actual, passed, error) {
    grid.replaceChildren();
    grid.className = 'cpr-grid';
    grid.append(
      node('span', 'cpr-heading', 'EXPECTED'),
      node('span', 'cpr-heading', 'ACTUAL')
    );

    if (expected.kind === 'output') {
      const rawExpected = expected.lines;
      const rawActual = normalizedLines(actual || error);
      const rows = Math.max(rawExpected.length, rawActual.length, 1);
      for (let index = 0; index < rows; index += 1) {
        const left = rawExpected[index];
        const right = rawActual[index];
        const match = rawExpected.length === 0 && rawActual.length === 0
          || (left !== undefined && right !== undefined && left === right);
        const leftText = left === undefined ? '—' : left || '(blank line)';
        const rightText = right === undefined ? '—' : right || '(blank line)';
        addCell(grid, 'cpr-value cpr-expected ' + (match ? 'is-match' : 'is-mismatch'), leftText, index, match ? 'Expected, matched' : 'Expected, differs');
        addCell(grid, 'cpr-value cpr-actual ' + (match ? 'is-match' : 'is-mismatch'), rightText, index, match ? 'Actual, matched' : 'Actual, differs');
      }
      const mismatches = rawExpected.filter((line, index) => line !== rawActual[index]).length
        + Math.max(0, rawActual.length - rawExpected.length);
      if (mismatches === 0) grid.classList.add('is-match');
      else grid.classList.add('is-mismatch');
      appendObserved(grid, model, actual, error);
      return;
    }

    if (expected.kind === 'contains') {
      const lineBox = node('div', 'cpr-fragments');
      for (const fragment of expected.lines) {
        const present = String(actual ?? '').includes(fragment);
        lineBox.append(node('span', 'cpr-fragment ' + (present ? 'is-match' : 'is-mismatch'), fragment));
      }
      const expectedBox = node('div', 'cpr-generic-block');
      expectedBox.append(node('span', 'cpr-generic-label', 'SHOULD INCLUDE'), lineBox);
      const actualBox = node('div', 'cpr-generic-block');
      actualBox.append(node('span', 'cpr-generic-label', error ? 'ERROR' : 'ACTUAL OUTPUT'), node('pre', 'cpr-output', displayLines(error || actual).join('\n')));
      grid.append(expectedBox, actualBox);
      grid.classList.add(passed ? 'is-match' : 'is-mismatch');
      appendObserved(grid, model, actual, error);
      return;
    }

    if (expected.kind === 'regex') {
      const expectedBox = node('div', 'cpr-generic-block');
      expectedBox.append(node('span', 'cpr-generic-label', 'EXPECTED PATTERN'), node('code', 'cpr-pattern', expected.text));
      const actualBox = node('div', 'cpr-generic-block');
      actualBox.append(node('span', 'cpr-generic-label', error ? 'ERROR' : 'ACTUAL OUTPUT'), node('pre', 'cpr-output', displayLines(error || actual).join('\n')));
      grid.append(expectedBox, actualBox);
      grid.classList.add(passed ? 'is-match' : 'is-mismatch');
      appendObserved(grid, model, actual, error);
      return;
    }

    const actualBox = node('div', 'cpr-generic-block cpr-single');
    actualBox.append(node('span', 'cpr-generic-label', error ? 'ERROR' : 'YOUR OUTPUT'), node('pre', 'cpr-output', displayLines(error || actual).join('\n')));
    grid.append(actualBox);
    grid.classList.add(error ? 'is-mismatch' : 'is-review');
    appendObserved(grid, model, actual, error);
  }

  function renderMeta(model) {
    meta.replaceChildren();
    if (model && !model.empty) {
      meta.append(node('span', 'cpr-meta-chip', `${model.total} traced steps`));
      meta.append(node('span', 'cpr-meta-chip', `line ${model.activeLine} · ${model.eventLabel}`));
      const changed = model.variables.filter(value => value.changed && !value.missing).slice(0, 2);
      for (const value of changed) {
        meta.append(node('span', 'cpr-meta-value', `${value.name} ${value.display}`));
      }
    } else if (model) {
      meta.append(node('span', 'cpr-meta-chip', 'No step trace for this run'));
    }
  }

  function show(result = {}) {
    closeScene();
    inspect.open = false;
    lastTrace = result.trace?.steps?.some(step => !['start', 'end'].includes(step.event)) ? result.trace : null;
    inspect.hidden = !lastTrace;
    const expected = expectation(result.expect || {});
    const error = result.error || '';
    const actual = String(result.output ?? '');
    const model = sceneFor(result.trace, result.source);
    const narrative = narrativeScene(result.trace, result.source);
    const traceError = result.trace?.error;
    const failed = Boolean(error || traceError);
    const state = failed ? 'error' : result.passed === true ? 'pass' : result.passed === false ? 'fail' : 'review';
    const milestone = result.milestone === 'first-pass' || result.milestone === 'recovered' ? result.milestone : '';

    root.hidden = false;
    root.className = 'cpr is-' + state + (milestone ? ' is-milestone' : '');
    root.dataset.state = state;
    if (milestone) root.dataset.milestone = milestone;
    else delete root.dataset.milestone;
    root.setAttribute('aria-label', `Checkpoint replay: ${state}. Expected versus actual output.`);
    verdict.textContent = state === 'pass' ? 'MATCH' : state === 'fail' ? 'DIFF' : state === 'error' ? 'ERROR' : 'REVIEW';
    milestoneBadge.textContent = milestone === 'first-pass' ? 'FIRST PASS' : milestone === 'recovered' ? 'BUG FIXED' : '';
    milestoneBadge.hidden = !milestone;
    title.textContent = milestone === 'first-pass'
      ? 'First pass'
      : milestone === 'recovered'
        ? 'Bug fixed'
        : 'Expected vs actual';
    caption.textContent = captionFor({model: narrative, trace: result.trace, error: error || traceError, expected, actual, passed: result.passed});
    renderGrid(model, expected, actual, result.passed, error || (traceError ? [traceError.type, traceError.message].filter(Boolean).join(': ') : ''));
    renderMeta(model);
    root.classList.remove('is-playing');
    // Restart the short entrance choreography for each new run.
    void root.offsetWidth;
    root.classList.add('is-playing');
  }

  function reset() {
    closeScene();
    inspect.open = false;
    lastTrace = null;
    inspect.hidden = true;
    root.hidden = true;
    root.className = 'cpr';
    delete root.dataset.state;
    delete root.dataset.milestone;
    grid.replaceChildren();
    caption.textContent = '';
    meta.replaceChildren();
    milestoneBadge.hidden = true;
  }

  function destroy() {
    closeScene();
    host.replaceChildren();
  }

  return {element: root, show, reset, destroy};
}
