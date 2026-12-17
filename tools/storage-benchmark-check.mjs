// DB01: check the IndexedDB prototype in a real browser and benchmark it.
//
// Run: node tools/storage-benchmark-check.mjs [http://127.0.0.1:8765]
// Evidence: .cache/qa/transactional-storage.json
//
// The check runs the schema probe, the v2 compatibility round trip, stale
// revision rejection, export and byte-identical rollback, transaction abort on
// a failed record, the backup cap, and benchmarks at 100, 1000 and 10000 files.

import {mkdir, writeFile} from 'node:fs/promises';
import {openBrowser, sleep} from './lib/browser-session.mjs';

const BASE = (process.argv[2] || process.env.CODEFIELD_URL || 'http://127.0.0.1:8765').replace(/\/$/, '');
const OUT = '.cache/qa/transactional-storage.json';
const SIZES = [100, 1000, 10000];

async function pageScenario() {
  const out = {checks: [], importMs: 0};
  const check = (ok, label, detail = '') => {
    out.checks.push({ok: Boolean(ok), label, detail: String(detail ?? '')});
    if (!ok) throw new Error('Check failed: ' + label + (detail ? ' · ' + detail : ''));
  };
  const get = (store, key) => new Promise((resolve, reject) => {
    const request = store.get(key);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  try {
    const store = await import('/app/workspace-store.js');
    const lib = await import('/app/workspace-library.js');

    await store.deleteStore();
    let db = await store.openStore();
    const stores = [...db.objectStoreNames].sort();
    check(stores.join(',') === 'backups,entries,meta', 'schema creates entries, meta and backups stores', stores.join(','));
    const entriesObject = db.transaction('entries').objectStore('entries');
    check(entriesObject.keyPath === 'id', 'entries keyPath is id', entriesObject.keyPath);
    const entryIndexes = [...entriesObject.indexNames].sort().join(',');
    check(entryIndexes === 'by-parent,by-type,by-updated', 'entries has the documented indexes', entryIndexes);
    const metaObject = db.transaction('meta').objectStore('meta');
    check(metaObject.keyPath === 'key', 'meta keyPath is key', metaObject.keyPath);
    const backupObject = db.transaction('backups').objectStore('backups');
    check(backupObject.keyPath === 'id', 'backups keyPath is id', backupObject.keyPath);
    check([...backupObject.indexNames].join(',') === 'by-created', 'backups has the by-created index', [...backupObject.indexNames].join(','));
    check(await store.loadFromStore(db) === null, 'an empty store reads as null');
    store.closeStore(db);

    // Build a library through the real API so the round trip tests the v2 shape.
    const original = lib.emptyLibrary();
    const src = lib.createFolder(original, {name: 'src'});
    const main = lib.createFile(original, {name: 'main.py', parentId: src.id, language: 'python', code: 'print("one")\n'});
    lib.writeFile(original, main.id, 'print("two")\n', {version: true, label: 'Change'});
    lib.saveVersion(original, main.id, 'Checkpoint');
    lib.saveProblemCode(original, {slug: 'two-sum', title: 'Two Sum', number: 1, difficulty: 'Easy'}, 'python', 'def two_sum(): pass');
    const temp = lib.createFile(original, {name: 'temp.txt', language: 'text', code: 'old'});
    lib.trashEntry(original, temp.id);
    original.pins.push(main.id);
    original.recent.push(main.id);
    original.ui.activeFileId = main.id;
    original.ui.openTabIds = [main.id];
    original.ui.expandedFolderIds = [src.id];
    const normalized = lib.normalizeLibrary(original);
    const raw = JSON.stringify(normalized);
    localStorage.setItem(lib.LIBRARY_KEY, raw);

    db = await store.openStore();
    const started = performance.now();
    const imported = await store.importFromStorage(db, localStorage);
    out.importMs = +(performance.now() - started).toFixed(2);
    const loaded = await store.loadFromStore(db);
    check(loaded !== null && loaded.revision === imported.revision, 'import stores a revision', loaded?.revision || '');
    check(lib.exportLibrary(loaded.library) === lib.exportLibrary(normalized), 'the IndexedDB round trip keeps the v2 export identical', 'length ' + lib.exportLibrary(loaded.library).length + ' vs ' + lib.exportLibrary(normalized).length);
    check(JSON.stringify(loaded.library.ui) === JSON.stringify(normalized.ui), 'ui state is kept');
    check(loaded.meta.pins.length === normalized.pins.length && loaded.meta.recent.length === normalized.recent.length, 'pins and recent are kept');
    check(loaded.meta.trash.length === 1 && loaded.library.trash.length === 1, 'trash is kept', loaded.meta.trash.length + ' batch');
    const mainLoaded = loaded.library.entries.find(entry => entry.id === main.id);
    check(mainLoaded && mainLoaded.versions.length === 2, 'version history is kept', mainLoaded?.versions?.length);
    check(loaded.library.entries.some(entry => entry.problem?.slug === 'two-sum'), 'problem metadata is kept');

    // Stale revision is rejected and leaves the store untouched.
    const before = loaded.revision;
    let stale = null;
    try {
      await store.saveEntry(db, {...mainLoaded, code: 'print("stale")\n'}, {expectedRevision: 'r0-stale'});
    } catch (error) { stale = error; }
    check(stale && stale.name === 'StaleRevisionError' && stale.code === 'STALE_REVISION', 'a stale revision is rejected', stale?.name || 'no error');
    const afterStale = await store.loadFromStore(db);
    check(afterStale.revision === before, 'a rejected write leaves the revision unchanged');

    // One file saves through a small transaction and changes the revision.
    const edited = {...mainLoaded, code: 'print("edited in IDB")\n'};
    const saved = await store.saveEntry(db, edited, {expectedRevision: before});
    check(saved.revision !== before && saved.created === false, 'saveEntry writes one file and changes the revision', saved.revision);
    const reread = await store.loadFromStore(db);
    check(reread.library.entries.find(entry => entry.id === main.id)?.code === edited.code, 'the saved entry is read back');
    check(reread.meta.counts.entries === loaded.meta.counts.entries && reread.meta.counts.versions === loaded.meta.counts.versions, 'counts stay the same after an edit', JSON.stringify(reread.meta.counts));

    // Export back to localStorage, then roll back to the original bytes.
    await store.exportToStorage(db, localStorage);
    check(JSON.parse(localStorage.getItem(lib.LIBRARY_KEY)).entries.some(entry => entry.code === edited.code), 'export writes the stored library to the v2 localStorage key');
    const rolled = await store.rollbackToStorage(db, localStorage);
    check(rolled.backupId === imported.backupId, 'rollback picks the import backup', rolled.backupId);
    check(localStorage.getItem(lib.LIBRARY_KEY) === raw, 'rollback restores the pre-migration text byte-for-byte');
    const back = lib.loadLibrary(localStorage);
    check(back.entries.find(entry => entry.id === main.id)?.code === 'print("two")\n', 'the rolled-back library loads with the original code');

    // A failed record aborts its transaction and leaves earlier writes out.
    const existingId = reread.library.entries[0].id;
    let probeOutcome = 'none';
    const txProbe = db.transaction(['entries'], 'readwrite');
    const probeStore = txProbe.objectStore('entries');
    const stamp = '2026-12-17T00:00:00.000Z';
    probeStore.put({id: 'tx-rollback-probe', type: 'file', parentId: 'root', name: 'probe.py', language: 'python', code: 'probe', kind: 'file', versions: [], createdAt: stamp, updatedAt: stamp});
    try {
      probeStore.add({id: existingId, type: 'file', parentId: 'root', name: 'duplicate.py', language: 'python', code: 'x', kind: 'file', versions: [], createdAt: stamp, updatedAt: stamp});
    } catch {}
    await new Promise(resolve => {
      txProbe.oncomplete = () => { probeOutcome = 'committed'; resolve(); };
      txProbe.onabort = () => { probeOutcome = 'aborted'; resolve(); };
    });
    const probe = await get(db.transaction('entries').objectStore('entries'), 'tx-rollback-probe');
    check(probeOutcome === 'aborted', 'a duplicate key aborts the whole transaction', probeOutcome);
    check(probe === undefined, 'an aborted transaction leaves no earlier record behind', probe === undefined ? 'absent' : 'present');

    // An invalid record is rejected before a transaction starts.
    let badRejected = false;
    try { await store.saveEntry(db, {id: 'bad', type: 'file', code: () => {}}); } catch { badRejected = true; }
    const afterBad = await store.loadFromStore(db);
    check(badRejected && afterBad.revision === reread.revision, 'an invalid record is rejected without touching the store');

    // Backups are capped at three.
    for (let i = 0; i < 4; i += 1) {
      const backup = store.createBackupRecord(raw, {id: 'backup-cap-' + i, now: new Date(Date.UTC(2026, 11, 17, 0, 0, i)), reason: 'cap'});
      await store.writeLibrary(db, normalized, {backup});
    }
    const backupList = await new Promise((resolve, reject) => {
      const request = db.transaction('backups').objectStore('backups').getAll();
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    check(backupList.length === store.MAX_BACKUPS, 'only the last three backups are kept', backupList.length);

    store.closeStore(db);
    localStorage.removeItem(lib.LIBRARY_KEY);
    await store.deleteStore();
  } catch (error) {
    out.error = error.message;
  }
  return out;
}

async function pageBench(files) {
  const store = await import('/app/workspace-store.js');
  const lib = await import('/app/workspace-library.js');
  const result = {files};
  try {
    await store.deleteStore();
    let db = await store.openStore();
    try {
      const library = lib.emptyLibrary();
      const folder = lib.createFolder(library, {name: 'bench'});
      const stamp = '2026-12-17T00:00:00.000Z';
      const width = String(files).length;
      for (let i = 0; i < files; i += 1) {
        const index = String(i).padStart(width, '0');
        library.entries.push({
          id: 'bench-' + index,
          type: 'file',
          parentId: folder.id,
          name: 'file-' + index + '.py',
          language: 'python',
          kind: 'file',
          code: 'def f' + i + '(x):\n    return x + ' + i + '\n',
          createdAt: stamp,
          updatedAt: stamp,
          versions: []
        });
      }
      library.updatedAt = stamp;

      // Three samples for the full write and full read (fresh store each time).
      const writeRuns = [];
      const readRuns = [];
      let first = null;
      let loaded = null;
      for (let run = 0; run < 3; run += 1) {
        if (run > 0) {
          store.closeStore(db);
          await store.deleteStore();
          db = await store.openStore();
        }
        let started = performance.now();
        const written = await store.writeLibrary(db, library);
        writeRuns.push(+(performance.now() - started).toFixed(2));
        started = performance.now();
        loaded = await store.loadFromStore(db);
        readRuns.push(+(performance.now() - started).toFixed(2));
        if (!first) first = written;
      }
      const median = list => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)];
      result.writeFullMs = median(writeRuns);
      result.writeFullRuns = writeRuns;
      result.readFullMs = median(readRuns);
      result.readFullRuns = readRuns;
      result.entries = first.entries;
      result.expectedCount = files + 1;
      result.loadedCount = loaded?.library.entries.length || 0;

      let started = performance.now();
      const rewrite = await store.writeLibrary(db, loaded.library, {expectedRevision: loaded.revision});
      result.rewriteUnchangedMs = +(performance.now() - started).toFixed(2);
      result.rewritePut = rewrite.put;
      result.rewriteRemoved = rewrite.removed;

      const target = loaded.library.entries.find(entry => entry.type === 'file');
      const single = [];
      for (let i = 0; i < 20; i += 1) {
        target.code += '\n# edit ' + i;
        const start = performance.now();
        await store.saveEntry(db, target);
        single.push(performance.now() - start);
      }
      single.sort((a, b) => a - b);
      const pick = q => single[Math.min(single.length - 1, Math.floor(q * single.length))];
      result.singleSaveMs = {
        runs: single.length,
        min: +single[0].toFixed(2),
        median: +single[Math.floor(single.length / 2)].toFixed(2),
        p95: +pick(0.95).toFixed(2),
        max: +single[single.length - 1].toFixed(2)
      };

      result.recordCount = await new Promise((resolve, reject) => {
        const request = db.transaction('entries').objectStore('entries').count();
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });

      started = performance.now();
      try {
        const exported = await store.exportToStorage(db, localStorage);
        result.exportToLocalStorage = {ok: true, ms: +(performance.now() - started).toFixed(2), bytes: exported.bytes};
      } catch (error) {
        result.exportToLocalStorage = {ok: false, ms: +(performance.now() - started).toFixed(2), error: error.message};
      }
      localStorage.removeItem(lib.LIBRARY_KEY);

      const status = await store.storeStatus(db);
      result.codeBytes = status?.counts?.bytes || 0;
      result.revision = status?.revision || '';
    } finally {
      store.closeStore(db);
      await store.deleteStore();
    }
  } catch (error) {
    result.error = error.message;
  }
  return result;
}

const report = {
  card: 'DB01',
  checkedAt: new Date().toISOString(),
  base: BASE,
  node: process.version,
  browser: '',
  scenario: null,
  benchmarks: [],
  checks: [],
  consoleErrors: []
};
const checks = report.checks;
const record = (ok, label, detail = '') => {
  checks.push({ok: Boolean(ok), label, detail: String(detail ?? '')});
  console.log((ok ? '  ok   ' : '  FAIL ') + label + (detail ? ' · ' + detail : ''));
  return Boolean(ok);
};

let session = null;
try {
  session = await openBrowser({url: BASE + '/app/projects.html', width: 1280, height: 900, settleMs: 700});
  report.browser = session.browser;
  await session.waitFor('document.readyState === "complete"', {attempts: 200});
  await sleep(300);

  const scenario = await session.evaluate(`(${pageScenario.toString()})()`);
  if (scenario?.__error) {
    record(false, 'scenario ran', scenario.__error);
  } else {
    report.scenario = {importMs: scenario.importMs, checks: scenario.checks};
    for (const item of scenario.checks) record(item.ok, item.label, item.detail);
    if (scenario.error) record(false, 'scenario completed', scenario.error);
    if (!scenario.error) record(true, 'compatibility and rollback scenario completed', 'import ' + scenario.importMs + ' ms');
  }

  for (const files of SIZES) {
    const bench = await session.evaluate(`(${pageBench.toString()})(${files})`);
    if (bench?.__error) {
      record(false, files + ' files benchmark ran', bench.__error);
      continue;
    }
    report.benchmarks.push(bench);
    if (bench.error) {
      record(false, files + ' files benchmark ran', bench.error);
      continue;
    }
    const expected = bench.expectedCount;
    record(bench.loadedCount === expected && bench.recordCount === expected,
      files + ' files: every entry is stored and read back', bench.recordCount + ' records');
    record(bench.rewritePut === 0 && bench.rewriteRemoved === 0,
      files + ' files: an unchanged rewrite writes nothing', 'put ' + bench.rewritePut + ', removed ' + bench.rewriteRemoved);
    console.log('  bench ' + String(files).padStart(5) +
      ' files · full write ' + bench.writeFullMs + ' ms [' + bench.writeFullRuns.join(', ') + '] · read ' + bench.readFullMs +
      ' ms [' + bench.readFullRuns.join(', ') + '] · single save median ' + bench.singleSaveMs.median + ' ms (p95 ' + bench.singleSaveMs.p95 +
      ') · unchanged rewrite ' + bench.rewriteUnchangedMs + ' ms · export ' +
      (bench.exportToLocalStorage.ok ? bench.exportToLocalStorage.ms + ' ms / ' + bench.exportToLocalStorage.bytes + ' B' : 'FAILED: ' + bench.exportToLocalStorage.error));
  }

  report.consoleErrors = [...new Set(session.consoleErrors())];
  record(report.consoleErrors.length === 0, 'no console error', report.consoleErrors[0] || '');
} catch (error) {
  record(false, 'browser check ran', error.message);
  if (session) report.consoleErrors = [...new Set(session.consoleErrors())];
} finally {
  await session?.close();
}

const failed = checks.filter(item => !item.ok);
report.passed = checks.length - failed.length;
report.failed = failed.length;
await mkdir('.cache/qa', {recursive: true});
await writeFile(OUT, JSON.stringify(report, null, 2) + '\n');
console.log('\nChecks: ' + report.passed + '/' + checks.length + ' passed');
console.log('Evidence: ' + OUT);
if (failed.length) process.exitCode = 1;
