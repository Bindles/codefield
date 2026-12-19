// Update and offline recovery (OPS02).
//
// Keeps an open tab usable across a deploy. It never reloads on its own:
// it flushes drafts, shows a user-controlled reload action when the build or a
// lazy chunk changes, and keeps the last good shell when the network drops.
// Dependency injection keeps the state machine testable without a browser.

export const UPDATE_ENDPOINT = '/api/build/version';
export const FLUSH_EVENT = 'cf:flush-drafts';
export const SW_UPDATE_EVENT = 'cf:sw-update-ready';
export const CHUNK_ERROR_EVENT = 'cf:chunk-error';
export const STATE_EVENT = 'cf:update-state';

const CHUNK_ERROR_PATTERN = /(?:Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module|Loading chunk [\w-]+ failed|ChunkLoadError|route-chunk-[A-Z0-9]+\.js|route-[\w.-]+\.[A-Z0-9]+\.bundle\.js)/i;
const RELOAD_NOTICE = 'A new version is ready. Reload to finish the update. Your drafts are saved.';
const OFFLINE_NOTICE = 'You are offline. Codefield keeps the last working version.';

function errorText(value) {
  if (!value) return '';
  if (typeof value === 'string') return value;
  const parts = [
    value.message,
    value.reason?.message,
    value.reason,
    value.filename,
    value.target?.src,
    value.error?.message
  ];
  return parts.filter(Boolean).map(String).join(' ');
}

export function isChunkLoadFailure(value) {
  return CHUNK_ERROR_PATTERN.test(errorText(value));
}

function normalizeAssetName(value) {
  const text = String(value || '').trim();
  if (!text) return '';
  try {
    const url = new URL(text, 'http://localhost/app/');
    return decodeURIComponent(url.pathname.split('/').pop() || '');
  } catch {
    return text.split(/[\\/]/).pop() || text;
  }
}

function stateSnapshot(state) {
  return {
    status: state.status,
    notice: state.notice,
    canReload: state.canReload,
    online: state.online,
    buildId: state.buildId,
    latestBuildId: state.latestBuildId,
    pendingChunks: state.pendingChunks,
    dismissed: state.dismissed
  };
}

export function createUpdateRecovery(options = {}) {
  const win = options.window || (typeof window !== 'undefined' ? window : null);
  const doc = options.document || win?.document || (typeof document !== 'undefined' ? document : null);
  const nav = options.navigator || win?.navigator || (typeof navigator !== 'undefined' ? navigator : null);
  const loc = options.location || win?.location || (typeof location !== 'undefined' ? location : null);
  const endpoint = options.endpoint || UPDATE_ENDPOINT;
  const fetchImpl = options.fetchImpl || (typeof win?.fetch === 'function' ? win.fetch.bind(win) : null);
  const listeners = [];
  let noticeNode = null;

  const state = {
    status: 'idle',
    notice: '',
    canReload: false,
    online: nav?.onLine !== false,
    buildId: typeof options.buildId === 'string' ? options.buildId : '',
    latestBuildId: '',
    pendingChunks: 0,
    dismissed: false
  };

  function on(target, type, handler, capture = false) {
    if (!target || typeof target.addEventListener !== 'function') return;
    target.addEventListener(type, handler, capture);
    listeners.push({ target, type, handler, capture });
  }

  function emitState() {
    const snapshot = stateSnapshot(state);
    try {
      if (typeof options.onStateChange === 'function') options.onStateChange(snapshot);
    } catch {}
    try {
      if (win && typeof win.dispatchEvent === 'function' && typeof win.CustomEvent === 'function') {
        win.dispatchEvent(new win.CustomEvent(STATE_EVENT, { detail: snapshot }));
      }
    } catch {}
    return snapshot;
  }

  function renderNotice() {
    if (options.render === false || !doc || typeof doc.createElement !== 'function') return;
    const existing = typeof doc.getElementById === 'function' ? doc.getElementById('cf-update-recovery') : null;
    const visible = state.notice && ['update-ready', 'chunk-error', 'offline'].includes(state.status);
    if (!visible) {
      existing?.remove?.();
      noticeNode = null;
      return;
    }
    // The PWA update button already owns this state; do not add a second one.
    if (state.status === 'update-ready' && typeof doc.getElementById === 'function' && doc.getElementById('cf-update-ready')) {
      existing?.remove?.();
      return;
    }
    let node = existing || (noticeNode?.isConnected === false ? null : noticeNode);
    if (!node) {
      noticeNode = null;
      node = doc.createElement('button');
      node.type = 'button';
      node.id = 'cf-update-recovery';
      node.className = 'cf-update-ready';
      node.setAttribute?.('role', 'status');
      node.setAttribute?.('aria-live', 'polite');
      if (typeof node.addEventListener === 'function') {
        node.addEventListener('click', handleNoticeAction);
      } else {
        node.onclick = handleNoticeAction;
      }
      noticeNode = node;
    }
    node.dataset && (node.dataset.status = state.status);
    if (state.status === 'offline') {
      node.textContent = 'Offline — retry';
      node.setAttribute?.('aria-label', 'You are offline. Retry the update check when the connection returns.');
      node.title = state.notice;
    } else {
      node.textContent = 'Update ready — Reload';
      node.setAttribute?.('aria-label', 'Reload Codefield to use the new version. Your drafts are saved.');
      node.title = state.notice;
    }
    if (node.parentNode || node.isConnected) return;
    if (doc.body && typeof doc.body.append === 'function') doc.body.append(node);
  }

  function handleNoticeAction() {
    if (state.status === 'offline') {
      void checkForUpdate();
      return;
    }
    reload(state.status === 'chunk-error' ? 'chunk-error' : 'update');
  }

  function setState(patch = {}) {
    Object.assign(state, patch);
    renderNotice();
    return emitState();
  }

  function flushDrafts() {
    let flushed = false;
    try {
      if (win && typeof win.codefieldFlushDrafts === 'function') {
        win.codefieldFlushDrafts();
        flushed = true;
      }
    } catch {}
    try {
      if (typeof options.flushDrafts === 'function') {
        options.flushDrafts();
        flushed = true;
      }
    } catch {}
    try {
      if (win && typeof win.dispatchEvent === 'function' && typeof win.Event === 'function') {
        win.dispatchEvent(new win.Event(FLUSH_EVENT));
        flushed = true;
      }
    } catch {}
    return flushed;
  }

  function updateReady(info = {}) {
    setState({
      status: 'update-ready',
      notice: RELOAD_NOTICE,
      canReload: true,
      dismissed: false,
      ...(typeof info.buildId === 'string' && info.buildId ? { latestBuildId: info.buildId } : {})
    });
    flushDrafts();
    return stateSnapshot(state);
  }

  function recoverChunk(error, source = '') {
    if (!isChunkLoadFailure(error)) return false;
    const next = {
      status: 'chunk-error',
      notice: RELOAD_NOTICE,
      canReload: true,
      dismissed: false,
      pendingChunks: state.pendingChunks + 1
    };
    if (source) next.source = source;
    setState(next);
    flushDrafts();
    return true;
  }

  function loadedAssets() {
    if (typeof options.loadedAssets === 'function') {
      return [...new Set((options.loadedAssets() || []).map(normalizeAssetName).filter(Boolean))];
    }
    const names = new Set();
    const add = value => {
      const name = normalizeAssetName(value);
      if (name) names.add(name);
    };
    try {
      for (const node of doc?.querySelectorAll?.('script[src],link[href]') || []) {
        add(node.getAttribute?.('src') || node.getAttribute?.('href') || '');
      }
    } catch {}
    try {
      for (const entry of win?.performance?.getEntriesByType?.('resource') || []) add(entry.name);
    } catch {}
    return [...names];
  }

  async function checkForUpdate() {
    if (nav?.onLine === false) {
      setState({
        online: false,
        ...(state.status === 'idle' || state.status === 'online'
          ? { status: 'offline', notice: OFFLINE_NOTICE, canReload: false }
          : {})
      });
      return { ok: false, offline: true, update: false, buildId: state.buildId };
    }
    if (typeof fetchImpl !== 'function') {
      return { ok: false, available: false, update: false, error: 'Update check is unavailable.', buildId: state.buildId };
    }
    let response;
    try {
      response = await fetchImpl(endpoint, {
        cache: 'no-store',
        headers: { Accept: 'application/json' },
        signal: options.signal
      });
    } catch (error) {
      if (nav?.onLine === false) {
        setState({
          online: false,
          ...(state.status === 'idle' || state.status === 'online'
            ? { status: 'offline', notice: OFFLINE_NOTICE, canReload: false }
            : {})
        });
        return { ok: false, offline: true, update: false, buildId: state.buildId };
      }
      return { ok: false, update: false, error: error?.message || 'Update check failed.', buildId: state.buildId };
    }
    if (!response || response.ok === false) {
      return { ok: false, update: false, status: Number(response?.status) || 0, error: 'Update check returned an error.', buildId: state.buildId };
    }
    let manifest;
    try {
      manifest = await response.json();
    } catch {
      return { ok: false, update: false, error: 'Update check returned invalid JSON.', buildId: state.buildId };
    }
    const latest = typeof manifest?.buildId === 'string' ? manifest.buildId.trim() : '';
    if (!latest) {
      return { ok: false, available: false, update: false, error: 'No build id is available yet.', buildId: state.buildId };
    }
    const manifestAssets = new Set(
      (Array.isArray(manifest?.assets) ? manifest.assets : [])
        .map(normalizeAssetName)
        .filter(name => /^route-/.test(name))
    );
    const currentAssets = loadedAssets().filter(name => /^route-/.test(name));
    const staleAsset = manifestAssets.size > 0 && currentAssets.some(name => !manifestAssets.has(name));
    const previous = state.buildId;
    const changed = Boolean(previous && previous !== latest);
    if (changed || staleAsset) {
      updateReady({ buildId: latest });
      return { ok: true, update: true, buildId: latest, previousBuildId: previous, staleAsset };
    }
    if (!previous) state.buildId = latest;
    setState({
      online: true,
      latestBuildId: latest,
      ...(state.status === 'offline' ? { status: 'idle', notice: '' } : {})
    });
    return { ok: true, update: false, buildId: state.latestBuildId, ...(staleAsset ? { staleAsset: true } : {}) };
  }

  function reload(reason = 'update') {
    if (typeof options.reload === 'function') {
      flushDrafts();
      setState({ status: 'reloading', notice: '', canReload: false });
      options.reload(reason);
      return true;
    }
    if (!loc || typeof loc.reload !== 'function') return false;
    flushDrafts();
    setState({ status: 'reloading', notice: '', canReload: false });
    loc.reload();
    return true;
  }

  function dismiss() {
    setState({ status: 'idle', notice: '', canReload: false, dismissed: true });
    return stateSnapshot(state);
  }

  const onOffline = () => {
    setState({
      online: false,
      ...(state.status === 'idle' || state.status === 'online'
        ? { status: 'offline', notice: OFFLINE_NOTICE, canReload: false }
        : {})
    });
  };
  const onOnline = () => {
    setState({
      online: true,
      ...(state.status === 'offline' ? { status: 'idle', notice: '' } : {})
    });
    void checkForUpdate();
  };
  const onRejection = event => {
    if (recoverChunk(event?.reason ?? event, 'unhandledrejection')) event?.preventDefault?.();
  };
  const onError = event => {
    if (recoverChunk(event, 'error')) event?.preventDefault?.();
  };
  const onSwUpdate = event => {
    updateReady({ registration: event?.detail?.registration, buildId: event?.detail?.buildId });
  };
  const onChunkEvent = event => {
    recoverChunk(event?.detail?.error ?? event?.detail ?? event, 'cf:chunk-error');
  };
  const onVisibility = () => {
    if (doc?.visibilityState === 'visible' && nav?.onLine !== false
      && !['chunk-error', 'update-ready', 'reloading'].includes(state.status)) {
      void checkForUpdate();
    }
  };

  on(win, 'offline', onOffline);
  on(win, 'online', onOnline);
  on(win, 'unhandledrejection', onRejection);
  on(win, 'error', onError, true);
  on(win, 'vite:preloadError', onError);
  on(win, SW_UPDATE_EVENT, onSwUpdate);
  on(win, CHUNK_ERROR_EVENT, onChunkEvent);
  on(doc, 'visibilitychange', onVisibility);

  renderNotice();

  function destroy() {
    for (const item of listeners.splice(0)) {
      try { item.target.removeEventListener?.(item.type, item.handler, item.capture); } catch {}
    }
    try { noticeNode?.remove?.(); } catch {}
    noticeNode = null;
  }

  return {
    state,
    flushDrafts,
    checkForUpdate,
    updateReady,
    recoverChunk,
    reload,
    dismiss,
    destroy,
    snapshot: () => stateSnapshot(state)
  };
}
