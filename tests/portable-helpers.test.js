import test from 'node:test';
import assert from 'node:assert/strict';
import { newId } from '../app/portable-id.js';
import { copyText, legacyCopy } from '../app/clipboard.js';
import { nextCheerState, cheerCopy } from '../app/playground-cheer.js';
import { sha256Fallback, sha256Hex } from '../app/portable-hash.js';

test('newId uses randomUUID when available', () => {
  assert.equal(newId('', {randomUUID: () => 'uuid-from-api'}), 'uuid-from-api');
  assert.equal(newId('cf-', {randomUUID: () => 'abc'}), 'cf-abc');
});

test('newId falls back to a UUID-shaped value without randomUUID', () => {
  const id = newId('', {getRandomValues: bytes => { for (let index = 0; index < bytes.length; index += 1) bytes[index] = index; return bytes; }});
  assert.match(id, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  const fallback = newId('', {});
  assert.match(fallback, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  assert.notEqual(newId('', {}), newId('', {}));
});

test('portable SHA-256 matches standard test vectors', async () => {
  assert.equal(await sha256Hex('abc'), 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  assert.equal(await sha256Hex(''), 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');
  assert.equal(Array.from(sha256Fallback('abc')).map(value => value.toString(16).padStart(8, '0')).join(''), 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  assert.equal(Array.from(sha256Fallback('')).map(value => value.toString(16).padStart(8, '0')).join(''), 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');
});

test('copyText uses the async clipboard when it works', async () => {
  let copied = '';
  const ok = await copyText('hello', {
    navigatorImpl: {clipboard: {writeText: async text => { copied = text; }}},
    documentImpl: {}
  });
  assert.equal(ok, true);
  assert.equal(copied, 'hello');
});

test('copyText falls back to execCommand when the clipboard rejects', async () => {
  let selected = '';
  const area = {
    value: '',
    style: {},
    setAttribute() {},
    focus() {},
    select() { selected = this.value; },
    setSelectionRange() {},
    remove() {}
  };
  const documentImpl = {
    activeElement: {focus() {}},
    createElement: tag => { assert.equal(tag, 'textarea'); return area; },
    body: {append() {}},
    execCommand: command => { assert.equal(command, 'copy'); return true; }
  };
  const ok = await copyText('fallback', {
    navigatorImpl: {clipboard: {writeText: async () => { throw new Error('blocked'); }}},
    documentImpl
  });
  assert.equal(ok, true);
  assert.equal(selected, 'fallback');
});

test('copyText reports failure when no copy path exists', async () => {
  assert.equal(await copyText('x', {navigatorImpl: {}, documentImpl: {}}), false);
  assert.equal(legacyCopy('x', null), false);
});

test('cheer state tracks first run, streak, failure and recovery', () => {
  let state = nextCheerState({lastOk: null, streak: 0}, true);
  assert.deepEqual(state, {lastOk: true, streak: 1, recovered: false});
  assert.equal(cheerCopy(state, 0), 'First run! ✨');
  state = nextCheerState(state, true);
  assert.equal(state.streak, 2);
  assert.equal(cheerCopy(state, 0), 'It runs! ✨');
  state = nextCheerState(state, true);
  assert.equal(state.streak, 3);
  assert.equal(cheerCopy(state, 0), '3 clean runs in a row ✨');
  state = nextCheerState(state, false);
  assert.deepEqual(state, {lastOk: false, streak: 0});
  state = nextCheerState(state, true);
  assert.deepEqual(state, {lastOk: true, streak: 1, recovered: true});
  assert.equal(cheerCopy(state, 0), 'Bug fixed! 🎉');
});
