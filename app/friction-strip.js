// Codefield strict review is the quiet second reader beside every editor.
//
// It never replaces a compiler or runtime. It runs locally after the learner
// pauses, reports habits that compile but still surprise people, and keeps the
// full lesson one click away. The compact strip stays out of the way; the
// dialog is where the teaching lives.
let smartErrors = null;
let smartErrorsPromise = null;
let loadError = '';
function loadSmartErrors() {
  if (smartErrors) return Promise.resolve(smartErrors);
  if (!smartErrorsPromise) {
    smartErrorsPromise = import('../src/smart-errors.js').then(module => {
      smartErrors = module;
      loadError = '';
      return module;
    }).catch(error => {
      smartErrorsPromise = null;
      loadError = 'Strict review could not load. Close and reopen Strict to retry.';
      throw error;
    });
  }
  return smartErrorsPromise;
}

const OFF_KEY = 'codefield.strictReview.off.v1';

let strip = null;
let stripTitle = null;
let stripCount = null;
let stripSummary = null;
let trigger = null;
let triggerCount = null;
let dialog = null;
let dialogCard = null;
let lastInput = null;
let lastEditor = null;
let currentEditor = null;
let currentInput = null;
let currentSource = '';
let findings = [];
let summary = {safety: 0, strict: 0, style: 0, total: 0};
let limited = false;
let capped = false;
let total = 0;
let hasScanned = false;
let genericLayer = null;
let genericNodes = new Map();
let genericObserver = null;
let cacheKey = '';
let timer = 0;
let lastFocus = null;

function activeEditor() {
  return window.codefieldEditors?.activeEditor?.() || null;
}

function languageFor(editor) {
  let select = document.querySelector('#language');
  if (!select?.value) select = document.querySelector('#practice-language');
  let fromQuery = '';
  try { fromQuery = new URLSearchParams(location.search).get('language') || ''; } catch {}
  const label = document.querySelector('.editor-language, #file-language')?.textContent?.trim() || '';
  return select?.value
    || editor?.getLanguage?.()
    || document.documentElement.dataset.language
    || fromQuery
    || label
    || 'ruby';
}

function readSurface() {
  const input = lastInput?.isConnected ? lastInput : document.querySelector('.code-input');
  const editor = activeEditor();
  const code = input?.value ?? editor?.getValue?.() ?? '';
  return {
    code: String(code),
    language: languageFor(editor),
    editor: editor?.getValue?.() === code ? editor : null,
    input
  };
}

function isOff() {
  try { return sessionStorage.getItem(OFF_KEY) === '1'; } catch { return false; }
}

function setOff(value) {
  try {
    if (value) sessionStorage.setItem(OFF_KEY, '1');
    else sessionStorage.removeItem(OFF_KEY);
  } catch {}
  if (value) {
    if (strip) strip.hidden = true;
    currentEditor?.clearReviewLines?.();
    clearGenericMarkers();
  } else if (findings.length) {
    // Reopening from the trigger must bring the quiet strip and the editor
    // marks back too, not just the teaching dialog.
    const target = hostNear(currentInput) || host();
    if (target) {
      mountStrip(target, currentInput);
      paintStrip();
      applyMarkers();
    }
  }
}

function hostNear(input) {
  const known = input?.closest?.('.editor-panel, .practice-pad-column, .learn-workbench, .workbench, .practice-editor-host');
  if (known) return known;
  // Docs, Voice and Ruby Trail use a plain editor host without a workspace
  // shell. Mount the strip beside that host instead of silently skipping it.
  return input?.closest?.('.editor-host')?.parentElement
    || input?.closest?.('.editor-host')
    || null;
}

function host() {
  return document.querySelector('.editor-panel')
    || document.querySelector('.practice-pad-column')
    || document.querySelector('.learn-workbench')
    || document.querySelector('.workbench')
    || document.querySelector('#practice-editor')?.parentElement
    || document.querySelector('.editor-host')?.parentElement
    || null;
}

function triggerHost(input) {
  const known = document.querySelector('.editor-panel > .editor-tools')
    || document.querySelector('.learn-workbench .workbench-head')
    || document.querySelector('.problem-head')
    || document.querySelector('.lr-workbench-head');
  if (known) return known;
  const scope = input?.closest('main') || input?.closest('.voice-workspace, .workspace, .layout') || document;
  return scope.querySelector('.heading, .voice-actions, .panel-title, .editor-tools')
    || input?.closest('.editor-host')?.parentElement
    || null;
}

function checkLabel(count, all = count) {
  const noun = all === 1 ? 'check' : 'checks';
  return all > count ? `${count} of ${all} ${noun}` : `${count} ${noun}`;
}

function severitySummary() {
  const parts = [];
  if (summary.safety) parts.push(`${summary.safety} safety`);
  if (summary.strict) parts.push(`${summary.strict} strict`);
  if (summary.style) parts.push(`${summary.style} style`);
  return parts.join(' · ');
}

function updateTrigger() {
  if (!trigger) return;
  const shown = findings.length;
  triggerCount.textContent = !hasScanned ? '·' : shown ? (capped ? shown + '+' : String(shown)) : '✓';
  trigger.classList.toggle('is-pending', !hasScanned);
  trigger.classList.toggle('is-clean', hasScanned && !shown);
  trigger.classList.toggle('has-notes', shown > 0);
  trigger.title = !hasScanned
    ? 'Open Codefield strict review'
    : shown
      ? `Open ${checkLabel(shown, total)} of Codefield strict review`
      : 'Open Codefield strict review';
  trigger.setAttribute('aria-label', !hasScanned
    ? 'Strict review, not checked yet'
    : shown
      ? `Strict review, ${checkLabel(shown, total)}`
      : 'Strict review, no checks');
}

function ensureTrigger(input) {
  if (trigger?.isConnected) {
    updateTrigger();
    return;
  }
  const tools = triggerHost(input);
  if (!tools) return;
  trigger = document.createElement('button');
  trigger.type = 'button';
  trigger.className = 'strict-review-trigger text-button';
  trigger.innerHTML = '<span class="strict-review-trigger-icon" aria-hidden="true">⌁</span><span>Strict</span><span class="strict-review-trigger-count" aria-hidden="true">✓</span>';
  triggerCount = trigger.querySelector('.strict-review-trigger-count');
  trigger.onclick = () => {
    setOff(false);
    openDialog();
  };
  if (tools.matches('.heading, .voice-actions, .panel-title, .editor-tools, .lr-workbench-head')) {
    tools.insertBefore(trigger, tools.querySelector('.tool-spacer') || null);
  } else {
    const row = document.createElement('div');
    row.className = 'strict-review-inline';
    row.append(trigger);
    const editorHost = input?.closest('.editor-host');
    if (editorHost?.parentElement === tools) tools.insertBefore(row, editorHost);
    else tools.append(row);
  }
  updateTrigger();
}

function paintStrip() {
  if (!strip) return;
  if (isOff() || !findings.length) {
    strip.hidden = true;
    return;
  }
  const first = findings[0];
  strip.hidden = false;
  stripTitle.textContent = `Line ${first.line} · ${first.title}`;
  stripCount.textContent = checkLabel(findings.length, total || findings.length);
  stripSummary.textContent = severitySummary();
  stripSummary.hidden = !stripSummary.textContent;
  strip.title = `${first.code} ${first.title} — ${first.message}`;
}

function buildStrip() {
  if (strip) return strip;
  // A plain div, not an aside: several page layouts hide every aside in a
  // grid, which would hide the review panel on Voice/Docs without warning.
  strip = document.createElement('div');
  strip.className = 'strict-strip';
  strip.id = 'codefield-strict-review';
  strip.setAttribute('aria-live', 'polite');
  strip.setAttribute('aria-label', 'Codefield strict review');
  const mark = document.createElement('span');
  mark.className = 'strict-strip-mark';
  mark.setAttribute('aria-hidden', 'true');
  mark.textContent = '⌁';
  const copy = document.createElement('div');
  copy.className = 'strict-strip-copy';
  const kicker = document.createElement('span');
  kicker.className = 'strict-strip-kicker';
  kicker.textContent = 'STRICT REVIEW';
  stripTitle = document.createElement('button');
  stripTitle.type = 'button';
  stripTitle.className = 'strict-strip-title';
  stripTitle.onclick = openDialog;
  stripSummary = document.createElement('span');
  stripSummary.className = 'strict-strip-summary';
  stripCount = document.createElement('span');
  stripCount.className = 'strict-strip-count';
  copy.append(kicker, stripTitle, stripSummary);
  const open = document.createElement('button');
  open.type = 'button';
  open.className = 'strict-strip-open';
  open.textContent = 'Open';
  open.onclick = openDialog;
  const hide = document.createElement('button');
  hide.type = 'button';
  hide.className = 'strict-strip-hide';
  hide.setAttribute('aria-label', 'Hide strict review until I reopen it');
  hide.title = 'Hide until I reopen strict review';
  hide.textContent = '×';
  hide.onclick = () => setOff(true);
  strip.append(mark, copy, stripCount, open, hide);
  return strip;
}

function mountStrip(target, input = currentInput) {
  const note = buildStrip();
  const dock=input?.closest('#practice-editor') && document.querySelector('.practice-dock');
  if(dock){if(note.parentElement!==dock)dock.append(note);return;}
  const editorEl = input?.closest?.('.code-editor') || target.querySelector('.code-editor');
  const preview = editorEl?.closest('.editor-preview-layout');
  const anchor = preview || editorEl?.closest('.editor-host, #editor') || editorEl;
  // Keep the strip attached to the code it describes. A distant editor-foot
  // or a host that also contains insights used to pull it to the bottom of the
  // whole workspace; anchoring to the preview layout keeps it beside the code.
  if (anchor) {
    if (note.previousElementSibling !== anchor) anchor.after(note);
  } else {
    const foot = target.querySelector('.editor-foot, .workbench-foot');
    if (foot) foot.before(note);
    else if (note.parentElement !== target) target.append(note);
  }
  paintStrip();
}

function mountAffordance(target, input) {
  ensureTrigger(input);
  if (!target) return;
  mountStrip(target, input);
}

function sourceLineFor(finding) {
  const lines = currentSource.split('\n');
  return String(lines[finding.line - 1] || finding.sourceLine || '').slice(0, 240);
}

function closeDialog() {
  dialog?.close();
}

function buildDialog() {
  if (dialog) return dialog;
  dialog = document.createElement('dialog');
  dialog.className = 'strict-dialog';
  dialog.setAttribute('aria-labelledby', 'strict-dialog-title');
  dialog.addEventListener('close', () => {
    lastFocus?.focus?.();
    lastFocus = null;
  });
  dialog.addEventListener('click', event => {
    if (event.target === dialog) closeDialog();
  });
  const card = document.createElement('section');
  card.className = 'strict-dialog-card';
  dialogCard = card;
  dialog.append(card);
  document.body.append(dialog);
  return dialog;
}

function dialogHeader() {
  const header = document.createElement('header');
  header.className = 'strict-dialog-head';
  const titleWrap = document.createElement('div');
  const kicker = document.createElement('span');
  kicker.className = 'strict-dialog-kicker';
  kicker.textContent = 'CODEFIELD · STRICT REVIEW';
  const title = document.createElement('h2');
  title.id = 'strict-dialog-title';
  title.textContent = 'A second pass over your code';
  titleWrap.append(kicker, title);
  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'strict-dialog-close';
  close.setAttribute('aria-label', 'Close strict review');
  close.textContent = '×';
  close.onclick = closeDialog;
  header.append(titleWrap, close);
  return header;
}

function dialogIntro() {
  const intro = document.createElement('p');
  intro.className = 'strict-dialog-intro';
  intro.textContent = 'Your language still has the final word. These are Codefield checks for things that can compile and still surprise a learner — swallowed failures, hidden type conversions, unsafe shortcuts and habits worth seeing.';
  return intro;
}

function countChips() {
  const row = document.createElement('div');
  row.className = 'strict-dialog-counts';
  for (const severity of ['safety', 'strict', 'style']) {
    if (!summary[severity]) continue;
    const chip = document.createElement('span');
    chip.className = 'strict-chip';
    chip.dataset.severity = severity;
    chip.textContent = `${summary[severity]} ${(smartErrors?.smartSeverityLabel?.(severity) || severity).toLowerCase()}`;
    row.append(chip);
  }
  if (!row.children.length) {
    const clean = document.createElement('span');
    clean.className = 'strict-chip is-clean';
    clean.textContent = 'No notes';
    row.append(clean);
  }
  return row;
}

function findingCard(finding) {
  const card = document.createElement('article');
  card.className = 'strict-check';
  card.dataset.severity = finding.severity;
  const head = document.createElement('div');
  head.className = 'strict-check-head';
  const code = document.createElement('span');
  code.className = 'strict-check-code';
  code.textContent = finding.code;
  const severity = document.createElement('span');
  severity.className = 'strict-check-severity';
  severity.textContent = smartErrors?.smartSeverityLabel?.(finding.severity) || finding.severity;
  head.append(code, severity);
  const jump = document.createElement('button');
  jump.type = 'button';
  jump.className = 'strict-check-jump';
  jump.textContent = `Line ${finding.line}`;
  jump.title = 'Go to this line';
  jump.onclick = () => {
    // Closing restores focus to the editor. Move the caret after that restore,
    // otherwise the browser can put it back at the end of the field.
    closeDialog();
    setTimeout(() => revealFinding(finding), 0);
  };
  head.append(jump);

  const title = document.createElement('h3');
  title.textContent = finding.title;
  const message = document.createElement('p');
  message.className = 'strict-check-message';
  message.textContent = finding.message;

  const source = document.createElement('pre');
  source.className = 'strict-check-source';
  const gutter = document.createElement('span');
  gutter.className = 'strict-check-gutter';
  gutter.textContent = String(finding.line);
  const line = document.createElement('code');
  line.textContent = sourceLineFor(finding) || ' ';
  source.append(gutter, line);

  const fix = document.createElement('p');
  fix.className = 'strict-check-fix';
  const fixLabel = document.createElement('b');
  fixLabel.textContent = 'TRY';
  fix.append(fixLabel, document.createTextNode(' ' + finding.fix));

  const details = document.createElement('details');
  details.className = 'strict-check-learn';
  const summaryNode = document.createElement('summary');
  summaryNode.textContent = 'Why this matters';
  const learn = document.createElement('p');
  learn.textContent = finding.learn;
  details.append(summaryNode, learn);

  card.append(head, title, message, source, fix, details);
  return card;
}

function renderDialog() {
  if (!dialogCard) return;
  dialogCard.replaceChildren();
  dialogCard.append(dialogHeader(), dialogIntro());
  if (smartErrors || !loadError) dialogCard.append(countChips());

  if (!smartErrors && loadError) {
    const empty = document.createElement('div');
    empty.className = 'strict-dialog-empty';
    const title = document.createElement('h3');
    title.textContent = 'Strict review could not load';
    const body = document.createElement('p');
    body.textContent = loadError;
    empty.append(title, body);
    dialogCard.append(empty);
  } else if (!findings.length) {
    const empty = document.createElement('div');
    empty.className = 'strict-dialog-empty';
    const mark = document.createElement('span');
    mark.className = 'strict-dialog-empty-mark';
    mark.textContent = '✓';
    const title = document.createElement('h3');
    title.textContent = 'No strict notes in this pass';
    const body = document.createElement('p');
    body.textContent = 'That is a quiet result, not a proof. Your compiler and runtime still matter, and hidden inputs can still find bugs.';
    empty.append(mark, title, body);
    dialogCard.append(empty);
  } else {
    const list = document.createElement('div');
    list.className = 'strict-dialog-list';
    for (const finding of findings) list.append(findingCard(finding));
    dialogCard.append(list);
  }

  if (limited) {
    const note = document.createElement('p');
    note.className = 'strict-dialog-limit';
    note.textContent = 'This file is large, so strict review checked the first ' + (smartErrors?.SMART_LINE_LIMIT ?? 2500).toLocaleString('en-US') + ' lines and the first ' + (smartErrors?.SMART_SOURCE_LIMIT ?? 120000).toLocaleString('en-US') + ' characters only.';
    dialogCard.append(note);
  }
  if (capped) {
    const note = document.createElement('p');
    note.className = 'strict-dialog-limit';
    note.textContent = 'This pass found ' + total.toLocaleString('en-US') + ' checks. The list shows the most important ' + (smartErrors?.SMART_ERROR_LIMIT ?? 24) + '; fix those before rereading the rest.';
    dialogCard.append(note);
  }

  const footer = document.createElement('footer');
  footer.className = 'strict-dialog-foot';
  const note = document.createElement('p');
  note.textContent = 'These checks run locally in this browser. They do not replace the compiler, the runtime, or your own tests.';
  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'strict-dialog-done';
  close.textContent = 'Back to the code';
  close.onclick = closeDialog;
  footer.append(note, close);
  dialogCard.append(footer);
  // Background tabs pause animation frames; a timer still gives keyboard users
  // a close button to land on without making focus depend on a paint.
  setTimeout(() => dialogCard.querySelector('.strict-dialog-close')?.focus(), 0);
}

async function openDialog() {
  buildDialog();
  setOff(false);
  // The strip count can be a debounce behind the caret. Opening the lesson is
  // exactly when it must describe the code that is actually on screen.
  lastFocus = document.activeElement;
  await scan(true);
  renderDialog();
  if (!dialog.open) dialog.showModal();
}

function revealFinding(finding) {
  const editor = currentEditor || activeEditor();
  if (editor?.revealLine) {
    editor.revealLine(finding.line, finding.column || 1, {markError: false});
    editor.focus?.();
    return;
  }
  // Practice and Learn can host a plain editor without exposing the editor API.
  // At least put the caret on the reviewed line instead of making “Line N” inert.
  const input = currentInput?.isConnected ? currentInput : document.querySelector('.code-input');
  if (!input) return;
  const lines = String(input.value || '').split('\n');
  const line = Math.max(1, Math.min(lines.length, finding.line));
  let offset = 0;
  for (let index = 0; index < line - 1; index += 1) offset += lines[index].length + 1;
  const column = Math.max(0, Math.min(lines[line - 1].length, (finding.column || 1) - 1));
  input.focus();
  input.setSelectionRange(offset + column, offset + column);
  const style = getComputedStyle(input);
  const lineHeight = parseFloat(style.lineHeight) || 24;
  const paddingTop = parseFloat(style.paddingTop) || 12;
  const top = paddingTop + (line - 1) * lineHeight;
  input.scrollTop = Math.max(0, top - input.clientHeight / 2 + lineHeight / 2);
  paintGenericMarkers();
}

function clearGenericMarkers() {
  genericNodes = new Map();
  genericObserver?.disconnect();
  genericObserver = null;
  genericLayer?.remove();
  genericLayer = null;
}

function paintGenericMarkers() {
  if (!genericLayer || !currentInput || !genericLayer.isConnected) return;
  const style = getComputedStyle(currentInput);
  const lineHeight = parseFloat(style.lineHeight) || 24;
  const paddingTop = parseFloat(style.paddingTop) || 16;
  for (const [line, node] of genericNodes) {
    const top = paddingTop + (line - 1) * lineHeight - currentInput.scrollTop;
    const outside = top + lineHeight < 0 || top > currentInput.clientHeight;
    node.hidden = outside;
    if (!outside) {
      node.style.top = top + 'px';
      node.style.height = lineHeight + 'px';
    }
  }
}

function renderGenericMarkers(input) {
  const host = input?.closest?.('.code-editor');
  if (!host) {
    clearGenericMarkers();
    return;
  }
  if (!genericLayer || genericLayer.parentElement !== host) {
    clearGenericMarkers();
    genericLayer = document.createElement('div');
    genericLayer.className = 'code-review-lines';
    genericLayer.setAttribute('aria-hidden', 'true');
    host.prepend(genericLayer);
  }
  if (!genericObserver && typeof ResizeObserver === 'function') {
    genericObserver = new ResizeObserver(() => paintGenericMarkers());
  }
  genericObserver?.observe?.(input);
  genericLayer.replaceChildren();
  genericNodes = new Map();
  const rank = {safety: 0, strict: 1, style: 2};
  for (const finding of findings) {
    const line = Number(finding.line);
    if (!Number.isInteger(line) || line < 1) continue;
    const severity = ['safety', 'strict', 'style'].includes(finding.severity) ? finding.severity : 'style';
    const previous = genericNodes.get(line);
    if (previous && (rank[previous.dataset.severity] ?? 9) <= (rank[severity] ?? 9)) continue;
    previous?.remove();
    const node = document.createElement('div');
    node.className = 'code-review-line';
    node.dataset.severity = severity;
    node.title = `${finding.code} ${finding.title}`;
    genericLayer.append(node);
    genericNodes.set(line, node);
  }
  paintGenericMarkers();
}

function applyMarkers() {
  if (lastEditor && lastEditor !== currentEditor) lastEditor.clearReviewLines?.();
  lastEditor = currentEditor;
  if (currentEditor) {
    clearGenericMarkers();
    if (isOff() || !findings.length) {
      currentEditor.clearReviewLines?.();
      return;
    }
    currentEditor.setReviewLines?.(findings.map(finding => ({
      line: finding.line,
      severity: finding.severity,
      message: `${finding.code} ${finding.title}`
    })));
    return;
  }
  if (isOff() || !findings.length || !currentInput) {
    clearGenericMarkers();
    return;
  }
  renderGenericMarkers(currentInput);
}

function hideEverything() {
  if (strip) strip.hidden = true;
  currentEditor?.clearReviewLines?.();
  clearGenericMarkers();
}

async function scan(force = false) {
  if (!smartErrors && readSurface().code.trim()) {
    try { await loadSmartErrors(); } catch {
      hasScanned = false;
      updateTrigger();
      return;
    }
    return scan(force);
  }
  const surface = readSurface();
  if (!surface.code.trim()) {
    currentSource = '';
    findings = [];
    summary = {safety: 0, strict: 0, style: 0, total: 0};
    limited = false;
    capped = false;
    total = 0;
    hasScanned = true;
    // Clearing the key prevents a restored, identical source from hitting the
    // empty-file cache and showing a stale ✓.
    cacheKey = '';
    hideEverything();
    updateTrigger();
    return;
  }
  const key = surface.language + '\u0000' + surface.code;
  currentSource = surface.code;
  currentEditor = surface.editor;
  currentInput = surface.input;
  if (!force && key === cacheKey) {
    updateTrigger();
    // setValue() clears the review layer before its editor API has necessarily
    // registered. Reapplying on a cache hit keeps the next input pass honest.
    if (!isOff()) applyMarkers();
    return;
  }
  cacheKey = key;
  const result = smartErrors.analyzeCode({code: surface.code, language: surface.language});
  findings = result.findings;
  summary = smartErrors.summarizeSmartErrors(findings);
  limited = result.limited;
  capped = result.capped;
  total = result.total;
  hasScanned = true;
  const target = hostNear(surface.input) || host();
  mountAffordance(target, surface.input);
  if (!target || isOff()) {
    hideEverything();
    paintStrip();
    return;
  }
  mountStrip(target, surface.input);
  paintStrip();
  applyMarkers();
}

function scanNow() {
  clearTimeout(timer);
  return scan(true);
}

function schedule(delay = 900) {
  clearTimeout(timer);
  timer = setTimeout(() => {
    timer = 0;
    scan(false);
  }, delay);
}

// Only after the learner has typed. The starter is not a test.
document.addEventListener('input', event => {
  const input = event.target?.closest?.('.code-input');
  if (!input) return;
  lastInput = input;
  schedule(850);
}, true);

document.addEventListener('change', event => {
  if (!event.target?.matches?.('#language, #practice-language')) return;
  cacheKey = '';
  schedule(80);
}, true);

document.addEventListener('focusin', event => {
  const input = event.target?.closest?.('.code-input');
  if (!input) return;
  lastInput = input;
  schedule(700);
}, true);

document.addEventListener('scroll', event => {
  if (event.target?.classList?.contains('code-input')) paintGenericMarkers();
}, true);

window.addEventListener('resize', paintGenericMarkers);

// Run is an explicit request for feedback. Analyze before the language's own
// result arrives, so both messages belong to the same version of the code.
document.addEventListener('click', event => {
  if (event.target?.closest?.('#run, #test-run, [data-core-run]')) scanNow();
}, true);

document.addEventListener('keydown', event => {
  if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') scanNow();
}, true);

// Whole-file changes (AI replaceAll, language switches) are explicit edits, not
// a keystroke. Clear the review state immediately instead of waiting a debounce.
window.addEventListener('codefield:editor-value', event => {
  if (event.detail?.input?.isConnected) lastInput = event.detail.input;
  scanNow();
});
window.codefieldStrictReview = Object.freeze({
  open: openDialog,
  scan: scanNow,
  off: () => setOff(true),
  get findings() { return [...findings]; }
});

function primeAffordance() {
  const inputs = [...document.querySelectorAll('.code-input')];
  const input = inputs.find(candidate => candidate.getClientRects().length) || inputs[0];
  if (!input) return;
  // Never overwrite an editor the learner already focused; some lessons mount
  // several labs and the first textarea is not necessarily the active one.
  const surface = lastInput?.isConnected ? lastInput : input;
  lastInput = surface;
  const target = hostNear(surface) || host();
  if (target) mountAffordance(target, surface);
}

// Make Strict discoverable without calling the starter a failing program. The
// first real scan waits for typing, focus or an explicit open.
setTimeout(primeAffordance, 400);
setTimeout(primeAffordance, 1300);
