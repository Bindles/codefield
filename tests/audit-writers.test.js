import test from 'node:test';
import assert from 'node:assert/strict';
import {scanSource} from '../tools/audit-writers.mjs';

const only = (source, method) => scanSource(source, 'fixture.js').filter(item => item.method === method);

test('a write with a visible catch is a pass', () => {
  const source = `
    function save() {
      try {
        localStorage.setItem('codefield.draft', value);
        status.textContent = 'Saved locally';
      } catch {
        status.textContent = 'Could not save.';
      }
    }`;
  const writes = only(source, 'setItem');
  assert.equal(writes.length, 1);
  assert.equal(writes[0].verdict, 'PASS');
  assert.equal(writes[0].guarded, true);
});

test('a swallowed write next to a saved claim is a false success', () => {
  const source = `
    function save() {
      try {
        localStorage.setItem('codefield.draft', value);
      } catch {}
      status.textContent = 'Draft saved';
    }`;
  const writes = only(source, 'setItem');
  assert.equal(writes.length, 1);
  assert.equal(writes[0].verdict, 'FALSE-SUCCESS');
});

test('a write with no guard is unprotected', () => {
  const source = 'function save() { localStorage.setItem("codefield.rail", "1"); }';
  const writes = only(source, 'setItem');
  assert.equal(writes.length, 1);
  assert.equal(writes[0].verdict, 'UNPROTECTED');
});

test('a write read back with the same key is a pass', () => {
  const source = `
    function persist(storage) {
      try {
        storage.setItem(LIBRARY_KEY, value);
        if (storage.getItem(LIBRARY_KEY) !== value) return false;
        return true;
      } catch {
        return false;
      }
    }`;
  const writes = only(source, 'setItem');
  assert.equal(writes.length, 1);
  assert.equal(writes[0].readBack, true);
  assert.equal(writes[0].verdict, 'PASS');
});

test('a dropped boolean result next to a saved claim is a false success', () => {
  const source = `
    function saveFile() {
      try {
        const library = loadLibrary();
        saveProblemCode(library, problem, 'javascript', code);
        saveLibrary(library);
        notice('Saved to Files.');
      } catch {}
    }`;
  const ignored = only(source, 'saveLibrary');
  assert.equal(ignored.length, 1);
  assert.equal(ignored[0].kind, 'ignored-result');
  assert.equal(ignored[0].verdict, 'FALSE-SUCCESS');
});

test('a checked boolean result is not ignored', () => {
  const source = `
    function persist() {
      if (saveLibrary(library)) return true;
      setStatus('Browser storage is full.', 'error');
      return false;
    }`;
  assert.equal(only(source, 'saveLibrary').length, 0);
});

test('writes inside comments and strings are not counted', () => {
  const source = `
    // localStorage.setItem('old.key', value);
    /* localStorage.setItem('older.key', value); */
    const sample = "localStorage.setItem('inside.a.string', value)";
    try { status.textContent = 'nothing to save'; } catch {}
  `;
  assert.equal(scanSource(source, 'fixture.js').length, 0);
});

test('a regular expression with quotes does not stop the scan', () => {
  const source = `
    const quoted = /['"]/;
    function save() {
      try { localStorage.setItem('codefield.after', value); }
      catch { status.textContent = 'Could not save.'; }
    }
  `;
  const writes = only(source, 'setItem');
  assert.equal(writes.length, 1);
  assert.equal(writes[0].line, 4);
});

test('IndexedDB writes are scanned too', () => {
  const source = 'transaction.objectStore(STORE).put(record);';
  const writes = only(source, 'indexedDB.put');
  assert.equal(writes.length, 1);
  assert.equal(writes[0].verdict, 'UNPROTECTED');
});
