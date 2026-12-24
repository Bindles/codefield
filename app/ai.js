import { copyText } from './clipboard.js';
if (globalThis.__cfRouteStyles?.ensureLazy) await globalThis.__cfRouteStyles.ensureLazy();
import {coachPanel} from './coach-panel.js';
import {formatCoachContext, shareableCoachContext} from './ai-context.js';
import {coachLadderContext} from './coach-ladder.js';
import {activeEditor} from '../src/active-editor.js';
import {brainRecovery} from './brain-model.js';
import {browserProviders, chatResponse, discover, askConnected} from './connection.js';
import {FREE_ONLINE_PROVIDER, FREE_ONLINE_MODEL, FREE_ONLINE_ROUTES} from './free-ai.js';
import {AI_SETTINGS_KEY, AI_LEGACY_SETTINGS_KEY, DEFAULT_AI_SETTINGS, savedChoiceFallsToFree} from './ai-defaults.js';
import {
  HELP_STALL_TIMEOUT_MS,
  shouldFallbackToOffline,
  helpFailureReason,
  helpFallbackLabel,
  helpFallbackNotice
} from './ai-fallback.js';
import {ambientStatus, ambientTaskForLabel} from './ai-ambient.js';
import {OFFLINE_PROVIDER, resetOfflineSession} from './offline-coach.js';
import { drills } from './ai-drills.js';
import { CHAT_KEY, SUMMARY_KEY, compactHistory, summaryText } from './chat-history.js';
import { LOCAL_PROVIDERS, probeLocalModels, describeLocal } from './local-models.js';
import { renderMarkdown } from './markdown.js';
import { highlightCode } from './code-tokens.js';
import { apiBase, modelCandidates, STRATA_DESKTOP, STRATA_TERMINAL } from './provider-utils.js';
import { hostedCoachProvider } from './hosted-coach.js';

const settingsKey = AI_SETTINGS_KEY;
const fallbackProviders = [
  ...LOCAL_PROVIDERS.slice(0, 3),
  { id: 'llamacpp', label: 'llama.cpp', kind: 'openai', baseUrl: 'http://127.0.0.1:8080/v1', note: 'llama-server.' },
  { id: 'custom', label: 'Custom', kind: 'openai', baseUrl: 'http://127.0.0.1:8000/v1', note: 'Any OpenAI-compatible server.' }
];

const levelBrief = {
  guided: 'Teach Socratically. Ask one focused question before giving code, and reveal at most one hint at a time. Never paste a complete solution unless the learner explicitly asks for it twice.',
  balanced: 'Explain the idea first, then give a short example. Offer a complete solution only when the learner asks for one.',
  expert: 'Be direct and assume fluency. Skip beginner explanations unless the learner asks for them.'
};

const quickActions = {
  practice: [
    ['Hint, not the answer', 'Give me a hint for this problem that does not reveal the full solution. Point at the next thing I should try.'],
    ['Review my code', 'Review my current solution. Say what works, what breaks, and the smallest next fix. Do not rewrite it unless I ask.'],
    ['Why is it failing?', 'My tests are failing. Use the test results in the context to explain the most likely cause, then ask me one question that helps me find it.'],
    ['Complexity', 'What are the time and space complexity of my current solution? Show the reasoning briefly.'],
    ['Edge cases', 'List the edge cases I should test next, ordered by how likely they are to break my code.']
  ],
  lesson: [
    ['Unstick me', 'I am working on the checkpoint. Give me one small next step, not the solution.'],
    ['Explain simpler', 'Explain the main idea of this lesson in plain language, with one tiny example.'],
    ['Check my attempt', 'Look at my checkpoint attempt. Tell me what is right, what is missing, and one question to consider. Do not give the answer.'],
    ['Quiz me', 'Ask me three short questions that test whether I understood this lesson. Wait for my answers.'],
    ['Go deeper', 'What is one subtle thing about this topic that beginners usually get wrong?']
  ],
  playground: [
    ['Explain this code', 'Explain what my current code does, line by line, in plain language.'],
    ['Find a bug', 'Look for likely bugs in my current code. Ask me what I expected before you reveal a fix.'],
    ['Make it clearer', 'Suggest three small readability improvements to my code. Show the smallest diff that helps.'],
    ['Add tests', 'Write a few small test cases for my code, including one edge case I probably missed.'],
    ['Teach this code', 'Teach the main concept with a worked example and a short exercise.'],
    ['Debug last run', 'Use the latest result to diagnose the problem and suggest a minimal check.'],
    ['Challenge hint', 'Give a hint for the current challenge.'],
    ['What next?', 'Given where I am, what is one concrete thing I should learn or try next?']
  ]
};

function savedSettings() {
  const current = JSON.parse(localStorage.getItem(settingsKey) || 'null');
  if (current) {
    if (current.apiKey) {
      sessionStorage.setItem('codefield.tabKey.' + current.provider + '.' + (current.baseUrl || ''), current.apiKey);
      delete current.apiKey;
      localStorage.setItem(settingsKey, JSON.stringify(current));
    }
    return current;
  }
  const old = JSON.parse(localStorage.getItem(AI_LEGACY_SETTINGS_KEY) || 'null');
  if (!old) return {};
  const provider = ['openai','remote'].includes(old.provider)
    ? (/^https:/.test(old.base) ? 'hosted' : 'strata') : old.provider;
  return {provider, baseUrl:old.base, model:old.model};
}

function readSettings() {
  try {
    return { ...DEFAULT_AI_SETTINGS, ...savedSettings() };
  } catch {
    return { ...DEFAULT_AI_SETTINGS };
  }
}

function readChat() {
  try {
    const saved = JSON.parse(localStorage.getItem(CHAT_KEY) || '[]');
    return Array.isArray(saved) ? saved.filter(message => message && message.content) : [];
  } catch {
    return [];
  }
}

function readSummary() {
  try {
    return JSON.parse(localStorage.getItem(SUMMARY_KEY) || '{}') || {};
  } catch {
    return {};
  }
}

const escapeHtml = text => String(text).replace(/[&<>"]/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[character]));

// Experimental work view flag for AI Chat. Off by default and checked without
// importing the adapter or view, so current chat behaviour is unchanged.
function aiWorkEnabled() {
  try {
    if (new URLSearchParams(location.search).get('aiwork') === '1') return true;
    return localStorage.getItem('codefield.aiwork.v1') === '1';
  } catch {
    return false;
  }
}

export function initCoach({ context = () => ({}), insert = null } = {}) {
  if (document.querySelector('#coach')) return null;
  const pageMode = location.pathname.endsWith('learn.html') ? 'lesson' : location.pathname.endsWith('problems-v2.html') ? 'practice' : 'playground';
  const settings = readSettings();
  // One transcript shared by every page, folded into a running summary as it
  // grows, so a session that crosses pages keeps its context.
  settings.messages = readChat();
  let conversationSummary = readSummary();
  let providers = [...fallbackProviders, ...browserProviders];
  let backend = false;
  let ambient = { ready: false, provider: null, model: null, label: '' };
  let ambientCheckedAt = 0;
  let ambientRefreshing = null;
  const ambientProvider = () => ({ id: 'ambient', label: 'Codefield AI (server)', kind: 'ambient', baseUrl: '', note: 'Uses the model available on this server. No browser key needed.' });
  let models = [];
  let streaming = false;
  let controller = null;
  let lastAssistant = null;
  let renderTimer = 0;
  let modelRequest = 0;
  let stagedRequest = null;

  const aside = document.createElement('aside');
  aside.className = 'coach';
  aside.id = 'coach';
  aside.setAttribute('aria-label', 'AI coach');
  aside.setAttribute('aria-hidden', 'true');
  aside.innerHTML = coachPanel;
  aside.querySelector('.coach-heading strong').textContent = 'Codefield Brain';
  document.body.append(aside);

  const $ = selector => aside.querySelector(selector);
  // The tutor never reflows the page: it floats over the layout like a glass
  // tile that slots into the corner. The dock button only picks the edge.
  const dockButton = $('#coach-dock');
  const peekButton = $('#coach-peek');
  let side = 'right';
  let chosenSide = false;
  const sideKey = `codefield.coach.side.${pageMode}`;
  try {
    const savedSide = localStorage.getItem(sideKey);
    if (savedSide === 'left' || savedSide === 'right') { side = savedSide; chosenSide = true; }
  } catch {}
  let peek = false;
  const applyDock = () => {
    // Slot the panel in at the top of the workspace itself, so it shares an
    // edge with the editor instead of cutting through the toolbar.
    const lessonBench = document.querySelector('.learn-workbench');
    const anchor = lessonBench
      || document.querySelector('.editor-panel')
      || document.querySelector('.practice-display');
    const box = anchor?.getBoundingClientRect();
    const top = box ? Math.max(64, Math.round(box.top)) : 92;
    document.documentElement.style.setProperty('--coach-top', `${top}px`);
    // Fit the panel into the gap beside the code, never across it. A lesson's
    // workbench is the only editor that matters there; its example snippets
    // are not the thing being written.
    const bench = document.querySelector('.learn-workbench');
    const editors = (bench
      ? [bench.querySelector('.code-editor, .code-input')]
      : ['#practice-editor', '.code-editor', '.code-input'].map(selector => document.querySelector(selector))
    ).filter(Boolean);
    const boxes = editors.map(el => el.getBoundingClientRect());
    const code = boxes.length ? {
      left: Math.min(...boxes.map(box => box.left)),
      right: Math.max(...boxes.map(box => box.right))
    } : null;
    const gapRight = code ? Math.round(window.innerWidth - code.right - 16) : 999;
    const gapLeft = code ? Math.round(code.left - 16) : 999;
    const fitsRight = !code || gapRight >= 240;
    const fitsLeft = !code || gapLeft >= 240;
    // With no free column at all a side strip would sit on the code, so the
    // panel becomes the compact bottom sheet instead (still an overlay).
    const sheetMode = code ? !fitsRight && !fitsLeft : window.innerWidth <= 760;
    let width = 404;
    if (code && !sheetMode) {
      if (chosenSide && ((side === 'right' && fitsRight) || (side === 'left' && fitsLeft))) {
        width = Math.min(404, side === 'right' ? gapRight : gapLeft);
      } else if (fitsRight && (!fitsLeft || gapRight >= gapLeft)) {
        side = 'right';
        width = Math.min(404, gapRight);
      } else {
        side = 'left';
        width = Math.min(404, gapLeft);
      }
    }
    document.documentElement.classList.toggle('coach-sheet', sheetMode);
    if (dockButton) {
      const otherFits = !sheetMode && (side === 'right' ? fitsLeft : fitsRight);
      // A switch with nowhere to go is not a control; hide it rather than
      // showing a button that can never act.
      dockButton.hidden = !otherFits;
      dockButton.disabled = !otherFits;
      dockButton.setAttribute('aria-disabled', String(!otherFits));
      if (!otherFits) dockButton.title = 'No room beside the code on that side';
    }
    document.documentElement.style.setProperty('--coach-width', `${Math.round(width)}px`);
    document.documentElement.classList.toggle('coach-left', side === 'left');
    document.documentElement.classList.toggle('coach-right', side === 'right');
    document.documentElement.classList.toggle('coach-peek', peek);
    if (dockButton) {
      const label = side === 'left' ? 'Move the tutor to the right' : 'Move the tutor to the left';
      dockButton.setAttribute('aria-label', label);
      if (!dockButton.disabled) dockButton.title = label;
      dockButton.textContent = side === 'left' ? '⇥' : '⇤';
      dockButton.setAttribute('aria-pressed', String(side === 'left'));
    }
    if (peekButton) {
      const label = peek ? 'Show the tutor fully' : 'See the code behind';
      peekButton.setAttribute('aria-pressed', String(peek));
      peekButton.setAttribute('aria-label', label);
      peekButton.title = label;
    }
  };
  applyDock();
  // The editor settles after fonts and layout; refit when its box changes.
  if ('ResizeObserver' in window) {
    const fit = new ResizeObserver(() => applyDock());
    document.querySelectorAll('.code-editor, .code-input, #practice-editor, .learn-workbench, .editor-panel, .practice-display, main').forEach(el => fit.observe(el));
  }
  if (document.fonts?.ready) document.fonts.ready.then(() => applyDock()).catch(() => {});
  window.addEventListener('load', () => applyDock());
  dockButton?.addEventListener('click', () => {
    if (dockButton.disabled) return;
    side = side === 'left' ? 'right' : 'left';
    chosenSide = true;
    try { localStorage.setItem(sideKey, side); } catch {}
    applyDock();
  });
  peekButton?.addEventListener('click', () => { peek = !peek; applyDock(); });

  const status = $('#coach-status');
  const log = $('#coach-log');
  const input = $('#coach-input');
  const send = $('#coach-send');
  const stop = $('#coach-stop');
  const providerSelect = $('#coach-provider');
  const modelInput = $('#coach-model');
  const freePicker = $('#coach-free-model');
  freePicker.add(new Option('Auto · Nemotron 3.5 Super first', ''));
  for (const route of FREE_ONLINE_ROUTES) freePicker.add(new Option(route.label, route.model));
  freePicker.value = settings.freeModel || '';
  if (freePicker.selectedIndex < 0) freePicker.selectedIndex = 0;
  const freeModel = () => freePicker.value || FREE_ONLINE_MODEL;
  const describeFree = () => {
    $('#coach-free-info').textContent = (freePicker.value.startsWith('koboldcpp/')
      ? 'Qwen uses volunteer workers on AI Horde. Only send public material.'
      : freePicker.value ? 'Uses this free Kilo model only.' : 'Automatically tries other free Kilo models if busy.')
      + ' No key needed. The offline coach takes over if unavailable. Keep secrets out of messages.';
  };
  describeFree();
  freePicker.onchange = () => {
    modelInput.value = settings.model = freeModel();
    describeFree();
    setStatus('Free · '+freePicker.selectedOptions[0].textContent, 'ok');
    persist();
  };
  const modelList = $('#coach-models');
  const baseInput = $('#coach-base');
  const keyInput = $('#coach-key');
  const keyField = $('#coach-key-field');
  const includeCode = $('#coach-include');
  const levelSelect = $('#coach-level');
  const toggle = document.querySelector('#coach-toggle');
  const connect = $('#gemini-connect');
  status.setAttribute('role','status');
  toggle?.setAttribute('aria-controls','coach');
  toggle?.setAttribute('aria-expanded','false');

  providerSelect.innerHTML = providers.map(provider => `<option value="${provider.id}">${escapeHtml(provider.label)}</option>`).join('');
  providerSelect.value = settings.provider;
  modelInput.value = settings.provider === 'free' ? freeModel() : settings.model;
  baseInput.value = settings.baseUrl;
  const keySlot = () => 'codefield.tabKey.' + providerSelect.value + '.' + baseInput.value.trim();
  const profileSlot = id => settingsKey + '.profile.' + id;
  try { keyInput.value = sessionStorage.getItem(keySlot()) || ''; } catch {}
  includeCode.checked = settings.includeCode;
  levelSelect.value = settings.level;
  $('#coach-think').checked = settings.think === true;

  const persist = () => {
    try {
      sessionStorage.setItem(keySlot(), keyInput.value.trim());
      if (hostedCoachProvider(providerSelect.value)) {
        localStorage.setItem(profileSlot(providerSelect.value), JSON.stringify({
          baseUrl: baseInput.value.trim(), model: modelInput.value.trim()
        }));
      }
      localStorage.setItem(settingsKey, JSON.stringify({
        provider: providerSelect.value,
        freeModel: freePicker.value,
        model: modelInput.value.trim(),
        baseUrl: baseInput.value.trim(),
        level: levelSelect.value,
        includeCode: includeCode.checked,
        think: $('#coach-think').checked,
        offlinePinned: settings.offlinePinned === true
      }));
    } catch {}
    try {
      const compacted = compactHistory(settings.messages, {keep: 24, carried: conversationSummary});
      settings.messages = compacted.messages;
      conversationSummary = compacted.summary;
      localStorage.setItem(CHAT_KEY, JSON.stringify(compacted.messages));
      localStorage.setItem(SUMMARY_KEY, JSON.stringify(compacted.summary));
    } catch {}
  };

  let verified=false;
  let triedLocal=false;
  let suggestedLocal=null;
  let setupRequested = false;
  function showView(view, {automatic = false} = {}){
    if (automatic && setupRequested && view === 'chat') return;
    if (!automatic) setupRequested = view === 'setup' && aside.classList.contains('open');
    $('#coach-connection').hidden=view!=='setup';
    $('#coach-conversation').hidden=view!=='chat';
    for(const button of aside.querySelectorAll('[data-view]')){
      button.setAttribute('aria-pressed',String(button.dataset.view===view));
    }
  }
  for(const button of aside.querySelectorAll('[data-view]')){
    button.onclick=()=>showView(button.dataset.view);
  }
  showView('setup');
  const setStatus = (text, tone = '') => {
    status.textContent = text;
    status.dataset.tone = tone;
    if(toggle){
      toggle.textContent=verified?'✓ Brain':'✦ Brain';
      toggle.title=text;
    }
  };

  const updateKeyVisibility = () => {
    const provider = providers.find(item => item.id === providerSelect.value);
    const profile = hostedCoachProvider(providerSelect.value);
    const serverAI = provider?.id === 'ambient';
    const offline = provider?.id === OFFLINE_PROVIDER.id;
    const free = provider?.id === FREE_ONLINE_PROVIDER.id;
    keyField.hidden = serverAI || offline || free || !provider || provider.kind === 'ollama';
    $('#gemini-setup').hidden = serverAI || offline || free || provider?.id !== 'gemini';
    $('#coach-address').hidden = serverAI || offline || free || provider?.id === 'gemini' || Boolean(profile && !profile.editableBase);
    baseInput.disabled = $('#coach-address').hidden;
    modelInput.readOnly = serverAI || offline || free;
    connect.hidden = serverAI || offline || free;
    const detect = $('#coach-detect');
    if (detect) detect.hidden = serverAI || offline || free || Boolean(profile);
    const hostedHelp = $('#coach-hosted-note');
    hostedHelp.hidden = !profile;
    if (profile) {
      hostedHelp.querySelector('span').textContent = profile.note;
      hostedHelp.querySelector('a').href = profile.keyUrl;
    }
    const note = $('#coach-offline-note');
    if (note) note.hidden = !offline;
    const freeNote = $('#coach-free-note');
    if (freeNote) freeNote.hidden = !free;
    const preferences = $('#coach-settings');
    if (preferences) preferences.hidden = offline || free;
    const heading = $('#coach-connection h2');
    if (heading) heading.textContent = offline ? 'Free coach · no key needed' : free ? 'Free public AI · no key' : serverAI ? 'Server AI is ready' : 'Connect your tutor';
  };

  function renderQuick() {
    let mode = 'playground';
    try {
      mode = context().mode || 'playground';
    } catch {}
    const actions = [...(quickActions[mode] || quickActions.playground)];
    actions.push(
      ['Session recap','Summarize what I have attempted, what the evidence shows, and one next step. Do not claim a run that did not happen.'],
      ['Quick briefing','Give me two sentences: what this task practices and one thing to notice while starting. Do not reveal a solution.'],
      ['Syntax lesson','Teach one useful feature of my current language with a runnable example and a practice question.'],
      ['Recommend a problem','Recommend a specific LeetCode problem for my current topic and level. Explain the skill it practices and give a first hint.']
    );
    if (mode !== 'playground') actions.push(...drills);
    $('#coach-quick').innerHTML = '';
    const offline = providerSelect.value === OFFLINE_PROVIDER.id;
    const offlineLabels = {'Add tests': 'Plan tests', 'Make it clearer': 'Readability checks'};
    for (const [label, prompt] of actions) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'coach-quick-button';
      button.textContent = offline ? offlineLabels[label] || label : label;
      button.onclick = () => ask(prompt, label);
      $('#coach-quick').append(button);
    }
  }

  function addMessage(role, text, { pending = false } = {}) {
    log.querySelector('.coach-empty')?.remove();
    const article = document.createElement('article');
    article.className = `coach-message coach-message--${role}`;
    const meta = document.createElement('div');
    meta.className = 'coach-message-meta';
    meta.innerHTML = `<span>${role === 'assistant' ? 'Coach' : 'You'}</span>`;
    const body = document.createElement('div');
    body.className = 'coach-message-body';
    article.append(meta, body);
    if (role === 'assistant' && !pending) {
      const actions = document.createElement('div');
      actions.className = 'coach-message-actions';
      const copy = document.createElement('button');
      copy.type = 'button';
      copy.className = 'text-button';
      copy.textContent = 'Copy';
      copy.onclick = async () => {
        if (await copyText(body.dataset.raw || body.textContent || '')) {
          copy.textContent = 'Copied';
          setTimeout(() => { copy.textContent = 'Copy'; }, 1500);
        } else {
          copy.textContent = 'Copy failed';
        }
      };
      actions.append(copy);
      article.append(actions);
    }
    if (pending) {
      body.innerHTML = '<span class="coach-thinking"><i></i><i></i><i></i></span>';
    } else if (role === 'assistant') {
      body.dataset.raw = text;
      body.innerHTML = renderMarkdown(text);
      decorateCodeBlocks(body);
    } else {
      body.textContent = text;
    }
    log.append(article);
    log.scrollTop = log.scrollHeight;
    return { article, body };
  }

  function decorateCodeBlocks(root) {
    for (const pre of root.querySelectorAll('pre.md-code')) {
      if (pre.dataset.ready) continue;
      pre.dataset.ready = '1';
      const code = pre.querySelector('code');
      if (code && !code.dataset.tokens) {
        code.dataset.tokens = '1';
        const painted = highlightCode(code.textContent, pre.dataset.language || '');
        if (painted) code.innerHTML = painted;
      }
      const bar = document.createElement('div');
      bar.className = 'md-code-bar';
      const label = document.createElement('span');
      label.textContent = pre.dataset.language || 'code';
      bar.append(label);
      const copy = document.createElement('button');
      copy.type = 'button';
      copy.className = 'md-code-action';
      copy.textContent = 'Copy';
      copy.onclick = async () => {
        if (await copyText(pre.querySelector('code').textContent)) {
          copy.textContent = 'Copied';
          setTimeout(() => { copy.textContent = 'Copy'; }, 1400);
        }
      };
      bar.append(copy);
      if (pre.querySelector('code') && activeEditor()) {
        const review=document.createElement('button');review.type='button';review.className='md-code-action';review.textContent='Review change';
        review.onclick=async()=>{try{const{reviewBrainChange}=await import('./brain.js');reviewBrainChange(pre.querySelector('code').textContent)}catch(error){notify(error.message,true)}};
        bar.append(review);
      }
      if (insert) {
        const apply = document.createElement('button');
        apply.type = 'button';
        apply.className = 'md-code-action';
        apply.textContent = 'Insert';
        apply.onclick = () => {
          insert(pre.querySelector('code').textContent);
          notify('Inserted into the editor.');
          close();
        };
        bar.append(apply);
      }
      pre.prepend(bar);
    }
  }

  function renderHistory() {
    log.replaceChildren();
    if (!settings.messages.length) {
      const empty = document.createElement('div');
      empty.className = 'coach-empty';
      empty.innerHTML = providerSelect.value === OFFLINE_PROVIDER.id
        ? `<p><strong>The free coach is ready.</strong></p><p>No API key and no model server. Ask a concept question, request a quiz, or get a practice recommendation grounded in this workspace.</p><div class="coach-empty-examples" aria-label="Try one of these questions">${['What is a sliding window?', 'How do I loop in Rust?', 'Quiz me', 'Recommend a problem for hash maps'].map(text => `<button type="button" class="coach-example" data-coach-example="${text}">${text}</button>`).join('')}</div>`
        : `<p><strong>What are you working on?</strong></p><p>Ask about your code, explore a language, or choose a practice problem.</p>`;
      if (providerSelect.value === FREE_ONLINE_PROVIDER.id) {
        empty.innerHTML = '<p><strong>What would you like to try?</strong></p><p>Ask for a hint or a tiny experiment. Your question goes to a public model. Code sharing starts off.</p>';
        const examples = document.createElement('div');
        examples.className = 'coach-empty-examples';
        const prompts = pageMode === 'practice'
          ? ['How do I trace a small input?', 'Give me a hint without solving it', 'How do I choose an edge case?']
          : ['Give me a tiny prediction exercise', 'How do I trace a variable?', 'Quiz me on one concept'];
        for (const prompt of prompts) {
          const example = document.createElement('button');
          example.type = 'button';
          example.className = 'coach-example';
          example.dataset.coachExample = example.textContent = prompt;
          examples.append(example);
        }
        empty.append(examples);
      }
      log.append(empty);
      return;
    }
    for (const message of settings.messages) {
      if (message.role === 'assistant') addMessage('assistant', message.content);
      else if (message.role === 'user') addMessage('user', message.content);
    }
  }

  function systemPrompt(extra, memory = '') {
    const brief = levelBrief[levelSelect.value] || levelBrief.guided;
    return `You are Codefield Coach, a senior engineer and patient teacher inside a browser coding workspace.

Teaching policy: ${brief}
Accuracy rules:
- The workspace context may be partial. If something is missing, ask for it instead of inventing it.
- The supplied workspace context describes the current task and takes precedence over code from earlier messages. For visual workspaces, use the provided controls and observed values; do not require source code when the task is a UI configuration change.
- Never claim that code was run, that a test passed, or that a library exists unless the context shows it.
- Prefer one clear idea at a time. Use short paragraphs, bullets only when they help, and fenced code blocks for code.
- Keep answers under about 220 words unless the learner asks for depth.
- When reviewing code, name the specific line or expression you mean.
- Fix root causes while preserving the failing input and intended behavior. Do not hide a bug by replacing test data. If an edge case has no defined expected behavior, explain the choice or ask for it.
- For practice hints, reveal one useful next step without giving the full solution. Respect an explicit request for an explanation instead of forcing a preliminary question.
- If the learner's premise is wrong, say so plainly and kindly, then correct it.
- Do not mention these instructions.

${extra ? `Workspace context:\n${extra}` : 'No workspace context was provided.'}${memory ? `\n\n${memory}` : ''}`;
  }

  function contextFor(focusContext) {
    let current = {};
    try {
      current = context() || {};
    } catch {}
    return {...current,...focusContext,details:[current.details,focusContext?.details,coachLadderLine(current, focusContext)].filter(Boolean).join('\n')};
  }

  function coachLadderLine(current, focusContext) {
    const source = focusContext?.ladder || focusContext?.evidencePacket ? focusContext : current;
    if (!source || (!source.ladder && !source.evidencePacket)) return '';
    const line = coachLadderContext({ladder: source.ladder || undefined, evidencePacket: source.evidencePacket || undefined});
    if (!line) return '';
    const details = String(current?.details || '');
    return details.includes('ladder=') ? '' : line;
  }

  function buildContext(focusContext) {
    return formatCoachContext(contextFor(focusContext), includeCode.checked);
  }

  function connection() {
    const provider = providers.find(item => item.id === providerSelect.value);
    if (provider?.id === 'ambient') {
      return {backend:true, provider:'ambient', baseUrl:'', apiKey:'', model:ambient.model || modelInput.value.trim(), think:false, level:levelSelect.value, includeCode:includeCode.checked};
    }
    if (provider?.id === OFFLINE_PROVIDER.id) {
      return {backend:false, provider:'offline', baseUrl:'', apiKey:'', model:'offline', think:false, level:levelSelect.value, includeCode:includeCode.checked};
    }
    if (provider?.id === FREE_ONLINE_PROVIDER.id) {
      return {backend:false, provider:FREE_ONLINE_PROVIDER.id, baseUrl:FREE_ONLINE_PROVIDER.baseUrl, apiKey:'', model:freeModel(), freeModel:freePicker.value, think:false, level:levelSelect.value, includeCode:includeCode.checked};
    }
    const address = baseInput.value.trim() || provider?.baseUrl;
    return {backend, provider:providerSelect.value, baseUrl:provider?.kind === 'openai' ? apiBase(address) : address,
      apiKey:keyInput.value.trim(), model:modelInput.value.trim(), think:$('#coach-think').checked, level:levelSelect.value, includeCode:includeCode.checked};
  }

  function restoreModelConnection(saved) {
    if (!saved || !providers.some(provider => provider.id === saved.provider)) return false;
    providerSelect.value = saved.provider;
    settings.provider = saved.provider;
    settings.model = saved.model || '';
    settings.baseUrl = saved.baseUrl || '';
    baseInput.value = saved.baseUrl || '';
    modelInput.value = saved.model || '';
    keyInput.value = saved.apiKey || '';
    settings.offlinePinned = saved.provider === OFFLINE_PROVIDER.id;
    if (saved.provider === FREE_ONLINE_PROVIDER.id) {
      modelInput.value = freeModel();
      baseInput.value = FREE_ONLINE_PROVIDER.baseUrl;
      includeCode.checked = false;
      settings.includeCode = false;
    }
    updateKeyVisibility();
    showView('chat');
    persist();
    return true;
  }

  let workCardModule = null;
  function workRouteLabel(connectionInfo) {
    const provider = connectionInfo?.provider || '';
    const providerName = provider === OFFLINE_PROVIDER.id
      ? 'Offline coach'
      : (providers.find(item => item.id === provider)?.label
        || providerSelect.selectedOptions?.[0]?.textContent?.trim()
        || provider
        || 'AI coach');
    const model = provider === 'ambient'
      ? (ambient.model || ambient.label || connectionInfo?.model || '')
      : (connectionInfo?.model || '');
    return model && model !== providerName ? `${providerName} · ${model}` : providerName;
  }
  async function beginChatWork(pending, connectionInfo) {
    if (!aiWorkEnabled()) return null;
    try {
      workCardModule ||= import('./ai-run-card.js');
      const module = await workCardModule;
      const card = module.createChatWorkCard({log, before: pending?.article, title: 'AI Chat'});
      card.begin(workRouteLabel(connectionInfo));
      return card;
    } catch {
      workCardModule = null;
      return null;
    }
  }

  async function answerOfflineInPlace(pending, question, label, focusContext, notice = '', retryConnection = null, work = null) {
    const evidenceContext = contextFor(focusContext);
    // Offline analysis runs in this browser. Include code controls what the
    // external connection receives, so local help can still inspect the run.
    const fallbackMessages = settings.messages.filter(message => message.content).slice(-12)
      .map(message => ({role: message.role, content: message.content}));
    if (fallbackMessages.at(-1)?.role === 'user') fallbackMessages[fallbackMessages.length - 1] = {role: 'user', content: question};
    else fallbackMessages.push({role: 'user', content: question});
    const response = await chatResponse({
      backend: false,
      provider: OFFLINE_PROVIDER.id,
      baseUrl: '',
      apiKey: '',
      model: 'offline',
      stream: false,
      label,
      ambientTask: ambientTaskForLabel(label),
      ambientContext: shareableCoachContext(evidenceContext, true),
      includeCode: true,
      messages: fallbackMessages
    });
    if (!response.ok) throw new Error(`Offline coach returned HTTP ${response.status}.`);
    const data = await response.json().catch(() => ({}));
    const answer = String(data.text || '').trim();
    if (!answer) throw new Error('The offline coach returned no text.');
    const shown = notice ? `> ${notice}\n\n${answer}` : answer;
    pending.body.dataset.raw = shown;
    pending.body.innerHTML = renderMarkdown(shown);
    decorateCodeBlocks(pending.body);
    if (work) {
      work.markRoute(notice ? 'Offline coach · free fallback' : 'Offline coach');
      work.answerStarted('Answer', 'The offline coach answered.');
      work.answered();
    }
    if (!pending.article.querySelector('.coach-message-actions')) {
      const actions = document.createElement('div');
      actions.className = 'coach-message-actions';
      const copy = document.createElement('button');
      copy.type = 'button';
      copy.className = 'text-button';
      copy.textContent = 'Copy';
      copy.onclick = async () => {
        if (await copyText(shown)) {
          copy.textContent = 'Copied';
          setTimeout(() => { copy.textContent = 'Copy'; }, 1500);
        } else { copy.textContent = 'Copy failed'; }
      };
      actions.append(copy);
      if (notice) {
        const retry = document.createElement('button');
        retry.type = 'button';
        retry.className = 'text-button';
        retry.textContent = 'Retry with model';
        retry.onclick = () => {
          if (retryConnection) restoreModelConnection(retryConnection);
          ask(question, label, focusContext);
        };
        actions.append(retry);
      }
      pending.article.append(actions);
    }
    if (pending.message) pending.message.content = shown;
    persist();
    return shown;
  }

  async function ask(text, label = '', focusContext = null, task = '', {offline = false} = {}) {
    if (streaming) { open(); if(!input.value.trim())input.value=String(text || ''); notify('A response is running. Your next request is in the composer.'); return; }
    const question = String(text || '').trim();
    if (!question) return;
    if (!focusContext && stagedRequest?.question===question)focusContext=stagedRequest.focusContext;
    const editor = activeEditor();
    const mentionsEditor = Boolean(editor && /\b(?:it|this|that|my code|the code|selection|this line|my function|checkpoint|attempt|failing|failure|error|wrong)\b/i.test(question));
    const aboutEditor = Boolean(focusContext) || mentionsEditor;
    if (!focusContext && mentionsEditor) focusContext = {code:editor.getValue(),selection:editor.getSelection(),language:editor.getLanguage()};
    const selected = providerSelect.value;
    const profile = hostedCoachProvider(selected);
    const needsKey = Boolean(profile || ['gemini', 'hosted'].includes(selected));
    const model = selected === OFFLINE_PROVIDER.id ? 'offline' : modelInput.value.trim();
    const needsSetup = !model || (needsKey && !keyInput.value.trim()) || (selected === 'ambient' && !ambient.ready);
    const online = typeof navigator === 'undefined' ? true : navigator.onLine !== false;
    const needsNetwork = needsKey || selected === FREE_ONLINE_PROVIDER.id;
    const offlineReason = offline ? 'Answered by the offline coach.'
      : !online && needsNetwork ? helpFallbackNotice('offline')
      : aboutEditor && !includeCode.checked ? 'I read the editor locally because code sharing is off. Use Ask about code in the editor for a model answer.'
      : needsSetup ? 'Answered by the offline coach. Open Connection to finish setting up your model.'
      : '';
    stagedRequest=null;
    showView('chat');
    settings.messages.push({ role: 'user', content: label ? `${label}: ${question}` : question });
    addMessage('user', label || question);
    renderQuick();
    const pending = addMessage('assistant', '', { pending: true });
    pending.body.dataset.raw = '';
    settings.messages.push({ role: 'assistant', content: '' });
    lastAssistant = settings.messages.at(-1);
    pending.message = lastAssistant;
    log.scrollTop = log.scrollHeight;
    streaming = true;
    send.disabled = true;
    stop.hidden = false;
    controller = new AbortController();
    const requestedConnection=connection();
    const connectionIsCurrent=()=>{const now=connection();return now.provider===requestedConnection.provider && now.model===requestedConnection.model && now.baseUrl===requestedConnection.baseUrl && now.apiKey===requestedConnection.apiKey;};
    const work = await beginChatWork(pending, requestedConnection);
    let answer = '';
    let answeredBy = '';
    let firstDelta = false;
    const paint = () => {
      pending.body.dataset.raw = answer;
      pending.body.innerHTML = renderMarkdown(answer);
      decorateCodeBlocks(pending.body);
      log.scrollTop = log.scrollHeight;
    };
    try {
      const evidenceContext = contextFor(focusContext);
      if (offlineReason || selected === OFFLINE_PROVIDER.id) {
        const localReason = offline ? 'offline-explicit'
          : !online && needsNetwork ? 'offline'
          : aboutEditor && !includeCode.checked && online ? 'local'
          : 'unavailable';
        await answerOfflineInPlace(pending, question, label, focusContext, offlineReason, null, work);
        if (connectionIsCurrent() && offlineReason) setStatus(helpFallbackLabel(localReason), 'warn');
        persist();
        return;
      }
      const evidence = formatCoachContext(evidenceContext, includeCode.checked);
      const ambientRequest = requestedConnection.provider === 'ambient';
      const history = settings.messages.slice(-12).filter(message => message.content);
      // With code sharing off, only the current question may cross the wire.
      // Earlier turns can contain the same source and output the switch hides.
      const visibleHistory = includeCode.checked ? history : history.slice(-1);
      const response = await chatResponse({ ...requestedConnection, signal:controller.signal, stream:true, timeoutMs: HELP_STALL_TIMEOUT_MS,
          ...(profile ? {maxOutputTokens: 2048} : {}),
          label,
          ambientTask: task || ambientTaskForLabel(label),
          ambientContext: shareableCoachContext(evidenceContext, includeCode.checked),
          // Ambient evidence is only the workspace block. The full coach prompt
          // is for direct providers; sending it as evidence blurs the boundary
          // and burns the server's context budget.
          messages: ambientRequest
            ? [
                { role: 'system', content: evidence },
                ...visibleHistory.map(message => ({ role: message.role, content: message.content }))
              ]
            : [
                { role: 'system', content: systemPrompt(evidence, includeCode.checked ? summaryText(conversationSummary) : '') },
                ...visibleHistory.map(message => ({ role: message.role, content: message.content }))
              ]
      });
      if (!response.ok) {
        const detail = await response.json().catch(() => ({}));
        throw new Error(detail.error || `The model server returned HTTP ${response.status}.`);
      }
      work?.markRoute(workRouteLabel(requestedConnection));
      if (!response.body || !(response.headers.get('content-type') || '').includes('text/event-stream')) {
        const data = await response.json();
        answeredBy = FREE_ONLINE_ROUTES.find(route => route.id === data.route)?.label || '';
        answer = data.text || '';
        paint();
        if (answer.trim()) work?.answerStarted('Answer', 'The reply arrived.');
      } else {
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          let index;
          while ((index = buffer.indexOf('\n\n')) >= 0) {
            const frame = buffer.slice(0, index);
            buffer = buffer.slice(index + 2);
            const line = frame.split('\n').find(item => item.startsWith('data:'));
            if (!line) continue;
            let event;
            try {
              event = JSON.parse(line.slice(5).trim());
            } catch {
              continue;
            }
            if (event.error) throw new Error(event.error);
            if (event.delta) {
              if (!firstDelta) {
                firstDelta = true;
                work?.answerStarted('First delta', 'The model started to answer.');
              }
              answer += event.delta;
              if (!renderTimer) {
                renderTimer = setTimeout(() => {
                  renderTimer = 0;
                  paint();
                }, 70);
              }
            }
            if (event.done) break;
          }
        }
        clearTimeout(renderTimer);
        renderTimer = 0;
        paint();
      }
      if (!answer.trim()) throw Error('The model returned an empty reply. Try another model in Connection.');
      pending.body.dataset.raw = answer;
      pending.body.innerHTML = renderMarkdown(answer);
      decorateCodeBlocks(pending.body);
      if(connectionIsCurrent()){verified=true;setStatus(providerSelect.value==='offline' ? '✓ Offline coach · no key' : providerSelect.value==='ambient' ? '✓ Server AI · '+(ambient.model||ambient.label) : providerSelect.value==='free' ? '✓ Free · '+(answeredBy || freePicker.selectedOptions[0].textContent) : '✓ Verified · '+model,'ok');}
      lastAssistant.content = answer;
      persist();
      const finished = addMessage('assistant', answer);
      pending.article.remove();
      finished.article.dataset.final = '1';
      if (work) {
        work.markRoute(workRouteLabel(requestedConnection));
        work.answerStarted('Answer', 'The reply arrived.');
        work.answered();
      }
    } catch (error) {
      const aborted = controller?.signal?.aborted === true;
      const recovery=brainRecovery(error.message);
      const offlineNow = typeof navigator !== 'undefined' && navigator.onLine === false;
      // A quota limit, a timeout, an offline network, a stopped local server or
      // an empty reply should still leave the learner with useful feedback.
      // Fall back automatically when the model produced no text and the
      // failure is not an authentication problem; otherwise keep the
      // retry/connection UI.
      const transient = shouldFallbackToOffline({
        provider: requestedConnection.provider,
        aborted,
        answer,
        error: error.message,
        offline: offlineNow
      });
      if (transient) {
        try {
          const reason = helpFailureReason({error: error.message, offline: offlineNow});
          work?.fallback('The model request did not complete.');
          await answerOfflineInPlace(pending, question, label, focusContext, helpFallbackNotice(reason), requestedConnection, work);
          if (connectionIsCurrent()) {
            // Keep the chosen provider, selected model and answer visible. The
            // next question tries the selected model again; "Retry with model"
            // repeats this one deliberately.
            verified = true;
            setStatus(helpFallbackLabel(reason), 'warn');
          }
          persist();
          return;
        } catch {}
      }
      if(!aborted && connectionIsCurrent()){verified=false;setStatus(recovery.title,'warn');}
      const message = aborted
        ? 'Stopped.'
        : /HTTP 40[13]/.test(error.message)
          ? 'The model server rejected the API key. Paste it in the API key field above, then send again.'
          : error.message;
      if (aborted) work?.stopped();
      else work?.failed(message);
      pending.body.innerHTML = `<div class="coach-error">${escapeHtml(message)}</div>`;
      if(!aborted){
        const actions=document.createElement('div');actions.className='coach-message-actions';
        const retry=document.createElement('button');retry.type='button';retry.className='md-code-action';retry.textContent=recovery.action==='connection'?'Open connection settings':'Retry request';
        retry.onclick=()=>{
          if(recovery.action!=='connection'){ask(question,label,focusContext,task);return;}
          if(!input.value.trim()){
            stagedRequest={question,label,focusContext,task};
            input.value=question;
          }
          showView('setup');
          providerSelect.focus();
        };
        const local=document.createElement('button');local.type='button';local.className='md-code-action';local.textContent='Use free offline coach';
        local.onclick=async()=>{
          let nextWork = null;
          try {
            if (aiWorkEnabled()) {
              nextWork = await beginChatWork(pending, {provider: OFFLINE_PROVIDER.id});
              if (nextWork) work?.element?.remove();
            }
            await answerOfflineInPlace(pending,question,label,focusContext,'Answered by the offline coach.',null,nextWork);
          }
          catch(error){
            nextWork?.failed(error.message);
            pending.body.innerHTML=`<div class="coach-error">${escapeHtml(error.message)}</div>`;
          }
        };
        actions.append(retry,local);pending.body.append(actions);
      }
      if (lastAssistant) lastAssistant.content = message;
      persist();
    } finally {
      streaming = false;
      send.disabled = false;
      stop.hidden = true;
      controller = null;
      log.scrollTop = log.scrollHeight;
      input.focus();
    }
  }

  async function loadProviders() {
    let status = null;
    try { status = await ambientStatus(); } catch {}
    ambientCheckedAt = Date.now();
    if (status?.ready) {
      ambient = { ready:true, provider:status.provider, model:status.model, label:status.label || 'Server AI' };
    } else {
      ambient = { ready:false, provider:null, model:null, label:'' };
    }
    const withAmbient = list => status?.ready
      ? [ambientProvider(), ...list.filter(item => item.id !== 'ambient')]
      : list.filter(item => item.id !== 'ambient');
    try {
      const localServer = /^(?:127\.0\.0\.1|localhost|\[::1\])$/.test(location.hostname) || location.port === '8765';
      if (!localServer) throw new Error('offline');
      const response = await fetch('/api/ai/providers');
      if (!response.ok) throw new Error('offline');
      const data = await response.json();
      backend = Array.isArray(data.providers);
      providers = withAmbient([...(backend ? data.providers : fallbackProviders), ...browserProviders]);
      const current = providerSelect.value;
      // An explicit #gemini link is a request for Gemini setup, not a cue to
      // auto-select the keyless coach or the server model.
      const explicitGemini = location.hash === '#gemini';
      const useAmbient = !explicitGemini && !hostedCoachProvider(current) && Boolean(status?.ready) && settings.provider === 'ambient';
      providerSelect.innerHTML = providers.map(provider => `<option value="${provider.id}">${escapeHtml(provider.label)}</option>`).join('');
      // A fresh workspace has no Gemini key. Use the keyless public model when
      // online; the local offline coach remains the explicit no-network choice.
      const noKey = !keyInput.value.trim();
      const preferFree = !explicitGemini && !useAmbient && navigator.onLine
        && savedChoiceFallsToFree({provider: settings.provider, serverReady: Boolean(status?.ready), hasKey: !noKey, offlinePinned: settings.offlinePinned});
      const preferOffline = !explicitGemini && !useAmbient && noKey && !preferFree
        && !hostedCoachProvider(current) && (settings.provider === 'offline' || current === 'offline' || !navigator.onLine);
      providerSelect.value = useAmbient ? 'ambient' : preferFree ? FREE_ONLINE_PROVIDER.id : preferOffline ? 'offline' : providers.some(provider => provider.id === current) ? current : providers[0].id;
      if (providerSelect.value === 'ambient') {
        settings.provider = 'ambient';
        settings.model = ambient.model;
        settings.offlinePinned = false;
        modelInput.value = ambient.model || '';
      } else if (providerSelect.value === 'offline') {
        settings.provider = 'offline';
        settings.model = 'offline';
        modelInput.value = 'offline';
      } else if (providerSelect.value === FREE_ONLINE_PROVIDER.id) {
        settings.provider = FREE_ONLINE_PROVIDER.id;
        settings.model = freeModel();
        settings.offlinePinned = false;
        settings.baseUrl = FREE_ONLINE_PROVIDER.baseUrl;
        modelInput.value = freeModel();
        baseInput.value = FREE_ONLINE_PROVIDER.baseUrl;
        // The public service is never a safe default recipient for source code.
        includeCode.checked = false;
        settings.includeCode = false;
      } else if (!modelInput.value && settings.model) {
        modelInput.value = settings.model;
      }
      updateKeyVisibility();
    } catch {
      providers = withAmbient([...fallbackProviders, ...browserProviders]);
      providerSelect.innerHTML = providers.map(provider => `<option value="${provider.id}">${escapeHtml(provider.label)}</option>`).join('');
      const noKey = !keyInput.value.trim();
      const preferFree = location.hash !== '#gemini' && !status?.ready && navigator.onLine
        && savedChoiceFallsToFree({provider: settings.provider, serverReady: false, hasKey: !noKey, offlinePinned: settings.offlinePinned});
      const preferOffline = location.hash !== '#gemini' && !status?.ready && noKey && !preferFree
        && !hostedCoachProvider(settings.provider) && (settings.provider === 'offline' || providerSelect.value === 'offline' || !navigator.onLine);
      providerSelect.value = preferFree ? FREE_ONLINE_PROVIDER.id : preferOffline ? 'offline' : providers.some(item => item.id === settings.provider) ? settings.provider : status?.ready ? 'ambient' : providers[0].id;
      if (providerSelect.value === FREE_ONLINE_PROVIDER.id) {
        settings.provider = FREE_ONLINE_PROVIDER.id;
        settings.model = freeModel();
        settings.offlinePinned = false;
        settings.baseUrl = FREE_ONLINE_PROVIDER.baseUrl;
        modelInput.value = freeModel();
        baseInput.value = FREE_ONLINE_PROVIDER.baseUrl;
        includeCode.checked = false;
        settings.includeCode = false;
      }
      if (providerSelect.value === 'ambient') modelInput.value = ambient.model || '';
      if (providerSelect.value === 'offline') {
        settings.provider = 'offline';
        settings.model = 'offline';
        modelInput.value = 'offline';
      }
      updateKeyVisibility();

    }
    await loadModels();
  }

  // A model can be started after the page loaded. Refresh only when the
  // learner asks for the coach and the earlier probe is stale, so opening the
  // panel does not add a provider probe to every click.
  async function refreshAmbient() {
    if (ambient.ready) return true;
    ambientCheckedAt = Date.now();
    try {
      const status = await ambientStatus({ refresh: true });
      if (!status?.ready) return false;
      ambient = { ready: true, provider: status.provider, model: status.model, label: status.label || 'Server AI' };
      if (!providers.some(provider => provider.id === 'ambient')) {
        providers = [ambientProvider(), ...providers];
        const option = document.createElement('option');
        option.value = 'ambient';
        option.textContent = 'Codefield AI (server)';
        providerSelect.prepend(option);
      }
      if (settings.provider === 'ambient' || providerSelect.value === 'ambient') {
        providerSelect.value = 'ambient';
        settings.provider = 'ambient';
        settings.model = ambient.model;
        modelInput.value = ambient.model || '';
        verified = true;
        setStatus('✓ Server AI · ' + (ambient.model || ambient.label), 'ok');
        showView('chat', {automatic: true});
        persist();
      }
      updateKeyVisibility();
      return true;
    } catch {
      return false;
    }
  }

  function refreshAmbientWhenStale() {
    if (ambient.ready) return Promise.resolve(true);
    if (ambientRefreshing) return ambientRefreshing;
    if (Date.now() - ambientCheckedAt <= 15000) return Promise.resolve(false);
    ambientRefreshing = refreshAmbient().finally(() => { ambientRefreshing = null; });
    return ambientRefreshing;
  }

  async function loadModels(verify=false) {
    verified=false;
    const request = ++modelRequest;
    const profile = hostedCoachProvider(providerSelect.value);
    if (profile) {
      if (!baseInput.value || !profile.editableBase) baseInput.value = profile.baseUrl;
      if (!modelInput.value) modelInput.value = profile.model;
      modelList.replaceChildren(new Option(profile.model));
      if (!navigator.onLine || !keyInput.value.trim() || (profile.bridge && !backend)) {
        setStatus(profile.bridge && !backend ? 'Use the local Codefield app to connect NVIDIA.'
          : !navigator.onLine ? 'Offline · reconnect to verify the hosted model.' : 'Paste your provider API key, then connect.', 'warn');
      } else if (verify) {
        try { await verifyModel(request); }
        catch (error) { if (request === modelRequest) setStatus(error.message, 'warn'); }
      } else setStatus('Ready to verify · ' + modelInput.value);
      return;
    }
    if (providerSelect.value === OFFLINE_PROVIDER.id) {
      verified = true;
      modelInput.value = 'offline';
      settings.model = 'offline';
      setStatus('Free · local analysis, no API key', 'ok');
      showView('chat', {automatic: true});
      renderQuick();
      if (!settings.messages.length) renderHistory();
      persist();
      return;
    }
    if (providerSelect.value === FREE_ONLINE_PROVIDER.id) {
      if (!navigator.onLine) { setStatus('Offline · reconnect to use the free public AI.', 'warn'); return; }
      verified = true;
      modelInput.value = freeModel();
      settings.model = freeModel();
      settings.baseUrl = FREE_ONLINE_PROVIDER.baseUrl;
      baseInput.value = FREE_ONLINE_PROVIDER.baseUrl;
      setStatus('Free · '+freePicker.selectedOptions[0].textContent, 'ok');
      showView('chat', {automatic: true});
      renderQuick();
      if (!settings.messages.length) renderHistory();
      persist();
      return;
    }
    if (providerSelect.value === 'ambient') {
      if (!ambient.ready) {
        setStatus('Server AI is unavailable. Start a local model server or choose another provider.', 'warn');
        return;
      }
      verified = true;
      modelInput.value = ambient.model || '';
      setStatus('✓ Server AI · ' + (ambient.model || ambient.label), 'ok');
      return;
    }
    if(providerSelect.value==='gemini'){
      if(!navigator.onLine){setStatus('Offline · reconnect to check Gemini.','warn');return;}
      if(!keyInput.value.trim()){setStatus('Key needed · paste your Gemini API key.');return;}
    }
    setStatus('Finding available models…');
    const provider = providers.find(item => item.id === providerSelect.value);
    const typed = baseInput.value.trim();
    const remembered = !keyInput.value.trim() && providerSelect.value === 'strata' && [STRATA_DESKTOP, STRATA_TERMINAL].includes(typed.replace(/\/+$/, ''));
    const candidates = remembered
      ? [...new Set([provider?.baseUrl, STRATA_DESKTOP, STRATA_TERMINAL].filter(Boolean))]
      : modelCandidates({ providerId: providerSelect.value, kind: provider?.kind, typed, preferred: provider?.baseUrl });
    try {
      let data = null;
      let usedBase = '';
      for (const candidate of candidates) {
        let payload;
        try { payload = await discover({...connection(), baseUrl:candidate || provider?.baseUrl}); }
        catch (error) { if (candidates.length === 1) throw error; continue; }
        if (request !== modelRequest) return;
        const reachable = payload.ok || /returned HTTP/i.test(payload.error || '');
        if (!reachable) continue;
        if (payload.ok && payload.models?.length) {
          data = payload;
          usedBase = payload.baseUrl || candidate || '';
          break;
        }
        if (!data) {
          data = payload;
          usedBase = payload.baseUrl || candidate || '';
        }
      }
      if (!data) throw new Error('No local model server answered.');
      if (usedBase && (!typed || remembered)) {
        baseInput.value = usedBase;
        settings.baseUrl = usedBase;
        persist();
      }
      if (!data.ok && /HTTP 40[13]/.test(data.error || '')) {
        setStatus(`${data.label} needs an API key. Paste it in the API key field above, then choose Find models.`, 'error');
        return;
      }
      models = [...new Set(data.models || [])].filter(name => !/embed/i.test(name));
      modelList.innerHTML = '';
      for (const model of models) {
        const option = document.createElement('option');
        option.value = model;
        modelList.append(option);
      }
      if (models.length && (!modelInput.value || !models.includes(modelInput.value))) {
        modelInput.value = data.suggested && models.includes(data.suggested) ? data.suggested : models[0];
      }
      persist();
      if(models.length){
        if(verify)await verifyModel(request);
        else setStatus('Ready to check · '+modelInput.value);
      }
      else if (data.ok) setStatus(`${data.label} is running, but no model is loaded.`, 'warn');
      else setStatus(`${data.label} is reachable at ${usedBase || stateFallback()} · type the model name.`, 'warn');
    } catch (error) {
      if (request !== modelRequest) return;
      setStatus(error.message || 'No model server answered.', 'warn');
      if(verify)showView('setup');
    }
  }

  function testConnection(options){
    return askConnected({...options,signal:AbortSignal.timeout(30000),think:false,maxOutputTokens:256,
      messages:[{role:'user',content:'Reply with the single word ready.'}]});
  }
  async function verifyModel(request){
    setStatus('Testing '+modelInput.value+'…');
    await testConnection(connection());
    if(request!==modelRequest)return;
    verified=true;
    setStatus('✓ Verified · '+modelInput.value,'ok');
    persist();
    showView('chat');
    if(aside.classList.contains('open'))input.focus();
    if(stagedRequest && input.value.trim()===stagedRequest.question){const pending=stagedRequest;input.value='';await ask(pending.question,pending.label,pending.focusContext,pending.task);}
  }

  const stateFallback = () => providerSelect.value === 'strata' ? '47831' : 'the default port';


  function notify(text, bad = false) {
    let toast = document.querySelector('.coach-toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.className = 'coach-toast';
      toast.setAttribute('role', 'status');
      document.body.append(toast);
    }
    toast.textContent = text;
    toast.dataset.bad = bad ? '1' : '';
    toast.classList.add('visible');
    clearTimeout(notify.timer);
    notify.timer = setTimeout(() => toast.classList.remove('visible'), 3600);
  }

  function open() {
    updateKeyVisibility();
    const profile = hostedCoachProvider(providerSelect.value);
    showView(verified || (profile && keyInput.value.trim()) ? 'chat' : 'setup', {automatic:true});
    if (!verified && !profile) {
      providersReady.then(async()=>{
        if(verified || !aside.classList.contains('open') || location.hash==='#gemini')return;
        if(await refreshAmbientWhenStale()) return;
        if(verified || triedLocal || !aside.classList.contains('open') || location.hash==='#gemini')return;
        triedLocal = true;
        if(providerSelect.value==='gemini' && !keyInput.value.trim()){
          setStatus('Connect Gemini, or find a local model already running.');
          probeLocal().catch(()=>{});
        } else loadModels(true);
      });
    }
    aside.classList.add('open');
    document.body.classList.add('coach-open');
    document.dispatchEvent(new CustomEvent('codefield:coach-open'));
    aside.removeAttribute('aria-hidden');
    applyDock();
    requestAnimationFrame(applyDock);
    setTimeout(applyDock, 300);
    setTimeout(applyDock, 1200);
    renderQuick();
    if (!settings.messages.length) renderHistory();
    toggle?.setAttribute('aria-expanded','true');
    setTimeout(() => {
      if(!aside.classList.contains('open') || aside.contains(document.activeElement)) return;
      ($('#coach-connection').hidden ? input : providerSelect).focus();
    }, 120);
  }

  function close() {
    setupRequested = false;
    if (peek) { peek = false; applyDock(); }
    toggle?.setAttribute('aria-expanded','false');
    recognition?.abort();
    aside.classList.remove('open');
    document.body.classList.remove('coach-open');
    aside.setAttribute('aria-hidden', 'true');
  }

  aside.querySelector('#coach-close').onclick = close;
  $('#coach-new').onclick = () => {
    if (streaming) return;
    resetOfflineSession();
    settings.messages = [];
    conversationSummary = {};
    persist();
    renderHistory();
    input.focus();
  };

  providerSelect.onchange = () => {
    resetOfflineSession();
    settings.provider = providerSelect.value;
    settings.offlinePinned = providerSelect.value === OFFLINE_PROVIDER.id;
    modelInput.value = '';
    baseInput.value = '';
    keyInput.value = '';
    settings.baseUrl = '';
    settings.apiKey = '';
    const profile = hostedCoachProvider(providerSelect.value);
    if (profile) {
      let saved;
      try { saved = JSON.parse(localStorage.getItem(profileSlot(profile.id)) || 'null'); } catch {}
      baseInput.value = profile.editableBase && saved?.baseUrl ? saved.baseUrl : profile.baseUrl;
      modelInput.value = saved?.model || profile.model;
      try { keyInput.value = sessionStorage.getItem(keySlot()) || ''; } catch {}
    }
    if (providerSelect.value === 'ambient') {
      modelInput.value = ambient.model || '';
      settings.model = ambient.model || '';
    } else if (providerSelect.value === OFFLINE_PROVIDER.id) {
      modelInput.value = 'offline';
      settings.model = 'offline';
    } else if (providerSelect.value === FREE_ONLINE_PROVIDER.id) {
      modelInput.value = freeModel();
      settings.model = freeModel();
      // The public service is not a safe default recipient for source code.
      includeCode.checked = false;
    }
    updateKeyVisibility();
    renderQuick();
    persist();
    loadModels();
  };
  modelInput.onchange = () => {
    ++modelRequest;verified=false;setStatus('Check the selected model.');
    settings.model = modelInput.value.trim();
    persist();
  };
  levelSelect.onchange = () => {
    settings.level = levelSelect.value;
    persist();
  };
  includeCode.onchange = () => {
    settings.includeCode = includeCode.checked;
    persist();
  };
  $('#coach-think').onchange = () => persist();
  baseInput.oninput = () => {
    ++modelRequest;verified=false;setStatus('Check the server address.');
    keyInput.value = '';
    modelInput.value = '';
    modelList.replaceChildren();
  };
  baseInput.onchange = () => { persist(); loadModels(); };
  keyInput.oninput = () => {
    verified=false;
    ++modelRequest;
    if (!hostedCoachProvider(providerSelect.value)) modelInput.value='';
    setStatus(keyInput.value.trim()?'Check your connection to continue.':'Paste your provider API key.');
  };
  keyInput.onchange = () => { if(providerSelect.value!=='gemini'){persist();loadModels();} };
  connect.onclick = () => {persist();loadModels(true);};
  keyInput.onkeydown = event => {if(event.key==='Enter' && !connect.hidden){event.preventDefault();connect.click();}};
  function openGemini(){
    if(providerSelect.value!=='gemini'){providerSelect.value='gemini';providerSelect.onchange();}
    open();
    showView('setup');
  }

  window.addEventListener('offline',()=>{if(providerSelect.value==='gemini'){++modelRequest;verified=false;setStatus('Offline · reconnect to check Gemini.','warn');}});
  window.addEventListener('online',()=>{if(providerSelect.value==='gemini')loadModels();});
  // Look for already-running local servers so a fresh session mentions them
  // instead of only asking for a Gemini key. Probing is read-only.
  async function probeLocal(){
    const local = LOCAL_PROVIDERS;
    const running = await probeLocalModels(local, provider => {
      try { return modelCandidates({providerId:provider.id, kind:provider.kind, preferred:provider.baseUrl})[0] || provider.baseUrl; } catch { return provider.baseUrl; }
    }, options => discover({backend, ...options})).catch(() => []);
    if(!running.length){ setStatus('Connect Gemini, or start Ollama / LM Studio and use Find a local model.','warn'); return []; }
    suggestedLocal = running.find(attempt => attempt.models.length) || running[0];
    const note = running.map(describeLocal).join(' ');
    setStatus(note + ' Use Find a local model to connect.','warn');
    return running;
  }
  async function detectLocal(){
    const request = ++modelRequest;
    verified=false;
    setStatus('Checking local model servers…');
    const candidates = providers.filter(item => ['ollama','strata','lmstudio','llamacpp'].includes(item.id));
    for (const provider of candidates) {
      const addresses = modelCandidates({providerId:provider.id, kind:provider.kind, preferred:provider.baseUrl});
      for (const address of addresses) {
        let result;
        try { result = await discover({backend, provider:provider.id, baseUrl:address || provider.baseUrl,signal:AbortSignal.timeout(4000)}); } catch {}
        if (request !== modelRequest) return;
        const names=(result?.models || []).filter(name=>!/embed/i.test(name));
        names.sort((a,b)=>Number(/fast|mini|small/i.test(b))-Number(/fast|mini|small/i.test(a)));
        for(const model of names){
          setStatus('Testing '+model+'…');
          try{
            await testConnection({backend,provider:provider.id,baseUrl:address || provider.baseUrl,model});
          }catch{if(request!==modelRequest)return;continue;}
          if(request!==modelRequest)return;
          providerSelect.value=provider.id;
          settings.provider=provider.id;
          baseInput.value=address || provider.baseUrl || '';
          keyInput.value='';
          modelInput.value=model;
          modelList.replaceChildren(...names.map(name=>new Option(name)));
          updateKeyVisibility();
          verified=true;
          persist();
          setStatus('✓ Verified · '+model,'ok');
          showView('chat');
          return;
        }
      }
    }
    if(request===modelRequest){
      setStatus('No local model replied. Connect Gemini or start a local server.','warn');
      showView('setup');
    }
  }
  $('#coach-detect').onclick=detectLocal;
  const Recognition=window.SpeechRecognition || window.webkitSpeechRecognition;
  const microphone=$('#coach-mic');
  let recognition=null;
  microphone.onclick=()=>{
    if(recognition){recognition.abort();return;}
    if(!Recognition){notify('Voice input is unavailable in this browser. Type a question below.',true);return;}
    const session=new Recognition();
    recognition=session;
    session.lang=document.documentElement.lang || 'en-US';
    session.onresult=event=>{
      const spoken=event.results[0][0].transcript.trim();
      const routes={playground:'index.html',learn:'learn.html',practice:'problems-v2.html',problems:'problems-v2.html?mode=problem',projects:'projects.html',visualization:'visualization.html',voice:'voice.html',beginner:'learn.html','python course':'learn.html?course=python','rust course':'learn.html?course=rust','go course':'learn.html?course=go'};
      const command=/^(?:open|go to|show me) (?:the )?(.+?)[.!?]?$/i.exec(spoken);
      const destination=command?.[1].toLowerCase();
      if(Object.hasOwn(routes,destination)){location.assign(routes[destination]);return;}
      input.value=spoken;
      if(!streaming && modelInput.value.trim())$('#coach-form').requestSubmit();
    };
    session.onerror=event=>notify('Microphone: '+event.error,true);
    session.onend=()=>{recognition=null;microphone.textContent='Voice';microphone.setAttribute('aria-pressed','false');};
    try{session.start();microphone.textContent='Listening…';microphone.setAttribute('aria-pressed','true');}
    catch{recognition=null;notify('Microphone could not start.',true);}
  };
  log.addEventListener('click', event => {
    const example = event.target.closest('[data-coach-example]');
    if (!example || streaming) return;
    input.value = example.dataset.coachExample || '';
    $('#coach-form').requestSubmit();
  });
  $('#coach-form').onsubmit = event => {
    event.preventDefault();
    const text = input.value;
    input.value = '';
    ask(text);
  };
  input.addEventListener('keydown', event => {
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
      event.preventDefault();
      $('#coach-form').requestSubmit();
    }
  });
  stop.onclick = () => controller?.abort();

  toggle?.addEventListener('click', () => {
    if (aside.classList.contains('open')) close();
    else open();
  });
  document.addEventListener('keydown', event => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'j') {
      event.preventDefault();
      if (aside.classList.contains('open')) close();
      else open();
    }
    if (event.key === 'Escape' && aside.classList.contains('open')) {
      if (peek) { peek = false; applyDock(); } else close();
    }
  });

  settings.messages = Array.isArray(settings.messages) ? settings.messages.slice(-16) : [];
  renderHistory();
  renderQuick();
  const providersReady=loadProviders();
  if(location.hash==='#gemini')openGemini();
  window.addEventListener('hashchange',()=>{if(location.hash==='#gemini')openGemini();});
  const api = { connection, open, close, isOpen: () => aside.classList.contains('open'), notify, ask,
    setup: () => { open(); showView('setup'); providerSelect.focus(); },
    setSide: value => { if (value === 'left' || value === 'right') { side = value; chosenSide = true; applyDock(); } } };
  window.codefieldCoach = api;
  return api;
}
