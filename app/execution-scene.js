// Shared live execution scene.
//
// The scene is the visual counterpart to a canonical trace: source code on the
// left, the current values blooming on the right, and the run itself traced
// along the bottom. It is deliberately data-driven so Practice, LeetCode and
// the editor can all light the same canvas from the same steps.

import {buildSceneModel, eventLabel, iterationOutcome, sceneCaption, sceneSummary} from './execution-scene-model.js';
import {buildTraceInspect} from './trace-disclosure-model.js';
import {createStepEvents} from './step-events.js';

const TAU = Math.PI * 2;
const COLORS = Object.freeze({
  bg: '#0f0a1c',
  ink: '#f8f3ff',
  muted: '#b7aacb',
  faint: '#7d6d96',
  mint: '#a8f0d4',
  violet: '#c9b6ff',
  gold: '#ffd79a',
  coral: '#ff9dba',
  blue: '#a8c8ff',
  line: '#32254a'
});

const TONE_COLORS = Object.freeze({
  mint: COLORS.mint,
  violet: COLORS.violet,
  gold: COLORS.gold,
  blue: COLORS.blue,
  coral: COLORS.coral,
  slate: '#a7bfc3'
});

// Short enough to read as a morph, not a scene transition. Each step replaces
// the previous tween so scrubbing and playback never queue animations.
// Data-type motion grammar: one short, replaceable transition per trace beat.
// Number displays tween, collections cascade by cell, and loops hand off focus.
const MOTION = Object.freeze({duration: 0.34, stagger: 0.032});

const CHANGE_KIND_LABELS = Object.freeze({
  alias: 'SHARED REFERENCE',
  branch: 'BRANCH',
  loop: 'LOOP PASS',
  recursion: 'RECURSIVE CALL',
  assignment: 'VALUE CHANGE'
});

let stylesheet = false;

function ensureStyles() {
  if (stylesheet || typeof document === 'undefined') return;
  stylesheet = true;
  if (document.querySelector('link[data-execution-scene], link[href$="execution-scene.css"]')) return;
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.dataset.executionScene = '';
  link.href = new URL('./execution-scene.css', import.meta.url).href;
  document.head.append(link);
}

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined && text !== null) node.textContent = text;
  return node;
}

function button(label, className, action) {
  const node = element('button', className, label);
  node.type = 'button';
  node.onclick = action;
  return node;
}

function roundedRect(context, x, y, width, height, radius = 8) {
  const r = Math.max(0, Math.min(radius, width / 2, height / 2));
  context.beginPath();
  context.moveTo(x + r, y);
  context.arcTo(x + width, y, x + width, y + height, r);
  context.arcTo(x + width, y + height, x, y + height, r);
  context.arcTo(x, y + height, x, y, r);
  context.arcTo(x, y, x + width, y, r);
  context.closePath();
}

function fitText(context, text, maxWidth) {
  const value = String(text ?? '');
  if (context.measureText(value).width <= maxWidth) return value;
  let cut = value;
  while (cut.length > 1 && context.measureText(cut + '…').width > maxWidth) cut = cut.slice(0, -1);
  return cut + '…';
}

function alpha(hex, opacity) {
  const match = /^#([0-9a-f]{6})$/i.exec(String(hex || ''));
  if (!match) return 'rgba(139, 255, 218, ' + opacity + ')';
  const [red, green, blue] = [0, 2, 4].map(offset => parseInt(match[1].slice(offset, offset + 2), 16));
  return `rgba(${red}, ${green}, ${blue}, ${opacity})`;
}

function hashAt(seed, index) {
  let value = (seed ^ Math.imul(index + 1, 374761393)) >>> 0;
  value = Math.imul(value ^ (value >>> 15), value | 1);
  value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
  return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
}

function seedFor(text) {
  let hash = 2166136261;
  for (const character of String(text || 'scene')) {
    hash ^= character.charCodeAt(0);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function drawBackdrop(context, width, height, time) {
  const wash = context.createLinearGradient(0, 0, width, height);
  wash.addColorStop(0, '#171025');
  wash.addColorStop(0.5, COLORS.bg);
  wash.addColorStop(1, '#0d0819');
  context.fillStyle = wash;
  context.fillRect(0, 0, width, height);

  context.save();
  context.globalCompositeOperation = 'screen';
  const aurora = context.createRadialGradient(width * 0.74, height * 0.28, 0, width * 0.74, height * 0.28, Math.max(width, height) * 0.58);
  aurora.addColorStop(0, 'rgba(159, 120, 255, .14)');
  aurora.addColorStop(0.45, 'rgba(255, 178, 226, .05)');
  aurora.addColorStop(1, 'rgba(0, 0, 0, 0)');
  context.fillStyle = aurora;
  context.fillRect(0, 0, width, height);
  const violet = context.createRadialGradient(width * 0.18, height * 0.88, 0, width * 0.18, height * 0.88, width * 0.5);
  violet.addColorStop(0, 'rgba(127, 99, 178, .09)');
  violet.addColorStop(1, 'rgba(0, 0, 0, 0)');
  context.fillStyle = violet;
  context.fillRect(0, 0, width, height);
  context.restore();

  const step = 42;
  const offset = (time * 2.4) % step;
  context.save();
  context.strokeStyle = 'rgba(139, 255, 218, .055)';
  context.lineWidth = 1;
  context.beginPath();
  for (let x = -offset; x < width + step; x += step) {
    context.moveTo(x + 0.5, 0);
    context.lineTo(x + 0.5, height);
  }
  for (let y = -offset; y < height + step; y += step) {
    context.moveTo(0, y + 0.5);
    context.lineTo(width, y + 0.5);
  }
  context.stroke();
  context.restore();

  const seed = seedFor('execution-scene');
  context.save();
  for (let index = 0; index < 34; index++) {
    const x = (hashAt(seed, index) * width + time * (2 + hashAt(seed, index + 1) * 5)) % width;
    const y = (hashAt(seed, index + 2) * height + Math.sin(time * 0.32 + index) * 7 + height) % height;
    const radius = 0.4 + hashAt(seed, index + 3) * 1.35;
    context.fillStyle = alpha(index % 4 === 0 ? COLORS.violet : COLORS.mint, 0.08 + hashAt(seed, index + 4) * 0.22);
    context.beginPath();
    context.arc(x, y, radius, 0, TAU);
    context.fill();
  }
  context.restore();

  const sweep = ((time * 26) % (width + 180)) - 90;
  const band = context.createLinearGradient(sweep - 80, 0, sweep + 80, 0);
  band.addColorStop(0, 'rgba(139, 255, 218, 0)');
  band.addColorStop(0.5, 'rgba(139, 255, 218, .035)');
  band.addColorStop(1, 'rgba(139, 255, 218, 0)');
  context.fillStyle = band;
  context.fillRect(sweep - 80, 0, 160, height);

  const shade = context.createRadialGradient(width / 2, height / 2, Math.min(width, height) * 0.24, width / 2, height / 2, Math.max(width, height) * 0.75);
  shade.addColorStop(0, 'rgba(0, 0, 0, 0)');
  shade.addColorStop(1, 'rgba(0, 0, 0, .36)');
  context.fillStyle = shade;
  context.fillRect(0, 0, width, height);
}

function drawOrbit(context, centerX, centerY, radius, time, color = COLORS.mint) {
  radius = Math.max(1, radius);
  context.save();
  const glow = context.createRadialGradient(centerX, centerY, 0, centerX, centerY, radius);
  glow.addColorStop(0, alpha(color, .11));
  glow.addColorStop(0.55, alpha(color, .035));
  glow.addColorStop(1, alpha(color, 0));
  context.fillStyle = glow;
  context.beginPath();
  context.arc(centerX, centerY, radius, 0, TAU);
  context.fill();

  for (let index = 0; index < 3; index++) {
    const orbit = radius * (0.42 + index * 0.17);
    context.beginPath();
    context.ellipse(centerX, centerY, orbit, orbit * (0.56 + index * 0.07), time * 0.08 + index * 0.5, 0, TAU);
    context.strokeStyle = alpha(color, 0.12 - index * 0.025);
    context.lineWidth = 1;
    context.setLineDash(index === 0 ? [2, 7] : [1, 11]);
    context.stroke();
  }
  context.setLineDash([]);
  for (let index = 0; index < 5; index++) {
    const angle = time * (0.28 + index * 0.035) + index * 1.7;
    const x = centerX + Math.cos(angle) * radius * 0.56;
    const y = centerY + Math.sin(angle) * radius * 0.34;
    context.fillStyle = alpha(index % 2 ? COLORS.violet : color, .28);
    context.beginPath();
    context.arc(x, y, 1.4 + (index % 3) * 0.7, 0, TAU);
    context.fill();
  }
  const core = context.createRadialGradient(centerX, centerY, 0, centerX, centerY, 14);
  core.addColorStop(0, alpha('#ffffff', .8));
  core.addColorStop(0.28, alpha(color, .46));
  core.addColorStop(1, alpha(color, 0));
  context.fillStyle = core;
  context.beginPath();
  context.arc(centerX, centerY, 14, 0, TAU);
  context.fill();
  context.restore();
}

function compactSourceWindow(lines) {
  const list = Array.isArray(lines) ? lines : [];
  const active = list.findIndex(line => line.active);
  const start = Math.max(0, Math.min(Math.max(0, list.length - 3), active < 0 ? 0 : active - 1));
  return {lines: list.slice(start, start + 3), start};
}

function inlineGhostValues(context, model, maxWidth) {
  const activeText = String(model.code.lines.find(line => line.active)?.text || '');
  const tokens = new Set(activeText.split(/[^A-Za-z0-9_$]+/).filter(Boolean));
  const all = [
    ...(model.iteration ? [model.iteration.item, model.iteration.parent] : []),
    ...(model.variables || [])
  ];
  const seen = new Set();
  const values = [];
  const add = value => {
    if (!value || value.missing || !value.name || seen.has(value.name)) return;
    seen.add(value.name);
    values.push(value);
  };
  const mentioned = all.filter(value => tokens.has(String(value.name || '')));
  mentioned.filter(value => value.changed).forEach(add);
  mentioned.forEach(add);
  (model.variables || []).filter(value => value.changed).forEach(add);
  if (model.iteration) {
    add(model.iteration.item);
    add(model.iteration.parent);
  }
  (model.variables || []).forEach(add);

  if (!values.length || maxWidth < 70) return {chips: [], width: 0};
  context.save();
  context.font = '600 7px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
  const maxChips = maxWidth >= 300 ? 3 : 2;
  const chipBudget = Math.max(64, Math.floor(maxWidth * 0.58));
  const gap = 4;
  const chips = [];
  let used = 0;
  for (const value of values) {
    if (chips.length >= maxChips) break;
    const raw = String(value.name) + ' ' + String(value.display ?? '').replace(/\s+/g, ' ');
    const label = fitText(context, raw, Math.min(62, Math.max(26, maxWidth * 0.28)));
    const width = Math.min(maxWidth * 0.38, context.measureText(label).width + 9);
    const extra = chips.length ? gap : 0;
    if (used + extra + width > chipBudget) continue;
    chips.push({name: String(value.name), label, width, color: TONE_COLORS[valueTone(value)] || COLORS.muted});
    used += extra + width;
  }
  context.restore();
  return {chips, width: used};
}

function drawCompactSource(context, model, box, time) {
  const lines = model.code.lines || [];
  const visible = compactSourceWindow(lines);
  const activeLine = visible.lines.find(line => line.active) || null;
  const ghost = activeLine ? inlineGhostValues(context, model, Math.max(0, box.w - 16)) : {chips: [], width: 0};
  const rowHeight = 12;
  const firstRow = box.y + 21;

  context.save();
  roundedRect(context, box.x, box.y, box.w, box.h, 9);
  context.fillStyle = 'rgba(7, 20, 24, .82)';
  context.fill();
  context.strokeStyle = alpha(COLORS.mint, .14);
  context.lineWidth = 1;
  context.stroke();

  context.font = '750 7px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
  context.fillStyle = alpha(COLORS.mint, .68);
  context.fillText('SOURCE', box.x + 9, box.y + 10);
  context.textAlign = 'right';
  context.font = '600 7px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
  context.fillStyle = alpha(COLORS.muted, .65);
  context.fillText(model.empty ? 'WAITING' : 'LINE ' + model.activeLine + ' / ' + model.code.total, box.x + box.w - 9, box.y + 10);
  context.textAlign = 'left';
  context.strokeStyle = alpha(COLORS.mint, .08);
  context.beginPath();
  context.moveTo(box.x + 8, box.y + 15.5);
  context.lineTo(box.x + box.w - 8, box.y + 15.5);
  context.stroke();

  if (!visible.lines.length) {
    context.font = '500 8px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
    context.fillStyle = alpha(COLORS.muted, .64);
    context.fillText('Source appears after a run.', box.x + 9, firstRow + 8);
    context.restore();
    return {active: null, chips: []};
  }

  let activeRect = null;
  const activeChips = [];
  visible.lines.forEach((line, index) => {
    const y = firstRow + index * rowHeight;
    if (line.active) {
      activeRect = {x: box.x + 5, y: y - 2, w: box.w - 10, h: rowHeight};
      context.fillStyle = alpha(COLORS.mint, .055 + .02 * Math.sin(time * 2.6));
      roundedRect(context, box.x + 5, y - 2, box.w - 10, rowHeight, 3);
      context.fill();
      context.fillStyle = alpha(COLORS.mint, .8);
      context.fillRect(box.x + 5, y - 1, 2, rowHeight - 2);
    }

    context.font = '500 7.5px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
    context.fillStyle = line.active ? alpha(COLORS.mint, .85) : alpha(COLORS.faint, .8);
    context.fillText(String(line.number).padStart(2, '0'), box.x + 10, y + 7.5);
    context.font = '500 8px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
    context.fillStyle = line.active ? COLORS.ink : alpha(COLORS.muted, .78);
    const textX = box.x + 32;
    const codeWidth = Math.max(24, box.x + box.w - 8 - textX - (line.active ? ghost.width + 5 : 0));
    context.fillText(fitText(context, line.text || ' ', codeWidth), textX, y + 7.5);

    if (line.active && ghost.chips.length) {
      let chipX = box.x + box.w - 8 - ghost.width;
      for (const chip of ghost.chips) {
        roundedRect(context, chipX, y - 1, chip.width, 11, 3);
        context.fillStyle = alpha(chip.color, .1);
        context.fill();
        context.strokeStyle = alpha(chip.color, .28);
        context.lineWidth = 1;
        context.stroke();
        context.font = '600 7px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
        context.fillStyle = alpha(chip.color, .8);
        context.textAlign = 'center';
        context.fillText(fitText(context, chip.label, chip.width - 6), chipX + chip.width / 2, y + 7);
        context.textAlign = 'left';
        activeChips.push({name: chip.name, x: chipX + chip.width / 2, y: y + 5, radius: Math.max(7, Math.min(12, chip.width * .34))});
        chipX += chip.width + 4;
      }
    }
  });
  context.restore();
  return {active: activeRect, chips: activeChips};
}

function drawCodePane(context, model, box, time) {
  roundedRect(context, box.x, box.y, box.w, box.h, 10);
  context.fillStyle = 'rgba(6, 17, 22, .78)';
  context.fill();
  context.strokeStyle = alpha(COLORS.mint, .15);
  context.lineWidth = 1;
  context.stroke();

  context.save();
  context.font = '750 8px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
  context.fillStyle = alpha(COLORS.mint, .62);
  context.letterSpacing = '1.4px';
  context.fillText('SOURCE', box.x + 11, box.y + 16);
  context.letterSpacing = '0px';
  context.font = '500 8.5px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
  context.fillStyle = alpha(COLORS.muted, .78);
  const lineLabel = model.empty ? 'waiting' : 'line ' + model.activeLine + ' / ' + model.code.total;
  context.textAlign = 'right';
  context.fillText(lineLabel, box.x + box.w - 11, box.y + 16);
  context.textAlign = 'left';
  context.strokeStyle = alpha(COLORS.mint, .08);
  context.beginPath();
  context.moveTo(box.x + 10, box.y + 24.5);
  context.lineTo(box.x + box.w - 10, box.y + 24.5);
  context.stroke();

  const lineHeight = 16;
  const available = Math.max(2, Math.floor((box.h - 38) / lineHeight));
  let lines = model.code.lines;
  if (lines.length > available) {
    const activeIndex = Math.max(0, lines.findIndex(line => line.active));
    const from = Math.max(0, Math.min(lines.length - available, activeIndex - Math.floor(available / 2)));
    lines = lines.slice(from, from + available);
  }
  const active = lines.find(line => line.active);
  let activeRect = null;
  if (active) {
    const row = lines.indexOf(active);
    const activeY = box.y + 31 + row * lineHeight;
    activeRect = {x: box.x + 7, y: activeY - 2, w: box.w - 14, h: lineHeight - 1};
    const breathe = 0.055 + 0.025 * Math.sin(time * 2.6);
    context.fillStyle = alpha(COLORS.mint, breathe);
    roundedRect(context, box.x + 7, activeY - 2, box.w - 14, lineHeight - 1, 4);
    context.fill();
    context.fillStyle = alpha(COLORS.mint, .85);
    context.fillRect(box.x + 7, activeY - 1, 2, lineHeight - 3);
  }

  lines.forEach((line, index) => {
    const y = box.y + 31 + index * lineHeight;
    const lineNumberWidth = 24;
    context.font = '500 9px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
    context.fillStyle = line.active ? alpha(COLORS.mint, .92) : alpha(COLORS.faint, .82);
    context.fillText(String(line.number).padStart(2, '0'), box.x + 11, y + 8.5);
    context.font = '500 10.5px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
    context.fillStyle = line.active ? COLORS.ink : alpha(COLORS.muted, .82);
    const text = fitText(context, line.text || ' ', box.w - lineNumberWidth - 26);
    context.fillText(text, box.x + 10 + lineNumberWidth, y + 8.5);
    if (line.visits) {
      context.fillStyle = line.active ? COLORS.mint : alpha(COLORS.violet, .5);
      context.beginPath();
      context.arc(box.x + box.w - 12, y + 6, 1.7, 0, TAU);
      context.fill();
    }
  });

  if (!model.code.lines.length) {
    context.font = '500 10.5px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
    context.fillStyle = alpha(COLORS.muted, .7);
    context.fillText('Source appears here after a run.', box.x + 11, box.y + 44);
  }
  context.restore();
  return {active: activeRect};
}

function valueTone(value) {
  if (value.missing) return 'coral';
  if (value.changed) return 'mint';
  if (value.kind === 'string') return 'violet';
  if (value.kind === 'number') return 'gold';
  if (value.kind === 'array') return 'blue';
  return 'slate';
}

function clamp01(value) {
  return Math.max(0, Math.min(1, Number(value) || 0));
}

function easeOutCubic(value) {
  const t = clamp01(value);
  return 1 - Math.pow(1 - t, 3);
}

function smoothstep(edge0, edge1, value) {
  const t = clamp01((value - edge0) / Math.max(0.0001, edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function localProgress(progress, index = 0) {
  const delay = Math.min(0.18, Math.max(0, index) * MOTION.stagger);
  return easeOutCubic((progress - delay) / Math.max(0.01, 1 - delay));
}

function valueInModel(model, name) {
  if (!model) return null;
  const direct = model.variables?.find(value => value.name === name);
  if (direct) return direct;
  if (model.iteration?.parent?.name === name) return model.iteration.parent;
  if (model.iteration?.item?.name === name) return model.iteration.item;
  return null;
}

function decimalPlaces(text) {
  const match = String(text ?? '').match(/^-?\d+\.(\d+)/);
  return Math.min(2, match?.[1].length || 0);
}

function morphNumber(value, from, progress) {
  if (from?.kind !== 'number' || value.kind !== 'number') return value;
  const start = Number(from.number);
  const end = Number(value.number);
  if (!Number.isFinite(start) || !Number.isFinite(end)) return value;
  const eased = easeOutCubic(progress);
  const current = start + (end - start) * eased;
  const places = Math.max(decimalPlaces(from.display), decimalPlaces(value.display));
  const display = places
    ? current.toFixed(places).replace(/\.?0+$/, '') || '0'
    : String(Math.round(current));
  return {
    ...value,
    display,
    magnitude: (from.magnitude ?? 0) + ((value.magnitude ?? 0) - (from.magnitude ?? 0)) * eased
  };
}

function drawArrayCells(context, cells, box, visualTop, innerWidth, color, progress = 1, ghost = false) {
  if (!cells?.length) return;
  const gap = 3;
  const size = Math.max(8, Math.min(20, (innerWidth - (cells.length - 1) * gap) / cells.length));
  cells.forEach((cell, index) => {
    const local = ghost ? 1 - easeOutCubic(progress) : localProgress(progress, index);
    if (local <= 0) return;
    context.save();
    context.globalAlpha *= local * (ghost ? .42 : 1);
    const x = box.x + 9 + index * (size + gap) + (ghost ? 0 : (1 - local) * 4);
    roundedRect(context, x, visualTop + 1, size, 17, 3.5);
    context.fillStyle = alpha(color, index % 2 ? .09 : .15);
    context.fill();
    context.strokeStyle = alpha(color, .22);
    context.lineWidth = 1;
    context.stroke();
    context.font = '600 8px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
    context.fillStyle = alpha(COLORS.ink, .9);
    context.textAlign = 'center';
    context.fillText(fitText(context, cell, size - 3), x + size / 2, visualTop + 12);
    context.textAlign = 'left';
    context.restore();
  });
}

function drawStringCells(context, characters, box, visualTop, innerWidth, progress = 1, ghost = false) {
  if (!characters?.length) return;
  const gap = 2;
  const size = Math.max(8, Math.min(18, (innerWidth - (characters.length - 1) * gap) / characters.length));
  characters.forEach((character, index) => {
    const local = ghost ? 1 - easeOutCubic(progress) : localProgress(progress, index);
    if (local <= 0) return;
    context.save();
    context.globalAlpha *= local * (ghost ? .4 : 1);
    const x = box.x + 9 + index * (size + gap) + (ghost ? 0 : (1 - local) * 3);
    roundedRect(context, x, visualTop + 2, size, 15, 3);
    context.fillStyle = alpha(COLORS.violet, .1 + (index % 2) * .04);
    context.fill();
    context.font = '600 8px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
    context.fillStyle = alpha(COLORS.ink, .88);
    context.textAlign = 'center';
    context.fillText(character === ' ' ? '·' : fitText(context, character, size - 2), x + size / 2, visualTop + 12);
    context.textAlign = 'left';
    context.restore();
  });
}

function drawIterationCell(context, text, x, y, width, height, color, active, pulse = 0) {
  roundedRect(context, x, y, width, height, 3.5);
  context.fillStyle = alpha(color, active ? .24 + pulse * .12 : .09);
  context.fill();
  context.strokeStyle = alpha(color, active ? .92 : .2);
  context.lineWidth = active ? 1.4 : 1;
  if (active) {
    context.shadowColor = color;
    context.shadowBlur = 9 + pulse * 6;
  }
  context.stroke();
  context.shadowBlur = 0;
  context.font = '700 ' + Math.max(7, Math.min(9, height - 5)) + 'px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
  context.fillStyle = active ? COLORS.ink : alpha(COLORS.ink, .82);
  context.textAlign = 'center';
  context.fillText(fitText(context, text === ' ' ? '·' : text, Math.max(3, width - 3)), x + width / 2, y + height / 2 + 2.6);
  context.textAlign = 'left';
}

function drawIterationBlock(context, iteration, box, time, output = '', motion = null) {
  const parent = iteration.parent;
  const item = iteration.item;
  const from = motion?.from || null;
  const progress = clamp01(motion?.progress ?? 1);
  const entered = easeOutCubic(progress);
  const parentColor = parent.kind === 'string' ? COLORS.violet : COLORS.blue;
  const pulse = 0.5 + 0.5 * Math.sin(time * 4.2);
  const active = new Set(iteration.activeIndexes || []);
  const parentText = parent.kind === 'array' ? parent.cells || [] : parent.kind === 'string' ? parent.characters || [] : [];
  const itemCells = item.kind === 'array' ? item.cells : item.kind === 'string' ? item.characters : null;
  const compact = box.h < 100;
  const subHeight = compact ? Math.max(32, Math.floor(box.h * 0.4)) : Math.min(48, Math.max(36, box.h * 0.34));
  const subY = box.y + box.h - subHeight - (compact ? 6 : 8);
  const headerY = box.y + (compact ? 11 : 13);
  const nameY = box.y + (compact ? 24 : 28);
  const parentTop = box.y + (compact ? 30 : 34);
  const subLabelY = subY + (compact ? 10 : 12);
  const subCellTop = subY + (compact ? 17 : 19);

  context.save();
  if (motion && !from) {
    context.globalAlpha *= .35 + .65 * entered;
    context.translate((1 - entered) * 6, 0);
  }
  roundedRect(context, box.x, box.y, box.w, box.h, 9);
  context.fillStyle = 'rgba(8, 24, 28, .93)';
  context.fill();
  context.strokeStyle = alpha(COLORS.mint, .32);
  context.lineWidth = 1.15;
  context.stroke();

  context.font = '750 7.5px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
  context.fillStyle = alpha(COLORS.mint, .72);
  context.fillText(iteration.settled ? 'LAST ITERATION' : 'ITERATION', box.x + 10, headerY);
  context.textAlign = 'right';
  context.fillStyle = alpha(output ? COLORS.blue : parentColor, output ? .9 : .76);
  context.fillText(fitText(context, output ? 'OUT ' + output : parent.type, box.w - 70), box.x + box.w - 10, headerY);
  context.textAlign = 'left';

  const nameWidth = Math.max(24, box.w - 74);
  context.font = '700 10.5px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
  context.fillStyle = COLORS.ink;
  const name = fitText(context, parent.literal ? parent.display : parent.name, parent.literal ? box.w - 20 : nameWidth * 0.46);
  context.fillText(name, box.x + 10, nameY);
  if (!parent.literal) {
    const nameRight = box.x + 10 + context.measureText(name).width + 7;
    context.font = '500 9px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
    context.fillStyle = alpha(COLORS.ink, .62);
    context.fillText(fitText(context, parent.display, box.x + box.w - 12 - nameRight), nameRight, nameY);
  }

  if (parentText.length) {
    const gap = 3;
    const height = Math.max(12, Math.min(compact ? 14 : 20, subY - parentTop - (compact ? 4 : 8)));
    const width = Math.max(7, Math.min(22, (box.w - 20 - (parentText.length - 1) * gap) / parentText.length));
    const positions = parentText.map((cell, index) => ({
      cell,
      index,
      x: box.x + 10 + index * (width + gap),
      y: parentTop,
      width,
      height
    }));
    positions.forEach(({cell, index, x, y, width: cellWidth, height: cellHeight}) => {
      const local = from ? localProgress(progress, index) : 1;
      context.save();
      context.globalAlpha *= local;
      drawIterationCell(context, cell, x, y, cellWidth, cellHeight, parentColor, active.has(index), pulse);
      context.restore();
    });
    // The previous loop focus fades out while the next index lights up.
    const previousActive = new Set(from?.activeIndexes || []);
    for (const position of positions) {
      if (!previousActive.has(position.index) || active.has(position.index)) continue;
      context.save();
      context.globalAlpha *= (1 - entered) * .55;
      roundedRect(context, position.x, position.y, position.width, position.height, 3.5);
      context.strokeStyle = alpha(parentColor, .8);
      context.lineWidth = 1.2;
      context.stroke();
      context.restore();
    }
  }

  roundedRect(context, box.x + 8, subY, box.w - 16, subHeight, 6);
  context.fillStyle = 'rgba(28, 24, 13, .4)';
  context.fill();
  context.strokeStyle = alpha(COLORS.gold, .26);
  context.lineWidth = 1;
  context.stroke();

  context.font = '700 7.5px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
  context.fillStyle = alpha(COLORS.gold, .8);
  context.fillText(fitText(context, '↳ ' + (iteration.settled ? 'LAST' : 'CURRENT') + ' · ' + item.name, box.w * .48), box.x + 15, subLabelY);
  context.textAlign = 'right';
  context.font = '500 8.5px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
  context.fillStyle = alpha(COLORS.ink, .66);
  const {result, expression, transformed} = iterationOutcome(iteration);
  // Keep the produced value visible even when the expression is long. The
  // expression gives way first; the destination value is the point.
  let body;
  if (transformed) {
    const prefix = 'BECOMES ';
    const suffix = ' → ' + result;
    const room = Math.max(24, box.w * .46 - context.measureText(prefix + suffix).width);
    body = prefix + fitText(context, expression, room) + suffix;
  } else {
    body = result ? 'RESULT ' + result
      : expression ? 'BODY ' + expression : valueTransition(item);
  }
  context.fillText(fitText(context, body, box.w * .58), box.x + box.w - 15, subLabelY);
  context.textAlign = 'left';

  const cellTop = subCellTop;
  const cellHeight = Math.max(10, Math.min(17, subHeight - 24));
  const previousItem = from?.item || null;
  if (from && previousItem?.display && previousItem.display !== item.display) {
    const previousCells = previousItem.kind === 'array'
      ? previousItem.cells
      : previousItem.kind === 'string' ? previousItem.characters : null;
    context.save();
    context.globalAlpha *= (1 - entered) * .42;
    if (previousCells?.length) {
      const gap = 3;
      const width = Math.max(7, Math.min(20, (box.w - 40 - (previousCells.length - 1) * gap) / previousCells.length));
      previousCells.forEach((cell, index) => {
        drawIterationCell(context, cell, box.x + 15 + index * (width + gap), cellTop, width, cellHeight, COLORS.gold, false, 0);
      });
    } else {
      const width = Math.min(76, Math.max(20, context.measureText(previousItem.display).width + 14));
      drawIterationCell(context, previousItem.display, box.x + 15, cellTop, width, cellHeight, COLORS.gold, false, 0);
    }
    context.restore();
  }
  if (itemCells?.length) {
    const gap = 3;
    const width = Math.max(7, Math.min(20, (box.w - 40 - (itemCells.length - 1) * gap) / itemCells.length));
    itemCells.forEach((cell, index) => {
      const local = from ? localProgress(progress, index) : 1;
      context.save();
      context.globalAlpha *= local;
      drawIterationCell(context, cell, box.x + 15 + index * (width + gap), cellTop, width, cellHeight, COLORS.gold, index === 0, 0);
      context.restore();
    });
  } else if (item.display) {
    const width = Math.min(76, Math.max(20, context.measureText(item.display).width + 14));
    context.save();
    context.globalAlpha *= from ? easeOutCubic(progress) : 1;
    drawIterationCell(context, item.display, box.x + 15, cellTop, width, cellHeight, COLORS.gold, true, 0);
    context.restore();
  }
  context.restore();
}

function drawValueCard(context, value, box, time, motion = null) {
  const tone = valueTone(value);
  const color = TONE_COLORS[tone];
  const pulse = value.changed ? 0.5 + 0.5 * Math.sin(time * 4.2) : 0;
  const from = motion?.from || null;
  const progress = clamp01(motion?.progress ?? 1);
  const eased = easeOutCubic(progress);
  const entering = from ? (from.kind === value.kind ? 1 : .35 + .65 * eased) : .35 + .65 * eased;
  const contentTop = box.y + Math.max(0, (box.h - 58) / 2);
  context.save();
  context.globalAlpha *= entering;
  if (!from) {
    const scale = .97 + .03 * eased;
    context.translate(box.x + box.w / 2, box.y + box.h / 2);
    context.scale(scale, scale);
    context.translate(-(box.x + box.w / 2), -(box.y + box.h / 2));
  }
  roundedRect(context, box.x, box.y, box.w, box.h, 8);
  context.fillStyle = 'rgba(8, 23, 27, .88)';
  context.fill();
  context.lineWidth = value.changed ? 1.25 : 1;
  context.strokeStyle = alpha(color, value.changed ? .58 + pulse * .2 : value.missing ? .2 : .18);
  context.stroke();
  if (value.changed) {
    context.shadowColor = color;
    context.shadowBlur = 10 + pulse * 8;
    context.stroke();
    context.shadowBlur = 0;
  }

  context.font = '700 11px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
  context.fillStyle = value.missing ? alpha(COLORS.coral, .55) : COLORS.ink;
  context.fillText(fitText(context, value.name, box.w - 62), box.x + 9, contentTop + 15);

  context.textAlign = 'right';
  context.font = '650 7.5px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
  context.fillStyle = alpha(color, .8);
  context.fillText(fitText(context, value.missing ? 'gone' : value.type, 58), box.x + box.w - 9, contentTop + 15);
  context.textAlign = 'left';

  let transitionLimit = box.w - 18;
  const delta = numericDelta(value);
  if (delta && box.w >= 96) {
    context.font = '700 8px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
    const deltaWidth = Math.min(44, Math.max(24, Math.ceil(context.measureText(delta).width) + 10));
    const deltaX = box.x + box.w - deltaWidth - 8;
    const deltaY = contentTop + 22;
    const deltaColor = delta.startsWith('+') ? COLORS.mint : COLORS.gold;
    roundedRect(context, deltaX, deltaY, deltaWidth, 14, 7);
    context.fillStyle = alpha(deltaColor, .14);
    context.fill();
    context.strokeStyle = alpha(deltaColor, .45);
    context.lineWidth = 1;
    context.stroke();
    context.fillStyle = deltaColor;
    context.textAlign = 'center';
    context.fillText(fitText(context, delta, deltaWidth - 6), deltaX + deltaWidth / 2, deltaY + 10);
    context.textAlign = 'left';
    transitionLimit = Math.max(24, box.w - 18 - deltaWidth - 5);
  }
  context.font = '500 10px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
  context.fillStyle = value.missing ? alpha(COLORS.coral, .58) : alpha(COLORS.ink, .83);
  const transitionText = from && from.display !== value.display
    ? String(from.display) + ' → ' + value.display
    : valueTransition(value);
  context.fillText(fitText(context, transitionText, transitionLimit), box.x + 9, contentTop + 31);

  const visualTop = contentTop + 39;
  const innerWidth = box.w - 18;
  if (value.kind === 'array' && value.cells.length) {
    if (from?.kind === 'array' && from.cells?.join('\u0000') !== value.cells.join('\u0000')) {
      drawArrayCells(context, from.cells, box, visualTop, innerWidth, COLORS.blue, progress, true);
    }
    drawArrayCells(context, value.cells, box, visualTop, innerWidth, COLORS.blue, progress);
  } else if (value.kind === 'string' && value.characters.length) {
    if (from?.kind === 'string' && from.characters?.join('\u0000') !== value.characters.join('\u0000')) {
      drawStringCells(context, from.characters, box, visualTop, innerWidth, progress, true);
    }
    drawStringCells(context, value.characters, box, visualTop, innerWidth, progress);
  } else if (value.kind === 'number') {
    const width = innerWidth * value.magnitude;
    context.fillStyle = alpha(COLORS.gold, .12);
    roundedRect(context, box.x + 9, visualTop + 7, innerWidth, 5, 3);
    context.fill();
    if (width > 0) {
      context.fillStyle = alpha(COLORS.gold, .7);
      roundedRect(context, box.x + 9, visualTop + 7, Math.max(2, width), 5, 3);
      context.fill();
    }
  } else if (value.kind === 'boolean') {
    const trackWidth = Math.min(46, Math.max(30, innerWidth * .62));
    const trackHeight = 15;
    const trackX = box.x + 9;
    const trackY = visualTop + 3;
    const fromOn = from?.kind === 'boolean' ? Number(Boolean(from.boolean)) : Number(Boolean(value.boolean));
    const target = Number(Boolean(value.boolean));
    const knob = fromOn + (target - fromOn) * (from ? eased : 1);
    const live = knob >= .5;
    roundedRect(context, trackX, trackY, trackWidth, trackHeight, 8);
    context.fillStyle = alpha(live ? COLORS.mint : COLORS.faint, .12);
    context.fill();
    context.strokeStyle = alpha(live ? COLORS.mint : COLORS.faint, .32);
    context.lineWidth = 1;
    context.stroke();
    context.beginPath();
    context.arc(trackX + 4.5 + knob * (trackWidth - 13), trackY + trackHeight / 2, 4.5, 0, TAU);
    context.fillStyle = live ? COLORS.mint : COLORS.muted;
    context.fill();
    context.font = '650 8px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
    context.fillStyle = live ? COLORS.mint : COLORS.muted;
    context.fillText(live ? 'TRUE' : 'FALSE', trackX + trackWidth + 7, visualTop + 14);
  } else if (value.kind === 'collection') {
    const count = Number.isInteger(value.size) ? Math.min(7, Math.max(0, value.size)) : 0;
    const previousCount = from?.kind === 'collection' && Number.isInteger(from.size)
      ? Math.min(7, Math.max(0, from.size))
      : count;
    const visibleDots = Math.max(count, previousCount);
    const labelWidth = innerWidth - visibleDots * 7 - 6;
    context.font = '600 7.5px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
    context.fillStyle = alpha(COLORS.muted, .7);
    context.fillText(fitText(context, value.label || 'collection', Math.max(24, labelWidth)), box.x + 9, visualTop + 12);
    for (let index = 0; index < visibleDots; index += 1) {
      const local = index < count
        ? localProgress(progress, index)
        : 1 - easeOutCubic(progress);
      if (local <= 0) continue;
      context.save();
      context.globalAlpha *= local;
      context.fillStyle = alpha(COLORS.violet, index < count ? .72 : .28);
      context.beginPath();
      context.arc(box.x + box.w - 9 - (visibleDots - index - 1) * 7, visualTop + 10, 2.3, 0, TAU);
      context.fill();
      context.restore();
    }
  }

  if (value.changed) {
    context.fillStyle = alpha(color, .85);
    context.beginPath();
    context.arc(box.x + box.w - 9, box.y + box.h - 8, 2.2 + pulse, 0, TAU);
    context.fill();
  }
  context.restore();
}

function valueTransition(value) {
  const display = String(value?.display ?? '');
  if (!value?.changed || !value.previous || value.previous === display) return display;
  return value.previous + ' → ' + display;
}

const NUMERIC_DISPLAY = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i;

// A compact signed delta gives the changed card a persistent magnitude cue in
// addition to its previous -> current transition text.
function numericDelta(value) {
  if (!value?.changed || value.missing) return '';
  const beforeText = String(value.previous ?? '').trim();
  const afterText = String(value.display ?? '').trim();
  if (!NUMERIC_DISPLAY.test(beforeText) || !NUMERIC_DISPLAY.test(afterText)) return '';
  const before = Number(beforeText);
  const after = Number(afterText);
  if (!Number.isFinite(before) || !Number.isFinite(after) || before === after) return '';
  const delta = after - before;
  if (!Number.isFinite(delta)) return '';
  const places = Math.max(decimalPlaces(beforeText), decimalPlaces(afterText));
  const amount = Math.abs(delta).toFixed(places).replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '');
  if (!amount || amount === '0') return '';
  return (delta > 0 ? '+' : '-') + amount;
}

function drawCondition(context, condition, box, time, label = 'CONDITION') {
  const color = condition.truth ? COLORS.mint : COLORS.coral;
  const pulse = 0.5 + 0.5 * Math.sin(time * 4.2);
  context.save();
  roundedRect(context, box.x, box.y, box.w, box.h, 7);
  context.fillStyle = alpha(color, condition.truth ? .13 : .1);
  context.fill();
  context.strokeStyle = alpha(color, condition.truth ? .5 + pulse * .12 : .42);
  context.lineWidth = 1.1;
  context.stroke();

  context.font = '750 7px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
  context.fillStyle = alpha(color, .92);
  context.fillText(label, box.x + 9, box.y + 10);
  context.font = '600 8px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
  context.fillStyle = alpha(COLORS.ink, .86);
  context.fillText(fitText(context, condition.text, box.w - 65), box.x + 9, box.y + 22);

  const badgeWidth = 42;
  const badgeX = box.x + box.w - badgeWidth - 7;
  roundedRect(context, badgeX, box.y + 7, badgeWidth, 16, 8);
  context.fillStyle = alpha(color, condition.truth ? .22 : .16);
  context.fill();
  context.strokeStyle = alpha(color, .5);
  context.lineWidth = 1;
  context.stroke();
  context.font = '750 7px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
  context.fillStyle = color;
  context.textAlign = 'center';
  context.fillText(condition.truth ? 'TRUE' : 'FALSE', badgeX + badgeWidth / 2, box.y + 17);
  context.textAlign = 'left';
  context.restore();
}

function drawOutput(context, text, box) {
  context.save();
  roundedRect(context, box.x, box.y, box.w, box.h, 6);
  context.fillStyle = alpha(COLORS.blue, .09);
  context.fill();
  context.strokeStyle = alpha(COLORS.blue, .32);
  context.lineWidth = 1;
  context.stroke();
  context.font = '750 7px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
  context.fillStyle = alpha(COLORS.blue, .9);
  context.fillText('OUTPUT', box.x + 9, box.y + box.h / 2 + 2.5);
  context.font = '600 9px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
  context.fillStyle = alpha(COLORS.ink, .88);
  context.fillText(fitText(context, text, box.w - 52), box.x + 46, box.y + box.h / 2 + 3);
  context.restore();
}

function drawTrail(context, model, width, height, padding, time) {
  const y = height - padding - 13;
  const left = padding;
  const right = width - padding;
  context.save();
  context.strokeStyle = alpha(COLORS.mint, .1);
  context.lineWidth = 1;
  context.beginPath();
  context.moveTo(left, y + 0.5);
  context.lineTo(right, y + 0.5);
  context.stroke();
  if (!model.trail.length) {
    context.font = '650 8px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
    context.fillStyle = alpha(COLORS.faint, .62);
    context.fillText('NO RUN YET', left, y - 6);
    context.restore();
    return;
  }
  const span = Math.max(1, right - left);
  model.trail.forEach((point, index) => {
    const x = left + (model.trail.length === 1 ? span / 2 : span * index / (model.trail.length - 1));
    const color = TONE_COLORS[point.tone] || COLORS.muted;
    const active = point.active;
    if (point.changed) {
      context.fillStyle = alpha(color, .12);
      context.beginPath();
      context.arc(x, y, active ? 8 : 5, 0, TAU);
      context.fill();
    }
    context.beginPath();
    context.arc(x, y, active ? 3.2 : 1.7, 0, TAU);
    context.fillStyle = alpha(color, active ? .95 : .45);
    context.fill();
    if (active) {
      const ring = 5 + Math.sin(time * 3) * 1.2;
      context.beginPath();
      context.arc(x, y, ring, 0, TAU);
      context.strokeStyle = alpha(color, .55);
      context.lineWidth = 1;
      context.stroke();
    }
  });
  context.font = '600 8px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
  context.fillStyle = alpha(COLORS.muted, .62);
  context.textAlign = 'right';
  context.fillText('STEP ' + (model.index + 1) + ' / ' + model.total, right, y - 7);
  context.textAlign = 'left';
  context.restore();
}

function drawEmpty(context, model, width, height, time, padding) {
  const centerX = width * 0.68;
  const centerY = height * 0.46;
  drawOrbit(context, centerX, centerY, Math.min(width, height) * 0.27, time, COLORS.mint);
}

function outcomeFrame(outcome, time, reduceMotion) {
  if (!outcome || outcome.started < 0) return null;
  const duration = Math.max(0.6, Number(outcome.duration) || 1.2);
  const age = reduceMotion ? duration * 0.24 : Math.max(0, time - outcome.started);
  if (!reduceMotion && age > duration) return null;
  const progress = reduceMotion ? 0.24 : clamp01(age / duration);
  return {
    progress,
    fade: reduceMotion ? 1 : 1 - smoothstep(0.62, 1, progress)
  };
}

function drawOutcomeLabel(context, text, x, y, color, bounds) {
  if (!text) return;
  context.save();
  context.font = '750 7px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
  const label = String(text).slice(0, 18);
  const labelWidth = Math.min(112, Math.ceil(context.measureText(label).width) + 12);
  const top = Math.max(5, y - 10);
  const left = Math.max(5, Math.min(bounds - labelWidth - 5, x - labelWidth / 2));
  roundedRect(context, left, top, labelWidth, 14, 7);
  context.fillStyle = alpha(color, .12);
  context.fill();
  context.strokeStyle = alpha(color, .42);
  context.lineWidth = 1;
  context.stroke();
  context.fillStyle = color;
  context.textAlign = 'center';
  context.fillText(label, left + labelWidth / 2, top + 9.5);
  context.textAlign = 'left';
  context.restore();
}

function drawPassBloom(context, anchor, outcome, time, reduceMotion, bounds) {
  const frame = outcomeFrame(outcome, time, reduceMotion);
  if (!frame || !anchor) return;
  const radius = Math.max(10, anchor.radius || 18);
  const progress = frame.progress;
  const grow = easeOutCubic(progress);
  const fade = frame.fade;
  const color = COLORS.mint;
  const milestone = Boolean(outcome.milestone);

  context.save();
  context.globalCompositeOperation = 'screen';
  const glowRadius = radius * (milestone ? 2.7 : 1.8);
  const glow = context.createRadialGradient(anchor.x, anchor.y, 0, anchor.x, anchor.y, glowRadius);
  glow.addColorStop(0, alpha(color, (milestone ? .34 : .24) * fade));
  glow.addColorStop(0.42, alpha(color, (milestone ? .12 : .08) * fade));
  glow.addColorStop(1, alpha(color, 0));
  context.fillStyle = glow;
  context.beginPath();
  context.arc(anchor.x, anchor.y, glowRadius, 0, TAU);
  context.fill();

  const rings = milestone ? 3 : 1;
  for (let index = 0; index < rings; index += 1) {
    const local = clamp01(progress * 1.1 - index * 0.12);
    const ringRadius = radius * (.5 + grow * .9 + index * .2);
    context.beginPath();
    context.arc(anchor.x, anchor.y, ringRadius, 0, TAU);
    context.strokeStyle = alpha(color, Math.max(0, (.62 - local * .38)) * fade);
    context.lineWidth = milestone ? 1.35 : 1;
    context.stroke();
  }

  context.fillStyle = alpha(color, .58 * fade);
  context.beginPath();
  context.arc(anchor.x, anchor.y, 2 + (1 - progress) * 1.5, 0, TAU);
  context.fill();

  if (milestone) {
    const sparks = 7;
    for (let index = 0; index < sparks; index += 1) {
      const angle = (index / sparks) * TAU + progress * .7;
      const distance = radius * (1.15 + grow * .9 + (index % 3) * .12);
      context.fillStyle = alpha(index % 3 === 0 ? COLORS.violet : color, .48 * fade);
      context.beginPath();
      context.arc(anchor.x + Math.cos(angle) * distance, anchor.y + Math.sin(angle) * distance, 1.2 + (index % 2) * .5, 0, TAU);
      context.fill();
    }
  }
  context.restore();

  if (milestone) {
    const label = outcome.milestone === 'recovered' ? 'BUG FIXED' : 'FIRST PASS';
    drawOutcomeLabel(context, label, anchor.x, anchor.y - radius - 5, color, bounds);
  }
}

function drawFailureLine(context, anchor, outcome, time, reduceMotion) {
  const frame = outcomeFrame(outcome, time, reduceMotion);
  if (!frame || !anchor) return;
  const progress = frame.progress;
  const fade = frame.fade;
  const color = COLORS.coral;

  if (anchor.rect) {
    const rect = anchor.rect;
    roundedRect(context, rect.x, rect.y, rect.w, rect.h, 3);
    context.fillStyle = alpha(color, .1 * fade);
    context.fill();
    context.strokeStyle = alpha(color, .38 * fade);
    context.lineWidth = 1;
    context.stroke();
    context.fillStyle = alpha(color, .9 * fade);
    context.fillRect(rect.x, rect.y, 2, rect.h);
  }

  context.save();
  const glowRadius = Math.max(20, anchor.radius || 20) * 1.9;
  const glow = context.createRadialGradient(anchor.x, anchor.y, 0, anchor.x, anchor.y, glowRadius);
  glow.addColorStop(0, alpha(color, .26 * fade));
  glow.addColorStop(.48, alpha(color, .08 * fade));
  glow.addColorStop(1, alpha(color, 0));
  context.fillStyle = glow;
  context.beginPath();
  context.arc(anchor.x, anchor.y, glowRadius, 0, TAU);
  context.fill();

  for (let index = 0; index < 2; index += 1) {
    const local = clamp01(progress * 1.15 - index * .14);
    const ringRadius = Math.max(8, anchor.radius || 20) * (.42 + local * 1.15 + index * .32);
    context.beginPath();
    context.arc(anchor.x, anchor.y, ringRadius, 0, TAU);
    context.strokeStyle = alpha(color, Math.max(0, .66 - local * .4) * fade);
    context.lineWidth = index === 0 ? 1.4 : 1;
    context.stroke();
  }
  context.restore();
}

function drawFailureValue(context, anchor, outcome, time, reduceMotion) {
  const frame = outcomeFrame(outcome, time, reduceMotion);
  if (!frame || !anchor) return;
  const progress = frame.progress;
  const fade = frame.fade;
  const color = COLORS.coral;
  const radius = Math.max(10, anchor.radius || 16);

  context.save();
  const glowRadius = radius * 2.6;
  const glow = context.createRadialGradient(anchor.x, anchor.y, 0, anchor.x, anchor.y, glowRadius);
  glow.addColorStop(0, alpha(color, .3 * fade));
  glow.addColorStop(.48, alpha(color, .09 * fade));
  glow.addColorStop(1, alpha(color, 0));
  context.fillStyle = glow;
  context.beginPath();
  context.arc(anchor.x, anchor.y, glowRadius, 0, TAU);
  context.fill();

  for (let index = 0; index < 2; index += 1) {
    const local = clamp01(progress * 1.1 - index * .16);
    const ringRadius = radius * (.55 + local * .85 + index * .35);
    context.beginPath();
    context.arc(anchor.x, anchor.y, ringRadius, 0, TAU);
    context.strokeStyle = alpha(color, Math.max(0, .72 - local * .42) * fade);
    context.lineWidth = index === 0 ? 1.5 : 1;
    context.stroke();
  }
  context.restore();
}

function drawRunOutcome(context, outcome, anchors, time, reduceMotion, bounds) {
  if (!outcomeFrame(outcome, time, reduceMotion)) return;
  if (outcome.ok) {
    drawPassBloom(context, anchors.value || anchors.line || anchors.stage, outcome, time, reduceMotion, bounds);
    return;
  }
  if (anchors.line) drawFailureLine(context, anchors.line, outcome, time, reduceMotion);
  if (anchors.value) drawFailureValue(context, anchors.value, outcome, time, reduceMotion);
  if (!anchors.line && !anchors.value && anchors.stage) drawFailureValue(context, anchors.stage, outcome, time, reduceMotion);
}

function drawScene(context, model, width, height, time, padding, full = false, motion = null, hud = false, reduceMotion = false, outcome = null) {
  drawBackdrop(context, width, height, time);
  const compact = width < 560;
  const codeWidth = compact ? 0 : full
    ? Math.min(520, Math.max(300, width * 0.38))
    : Math.min(326, Math.max(190, width * 0.31));
  const compactSourceHeight = hud && compact ? Math.min(66, Math.max(58, height * 0.22)) : 0;
  const compactSourceGap = compactSourceHeight ? 6 : 0;
  const paneTop = padding + compactSourceHeight + compactSourceGap;
  const paneHeight = height - padding * 2 - 28 - compactSourceHeight - compactSourceGap;
  let sourceAnchor = null;
  let compactChips = [];

  if (model.empty) {
    if (compactSourceHeight) {
      drawCompactSource(context, model, {x: padding, y: padding, w: width - padding * 2, h: compactSourceHeight}, time);
    }
    if (codeWidth) {
      drawCodePane(context, model, {x: padding, y: paneTop, w: codeWidth, h: paneHeight}, time);
    }
    drawEmpty(context, model, width, height, time, padding);
    return;
  }

  if (compactSourceHeight) {
    const sourceState = drawCompactSource(context, model, {x: padding, y: padding, w: width - padding * 2, h: compactSourceHeight}, time);
    sourceAnchor = sourceState?.active || null;
    compactChips = sourceState?.chips || [];
  }

  const valuesX = codeWidth ? padding + codeWidth + 14 : padding;
  const valuesWidth = width - valuesX - padding;
  const eventHeight = 30;
  const condition = model.condition || model.recentCondition;
  const conditionHeight = condition ? 30 : 0;
  const conditionGap = condition ? 6 : 0;
  const iteration = model.iteration;
  const output = model.output;
  const outputHeight = output && !iteration ? 25 : 0;
  const outputGap = outputHeight ? 6 : 0;
  const contentTop = paneTop + eventHeight + 8 + conditionHeight + conditionGap + outputHeight + outputGap;
  const contentHeight = paneHeight - eventHeight - 8 - conditionHeight - conditionGap - outputHeight - outputGap;
  const iterationHeight = iteration
    ? Math.min(full ? 138 : 118, Math.max(88, contentHeight * (model.variables.length <= 2 ? .62 : .5)))
    : 0;
  const iterationGap = iteration ? 8 : 0;
  const cardsTop = contentTop + (iteration ? iterationHeight + iterationGap : 0);
  const cardsHeight = contentHeight - (iteration ? iterationHeight + iterationGap : 0);
  const desiredColumns = valuesWidth >= (full ? 330 : 420) ? 2 : 1;
  const hiddenNames = iteration ? new Set([iteration.parent.name, iteration.item.name]) : null;
  const cardValues = hiddenNames ? model.variables.filter(value => !hiddenNames.has(value.name)) : model.variables;
  const columns = Math.min(desiredColumns, Math.max(1, cardValues.length || 1));
  const gap = 7;
  // The band under the cockpit is shorter than the full scene. A 65px row
  // threshold there collapsed a real value into the misleading "No local
  // values" note, even though the trace carried the binding.
  const minCardHeight = full ? 58 : compact ? 44 : 52;
  const rowCapacity = Math.max(0, Math.floor((cardsHeight + gap) / minCardHeight));
  const maxCards = Math.max(0, Math.min(full ? 8 : compact ? 4 : 6, rowCapacity * columns));
  const shown = cardValues.slice(0, maxCards);
  const rows = Math.max(1, Math.ceil(shown.length / columns));
  const cardHeight = Math.min(full ? 140 : 82, Math.max(minCardHeight, (cardsHeight - gap * (rows - 1)) / rows));
  const columnWidth = (valuesWidth - gap * (columns - 1)) / columns;
  const cardWidth = columns === 1 && full ? Math.min(valuesWidth, 560) : columnWidth;
  const gridWidth = columns * cardWidth + gap * (columns - 1);
  const gridLeft = valuesX + Math.max(0, (valuesWidth - gridWidth) / 2);
  const gridHeight = rows * cardHeight + gap * (rows - 1);
  const gridTop = full ? cardsTop + Math.max(0, (cardsHeight - gridHeight) * 0.5) : cardsTop;
  const cards = shown.map((value, index) => ({
    value,
    x: gridLeft + (index % columns) * (cardWidth + gap),
    y: gridTop + Math.floor(index / columns) * (cardHeight + gap),
    w: cardWidth,
    h: cardHeight
  }));

  const coreX = valuesX + valuesWidth * 0.58;
  const coreY = paneTop + paneHeight * 0.48;
  drawOrbit(context, coreX, coreY, Math.min(valuesWidth, paneHeight) * 0.44, time, TONE_COLORS[model.tone] || COLORS.mint);
  const blockWidth = iteration ? (full ? Math.min(valuesWidth, 680) : valuesWidth) : 0;
  const blockX = valuesX + Math.max(0, (valuesWidth - blockWidth) / 2);

  if (codeWidth) {
    sourceAnchor = drawCodePane(context, model, {x: padding, y: paneTop, w: codeWidth, h: paneHeight}, time)?.active || null;
    const available = Math.max(2, Math.floor((paneHeight - 38) / 16));
    let activeRow = model.code.lines.findIndex(line => line.active);
    if (model.code.lines.length > available) {
      const from = Math.max(0, Math.min(model.code.lines.length - available, activeRow - Math.floor(available / 2)));
      activeRow -= from;
    }
    const activeY = paneTop + 31 + Math.max(0, activeRow) * 16 + 7;
    const targets = iteration
      ? [{x: blockX, y: contentTop + iterationHeight / 2, changed: true}]
      : [];
    targets.push(...cards.map(card => ({x: card.x, y: card.y + card.h / 2, changed: card.value.changed})));
    for (const target of targets) {
      context.save();
      context.beginPath();
      context.moveTo(padding + codeWidth, activeY);
      context.bezierCurveTo(padding + codeWidth + 24, activeY, target.x - 18, target.y, target.x, target.y);
      context.strokeStyle = alpha(TONE_COLORS[model.tone] || COLORS.mint, target.changed ? .2 : .065);
      context.lineWidth = 1;
      context.setLineDash([2, 9]);
      context.lineDashOffset = -time * 18;
      context.stroke();
      context.restore();
    }
  }

  roundedRect(context, valuesX, paneTop, valuesWidth, eventHeight, 8);
  context.fillStyle = 'rgba(7, 20, 24, .66)';
  context.fill();
  context.strokeStyle = alpha(COLORS.mint, .09);
  context.lineWidth = 1;
  context.stroke();
  const tone = TONE_COLORS[model.tone] || COLORS.mint;
  context.fillStyle = tone;
  context.beginPath();
  context.arc(valuesX + 11, paneTop + 15, 2.6 + Math.sin(time * 3) * 0.5, 0, TAU);
  context.fill();
  context.font = '700 9px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
  context.fillStyle = COLORS.ink;
  context.fillText((model.eventLabel || 'STEP').toUpperCase(), valuesX + 20, paneTop + 18);
  context.font = '500 9px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
  context.fillStyle = alpha(COLORS.muted, .8);
  context.fillText('LINE ' + model.activeLine, valuesX + 98, paneTop + 18);
  if (valuesWidth > 260) {
    context.fillStyle = alpha(model.changed ? COLORS.mint : COLORS.muted, model.changed ? .8 : .58);
    context.textAlign = 'right';
    const more = cardValues.length > shown.length ? '+' + (cardValues.length - shown.length) + ' MORE' : '';
    const tightValues = cardValues.length > 0 && cardsHeight < minCardHeight;
    const valueSummary = tightValues ? cardValues.slice(0, 2).map(value => value.name + ' = ' + value.display).join(' · ') : '';
    const detail = valueSummary || [model.changed ? model.changed + ' CHANGED' : '', more].filter(Boolean).join(' · ');
    if (detail) context.fillText(fitText(context, detail, Math.max(80, valuesWidth - 118)), valuesX + valuesWidth - 10, paneTop + 18);
    context.textAlign = 'left';
  }

  if (condition) {
    drawCondition(context, condition, {x: valuesX, y: paneTop + eventHeight + 5, w: valuesWidth, h: conditionHeight}, time, model.condition ? 'CONDITION' : 'LAST CONDITION');
  }
  if (output && !iteration) {
    const outputY = paneTop + eventHeight + 5 + (condition ? conditionHeight + conditionGap : 0);
    drawOutput(context, output, {x: valuesX, y: outputY, w: valuesWidth, h: outputHeight});
  }

  if (iteration) {
    const previousIteration = motion?.from?.iteration || null;
    const indexChanged = JSON.stringify(previousIteration?.activeIndexes || []) !== JSON.stringify(iteration.activeIndexes || []);
    const iterationChanged = !previousIteration
      || previousIteration.parent?.display !== iteration.parent.display
      || previousIteration.item?.display !== iteration.item.display
      || indexChanged;
    const iterationMotion = motion && iterationChanged
      ? {from: previousIteration, progress: localProgress(clamp01(motion.progress), 0)}
      : null;
    drawIterationBlock(context, iteration, {x: blockX, y: contentTop, w: blockWidth, h: iterationHeight}, time, output, iterationMotion);
  } else if (!shown.length && cardValues.length && !(cardsHeight < minCardHeight)) {
    // The cockpit band can be too short for a full value card even when the
    // trace has bindings. Keep the values visible as one honest line instead
    // of claiming there are no locals.
    context.save();
    const summary = cardValues.slice(0, 3).map(value => value.name + ' = ' + value.display).join('   ·   ');
    const lineY = cardsTop + Math.max(12, Math.min(cardsHeight / 2, 20));
    context.font = '700 9px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
    context.fillStyle = alpha(COLORS.mint, .78);
    context.fillText('VALUES', valuesX + 12, lineY);
    context.font = '500 10px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
    context.fillStyle = alpha(COLORS.ink, .86);
    context.fillText(fitText(context, summary, valuesWidth - 90), valuesX + 70, lineY);
    context.restore();
  } else if (!shown.length && !cardValues.length) {
    context.save();
    context.textAlign = 'center';
    context.font = '500 10px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
    context.fillStyle = alpha(COLORS.muted, .7);
    context.fillText('No local values at this beat.', valuesX + valuesWidth / 2, cardsTop + cardsHeight / 2);
    context.restore();
  }
  const transitionProgress = motion ? clamp01(motion.progress) : 1;
  for (let cardIndex = 0; cardIndex < cards.length; cardIndex += 1) {
    const card = cards[cardIndex];
    const from = motion?.from ? valueInModel(motion.from, card.value.name) : null;
    const valueChanged = !from
      || from.kind !== card.value.kind
      || from.display !== card.value.display;
    const local = motion && valueChanged ? localProgress(transitionProgress, cardIndex) : 1;
    const value = motion && valueChanged ? morphNumber(card.value, from, local) : card.value;
    drawValueCard(context, value, card, time, motion && valueChanged ? {from, progress: local} : null);
  }
  drawTrail(context, model, width, height, padding, time);

  const lineAnchor = sourceAnchor
    ? {
      x: sourceAnchor.x + Math.max(18, sourceAnchor.w * .72),
      y: sourceAnchor.y + sourceAnchor.h / 2,
      radius: Math.max(16, Math.min(44, sourceAnchor.h * 2.6)),
      rect: sourceAnchor
    }
    : null;
  let valueAnchor = null;
  if (outcome?.valueName) {
    const card = cards.find(candidate => candidate.value.name === outcome.valueName);
    if (card) {
      valueAnchor = {
        x: card.x + card.w / 2,
        y: card.y + card.h / 2,
        radius: Math.max(10, Math.min(46, Math.min(card.w, card.h) * .42))
      };
    } else if (iteration && [iteration.parent?.name, iteration.item?.name].includes(outcome.valueName)) {
      valueAnchor = {
        x: blockX + blockWidth / 2,
        y: contentTop + iterationHeight * .62,
        radius: Math.max(14, Math.min(36, blockWidth * .12))
      };
    } else {
      const chip = compactChips.find(candidate => candidate.name === outcome.valueName);
      if (chip) valueAnchor = {x: chip.x, y: chip.y, radius: chip.radius || 9};
    }
  }
  const stageAnchor = {
    x: valuesX + valuesWidth / 2,
    y: cardsTop + cardsHeight / 2,
    radius: Math.max(18, Math.min(52, valuesWidth * .18))
  };
  drawRunOutcome(context, outcome, {line: lineAnchor, value: valueAnchor, stage: stageAnchor}, time, reduceMotion, width);
}

export function mountExecutionScene(host, options = {}) {
  if (!host) throw new Error('An execution scene needs a host element.');
  ensureStyles();
  const modal = Boolean(options.modal);
  const hud = Boolean(options.hud || options.captions);
  const listeners = new AbortController();
  const motionPreference = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  const motionIsOff = () => Boolean(motionPreference?.matches) || document.documentElement.dataset.motion === 'off';
  let reduceMotion = motionIsOff();
  const wrapper = modal ? element('div', 'xscene-overlay') : null;
  if (wrapper) {
    wrapper.hidden = true;
    document.body.append(wrapper);
  }

  const section = element('section', 'xscene' + (modal ? ' xscene--modal' : '') + (options.className ? ' ' + options.className : ''));
  section.setAttribute('aria-label', options.label || 'Live execution scene');
  const head = element('header', 'xscene-head');
  const heading = element('div', 'xscene-heading');
  heading.append(
    element('p', 'xscene-kicker', 'EXECUTION SCENE'),
    element('h3', 'xscene-title', options.title || 'The shape of this run'),
    element('p', 'xscene-subtitle', options.subtitle || 'Every value writes into the live picture.')
  );
  const stateChip = element('span', 'xscene-state', 'IDLE');
  stateChip.dataset.state = 'idle';
  heading.querySelector('.xscene-title').prepend(stateChip);
  const actions = element('div', 'xscene-actions');
  const explainButton = button('✦ Explain step', 'xscene-button', async () => {
    if (model.empty || explainButton.disabled) return;
    if (playing) stopPlayback();
    const selected = {
      source, index: model.index + 1, line: model.activeLine, event: model.eventLabel,
      codeLine: model.code.lines.find(line => line.active)?.text || '',
      values: model.variables.filter(value => !value.missing).map(({name, display, previous}) => ({name, value: display, previous})),
      output: model.output, condition: model.condition?.truth
    };
    explainButton.disabled = true;
    try {
      const {explainBrainTrace} = await import('./brain.js');
      if (destroyed) return;
      if (modal) close();
      else if (expanded) collapse();
      await explainBrainTrace(selected);
    } catch {
      if (!destroyed) live.textContent = 'The Brain could not open. Try Explain step again.';
    } finally {
      if (!destroyed) explainButton.disabled = false;
    }
  });
  const expandButton = button('⛶ Expand', 'xscene-button xscene-expand', () => toggleExpanded());
  expandButton.setAttribute('aria-expanded', 'false');
  expandButton.hidden = modal;
  const closeButton = button('Close', 'xscene-button xscene-close', () => modal ? close() : collapse());
  closeButton.hidden = !modal;
  actions.append(explainButton, expandButton, closeButton);
  head.append(heading, actions);

  const stage = element('div', 'xscene-stage');
  const canvas = document.createElement('canvas');
  canvas.className = 'xscene-canvas';
  canvas.setAttribute('role', 'img');
  canvas.tabIndex = 0;
  canvas.setAttribute('aria-label', 'No execution yet. Run the code to wake the scene.');
  const empty = element('div', 'xscene-empty');
  const emptyMark = element('span', 'xscene-empty-mark', '✦');
  const emptyTitle = element('strong', undefined, 'The scene is waiting.');
  const emptyCopy = element('p', undefined, 'Run the code, then step through what changed.');
  const traceButton = button(options.traceLabel || 'Trace a run', 'xscene-trace', () => {
    const action = options.onTrace || options.onRecord;
    if (action) action();
  });
  traceButton.hidden = !(options.onTrace || options.onRecord);
  empty.append(emptyMark, emptyTitle, emptyCopy, traceButton);
  const cornerTop = element('span', 'xscene-corner xscene-corner-top', 'LIVE / COMPOSITE');
  const cornerBottom = element('span', 'xscene-corner xscene-corner-bottom', '↳ values write straight into the scene');
  stage.append(canvas, empty, cornerTop, cornerBottom);

  const changeWrap = element('div', 'xscene-value-change');
  changeWrap.hidden = true;
  const changeKind = element('span', 'xscene-change-kind');
  changeKind.hidden = true;
  const changeText = element('p', 'xscene-value-change-text');
  changeWrap.append(changeKind, changeText);

  const foot = element('footer', 'xscene-foot');
  const caption = options.captions ? element('p', 'xscene-caption') : null;
  if (caption) section.classList.add('has-caption');
  const transport = element('div', 'xscene-transport');
  const restartButton = button('↺', 'xscene-icon', () => seek(0));
  restartButton.setAttribute('aria-label', 'Restart trace');
  restartButton.title = 'Restart trace';
  const previousButton = button('←', 'xscene-icon', () => seek(index - 1));
  previousButton.setAttribute('aria-label', 'Previous execution step');
  const playButton = button('▶', 'xscene-play', () => togglePlay());
  playButton.setAttribute('aria-label', 'Play execution');
  const nextButton = button('→', 'xscene-icon', () => seek(index + 1));
  nextButton.setAttribute('aria-label', 'Next execution step');
  transport.append(restartButton, previousButton, playButton, nextButton);
  const range = document.createElement('input');
  range.type = 'range';
  range.min = '0';
  range.max = '0';
  range.value = '0';
  range.className = 'xscene-range';
  range.setAttribute('aria-label', 'Execution step');
  range.oninput = () => seek(Number(range.value));
  const speed = element('select', 'xscene-select');
  speed.setAttribute('aria-label', 'Playback speed');
  for (const value of [0.5, 1, 1.5, 2]) speed.add(new Option(value + '×', String(value), value === 1, value === 1));
  speed.onchange = () => startPlaybackTimer();
  const meta = element('div', 'xscene-meta');
  const stepLabel = element('span', 'xscene-step', 'Step 0 / 0');
  const lineLabel = element('span', 'xscene-line', 'Waiting for a run');
  meta.append(stepLabel, lineLabel);
  if (caption) foot.append(caption);
  foot.append(transport, range, speed, meta);
  const inspector = element('details', 'xscene-inspector');
  const inspectTitle = element('summary', '', '◇ Inspect this step');
  const inspectorBody = element('div', 'xscene-inspector-body');
  const jumpLabel = element('label', 'xscene-jump', 'Jump to event');
  const jump = element('select', 'xscene-select');
  jumpLabel.append(jump);
  const evidence = element('div', 'xscene-evidence');
  inspectorBody.append(jumpLabel, evidence);
  const pair = element('span', 'xscene-pair');
  const sourceCell = element('code', 'xscene-source-cell');
  const valueCell = element('code', 'xscene-value-cell');
  pair.append(sourceCell, valueCell);
  inspectTitle.append(pair);
  inspector.append(inspectTitle, inspectorBody);
  inspector.ontoggle = () => { if (inspector.open) renderEvidence(); };
  jump.onchange = () => { if (jump.value) seek(Number(jump.value)); };
  const live = element('p', 'sr-only');
  live.setAttribute('aria-live', 'polite');
  section.append(head, stage, changeWrap, foot, inspector, live);
  (wrapper || host).append(section);

  const context = canvas.getContext('2d');
  if (!context) throw new Error('This browser cannot draw the execution scene.');
  let steps = Array.isArray(options.steps) ? options.steps : [];
  let source = String(options.source || '');
  let index = 0;
  let currentStepEvents = null;
  let model = buildSceneModel({source, steps, index, stepEvents: currentStepEvents});
  let motion = null;
  let outcome = null;
  let outcomeTimer = 0;
  let pending = false;
  let pendingMessage = '';
  let emptyMessage = '';
  let playing = false;
  let playbackTimer = 0;
  let width = 0;
  let height = 0;
  let dpr = 1;
  let time = 0;
  let last = 0;
  let lastPaint = 0;
  let frame = 0;
  let expanded = false;
  let destroyed = false;
  let lastFocus = null;
  let observer = null;
  let intersectionObserver = null;
  let visible = true;

  function chooseInitialIndex(list) {
    if (!list.length) return 0;
    let next = list.length - 1;
    while (next > 0 && list[next].event === 'end') next--;
    return next;
  }

  function renderEvidence() {
    if (model.empty) return;
    const current = model.code.lines.find(line => line.active);
    const step = model.step || {};
    const recordedStack = Array.isArray(step.stack) ? step.stack
      : Array.isArray(step.callStack) ? step.callStack
        : Array.isArray(step.snapshot?.stack) ? step.snapshot.stack : null;
    const recordedOutput = Object.prototype.hasOwnProperty.call(step, 'outputDelta')
      ? step.outputDelta : (model.output ? model.output : null);
    const inspect = buildTraceInspect({
      activeLine: model.activeLine,
      codeLine: current?.text || '',
      eventLabel: model.eventLabel,
      variables: model.variables
    }, {
      previousStep: model.previous || null,
      previousVariables: model.previousVariables || [],
      hasPrevious: Boolean(model.previous),
      stack: recordedStack,
      output: recordedOutput
    });
    const code = element('code', 'xscene-evidence-code', inspect.codeLine || current?.text || '');
    const entries = [element('p', 'xscene-evidence-line', `Line ${inspect.activeLine} · ${inspect.event}`), code];
    const previous = element('p', 'xscene-evidence-previous' + (inspect.previous.available && inspect.previous.hasValue ? '' : ' is-unavailable'), 'Previous value · ' + inspect.previous.message);
    previous.dataset.inspectField = 'previous';
    entries.push(previous);
    const values = inspect.values.filter(value => !value.missing);
    if (values.length) {
      const list = element('dl', 'xscene-evidence-values');
      for (const value of values) {
        const display = value.changed && value.previousAvailable ? `${value.previous} → ${value.value}` : value.value;
        const detail = element('dd', value.changed ? 'is-changed' : '', display);
        list.append(element('dt', '', value.name), detail);
      }
      entries.push(list);
    } else {
      entries.push(element('p', 'xscene-evidence-empty', 'No values were recorded at this step.'));
    }
    const stack = element('p', 'xscene-evidence-stack' + (inspect.stack.available ? '' : ' is-unavailable'), 'Call stack · ' + inspect.stack.message);
    stack.dataset.inspectField = 'stack';
    entries.push(stack);
    const output = element('p', 'xscene-evidence-output' + (inspect.output.available ? '' : ' is-unavailable'), 'Output · ' + inspect.output.message);
    output.dataset.inspectField = 'output';
    entries.push(output);
    evidence.replaceChildren(...entries);
  }

  function syncUI() {
    const emptyState = model.empty;
    stateChip.textContent = emptyState ? (pending ? 'TRACING' : 'IDLE') : 'LIVE';
    stateChip.dataset.state = emptyState ? (pending ? 'pending' : 'idle') : 'live';
    section.dataset.state = emptyState ? (pending ? 'pending' : 'idle') : 'live';
    section.dataset.traceId = model.traceId || '';
    section.dataset.stepEvent = model.currentStepEvent?.id || '';
    empty.hidden = !emptyState;
    if (emptyState) {
      emptyTitle.textContent = pending ? 'Tracing this run…' : 'The scene is waiting.';
      emptyCopy.textContent = pendingMessage || emptyMessage || 'Run the code, then step through what changed.';
    }
    traceButton.hidden = !(options.onTrace || options.onRecord);
    const max = Math.max(0, model.total - 1);
    range.max = String(max);
    range.value = String(model.index);
    range.setAttribute('aria-valuetext', emptyState ? 'No steps captured' : `Step ${model.index + 1} of ${model.total}, line ${model.activeLine}`);
    range.disabled = emptyState;
    speed.disabled = emptyState;
    restartButton.disabled = emptyState || (model.index === 0 && !playing);
    previousButton.disabled = emptyState || model.index <= 0;
    nextButton.disabled = emptyState || model.index >= max;
    playButton.disabled = emptyState;
    playButton.textContent = playing ? '❚❚' : '▶';
    playButton.setAttribute('aria-label', playing ? 'Pause execution' : 'Play execution');
    stepLabel.textContent = emptyState ? 'Step 0 / 0' : 'Step ' + (model.index + 1) + ' / ' + model.total;
    lineLabel.textContent = emptyState ? 'Waiting for a run' : 'Line ' + model.activeLine + ' · ' + model.eventLabel;
    inspector.hidden = emptyState;
    const active = model.code?.lines?.find(line => line.active);
    pair.hidden = emptyState || !active?.text;
    if (!pair.hidden) {
      const value = model.variables.find(v => v.changed && !v.missing);
      sourceCell.textContent = active.text.trim();
      valueCell.textContent = value ? value.name + ' ' + (value.previous ? value.previous + ' → ' : '= ') + value.display
        : model.output || model.eventLabel;
    }
    explainButton.hidden = emptyState;
    jump.value = String(model.index);
    if (!jump.value) jump.value = '';
    if (inspector.open) renderEvidence();
    const summary = pending ? pendingMessage || 'Tracing this run.' : sceneSummary(model);
    canvas.setAttribute('aria-label', summary);
    if (live.textContent !== summary) live.textContent = summary;
    if (caption) {
      const text = emptyState
        ? (pending ? pendingMessage || 'Tracing this run…' : emptyMessage || 'Run the code to see each step.')
        : sceneCaption(model);
      if (caption.textContent !== text) caption.textContent = text;
      caption.title = text;
    }
    const explanation = emptyState ? null : model.valueExplanation;
    const changeCopy = explanation?.text || '';
    const kindLabel = changeCopy ? (CHANGE_KIND_LABELS[explanation?.kind] || '') : '';
    if (changeKind.textContent !== kindLabel) changeKind.textContent = kindLabel;
    changeKind.hidden = !kindLabel;
    if (changeText.textContent !== changeCopy) changeText.textContent = changeCopy;
    changeWrap.hidden = !changeCopy;
    if (explanation?.kind) changeWrap.dataset.kind = explanation.kind;
    else delete changeWrap.dataset.kind;
    if (explanation?.accessibleText) changeWrap.setAttribute('aria-label', explanation.accessibleText);
    else changeWrap.removeAttribute('aria-label');
  }

  function measure() {
    if (destroyed) return;
    const box = canvas.getBoundingClientRect();
    const nextWidth = Math.max(1, Math.round(box.width));
    const nextHeight = Math.max(1, Math.round(box.height));
    const nextDpr = Math.min(2, Math.max(1, globalThis.devicePixelRatio || 1));
    if (nextWidth === width && nextHeight === height && nextDpr === dpr) return;
    width = nextWidth;
    height = nextHeight;
    dpr = nextDpr;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
    paint();
  }

  function resetOutcome() {
    outcome = null;
    if (outcomeTimer) clearTimeout(outcomeTimer);
    outcomeTimer = 0;
    delete section.dataset.outcome;
    delete section.dataset.milestone;
    delete section.dataset.outcomeLine;
    delete section.dataset.outcomeValue;
  }

  function paint() {
    if (destroyed || width < 2 || height < 2) return;
    if (outcome && outcome.started >= 0 && !reduceMotion && time - outcome.started > outcome.duration) resetOutcome();
    context.clearRect(0, 0, width, height);
    const transition = motion
      ? {from: motion.from, progress: clamp01((time - motion.start) / motion.duration)}
      : null;
    drawScene(context, model, width, height, time, Math.max(10, Math.min(18, width * 0.025)), expanded || modal, transition, hud, reduceMotion, outcome);
    if (transition && transition.progress >= 1) motion = null;
  }

  function loop(now) {
    if (destroyed) return;
    if (!last) last = now;
    const active = Boolean(motion || outcome || playing);
    if (!active && now - lastPaint < 1000 / 30) {
      frame = requestAnimationFrame(loop);
      return;
    }
    time += Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    lastPaint = now;
    paint();
    frame = requestAnimationFrame(loop);
  }

  function startAnimation() {
    if (reduceMotion || destroyed || frame || document.hidden || !visible) return;
    last = 0;
    frame = requestAnimationFrame(loop);
  }

  function stopAnimation() {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    last = 0;
  }

  function clearPlaybackTimer() {
    if (!playbackTimer) return;
    clearInterval(playbackTimer);
    playbackTimer = 0;
  }

  function startPlaybackTimer() {
    clearPlaybackTimer();
    if (!playing || destroyed || document.hidden) return;
    if (modal ? wrapper.hidden : !visible) return;
    playbackTimer = setInterval(() => {
      if (!steps.length || index >= steps.length - 1) {
        stopPlayback();
        syncUI();
        return;
      }
      setIndex(index + 1);
    }, 760 / Number(speed.value || 1));
  }

  function beginMotion(fromModel, toModel) {
    if (reduceMotion || !fromModel || fromModel.empty || !toModel || toModel.empty || fromModel.index === toModel.index) {
      motion = null;
      return;
    }
    motion = {from: fromModel, start: time, duration: MOTION.duration};
  }

  function beginOutcome() {
    if (!outcome || outcome.started >= 0) return;
    outcome.started = time;
    section.dataset.outcome = outcome.ok ? 'pass' : 'fail';
    section.dataset.milestone = outcome.milestone || '';
    section.dataset.outcomeLine = outcome.line === null ? '' : String(outcome.line);
    section.dataset.outcomeValue = outcome.valueName || '';
    const started = outcome.started;
    outcomeTimer = setTimeout(() => {
      if (destroyed || !outcome || outcome.started !== started) return;
      resetOutcome();
      paint();
    }, outcome.duration * 1000 + 80);
    if (!reduceMotion) startAnimation();
  }

  function setOutcome(next) {
    if (!next || !steps.length) {
      resetOutcome();
      paint();
      return;
    }
    resetOutcome();
    const target = Math.max(0, Math.min(steps.length - 1, Number.isInteger(next.target) ? next.target : chooseInitialIndex(steps)));
    const milestone = next.milestone === 'first-pass' || next.milestone === 'recovered' ? next.milestone : '';
    outcome = {
      ok: Boolean(next.ok),
      line: Number.isInteger(next.line) ? next.line : null,
      valueName: typeof next.valueName === 'string' ? next.valueName : '',
      error: String(next.error || '').slice(0, 180),
      milestone,
      target,
      started: -1,
      duration: next.ok ? (milestone ? 1.8 : 1.05) : 1.3
    };
    if (index >= target) beginOutcome();
    paint();
  }

  function rebuild(previousModel = null) {
    model = buildSceneModel({source, steps, index, stepEvents: currentStepEvents});
    if (previousModel) beginMotion(previousModel, model);
    else motion = null;
    syncUI();
    measure();
    paint();
  }

  function notify() {
    if (typeof options.onSelect === 'function') options.onSelect(model.index, model.step);
  }

  function setIndex(next, silent = false) {
    const list = steps;
    if (!list.length) return;
    const target = Math.max(0, Math.min(list.length - 1, Math.floor(Number(next) || 0)));
    if (target === index && model.total === list.length) {
      syncUI();
      return;
    }
    const previousModel = model;
    index = target;
    if (outcome && outcome.started < 0 && target >= outcome.target) beginOutcome();
    rebuild(previousModel);
    if (!silent) notify();
  }

  function syncIndex(next) {
    setIndex(next, true);
  }

  function seek(target) {
    if (playing) stopPlayback();
    setIndex(target);
  }

  function setSteps(nextSteps, nextSource = source, nextIndex = null, nextStepEvents = null) {
    stopPlayback();
    resetOutcome();
    steps = Array.isArray(nextSteps) ? nextSteps.filter(step => step && typeof step === 'object') : [];
    const landmarks = steps.flatMap((step, position) => {
      if (!step.event || ['start', 'line', 'end'].includes(step.event)) return [];
      const label = `${position + 1} · ${eventLabel(step.event)}` + (step.line ? ` · line ${step.line}` : '');
      return [new Option(label, String(position))];
    });
    jump.replaceChildren(new Option('Choose an observed event', ''), ...landmarks);
    jumpLabel.hidden = !landmarks.length;
    source = String(nextSource || '');
    currentStepEvents = Array.isArray(nextStepEvents) ? nextStepEvents : null;
    pending = false;
    pendingMessage = '';
    emptyMessage = '';
    motion = null;
    index = nextIndex === null || nextIndex === undefined ? chooseInitialIndex(steps) : Math.max(0, Math.min(Math.max(0, steps.length - 1), Math.floor(Number(nextIndex) || 0)));
    rebuild();
  }

  function setTrace(trace, {autoplay = false, startAt = null} = {}) {
    if (!trace || !Array.isArray(trace.steps) || !trace.steps.length) {
      clear('Run the code to wake the scene.');
      return;
    }
    const events = createStepEvents({source: trace.source || source, language: trace.language || '', trace}).events;
    setSteps(trace.steps, trace.source || source, startAt, events);
    if (autoplay) play({restart: true});
  }

  function clear(message = 'Run the code to wake the scene.', nextSource = source) {
    stopPlayback();
    resetOutcome();
    steps = [];
    source = String(nextSource || '');
    index = 0;
    currentStepEvents = null;
    pending = false;
    pendingMessage = '';
    emptyMessage = message;
    motion = null;
    model = buildSceneModel({source, steps: [], index: 0});
    syncUI();
    measure();
    paint();
  }

  function setPending(message = 'Tracing this run…', nextSource = source) {
    stopPlayback();
    resetOutcome();
    steps = [];
    source = String(nextSource || '');
    index = 0;
    currentStepEvents = null;
    pending = true;
    pendingMessage = message;
    emptyMessage = '';
    motion = null;
    model = buildSceneModel({source, steps: [], index: 0});
    syncUI();
    measure();
    paint();
  }

  function setEmptyMessage(message) {
    emptyMessage = message || '';
    if (model.empty && !pending) {
      emptyCopy.textContent = emptyMessage || 'Run the code, then step through what changed.';
    }
  }

  function play({restart = false} = {}) {
    if (!steps.length) return;
    if (playing) return;
    if (restart || index >= steps.length - 1) setIndex(0);
    playing = true;
    syncUI();
    startPlaybackTimer();
  }

  function togglePlay() {
    if (playing) {
      stopPlayback();
      syncUI();
      return;
    }
    play();
  }

  function stopPlayback() {
    playing = false;
    clearPlaybackTimer();
    syncUI();
  }

  function onKeydown(event) {
    if (event.key !== 'Escape') return;
    if (modal) close();
    else if (expanded) collapse();
  }

  function open() {
    if (!modal) return;
    lastFocus = document.activeElement;
    wrapper.hidden = false;
    document.body.classList.add('xscene-modal-open');
    document.addEventListener('keydown', onKeydown);
    measure();
    startAnimation();
    startPlaybackTimer();
    requestAnimationFrame(() => {
      measure();
      playButton.focus();
    });
  }

  function close() {
    if (!modal) return;
    wrapper.hidden = true;
    document.body.classList.remove('xscene-modal-open');
    stopAnimation();
    clearPlaybackTimer();
    document.removeEventListener('keydown', onKeydown);
    if (lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus({preventScroll: true});
  }

  function expand() {
    if (modal || expanded) return;
    expanded = true;
    lastFocus = document.activeElement;
    section.classList.add('is-expanded');
    closeButton.hidden = true;
    expandButton.textContent = '↙ Shrink';
    expandButton.setAttribute('aria-expanded', 'true');
    document.body.classList.add('xscene-expanded');
    document.addEventListener('keydown', onKeydown);
    measure();
    requestAnimationFrame(() => {
      measure();
      expandButton.focus();
    });
  }

  function collapse() {
    if (!expanded) return;
    expanded = false;
    section.classList.remove('is-expanded');
    document.body.classList.remove('xscene-expanded');
    closeButton.hidden = true;
    expandButton.textContent = '⛶ Expand';
    expandButton.setAttribute('aria-expanded', 'false');
    document.removeEventListener('keydown', onKeydown);
    measure();
    requestAnimationFrame(measure);
    if (lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus({preventScroll: true});
  }

  function toggleExpanded() {
    if (expanded) collapse();
    else expand();
  }

  function destroy() {
    destroyed = true;
    stopPlayback();
    resetOutcome();
    stopAnimation();
    document.removeEventListener('keydown', onKeydown);
    document.body.classList.remove('xscene-expanded', 'xscene-modal-open');
    listeners.abort();
    observer?.disconnect();
    intersectionObserver?.disconnect();
    motionAttributeObserver?.disconnect();
    wrapper?.remove();
    if (!modal) section.remove();
  }

  section.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      onKeydown(event);
      return;
    }
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    const target = event.target;
    if (target instanceof Element && target.closest('input, select, textarea, button, a, summary, [contenteditable="true"]')) return;
    if (model.empty) return;
    event.preventDefault();
    seek(index + (event.key === 'ArrowRight' ? 1 : -1));
  }, {signal: listeners.signal});

  if (typeof ResizeObserver === 'function') {
    observer = new ResizeObserver(measure);
    observer.observe(canvas);
  }
  globalThis.addEventListener?.('resize', measure, {signal: listeners.signal});
  const syncMotionPreference = () => {
    const next = motionIsOff();
    if (next === reduceMotion) return;
    reduceMotion = next;
    if (reduceMotion) {
      motion = null;
      stopAnimation();
      paint();
    } else {
      startAnimation();
    }
  };
  motionPreference?.addEventListener?.('change', syncMotionPreference, {signal: listeners.signal});
  const motionAttributeObserver = typeof MutationObserver === 'function'
    ? new MutationObserver(syncMotionPreference)
    : null;
  motionAttributeObserver?.observe(document.documentElement, {attributes: true, attributeFilter: ['data-motion']});
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      stopAnimation();
      clearPlaybackTimer();
      return;
    }
    measure();
    if (!modal && visible) startAnimation();
    else if (modal && !wrapper.hidden) startAnimation();
    startPlaybackTimer();
  }, {signal: listeners.signal});

  if (!modal && typeof IntersectionObserver === 'function') {
    intersectionObserver = new IntersectionObserver(entries => {
      const entry = entries[entries.length - 1];
      visible = Boolean(entry?.isIntersecting);
      if (visible) {
        startAnimation();
        startPlaybackTimer();
      } else {
        stopAnimation();
        clearPlaybackTimer();
      }
    }, {threshold: 0});
    intersectionObserver.observe(section);
  }

  setSteps(steps, source);
  globalThis.requestAnimationFrame?.(() => { measure(); paint(); });
  if (!modal && visible) startAnimation();

  return {
    element: section,
    open,
    close,
    expand,
    collapse,
    setSteps,
    setTrace,
    play,
    setIndex,
    syncIndex,
    setPending,
    setOutcome,
    clear,
    setEmptyMessage,
    refresh: rebuild,
    get stepEvents() {
      return model.stepEvents || [];
    },
    get valueExplanation() {
      return model.valueExplanation || null;
    },
    isOpen: () => modal && !wrapper.hidden,
    isExpanded: () => expanded,
    destroy
  };
}
