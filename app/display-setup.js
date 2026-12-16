import { copyText } from './clipboard.js';
// Display settings dialog.
//
// One global surface, available from the More menu and Alt+Shift+M on every
// route. It previews the arrangement, persists a small configuration and hands
// the actual opening to the second-display bridge so the companion stays tied
// to whichever workspace editor is active.

import {
  DISPLAY_FITS,
  DISPLAY_LAYOUTS,
  DISPLAY_SURFACES,
  displayConfigEquals,
  displaySummary,
  normalizeDisplayConfig,
  readDisplayConfig,
  surfaceLabel,
  writeDisplayConfig
} from './display-config.js';
import {
  closeDisplay,
  detectDisplays,
  isOpen as bridgeIsOpen,
  focusDisplay,
  hasDisplayHost,
  requestOpenDisplay,
  requestRemoteDisplay,
  snapshot as displaySnapshot,
  subscribeDisplay
} from './second-display.js';

const LAYOUTS = {
  right: {label: 'Right', hint: 'Second monitor to the right'},
  left: {label: 'Left', hint: 'Second monitor to the left'},
  above: {label: 'Above', hint: 'Second monitor above'},
  below: {label: 'Below', hint: 'Second monitor below'}
};

const FITS = {
  compact: {label: 'Compact', hint: 'Up to 720 × 540'},
  roomy: {label: 'Roomy', hint: 'Up to 1040 × 760'},
  full: {label: 'Fill screen', hint: 'Fill the work area'}
};

const SURFACES = {
  code: {
    label: 'Code',
    hint: 'A focused editor. Nothing else competes for attention.',
    glyph: 'code'
  },
  split: {
    label: 'Code + result',
    hint: 'Edit and watch the live result together.',
    glyph: 'split'
  },
  result: {
    label: 'Live result',
    hint: 'A large, calm output canvas for tracing a run.',
    glyph: 'result'
  }
};

let dialog = null;
let els = null;
let current = readDisplayConfig();
let detected = null;
let detectionDenied = false;
let previewTimer = null;
let saveTimer = null;
let stylePromise = null;
let built = false;
let remoteInfo = null;
let remoteBusy = false;
let remoteQrKey = '';

function isWindows() {
  const platform = navigator.userAgentData?.platform || navigator.platform || navigator.userAgent || '';
  return /win/i.test(platform);
}

function loadStyles() {
  if (stylePromise) return stylePromise;
  const existing = document.querySelector('link[data-display-setup]');
  if (existing) {
    stylePromise = Promise.resolve();
    return stylePromise;
  }
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.dataset.displaySetup = 'on';
  try {
    link.href = new URL('./display-setup.css', import.meta.url).href;
  } catch {
    link.href = './display-setup.css';
  }
  stylePromise = new Promise(resolve => {
    const settle = () => resolve();
    link.addEventListener('load', settle, {once: true});
    link.addEventListener('error', settle, {once: true});
    setTimeout(settle, 220);
  });
  document.head.append(link);
  return stylePromise;
}

export function preloadDisplayStyles() {
  return loadStyles();
}

function icon(kind) {
  if (kind === 'code') return '<span class="display-glyph display-glyph--code" aria-hidden="true"><i></i><i></i><i></i></span>';
  if (kind === 'result') return '<span class="display-glyph display-glyph--result" aria-hidden="true"><i></i><i></i></span>';
  return '<span class="display-glyph display-glyph--split" aria-hidden="true"><i></i><i></i><i></i></span>';
}

function build() {
  if (built) return;
  built = true;
  dialog = document.createElement('dialog');
  dialog.className = 'display-dialog';
  dialog.setAttribute('aria-labelledby', 'display-dialog-title');
  dialog.setAttribute('aria-describedby', 'display-dialog-summary');
  dialog.innerHTML = `
    <div class="display-sheet">
      <header class="display-head">
        <div class="display-head-copy">
          <p class="display-eyebrow">
            <span>Displays</span>
            <span class="display-pill" id="display-detected-pill" data-tone="quiet"><i aria-hidden="true"></i><span id="display-detected-label">Checking displays…</span></span>
          </p>
          <h2 id="display-dialog-title">Two monitors, one workspace.</h2>
          <p class="display-lede" id="display-dialog-summary">Put code on one screen and the live result on the other — or pair a phone as the second screen. Edits follow you both ways, and the window remembers your screen and size.</p>
        </div>
        <button type="button" class="display-close" aria-label="Close display settings">
          <span aria-hidden="true">✕</span>
        </button>
      </header>

      <div class="display-body">
        <section class="display-remote" id="display-remote" aria-labelledby="display-remote-title">
          <div class="display-remote-head">
            <span class="display-remote-kicker">ANOTHER DEVICE</span>
            <span class="display-remote-state" id="display-remote-state" role="status" aria-live="polite">Pair a phone or computer</span>
          </div>
          <div class="display-remote-intro" id="display-remote-intro">
            <div>
              <h3 id="display-remote-title">Use your phone as the second screen.</h3>
              <p>Scan once and keep the editor in your hand. Edits sync both ways; the phone can also be the workspace and your computer the companion.</p>
            </div>
            <button type="button" class="display-remote-start" id="display-remote-start">Pair a device</button>
          </div>
          <div class="display-pair" id="display-pair" hidden>
            <div class="display-pair-qr"><img id="display-pair-qr" alt="QR code for the second display"></div>
            <div class="display-pair-copy">
              <p class="display-pair-label">Scan with your phone camera</p>
              <strong class="display-pair-code" id="display-pair-code" tabindex="-1">······</strong>
              <a class="display-pair-link" id="display-pair-link" href="#" target="_blank" rel="noreferrer">Open the companion link</a>
              <div class="display-pair-actions">
                <button type="button" class="display-pair-copy" id="display-pair-copy">Copy link</button>
                <button type="button" class="display-pair-stop" id="display-pair-stop">Stop pairing</button>
              </div>
              <p class="display-pair-hint" id="display-pair-hint"></p>
            </div>
          </div>
          <form class="display-join" id="display-join" novalidate>
            <label for="display-join-code">Joining another workspace?</label>
            <div class="display-join-row">
              <input id="display-join-code" name="code" type="text" inputmode="text" maxlength="6" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABC123" aria-label="Six-character pairing code">
              <button type="submit">Join display</button>
            </div>
            <p>Open the companion on this device with the code shown on the workspace that is hosting.</p>
          </form>
        </section>

        <section class="display-stage-panel" aria-label="Monitor arrangement preview">
          <div class="display-stage-title"><span>Arrangement preview</span><span id="display-layout-name">Second monitor right · Roomy</span></div>
          <div class="display-stage" id="display-stage" data-layout="right" data-surface="split" data-fit="roomy">
            <div class="display-device display-device--primary">
              <div class="display-bezel">
                <div class="display-screen">
                  <div class="display-mock-bar"><i></i><i></i><i></i><span>PLAYGROUND</span></div>
                  <div class="display-mock-body">
                    <div class="display-mock-rail"><i></i><i></i><i></i><i></i></div>
                    <div class="display-mock-code">
                      <i style="--line:86%"></i><i style="--line:62%"></i><i style="--line:74%"></i><i style="--line:48%"></i><i style="--line:80%"></i><i style="--line:56%"></i>
                    </div>
                  </div>
                </div>
              </div>
              <span class="display-device-label"><b>Main</b><span>workspace</span></span>
            </div>

            <div class="display-link" aria-hidden="true"><i></i><i></i><i></i></div>

            <div class="display-device display-device--secondary">
              <div class="display-bezel">
                <div class="display-screen">
                  <div class="display-mock-bar"><i></i><i></i><i></i><span class="display-mock-live">LIVE</span></div>
                  <div class="display-mock-body">
                    <div class="display-mock-code">
                      <i style="--line:72%"></i><i style="--line:54%"></i><i style="--line:82%"></i>
                    </div>
                    <div class="display-mock-result"><i style="--line:64%"></i><i style="--line:42%"></i><i style="--line:78%"></i></div>
                  </div>
                </div>
              </div>
              <span class="display-device-label"><b>Second</b><span id="display-second-label">code + result</span></span>
            </div>
          </div>

          <div class="display-stage-foot">
            <p id="display-stage-summary">Choose where the second monitor sits.</p>
            <button type="button" class="display-detect" id="display-detect">Detect monitors</button>
          </div>
          <ul class="display-facts" aria-label="How the second display works">
            <li><i aria-hidden="true">⇄</i><span>Edits sync both ways</span></li>
            <li><i aria-hidden="true">▶</i><span>Result runs in the window</span></li>
            <li><i aria-hidden="true">◎</i><span>Screen and size are remembered</span></li>
          </ul>
        </section>

        <section class="display-controls" aria-label="Display configuration">
          <fieldset class="display-group">
            <legend>Placement</legend>
            <div class="display-seg display-seg--layout" id="display-layout" role="group" aria-label="Second monitor position"></div>
          </fieldset>

          <fieldset class="display-group">
            <legend>Second screen shows</legend>
            <div class="display-cards" id="display-surface" role="radiogroup" aria-label="Second screen contents"></div>
          </fieldset>

          <div class="display-split">
            <fieldset class="display-group">
              <legend>Window size</legend>
              <div class="display-seg" id="display-fit" role="group" aria-label="Second display window size"></div>
              <p class="display-help" id="display-fit-hint">${FITS.roomy.hint}</p>
            </fieldset>

            <fieldset class="display-group display-group--windows">
              <legend>Window polish</legend>
              <label class="display-switch" for="display-borderless">
                <span><b>Borderless</b><small>Drop the title bar and chrome.</small></span>
                <span class="display-switch-track"><input type="checkbox" id="display-borderless"><i aria-hidden="true"></i></span>
              </label>
              <label class="display-switch" for="display-topmost">
                <span><b>Keep above</b><small>Float over other windows.</small></span>
                <span class="display-switch-track"><input type="checkbox" id="display-topmost"><i aria-hidden="true"></i></span>
              </label>
              <p class="display-help display-help--windows" id="display-windows-hint">Borderless placement uses the local Windows helper.</p>
            </fieldset>
          </div>

          <p class="display-save" id="display-save" role="status">Saved on this device</p>
        </section>
      </div>

      <footer class="display-foot">
        <div class="display-foot-copy">
          <p class="display-shortcut"><kbd>Alt</kbd><span>+</span><kbd>Shift</kbd><span>+</span><kbd>M</kbd> opens this panel · <kbd>Esc</kbd> closes it</p>
          <p class="display-empty" id="display-empty" hidden>Open a workspace editor (Playground, Practice, Studio or Algorithm) to link code to the second display.</p>
          <p class="display-error" id="display-error" role="alert" hidden></p>
        </div>
        <div class="display-actions">
          <button type="button" class="display-button display-button--quiet" id="display-reset">Reset</button>
          <button type="button" class="display-button display-button--preview" id="display-preview">Preview</button>
          <button type="button" class="display-button display-button--close" id="display-close-window" hidden>Close display</button>
          <button type="button" class="display-button display-button--primary" id="display-open">Open second display <span aria-hidden="true">↗</span></button>
        </div>
      </footer>
    </div>`;
  document.body.append(dialog);

  const id = suffix => dialog.querySelector('#' + suffix);
  els = {
    close: dialog.querySelector('.display-close'),
    stage: id('display-stage'),
    stageSummary: id('display-stage-summary'),
    detectedPill: id('display-detected-pill'),
    detectedLabel: id('display-detected-label'),
    layoutName: id('display-layout-name'),
    secondLabel: id('display-second-label'),
    detect: id('display-detect'),
    layout: id('display-layout'),
    surface: id('display-surface'),
    fit: id('display-fit'),
    fitHint: id('display-fit-hint'),
    borderless: id('display-borderless'),
    topmost: id('display-topmost'),
    windowsHint: id('display-windows-hint'),
    save: id('display-save'),
    empty: id('display-empty'),
    error: id('display-error'),
    reset: id('display-reset'),
    preview: id('display-preview'),
    closeWindow: id('display-close-window'),
    open: id('display-open'),
    remote: id('display-remote'),
    remoteState: id('display-remote-state'),
    remoteStart: id('display-remote-start'),
    remoteIntro: id('display-remote-intro'),
    pair: id('display-pair'),
    pairQr: id('display-pair-qr'),
    pairCode: id('display-pair-code'),
    pairLink: id('display-pair-link'),
    pairCopy: id('display-pair-copy'),
    pairStop: id('display-pair-stop'),
    pairHint: id('display-pair-hint'),
    join: id('display-join'),
    joinCode: id('display-join-code')
  };

  for (const layout of DISPLAY_LAYOUTS) {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.layout = layout;
    button.title = LAYOUTS[layout].hint;
    button.innerHTML = `<span class="display-layout-glyph" aria-hidden="true"><i></i><i></i></span><span>${LAYOUTS[layout].label}</span>`;
    button.onclick = () => apply({layout}, `${LAYOUTS[layout].label} monitor selected.`);
    els.layout.append(button);
  }

  for (const surface of DISPLAY_SURFACES) {
    const label = document.createElement('label');
    label.className = 'display-card';
    label.dataset.surface = surface;
    label.innerHTML = `<input type="radio" name="display-surface" value="${surface}">
      ${icon(SURFACES[surface].glyph)}
      <span class="display-card-copy"><b>${SURFACES[surface].label}</b><small>${SURFACES[surface].hint}</small></span>`;
    label.querySelector('input').onchange = () => apply({surface}, `${SURFACES[surface].label} on the second display.`);
    els.surface.append(label);
  }

  for (const fit of DISPLAY_FITS) {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.fit = fit;
    button.textContent = FITS[fit].label;
    button.title = FITS[fit].hint;
    button.onclick = () => apply({fit}, `${FITS[fit].label} window.`);
    els.fit.append(button);
  }

  els.borderless.onchange = () => apply({borderless: els.borderless.checked}, els.borderless.checked ? 'Borderless window on.' : 'Window chrome kept.');
  els.topmost.onchange = () => apply({topmost: els.topmost.checked}, els.topmost.checked ? 'Second display stays above other windows.' : 'Second display behaves like a normal window.');
  els.close.onclick = () => dialog.close();
  els.reset.onclick = () => {
    current = normalizeDisplayConfig(null);
    writeDisplayConfig(current);
    render();
    flashSave('Reset to the default setup.');
  };
  els.preview.onclick = previewArrangement;
  els.detect.onclick = () => runDetect(false);
  els.open.onclick = openCompanion;
  els.closeWindow.onclick = () => {
    if (remoteInfo) {
      closeDisplay();
      remoteInfo = null;
      renderRemote();
      updateActions();
      els.remoteStart.focus({preventScroll: true});
      flashSave('Pairing stopped.');
      return;
    }
    closeDisplay();
    updateActions();
    flashSave('Second display closed.');
  };
  els.remoteStart.onclick = startRemotePairing;
  els.pairStop.onclick = () => {
    closeDisplay();
    remoteInfo = null;
    renderRemote();
    updateActions();
    els.remoteStart.focus({preventScroll: true});
    flashSave('Pairing stopped.');
  };
  els.pairCopy.onclick = copyPairLink;
  els.join.onsubmit = joinPeerDisplay;

  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', () => {
    clearTimeout(previewTimer);
    els.stage.classList.remove('is-testing');
  });

  const windows = isWindows();
  for (const input of [els.borderless, els.topmost]) {
    input.disabled = !windows;
    if (!windows) input.closest('.display-switch').title = 'Window treatments are available on Windows with the local Codefield server.';
  }
  if (!windows) {
    els.windowsHint.textContent = 'Window treatments are available on Windows with the local Codefield server. Your arrangement still works everywhere.';
  }

  subscribeDisplay(refreshStatus);
}

function flashSave(message) {
  if (!els) return;
  els.save.textContent = message;
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    if (els) els.save.textContent = 'Saved on this device';
  }, 2600);
}

function apply(patch, message) {
  current = writeDisplayConfig({...current, ...patch});
  render();
  flashSave(message || 'Saved on this device');
}

function render() {
  if (!els) return;
  els.stage.dataset.layout = current.layout;
  els.stage.dataset.surface = current.surface;
  els.stage.dataset.fit = current.fit;
  els.secondLabel.textContent = surfaceLabel(current.surface).toLowerCase();
  els.layoutName.textContent = `Second monitor ${LAYOUTS[current.layout].label.toLowerCase()} · ${FITS[current.fit].label}`;
  els.fitHint.textContent = FITS[current.fit].hint;
  els.borderless.checked = current.borderless;
  els.topmost.checked = current.topmost;

  for (const button of els.layout.querySelectorAll('button')) {
    const selected = button.dataset.layout === current.layout;
    button.setAttribute('aria-pressed', String(selected));
    button.classList.toggle('is-selected', selected);
  }
  for (const button of els.fit.querySelectorAll('button')) {
    const selected = button.dataset.fit === current.fit;
    button.setAttribute('aria-pressed', String(selected));
    button.classList.toggle('is-selected', selected);
  }
  for (const card of els.surface.querySelectorAll('.display-card')) {
    const selected = card.dataset.surface === current.surface;
    card.classList.toggle('is-selected', selected);
    card.querySelector('input').checked = selected;
  }
  els.stage.setAttribute('aria-label', `Preview: main workspace, with ${surfaceLabel(current.surface).toLowerCase()} on the ${LAYOUTS[current.layout].label.toLowerCase()} display.`);
}

function remoteHint(info) {
  if (info.guestOnline) return 'Device connected. Keep Codefield open on both screens; edits sync both ways.';
  if (info.reconnecting) return 'Reconnecting to the pairing stream…';
  if (!info.lanReady) {
    return info.hint || 'This server is bound to this computer only. Restart it with npm run start:lan from a normal terminal on a trusted Wi-Fi network, then pair again.';
  }
  return 'Scan on the same Wi-Fi. The code expires after six hours.';
}

function renderRemote() {
  if (!els) return;
  const info = remoteInfo;
  els.remoteIntro.hidden = Boolean(info);
  els.pair.hidden = !info;
  els.join.hidden = Boolean(info);
  if (!info) {
    els.remoteState.textContent = remoteBusy ? 'Starting pairing…' : 'Pair a phone or computer';
    els.remoteStart.disabled = remoteBusy || !hasDisplayHost();
    els.remoteStart.textContent = remoteBusy ? 'Starting…' : 'Pair a device';
    remoteQrKey = '';
    return;
  }
  els.remoteState.textContent = remoteBusy
    ? 'Starting pairing…'
    : info.guestOnline
      ? 'Device connected'
      : info.reconnecting
        ? 'Reconnecting…'
        : !info.lanReady
          ? 'LAN mode needed'
          : 'Waiting for device';
  els.remoteState.dataset.tone = info.guestOnline ? 'live' : info.reconnecting || !info.lanReady ? 'warn' : 'waiting';
  els.pairCode.textContent = info.code;
  const qr = info.qr || '';
  if (qr !== remoteQrKey) {
    remoteQrKey = qr;
    if (qr) els.pairQr.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(qr);
    else els.pairQr.removeAttribute('src');
  }
  els.pairQr.parentElement.hidden = !qr;
  els.pairQr.alt = info.joinUrl ? 'QR code for the phone companion' : 'QR code unavailable without LAN mode';
  if (info.joinUrl) {
    els.pairLink.href = info.joinUrl;
    els.pairLink.hidden = false;
    els.pairLink.title = info.joinUrl;
    els.pairLink.textContent = info.joinUrl.replace(/^https?:\/\//, '');
  } else {
    els.pairLink.removeAttribute('href');
    els.pairLink.hidden = true;
  }
  els.pairHint.textContent = remoteHint(info);
  els.pairCopy.disabled = !info.joinUrl;
  els.pairStop.disabled = remoteBusy;
}

async function startRemotePairing() {
  if (!els || remoteBusy) return;
  remoteBusy = true;
  els.error.hidden = true;
  renderRemote();
  let result;
  try {
    result = await requestRemoteDisplay();
  } catch {
    result = {ok: false, error: 'The paired display could not start.'};
  } finally {
    remoteBusy = false;
  }
  if (!result.ok) {
    els.error.textContent = result.error || 'The paired display could not start.';
    els.error.hidden = false;
    renderRemote();
    updateActions();
    return;
  }
  remoteInfo = result.remote || null;
  renderRemote();
  updateActions();
  els.pairCode.focus({preventScroll: true});
  flashSave(result.remote?.lanReady ? 'Pairing ready. Scan the code.' : 'Pairing created, but this server is not on the LAN yet.');
}

function joinPeerDisplay(event) {
  event.preventDefault();
  if (!els) return;
  const code = els.joinCode.value.toUpperCase().replace(/[^0-9A-Z]/g, '');
  if (code.length !== 6) {
    els.error.textContent = 'Enter the six-character code shown on the hosting workspace.';
    els.error.hidden = false;
    els.joinCode.focus();
    return;
  }
  els.error.hidden = true;
  let url;
  try {
    url = new URL('./floating.html', location.href);
    url.searchParams.set('pair', code);
  } catch {
    return;
  }
  const opened = window.open(url.href, 'codefield-floating-remote', 'popup=yes,width=560,height=780,resizable=yes,scrollbars=no');
  if (!opened) {
    els.error.textContent = 'Allow pop-ups for Codefield to open the paired display.';
    els.error.hidden = false;
    return;
  }
  dialog.close();
}

async function copyPairLink() {
  if (!els || !remoteInfo?.joinUrl) return;
  const url = remoteInfo.joinUrl;
  const copied = await copyText(url);
  if (copied) {
    flashSave('Companion link copied.');
  } else {
    els.pairLink.focus();
    flashSave('Clipboard is blocked here. The full link is shown - select it to copy.');
  }
}

function refreshStatus() {
  if (!els) return;
  const stored = readDisplayConfig();
  if (!displayConfigEquals(stored, current)) {
    current = stored;
    render();
  }
  const status = displaySnapshot();
  if (status.detected?.length) detected = status.detected;
  const summary = displaySummary({screens: detected, extended: status.extended});
  const denied = detectionDenied && !detected;
  els.detectedPill.dataset.tone = summary.extended ? 'extended' : 'quiet';
  els.detectedLabel.textContent = denied
    ? 'Monitor access needed'
    : !detected && !status.canDetect && !status.extended
      ? 'Monitor detection unavailable'
      : summary.label;
  els.detect.hidden = !status.canDetect;
  els.detect.textContent = detected ? 'Refresh monitors' : 'Detect monitors';
  remoteInfo = status.remote || null;
  renderRemote();

  if (detected?.length > 1) {
    const sizes = detected.map((screen, index) => {
      const label = screen.label ? screen.label : `Display ${index + 1}`;
      return `${label} ${screen.width} × ${screen.height}`;
    });
    els.stageSummary.textContent = sizes.join(' · ');
  } else if (denied) {
    els.stageSummary.textContent = 'Monitor access was not granted. Choose the arrangement and Codefield will place the companion on that side.';
  } else if (!detected && !status.canDetect) {
    els.stageSummary.textContent = 'This browser cannot list monitors. Choose the arrangement and Codefield will place the companion on that side.';
  } else if (summary.extended) {
    els.stageSummary.textContent = 'Second display detected. Choose its edge so Codefield can place the window.';
  } else {
    els.stageSummary.textContent = 'One display detected. The companion opens as a floating window and can be dragged over.';
  }
  updateActions();
}

function updateActions() {
  if (!els) return;
  const host = hasDisplayHost();
  if (remoteInfo) {
    els.open.hidden = true;
    els.open.disabled = true;
    els.closeWindow.hidden = false;
    els.closeWindow.textContent = 'Stop pairing';
    els.empty.hidden = true;
    return;
  }
  const open = bridgeIsOpen();
  els.open.hidden = false;
  els.open.disabled = !open && !host;
  els.open.innerHTML = open
    ? 'Focus second display <span aria-hidden="true">↗</span>'
    : 'Open second display <span aria-hidden="true">↗</span>';
  els.closeWindow.textContent = 'Close display';
  els.closeWindow.hidden = !open;
  els.empty.hidden = host || open;
}

function openCompanion() {
  els.error.hidden = true;
  if (bridgeIsOpen()) {
    focusDisplay();
    dialog.close();
    return;
  }
  const result = requestOpenDisplay();
  if (!result.ok) {
    els.error.textContent = result.error || 'The second display could not open.';
    els.error.hidden = false;
    return;
  }
  dialog.close();
}

function previewArrangement() {
  clearTimeout(previewTimer);
  els.stage.classList.remove('is-testing');
  // Restart the pulse even when Preview is pressed twice quickly.
  void els.stage.offsetWidth;
  els.stage.classList.add('is-testing');
  flashSave(`Preview · ${surfaceLabel(current.surface)} on the ${LAYOUTS[current.layout].label.toLowerCase()} display.`);
  previewTimer = setTimeout(() => els?.stage.classList.remove('is-testing'), 1800);
}

async function runDetect(quiet) {
  if (!els || els.detect.disabled) return;
  const previous = els.detect.textContent;
  els.detect.disabled = true;
  els.detect.textContent = 'Detecting…';
  const result = await detectDisplays();
  els.detect.disabled = false;
  if (result.ok) {
    detectionDenied = false;
    detected = result.screens;
    refreshStatus();
    if (!quiet) flashSave(`${result.screens.length} monitor${result.screens.length === 1 ? '' : 's'} found.`);
  } else {
    detectionDenied = true;
    refreshStatus();
    if (!quiet) els.detect.textContent = previous;
  }
}

async function detectIfPermitted() {
  if (!navigator.permissions?.query) return;
  try {
    const status = await navigator.permissions.query({name: 'window-management'});
    if (status.state === 'granted') await runDetect(true);
    else if (status.state === 'denied') {
      detectionDenied = true;
      refreshStatus();
    }
  } catch {}
}

export async function openDisplaySettings() {
  await loadStyles();
  build();
  if (dialog.open) {
    els.close.focus();
    return;
  }
  // Materialize the defaults on first open so the footer's "Saved on this
  // device" is literally true, even before the reader changes a control.
  current = writeDisplayConfig(readDisplayConfig());
  detected = displaySnapshot().detected;
  render();
  refreshStatus();
  els.error.hidden = true;
  dialog.showModal();
  detectIfPermitted();
}

export function initDisplaySettings() {
  document.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.ctrlKey || event.metaKey) return;
    if (!event.altKey || !event.shiftKey) return;
    if (String(event.key).toLowerCase() !== 'm') return;
    event.preventDefault();
    openDisplaySettings();
  });
  window.addEventListener('codefield:open-displays', openDisplaySettings);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initDisplaySettings, {once: true});
} else {
  initDisplaySettings();
}


