import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {parseMatrix, surfaceId, validateMatrix} from '../tools/browser-matrix-check.mjs';

const today = new Date('2026-12-14T12:00:00Z');
const SOURCES = {
  chrome: 'https://chromestatus.com/release-notes/160',
  edge: 'https://learn.microsoft.com/en-us/deployedge/microsoft-edge-relnote-stable-channel',
  firefox: 'https://www.firefox.com/en-US/firefox/162.0/releasenotes',
  safari: 'https://developer.apple.com/documentation/safari-release-notes/safari-27_2-release-notes',
  'android-chrome': 'https://chromiumdash.appspot.com/releases?platform=Android'
};
const row = (surface, version, overrides = {}) => ({
  surface,
  id: surfaceId(surface),
  version,
  versionText: version,
  source: SOURCES[surfaceId(surface)],
  owner: 'Bindles',
  nextCheck: '2026-12-21',
  runsHere: 'No — not installed',
  evidence: 'Vendor notes only.',
  ...overrides
});
const fiveRows = () => [
  row('Chrome desktop', '160.0.8195.19'),
  row('Edge desktop', '159.0.4402.55', {runsHere: 'Yes — 159.0.4402.55, the installed build'}),
  row('Firefox desktop', '162.0'),
  row('Safari desktop', '27.2'),
  row('Chrome for Android', '160.0.8195.35', {versionText: '160.0.8195.35 on Android 17'})
];

test('the real page records the five surfaces and passes', async () => {
  const {checked, rows} = parseMatrix(await readFile('docs/browser-matrix.md', 'utf8'));
  assert.equal(checked, '2026-12-14');
  assert.deepEqual(rows.map(item => item.id), ['chrome', 'edge', 'firefox', 'safari', 'android-chrome']);
  assert.deepEqual(validateMatrix(rows, {today}), []);
  assert.equal(rows.find(item => item.id === 'android-chrome').version, '160.0.8195.35');
  assert.match(rows.find(item => item.id === 'edge').source, /^https:\/\/learn\.microsoft\.com\//);
});

test('a missing surface is reported', () => {
  const rows = fiveRows().filter(item => item.id !== 'safari');
  assert.ok(validateMatrix(rows, {today}).some(error => error.includes('safari: expected one row')));
});

test('a placeholder owner, a bad link and an old check date are reported', () => {
  const rows = fiveRows();
  rows[0].owner = 'TBD';
  rows[1].source = 'http://learn.microsoft.com/notes';
  rows[2].nextCheck = '2026-12-01';
  const errors = validateMatrix(rows, {today});
  assert.ok(errors.some(error => error.includes('placeholder')));
  assert.ok(errors.some(error => error.includes('https link')));
  assert.ok(errors.some(error => error.includes('has passed')));
});

test('a valid-looking link from an unrelated host is reported', () => {
  const rows = fiveRows();
  rows[0].source = 'https://example.com/release-notes';
  const errors = validateMatrix(rows, {today});
  assert.ok(errors.some(error => error.includes('is not a vendor page')));
});

test('a bad version and an unlabelled local run are reported', () => {
  const rows = fiveRows();
  rows[0].version = 'latest';
  rows[1].runsHere = 'Yes — installed';
  const errors = validateMatrix(rows, {today});
  assert.ok(errors.some(error => error.includes('bad stable version')));
  assert.ok(errors.some(error => error.includes('does not name the recorded version')));
});

test('surface ids do not depend on capitalisation', () => {
  assert.equal(surfaceId('CHROME desktop'), 'chrome');
  assert.equal(surfaceId('Chrome for Android'), 'android-chrome');
  assert.equal(surfaceId('Safari desktop'), 'safari');
});
