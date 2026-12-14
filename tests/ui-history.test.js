import {test} from 'node:test';
import assert from 'node:assert/strict';
import {access, readFile, readdir, stat} from 'node:fs/promises';
import {uiCaptures} from '../tools/route-catalog.js';

const ledger = JSON.parse(await readFile(new URL('../docs/ui-history.json', import.meta.url), 'utf8'));
const {uiHistory} = await import('../app/ui-history-data.js');

test('the UI ledger has unique milestones with known surfaces', () => {
  assert.ok(Array.isArray(ledger.milestones) && ledger.milestones.length >= 1);
  const surfaceIds = new Set(uiHistory.surfaces.map(surface => surface.id));
  const ids = new Set();
  for (const milestone of ledger.milestones) {
    assert.match(milestone.id, /^[a-z0-9-]+$/, `${milestone.id} is a stable id`);
    assert.ok(!ids.has(milestone.id), `${milestone.id} is unique`);
    ids.add(milestone.id);
    assert.match(milestone.date, /^\d{4}-\d{2}-\d{2}$/, `${milestone.id} has a date`);
    assert.ok(milestone.title && milestone.summary, `${milestone.id} explains itself`);
    assert.ok(Array.isArray(milestone.surfaces) && milestone.surfaces.length, `${milestone.id} touches a surface`);
    for (const surface of milestone.surfaces) assert.ok(surfaceIds.has(surface), `${surface} is on the map`);
  }
});

test('the generated map points at real, routed pages', async () => {
  assert.equal(uiHistory.current.routes, uiHistory.routes.length);
  assert.equal(uiHistory.current.surfaces, uiHistory.surfaces.length);
  assert.ok(uiHistory.routes.length >= 24);
  const seen = new Set();
  for (const route of uiHistory.routes) {
    assert.ok(!seen.has(route.file), `${route.file} appears once on the map`);
    seen.add(route.file);
    await access(new URL(`../app/${route.file}`, import.meta.url));
    assert.equal(route.href, `./${route.file}`);
    assert.ok(route.title, `${route.file} has a title`);
    const markup = await readFile(new URL(`../app/${route.file}`, import.meta.url), 'utf8');
    assert.match(markup, /data-modules="[^"]+"/, `${route.file} is a bundled route`);
  }
  const shipped = (await readdir(new URL('../app/', import.meta.url)))
    .filter(file => file.endsWith('.html'));
  for (const file of shipped) {
    const markup = await readFile(new URL(`../app/${file}`, import.meta.url), 'utf8');
    if (!/\bdata-modules=/.test(markup)) continue;
    assert.ok(seen.has(file), `${file} is included in the living UI map`);
  }
});

test('snapshots are bounded and structurally complete', async () => {
  assert.ok(Array.isArray(uiHistory.snapshots) && uiHistory.snapshots.length >= 1);
  assert.ok(uiHistory.snapshots.length <= 24);
  for (const snapshot of uiHistory.snapshots) {
    assert.match(snapshot.capturedAt, /^\d{4}-\d{2}-\d{2}$/);
    assert.match(snapshot.fingerprint, /^[0-9a-f]{64}$/);
    assert.ok(snapshot.routes >= 1);
    assert.ok(snapshot.surfaces >= 1);
    assert.ok(snapshot.sourceFiles >= 1);
    assert.ok(snapshot.bytes >= 1);
  }
  assert.ok(
    uiHistory.snapshots.some(snapshot => (snapshot.images || []).length === uiCaptures.length),
    'at least one snapshot keeps a complete capture gallery'
  );
  const latest = uiHistory.snapshots.at(-1);
  assert.equal(latest.routes, uiHistory.current.routes);
  assert.equal(latest.sourceFiles, uiHistory.current.sourceFiles);
  const latestImages = latest.images || [];
  // A structural build can add a snapshot before the next screenshot pass.
  // When captures exist, they must belong to the current fingerprint and cover
  // every configured frame.
  if (latestImages.length) {
    assert.equal(latest.visualFingerprint, latest.fingerprint, 'the latest captures belong to the current UI fingerprint');
    assert.equal(latestImages.length, uiCaptures.length, 'the latest snapshot has every captured frame');
    for (const capture of uiCaptures) {
      assert.ok(latestImages.some(image => image.id === capture.id), `the latest snapshot includes the ${capture.id} frame`);
    }
  }
  for (const snapshot of uiHistory.snapshots) {
    if ((snapshot.images || []).length) {
      assert.equal(snapshot.visualFingerprint, snapshot.fingerprint, `${snapshot.capturedAt} captures match their UI fingerprint`);
    }
    for (const image of snapshot.images || []) {
      assert.match(image.src, /^\.\/ui-history\/\d{4}-\d{2}-\d{2}\/[a-z-]+\.(?:png|webp)$/);
      const file = new URL(`../app/${image.src.replace(/^\.\//, '')}`, import.meta.url);
      await access(file);
      assert.ok((await stat(file)).size > 1000, `${image.src} is a real capture`);
    }
  }
});
