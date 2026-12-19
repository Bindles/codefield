import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BROWSER_RUNTIME_ASSETS,
  RUNTIME_LANGUAGES,
  cachedAssetSet,
  createOfflineReadiness,
  getOfflineReadiness,
  missingRuntimeAssets,
  runtimeAvailability,
  STATE_EVENT
} from '../app/offline-readiness.js';

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

function fakeTarget(extra = {}) {
  const listeners = new Map();
  return {
    ...extra,
    addEventListener(type, handler) {
      const list = listeners.get(type) || [];
      list.push(handler);
      listeners.set(type, list);
    },
    removeEventListener(type, handler) {
      const list = listeners.get(type) || [];
      listeners.set(type, list.filter(item => item !== handler));
    },
    dispatchEvent(event) {
      for (const handler of [...(listeners.get(event.type) || [])]) handler(event);
      return true;
    },
    listenerCount(type) {
      return (listeners.get(type) || []).length;
    }
  };
}

const FULL_RUBY = BROWSER_RUNTIME_ASSETS.ruby;
const FULL_PYTHON = BROWSER_RUNTIME_ASSETS.python;
const CACHED_RUBY = [...FULL_RUBY].map(name => '/app/' + name);
const CACHED_PYTHON = [...FULL_PYTHON].map(name => '/app/' + name);

test('all 11 runtime languages have an availability entry', () => {
  assert.deepEqual([...RUNTIME_LANGUAGES], ['javascript', 'ruby', 'python', 'rust', 'c', 'cpp', 'csharp', 'java', 'crystal', 'go', 'elixir']);
  for (const language of RUNTIME_LANGUAGES) {
    const state = runtimeAvailability(language, {online: true});
    assert.equal(typeof state.available, 'boolean');
    assert.equal(state.language, language);
    assert.equal(typeof state.reason, 'string');
  }
});

test('cached assets match relative and absolute URLs', () => {
  const set = cachedAssetSet([
    '/app/javascript-worker.js',
    'http://127.0.0.1:8799/app/vendor/runtimes/ruby.mjs',
    './vendor/runtimes/ruby+stdlib.wasm'
  ]);
  assert.equal(set.has('app/javascript-worker.js'), true);
  assert.equal(set.has('app/vendor/runtimes/ruby.mjs'), true);
  assert.equal(set.has('app/vendor/runtimes/ruby+stdlib.wasm'), true);
  assert.deepEqual(missingRuntimeAssets('ruby', CACHED_RUBY), []);
  assert.deepEqual(missingRuntimeAssets('ruby', ['/app/ruby-worker.js']), [
    'ruby-value-history.js', 'vendor/runtimes/ruby.mjs', 'vendor/runtimes/ruby+stdlib.wasm'
  ]);
});

test('offline availability is honest for browser, local and remote runtimes', () => {
  const js = runtimeAvailability('javascript', {online: false, cachedAssets: ['/app/javascript-worker.js']});
  assert.equal(js.available, true);
  assert.equal(js.offline, true);
  assert.match(js.label, /cached/);

  const jsUncached = runtimeAvailability('javascript', {online: false, cachedAssets: []});
  assert.equal(jsUncached.available, false);
  assert.match(jsUncached.reason, /not cached/);

  const ruby = runtimeAvailability('ruby', {online: false, cachedAssets: CACHED_RUBY});
  assert.equal(ruby.available, true);
  const rubyMissing = runtimeAvailability('ruby', {online: false, cachedAssets: ['/app/ruby-worker.js']});
  assert.equal(rubyMissing.available, false);
  assert.match(rubyMissing.reason, /not cached/);
  assert.ok(rubyMissing.missing.includes('vendor/runtimes/ruby.mjs'));

  const python = runtimeAvailability('python', {online: false, cachedAssets: CACHED_PYTHON});
  assert.equal(python.available, true);
  assert.equal(runtimeAvailability('python', {online: false, cachedAssets: []}).available, false);

  for (const language of ['rust', 'c', 'cpp', 'go']) {
    const offline = runtimeAvailability(language, {online: false, cachedAssets: CACHED_PYTHON, localProviders: [language]});
    assert.equal(offline.available, false, language + ' must need the server offline');
    assert.match(offline.reason, /server/i);
    const onlineLocal = runtimeAvailability(language, {online: true, localProviders: [language]});
    assert.equal(onlineLocal.available, true);
    assert.equal(onlineLocal.mode, 'local');
    const onlineRemote = runtimeAvailability(language, {online: true, localProviders: []});
    assert.equal(onlineRemote.available, true);
    assert.equal(onlineRemote.mode, 'remote');
    assert.match(onlineRemote.reason, /Local toolchain/);
  }

  for (const language of ['csharp', 'java', 'crystal']) {
    assert.equal(runtimeAvailability(language, {online: false}).available, false);
    assert.equal(runtimeAvailability(language, {online: true}).available, true);
    assert.equal(runtimeAvailability(language, {online: true}).mode, 'remote');
  }
  assert.equal(runtimeAvailability('elixir', {online: true}).available, false);
  assert.equal(runtimeAvailability('elixir', {online: false}).available, false);
});

test('controller reads Cache API assets and re-checks local capabilities', async () => {
  const events = [];
  const win = fakeTarget({
    CustomEvent: class { constructor(type, init) { this.type = type; this.detail = init?.detail; } }
  });
  win.addEventListener(STATE_EVENT, event => events.push(event));
  const cacheKeys = ['/app/javascript-worker.js', ...CACHED_RUBY, '/app/route-index.TEST.bundle.js'];
  const cache = {
    async keys() { return cacheKeys.map(url => ({url: 'http://localhost' + url})); }
  };
  const caches = {
    async keys() { return ['codefield-shell-v12']; },
    async open() { return cache; }
  };
  let capabilityCalls = 0;
  const fetchImpl = async (url, options) => {
    capabilityCalls += 1;
    assert.equal(url, '/api/execution/capabilities');
    assert.equal(options.cache, 'no-store');
    return {
      ok: true,
      async json() { return {providers: [{language: 'rust'}, {language: 'go'}]}; }
    };
  };
  const nav = {onLine: true};
  const readiness = createOfflineReadiness({
    window: win,
    document: fakeTarget({visibilityState: 'visible'}),
    navigator: nav,
    caches,
    fetchImpl,
    onStateChange: () => {}
  });
  try {
    const snapshot = await readiness.refresh();
    assert.equal(snapshot.initialized, true);
    assert.equal(snapshot.cachedAssets, cacheKeys.length);
    assert.equal(readiness.availability('javascript').available, true);
    assert.equal(readiness.availability('ruby').available, true);
    assert.equal(readiness.availability('python').available, true, 'online browser runtimes are available');
    assert.equal(readiness.availability('rust').mode, 'local');
    assert.equal(readiness.availability('go').mode, 'local');
    assert.equal(readiness.availability('c').mode, 'remote');
    assert.equal(capabilityCalls, 1);
    assert.equal(readiness.state.lastCapabilityCheck > 0, true);
    assert.equal(events.some(event => event.type === STATE_EVENT), true);

    nav.onLine = false;
    win.dispatchEvent({type: 'offline'});
    await sleep(10);
    assert.equal(readiness.state.online, false);
    assert.equal(readiness.availability('javascript').available, true);
    assert.equal(readiness.availability('ruby').available, true);
    assert.equal(readiness.availability('rust').available, false);
    assert.equal(readiness.availability('python').available, false);

    const callsBeforeReconnect = capabilityCalls;
    nav.onLine = true;
    win.dispatchEvent({type: 'online'});
    await sleep(20);
    assert.equal(readiness.state.online, true);
    assert.equal(capabilityCalls, callsBeforeReconnect + 1, 'reconnect re-checks capabilities');
    assert.equal(readiness.availability('rust').available, true);
    assert.equal(readiness.availability('python').available, true, 'online browser runtimes are available');
  } finally {
    readiness.destroy();
  }
  assert.equal(win.listenerCount('offline'), 0);
  assert.equal(win.listenerCount('online'), 0);
});

test('shared offline readiness returns one controller for shell and pages', () => {
  const win = fakeTarget({});
  const first = getOfflineReadiness({
    window: win,
    document: fakeTarget({}),
    navigator: {onLine: true},
    caches: null,
    cachedAssets: []
  });
  const second = getOfflineReadiness({
    window: fakeTarget({}),
    document: fakeTarget({}),
    navigator: {onLine: true},
    caches: null,
    cachedAssets: []
  });
  assert.equal(first, second);
  assert.equal(win.__cfOfflineReadiness, first);
  first.destroy();
});

test('failed capability checks fall back to remote availability without blocking online', async () => {
  const nav = {onLine: true};
  const readiness = createOfflineReadiness({
    window: fakeTarget({}),
    document: fakeTarget({}),
    navigator: nav,
    caches: null,
    cachedAssets: [],
    fetchImpl: async () => { throw new Error('offline'); }
  });
  try {
    const snapshot = await readiness.refresh();
    assert.equal(snapshot.online, true);
    assert.equal(readiness.availability('rust').available, true);
    assert.equal(readiness.availability('rust').mode, 'remote');
    assert.match(readiness.state.capabilitiesError, /offline/);
  } finally {
    readiness.destroy();
  }
});
