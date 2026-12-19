// Check the route surface map against app/, navigation and the route build.
//
// The map must list every HTML route in app/, give each route one job and one
// state, keep one canonical route per job, and point every alias at a
// canonical route. The primary rail may link only to canonical routes. More
// and destination links may point to labs, utilities or internal pages; the
// report lists those so later cards can decide their home.
//
// Run: node tools/surface-map-check.mjs
// Update docs/surface-map.md: node tools/surface-map-check.mjs --write
// Evidence: .cache/qa/surface-map.json

import {readdir, readFile, writeFile, mkdir} from 'node:fs/promises';
import {dirname, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {
  DESTINATION_SECTIONS,
  MORE_GROUPS,
  PRIMARY_GROUPS,
  pageOfHref
} from '../app/navigation-model.js';
import {routes as buildRoutes} from './route-catalog.js';
import {SURFACES, SURFACE_STATES} from './surface-catalog.js';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = '.cache/qa/surface-map.json';
const DOC = 'docs/surface-map.md';
const REQUIRED_TEXT = ['route', 'name', 'state', 'jobId', 'job', 'primaryAction', 'owner'];
const ROUTE_PATTERN = /^(?:[a-z0-9-]+\/)*[a-z0-9-]+\.html$/;

const STATE_MEANINGS = {
  canonical: 'One route for a core learner job.',
  alias: 'Old URL that redirects to the canonical route for the same job.',
  lab: 'Exploratory or experimental tool. Not a core learner job.',
  utility: 'Support page opened from another surface.',
  internal: 'Delivery, history, demo, or launch page. Not learner work.'
};

export async function listHtmlRoutes(appDirectory) {
  const entries = await readdir(appDirectory, {withFileTypes: true});
  const routes = [];
  for (const entry of entries) {
    if (entry.isDirectory()) {
      const nested = await listHtmlRoutes(resolve(appDirectory, entry.name));
      routes.push(...nested.map(file => entry.name + '/' + file));
    } else if (entry.isFile() && entry.name.endsWith('.html')) {
      routes.push(entry.name);
    }
  }
  return routes.sort();
}

export function countByState(records) {
  return Object.fromEntries(SURFACE_STATES.map(state => [
    state, records.filter(record => record.state === state).length
  ]));
}

export function validateCatalog(records, htmlFiles = null) {
  const errors = [];
  const byRoute = new Map();

  for (const raw of records) {
    const record = raw || {};
    const label = record.route || '(no route)';
    for (const field of REQUIRED_TEXT) {
      if (typeof record[field] !== 'string' || !record[field].trim()) {
        errors.push(label + ': missing ' + field);
      }
    }
    if (typeof record.route === 'string' && !ROUTE_PATTERN.test(record.route)) {
      errors.push(label + ': bad route name');
    }
    if (record.state && !SURFACE_STATES.includes(record.state)) {
      errors.push(label + ': unknown state ' + record.state);
    }
    if (byRoute.has(record.route)) errors.push(label + ': duplicate route');
    else byRoute.set(record.route, record);
    if (record.note !== undefined && typeof record.note !== 'string') {
      errors.push(label + ': note must be text');
    }
  }

  const jobOwners = new Map();
  for (const record of records) {
    if (!record || typeof record.route !== 'string') continue;
    const label = record.route;
    if (record.state === 'alias') {
      if (!record.canonical) {
        errors.push(label + ': alias needs a canonical target');
      } else {
        const target = byRoute.get(record.canonical);
        if (!target) {
          errors.push(label + ': canonical target ' + record.canonical + ' is missing');
        } else {
          if (target.state !== 'canonical') {
            errors.push(label + ': canonical target ' + record.canonical + ' is not canonical');
          }
          if (target.route === record.route) errors.push(label + ': alias cannot target itself');
          if (target.jobId !== record.jobId) {
            errors.push(label + ': alias jobId ' + record.jobId + ' does not match target ' + target.jobId);
          }
        }
      }
    } else {
      if (record.canonical) errors.push(label + ': only an alias has a canonical target');
      if (record.jobId) {
        const prior = jobOwners.get(record.jobId);
        if (prior) errors.push(label + ': job ' + record.jobId + ' already belongs to ' + prior);
        else jobOwners.set(record.jobId, record.route);
      }
    }
  }

  if (htmlFiles) {
    const known = new Set(records.map(record => record?.route));
    const actual = new Set(htmlFiles);
    for (const file of actual) {
      if (!known.has(file)) errors.push(file + ': in app/ but not in the surface map');
    }
    for (const route of known) {
      if (route && !actual.has(route)) errors.push(route + ': in the surface map but missing from app/');
    }
  }
  return errors;
}

export function navigationUsage(
  primaryGroups = PRIMARY_GROUPS,
  moreGroups = MORE_GROUPS,
  sections = DESTINATION_SECTIONS
) {
  const usage = new Map();
  const add = (route, label) => {
    if (!route) return;
    const list = usage.get(route) || [];
    if (!list.includes(label)) list.push(label);
    usage.set(route, list);
  };
  for (const group of primaryGroups) add(pageOfHref(group.href), 'Primary · ' + group.name);
  for (const group of moreGroups) add(pageOfHref(group.href), 'More · ' + group.name);
  for (const section of sections) {
    for (const link of section.links || []) {
      add(pageOfHref(link.href), 'More · ' + section.title + ' · ' + link.name);
    }
  }
  return usage;
}

export function navigationReport(records, {
  primaryGroups = PRIMARY_GROUPS,
  moreGroups = MORE_GROUPS,
  sections = DESTINATION_SECTIONS
} = {}) {
  const byRoute = new Map(records.map(record => [record.route, record]));
  const primaryRoutes = new Set(primaryGroups.map(group => pageOfHref(group.href)));
  const usage = navigationUsage(primaryGroups, moreGroups, sections);
  const exposure = [];
  for (const [route, labels] of [...usage].sort(([a], [b]) => a.localeCompare(b))) {
    const record = byRoute.get(route);
    if (!record || record.state === 'canonical' || primaryRoutes.has(route)) continue;
    exposure.push({route, state: record.state, navigation: labels});
  }
  return {usage, exposure};
}

export function checkNavigation(records, {
  primaryGroups = PRIMARY_GROUPS,
  moreGroups = MORE_GROUPS,
  sections = DESTINATION_SECTIONS
} = {}) {
  const errors = [];
  const byRoute = new Map(records.map(record => [record.route, record]));

  for (const group of primaryGroups) {
    const route = pageOfHref(group.href);
    const target = byRoute.get(route);
    if (!target) errors.push('primary ' + group.name + ': target ' + (route || '(empty)') + ' is not in the surface map');
    else if (target.state !== 'canonical') errors.push('primary ' + group.name + ': target ' + route + ' is ' + target.state + ', not canonical');
    for (const page of group.pages || []) {
      const record = byRoute.get(page);
      if (!record) errors.push('primary ' + group.name + ': page ' + page + ' is not in the surface map');
      else if (!['canonical', 'alias'].includes(record.state)) {
        errors.push('primary ' + group.name + ': page ' + page + ' is ' + record.state + ', not canonical or alias');
      }
    }
  }

  for (const group of moreGroups) {
    const route = pageOfHref(group.href);
    const target = byRoute.get(route);
    if (!target) errors.push('More ' + group.name + ': target ' + (route || '(empty)') + ' is not in the surface map');
    else if (target.state === 'alias') errors.push('More ' + group.name + ': target ' + route + ' is an alias');
  }

  for (const section of sections) {
    for (const link of section.links || []) {
      const route = pageOfHref(link.href);
      if (!route) continue;
      const target = byRoute.get(route);
      if (!target) errors.push('More ' + section.title + ' / ' + link.name + ': target ' + route + ' is not in the surface map');
      else if (target.state === 'alias') errors.push('More ' + section.title + ' / ' + link.name + ': target ' + route + ' is an alias');
    }
  }

  const {exposure} = navigationReport(records, {primaryGroups, moreGroups, sections});
  return {errors, exposure};
}

export function readAliasTargets(html) {
  const text = String(html ?? '');
  const targets = new Set();
  for (const match of text.matchAll(/new URL\(\s*['"]\.\/([A-Za-z0-9./-]+\.html)['"]/g)) targets.add(match[1]);
  const canonical = text.match(/<link\b(?=[^>]*\brel=["']canonical["'])[^>]*\bhref=["']\.\/([A-Za-z0-9./-]+\.html)["']/i)?.[1];
  if (canonical) targets.add(canonical);
  return {targets: [...targets].sort(), replaces: /location\.replace\s*\(/.test(text)};
}

export function checkAliasHtml(records, htmlByRoute = {}) {
  const errors = [];
  for (const record of records.filter(item => item.state === 'alias')) {
    const html = htmlByRoute[record.route];
    if (typeof html !== 'string') {
      errors.push(record.route + ': alias page is missing');
      continue;
    }
    const alias = readAliasTargets(html);
    if (!alias.replaces) errors.push(record.route + ': alias page has no location.replace redirect');
    if (!alias.targets.length) errors.push(record.route + ': alias page names no redirect target');
    for (const target of alias.targets) {
      if (target !== record.canonical) {
        errors.push(record.route + ': alias page targets ' + target + ', expected ' + record.canonical);
      }
    }
    if (alias.targets.length && !alias.targets.includes(record.canonical)) {
      errors.push(record.route + ': alias page does not name ' + record.canonical);
    }
  }
  return errors;
}

export async function checkAliasPages(records, appDirectory = resolve(ROOT, 'app')) {
  const htmlByRoute = {};
  for (const record of records.filter(item => item.state === 'alias')) {
    htmlByRoute[record.route] = await readFile(resolve(appDirectory, record.route), 'utf8').catch(() => null);
  }
  return checkAliasHtml(records, htmlByRoute);
}

export function checkRouteCatalog(records, catalog = buildRoutes) {
  const errors = [];
  const known = new Set(records.map(record => record.route));
  for (const key of Object.keys(catalog || {})) {
    const file = key + '.html';
    if (!known.has(file)) errors.push('route-catalog ' + key + ': ' + file + ' is not in the surface map');
  }
  return errors;
}

function cell(value) {
  const text = String(value ?? '—');
  return text.replace(/\|/g, '\\|').replace(/\r?\n/g, ' ');
}

function code(value) {
  return '`' + String(value) + '`';
}

function tableRow(values) {
  return '| ' + values.map(cell).join(' | ') + ' |';
}

export function renderMarkdown(records, {
  catalog = buildRoutes
} = {}) {
  const counts = countByState(records);
  const {usage, exposure} = navigationReport(records);
  const lines = [
    '# Surface map (U01)',
    '',
    'Generated from `tools/surface-catalog.js`. Do not edit this page by hand.',
    'Change the catalog, then run `node tools/surface-map-check.mjs --write`.',
    '',
    'Every HTML route in `app/` has one record: its job, main action, owner, and state.',
    '',
    '## Rules',
    '',
    '- A core learner job has one canonical route. Other URLs for the same job are aliases and redirect to it.',
    '- A lab is an exploratory tool, not a core learner job.',
    '- A utility page is opened from another surface. It is not a destination.',
    '- An internal page is for delivery, history, demos, or launch material. It is not learner work.',
    '- The primary rail links only to canonical routes.',
    '- No navigation link points to an alias or to a route missing from this map.',
    '- Add a record here before adding a new HTML route. Then run the check.',
    '',
    '## Summary',
    '',
    '| State | Count | Meaning |',
    '| --- | ---: | --- |'
  ];
  for (const state of SURFACE_STATES) {
    lines.push(tableRow([state, counts[state], STATE_MEANINGS[state]]));
  }
  lines.push('', '**Total:** ' + records.length + ' routes. ' + SURFACE_STATES.map(state => counts[state] + ' ' + state).join(', ') + '.', '');

  const columnsFor = state => state === 'alias'
    ? ['Route', 'Name', 'Redirects to', 'Job', 'Main action', 'Owner', 'Navigation', 'Note']
    : ['Route', 'Name', 'Job', 'Main action', 'Owner', 'Navigation', 'Note'];

  for (const state of SURFACE_STATES) {
    const rows = records
      .filter(record => record.state === state)
      .sort((a, b) => a.route.localeCompare(b.route));
    if (!rows.length) continue;
    const heading = state[0].toUpperCase() + state.slice(1);
    lines.push('## ' + heading + ' (' + rows.length + ')', '');
    const columns = columnsFor(state);
    lines.push('| ' + columns.join(' | ') + ' |');
    lines.push('| ' + columns.map(() => '---').join(' | ') + ' |');
    for (const record of rows) {
      const nav = (usage.get(record.route) || []).join('; ') || '—';
      const values = state === 'alias'
        ? [
            code(record.route), record.name, code(record.canonical), record.job,
            record.primaryAction, record.owner, nav, record.note || '—'
          ]
        : [
            code(record.route), record.name, record.job, record.primaryAction,
            record.owner, nav, record.note || '—'
          ];
      lines.push(tableRow(values));
    }
    lines.push('');
  }

  lines.push(
    '## Navigation exposure',
    '',
    'These non-canonical routes have links in the shared navigation today. This map does not move them. Cards C01 to C03 decide their home.',
    ''
  );
  if (!exposure.length) {
    lines.push('None.', '');
  } else {
    lines.push('| Route | State | Navigation link |', '| --- | --- | --- |');
    for (const item of exposure) {
      lines.push(tableRow([code(item.route), item.state, item.navigation.join('; ')]));
    }
    lines.push('');
  }

  const buildFiles = new Set(Object.keys(catalog || {}).map(key => key + '.html'));
  const unbundled = records.map(record => record.route).filter(route => !buildFiles.has(route)).sort();
  lines.push(
    '## Route build',
    '',
    '`tools/route-catalog.js` lists ' + buildFiles.size + ' routes for the main route build. These map routes are not in that catalog: '
      + (unbundled.length ? unbundled.map(code).join(', ') : 'none') + '.',
    ''
  );
  return lines.join('\n');
}

export async function run({write = false} = {}) {
  const htmlFiles = await listHtmlRoutes(resolve(ROOT, 'app'));
  const nav = checkNavigation(SURFACES);
  const errors = [
    ...validateCatalog(SURFACES, htmlFiles),
    ...nav.errors,
    ...checkRouteCatalog(SURFACES),
    ...await checkAliasPages(SURFACES)
  ];

  const doc = renderMarkdown(SURFACES);
  if (write) {
    await writeFile(resolve(ROOT, DOC), doc);
  } else {
    const current = await readFile(resolve(ROOT, DOC), 'utf8').catch(() => null);
    if (current === null) errors.push(DOC + ': missing; run node tools/surface-map-check.mjs --write');
    else if (current.replace(/\r\n/g, '\n') !== doc) errors.push(DOC + ': out of date; run node tools/surface-map-check.mjs --write');
  }

  const counts = countByState(SURFACES);
  const buildFiles = new Set(Object.keys(buildRoutes).map(key => key + '.html'));
  const unbundled = SURFACES.map(record => record.route).filter(route => !buildFiles.has(route)).sort();

  console.log('Surface map: ' + SURFACES.length + ' routes (' + SURFACE_STATES.map(state => counts[state] + ' ' + state).join(', ') + ') | Errors: ' + errors.length);
  for (const error of errors) console.log('  ! ' + error);

  await mkdir(resolve(ROOT, '.cache/qa'), {recursive: true});
  await writeFile(resolve(ROOT, OUT), JSON.stringify({
    checkedAt: new Date().toISOString(),
    counts,
    navigationExposure: nav.exposure,
    routeCatalog: Object.keys(buildRoutes).length,
    unbundled,
    errors
  }, null, 2) + '\n');
  if (errors.length) process.exitCode = 1;
  return errors;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await run({write: process.argv.includes('--write')});
}
