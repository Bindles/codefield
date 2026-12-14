#!/usr/bin/env node
// FS05: static audit of every browser-storage writer in app source.
//
// The audit is deliberately conservative. It answers one question per write:
// if storage rejects the write, can the person who made it find out?
//
// Verdicts
//   PASS           guarded by try/catch with a visible or returned failure,
//                  or the value is read back after writing
//   SILENT         guarded, but the catch block is empty: the failure vanishes
//   UNPROTECTED    the write is not inside try/catch and has no read-back
//   FALSE-SUCCESS  a SILENT or UNPROTECTED write sits next to a "saved" claim
//   IGNORED        a call to a function with a known boolean failure result is
//                  used as a statement, so the caller cannot react
//
// Use: node tools/audit-writers.mjs [--json path] [--quiet]

import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
const APP = path.join(ROOT, 'app');
const DEFAULT_OUT = path.join(ROOT, '.cache', 'qa', 'writers.json');

const SKIP_FILE = [
  /\/route-[^/]*\.js$/,
  /\.bundle\.js$/,
  /\/pdf\.worker\.mjs$/,
  /\/iron-engine\/core\.js$/
];

const SURFACE_BY_FILE = [
  [/^app\/app\.js$/, 'Playground'],
  [/^app\/workspace-editor\.js$/, 'Playground'],
  [/^app\/playground-problem\.js$/, 'Playground'],
  [/^app\/algorithm\.js$/, 'Algorithm Studio'],
  [/^app\/practice\.js$/, 'Practice'],
  [/^app\/workspace-library\.js$/, 'Files library'],
  [/^app\/projects\.js$/, 'Files'],
  [/^app\/file-manager\.js$/, 'Files'],
  [/^app\/voice\.js$/, 'Voice'],
  [/^leetcode-extension\//, 'Extension'],
  [/^app\/appearance\.js$/, 'Settings'],
  [/^app\/pane-widths\.js$/, 'Settings'],
  [/^app\/collapsible-tab\.js$/, 'Settings'],
  [/^app\/motion-mode\.js$/, 'Settings']
];

// Functions that report failure with a boolean or a thrown error. Calling one
// as a bare statement throws that signal away.
const RESULT_FUNCTIONS = new Set([
  'saveLibrary',
  'saveNamedFile',
  'persistDraft'
]);

// These functions report failure with a boolean. saveNamedFile throws instead,
// so a handled catch around it is enough.

const SAVE_CLAIM = /textContent\s*=\s*['"`](?:Saved|Draft saved|Saved locally|Solution saved|Approach saved)|notice\s*\(\s*['"`](?:Saved|Code saved|Saved to Files)|toast\s*\(\s*['"`][^'"`]*saved|setSaveState\s*\(\s*['"`]Saved|setStatus\s*\(\s*['"`]Saved/i;

const HANDLED_CATCH = /textContent|toast|notice|setStatus|setSaveState|showStatus|console\.(?:error|warn)|throw\b|return\s+false|return\s+error/i;

const WRITE_PATTERNS = [
  {name: 'setItem', pattern: /(?:^|[^\w$.])([A-Za-z_$][\w$]*(?:\.[\w$]+)*)\.setItem\s*\(/g, keyGroup: 1},
  {name: 'indexedDB.put', pattern: /\.objectStore\s*\([^)]*\)\s*\.(?:put|add)\s*\(/g},
  {name: 'indexedDB.delete', pattern: /\.objectStore\s*\([^)]*\)\s*\.delete\s*\(/g}
];

// Return a copy of the source with strings and comments replaced by spaces.
// Length and newlines stay the same, so an offset in the mask is an offset in
// the original file.
export function maskSource(text) {
  const out = text.split('');
  let mode = 'code';
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];
    if (mode === 'code') {
      if (ch === '/' && next === '/') { out[i] = ' '; out[i + 1] = ' '; i++; mode = 'line'; continue; }
      if (ch === '/' && next === '*') { out[i] = ' '; out[i + 1] = ' '; i++; mode = 'block'; continue; }
      if (ch === '/') {
        let previous = i - 1;
        while (previous >= 0 && /\s/.test(text[previous])) previous--;
        const before = previous >= 0 ? text[previous] : '';
        if (!before || /[=(:,![&|?{;+\-*%~^<>]/.test(before)) {
          out[i] = ' ';
          let inClass = false;
          for (i++; i < text.length; i++) {
            const current = text[i];
            if (current === '\\') { out[i] = ' '; i++; continue; }
            if (current === '[') inClass = true;
            else if (current === ']') inClass = false;
            if (current === '/' && !inClass) break;
            if (current !== '\n') out[i] = ' ';
          }
          continue;
        }
      }
      if (ch === "'" || ch === '"' || ch === '`') { out[i] = ' '; mode = ch === "'" ? 'single' : ch === '"' ? 'double' : 'template'; continue; }
      continue;
    }
    if (mode === 'line') { if (ch === '\n') mode = 'code'; else out[i] = ' '; continue; }
    if (mode === 'block') {
      if (ch === '*' && next === '/') { out[i] = ' '; out[i + 1] = ' '; i++; mode = 'code'; continue; }
      if (ch !== '\n') out[i] = ' ';
      continue;
    }
    const quote = mode === 'single' ? "'" : mode === 'double' ? '"' : '`';
    if (ch === '\\') { out[i] = ' '; if (next && next !== '\n') out[i + 1] = ' '; i++; continue; }
    if (ch === quote) { out[i] = ' '; mode = 'code'; continue; }
    if (ch !== '\n') out[i] = ' ';
  }
  return out.join('');
}

function depthsOf(mask) {
  const depths = new Int32Array(mask.length);
  let depth = 0;
  for (let i = 0; i < mask.length; i++) {
    depths[i] = depth;
    const ch = mask[i];
    if (ch === '{' || ch === '(' || ch === '[') depth++;
    else if (ch === '}' || ch === ')' || ch === ']') depth = Math.max(0, depth - 1);
  }
  return depths;
}

function matchingClose(mask, openIndex) {
  const open = mask[openIndex];
  const close = open === '{' ? '}' : open === '(' ? ')' : ']';
  let depth = 0;
  for (let i = openIndex; i < mask.length; i++) {
    if (mask[i] === open) depth++;
    else if (mask[i] === close) {
      depth--;
      if (!depth) return i;
    }
  }
  return -1;
}

function enclosingTry(mask, depths, index) {
  let best = null;
  const pattern = /\btry\b/g;
  let match;
  while ((match = pattern.exec(mask))) {
    if (match.index > index) break;
    let open = match.index + 3;
    while (/\s/.test(mask[open] || '')) open++;
    if (mask[open] !== '{') continue;
    const close = matchingClose(mask, open);
    if (close < 0 || close < index) continue;
    best = {tryStart: match.index, open, close};
  }
  return best;
}

function catchAfter(mask, close) {
  const rest = mask.slice(close + 1, close + 400);
  const match = /^\s*catch\s*(?:\([^)]*\))?\s*\{/.exec(rest);
  if (!match) return null;
  const open = close + 1 + match[0].lastIndexOf('{');
  const end = matchingClose(mask, open);
  if (end < 0) return null;
  return {open, close: end};
}

function lineAt(text, index) {
  return text.slice(0, index).split('\n').length;
}

function surfaceFor(relative) {
  const found = SURFACE_BY_FILE.find(([pattern]) => pattern.test(relative));
  return found ? found[1] : 'Other';
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function keyTextAt(text, index) {
  const open = text.indexOf('(', index);
  if (open < 0) return '';
  let depth = 0;
  for (let i = open; i < text.length && i < open + 120; i++) {
    const ch = text[i];
    if (ch === '(' || ch === '[' || ch === '{') depth++;
    else if (ch === ')' || ch === ']' || ch === '}') {
      depth--;
      if (!depth) break;
    } else if (ch === ',' && depth === 1) return text.slice(open + 1, i).trim();
  }
  return '';
}

export function classifyWrite(text, mask, depths, index, name) {
  const tryBlock = enclosingTry(mask, depths, index);
  const catchBlock = tryBlock ? catchAfter(mask, tryBlock.close) : null;
  const body = catchBlock ? text.slice(catchBlock.open + 1, catchBlock.close).trim() : '';
  const guarded = Boolean(tryBlock);
  const handled = Boolean(catchBlock) && body.length > 0 && HANDLED_CATCH.test(body);
  const silent = guarded && Boolean(catchBlock) && !handled;
  const key = keyTextAt(text, index);
  const readBack = Boolean(key) && new RegExp('getItem\\s*\\(\\s*' + escapeRegExp(key)).test(text.slice(index, index + 500));
  const claim = SAVE_CLAIM.test(text.slice(index - 200, index + 700));
  let verdict = 'PASS';
  if (!guarded) verdict = 'UNPROTECTED';
  else if (silent) verdict = 'SILENT';
  else if (!handled) verdict = 'SILENT';
  if (readBack && verdict !== 'PASS') verdict = 'PASS (read back)';
  if (claim && verdict !== 'PASS' && verdict !== 'PASS (read back)') verdict = 'FALSE-SUCCESS';
  return {
    kind: 'write',
    method: name,
    key,
    verdict,
    guarded,
    catchBody: body.slice(0, 160),
    claim,
    readBack
  };
}

export function scanSource(text, file = 'inline.js') {
  const mask = maskSource(text);
  const depths = depthsOf(mask);
  const findings = [];

  const seen = new Set();
  for (const {name, pattern} of WRITE_PATTERNS) {
    pattern.lastIndex = 0;
    let match;
    while ((match = pattern.exec(mask))) {
      const anchor = match[1] ? match.index + match[0].indexOf(match[1]) : match.index;
      if (seen.has(anchor)) continue;
      seen.add(anchor);
      const result = classifyWrite(text, mask, depths, anchor, name);
      findings.push({
        file,
        line: lineAt(text, anchor),
        ...result
      });
    }
  }

  // Calls whose boolean result is dropped.
  for (const name of RESULT_FUNCTIONS) {
    const pattern = new RegExp('(?<![\\w$.])' + name + '\\s*\\(', 'g');
    let match;
    while ((match = pattern.exec(mask))) {
      const open = mask.indexOf('(', match.index);
      const close = matchingClose(mask, open);
      if (close < 0) continue;
      const after = mask.slice(close + 1).match(/^\s*([^\s])/);
      if (!after || (after[1] !== ';' && after[1] !== '}')) continue;
      let before = match.index - 1;
      while (before >= 0 && /\s/.test(mask[before])) before--;
      const previous = before >= 0 ? mask[before] : '';
      if (!['', ';', '{', '}'].includes(previous)) continue;
      if (name === 'saveNamedFile') {
        const guard = enclosingTry(mask, depths, match.index);
        const handled = guard ? catchAfter(mask, guard.close) : null;
        if (handled && HANDLED_CATCH.test(text.slice(handled.open + 1, handled.close))) continue;
      }
      const claim = SAVE_CLAIM.test(text.slice(close, close + 450));
      findings.push({
        file,
        line: lineAt(text, match.index),
        kind: 'ignored-result',
        method: name,
        key: '',
        verdict: claim ? 'FALSE-SUCCESS' : 'IGNORED',
        guarded: false,
        catchBody: '',
        claim,
        readBack: false
      });
    }
  }

  return findings;
}

export function sourceFiles(directory = APP) {
  const files = [];
  const walk = current => {
    for (const entry of fs.readdirSync(current, {withFileTypes: true})) {
      const full = path.join(current, entry.name);
      if (entry.isDirectory()) {
        if (entry.name === 'node_modules' || entry.name.startsWith('.')) continue;
        walk(full);
        continue;
      }
      if (!entry.name.endsWith('.js')) continue;
      const relative = path.relative(ROOT, full).split(path.sep).join('/');
      if (SKIP_FILE.some(pattern => pattern.test('/' + relative))) continue;
      files.push({full, relative});
    }
  };
  walk(directory);
  const extension = path.join(ROOT, 'leetcode-extension', 'panel.js');
  if (fs.existsSync(extension)) {
    files.push({full: extension, relative: 'leetcode-extension/panel.js'});
  }
  return files.sort((a, b) => a.relative.localeCompare(b.relative));
}

export function audit() {
  const results = [];
  for (const file of sourceFiles()) {
    const text = fs.readFileSync(file.full, 'utf8');
    for (const finding of scanSource(text, file.relative)) {
      results.push({...finding, surface: surfaceFor(file.relative)});
    }
  }
  const counts = {};
  for (const item of results) counts[item.verdict] = (counts[item.verdict] || 0) + 1;
  return {
    generatedAt: new Date().toISOString(),
    root: ROOT,
    files: sourceFiles().length,
    counts,
    findings: results
  };
}

function run() {
  const args = process.argv.slice(2);
  const jsonIndex = args.indexOf('--json');
  const out = jsonIndex >= 0 && args[jsonIndex + 1] ? path.resolve(ROOT, args[jsonIndex + 1]) : DEFAULT_OUT;
  const report = audit();
  fs.mkdirSync(path.dirname(out), {recursive: true});
  fs.writeFileSync(out, JSON.stringify(report, null, 2) + '\n');

  const flagged = report.findings.filter(item => item.verdict !== 'PASS' && item.verdict !== 'PASS (read back)');
  console.log('Storage writers audited: ' + report.findings.length + ' in ' + report.files + ' source files');
  console.log('Verdicts: ' + Object.entries(report.counts).map(([key, value]) => key + ' ' + value).join(' · '));
  console.log('');
  for (const item of flagged.slice(0, 40)) {
    console.log('[' + item.verdict + '] ' + item.surface + ' · ' + item.file + ':' + item.line + ' · ' + item.method);
  }
  if (flagged.length > 40) console.log('… and ' + (flagged.length - 40) + ' more');
  console.log('');
  console.log('Report: ' + path.relative(ROOT, out).split(path.sep).join('/'));
  return report;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const report = run();
  if (process.env.AUDIT_STRICT === '1' && report.findings.some(item => item.verdict === 'FALSE-SUCCESS')) process.exitCode = 1;
}
