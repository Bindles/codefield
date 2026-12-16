import { newId } from './portable-id.js';
// Second-display bridge.
//
// Any workspace editor registers a host. The bridge owns the single companion
// window: opening it with the right bounds, mirroring state, accepting edits,
// applying live configuration changes and remembering which editor is active.

import {
  DISPLAY_SURFACES,
  companionBounds,
  normalizeDisplayConfig,
  pickSecondScreen,
  readDisplayConfig,
  screenRect,
  writeDisplayConfig
} from './display-config.js';
import {
  bootstrapRemoteSession,
  closeRemoteSession,
  connectRemoteEvents,
  createRemoteSession,
  sendRemoteMessage
} from './display-remote.js';

const hosts = [];
const listeners = new Set();
let popup = null;
let token = '';
let activeToken = '';
let activeHost = null;
let boundState = null;
let detectedScreens = null;
let screenSource = null;
const screenSources = new WeakSet();
let placement = {left: 0, top: 0, width: 0, height: 0};
let lastPlacement = '';
let placing = false;
let pendingPlacement = null;
let config = readDisplayConfig();
let listening = false;
let detachTimer = 0;
let watchTimer = 0;
let remote = null;
let remoteSource = null;
let remoteRestore = null;
let restoredState = null;
let restoreHostTimer = 0;
const REMOTE_STORAGE_KEY = 'codefield.display.remote';

function notify() {
  for (const listener of listeners) {
    try { listener(snapshot()); } catch {}
  }
}

function publicRemote() {
  if (!remote) return null;
  return {
    id: remote.id,
    code: remote.code,
    joinUrl: remote.joinUrl,
    qr: remote.qr,
    lanReady: remote.lanReady,
    hint: remote.hint,
    guestOnline: remote.guestOnline,
    reconnecting: remote.reconnecting,
    device: remote.device || '',
    expiresAt: remote.expiresAt
  };
}

function readSavedRemote() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(REMOTE_STORAGE_KEY) || 'null');
    if (!saved || typeof saved.id !== 'string' || typeof saved.hostToken !== 'string') return null;
    return saved;
  } catch {
    return null;
  }
}

function workspacePath() {
  try { return location.pathname + location.search; } catch { return ''; }
}

function saveRemote() {
  if (!remote) return;
  try {
    sessionStorage.setItem(REMOTE_STORAGE_KEY, JSON.stringify({
      id: remote.id,
      code: remote.code,
      hostToken: remote.hostToken,
      joinUrl: remote.joinUrl,
      qr: remote.qr,
      lanReady: remote.lanReady,
      hint: remote.hint,
      expiresAt: remote.expiresAt,
      workspacePath: workspacePath()
    }));
  } catch {}
}

function clearSavedRemote() {
  try { sessionStorage.removeItem(REMOTE_STORAGE_KEY); } catch {}
}

function applyRestoredState(host) {
  if (!restoredState || !host) return false;
  const live = readState(host);
  if (!live || (restoredState.language && live.language !== restoredState.language)) {
    // The session belongs to a different editor/language. Do not paste one
    // workspace's code into another; let the current host post its own state.
    restoredState = null;
    return false;
  }
  const state = restoredState;
  restoredState = null;
  boundState = state;
  try { host.onEdit?.(state); } catch {}
  return true;
}

async function restoreRemoteDisplay() {
  const saved = readSavedRemote();
  if (!saved || remote) return null;
  if (!saved.workspacePath) {
    clearSavedRemote();
    return null;
  }
  if (saved.workspacePath !== workspacePath()) return null;
  const boot = await bootstrapRemoteSession(saved.id, saved.hostToken);
  if (!boot.ok) {
    // Keep the record after a transport failure so a later reload can recover;
    // only a definitively ended session is discarded.
    if (boot.status === 403 || boot.status === 404) clearSavedRemote();
    return null;
  }
  if (boot.role !== 'host') {
    clearSavedRemote();
    return null;
  }
  remote = {
    id: saved.id,
    code: String(saved.code || ''),
    hostToken: saved.hostToken,
    joinUrl: saved.joinUrl || null,
    qr: saved.qr || null,
    lanReady: Boolean(saved.lanReady),
    hint: String(saved.hint || ''),
    guestOnline: Boolean(boot.guestOnline),
    reconnecting: false,
    device: '',
    expiresAt: Number(saved.expiresAt) || 0
  };
  restoredState = boot.state && typeof boot.state === 'object'
    ? {
        language: typeof boot.state.language === 'string' ? boot.state.language : 'javascript',
        code: typeof boot.state.code === 'string' ? boot.state.code : '',
        label: typeof boot.state.label === 'string' ? boot.state.label.slice(0, 80) : 'Workspace'
      }
    : null;
  boundState = restoredState;
  // Wait for a real workspace editor before opening the host stream. A page
  // with no editor must not look like an online host to guests.
  const host = currentHost();
  if (host) {
    // The server may have a guest edit that landed while this tab was away.
    // Put it into the editor before the first local state broadcast can
    // overwrite it.
    applyRestoredState(host);
    bindRemoteEvents();
    postConfig();
    postState();
  } else {
    clearTimeout(restoreHostTimer);
    restoreHostTimer = setTimeout(() => {
      if (!remote || currentHost()) return;
      const closing = remote;
      cleanupRemote();
      closeRemoteSession(closing.id, closing.hostToken).catch(() => {});
      notify();
    }, 20_000);
  }
  notify();
  return remote;
}

export function snapshot() {
  return {
    detected: detectedScreens ? [...detectedScreens] : null,
    extended: Boolean(window.screen?.isExtended),
    canDetect: typeof window.getScreenDetails === 'function',
    remote: publicRemote()
  };
}

export function subscribeDisplay(listener) {
  if (typeof listener !== 'function') return () => {};
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function isOpen() {
  return Boolean((popup && !popup.closed) || remote);
}

export function hasDisplayHost() {
  return Boolean(activeHost || hosts.length);
}

function currentHost() {
  return activeHost && hosts.includes(activeHost) ? activeHost : hosts.at(-1) || null;
}

function post(message) {
  if (remote) {
    sendRemoteMessage(remote.id, remote.hostToken, message).catch(() => {});
    return true;
  }
  if (!isOpen() || !token) return false;
  try {
    popup.postMessage({token, ...message}, location.origin);
    return true;
  } catch {
    return false;
  }
}

function readState(host) {
  if (!host) return null;
  try {
    const value = host.getState?.();
    if (!value || typeof value !== 'object') return null;
    return {
      language: typeof value.language === 'string' ? value.language : 'javascript',
      code: typeof value.code === 'string' ? value.code : '',
      label: typeof value.label === 'string' ? value.label.slice(0, 80) : host.label || 'Workspace'
    };
  } catch {
    return null;
  }
}

function postState() {
  if (!isOpen()) return;
  const host = currentHost();
  const next = readState(host);
  if (!next) return;
  boundState = next;
  post({type: 'codefield-state', ...next});
}

function postConfig() {
  post({type: 'codefield-display-config', config: normalizeDisplayConfig(config)});
}

function postDetached() {
  post({type: 'codefield-display-detached'});
}

export function syncDisplay() {
  if (isOpen() && currentHost()) postState();
}

function featuresFor(bounds) {
  return [
    'popup=yes',
    `width=${Math.max(320, Math.round(bounds.width))}`,
    `height=${Math.max(300, Math.round(bounds.height))}`,
    `left=${Math.round(bounds.left)}`,
    `top=${Math.round(bounds.top)}`,
    'resizable=yes',
    'scrollbars=no'
  ].join(',');
}

function geometryFor(value) {
  const primary = screenRect(window.screen) || {left: 0, top: 0, width: 1440, height: 900};
  const secondary = pickSecondScreen(detectedScreens, value.layout) || null;
  const bounds = companionBounds(value, primary, secondary);
  // One display (or a browser that cannot report an extended desktop): keep
  // the companion on screen instead of trying to place it past the edge.
  if (!secondary && window.screen?.isExtended !== true) {
    return {
      ...bounds,
      left: primary.left + Math.round((primary.width - bounds.width) / 2),
      top: primary.top + Math.round((primary.height - bounds.height) / 2)
    };
  }
  return bounds;
}

async function requestPlacement(bounds, options = {}, requestToken = token) {
  if (!requestToken || requestToken !== token || !isOpen()) return false;
  try {
    const response = await fetch('/api/floating-window', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({
        action: 'place',
        token: requestToken,
        x: bounds.left,
        y: bounds.top,
        width: bounds.width,
        height: bounds.height,
        borderless: Boolean(options.borderless),
        topmost: Boolean(options.topmost)
      })
    });
    if (!response.ok || requestToken !== token) return false;
    placement = {...bounds};
    notify();
    return true;
  } catch {
    return false;
  }
}

function placementSignature(bounds, options = {}) {
  return [bounds.left, bounds.top, bounds.width, bounds.height, options.borderless, options.topmost].join(':');
}

function placeCurrent({force = false} = {}) {
  if (remote || !isOpen()) return;
  const bounds = geometryFor(config);
  const signature = placementSignature(bounds, config);
  if (!force && signature === lastPlacement) return;
  lastPlacement = signature;
  pendingPlacement = {
    bounds: {...bounds},
    options: {borderless: config.borderless, topmost: config.topmost},
    token
  };
  flushPlacement();
}

// PowerShell placements are slow enough to finish out of order. Keep one in
// flight and let a newer request replace whatever was waiting, so the final
// configuration always wins.
async function flushPlacement() {
  if (placing) return;
  placing = true;
  while (pendingPlacement) {
    const next = pendingPlacement;
    pendingPlacement = null;
    const ok = await requestPlacement(next.bounds, next.options, next.token);
    if (!ok && lastPlacement === placementSignature(next.bounds, next.options)) lastPlacement = '';
  }
  placing = false;
}

function stopWatching() {
  clearInterval(watchTimer);
  watchTimer = 0;
}

// A popup closed with its own title-bar button is not something the opener is
// told about. Poll the handle while it is open so the settings panel and the
// header action return to their closed state without needing a click.
function watchPopup() {
  stopWatching();
  watchTimer = setInterval(() => {
    let closed = true;
    try { closed = !popup || popup.closed; } catch {}
    if (!closed) return;
    stopWatching();
    popup = null;
    token = '';
    activeToken = '';
    boundState = null;
    notify();
  }, 600);
}

function bindMessages() {
  if (listening) return;
  listening = true;
  window.addEventListener('message', event => {
    if (!isOpen() || event.origin !== location.origin || event.source !== popup) return;
    const data = event.data;
    if (!data || data.token !== token) return;
    if (data.type === 'codefield-ready') {
      activeToken = token;
      postConfig();
      postState();
      placeCurrent();
      notify();
      return;
    }
    if (data.type === 'codefield-display-preference' && DISPLAY_SURFACES.includes(data.surface)) {
      const next = writeDisplayConfig({...readDisplayConfig(), surface: data.surface});
      config = next;
      postConfig();
      notify();
      return;
    }
    if (data.type === 'codefield-edit' && typeof data.code === 'string' && activeToken === token) {
      const host = currentHost();
      if (!host || !boundState) return;
      if (data.language && boundState.language && data.language !== boundState.language) return;
      if (data.code === boundState.code) return;
      const next = {...boundState, code: data.code};
      boundState = next;
      try { host.onEdit?.(next); } catch {}
    }
  });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && isOpen()) postConfig();
  });
}

function cleanupRemote() {
  if (remoteSource) {
    try { remoteSource.close(); } catch {}
    remoteSource = null;
  }
  remote = null;
  boundState = null;
  restoredState = null;
  clearTimeout(restoreHostTimer);
  restoreHostTimer = 0;
  pendingPlacement = null;
  clearSavedRemote();
}

function bindRemoteEvents() {
  if (!remote) return;
  if (remoteSource) {
    try { remoteSource.close(); } catch {}
  }
  remoteSource = connectRemoteEvents({
    sessionId: remote.id,
    token: remote.hostToken,
    onMessage: remoteMessage,
    onOpen: () => {
      if (!remote) return;
      remote.reconnecting = false;
      postConfig();
      postState();
      notify();
    },
    onError: () => {
      if (!remote) return;
      remote.reconnecting = true;
      notify();
    }
  });
}

function remoteMessage(data) {
  if (!remote || !data || typeof data.type !== 'string') return;
  if (data.type === 'codefield-guest-joined') {
    remote.guestOnline = true;
    remote.reconnecting = false;
    postConfig();
    postState();
    notify();
    return;
  }
  if (data.type === 'codefield-guest-left') {
    remote.guestOnline = false;
    remote.device = '';
    notify();
    return;
  }
  if (data.type === 'codefield-guest-leaving') {
    remote.guestOnline = false;
    notify();
    return;
  }
  if (data.type === 'codefield-session-closed') {
    cleanupRemote();
    notify();
    return;
  }
  if (data.type === 'codefield-ready') {
    remote.guestOnline = true;
    remote.reconnecting = false;
    remote.device = typeof data.device === 'string' ? data.device.slice(0, 80) : '';
    postConfig();
    postState();
    notify();
    return;
  }
  if (data.type === 'codefield-request-state') {
    postConfig();
    postState();
    return;
  }
  if (data.type === 'codefield-display-preference' && DISPLAY_SURFACES.includes(data.surface)) {
    const next = writeDisplayConfig({...readDisplayConfig(), surface: data.surface});
    config = next;
    postConfig();
    notify();
    return;
  }
  if (data.type === 'codefield-edit' && typeof data.code === 'string') {
    const host = currentHost();
    if (!host || !boundState) return;
    if (data.language && boundState.language && data.language !== boundState.language) return;
    if (data.code === boundState.code) return;
    const next = {...boundState, code: data.code};
    boundState = next;
    try { host.onEdit?.(next); } catch {}
  }
}

export async function requestRemoteDisplay() {
  if (remoteRestore) await remoteRestore;
  if (remote) return {ok: true, remote: publicRemote()};
  if (popup && !popup.closed) closeDisplay();
  stopWatching();
  const host = currentHost();
  if (!host) return {ok: false, error: 'Open a workspace editor (Playground, Practice, Studio or Algorithm) to link a display.'};
  activeHost = host;
  config = readDisplayConfig();
  const state = readState(host);
  const result = await createRemoteSession({state, config: normalizeDisplayConfig(config)});
  if (!result.ok) return result;
  remote = {
    id: result.id,
    code: result.code,
    hostToken: result.hostToken,
    joinUrl: result.joinUrl,
    qr: result.qr,
    lanReady: result.lanReady,
    hint: result.hint,
    guestOnline: Boolean(result.guestOnline),
    reconnecting: false,
    device: '',
    expiresAt: result.expiresAt
  };
  boundState = state;
  saveRemote();
  bindRemoteEvents();
  notify();
  return {ok: true, remote: publicRemote()};
}

export function connectDisplayHost(host = {}) {
  const handle = {
    label: String(host.label || 'Workspace').slice(0, 80),
    getState: host.getState,
    onEdit: host.onEdit,
    sync: () => {
      if (activeHost === handle) postState();
    },
    activate: () => {
      if (activeHost === handle) return;
      activeHost = handle;
      clearTimeout(detachTimer);
      if (isOpen()) {
        postConfig();
        postState();
      }
      notify();
    },
    disconnect: () => {
      const index = hosts.indexOf(handle);
      if (index >= 0) hosts.splice(index, 1);
      if (activeHost === handle) {
        activeHost = hosts.at(-1) || null;
        if (isOpen()) {
          if (activeHost) {
            clearTimeout(detachTimer);
            postState();
            postConfig();
          } else {
            // A language switch destroys and recreates the editor in the same
            // task. Wait briefly so the companion does not flash "closed"
            // between the two hosts.
            clearTimeout(detachTimer);
            detachTimer = setTimeout(() => {
              if (isOpen() && !currentHost()) postDetached();
            }, 260);
          }
        }
      }
      notify();
    }
  };
  hosts.push(handle);
  activeHost = handle;
  clearTimeout(detachTimer);
  clearTimeout(restoreHostTimer);
  restoreHostTimer = 0;
  applyRestoredState(handle);
  if (remote && !remoteSource) bindRemoteEvents();
  if (isOpen()) {
    postConfig();
    postState();
  }
  notify();
  return handle;
}

function createDisplayToken() {
  return newId();
}

export function requestOpenDisplay() {
  if (remote) return {ok: false, error: 'A paired display is already active. Stop pairing first.'};
  if (isOpen()) {
    popup.focus();
    return {ok: true, focused: true, bounds: {...placement}};
  }
  stopWatching();
  pendingPlacement = null;
  const host = currentHost();
  if (!host) return {ok: false, error: 'Open a workspace editor (Playground, Practice, Studio or Algorithm) to link a second display.'};
  activeHost = host;
  config = readDisplayConfig();
  const bounds = geometryFor(config);
  token = createDisplayToken();
  activeToken = '';
  boundState = readState(host);
  lastPlacement = '';
  bindMessages();
  try {
    popup = window.open('./floating.html#' + token, 'codefield-floating', featuresFor(bounds));
  } catch {
    popup = null;
  }
  if (!popup) {
    return {ok: false, error: 'Allow pop-ups for Codefield to open the second display.'};
  }
  placement = {...bounds};
  // The local helper waits for the window title, so this can run immediately.
  setTimeout(() => placeCurrent(), 200);
  watchPopup();
  notify();
  return {ok: true, bounds};
}

export function focusDisplay() {
  if (!isOpen()) return false;
  try { popup.focus(); } catch { return false; }
  return true;
}

export function closeDisplay() {
  if (remote) {
    const closing = remote;
    cleanupRemote();
    closeRemoteSession(closing.id, closing.hostToken).catch(() => {});
    notify();
    return true;
  }
  if (!isOpen()) {
    stopWatching();
    return false;
  }
  try { popup.close(); } catch {}
  stopWatching();
  pendingPlacement = null;
  popup = null;
  token = '';
  activeToken = '';
  boundState = null;
  notify();
  return true;
}

function readScreens(details) {
  return details.screens.map(screen => ({
    left: screen.availLeft,
    top: screen.availTop,
    width: screen.availWidth,
    height: screen.availHeight,
    isPrimary: screen.isPrimary,
    label: screen.label || ''
  }));
}

export async function detectDisplays() {
  if (typeof window.getScreenDetails !== 'function') {
    return {ok: false, error: 'This browser cannot list monitors. Choose the arrangement instead.'};
  }
  try {
    const details = await window.getScreenDetails();
    screenSource = details;
    detectedScreens = readScreens(details);
    if (typeof details.addEventListener === 'function' && !screenSources.has(details)) {
      screenSources.add(details);
      details.addEventListener('screenschange', () => {
        if (screenSource !== details) return;
        detectedScreens = readScreens(details);
        if (isOpen()) placeCurrent({force: true});
        notify();
      });
    }
    if (isOpen()) placeCurrent({force: true});
    notify();
    return {ok: true, screens: [...detectedScreens]};
  } catch (error) {
    return {ok: false, error: error?.message || 'Monitor access was not granted.'};
  }
}

window.addEventListener('codefield:display-config', event => {
  const next = normalizeDisplayConfig(event.detail);
  const placementChanged = next.layout !== config.layout
    || next.fit !== config.fit
    || next.borderless !== config.borderless
    || next.topmost !== config.topmost;
  config = next;
  if (!isOpen()) return;
  postConfig();
  if (placementChanged) placeCurrent();
});

window.addEventListener('beforeunload', () => {
  stopWatching();
  // A paired session deliberately survives this tab reloading. Its token is
  // scoped to sessionStorage, so another tab cannot silently adopt the host.
  if (popup && !popup.closed) {
    try { popup.close(); } catch {}
  }
});

remoteRestore = restoreRemoteDisplay();
