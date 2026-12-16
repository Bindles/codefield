// Cross-surface Study Board.
//
// Reuses the Script Board formula: a library of typed behaviours, a sorted
// sequence, a live inspector, and a generated readout. Here the "scene" is a
// study ritual, so the same interaction helps a learner compose a deliberate
// session around a lesson, tutorial or skill path.

import {
  MAX_STUDY_STEPS,
  STUDY_MOVES,
  addStudyStep,
  createStudyBoard,
  effortLabel,
  effortOptionsFor,
  firstPendingStep,
  loadStudyBoard,
  movePromptFor,
  moveStudyStep,
  removeStudyStep,
  saveStudyBoard,
  studyBoardKey,
  studyBoardSummary,
  studyMoveById,
  studyScript,
  toggleStudyStep,
  updateStudyStep
} from './learning-board-model.js';
import {copyText} from './clipboard.js';
import {downloadText} from './download.js';

let boardSequence = 0;

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function button(text, className, action) {
  const node = element('button', className, text);
  node.type = 'button';
  node.addEventListener('click', action);
  return node;
}

function clock(seconds) {
  const safe = Math.max(0, Math.round(Number(seconds) || 0));
  return `${String(Math.floor(safe / 60)).padStart(2, '0')}:${String(safe % 60).padStart(2, '0')}`;
}

function slug(value) {
  return String(value || 'study-ritual')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'study-ritual';
}

function safeHref(value) {
  const href = String(value || '').trim();
  return /^(?:#|\.{0,2}\/|https?:\/\/)/i.test(href) ? href : '';
}

function surfaceLabel(surface) {
  if (surface === 'path') return 'PATH BOARD';
  if (surface === 'tutorial') return 'TUTORIAL BOARD';
  return 'LESSON BOARD';
}

/**
 * Mount a Study Board inside any page surface.
 *
 * options:
 *   key       stable storage key (path id, lesson id + language, ...)
 *   surface   lesson | tutorial | path
 *   context   {title, kind, track, language, objective, stage, actionHref,
 *              actionLabel}
 */
export function mountStudyBoard(host, options = {}) {
  if (!host) return null;
  boardSequence += 1;
  const boardId = `study-board-${boardSequence}`;
  const titleId = `${boardId}-title`;
  const shelfId = `${boardId}-shelf`;
  const surface = ['lesson', 'tutorial', 'path'].includes(options.surface) ? options.surface : 'lesson';
  const context = {
    ...(options.context || {}),
    surface,
    kind: options.context?.kind || (surface === 'path' ? 'Skill path' : surface === 'tutorial' ? 'Tutorial' : 'Lesson')
  };
  const storage = (() => {
    try { return window.localStorage; } catch { return null; }
  })();
  const key = options.key || studyBoardKey({surface, id: context.title, language: context.language});
  let board = loadStudyBoard(storage, key) || createStudyBoard({
    key,
    surface,
    title: context.title || 'Study ritual'
  });
  if (!board.key) board.key = key;
  if (context.title) board.title = context.title;

  let saveTimer = 0;
  let announcementTimer = 0;
  let resetTimer = 0;
  let resetArmed = false;
  let dragPayload = null;
  let suppressShelfClick = false;
  const expanded = new Set();

  host.replaceChildren();
  const root = element('section', 'study-board');
  root.id = boardId;
  root.setAttribute('aria-labelledby', titleId);
  root.style.setProperty('--study-surface-accent', surface === 'path' ? '#ffd28a' : surface === 'tutorial' ? '#b7a7ff' : '#8bffda');
  host.append(root);

  const hero = element('header', 'study-hero');
  const intro = element('div', 'study-hero-copy');
  const eyebrow = element('p', 'study-eyebrow');
  const pulse = element('span', 'study-pulse');
  pulse.setAttribute('aria-hidden', 'true');
  eyebrow.append(pulse, document.createTextNode(`${surfaceLabel(surface)} · SCRIPT FORMULA`));
  const heading = element('h2', undefined, 'Make the idea stick, ');
  heading.id = titleId;
  const headingAccent = element('span', undefined, 'move by move.');
  heading.append(headingAccent);
  const subtitle = element('p', 'study-subtitle', 'Pick up a move, drop it into the ritual, and tune it. The script on the right rewrites itself as you shape the session.');
  const contextBadge = element('div', 'study-context-badge');
  const contextKind = element('span', 'study-context-kind', context.kind);
  const contextName = element('strong', undefined, context.title || 'This idea');
  contextBadge.append(contextKind, contextName);
  const contextMetaText = [context.track, context.language].filter(Boolean).join(' · ');
  if (contextMetaText) contextBadge.append(element('small', undefined, contextMetaText));
  intro.append(eyebrow, heading, subtitle, contextBadge);

  const heroActions = element('div', 'study-hero-actions');
  const saveStatus = element('span', 'study-save-status', storage ? 'Saved in this browser' : 'Storage unavailable');
  const resetButton = button('Reset', 'study-quiet-button', resetBoard);
  const startButton = button('▶ Start ritual', 'study-primary-button', startRitual);
  heroActions.append(saveStatus, resetButton, startButton);
  hero.append(intro, heroActions);

  const layout = element('div', 'study-layout');

  const shelf = element('aside', 'study-panel study-shelf');
  shelf.id = shelfId;
  const shelfHead = element('div', 'study-panel-head');
  shelfHead.append(element('span', undefined, 'MOVE LIBRARY'), element('span', 'study-count', '6'));
  const shelfHint = element('p', 'study-panel-hint', 'Drag a move across, or tap to attach it. Add a move twice when you want two passes.');
  const shelfList = element('div', 'study-shelf-list');
  shelfList.setAttribute('role', 'list');
  const shelfFoot = element('p', 'study-shelf-foot', 'Same formula as Script Board: typed behaviours, live values, one generated script.');
  shelf.append(shelfHead, shelfHint, shelfList, shelfFoot);

  const sequence = element('div', 'study-panel study-sequence');
  const sequenceHead = element('div', 'study-panel-head');
  const sequenceHeadCount = element('span', 'study-count');
  sequenceHead.append(element('span', undefined, 'YOUR RITUAL'), sequenceHeadCount);
  const track = element('div', 'study-track');
  track.setAttribute('role', 'list');
  track.setAttribute('aria-label', 'Study ritual order');
  track.setAttribute('aria-describedby', `${boardId}-status`);
  const empty = element('div', 'study-empty');
  const emptyGlyph = element('span', 'study-empty-glyph', '✦');
  emptyGlyph.setAttribute('aria-hidden', 'true');
  const emptyTitle = element('strong', undefined, 'Your ritual is a blank canvas.');
  const emptyCopy = element('p', undefined, 'Attach a move from the library. Start with Orient, then follow the idea into a worked example.');
  const emptyAction = button('+ Add Orient', 'study-inline-button', () => addMove('orient'));
  empty.append(emptyGlyph, emptyTitle, emptyCopy, emptyAction);
  const status = element('p', 'study-status');
  status.id = `${boardId}-status`;
  status.setAttribute('role', 'status');
  status.setAttribute('aria-live', 'polite');
  const dragHint = element('p', 'study-drag-hint', 'Drag the grip to reorder. Up and down arrows work everywhere.');
  sequence.append(sequenceHead, track, empty, status, dragHint);

  const readout = element('aside', 'study-panel study-readout');
  const readoutHead = element('div', 'study-panel-head');
  const readoutLabel = element('span', 'study-live-label');
  const readoutDot = element('i');
  readoutDot.setAttribute('aria-hidden', 'true');
  readoutLabel.append(readoutDot, document.createTextNode('LIVE SCRIPT'));
  const totalBadge = element('span', 'study-count');
  readoutHead.append(readoutLabel, totalBadge);
  const formula = element('div', 'study-formula');
  formula.setAttribute('aria-label', 'Ritual formula');
  const totalMinutes = element('div', 'study-total');
  const totalNumber = element('strong');
  const totalCopy = element('span', undefined, 'minutes');
  totalMinutes.append(totalNumber, totalCopy);
  const progressRow = element('div', 'study-progress-row');
  const progressCopy = element('span');
  const progressMeta = element('span');
  progressRow.append(progressCopy, progressMeta);
  const meter = element('div', 'study-meter');
  const meterFill = element('span');
  meter.setAttribute('role', 'progressbar');
  meter.setAttribute('aria-label', 'Ritual completion');
  meter.setAttribute('aria-valuemin', '0');
  meter.setAttribute('aria-valuemax', '100');
  meter.append(meterFill);
  const scriptLines = element('div', 'study-script-lines');
  scriptLines.setAttribute('aria-label', 'Generated study script');
  const readoutActions = element('div', 'study-readout-actions');
  const copyButton = button('Copy script', 'study-small-button', copyScript);
  const downloadButton = button('Save .md', 'study-small-button', downloadScript);
  readoutActions.append(copyButton, downloadButton);
  const actionLink = element('a', 'study-action-link');
  actionLink.hidden = true;
  readout.append(readoutHead, formula, totalMinutes, progressRow, meter, scriptLines, readoutActions, actionLink);

  layout.append(shelf, sequence, readout);
  root.append(hero, layout);

  // Guided session dialog lives inside the board so it is removed with the page
  // context, while still using the browser top layer via showModal().
  const dialog = document.createElement('dialog');
  dialog.className = 'study-session';
  dialog.setAttribute('aria-labelledby', `${boardId}-session-title`);
  dialog.innerHTML = `
    <div class="study-session-shell">
      <header class="study-session-top">
        <div><p class="study-session-kicker">GUIDED RITUAL</p><p class="study-session-context"></p></div>
        <button type="button" class="study-session-close" aria-label="Close guided ritual">×</button>
      </header>
      <div class="study-session-content"></div>
    </div>`;
  root.append(dialog);
  const sessionContent = dialog.querySelector('.study-session-content');
  const sessionContext = dialog.querySelector('.study-session-context');
  const sessionClose = dialog.querySelector('.study-session-close');
  sessionContext.textContent = context.title || 'Study ritual';

  let sessionIndex = 0;
  let sessionFinished = false;
  let sessionTimer = 0;
  let sessionEndsAt = 0;
  let sessionRemaining = 0;
  let sessionSeconds = 0;
  let sessionTimerNode = null;
  let sessionTimerFill = null;

  function releaseTimer() {
    clearInterval(sessionTimer);
    sessionTimer = 0;
  }

  function updateTimer() {
    if (!root.isConnected) {
      releaseTimer();
      return;
    }
    sessionRemaining = Math.max(0, Math.ceil((sessionEndsAt - Date.now()) / 1000));
    if (sessionTimerNode) sessionTimerNode.textContent = clock(sessionRemaining);
    if (sessionTimerFill) {
      const ratio = sessionSeconds ? Math.max(0, Math.min(1, sessionRemaining / sessionSeconds)) : 0;
      sessionTimerFill.style.width = `${Math.round(ratio * 100)}%`;
    }
    dialog.classList.toggle('is-out-of-time', sessionRemaining === 0);
  }

  function startTimer(minutes) {
    releaseTimer();
    sessionSeconds = Math.max(1, Number(minutes) || 5) * 60;
    sessionRemaining = sessionSeconds;
    sessionEndsAt = Date.now() + sessionSeconds * 1000;
    if (sessionTimerNode) sessionTimerNode.textContent = clock(sessionRemaining);
    if (sessionTimerFill) sessionTimerFill.style.width = '100%';
    dialog.classList.remove('is-out-of-time');
    updateTimer();
    sessionTimer = setInterval(updateTimer, 250);
  }

  function announce(text) {
    status.textContent = text;
    clearTimeout(announcementTimer);
    announcementTimer = setTimeout(() => {
      status.textContent = '';
    }, 3600);
  }

  function persistNow() {
    clearTimeout(saveTimer);
    const ok = saveStudyBoard(storage, board);
    saveStatus.textContent = ok ? 'Saved in this browser' : 'Could not save locally';
    saveStatus.dataset.tone = ok ? '' : 'warn';
  }

  function queueSave() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(persistNow, 160);
  }

  function renderShelf() {
    shelfList.replaceChildren();
    for (const move of STUDY_MOVES) {
      const count = board.steps.filter(step => step.moveId === move.id).length;
      const item = element('div', 'study-move');
      item.setAttribute('role', 'listitem');
      const moveButton = button('', 'study-move-button', () => {
        if (suppressShelfClick) return;
        addMove(move.id);
      });
      moveButton.draggable = true;
      moveButton.dataset.moveId = move.id;
      moveButton.title = `Add ${move.name} to the ritual`;
      moveButton.style.setProperty('--move-accent', move.accent);
      const glyph = element('span', 'study-move-glyph', move.glyph);
      const copy = element('span', 'study-move-copy');
      copy.append(element('strong', undefined, move.name), element('small', undefined, move.blurb));
      const countBadge = element('span', 'study-move-count', count ? `×${count}` : '+');
      countBadge.setAttribute('aria-hidden', 'true');
      moveButton.append(glyph, copy, countBadge);
      moveButton.setAttribute('aria-label', `${move.name}: ${move.blurb} ${count ? `Already in the ritual ${count} time${count === 1 ? '' : 's'}.` : 'Add to ritual.'}`);
      moveButton.addEventListener('dragstart', event => {
        dragPayload = {type: 'move', moveId: move.id};
        moveButton.classList.add('is-dragging');
        event.dataTransfer.effectAllowed = 'copy';
        event.dataTransfer.setData('text/plain', `study-move:${move.id}`);
        try {
          event.dataTransfer.setData('application/x-codefield-study', JSON.stringify(dragPayload));
        } catch {}
        suppressShelfClick = true;
        setTimeout(() => {
          suppressShelfClick = false;
          moveButton.classList.remove('is-dragging');
        }, 0);
      });
      moveButton.addEventListener('dragend', () => {
        moveButton.classList.remove('is-dragging');
        clearDropMarks();
        dragPayload = null;
      });
      item.append(moveButton);
      shelfList.append(item);
    }
  }

  function addMove(moveId, at) {
    const step = addStudyStep(board, moveId, at);
    if (!step) {
      announce(board.steps.length >= MAX_STUDY_STEPS
        ? `A ritual holds up to ${MAX_STUDY_STEPS} moves. Remove one to keep going.`
        : 'That move could not be added.');
      return;
    }
    const move = studyMoveById(step.moveId);
    persistNow();
    renderTrack(step.id);
    renderReadout();
    renderShelf();
    announce(`${move.name} attached. Tune it or keep building.`);
  }

  function focusCard(id) {
    requestAnimationFrame(() => {
      track.querySelector(`.study-step[data-step-id="${CSS.escape(id)}"]`)?.focus({preventScroll: true});
    });
  }

  function renderTrack(focusId) {
    track.replaceChildren();
    const summary = studyBoardSummary(board);
    sequenceHeadCount.textContent = `${summary.count} / ${MAX_STUDY_STEPS}`;
    empty.hidden = summary.count > 0;
    track.hidden = summary.count === 0;
    for (const [index, step] of board.steps.entries()) {
      const move = studyMoveById(step.moveId);
      if (!move) continue;
      const prompt = movePromptFor(step, context);
      const card = element('article', 'study-step' + (step.done ? ' is-done' : ''));
      card.dataset.stepId = step.id;
      card.tabIndex = 0;
      card.style.setProperty('--move-accent', move.accent);
      card.style.setProperty('--step-index', String(index));
      card.setAttribute('role', 'listitem');
      card.setAttribute('aria-label', `${move.name}, ${step.minutes} minutes, ${effortLabel(step.effort)}. ${prompt}`);
      card.setAttribute('aria-posinset', String(index + 1));
      card.setAttribute('aria-setsize', String(board.steps.length));

      const rail = element('div', 'study-step-rail');
      const indexBadge = element('span', 'study-step-index', String(index + 1).padStart(2, '0'));
      const accentDot = element('span', 'study-step-dot');
      accentDot.setAttribute('aria-hidden', 'true');
      rail.append(indexBadge, accentDot);

      const body = element('div', 'study-step-body');
      const head = element('div', 'study-step-head');
      const glyph = element('span', 'study-step-glyph', move.glyph);
      const headingWrap = element('div', 'study-step-heading');
      const name = element('strong', undefined, move.name);
      const meta = element('small', 'study-step-meta');
      headingWrap.append(name, meta);
      const controls = element('div', 'study-step-controls');
      const grip = element('span', 'study-step-grip', '⠿');
      grip.draggable = true;
      grip.title = 'Drag to reorder';
      grip.setAttribute('aria-hidden', 'true');
      const doneButton = button('', 'study-step-icon study-step-check', () => {
        toggleStudyStep(board, step.id);
        persistNow();
        renderTrack(step.id);
        renderReadout();
        announce(`${move.name} ${step.done ? 'marked done.' : 'opened again.'}`);
      });
      doneButton.setAttribute('aria-label', step.done ? `Mark ${move.name} as not done` : `Mark ${move.name} as done`);
      doneButton.setAttribute('aria-pressed', String(step.done));
      doneButton.title = step.done ? 'Mark not done' : 'Mark done';
      const up = button('↑', 'study-step-icon', () => reorderStep(step.id, index - 1));
      up.disabled = index === 0;
      up.setAttribute('aria-label', `Move ${move.name} earlier`);
      up.title = 'Move earlier';
      const down = button('↓', 'study-step-icon', () => reorderStep(step.id, index + 1));
      down.disabled = index === board.steps.length - 1;
      down.setAttribute('aria-label', `Move ${move.name} later`);
      down.title = 'Move later';
      const remove = button('×', 'study-step-icon study-step-remove', () => {
        const before = board.steps[index - 1]?.id || board.steps[index + 1]?.id || '';
        removeStudyStep(board, step.id);
        persistNow();
        renderTrack(before);
        renderReadout();
        renderShelf();
        announce(`${move.name} removed.`);
      });
      remove.setAttribute('aria-label', `Remove ${move.name} from the ritual`);
      remove.title = 'Remove move';
      controls.append(grip, doneButton, up, down, remove);
      head.append(glyph, headingWrap, controls);

      const promptNode = element('p', 'study-step-prompt', prompt);
      body.append(head, promptNode);

      const tune = document.createElement('details');
      tune.className = 'study-step-tune';
      const summaryNode = document.createElement('summary');
      summaryNode.append(document.createTextNode('Tune this move '), element('span', 'study-tune-chevron', '⌄'));
      const fields = element('div', 'study-step-fields');
      const minutesField = element('label', 'study-field');
      const minutesTop = element('span', 'study-field-top');
      const minutesLabel = element('span', undefined, 'Minutes');
      const minutesOutput = element('output', 'study-field-value', String(step.minutes));
      minutesTop.append(minutesLabel, minutesOutput);
      const minutesRange = document.createElement('input');
      minutesRange.type = 'range';
      minutesRange.min = '1';
      minutesRange.max = '30';
      minutesRange.step = '1';
      minutesRange.value = String(step.minutes);
      minutesRange.setAttribute('aria-label', `Minutes for ${move.name}`);
      minutesField.append(minutesTop, minutesRange);

      const effortField = element('label', 'study-field');
      const effortTop = element('span', 'study-field-top');
      effortTop.append(element('span', undefined, 'Effort'));
      const effort = document.createElement('select');
      effort.setAttribute('aria-label', `Effort for ${move.name}`);
      for (const option of effortOptionsFor()) {
        const optionNode = document.createElement('option');
        optionNode.value = option.value;
        optionNode.textContent = option.label;
        effort.append(optionNode);
      }
      effort.value = step.effort;
      effortField.append(effortTop, effort);

      const focusField = element('label', 'study-field study-field-focus');
      const focusTop = element('span', 'study-field-top');
      const focusHint = element('small', undefined, 'optional');
      focusTop.append(element('span', undefined, 'Focus'), focusHint);
      const focus = document.createElement('input');
      focus.type = 'text';
      focus.maxLength = 140;
      focus.value = step.focus;
      focus.placeholder = 'What will you watch for?';
      focus.autocomplete = 'off';
      focus.setAttribute('aria-label', `Personal focus for ${move.name}`);
      focusField.append(focusTop, focus);
      fields.append(minutesField, effortField, focusField);
      tune.append(summaryNode, fields);
      tune.open = expanded.has(step.id);
      tune.addEventListener('toggle', () => {
        if (tune.open) expanded.add(step.id);
        else expanded.delete(step.id);
      });

      const refresh = () => {
        const nextPrompt = movePromptFor(step, context);
        promptNode.textContent = nextPrompt;
        meta.textContent = `${step.minutes} min · ${effortLabel(step.effort)}${step.done ? ' · done' : ''}`;
        minutesOutput.textContent = String(step.minutes);
        card.classList.toggle('is-done', step.done);
        card.setAttribute('aria-label', `${move.name}, ${step.minutes} minutes, ${effortLabel(step.effort)}. ${nextPrompt}`);
        doneButton.setAttribute('aria-pressed', String(step.done));
        doneButton.setAttribute('aria-label', step.done ? `Mark ${move.name} as not done` : `Mark ${move.name} as done`);
        doneButton.textContent = step.done ? '✓' : '';
      };

      minutesRange.addEventListener('input', () => {
        updateStudyStep(board, step.id, 'minutes', minutesRange.value);
        refresh();
        renderReadout();
        queueSave();
      });
      effort.addEventListener('change', () => {
        updateStudyStep(board, step.id, 'effort', effort.value);
        refresh();
        renderReadout();
        persistNow();
      });
      focus.addEventListener('input', () => {
        updateStudyStep(board, step.id, 'focus', focus.value);
        refresh();
        renderReadout();
        queueSave();
      });

      card.addEventListener('click', event => {
        if (event.target.closest('button, input, select, summary, label, a')) return;
        tune.open = !tune.open;
        card.classList.toggle('is-tuned', tune.open);
      });
      card.addEventListener('keydown', event => {
        if (event.target !== card) return;
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          tune.open = !tune.open;
          card.classList.toggle('is-tuned', tune.open);
        } else if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
          event.preventDefault();
          reorderStep(step.id, index + (event.key === 'ArrowUp' ? -1 : 1));
        } else if (event.key === 'Delete' || event.key === 'Backspace') {
          event.preventDefault();
          remove.click();
        }
      });

      grip.addEventListener('dragstart', event => {
        dragPayload = {type: 'step', stepId: step.id};
        card.classList.add('is-dragging');
        event.dataTransfer.effectAllowed = 'move';
        event.dataTransfer.setData('text/plain', `study-step:${step.id}`);
        try {
          event.dataTransfer.setData('application/x-codefield-study', JSON.stringify(dragPayload));
        } catch {}
      });
      grip.addEventListener('dragend', () => {
        card.classList.remove('is-dragging');
        clearDropMarks();
        dragPayload = null;
      });

      refresh();
      body.append(tune);
      card.append(rail, body);
      track.append(card);
    }
    if (focusId) focusCard(focusId);
  }

  function reorderStep(id, target) {
    if (target < 0 || target >= board.steps.length) return;
    if (!moveStudyStep(board, id, target)) return;
    persistNow();
    renderTrack(id);
    renderReadout();
    announce('Ritual reordered.');
  }

  function renderReadout() {
    const script = studyScript(board, context);
    totalBadge.textContent = `${script.summary.count} MOVE${script.summary.count === 1 ? '' : 'S'}`;
    totalNumber.textContent = String(script.summary.minutes);
    totalCopy.textContent = `minutes, ${script.summary.done ? 'in progress' : 'end to end'}`;
    progressCopy.textContent = script.summary.count
      ? `${script.summary.done} of ${script.summary.count} marked`
      : 'No moves yet';
    progressMeta.textContent = script.summary.count
      ? `${script.summary.remaining} min left`
      : 'Build a ritual';
    meter.setAttribute('aria-valuenow', String(script.summary.percent));
    meterFill.style.width = `${script.summary.percent}%`;

    formula.replaceChildren();
    if (!script.steps.length) {
      formula.append(element('span', 'study-formula-empty', 'Attach a move to write the formula.'));
    } else {
      script.steps.forEach((step, index) => {
        if (index) formula.append(element('span', 'study-arrow', '→'));
        const chip = element('span', 'study-formula-chip' + (step.done ? ' is-done' : ''));
        chip.style.setProperty('--move-accent', step.accent);
        chip.append(element('span', undefined, step.glyph), document.createTextNode(step.name));
        formula.append(chip);
      });
    }

    scriptLines.replaceChildren();
    if (!script.steps.length) {
      const emptyScript = element('div', 'study-script-empty');
      emptyScript.append(element('span', undefined, '◇'), element('p', undefined, 'The generated script will appear here, ready to copy or run as a guided ritual.'));
      scriptLines.append(emptyScript);
    } else {
      for (const step of script.steps) {
        const row = element('div', 'study-script-line' + (step.done ? ' is-done' : ''));
        row.style.setProperty('--move-accent', step.accent);
        const number = element('span', 'study-script-number', step.number);
        const body = element('div', 'study-script-body');
        const head = element('div', 'study-script-head');
        head.append(element('strong', undefined, step.name), element('span', undefined, `${step.minutes}m · ${step.effortLabel}`));
        body.append(head, element('p', undefined, step.prompt));
        row.append(number, body);
        scriptLines.append(row);
      }
    }

    copyButton.disabled = !script.steps.length;
    downloadButton.disabled = !script.steps.length;
    startButton.disabled = !script.steps.length;
    const href = safeHref(context.actionHref);
    if (href && script.steps.length) {
      actionLink.hidden = false;
      actionLink.href = href;
      actionLink.textContent = `${context.actionLabel || 'Open the next step'} →`;
    } else {
      actionLink.hidden = true;
    }
    resetButton.disabled = !script.steps.length && !script.summary.done;
  }

  function clearDropMarks() {
    track.classList.remove('is-drop-target');
    for (const card of track.querySelectorAll('.study-step')) {
      card.classList.remove('drop-before', 'drop-after');
    }
  }

  function dropIndexFor(event) {
    const cards = [...track.querySelectorAll('.study-step:not(.is-dragging)')];
    for (const [index, card] of cards.entries()) {
      const rect = card.getBoundingClientRect();
      if (event.clientY < rect.top + rect.height / 2) return index;
    }
    return cards.length;
  }

  function showDropAt(index) {
    clearDropMarks();
    track.classList.add('is-drop-target');
    const cards = [...track.querySelectorAll('.study-step:not(.is-dragging)')];
    if (!cards.length) return;
    if (index < cards.length) cards[index].classList.add('drop-before');
    else cards[cards.length - 1].classList.add('drop-after');
  }

  track.addEventListener('dragover', event => {
    if (!dragPayload) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = dragPayload.type === 'move' ? 'move' : 'copy';
    showDropAt(dropIndexFor(event));
  });
  track.addEventListener('dragleave', event => {
    if (!track.contains(event.relatedTarget)) clearDropMarks();
  });
  track.addEventListener('drop', event => {
    if (!dragPayload) return;
    event.preventDefault();
    const at = dropIndexFor(event);
    const payload = dragPayload;
    clearDropMarks();
    dragPayload = null;
    if (payload.type === 'move') addMove(payload.moveId, at);
    else if (payload.type === 'step') reorderStep(payload.stepId, at);
  });

  function resetBoard() {
    if (!board.steps.length && !board.steps.some(step => step.done)) {
      announce('The ritual is already empty.');
      return;
    }
    if (!resetArmed) {
      resetArmed = true;
      resetButton.textContent = 'Confirm reset';
      resetButton.dataset.armed = 'true';
      announce('Press Confirm reset to restore the starter ritual.');
      clearTimeout(resetTimer);
      resetTimer = setTimeout(() => {
        resetArmed = false;
        resetButton.textContent = 'Reset';
        delete resetButton.dataset.armed;
      }, 3200);
      return;
    }
    clearTimeout(resetTimer);
    resetArmed = false;
    resetButton.textContent = 'Reset';
    delete resetButton.dataset.armed;
    board = createStudyBoard({key, surface, title: context.title || 'Study ritual'});
    expanded.clear();
    persistNow();
    renderTrack();
    renderReadout();
    renderShelf();
    announce('A fresh ritual is ready.');
  }

  async function copyScript() {
    const script = studyScript(board, context);
    if (!script.steps.length) return;
    const label = copyButton.textContent;
    const copied = await copyText(script.scriptText);
    copyButton.textContent = copied ? 'Copied ✓' : 'Copy unavailable';
    announce(copied ? 'Study script copied.' : 'Clipboard access is unavailable in this browser.');
    setTimeout(() => {
      copyButton.textContent = label;
    }, 1600);
  }

  function downloadScript() {
    const script = studyScript(board, context);
    if (!script.steps.length) return;
    downloadText(script.scriptText + '\n', `study-ritual-${slug(script.title)}.md`, 'text/markdown;charset=utf-8');
    announce('Study script saved as Markdown.');
  }

  function sessionStep() {
    const script = studyScript(board, context);
    return {script, step: script.steps[sessionIndex]};
  }

  function renderSession(focusPrimary = false) {
    const {script} = sessionStep();
    if (!script.steps.length) return;
    sessionContent.replaceChildren();

    if (sessionFinished) {
      releaseTimer();
      const done = script.summary.done;
      const all = done === script.steps.length;
      const complete = element('section', 'study-session-complete');
      const mark = element('span', 'study-session-mark', all ? '✦' : '◇');
      mark.setAttribute('aria-hidden', 'true');
      const kicker = element('p', 'study-session-kicker', all ? 'RITUAL COMPLETE' : 'A GOOD STOPPING POINT');
      const title = element('h2', undefined, all ? 'You made the idea yours.' : 'Leave with a thread to pull.');
      title.id = `${boardId}-session-title`;
      const copy = element('p', 'study-session-complete-copy', all
        ? `${done} of ${script.steps.length} moves marked. ${script.summary.minutes} deliberate minutes, banked.`
        : `${done} of ${script.steps.length} moves marked. The rest of the ritual is waiting exactly where you left it.`);
      const actions = element('div', 'study-session-actions');
      const doneButton = button(all ? 'Review the ritual' : 'Return to the board', 'study-primary-button', () => dialog.close());
      const restart = button('Run it again', 'study-quiet-button', () => {
        sessionFinished = false;
        sessionIndex = 0;
        startTimer(script.steps[0].minutes);
        renderSession(true);
      });
      actions.append(doneButton, restart);
      complete.append(mark, kicker, title, copy, actions);
      sessionContent.append(complete);
      if (focusPrimary) requestAnimationFrame(() => doneButton.focus());
      return;
    }

    const step = script.steps[sessionIndex] || script.steps[0];
    if (!step) return;
    const stepNumber = sessionIndex + 1;
    const progress = element('div', 'study-session-progress');
    const progressTop = element('div', 'study-session-progress-top');
    progressTop.append(
      element('span', undefined, `MOVE ${String(stepNumber).padStart(2, '0')} OF ${String(script.steps.length).padStart(2, '0')}`),
      element('span', 'study-session-timer', clock(sessionRemaining))
    );
    const bar = element('div', 'study-session-bar');
    const fill = element('span');
    fill.style.width = `${Math.round((stepNumber / script.steps.length) * 100)}%`;
    const timerBar = element('div', 'study-session-timer-bar');
    sessionTimerFill = element('span');
    sessionTimerFill.style.width = `${Math.round((sessionRemaining / Math.max(1, step.minutes * 60)) * 100)}%`;
    timerBar.append(sessionTimerFill);
    bar.append(fill);
    progress.append(progressTop, bar, timerBar);

    const card = element('section', 'study-session-card');
    card.style.setProperty('--move-accent', step.accent);
    const glyph = element('span', 'study-session-glyph', step.glyph);
    const meta = element('p', 'study-session-meta');
    meta.append(element('span', undefined, step.name.toUpperCase()), element('span', undefined, `${step.minutes} MINUTES · ${step.effortLabel.toUpperCase()}`));
    const title = element('h2', undefined, step.name);
    title.id = `${boardId}-session-title`;
    const prompt = element('p', 'study-session-prompt', step.prompt);
    const watch = element('label', 'study-session-watch');
    watch.append(element('span', undefined, 'What did you notice?'));
    const note = document.createElement('textarea');
    note.rows = 2;
    note.placeholder = 'One sentence is enough.';
    note.value = step.focus || '';
    note.setAttribute('aria-label', `Note for ${step.name}`);
    note.addEventListener('input', () => {
      updateStudyStep(board, step.id, 'focus', note.value);
      queueSave();
      renderReadout();
      renderTrack();
    });
    watch.append(note);
    const actions = element('div', 'study-session-actions');
    const previous = button('← Back', 'study-quiet-button', () => {
      if (sessionIndex <= 0) return;
      sessionIndex -= 1;
      startTimer(script.steps[sessionIndex].minutes);
      renderSession(true);
    });
    previous.disabled = sessionIndex === 0;
    const finish = button(stepNumber === script.steps.length ? 'Mark done & finish' : 'Mark done & next →', 'study-primary-button', markDoneAndAdvance);
    const skip = button('Skip for now', 'study-quiet-button', () => {
      if (sessionIndex + 1 < script.steps.length) {
        sessionIndex += 1;
        startTimer(script.steps[sessionIndex].minutes);
        renderSession(true);
      } else {
        sessionFinished = true;
        renderSession(true);
      }
    });
    actions.append(previous, finish, skip);
    const stepMap = element('div', 'study-session-map');
    stepMap.setAttribute('aria-label', 'Ritual moves');
    script.steps.forEach((item, index) => {
      const dot = button(String(index + 1).padStart(2, '0'), 'study-session-dot' + (index === sessionIndex ? ' is-current' : '') + (item.done ? ' is-done' : ''), () => {
        sessionIndex = index;
        startTimer(item.minutes);
        renderSession(true);
      });
      dot.setAttribute('aria-label', `${item.name}${item.done ? ', done' : ''}${index === sessionIndex ? ', current' : ''}`);
      stepMap.append(dot);
    });
    const foot = element('p', 'study-session-foot', 'The timer is a pace, not a rule. Finish the thought, then move on.');
    card.append(glyph, meta, title, prompt, watch, actions, stepMap, foot);
    sessionContent.append(progress, card);
    sessionTimerNode = progressTop.querySelector('.study-session-timer');
    sessionTimerNode.textContent = clock(sessionRemaining);
    sessionTimerFill = timerBar.firstChild;
    if (focusPrimary) requestAnimationFrame(() => finish.focus());
  }

  function markDoneAndAdvance() {
    const {script, step} = sessionStep();
    if (!step) return;
    updateStudyStep(board, step.id, 'done', true);
    persistNow();
    renderTrack(step.id);
    renderReadout();
    let next = -1;
    for (let index = sessionIndex + 1; index < script.steps.length; index += 1) {
      if (!script.steps[index].done) {
        next = index;
        break;
      }
    }
    if (next >= 0) {
      sessionIndex = next;
      startTimer(script.steps[next].minutes);
      renderSession(true);
    } else {
      sessionFinished = true;
      renderSession(true);
    }
  }

  function startRitual() {
    const step = firstPendingStep(board);
    const script = studyScript(board, context);
    if (!script.steps.length) return;
    sessionIndex = step ? script.steps.findIndex(item => item.id === step.id) : 0;
    if (sessionIndex < 0) sessionIndex = 0;
    sessionFinished = !step;
    sessionRemaining = sessionFinished ? 0 : script.steps[sessionIndex].minutes * 60;
    if (!dialog.open) {
      try { dialog.showModal(); } catch { dialog.setAttribute('open', ''); }
    }
    if (!sessionFinished) startTimer(script.steps[sessionIndex].minutes);
    renderSession(true);
    if (!sessionFinished && sessionRemaining) updateTimer();
  }

  sessionClose.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', () => {
    releaseTimer();
    dialog.classList.remove('is-out-of-time');
    sessionTimerNode = null;
    sessionTimerFill = null;
  });
  dialog.addEventListener('cancel', () => releaseTimer());

  // Keep the timer clean if the page replaces this board without closing the
  // dialog first (for example, switching a path while a session is open).
  const connectionWatcher = setInterval(() => {
    if (!root.isConnected) {
      releaseTimer();
      clearInterval(connectionWatcher);
      clearTimeout(saveTimer);
      clearTimeout(announcementTimer);
    }
  }, 1200);

  renderShelf();
  renderTrack();
  renderReadout();
  if (storage && !loadStudyBoard(storage, key)) persistNow();

  return {
    get board() { return board; },
    addMove,
    start: startRitual,
    reset: resetBoard,
    destroy() {
      releaseTimer();
      clearInterval(connectionWatcher);
      clearTimeout(saveTimer);
      clearTimeout(announcementTimer);
      clearTimeout(resetTimer);
      host.replaceChildren();
    }
  };
}
