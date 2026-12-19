import test from 'node:test';
import assert from 'node:assert/strict';
import {readdir, readFile} from 'node:fs/promises';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {SURFACES, SURFACE_STATES} from '../tools/surface-catalog.js';
import {
  checkAliasHtml,
  checkAliasPages,
  checkNavigation,
  checkRouteCatalog,
  countByState,
  listHtmlRoutes,
  readAliasTargets,
  renderMarkdown,
  validateCatalog
} from '../tools/surface-map-check.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

test('the surface map lists every HTML route once and has no errors', async () => {
  const html = await listHtmlRoutes(join(root, 'app'));
  assert.ok(html.includes('roadmap/index.html'));
  assert.ok(html.includes('iron-engine/index.html'));
  assert.deepEqual(SURFACES.map(record => record.route).sort(), html);
  assert.deepEqual(validateCatalog(SURFACES, html), []);
  assert.deepEqual(SURFACE_STATES, ['canonical', 'alias', 'lab', 'utility', 'internal']);
  const counts = countByState(SURFACES);
  assert.equal(
    counts.canonical + counts.alias + counts.lab + counts.utility + counts.internal,
    SURFACES.length
  );
  for (const state of SURFACE_STATES) assert.ok(counts[state] > 0, state + ' has at least one route');
});

test('nested routes are classified and top-level files still scan cleanly', async () => {
  const roadmap = SURFACES.find(record => record.route === 'roadmap/index.html');
  const iron = SURFACES.find(record => record.route === 'iron-engine/index.html');
  assert.equal(roadmap.state, 'internal');
  assert.equal(iron.state, 'lab');
  const topLevelOnly = (await readdir(join(root, 'app'))).filter(name => name.endsWith('.html')).sort();
  assert.notDeepEqual(topLevelOnly, await listHtmlRoutes(join(root, 'app')));
});

test('every core job has one canonical route and every alias points to it', () => {
  const canonicalJobs = new Map();
  for (const record of SURFACES.filter(item => item.state === 'canonical')) {
    assert.ok(!canonicalJobs.has(record.jobId), 'duplicate canonical job ' + record.jobId);
    canonicalJobs.set(record.jobId, record.route);
  }
  for (const alias of SURFACES.filter(item => item.state === 'alias')) {
    assert.equal(alias.canonical, canonicalJobs.get(alias.jobId), alias.route);
  }
  const aliases = new Map(
    SURFACES.filter(item => item.state === 'alias').map(item => [item.route, item.canonical])
  );
  assert.equal(aliases.get('practice.html'), 'problems-v2.html');
  for (const oldLearn of ['learn-v2.html', 'beginner.html', 'first-problem.html']) {
    assert.equal(aliases.get(oldLearn), 'learn.html', oldLearn);
  }
});

test('the shared navigation is valid and the primary rail uses only canonical routes', () => {
  const nav = checkNavigation(SURFACES);
  assert.deepEqual(nav.errors, []);
  assert.ok(nav.exposure.some(item => item.route === 'web-lab.html' && item.state === 'lab'));
  assert.ok(nav.exposure.some(item => item.route === 'delivery-board.html' && item.state === 'internal'));
  assert.ok(!nav.exposure.some(item => item.route === 'beginner.html'), 'aliases never appear in navigation');
});

test('the main route build catalog is covered by the surface map', () => {
  assert.deepEqual(checkRouteCatalog(SURFACES), []);
  assert.deepEqual(checkRouteCatalog(SURFACES, {nowhere: []}), [
    'route-catalog nowhere: nowhere.html is not in the surface map'
  ]);
});

test('alias pages really redirect to their canonical target', async () => {
  assert.deepEqual(await checkAliasPages(SURFACES, join(root, 'app')), []);
  const records = [{route: 'old.html', state: 'alias', canonical: 'learn.html', jobId: 'learn'}];
  assert.ok(checkAliasHtml(records, {'old.html': '<p>This page moved.</p>'}).some(error => error.includes('no location.replace redirect')));
  const wrong = '<link rel="canonical" href="./practice.html"><script>const next = new URL("./practice.html", location.href); location.replace(next);</script>';
  assert.ok(checkAliasHtml(records, {'old.html': wrong}).some(error => error.includes('targets practice.html, expected learn.html')));
  const parsed = readAliasTargets(wrong);
  assert.deepEqual(parsed.targets, ['practice.html']);
  assert.equal(parsed.replaces, true);
});

test('the generated surface map page matches the catalog', async () => {
  const doc = await readFile(join(root, 'docs/surface-map.md'), 'utf8');
  assert.equal(doc.replace(/\r\n/g, '\n'), renderMarkdown(SURFACES));
});

test('validation reports a duplicate, a missing field and a missing app route', () => {
  const index = SURFACES.find(record => record.route === 'index.html');
  assert.ok(validateCatalog([...SURFACES, {...index}]).some(error => error.includes('duplicate route')));
  const blankJob = {
    route: 'new-page.html', name: 'New', state: 'canonical', jobId: 'new-job',
    job: '', primaryAction: 'Act.', owner: 'workspace'
  };
  assert.ok(validateCatalog([...SURFACES, blankJob]).some(error => error.includes('missing job')));
  assert.ok(validateCatalog(SURFACES, ['orphan.html']).some(error => error.includes('orphan.html: in app/ but not in the surface map')));
});

test('validation rejects a bad alias and a second canonical route for one job', () => {
  const brokenAlias = {
    route: 'old-page.html', name: 'Old', state: 'alias', jobId: 'learn', canonical: 'missing.html',
    job: 'Old page.', primaryAction: 'Open Learn.', owner: 'learning'
  };
  assert.ok(validateCatalog([...SURFACES, brokenAlias]).some(error => error.includes('canonical target missing.html is missing')));
  const wrongJob = {...brokenAlias, canonical: 'learn.html', jobId: 'practice'};
  assert.ok(validateCatalog([...SURFACES, wrongJob]).some(error => error.includes('alias jobId practice does not match target learn')));
  const secondCanonical = {
    route: 'second-learn.html', name: 'Second Learn', state: 'canonical', jobId: 'learn',
    job: 'Teach again.', primaryAction: 'Open.', owner: 'learning'
  };
  assert.ok(validateCatalog([...SURFACES, secondCanonical]).some(error => error.includes('job learn already belongs to learn.html')));
});

test('navigation rejects an alias or lab on the primary rail, and an alias in More', () => {
  const aliasPrimary = checkNavigation(SURFACES, {
    primaryGroups: [{name: 'Bad', href: './beginner.html', pages: ['beginner.html']}],
    moreGroups: [],
    sections: []
  });
  assert.ok(aliasPrimary.errors.some(error => error.includes('is alias, not canonical')));

  const labPrimary = checkNavigation(SURFACES, {
    primaryGroups: [{name: 'Lab', href: './web-lab.html', pages: ['web-lab.html']}],
    moreGroups: [],
    sections: []
  });
  assert.ok(labPrimary.errors.some(error => error.includes('is lab, not canonical')));

  const missing = checkNavigation(SURFACES, {
    primaryGroups: [],
    moreGroups: [{name: 'Nowhere', href: './nowhere.html'}],
    sections: []
  });
  assert.ok(missing.errors.some(error => error.includes('is not in the surface map')));

  const aliasMore = checkNavigation(SURFACES, {
    primaryGroups: [],
    moreGroups: [{name: 'Practice old', href: './practice.html'}],
    sections: [{title: 'Old', links: [{name: 'Practice old', href: './practice.html'}]}]
  });
  assert.ok(aliasMore.errors.some(error => error.includes('is an alias')));
});
