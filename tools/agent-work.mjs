// Work locks for agents and people who share one checkout.
//
// The Kanban gives one owner per card. This tool gives one owner per file.
// Claim the card first, then claim every path you will edit. A lock is created
// with an exclusive open, so two claims for the same path cannot both win.
// Locks live in .agents/ and are never committed.
//
// Commands:
//   node tools/agent-work.mjs claim QA02 buffy-qa02 tools/x.mjs tests/x.test.js
//   node tools/agent-work.mjs release QA02 buffy-qa02
//   node tools/agent-work.mjs status
//   node tools/agent-work.mjs check
//
// A claim older than 4 hours is stale and may be taken over. Set
// AGENT_LOCK_STALE_MS to change the window, and AGENT_WORK_ROOT for tests.

import {createHash} from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';

const DEFAULT_STALE_MS = 4 * 60 * 60 * 1000;

export function stateDir(root) {
  return path.join(root, '.agents');
}

export function normalisePath(value) {
  const text = String(value ?? '').trim().replaceAll('\\', '/').replace(/^\.\//, '').replace(/\/+$/, '');
  if (!text || text.startsWith('/') || text.startsWith('../') || text.includes('/../') || /^[A-Za-z]:/.test(text)) {
    throw new Error('Use a repository-relative path, not ' + JSON.stringify(value));
  }
  return text;
}

function lockFile(root, file) {
  const hash = createHash('sha1').update(file).digest('hex');
  return path.join(stateDir(root), 'locks', hash + '.json');
}

function claimFile(root, card) {
  return path.join(stateDir(root), 'claims', card + '.json');
}

function readJson(file) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); }
  catch { return null; }
}

function writeJson(file, value) {
  fs.mkdirSync(path.dirname(file), {recursive: true});
  const temp = file + '.' + process.pid + '.tmp';
  fs.writeFileSync(temp, JSON.stringify(value, null, 2) + '\n');
  fs.renameSync(temp, file);
}

function isStale(record, now, staleMs) {
  const at = Date.parse(record?.at || '');
  return !Number.isFinite(at) || now - at > staleMs;
}

function dropFromClaim(root, card, file) {
  const filePath = claimFile(root, card);
  const claim = readJson(filePath);
  if (!claim) return;
  claim.paths = (claim.paths || []).filter(item => item !== file);
  if (claim.paths.length) writeJson(filePath, claim);
  else fs.rmSync(filePath, {force: true});
}

export function claimPaths(root, {card, owner, paths, now = Date.now(), staleMs = DEFAULT_STALE_MS}) {
  if (!/^[A-Z]+\d+$/.test(String(card))) throw new Error('Card id looks wrong: ' + card);
  if (!owner) throw new Error('An owner is required.');
  const files = [...new Set((paths || []).map(normalisePath))];
  if (!files.length) throw new Error('Name at least one path to claim.');

  const existingClaim = readJson(claimFile(root, card));
  if (existingClaim && existingClaim.owner !== owner) {
    return {ok: false, conflicts: [{file: '(card)', owner: existingClaim.owner, card, at: existingClaim.at || '', kind: 'card-owner'}]};
  }
  // Keep only the earlier paths whose lock still names this claim. A stale
  // takeover may have moved one to another card already.
  const prior = new Set((existingClaim?.paths || []).filter(file => {
    const holder = readJson(lockFile(root, file));
    return holder?.owner === owner && holder?.card === card;
  }));

  fs.mkdirSync(path.dirname(lockFile(root, files[0])), {recursive: true});
  const created = new Set();
  const conflicts = [];
  for (const file of files) {
    const target = lockFile(root, file);
    const holder = readJson(target);
    if (holder) {
      const same = holder.owner === owner && holder.card === card;
      if (same && !isStale(holder, now, staleMs)) continue;
      if (!isStale(holder, now, staleMs)) {
        conflicts.push({file, owner: holder.owner, card: holder.card, at: holder.at});
        continue;
      }
      fs.rmSync(target, {force: true});
      dropFromClaim(root, holder.card, file);
    }
    try {
      fs.writeFileSync(target, JSON.stringify({card, owner, path: file, at: new Date(now).toISOString()}, null, 2) + '\n', {flag: 'wx'});
      created.add(file);
    } catch (error) {
      if (error.code !== 'EEXIST') throw error;
      const other = readJson(target);
      if (other && other.owner === owner && other.card === card) continue;
      conflicts.push({file, owner: other?.owner || 'unknown', card: other?.card || 'unknown', at: other?.at || ''});
    }
  }

  if (conflicts.length) {
    // Remove only the locks this call created. Earlier paths stay held, and
    // their claim file is untouched.
    for (const file of created) {
      const target = lockFile(root, file);
      const holder = readJson(target);
      if (holder?.owner === owner && holder?.card === card) fs.rmSync(target, {force: true});
    }
    return {ok: false, conflicts};
  }

  const merged = [...new Set([...prior, ...files])];
  writeJson(claimFile(root, card), {card, owner, at: new Date(now).toISOString(), paths: merged});
  return {ok: true, paths: merged};
}

export function releasePaths(root, {card, owner}) {
  const claim = readJson(claimFile(root, card));
  if (!claim) return {ok: false, reason: 'no-claim', released: 0};
  if (claim.owner !== owner) return {ok: false, reason: 'owner-mismatch', holder: claim.owner, released: 0};
  const files = new Set(claim.paths || []);
  for (const file of files) {
    const target = lockFile(root, file);
    const holder = readJson(target);
    if (holder?.owner === owner && holder?.card === card) fs.rmSync(target, {force: true});
  }
  fs.rmSync(claimFile(root, card), {force: true});
  return {ok: true, released: files.size};
}

export function readClaims(root) {
  const dir = path.join(stateDir(root), 'claims');
  let names = [];
  try { names = fs.readdirSync(dir).filter(name => name.endsWith('.json')); } catch { return []; }
  return names.map(name => readJson(path.join(dir, name))).filter(Boolean)
    .sort((a, b) => String(a.card).localeCompare(String(b.card)));
}

export function checkWork(root, {now = Date.now(), staleMs = DEFAULT_STALE_MS} = {}) {
  const claims = readClaims(root);
  const problems = [];
  const byPath = new Map();
  for (const claim of claims) {
    if (isStale(claim, now, staleMs)) problems.push({kind: 'stale-claim', card: claim.card, owner: claim.owner, at: claim.at});
    for (const file of claim.paths || []) {
      if (byPath.has(file)) {
        problems.push({kind: 'duplicate-path', path: file, cards: [byPath.get(file).card, claim.card]});
      } else byPath.set(file, claim);
    }
  }
  // A lock without a claim file, or a claim without locks, is a lost write.
  const locksDir = path.join(stateDir(root), 'locks');
  let lockNames = [];
  try { lockNames = fs.readdirSync(locksDir).filter(name => name.endsWith('.json')); } catch {}
  const claimed = new Set([...byPath.keys()].map(normalisePath));
  for (const name of lockNames) {
    const lock = readJson(path.join(locksDir, name));
    if (!lock?.path) { problems.push({kind: 'unreadable-lock', lock: name}); continue; }
    if (!claimed.has(normalisePath(lock.path))) {
      problems.push({kind: 'orphan-lock', path: lock.path, owner: lock.owner, card: lock.card});
    }
  }
  return {claims, problems};
}

export function activeCards(root = process.cwd()) {
  const file = path.join(root, 'docs', 'WORKSPACE-KANBAN.md');
  let text;
  try { text = fs.readFileSync(file, 'utf8'); } catch { return []; }
  return text.split(/\r?\n/).flatMap(line => {
    if (!line.startsWith('| ') || line.startsWith('| ID ') || line.startsWith('|---')) return [];
    const cells = line.slice(1, -1).split('|').map(value => value.trim());
    if (cells[6] !== 'Active') return [];
    return [{id: cells[0], owner: cells[7]}];
  });
}

export function report(root = process.cwd(), {now = Date.now(), staleMs = DEFAULT_STALE_MS} = {}) {
  const {claims, problems} = checkWork(root, {now, staleMs});
  const active = activeCards(root);
  for (const card of active) {
    if (!claims.some(claim => claim.card === card.id)) {
      problems.push({kind: 'active-card-without-claim', card: card.id, owner: card.owner});
    }
  }
  for (const claim of claims) {
    if (!active.some(card => card.id === claim.card)) {
      problems.push({kind: 'claim-without-active-card', card: claim.card, owner: claim.owner});
    }
  }
  return {claims, active, problems};
}

function printStatus(root) {
  const {claims, active, problems} = report(root);
  console.log('Active cards: ' + (active.map(card => card.id + ' (' + card.owner + ')').join(', ') || 'none'));
  console.log('Claims:');
  for (const claim of claims) {
    console.log('  ' + claim.card + ' · ' + claim.owner + ' · ' + (claim.paths || []).length + ' paths · ' + claim.at);
    for (const file of claim.paths || []) console.log('    ' + file);
  }
  if (!claims.length) console.log('  none');
  console.log('Problems: ' + problems.length);
  for (const problem of problems) console.log('  ' + JSON.stringify(problem));
  return problems;
}

function runCli(argv, root = process.cwd()) {
  const [command = 'status', ...rest] = argv;
  const staleMs = Number(process.env.AGENT_LOCK_STALE_MS) || DEFAULT_STALE_MS;
  if (command === 'claim') {
    const [card, owner, ...paths] = rest;
    try {
      const result = claimPaths(root, {card, owner, paths, staleMs});
      if (!result.ok) {
        console.error('Conflict: ' + result.conflicts.map(item => item.file + ' held by ' + item.owner + ' ' + item.card).join('; '));
        return 1;
      }
      console.log('Claimed ' + card + ' for ' + owner + ': ' + result.paths.join(', '));
      return 0;
    } catch (error) {
      console.error(error.message);
      return 1;
    }
  }
  if (command === 'release') {
    const [card, owner] = rest;
    const result = releasePaths(root, {card, owner});
    if (!result.ok) {
      console.error('Cannot release ' + card + ': ' + (result.reason === 'owner-mismatch' ? 'held by ' + result.holder : result.reason));
      return 1;
    }
    console.log('Released ' + card + ' (' + result.released + ' paths)');
    return 0;
  }
  if (command === 'status') { printStatus(root); return 0; }
  if (command === 'check') {
    const problems = printStatus(root);
    if (!problems.length) console.log('Work locks are consistent.');
    return problems.length ? 1 : 0;
  }
  console.error('Unknown command. Use claim, release, status or check.');
  return 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  process.exitCode = runCli(process.argv.slice(2), process.env.AGENT_WORK_ROOT ? path.resolve(process.env.AGENT_WORK_ROOT) : process.cwd());
}
