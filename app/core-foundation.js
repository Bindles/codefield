import { activeEditor } from '../src/editor.js';
import { spokenApi } from './voice-core-bridge.js';
// Quiet, model-free friction notes under the editor (loaded on every route).
import './friction-strip.js';
import {applySavedPalette} from './theme-editor.js';
try { applySavedPalette(); } catch {}

// Declare this layer before the older sheets so its important cockpit rules
// win the reversed important-layer order.
const layerOrder = document.createElement('style');
layerOrder.textContent = '@layer playground-cockpit;';
document.head.append(layerOrder);
// The Playground puts these two sheets in its head so the cockpit grid is in
// place before first paint. The build replaces that inline block with one
// hashed link[data-core-sources]. Other routes still load them here.
if (!document.querySelector('style[data-codefield-core],link[data-core-sources]')) {
  const sheet = document.createElement('link');
  sheet.rel = 'stylesheet';
  sheet.href = new URL('./core-foundation.css?v=20261210-3', import.meta.url).href;
  const cockpit = document.createElement('link');
  cockpit.rel = 'stylesheet';
  cockpit.href = new URL('./playground-cockpit.css?v=20261211-14', import.meta.url).href;
  document.head.append(sheet, cockpit);
}

// A small, stable command surface for the forthcoming voice client. All edits
// use the editor's normal insertion/undo pipeline; no simulated keystrokes.
export function executeCoreCommand(command, payload = {}) {
  const editor = activeEditor();
  if (!editor) return { ok: false, error: 'Open an editor first.' };
  switch (command) {
    case 'snapshot': return { ok: true, language: editor.getLanguage(), code: editor.getValue(), selection: editor.getSelection(), range: editor.getSelectionRange() };
    case 'insert': if (typeof payload.text !== 'string') return { ok: false, error: 'Text is required.' }; editor.insert(payload.text); break;
    case 'undo': editor.undo(); break;
    case 'redo': editor.redo(); break;
    case 'find': return { ok: editor.find(String(payload.text || '')) };
    case 'focus': editor.focus(); break;
    case 'run': {
      const run = [...document.querySelectorAll('#run, #test-run, [data-core-run]')].find(button => button.getClientRects().length && !button.disabled);
      if (!run) return {ok: false, error: 'No available Run action on this page.'};
      run.click(); break;
    }
    default: return { ok: false, error: 'Unknown editor command.' };
  }
  document.dispatchEvent(new CustomEvent('codefield:command-complete', {detail: {command}}));
  return { ok: true };
}
window.codefieldCore = Object.freeze({version: 1, execute: executeCoreCommand, spoken: spokenApi});

const prompts = [
  ['Explain selection', 'Explain the selected code, or the current code if nothing is selected. Follow its actual values and transformations. Distinguish observed results from your reasoning.'],
  ['Debug result', 'Use the current code and latest run or test result to diagnose the smallest likely issue. Quote the relevant line, explain why it fails, and propose a minimal fix that preserves the failing input. Do not hide the bug by changing test data. If the edge-case behavior is undefined, explain the choice. Do not claim you ran anything.'],
  ['Edge cases', 'Give three concrete edge cases for the current code or problem, with inputs and expected outputs. Explain which assumption each case tests.'],
  ['Trace the idea', 'Walk through the current code with one small concrete input. Show each important intermediate value. Label this as a reasoned walkthrough, not an execution recording.'],
  ['Improve safely', 'Review this code for clarity and efficiency. Explain the tradeoff and show a minimal suggested change. Preserve its behavior and list checks needed before accepting it.'],
  ['Next challenge', 'Give one small practice challenge based on this code or lesson, with an example and a hint. Keep the solution hidden.']
];

function mountTools() {
  const host = document.querySelector('.editor-panel > .editor-tools, .learn-workbench .workbench-head, .problem-head');
  if (!host || document.querySelector('.core-tools')) return;
  const tools = document.createElement('div');
  tools.className = 'core-tools';
  tools.setAttribute('aria-label', 'Code assistance');
  const title = document.createElement('strong');
  title.textContent = '✦ ASSIST'; tools.append(title);
  for (const [label, prompt] of prompts) {
    const action = document.createElement('button');
    action.type = 'button'; action.textContent = label;
    action.onclick = async () => {
      action.disabled = true;
      try {
        const coach = window.codefieldCoach;
        if (!coach) throw Error('Tutor is still loading. Try again in a moment.');
        await coach.open();
        await coach.ask(prompt);
      } catch (error) {
        status.textContent = error.message;
      } finally { action.disabled = false; }
    };
    tools.append(action);
  }
  const status = document.createElement('span');
  status.setAttribute('role', 'status');
  tools.append(status);
  if (!document.body.classList.contains('playground-page')) { host.after(tools); return; }
  const assist = document.createElement('button');
  assist.className = 'text-button assist-toggle';
  assist.type = 'button';
  assist.textContent = '✦ Assist';
  tools.id = 'editor-assistance';
  tools.popover = 'auto';
  assist.popoverTargetElement = tools;
  host.prepend(assist);
  host.after(tools);
  tools.addEventListener('beforetoggle', event => {
    if(event.newState !== 'open') return;
    const rect = assist.getBoundingClientRect();
    tools.style.left = Math.max(8, Math.min(rect.left, innerWidth - 278))+'px';
    tools.style.top = Math.max(8, Math.min(rect.bottom + 5, innerHeight - 292))+'px';
  });
}

function expandPanel(panel, trigger) {
  if (document.querySelector('.core-panel-dialog[open]')) return;
  const home = { parent: panel.parentElement, next: panel.nextSibling };
  const marker = document.createComment('expanded panel position');
  panel.before(marker);
  const dialog = document.createElement('dialog');
  dialog.className = 'core-panel-dialog';
  dialog.setAttribute('aria-label', trigger.dataset.panelTitle || 'Expanded panel');
  const header = document.createElement('header');
  const title = document.createElement('strong'); title.textContent = trigger.dataset.panelTitle;
  const close = document.createElement('button'); close.textContent = 'Close · Esc'; close.type = 'button';
  let restored = false;
  const restore = () => {
    if (restored) return;
    restored = true;
    panel.classList.remove('core-expanded-panel');
    if (home.parent?.isConnected) {
      const next = home.next?.parentNode === home.parent ? home.next : null;
      home.parent.insertBefore(panel, next);
    } else if (marker.isConnected) {
      marker.replaceWith(panel);
    }
    if (dialog.open) dialog.close();
    dialog.remove();
    trigger.focus();
  };
  close.onclick = restore; header.append(title, close);
  panel.classList.add('core-expanded-panel');
  dialog.append(header, panel); document.body.append(dialog);
  dialog.addEventListener('close', restore, {once: true});
  dialog.addEventListener('cancel', event => { event.preventDefault(); restore(); }, {once: true});
  dialog.showModal(); close.focus();
}

function mountExpanders() {
  // The method explorer has one layout: the split list and method card. It no
  // longer gets a long full-window copy, so do not mount an expand control.
  for (const [selector, title] of [['.compact-runner-panel', 'Run atlas and output'], ['.live-preview', 'Live result'], ['.insights-panel', 'Code insights'], ['.practice-output-panel', 'Test results'], ['.learn-workbench', 'Lesson checkpoint']]) {
    const panel = document.querySelector(selector);
    if (!panel || panel.querySelector(':scope > .core-expand')) continue;
    const action = document.createElement('button'); action.className = 'core-expand'; action.type = 'button';
    action.textContent = '⤢'; action.dataset.panelTitle = title;
    action.setAttribute('aria-label', 'Expand ' + title);
    action.onclick = () => expandPanel(panel, action); panel.prepend(action);
  }
}

function groupStudyTools() {
  const lesson = document.querySelector('.lesson-main');
  if (!lesson) return;
  const sections = [...lesson.children].filter(node => !node.matches('.core-study-tools') && (node.matches('.lesson-constellation-host, .recall-deck-host, .loop-mastery-host, .study-board-host, .learn-constellation, .recall-deck, .loop-mastery, .study-board') || node.querySelector('.learn-constellation, .recall-deck, .loop-mastery, .study-board')));
  if (!sections.length) return;
  const existing = lesson.querySelector('.core-study-tools');
  if (existing) { existing.append(...sections); return; }
  const details = document.createElement('details'); details.className = 'core-study-tools';
  const summary = document.createElement('summary'); summary.textContent = 'Study tools · concept map, recall and study ritual';
  details.append(summary); sections[0].before(details); details.append(...sections);
}

// Pages replace workspace nodes on lesson/problem changes. Batch enhancements
// once per animation frame and never observe text, styles or attribute churn.
let frame = 0;
const enhance = () => { mountTools(); mountExpanders(); groupStudyTools(); };
const observer = new MutationObserver(() => {
  if (frame) return;
  frame = requestAnimationFrame(() => { frame = 0; enhance(); });
});
observer.observe(document.body, {childList: true, subtree: true});
enhance();
