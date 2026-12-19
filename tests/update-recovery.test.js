import test from 'node:test';
import assert from 'node:assert/strict';
import {createUpdateRecovery, isChunkLoadFailure} from '../app/update-recovery.js';

class FakeEvent {
  constructor(type, init = {}) {
    this.type = type;
    this.detail = init.detail;
    this.defaultPrevented = false;
  }
  preventDefault() { this.defaultPrevented = true; }
}
class FakeCustomEvent extends FakeEvent {}

function fakeTarget(extra = {}) {
  const listeners = new Map();
  return {
    ...extra,
    addEventListener(type, handler, capture = false) {
      const list = listeners.get(type) || [];
      list.push({handler, capture});
      listeners.set(type, list);
    },
    removeEventListener(type, handler, capture = false) {
      const list = listeners.get(type) || [];
      listeners.set(type, list.filter(item => item.handler !== handler || item.capture !== capture));
    },
    dispatchEvent(event) {
      for (const item of [...(listeners.get(event.type) || [])]) item.handler(event);
      return true;
    },
    listenerCount(type) {
      return (listeners.get(type) || []).length;
    }
  };
}

function harness({buildId = '', online = true, loaded = [], manifest = null, flush} = {}) {
  const order = [];
  const win = fakeTarget({
    CustomEvent: FakeCustomEvent,
    Event: FakeEvent,
    navigator: {onLine: online},
    location: {reload() { order.push('reload'); }},
    codefieldFlushDrafts() { order.push('flush'); flush?.(); }
  });
  let response = manifest;
  const requests = [];
  const fetchImpl = async (url, options) => {
    requests.push({url, options});
    if (typeof response === 'function') response = await response();
    if (response instanceof Error) throw response;
    return {
      ok: response?.ok !== false,
      status: response?.status || 200,
      json: async () => response?.body ?? response
    };
  };
  const recovery = createUpdateRecovery({
    window: win,
    document: fakeTarget({visibilityState: 'visible'}),
    navigator: win.navigator,
    location: win.location,
    fetchImpl,
    render: false,
    buildId,
    loadedAssets: () => loaded
  });
  return {win, recovery, requests, order};
}

test('chunk load failures are recognised without treating normal errors as reload work', () => {
  assert.equal(isChunkLoadFailure(new TypeError('Failed to fetch dynamically imported module: http://x/route-chunk-OLD123456.js')), true);
  assert.equal(isChunkLoadFailure('Loading chunk 42 failed.'), true);
  assert.equal(isChunkLoadFailure('route-learn.ABCDEF1234.bundle.js missing'), true);
  assert.equal(isChunkLoadFailure(new TypeError('Cannot read properties of null')), false);
  assert.equal(isChunkLoadFailure(''), false);
});

test('recoverChunk flushes drafts, shows a reload action and never reloads on its own', () => {
  const {win, recovery, order} = harness();
  const before = recovery.state.status;
  assert.equal(before, 'idle');
  assert.equal(recovery.recoverChunk(new Error('Unrelated failure')), false);
  assert.equal(recovery.state.status, 'idle');
  assert.equal(recovery.recoverChunk(new TypeError('Failed to fetch dynamically imported module: route-chunk-OLD123456.js')), true);
  assert.equal(recovery.state.status, 'chunk-error');
  assert.equal(recovery.state.canReload, true);
  assert.equal(recovery.state.pendingChunks, 1);
  assert.match(recovery.state.notice, /Reload/);
  assert.deepEqual(order, ['flush']);
  assert.equal(win.listenerCount('unhandledrejection'), 1);
});

test('explicit reload flushes drafts before calling location.reload', () => {
  const {recovery, order} = harness();
  assert.equal(recovery.reload('update'), true);
  assert.deepEqual(order, ['flush', 'reload']);
  assert.equal(recovery.state.status, 'reloading');
});

test('checkForUpdate detects a changed build or an old loaded route asset', async () => {
  const changed = harness({
    buildId: 'BUILD-ONE',
    loaded: ['route-index.BUILD-ONE.bundle.js'],
    manifest: {body: {buildId: 'BUILD-TWO', assets: ['route-index.BUILD-TWO.bundle.js']}}
  });
  const result = await changed.recovery.checkForUpdate();
  assert.equal(result.ok, true);
  assert.equal(result.update, true);
  assert.equal(result.staleAsset, true);
  assert.equal(changed.recovery.state.status, 'update-ready');
  assert.equal(changed.recovery.state.latestBuildId, 'BUILD-TWO');
  assert.equal(changed.requests[0].options.cache, 'no-store');
  assert.deepEqual(changed.order, ['flush']);
  assert.equal(changed.order.includes('reload'), false);

  const same = harness({
    buildId: 'BUILD-ONE',
    loaded: ['route-index.BUILD-ONE.bundle.js'],
    manifest: {body: {buildId: 'BUILD-ONE', assets: ['route-index.BUILD-ONE.bundle.js']}}
  });
  const clean = await same.recovery.checkForUpdate();
  assert.equal(clean.update, false);
  assert.equal(same.recovery.state.status, 'idle');
  assert.equal(same.order.includes('flush'), false);
});

test('a first check establishes the build id, then a later build triggers update-ready', async () => {
  const h = harness({
    loaded: ['route-index.BUILD-ONE.bundle.js'],
    manifest: {body: {buildId: 'BUILD-ONE', assets: ['route-index.BUILD-ONE.bundle.js']}}
  });
  const first = await h.recovery.checkForUpdate();
  assert.equal(first.update, false);
  assert.equal(h.recovery.state.buildId, 'BUILD-ONE');
  h.recovery.destroy();
  h.win.navigator.onLine = true;
  const again = harness({buildId: 'BUILD-ONE', loaded: ['route-index.BUILD-ONE.bundle.js'], manifest: {body: {buildId: 'BUILD-TWO', assets: ['route-index.BUILD-TWO.bundle.js']}}});
  const next = await again.recovery.checkForUpdate();
  assert.equal(next.update, true);
  assert.equal(again.recovery.state.status, 'update-ready');
});

test('offline state waits for the network and offers retry, without reloading', async () => {
  const h = harness({manifest: {body: {buildId: 'BUILD-ONE', assets: []}}});
  h.win.navigator.onLine = false;
  const offline = await h.recovery.checkForUpdate();
  assert.equal(offline.offline, true);
  assert.equal(h.recovery.state.status, 'offline');
  assert.equal(h.recovery.state.online, false);
  assert.match(h.recovery.state.notice, /offline/i);
  assert.equal(h.order.includes('reload'), false);

  h.win.navigator.onLine = true;
  h.win.dispatchEvent(new FakeEvent('online'));
  await new Promise(resolve => setTimeout(resolve, 0));
  assert.equal(h.recovery.state.online, true);
  assert.equal(h.recovery.state.status, 'idle');
  assert.equal(h.recovery.state.buildId, 'BUILD-ONE');
});

test('updateReady and service-worker event update state without auto reload', () => {
  const {win, recovery, order} = harness();
  win.dispatchEvent(new FakeCustomEvent('cf:sw-update-ready'));
  assert.equal(recovery.state.status, 'update-ready');
  assert.equal(recovery.state.canReload, true);
  assert.deepEqual(order, ['flush']);
  recovery.dismiss();
  assert.equal(recovery.state.status, 'idle');
  assert.equal(recovery.state.canReload, false);
});

test('destroy removes every listener and the notice node', () => {
  const {win, recovery} = harness();
  const doc = fakeTarget();
  const second = createUpdateRecovery({window: win, document: doc, navigator: win.navigator, location: win.location, render: false});
  second.destroy();
  assert.equal(doc.listenerCount('visibilitychange'), 0);
  recovery.destroy();
  assert.equal(win.listenerCount('offline'), 0);
  assert.equal(win.listenerCount('online'), 0);
  assert.equal(win.listenerCount('unhandledrejection'), 0);
  assert.equal(win.listenerCount('cf:sw-update-ready'), 0);
});
