// Static trust-boundary checks for the browser surface.
//
// This tool answers four questions without a browser or a network call:
//   1. Does any shipped file contain a secret-shaped key?
//   2. Which external origins can shipped code contact?
//   3. Which lines put non-static HTML into the page?
//   4. Does the LeetCode extension keep a tight host list and sandbox policy?
//
// It prints file:line for a finding, never the value of a key. Run it with:
//   node tools/trust-boundaries.mjs
// Evidence: .cache/security/trust-boundaries.json

import {mkdir, readFile, readdir, writeFile} from 'node:fs/promises';
import {extname, join, relative} from 'node:path';
import {fileURLToPath} from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
export const SHIPPED_DIRS = ['app', 'leetcode-extension'];
const SKIP_DIRS = new Set(['vendor', 'node_modules', '.cache', 'ui-history']);
const SOURCE_EXTENSIONS = new Set(['.js', '.mjs', '.html', '.json']);
const OUT = '.cache/security/trust-boundaries.json';

// A public publishable key is designed to ship. Everything else below is not.
export const SECRET_RULES = [
  {id: 'openai-key', pattern: /\bsk-(?!live_)[A-Za-z0-9_-]{32,}\b/g},
  {id: 'google-api-key', pattern: /\bAIza[0-9A-Za-z_-]{35}\b/g},
  {id: 'github-token', pattern: /\bgh[pousr]_[A-Za-z0-9]{36,}\b/g},
  {id: 'aws-access-key', pattern: /\bAKIA[0-9A-Z]{16}\b/g},
  {id: 'stripe-live-key', pattern: /\bsk_live_[A-Za-z0-9]{20,}\b/g},
  {id: 'private-key-block', pattern: /-----BEGIN (?:RSA |EC |OPENSSH |PGP )?PRIVATE KEY-----/g},
  {id: 'service-role-jwt', pattern: /\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\b/g, check: jwtHasServiceRole}
];

export const EGRESS_HOSTS = new Map([
  ['play.rust-lang.org', 'Sends the program to the public Rust Playground.'],
  ['godbolt.org', 'Sends the program to Compiler Explorer.'],
  ['generativelanguage.googleapis.com', 'Sends the conversation to Gemini with the user key.'],
  ['api.free.ai', 'Sends the conversation to the free public AI rotation (primary service).'],
  ['api.apiaifree.com', 'Sends the conversation to the free public AI rotation (backup service).'],
  ['api.apillmfree.com', 'Sends the conversation to the free public AI rotation (backup service).'],
  ['text.pollinations.ai', 'Sends the conversation to the free public AI rotation (fallback service).'],
  ['api.kilo.ai', 'Sends the conversation to the free public AI rotation (fallback service).'],
  ['leetcode.com', 'The extension reads the problem page it is already on.']
]);

export const LOCAL_HOSTS = new Set(['127.0.0.1', 'localhost', '::1', '[::1]']);

function lineAt(text, index) {
  let line = 1;
  for (let i = 0; i < index && i < text.length; i++) if (text.charCodeAt(i) === 10) line++;
  return line;
}

function decodeJwtPayload(token) {
  try {
    const part = token.split('.')[1];
    if (!part) return null;
    const padded = part.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(part.length / 4) * 4, '=');
    return JSON.parse(Buffer.from(padded, 'base64').toString('utf8'));
  } catch {
    return null;
  }
}

export function jwtHasServiceRole(token) {
  const payload = decodeJwtPayload(token);
  if (!payload) return false;
  if (payload.role === 'service_role') return true;
  return typeof payload.iss === 'string' && /service[_-]?role/i.test(payload.iss);
}

/** Return {rule, file, line} for every secret-shaped value. The value is never returned. */
export function scanSecrets(text, file = '') {
  const findings = [];
  for (const rule of SECRET_RULES) {
    rule.pattern.lastIndex = 0;
    let match;
    while ((match = rule.pattern.exec(String(text)))) {
      if (rule.check && !rule.check(match[0])) continue;
      findings.push({rule: rule.id, file, line: lineAt(text, match.index)});
    }
  }
  return findings;
}

/** A browser file must never read a service-role value from the environment. */
export function scanBrowserEnv(text, file = '') {
  const findings = [];
  const pattern = /process\.env\.[A-Z0-9_]*SERVICE_ROLE[A-Z0-9_]*/g;
  let match;
  while ((match = pattern.exec(String(text)))) {
    findings.push({rule: 'service-role-env', file, line: lineAt(text, match.index)});
  }
  return findings;
}

/** Literal URL prefixes passed to fetch(). Dynamic paths are cut at the first ${. */
export function fetchTargets(text) {
  const targets = [];
  const pattern = /fetch\(\s*(['"`])(https?:\/\/[^'"`\s]*)/g;
  let match;
  while ((match = pattern.exec(String(text)))) {
    const raw = match[2].split('${')[0].replace(/[),;]+$/, '');
    try {
      const url = new URL(raw);
      targets.push({url: raw, host: url.hostname, line: lineAt(text, match.index)});
    } catch {}
  }
  return targets;
}

/** Base addresses stored in config, such as a provider endpoint or the sync URL. */
export function baseOrigins(text) {
  const targets = [];
  String(text).split(/\r?\n/).forEach((line, index) => {
    const pattern = /\b(?:baseUrl|base|[A-Za-z]*Base|[A-Z0-9_]*_URL|endpoint)\s*[:=]\s*(['"`])(https?:\/\/[^'"`\s]+)/g;
    let match;
    while ((match = pattern.exec(line))) {
      try {
        targets.push({url: match[2], host: new URL(match[2]).hostname, line: index + 1});
      } catch {}
    }
  });
  return targets;
}

export function classifyHost(host) {
  if (LOCAL_HOSTS.has(host)) return {kind: 'local', reason: 'Stays on this computer.'};
  if (/(?:^|\.)(?:invalid|test|local)$/i.test(host) || host === 'example.com' || host === 'example.com.' || host === 'foo.bar') {
    return {kind: 'reserved', reason: 'Reserved example name, not a real host.'};
  }
  if (EGRESS_HOSTS.has(host)) return {kind: 'egress', reason: EGRESS_HOSTS.get(host)};
  if (/(?:^|\.)supabase\.co$/i.test(host)) return {kind: 'account', reason: 'Opt-in account sync only.'};
  return {kind: 'unknown', reason: 'Not in the reviewed egress list.'};
}

/** Classify each innerHTML assignment as static, guarded or unproven. */
export function htmlSinks(text) {
  const sinks = [];
  String(text).split(/\r?\n/).forEach((line, index) => {
    const match = /\.innerHTML\s*=\s*(.+)$/.exec(line);
    if (!match) return;
    const value = match[1].trim();
    let verdict = 'unproven';
    if (/^(?:''|""|``)\s*;?$/.test(value)) verdict = 'static';
    else if (/^(['"])(?:(?!\1).)*\1\s*;?$/.test(value) && !value.includes('${')) verdict = 'static';
    else if (/\b(?:sanitizeHtml|escapeHtml|renderMarkdown)\s*\(/.test(value)) verdict = 'guarded';
    sinks.push({line: index + 1, verdict});
  });
  return sinks;
}

export function checkManifest(manifest) {
  const hard = [];
  const review = [];
  const hosts = [
    ...(manifest?.host_permissions || []),
    ...(manifest?.content_scripts || []).flatMap(item => item.matches || [])
  ];
  for (const host of hosts) {
    if (host === '<all_urls>' || /\*:\/\/\*\/\*/.test(host) || host === 'https://*/*' || host === 'http://*/*') {
      hard.push({rule: 'extension-wildcard-host', detail: host});
    }
  }
  const sandbox = manifest?.content_security_policy?.sandbox || '';
  if (!/connect-src\s+'none'/.test(sandbox)) {
    hard.push({rule: 'sandbox-can-call-network', detail: sandbox || 'missing sandbox policy'});
  }
  for (const item of manifest?.content_scripts || []) {
    for (const host of item.matches || []) {
      if (!/^https:\/\/leetcode\.com\/\*$/.test(host)) review.push({rule: 'content-script-scope', detail: host});
    }
  }
  for (const host of manifest?.optional_host_permissions || []) {
    if (!['https://play.rust-lang.org/*', 'https://godbolt.org/*'].includes(host)) {
      review.push({rule: 'optional-host-scope', detail: host});
    }
  }
  return {hard, review};
}

export async function walk(dir, base = ROOT) {
  const entries = await readdir(dir, {withFileTypes: true});
  const files = [];
  for (const entry of entries) {
    if (entry.isDirectory()) {
      if (SKIP_DIRS.has(entry.name)) continue;
      files.push(...await walk(join(dir, entry.name), base));
    } else if (SOURCE_EXTENSIONS.has(extname(entry.name).toLowerCase())) {
      files.push(relative(base, join(dir, entry.name)).replace(/\\/g, '/'));
    }
  }
  return files;
}

export async function runChecks(root = ROOT) {
  const files = [];
  for (const dir of SHIPPED_DIRS) files.push(...await walk(join(root, dir), root));
  const secrets = [];
  const egress = [];
  const unknown = [];
  const sinks = [];
  let scanned = 0;
  for (const file of files) {
    let text;
    try { text = await readFile(join(root, file), 'utf8'); } catch { continue; }
    scanned++;
    secrets.push(...scanSecrets(text, file));
    if (/^app\//.test(file)) secrets.push(...scanBrowserEnv(text, file));
    if (file.endsWith('.js') || file.endsWith('.mjs')) {
      for (const target of [...fetchTargets(text), ...baseOrigins(text)]) {
        const kind = classifyHost(target.host);
        const row = {file, line: target.line, host: target.host, kind: kind.kind, reason: kind.reason};
        egress.push(row);
        if (kind.kind === 'unknown') unknown.push(row);
      }
      if (/^app\/[^/]+\.js$/.test(file) || /^leetcode-extension\/[^/]+\.js$/.test(file)) {
        for (const sink of htmlSinks(text)) sinks.push({file, ...sink});
      }
    }
  }
  let manifest = null;
  try { manifest = JSON.parse(await readFile(join(root, 'leetcode-extension/manifest.json'), 'utf8')); } catch {}
  const manifestCheck = manifest ? checkManifest(manifest) : {hard: [{rule: 'manifest-missing', detail: ''}], review: []};
  return {
    checkedAt: new Date().toISOString(),
    scannedFiles: scanned,
    secrets,
    egress,
    unknownOrigins: unknown,
    htmlSinks: sinks,
    manifest: manifestCheck,
    hard: [...secrets.map(item => ({rule: item.rule, file: item.file, line: item.line})), ...manifestCheck.hard]
  };
}

export async function main() {
  const report = await runChecks();
  await mkdir(join(ROOT, '.cache/security'), {recursive: true});
  await writeFile(join(ROOT, OUT), JSON.stringify(report, null, 2) + '\n');
  const unproven = report.htmlSinks.filter(item => item.verdict === 'unproven');
  const guarded = report.htmlSinks.filter(item => item.verdict === 'guarded');
  console.log('Files scanned: ' + report.scannedFiles);
  console.log('Secret-shaped findings: ' + report.hard.length);
  for (const item of report.hard) console.log('  ! ' + item.rule + ' ' + (item.file || 'leetcode-extension/manifest.json') + (item.line ? ':' + item.line : ''));
  console.log('Fetch origins: ' + report.egress.length + ' · unknown: ' + report.unknownOrigins.length);
  for (const item of report.unknownOrigins) console.log('  ? ' + item.file + ':' + item.line + ' ' + item.host);
  console.log('HTML sinks: ' + report.htmlSinks.length + ' · guarded: ' + guarded.length + ' · unproven: ' + unproven.length);
  for (const item of unproven.slice(0, 12)) console.log('  ? ' + item.file + ':' + item.line);
  console.log('Manifest hard findings: ' + report.manifest.hard.length + ' · review: ' + report.manifest.review.length);
  console.log('Evidence: ' + OUT);
  if (report.hard.length) process.exitCode = 1;
  return report;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) await main();
