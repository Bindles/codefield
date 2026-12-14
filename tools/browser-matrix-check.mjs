// QA03: check the browser matrix page.
//
// It requires the five surfaces, a stable version, an https version source, an
// owner, a future next-check date and an evidence note. On Windows it compares
// the installed Edge build with the recorded Edge row.
//
// Run: node tools/browser-matrix-check.mjs
// Evidence: .cache/qa/browser-matrix.json

import {execFileSync} from 'node:child_process';
import {existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const PAGE = join(root, 'docs', 'browser-matrix.md');
const REQUIRED = ['chrome', 'edge', 'firefox', 'safari', 'android-chrome'];
const VERSION = /^\d+(?:\.\d+){1,3}$/;
// A version number alone is not evidence. Each surface must cite its vendor.
const SOURCE_HOSTS = {
  chrome: ['chromestatus.com', 'chromiumdash.appspot.com', 'chromium.org'],
  edge: ['learn.microsoft.com', 'microsoft.com'],
  firefox: ['firefox.com', 'mozilla.org'],
  safari: ['apple.com'],
  'android-chrome': ['chromiumdash.appspot.com', 'developer.android.com']
};

function hostAllowed(host, list) {
  return list.some(domain => host === domain || host.endsWith('.' + domain));
}

function cells(line) {
  return line.replace(/^\|/, '').replace(/\|$/, '').split('|').map(cell => cell.trim());
}

function linkUrl(text) {
  return text.match(/\((https:\/\/[^)\s]+)\)/)?.[1]
    || text.match(/https:\/\/\S+/)?.[0]
    || '';
}

export function surfaceId(surface) {
  const text = String(surface || '').toLowerCase();
  if (text.includes('android')) return 'android-chrome';
  return text.split(/\s+/)[0] || '';
}

export function parseMatrix(markdown) {
  const lines = String(markdown).split(/\r?\n/);
  const start = lines.findIndex(line => /^\|\s*Surface\s*\|/.test(line));
  if (start < 0) return {checked: '', rows: []};
  const headers = cells(lines[start]);
  const rows = [];
  for (let index = start + 1; index < lines.length; index++) {
    if (!/^\|/.test(lines[index])) break;
    const values = cells(lines[index]);
    if (values.every(value => /^:?-{2,}:?$/.test(value))) continue;
    const row = Object.fromEntries(headers.map((header, column) => [header, values[column] || '']));
    rows.push({
      surface: row.Surface,
      id: surfaceId(row.Surface),
      version: (row['Stable version'].match(/\d+(?:\.\d+){1,3}/) || [])[0] || '',
      versionText: row['Stable version'],
      source: linkUrl(row['Version source']),
      owner: row.Owner,
      nextCheck: row['Next check'],
      runsHere: row['Runs on this computer'],
      evidence: row.Evidence
    });
  }
  return {checked: markdown.match(/^Checked:\s*\*\*(\d{4}-\d{2}-\d{2})\*\*/m)?.[1] || '', rows};
}

export function validateMatrix(rows, {today = new Date()} = {}) {
  const errors = [];
  const day = today.toISOString().slice(0, 10);
  for (const id of REQUIRED) {
    const matches = rows.filter(row => row.id === id);
    if (matches.length !== 1) errors.push(id + ': expected one row, found ' + matches.length);
  }
  for (const row of rows) {
    if (!row.surface) errors.push('a row has no surface name');
    if (!VERSION.test(row.version)) errors.push((row.surface || 'a row') + ': bad stable version "' + row.version + '"');
    if (!/^https:\/\/[^/\s]+\.[^/\s]+/.test(row.source)) errors.push((row.surface || 'a row') + ': version source is not an https link');
    else {
      const host = new URL(row.source).hostname;
      if (!hostAllowed(host, SOURCE_HOSTS[row.id] || [])) errors.push((row.surface || 'a row') + ': version source ' + host + ' is not a vendor page');
    }
    if (!row.owner) errors.push((row.surface || 'a row') + ': no owner');
    else if (/tbd|unassigned|nobody/i.test(row.owner)) errors.push((row.surface || 'a row') + ': owner is a placeholder');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(row.nextCheck)) errors.push((row.surface || 'a row') + ': next check is not an ISO date');
    else if (row.nextCheck < day) errors.push((row.surface || 'a row') + ': next check ' + row.nextCheck + ' has passed');
    if (!/^Yes|^No/.test(row.runsHere)) errors.push((row.surface || 'a row') + ': "runs here" must start with Yes or No');
    if (!row.evidence) errors.push((row.surface || 'a row') + ': no evidence note');
    if (row.id === 'edge' && /^Yes/.test(row.runsHere) && !row.runsHere.includes(row.version)) {
      errors.push('edge: the local run does not name the recorded version');
    }
  }
  const ids = rows.map(row => row.id);
  for (const id of new Set(ids)) {
    if (!REQUIRED.includes(id)) errors.push(id + ': not a required surface');
  }
  if (!day) errors.push('no check date');
  return errors;
}

function installedEdgeVersion() {
  if (process.platform !== 'win32') return null;
  const roots = [process.env['PROGRAMFILES(X86)'], process.env.PROGRAMFILES].filter(Boolean);
  for (const base of roots) {
    const browser = join(base, 'Microsoft', 'Edge', 'Application', 'msedge.exe');
    if (!existsSync(browser)) continue;
    try {
      const version = execFileSync('powershell.exe', [
        '-NoProfile',
        '-Command',
        '(Get-Item ' + JSON.stringify(browser) + ').VersionInfo.ProductVersion'
      ], {encoding: 'utf8', timeout: 15_000}).trim();
      if (version) return version;
    } catch {}
  }
  return null;
}

// Importing this file for its parser must not run the check or call exit().
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const page = readFileSync(PAGE, 'utf8');
  const {checked, rows} = parseMatrix(page);
  const errors = validateMatrix(rows);
  const checkedDay = new Date(checked + 'T00:00:00Z');
  const ageDays = Number.isNaN(checkedDay.getTime())
    ? null
    : Math.floor((Date.now() - checkedDay.getTime()) / 86_400_000);
  if (ageDays === null) errors.push('the page has no ISO "Checked:" date');
  else if (ageDays > 21) errors.push('the matrix is ' + ageDays + ' days old; re-check the versions');

  const localEdge = installedEdgeVersion();
  const recordedEdge = rows.find(row => row.id === 'edge');
  if (localEdge && recordedEdge && localEdge !== recordedEdge.version) {
    errors.push('edge: installed build ' + localEdge + ' does not match recorded ' + recordedEdge.version);
  }
  if (recordedEdge && /^Yes/.test(recordedEdge.runsHere) && !localEdge) {
    errors.push('edge: the row says it runs here, but no Edge build was found');
  }

  const result = {checked, ageDays, surfaces: rows.map(row => ({id: row.id, version: row.version, owner: row.owner})), localEdge, errors};
  mkdirSync(join(root, '.cache', 'qa'), {recursive: true});
  writeFileSync(join(root, '.cache', 'qa', 'browser-matrix.json'), JSON.stringify(result, null, 2) + '\n');

  console.log(rows.length + ' surfaces, checked ' + (checked || 'never') + ' (' + (ageDays ?? '?') + ' days ago)');
  if (localEdge) console.log('Installed Edge: ' + localEdge);
  if (errors.length) {
    console.error('Problems:');
    for (const error of errors) console.error('  ' + error);
    process.exit(1);
  }
  console.log('Browser matrix is current: 5 surfaces, versions, owners and evidence are recorded.');
}
