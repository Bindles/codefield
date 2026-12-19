#!/usr/bin/env node
// Build examples/run-atlas.svg from an embedded Python tuple-loop sample.
// Deterministic output, inline SVG only. Use --check to verify the file.

import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildTrace } from '../lib/trace-normalize.js';
import {
  ATLAS_LAYOUT,
  atlasPointPath,
  atlasStepLabel,
  buildAtlasModel
} from '../lib/trace-atlas-model.js';

const source = [
  'pairs = [(12, 1), (5, 2)]',
  'total = 0',
  'big = 0',
  'for price, qty in pairs:',
  '    if price > 10:  # big order',
  '        total += price',
  '    else:',
  '        big += 1',
  'print(total, big)'
].join('\n');

const P = '[[12, 1], [5, 2]]';
const step = (line, event, entries, result) => ({
  line,
  event,
  variables: Object.entries(entries).map(([name, value]) => ({ name, value })),
  ...(result === undefined ? {} : { result })
});
const rawSteps = [
  step(1, 'line', { pairs: P }),
  step(2, 'line', { pairs: P, total: '0' }),
  step(3, 'line', { pairs: P, total: '0', big: '0' }),
  step(4, 'line', { pairs: P, total: '0', big: '0', price: '12', qty: '1' }),
  step(5, 'condition', { pairs: P, total: '0', big: '0', price: '12', qty: '1' }, true),
  step(6, 'line', { pairs: P, total: '12', big: '0', price: '12', qty: '1' }),
  step(4, 'line', { pairs: P, total: '12', big: '0', price: '5', qty: '2' }),
  step(5, 'condition', { pairs: P, total: '12', big: '0', price: '5', qty: '2' }, false),
  step(8, 'line', { pairs: P, total: '12', big: '1', price: '5', qty: '2' }),
  step(4, 'line', { pairs: P, total: '12', big: '1', price: '5', qty: '2' }),
  step(9, 'line', { pairs: P, total: '12', big: '1', price: '5', qty: '2' })
];

const TONE_COLORS = {
  slate: '#94a3b8',
  mint: '#34d399',
  gold: '#fbbf24',
  lilac: '#c084fc',
  blue: '#60a5fa',
  coral: '#fb7185'
};
const TONE_LABELS = { mint: 'value', gold: 'branch', lilac: 'flow', blue: 'output', coral: 'error', slate: 'other' };
const LEGEND_ORDER = ['mint', 'gold', 'lilac', 'blue', 'coral', 'slate'];
const BLOCK_STYLES = {
  loop: { fill: '#c084fc', stroke: '#a855f7' },
  branch: { fill: '#fbbf24', stroke: '#d97706' },
  scope: { fill: '#94a3b8', stroke: '#64748b' }
};
const MONO = 'ui-monospace, SFMono-Regular, Consolas, monospace';
const SANS = 'system-ui, -apple-system, Segoe UI, sans-serif';

function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;'
  }[character]));
}

function round(value) {
  return Math.round(Number(value) * 100) / 100;
}

function render() {
  const trace = buildTrace({ language: 'python', source, rawSteps, output: '12 1', limits: { steps: 120 } });
  const model = buildAtlasModel({ trace, steps: trace.steps, source });
  const layout = ATLAS_LAYOUT;
  const width = Math.max(model.width, layout.minWidth);
  const height = Math.max(model.height, layout.minHeight) + 48;
  const mapLeft = layout.codeWidth + layout.mapGap;
  const tones = LEGEND_ORDER.filter(tone => model.points.some(point => point.tone === tone) && tone !== 'slate');
  if (model.points.some(point => point.tone === 'slate') && !tones.includes('slate')) tones.push('slate');

  const parts = [];
  parts.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${round(width)}" height="${round(height)}" viewBox="0 0 ${round(width)} ${round(height)}" role="img" aria-labelledby="atlas-title atlas-desc" font-family="${esc(SANS)}">`);
  parts.push(`<title id="atlas-title">Run Atlas — Python tuple loop</title>`);
  parts.push(`<desc id="atlas-desc">${esc(`Execution order left to right, source line top to bottom. ${model.stats.steps} steps over ${model.visitedLines} visited lines, ${model.stats.changes} value changes, ${model.stats.loopPasses} loop passes.`)}</desc>`);
  parts.push(`<rect width="100%" height="100%" fill="#ffffff"/>`);
  parts.push(`<text x="16" y="24" font-size="16" font-weight="600" fill="#0f172a">Run Atlas — Python tuple loop</text>`);

  // Source column.
  model.lines.forEach((text, index) => {
    const line = index + 1;
    const y = layout.top + (line - 1) * layout.row;
    parts.push(`<text x="${layout.codeLeft}" y="${round(y + 4)}" font-family="${esc(MONO)}" font-size="12" fill="#94a3b8" text-anchor="start">${line}</text>`);
    parts.push(`<text x="${layout.codeLeft + 28}" y="${round(y + 4)}" font-family="${esc(MONO)}" font-size="12" fill="#0f172a" xml:space="preserve">${esc(text)}</text>`);
  });

  // Block bands behind the map.
  const bandX = mapLeft - 12;
  const bandWidth = width - bandX - 10;
  model.blocks.forEach(block => {
    const style = BLOCK_STYLES[block.kind] || BLOCK_STYLES.scope;
    const y = layout.top + block.yStart;
    const bandHeight = Math.max(layout.row * 0.6, block.yEnd - block.yStart);
    parts.push(`<g><rect x="${round(bandX)}" y="${round(y)}" width="${round(bandWidth)}" height="${round(bandHeight)}" rx="4" fill="${style.fill}" fill-opacity="0.1" stroke="${style.stroke}" stroke-opacity="0.45" stroke-dasharray="4 3"/>`);
    parts.push(`<text x="${round(bandX + bandWidth - 8)}" y="${round(y + 14)}" font-size="11" fill="${style.stroke}" text-anchor="end">${esc(`${block.kind}: ${block.label} ×${block.visits}`)}</text></g>`);
  });

  // Execution path.
  parts.push(`<path d="${esc(atlasPointPath(model.points))}" fill="none" stroke="#94a3b8" stroke-width="2" stroke-opacity="0.75" stroke-linecap="round"/>`);

  // Points.
  model.points.forEach((point, index) => {
    const color = TONE_COLORS[point.tone] || TONE_COLORS.slate;
    const label = atlasStepLabel(point, index);
    parts.push(`<g><title>${esc(label)}</title><circle cx="${round(point.x)}" cy="${round(point.y)}" r="6" fill="${color}" stroke="#ffffff" stroke-width="2"/>`);
    parts.push(`<text x="${round(point.x + 9)}" y="${round(point.y - 8)}" font-size="10" fill="#64748b">${index + 1}</text></g>`);
  });

  // Legend.
  let cursor = 16;
  const legendY = height - 16;
  parts.push(`<text x="${cursor}" y="${legendY}" font-size="11" fill="#64748b">Legend</text>`);
  cursor += 58;
  for (const tone of tones) {
    parts.push(`<rect x="${cursor - 5}" y="${legendY - 9}" width="9" height="9" rx="2" fill="${TONE_COLORS[tone]}"/>`);
    parts.push(`<text x="${cursor + 10}" y="${legendY}" font-size="11" fill="#334155">${esc(TONE_LABELS[tone] || tone)}</text>`);
    cursor += 72;
  }
  parts.push('</svg>');
  return { svg: parts.join('\n') + '\n', model };
}

const target = fileURLToPath(new URL('../examples/run-atlas.svg', import.meta.url));
const { svg, model } = render();

if (process.argv.includes('--check')) {
  if (!existsSync(target)) {
    console.error('examples/run-atlas.svg is missing; run scripts/build-example.mjs');
    process.exit(1);
  }
  const existing = readFileSync(target, 'utf8');
  if (existing !== svg) {
    console.error('examples/run-atlas.svg does not match the generated output; run scripts/build-example.mjs');
    process.exit(1);
  }
  console.log(JSON.stringify({ ok: true, check: true, points: model.points.length, blocks: model.blocks.length }));
  process.exit(0);
}

mkdirSync(dirname(target), { recursive: true });
writeFileSync(target, svg, 'utf8');
console.log(JSON.stringify({ ok: true, points: model.points.length, blocks: model.blocks.length, out: 'examples/run-atlas.svg' }));
