// Offline readiness (OPS03).
//
// Keeps runtime availability honest when the browser is offline. Browser
// workers can run only after their worker and runtime assets are cached.
// Local compilers need the Codefield server, and remote compilers need the
// network, so neither is advertised as runnable offline. The module is pure
// enough to test in Node; browser listeners and Cache API lookups are injected.

export const STATE_EVENT = 'cf:offline-readiness';
export const CAPABILITIES_ENDPOINT = '/api/execution/capabilities';

export const RUNTIME_LANGUAGES = Object.freeze([
  'javascript', 'ruby', 'python', 'rust', 'c', 'cpp',
  'csharp', 'java', 'crystal', 'go', 'elixir'
]);

export const BROWSER_WORKERS = Object.freeze(['javascript', 'ruby', 'python']);
export const LOCAL_OR_REMOTE = Object.freeze(['rust', 'c', 'cpp', 'go']);
export const REMOTE_ONLY = Object.freeze(['csharp', 'java', 'crystal']);

// Relative asset names from app/. The worker scripts are part of the shell;
// Ruby and Python also need their larger runtime files cached by the service
// worker after a run or an explicit download.
export const BROWSER_RUNTIME_ASSETS = Object.freeze({
  javascript: Object.freeze(['javascript-worker.js']),
  ruby: Object.freeze([
    'ruby-worker.js', 'ruby-value-history.js',
    'vendor/runtimes/ruby.mjs', 'vendor/runtimes/ruby+stdlib.wasm'
  ]),
  python: Object.freeze([
    'python-worker.js', 'vendor/runtimes/pyodide.mjs',
    'vendor/runtimes/pyodide.asm.js', 'vendor/runtimes/pyodide.asm.wasm',
    'vendor/runtimes/pyodide-lock.json', 'vendor/runtimes/python_stdlib.zip'
  ])
});

const LANGUAGE_NAMES = Object.freeze({
  javascript: 'JavaScript', ruby: 'Ruby', python: 'Python', rust: 'Rust',
  c: 'C', cpp: 'C++', csharp: 'C#', java: 'Java', crystal: 'Crystal',
  go: 'Go', elixir: 'Elixir'
});

function languageName(language) {
  return LANGUAGE_NAMES[language] || String(language || 'This language');
}

function normalizeAsset(value) {
  const text = String(value || '').trim();
  if (!text) return '';
  try {
    const url = new URL(text, 'http://localhost/app/');
    return decodeURIComponent(url.pathname).replace(/^\/+/, '');
  } catch {
    return text.replace(/\\/g, '/').replace(/^\.?\//, '');
  }
}

export function cachedAssetSet(values) {
  const set = new Set();
  for (const value of values || []) {
    const path = normalizeAsset(value);
    if (path) set.add(path);
  }
  return set;
}

export function missingRuntimeAssets(language, cachedValues = []) {
  const required = BROWSER_RUNTIME_ASSETS[language] || [];
  const cached = cachedValues instanceof Set ? cachedValues : cachedAssetSet(cachedValues);
  return required.filter(asset =>
    ![...cached].some(path => path === asset || path.endsWith('/' + asset))
  );
}

/**
 * Return the honest runtime state for one language.
 * `available` is true only when a run can actually start on this device.
 */
export function runtimeAvailability(language, {
  online = true,
  cachedAssets = [],
  localProviders = []
} = {}) {
  const id = String(language || '');
  const name = languageName(id);
  const providers = new Set((Array.isArray(localProviders) ? localProviders : []).map(item =>
    typeof item === 'string' ? item : String(item?.language || '')
  ).filter(Boolean));

  if (BROWSER_WORKERS.includes(id)) {
    const missing = missingRuntimeAssets(id, cachedAssets);
    if (online) {
      return {
        language: id, available: true, mode: 'browser', offline: false,
        label: 'Browser worker', reason: '', missing
      };
    }
    if (!missing.length) {
      return {
        language: id, available: true, mode: 'browser', offline: true,
        label: `${name} browser runtime · cached`, reason: '', missing
      };
    }
    return {
      language: id, available: false, mode: 'browser', offline: true,
      label: `${name} browser runtime`,
      reason: `${name} runtime is not cached yet. Connect once before going offline.`,
      missing
    };
  }

  if (id === 'elixir') {
    return {
      language: id, available: false, mode: 'none', offline: !online,
      label: 'Elixir', reason: 'Elixir execution is unavailable.', missing: []
    };
  }

  if (LOCAL_OR_REMOTE.includes(id)) {
    if (online) {
      const local = providers.has(id);
      return {
        language: id, available: true, mode: local ? 'local' : 'remote', offline: false,
        label: local ? 'Local toolchain' : 'Remote compiler service',
        reason: local ? '' : 'Local toolchain was not detected; using the remote compiler service.',
        missing: []
      };
    }
    return {
      language: id, available: false, mode: 'local', offline: true,
      label: `${name} local toolchain`,
      reason: 'Local compilation needs the Codefield server. Reconnect to run this language.',
      missing: []
    };
  }

  if (REMOTE_ONLY.includes(id)) {
    if (online) {
      return {
        language: id, available: true, mode: 'remote', offline: false,
        label: 'Remote compiler service', reason: '', missing: []
      };
    }
    return {
      language: id, available: false, mode: 'remote', offline: true,
      label: `${name} remote service`,
      reason: 'The remote compiler needs a network connection. Reconnect to run this language.',
      missing: []
    };
  }

  return {
    language: id, available: false, mode: 'none', offline: !online,
    label: name, reason: 'Execution is unavailable for this language.', missing: []
  };
}

function errorText(error) {
  return String(error?.message || error || '');
}

export function createOfflineReadiness(options = {}) {
  const win = options.window || (typeof window !== 'undefined' ? window : null);
  const doc = options.document || win?.document || (typeof document !== 'undefined' ? document : null);
  const nav = options.navigator || win?.navigator || (typeof navigator !== 'undefined' ? navigator : null);
  const cacheStorage = options.caches || win?.caches || globalThis.caches || null;
  const fetchImpl = options.fetchImpl || (typeof win?.fetch === 'function' ? win.fetch.bind(win) : (typeof fetch === 'function' ? fetch : null));
  const capabilitiesEndpoint = options.capabilitiesEndpoint || CAPABILITIES_ENDPOINT;
  const listeners = [];
  let destroyed = false;
  let pending = null;

  const state = {
    online: nav?.onLine !== false,
    initialized: false,
    cachedAssets: [],
    localProviders: [],
    languages: {},
    lastCapabilityCheck: null,
    capabilitiesError: '',
    updatedAt: 0
  };

  function on(target, type, handler) {
    if (!target || typeof target.addEventListener !== 'function') return;
    target.addEventListener(type, handler);
    listeners.push({target, type, handler});
  }

  function snapshot() {
    return {
      online: state.online,
      initialized: state.initialized,
      cachedAssets: state.cachedAssets.length,
      localProviders: [...state.localProviders],
      languages: Object.fromEntries(Object.entries(state.languages).map(([id, item]) => [id, {...item, missing: [...(item.missing || [])]}])),
      lastCapabilityCheck: state.lastCapabilityCheck,
      capabilitiesError: state.capabilitiesError,
      updatedAt: state.updatedAt
    };
  }

  function recompute() {
    state.languages = Object.fromEntries(RUNTIME_LANGUAGES.map(id => [id, runtimeAvailability(id, {
      online: state.online,
      cachedAssets: state.cachedAssets,
      localProviders: state.localProviders
    })]));
    state.updatedAt = Date.now();
  }

  function emit() {
    const value = snapshot();
    try { options.onStateChange?.(value); } catch {}
    try {
      if (win && typeof win.dispatchEvent === 'function') {
        if (typeof win.CustomEvent === 'function') win.dispatchEvent(new win.CustomEvent(STATE_EVENT, {detail: value}));
        else win.dispatchEvent({type: STATE_EVENT, detail: value});
      }
    } catch {}
    return value;
  }

  async function readCachedAssets() {
    if (typeof options.cachedAssets === 'function') {
      const result = await options.cachedAssets();
      state.cachedAssets = [...cachedAssetSet(result)];
      return state.cachedAssets;
    }
    const set = new Set(cachedAssetSet(Array.isArray(options.cachedAssets) ? options.cachedAssets : []));
    if (cacheStorage && typeof cacheStorage.keys === 'function' && typeof cacheStorage.open === 'function') {
      try {
        const names = await cacheStorage.keys();
        for (const name of names) {
          try {
            const cache = await cacheStorage.open(name);
            if (!cache || typeof cache.keys !== 'function') continue;
            for (const request of await cache.keys()) {
              const value = request?.url || request;
              const path = normalizeAsset(value);
              if (path) set.add(path);
            }
          } catch {}
        }
      } catch {}
    }
    state.cachedAssets = [...set];
    return state.cachedAssets;
  }

  async function refreshCapabilities() {
    if (!state.online) {
      state.localProviders = [];
      state.lastCapabilityCheck = Date.now();
      state.capabilitiesError = '';
      return state.localProviders;
    }
    if (typeof fetchImpl !== 'function') {
      state.localProviders = [];
      state.lastCapabilityCheck = Date.now();
      state.capabilitiesError = 'Runtime capability check is unavailable.';
      return state.localProviders;
    }
    try {
      const response = await fetchImpl(capabilitiesEndpoint, {
        headers: {Accept: 'application/json'},
        cache: 'no-store',
        signal: options.signal
      });
      if (!response || response.ok === false) throw new Error(`Capability check returned HTTP ${Number(response?.status) || 0}.`);
      const data = await response.json();
      const providers = Array.isArray(data?.providers) ? data.providers : [];
      state.localProviders = [...new Set(providers.map(item => String(item?.language || '')).filter(Boolean))];
      state.capabilitiesError = '';
    } catch (error) {
      state.localProviders = [];
      state.capabilitiesError = errorText(error) || 'Runtime capability check failed.';
    }
    state.lastCapabilityCheck = Date.now();
    return state.localProviders;
  }

  async function refresh({capabilities = true} = {}) {
    if (destroyed) return snapshot();
    await readCachedAssets();
    if (capabilities) await refreshCapabilities();
    state.initialized = true;
    recompute();
    return emit();
  }

  function check() {
    if (pending) return pending;
    pending = refresh().finally(() => { pending = null; });
    return pending;
  }

  function setOnline(online) {
    const next = Boolean(online);
    if (state.online === next && state.initialized) return snapshot();
    state.online = next;
    recompute();
    emit();
    void check();
    return snapshot();
  }

  function availability(language) {
    const id = String(language || '');
    if (!state.languages[id]) {
      const item = runtimeAvailability(id, {
        online: state.online,
        cachedAssets: state.cachedAssets,
        localProviders: state.localProviders
      });
      state.languages[id] = item;
      return {...item, missing: [...item.missing]};
    }
    const item = state.languages[id];
    return {...item, missing: [...item.missing]};
  }

  function setLocalProviders(providers) {
    state.localProviders = [...new Set((Array.isArray(providers) ? providers : []).map(item =>
      typeof item === 'string' ? item : String(item?.language || '')
    ).filter(Boolean))];
    state.lastCapabilityCheck = Date.now();
    state.capabilitiesError = '';
    recompute();
    return emit();
  }

  const onOffline = () => setOnline(false);
  const onOnline = () => setOnline(true);
  const onVisibility = () => {
    if (doc?.visibilityState === 'visible' && state.online) void check();
  };

  on(win, 'offline', onOffline);
  on(win, 'online', onOnline);
  on(doc, 'visibilitychange', onVisibility);

  recompute();

  function destroy() {
    destroyed = true;
    for (const item of listeners.splice(0)) {
      try { item.target.removeEventListener?.(item.type, item.handler); } catch {}
    }
  }

  return {
    state,
    refresh,
    check,
    setOnline,
    availability,
    isAvailable: language => availability(language).available,
    setLocalProviders,
    snapshot,
    destroy
  };
}

// One shared controller for the shell (pwa.js) and the Playground/Files pages
// (app.js). Dynamic imports of this module resolve to the same instance, so a
// module-level singleton prevents duplicate controllers and duplicate events.
let sharedReadiness = null;
export function getOfflineReadiness(options = {}) {
  const win = options.window || (typeof window !== 'undefined' ? window : null);
  if (sharedReadiness) return sharedReadiness;
  if (win?.__cfOfflineReadiness) {
    sharedReadiness = win.__cfOfflineReadiness;
    return sharedReadiness;
  }
  sharedReadiness = createOfflineReadiness(options);
  try {
    if (win) win.__cfOfflineReadiness = sharedReadiness;
  } catch {}
  return sharedReadiness;
}
