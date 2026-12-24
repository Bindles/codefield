// Trace Walkthrough player.
//
// Pauses on the canonical trace steps the editor already exposes. The learner
// can step, play, and edit at any beat; "Trace my edit" runs the instrumented
// source again and rebuilds the beats from the result.

import {createEditor} from './workspace-editor.js';
import {tokenizeJavaScript} from '../src/languages/javascript.js';
import {runProgram} from './languages.js';
import {traceFromPracticeLogs} from './practice-trace.js';
import {planWalkthrough, beatWindow} from './trace-walkthrough-model.js';
import {TRACE_DISCLOSURE_LEVELS, buildTraceDisclosure, buildTraceInspect, disclosureSummary} from './trace-disclosure-model.js';

function node(tag, className, text) {
  const item = document.createElement(tag);
  if (className) item.className = className;
  if (text !== undefined) item.textContent = text;
  return item;
}

function button(text, className, action) {
  const item = node('button', className, text);
  item.type = 'button';
  item.addEventListener('click', action);
  return item;
}

function stepEventLabel(beat) {
  if (beat.event === 'return') return beat.result === undefined ? 'return' : `returns ${beat.result}`;
  if (beat.event === 'condition') return beat.result === undefined ? 'conditional branch' : `condition is ${beat.result}`;
  return 'assignment';
}

export function mountTraceWalkthrough(host, {lesson, config, language = 'javascript'} = {}) {
  if (!host || !config || language !== 'javascript') return null;
  const originalCode = config.code;
  let editor = null;
  let plan = planWalkthrough(originalCode, [], {notes: config.notes});
  let index = 0;
  let timer = 0;
  let traceToken = 0;
  let disclosureLevel = 'now';

  host.replaceChildren();
  const root = node('section', 'tw');
  root.setAttribute('aria-label', `Trace walkthrough: ${config.title}`);

  const head = node('header', 'tw-head');
  const headCopy = node('div');
  headCopy.append(node('p', 'tw-kicker', 'TRACE WALKTHROUGH'), node('h2', 'tw-title', config.title));
  const status = node('span', 'tw-status', 'Preparing the trace…');
  head.append(headCopy, status);
  const intro = node('p', 'tw-intro', config.intro);

  const player = node('div', 'tw-player');
  player.tabIndex = 0;
  player.setAttribute('aria-label', 'Trace walkthrough steps: use Left and Right arrow keys to step');
  const narrative = node('div', 'tw-narrative');
  const controls = node('div', 'tw-controls');
  const prev = button('← Previous', 'tw-quiet', () => move(-1));
  const play = button('▶ Play', 'tw-play', () => togglePlay());
  const next = button('Next →', 'tw-quiet', () => move(1));
  const counter = node('span', 'tw-counter', '');
  controls.append(prev, play, next, counter);

  const stepTitle = node('p', 'tw-step-title', '');
  const stepNote = node('p', 'tw-step-note', '');
  const variables = node('div', 'tw-vars');
  const eventLine = node('p', 'tw-event', '');
  const levelControls = node('div', 'tw-levels');
  levelControls.setAttribute('role', 'group');
  levelControls.setAttribute('aria-label', 'Trace detail level');
  const levelButtons = new Map();
  for (const item of TRACE_DISCLOSURE_LEVELS) {
    const levelButton = button(item.label, 'tw-level', () => {
      if (disclosureLevel === item.id) return;
      disclosureLevel = item.id;
      renderBeat();
    });
    levelButton.title = item.description;
    levelButton.setAttribute('aria-pressed', item.id === disclosureLevel ? 'true' : 'false');
    levelButtons.set(item.id, levelButton);
    levelControls.append(levelButton);
  }
  const nowCard = node('div', 'tw-now');
  const statePanel = node('div', 'tw-state');
  const modelPanel = node('div', 'tw-model');
  const inspector = node('details', 'tw-inspect');
  const inspectSummary = node('summary', undefined, '◇ Inspect this step');
  const inspectBody = node('div', 'tw-inspect-body');
  inspector.append(inspectSummary, inspectBody);
  inspector.addEventListener('toggle', () => { if (inspector.open) renderInspect(); });
  const disclosureLive = node('p', 'tw-disclosure-summary', '');
  disclosureLive.setAttribute('aria-live', 'polite');
  disclosureLive.setAttribute('aria-atomic', 'true');
  narrative.append(controls, stepTitle, eventLine, levelControls, nowCard, inspector, stepNote, variables, statePanel, modelPanel, disclosureLive);

  const focus = node('div', 'tw-focus');
  const focusLabel = node('p', 'tw-focus-label', 'CODE AT THIS BEAT');
  const focusPre = node('pre', 'tw-code');
  focus.append(focusLabel, focusPre);
  player.append(narrative, focus);

  const edit = document.createElement('details');
  edit.className = 'tw-edit';
  edit.open = true;
  edit.append(node('summary', undefined, 'Edit at this beat — then trace your own code'));
  const editorHost = node('div', 'tw-editor-host');
  const actions = node('div', 'tw-actions');
  const run = button('Run code', 'tw-quiet', () => runCurrent());
  const retrace = button('Trace my edit', 'tw-primary', () => traceCode(editor?.getValue() || originalCode, true));
  const restore = button('Restore the walkthrough', 'tw-quiet', () => {
    editor?.setValue(originalCode);
    traceCode(originalCode, true);
  });
  actions.append(run, retrace, restore);
  const output = node('pre', 'tw-output');
  output.hidden = true;
  edit.append(editorHost, actions, output);

  root.append(head, intro, player, edit);
  host.append(root);

  function renderFocus(beat) {
    focusPre.replaceChildren();
    for (const row of beatWindow(beat, plan.lines, 3)) {
      const line = node('span', 'tw-code-line' + (row.active ? ' is-active' : ''));
      const number = node('i', 'tw-line-number', String(row.line));
      const code = node('code', undefined, row.text || ' ');
      line.append(number, code);
      focusPre.append(line);
    }
  }

  function disclosureScene(beat) {
    const previous = index > 0 ? plan.beats[index - 1] : null;
    return {
      activeLine: beat.line,
      source: plan.lines.join('\n'),
      codeLine: beat.code,
      event: beat.event,
      eventLabel: stepEventLabel(beat),
      note: beat.note,
      result: beat.result,
      variables: (beat.variables || []).map(item => ({name: item.name, value: item.value})),
      previousVariables: (previous?.variables || []).map(item => ({name: item.name, value: item.value})),
      trail: plan.beats
        .map((item, itemIndex) => {
          const earlier = itemIndex > 0 ? plan.beats[itemIndex - 1] : null;
          const before = new Map((earlier?.variables || []).map(variable => [variable.name, variable.value]));
          const changed = (item.variables || []).some(variable =>
            !before.has(variable.name) || before.get(variable.name) !== variable.value);
          return {
            index: itemIndex,
            line: item.line,
            event: item.event,
            changed,
            active: itemIndex === index
          };
        })
        .slice(Math.max(0, index - 4), index + 1),
      index,
      facts: [{label: 'Steps from', value: plan.source === 'trace' ? `${plan.stepCount} real trace steps` : 'code-only beats'}]
    };
  }

  function listBlock(title, rows) {
    const wrap = node('div', 'tw-block');
    wrap.append(node('h3', 'tw-block-title', title));
    if (!rows.length) {
      wrap.append(node('p', 'tw-block-empty', 'None recorded at this beat.'));
      return wrap;
    }
    const list = node('ul', 'tw-block-list');
    for (const row of rows) {
      const item = node('li');
      item.textContent = row;
      list.append(item);
    }
    wrap.append(list);
    return wrap;
  }

  function renderDisclosure(disclosure) {
    for (const [id, levelButton] of levelButtons) {
      levelButton.setAttribute('aria-pressed', id === disclosure.level ? 'true' : 'false');
    }
    nowCard.replaceChildren();
    nowCard.append(node('span', 'tw-now-label', 'NOW'));
    if (disclosure.now.keyValue) {
      nowCard.append(node('p', 'tw-now-key', `Key value: ${disclosure.now.keyValue}`));
    }
    if (disclosure.now.output) {
      nowCard.append(node('p', 'tw-now-output', `Output: ${disclosure.now.output}`));
    }
    if (!disclosure.now.keyValue && !disclosure.now.output) {
      nowCard.append(node('p', 'tw-now-empty', 'No value or output is shown at this beat.'));
    }

    variables.hidden = !disclosure.state;
    statePanel.hidden = !disclosure.state;
    statePanel.replaceChildren();
    if (disclosure.state) {
      statePanel.append(node('h3', 'tw-block-title', 'STATE'));
      const rows = [];
      for (const item of disclosure.state.diff) {
        rows.push(item.removed
          ? `${item.name} removed (was ${item.before})`
          : `${item.name}: ${item.before ? `${item.before} → ` : ''}${item.after}`);
      }
      statePanel.append(listBlock('Changes at this beat', rows));
      statePanel.append(listBlock(
        'Call stack',
        disclosure.state.callStack.map(frame => frame.line ? `${frame.name} · line ${frame.line}` : frame.name)
      ));
    }

    modelPanel.hidden = !disclosure.model;
    modelPanel.replaceChildren();
    if (disclosure.model) {
      modelPanel.append(node('h3', 'tw-block-title', 'MODEL'));
      modelPanel.append(listBlock(
        'Heap objects',
        disclosure.model.heap.map(item => `${item.id}${item.type ? ` (${item.type})` : ''}: ${item.value}${item.label ? ` · ${item.label}` : ''}`)
      ));
      modelPanel.append(listBlock(
        'References',
        disclosure.model.references.map(item => `${item.from}${item.to ? ` → ${item.to}` : ''}${item.label ? ` · ${item.label}` : ''}`)
      ));
      modelPanel.append(listBlock(
        'Timeline',
        disclosure.model.timeline.map(item => `Step ${item.index + 1} · line ${item.line || '?'} · ${item.event || 'line'}${item.changed ? ' · changed' : ''}${item.active ? ' · current' : ''}`)
      ));
      modelPanel.append(listBlock('Trace facts', disclosure.model.facts));
      if (disclosure.model.unknowns.length) {
        modelPanel.append(listBlock('Unknown values (not invented)', disclosure.model.unknowns));
      }
    }
    disclosureLive.textContent = disclosureSummary(disclosure);
  }

  function inspectField(label, block, field) {
    const wrap = node('div', 'tw-inspect-field' + (block.available ? '' : ' is-unavailable'));
    wrap.dataset.inspectField = field;
    wrap.append(node('span', 'tw-inspect-label', label), node('p', 'tw-inspect-text', block.message));
    return wrap;
  }

  function renderInspect() {
    const beat = plan.beats[index];
    if (!beat) {
      inspectBody.replaceChildren(node('p', 'tw-block-empty', 'No trace beat is available.'));
      return;
    }
    const inspect = buildTraceInspect({
      activeLine: beat.line,
      codeLine: beat.code,
      eventLabel: stepEventLabel(beat),
      variables: (beat.variables || []).map(item => ({name: item.name, value: item.value}))
    }, {
      hasPrevious: Boolean(beat.hasPreviousStep),
      previousVariables: (beat.previousVariables || []).map(item => ({name: item.name, value: item.value})),
      stack: beat.stack,
      output: beat.output
    });
    inspectBody.replaceChildren();
    inspectBody.append(node('p', 'tw-inspect-line', `Line ${inspect.activeLine} · ${inspect.event}`));
    if (inspect.values.length) {
      const values = node('dl', 'tw-inspect-values');
      for (const value of inspect.values) {
        const display = value.changed && value.previousAvailable ? `${value.previous} → ${value.value}` : value.value;
        values.append(node('dt', undefined, value.name), node('dd', value.changed && value.previousAvailable ? 'is-changed' : undefined, display));
      }
      inspectBody.append(values);
    } else {
      inspectBody.append(node('p', 'tw-block-empty', 'No values were recorded at this step.'));
    }
    inspectBody.append(
      inspectField('Previous value', inspect.previous, 'previous'),
      inspectField('Call stack', inspect.stack, 'stack'),
      inspectField('Output', inspect.output, 'output')
    );
  }

  function renderBeat() {
    const beat = plan.beats[index];
    if (!beat) {
      stepTitle.textContent = 'No beats yet';
      stepNote.textContent = 'Edit the code and choose Trace my edit.';
      stepNote.hidden = false;
      variables.replaceChildren();
      variables.hidden = true;
      statePanel.hidden = true;
      modelPanel.hidden = true;
      inspector.hidden = true;
      inspectBody.replaceChildren();
      nowCard.replaceChildren();
      disclosureLive.textContent = 'No trace beat is available.';
      root.dataset.step = '0';
      root.dataset.total = '0';
      for (const item of levelButtons.values()) item.setAttribute('aria-pressed', 'false');
      return;
    }
    inspector.hidden = false;
    root.dataset.step = String(index + 1);
    root.dataset.total = String(plan.beats.length);
    stepTitle.textContent = `Step ${index + 1} of ${plan.beats.length} · line ${beat.line}`;
    eventLine.textContent = stepEventLabel(beat);
    variables.replaceChildren();
    if (!beat.variables.length) {
      variables.append(node('span', 'tw-var tw-var--empty', 'No named values at this step'));
    } else {
      for (const item of beat.variables) {
        const chip = node('span', 'tw-var');
        chip.append(node('b', undefined, item.name), document.createTextNode(' = '), node('code', undefined, item.value));
        variables.append(chip);
      }
    }
    stepNote.textContent = beat.note || 'Read this line, predict what changes, then move to the next beat.';
    renderDisclosure(buildTraceDisclosure(disclosureScene(beat), disclosureLevel));
    counter.textContent = `${index + 1} / ${plan.beats.length}`;
    prev.disabled = index === 0;
    next.disabled = index >= plan.beats.length - 1;
    play.disabled = plan.beats.length < 2;
    renderFocus(beat);
    if (inspector.open) renderInspect();
  }

  player.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
    const target = event.target;
    if (target instanceof Element && target.closest('input, textarea, select, button, a, summary, [contenteditable="true"]')) return;
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      move(1);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      move(-1);
    }
  });

  function move(delta) {
    if (!plan.beats.length) return;
    index = Math.max(0, Math.min(plan.beats.length - 1, index + delta));
    if (timer) {
      clearInterval(timer);
      timer = 0;
      play.textContent = '▶ Play';
    }
    renderBeat();
  }

  function togglePlay() {
    if (timer) {
      clearInterval(timer);
      timer = 0;
      play.textContent = '▶ Play';
      return;
    }
    if (plan.beats.length < 2) return;
    if (index >= plan.beats.length - 1) index = 0;
    play.textContent = '❚❚ Pause';
    timer = setInterval(() => {
      if (index >= plan.beats.length - 1) {
        clearInterval(timer);
        timer = 0;
        play.textContent = '↻ Replay';
        return;
      }
      index += 1;
      renderBeat();
      play.textContent = '❚❚ Pause';
    }, 2600);
  }

  async function traceCode(code, resetIndex = false) {
    const token = ++traceToken;
    clearInterval(timer);
    timer = 0;
    play.textContent = '▶ Play';
    status.textContent = 'Tracing…';
    output.hidden = true;
    let trace = null;
    let failed = '';
    try {
      const {instrumentPracticeJavaScript} = await import('./trace.js');
      const instrumented = instrumentPracticeJavaScript(code, true);
      const result = await runProgram('javascript', instrumented.code);
      if (token !== traceToken || !host.isConnected) return;
      if (result.ok) {
        trace = traceFromPracticeLogs(String(result.output || '').split(/\r?\n/), 'javascript', code);
      } else {
        failed = result.error || 'The program failed.';
      }
    } catch (error) {
      failed = error.message;
    }
    if (token !== traceToken || !host.isConnected) return;
    plan = planWalkthrough(code, trace?.steps || [], {notes: config.notes});
    index = resetIndex ? 0 : Math.min(index, Math.max(0, plan.beats.length - 1));
    status.textContent = plan.source === 'trace'
      ? `${plan.beats.length} beats from ${plan.stepCount} real trace steps`
      : failed ? `Code-only beats · ${failed}` : 'Code-only beats · no trace steps were reported';
    renderBeat();
  }

  async function runCurrent() {
    if (!editor) return;
    run.disabled = true;
    output.hidden = false;
    output.textContent = 'Running…';
    const result = await runProgram('javascript', editor.getValue());
    run.disabled = false;
    output.textContent = result.ok
      ? [result.output, result.value !== undefined && result.value !== 'undefined' ? `⇒ ${result.value}` : ''].filter(Boolean).join('\n') || '(no output)'
      : `${result.error || 'The program failed.'}${result.output ? `\n${result.output}` : ''}`;
    status.textContent = 'Your run. Trace my edit shows this version step by step.';
  }

  editor = createEditor(editorHost, {
    language: 'javascript',
    surface: 'trace-walkthrough',
    value: originalCode,
    label: `${lesson?.title || config.title} trace walkthrough editor`,
    tokenize: tokenizeJavaScript,
    autoIndent: true,
    onChange: () => {
      output.hidden = true;
      status.textContent = 'Edited — trace this version to see its values.';
    }
  });

  renderBeat();
  traceCode(originalCode);
  return {
    get plan() { return plan; },
    destroy() {
      traceToken += 1;
      clearInterval(timer);
      editor?.destroy();
      host.replaceChildren();
    }
  };
}
