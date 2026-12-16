// The drop-in surface for an external voice client.
//
// A transcript is text, never code: it is read by the same grammar the voice
// workspace uses (src/voice-commands.js), destructive or large edits wait for a
// spoken or programmatic confirmation, and every applied edit goes through the
// editor's normal insert/undo pipeline. Recognition is pluggable: register any
// object with `createRecognizer(options)` and it is used when requested.

import { activeEditor } from '../src/active-editor.js';
import { executeCoreCommand } from './core-commands.js';
import { findVoiceMatches, parseVoiceCommand, resolveVoiceSelection } from '../src/voice-commands.js';
import { needsVoiceConfirmation } from '../src/voice-core.js';
import { normalizeRecognitionError } from '../src/voice-recognition.js';

const spokenProviders = new Map();
let activeRecognizer = null;
let pendingSpeak = null;
let lastRunState = null;
let lastRunComplete = null;
const runListeners = new Set();

const SPOKEN_LANGUAGES = { 'c plus plus': 'cpp', 'c sharp': 'csharp' };

function transcriptOf(event) {
  if (typeof event === 'string') return event.trim();
  return String(event?.results?.[0]?.[0]?.transcript ?? event?.transcript ?? '').trim();
}

function spokenCommand(transcript, editor) {
  const text = String(transcript || '').trim();
  if (!text) return { type: 'empty' };
  const command = parseVoiceCommand(text);
  if (command.type !== 'unknown') return command;
  if (/^run code[.!]?$/i.test(text)) return { type: 'run' };
  if (/^undo[.!]?$/i.test(text)) return { type: 'undo' };
  if (/^redo[.!]?$/i.test(text)) return { type: 'redo' };
  if (/^select all[.!]?$/i.test(text)) return { type: 'select-all' };
  if (/^go to (start|end)[.!]?$/i.test(text)) return { type: 'go-to', at: /start/i.test(text) ? 'start' : 'end' };
  if (/^tab[.!]?$/i.test(text)) return { type: 'insert-symbol', text: '  ' };
  const language = /^language (javascript|ruby|python|rust|c plus plus|c sharp|java|crystal|go|elixir)[.!]?$/i.exec(text);
  if (language) return { type: 'language', language: SPOKEN_LANGUAGES[language[1].toLowerCase()] || language[1].toLowerCase() };
  const insert = /^insert\s+(.+)$/i.exec(text);
  if (insert) return { type: 'insert', text: insert[1] };
  if (/^dot[.!]?$/i.test(text)) return { type: 'insert-symbol', text: '.' };
  void editor;
  return { type: 'unknown' };
}

// Preview a transcript without touching the editor.
export function planSpoken(transcript, code = '', caret = 0) {
  const command = spokenCommand(transcript);
  if (command.type === 'unknown' || command.type === 'empty') return { command, ok: false, error: 'Nothing recognizable was said.' };
  const selection = code ? resolveVoiceSelection(code, caret, command) : null;
  const needsConfirmation = command.type === 'insert' && needsVoiceConfirmation('insert', command.text);
  return { command, selection, needsConfirmation };
}

export function applySpoken(editor, transcript, { confirmed = false } = {}) {
  if (!editor) {
    // `run code` addresses the page, not the focused editor. Let it work on a
    // route where the runtime button is present but no editor currently has
    // focus, while every edit command still requires an editor.
    if (spokenCommand(transcript).type === 'run') return executeCoreCommand('run');
    return { ok: false, error: 'Open an editor first.' };
  }
  const { command, selection, needsConfirmation } = planSpoken(transcript, editor.getValue(), editor.getCaret());
  switch (command.type) {
    case 'empty':
    case 'unknown':
      return { ok: false, error: 'Nothing recognizable was said.' };
    case 'insert':
      if (needsConfirmation && !confirmed) return { ok: false, needsConfirmation: true, text: command.text, error: 'This edit needs confirmation.' };
      editor.insert(command.text);
      return { ok: true, message: 'Inserted dictated text.' };
    case 'insert-method':
      editor.insert('.' + command.name);
      return { ok: true, message: 'Inserted method: ' + command.name };
    case 'insert-symbol':
      editor.insert(command.text);
      return { ok: true, message: 'Inserted spoken text.' };
    case 'select-all':
      editor.selectRange(0, editor.getValue().length);
      return { ok: true, message: 'Selected all code.' };
    case 'go-to': {
      const at = command.at === 'start' ? 0 : editor.getValue().length;
      editor.selectRange(at, at);
      return { ok: true, message: 'Cursor moved.' };
    }
    case 'undo':
      editor.undo();
      return { ok: true, message: 'Undo requested.' };
    case 'redo':
      editor.redo();
      return { ok: true, message: 'Redo requested.' };
    case 'run':
      return executeCoreCommand('run');
    case 'language':
      return changeLanguage(command.language);
    default:
      if (selection) {
        editor.selectRange(selection.start, selection.end);
        return { ok: true, selection, message: 'Selected: ' + editor.getSelection() };
      }
      if (command.type === 'highlight-name') {
        const matches = findVoiceMatches(editor.getValue(), command.name);
        if (matches.length > 1) return { ok: false, matches, error: matches.length + ' matches; choose one.' };
        return { ok: false, error: 'No matching name found.' };
      }
      return { ok: false, error: 'That target is not available.' };
  }
}

function changeLanguage(language) {
  const select = [...document.querySelectorAll('select#language')].find(node => node.getClientRects().length);
  if (!select || ![...select.options].some(option => option.value === language)) return { ok: false, error: 'That language is not offered on this page.' };
  select.value = language;
  select.dispatchEvent(new Event('change', { bubbles: true }));
  return { ok: true, language, message: 'Language changed to ' + language + '.' };
}

function speak(text) {
  if (typeof speechSynthesis === 'undefined' || !text) return false;
  try {
    speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(String(text).slice(0, 2000));
    speechSynthesis.speak(utterance);
    pendingSpeak = utterance;
    utterance.onend = () => { if (pendingSpeak === utterance) pendingSpeak = null; };
    return true;
  } catch { return false; }
}

export function cancelSpeech() {
  if (typeof speechSynthesis !== 'undefined') { try { speechSynthesis.cancel(); } catch {} }
  pendingSpeak = null;
  return true;
}

export function readOutput() {
  const output = [...document.querySelectorAll('#output, .output-panel pre, .compact-runner-output pre')].find(node => node.getClientRects().length);
  return speak(output?.textContent || 'There is no output to read yet.');
}

export function listen(providerId, { timeoutMs = 15000, onPartial } = {}) {
  const provider = spokenProviders.get(providerId);
  if (!provider) return Promise.reject(new Error('No voice provider registered under "' + providerId + '".'));
  stopListening();
  return Promise.resolve(provider.createRecognizer({ locale: 'en-US' })).then(recognizer => new Promise((resolve, reject) => {
    activeRecognizer = recognizer;
    let settled = false;
    const done = (settle, value) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (activeRecognizer === recognizer) activeRecognizer = null;
      try { recognizer.stop?.(); } catch {}
      settle(value);
    };
    const timer = setTimeout(() => done(resolve, { transcript: '', stopped: true }), timeoutMs);
    recognizer.onresult = event => {
      const transcript = transcriptOf(event);
      if (!transcript) return;
      onPartial?.(transcript);
      done(resolve, { transcript, result: applySpoken(activeEditor(), transcript) });
    };
    recognizer.onerror = error => done(reject, new Error(normalizeRecognitionError(error).message || 'Speech recognition failed.'));
    try { recognizer.start?.(); } catch (error) { done(reject, error); }
  }));
}

export function stopListening() {
  if (!activeRecognizer) return false;
  try { activeRecognizer.stop?.(); } catch {}
  activeRecognizer = null;
  return true;
}

export function registerSpokenProvider(provider) {
  try {
    if (!provider || typeof provider.id !== 'string' || typeof provider.createRecognizer !== 'function') return false;
    spokenProviders.set(provider.id, provider);
    document.dispatchEvent(new CustomEvent('codefield:voice-provider', { detail: { id: provider.id } }));
    return true;
  } catch { return false; }
}

function recordRun(type, detail = {}) {
  if (type === 'state') {
    lastRunState = detail;
    if (detail.state === 'start') lastRunComplete = null;
  } else {
    lastRunComplete = detail;
  }
  for (const listener of runListeners) {
    try { listener({ ...detail, type }); } catch {}
  }
}

if (typeof document !== 'undefined') {
  document.addEventListener('codefield:run-state', event => recordRun('state', event.detail || {}));
  document.addEventListener('codefield:run-complete', event => recordRun('complete', event.detail || {}));
}

export const spokenApi = Object.freeze({
  schema: 1,
  providers: () => [...spokenProviders.values()].map(({ id, label, transport }) => ({ id, label, transport })),
  register: registerSpokenProvider,
  unregister: id => spokenProviders.delete(String(id)),
  listen,
  stop: stopListening,
  speak,
  cancelSpeech,
  readOutput,
  // Run status is additive: listeners still get the document events directly.
  runStatus: () => ({ state: lastRunState, complete: lastRunComplete }),
  onRun: listener => {
    if (typeof listener !== 'function') return () => {};
    runListeners.add(listener);
    return () => runListeners.delete(listener);
  },
  // Preview what a transcript would do without touching the editor.
  plan: transcript => {
    const editor = activeEditor();
    const plan = planSpoken(transcript, editor?.getValue() || '', editor?.getCaret() || 0);
    return { ...plan, message: plan.error || plan.command.type };
  },
  apply: (transcript, options) => applySpoken(activeEditor(), transcript, options)
});
