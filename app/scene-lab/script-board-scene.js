// Live canvas renderer for Script Board.
//
// Every component on the board paints into the same scene. The renderer is
// deliberately dependency-free and reads serialized values on every frame, so
// inspector edits appear without recreating the scene or the animation clock.

import {scriptById} from './script-board-model.js';

const TAU = Math.PI * 2;

function number(value, fallback = 0) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function clamp(value, minimum, maximum) {
  return Math.min(maximum, Math.max(minimum, number(value, minimum)));
}

function seedFor(text) {
  let hash = 2166136261;
  for (const character of String(text || 'scene')) {
    hash ^= character.charCodeAt(0);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function random(seed) {
  let value = (seed + 0x6d2b79f5) >>> 0;
  value = Math.imul(value ^ (value >>> 15), value | 1);
  value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
  return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
}

function hashAt(seed, index, salt = 0) {
  return random(seed ^ Math.imul(index + 1, 374761393) ^ Math.imul(salt + 1, 668265263));
}

function rgb(hex, fallback = [139, 255, 218]) {
  const match = /^#([0-9a-f]{6})$/i.exec(String(hex || ''));
  if (!match) return fallback;
  return [0, 2, 4].map(offset => parseInt(match[1].slice(offset, offset + 2), 16));
}

function alpha(hex, opacity, fallback) {
  const [red, green, blue] = rgb(hex, fallback);
  return `rgba(${red}, ${green}, ${blue}, ${clamp(opacity, 0, 1)})`;
}

function mix(hex, amount = 0.35) {
  const [red, green, blue] = rgb(hex);
  return `rgb(${Math.round(red + (255 - red) * amount)}, ${Math.round(green + (255 - green) * amount)}, ${Math.round(blue + (255 - blue) * amount)})`;
}

function activeComponents(components) {
  return (Array.isArray(components) ? components : []).filter(component => component && component.enabled !== false && scriptById(component.scriptId));
}

function valuesOf(component) {
  return component?.values || {};
}

function drawDefaultBackdrop(ctx, width, height, time) {
  const wash = ctx.createLinearGradient(0, 0, width, height);
  wash.addColorStop(0, '#0c1220');
  wash.addColorStop(0.52, '#080d16');
  wash.addColorStop(1, '#0b1720');
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, width, height);
  const glow = ctx.createRadialGradient(width * 0.5, height * 0.5, 0, width * 0.5, height * 0.5, Math.max(width, height) * 0.56);
  glow.addColorStop(0, 'rgba(102, 143, 190, .13)');
  glow.addColorStop(0.5, 'rgba(81, 106, 153, .04)');
  glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);
  drawGrid(ctx, width, height, 'rgba(154, 193, 198, .06)', 0);
  const vignette = ctx.createRadialGradient(width / 2, height / 2, Math.min(width, height) * 0.24, width / 2, height / 2, Math.max(width, height) * 0.68);
  vignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
  vignette.addColorStop(1, 'rgba(0, 0, 0, .42)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, width, height);
}

function drawGrid(ctx, width, height, color, offset) {
  const step = 42;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = -((offset % step) + step); x < width + step; x += step) {
    ctx.moveTo(x + 0.5, 0);
    ctx.lineTo(x + 0.5, height);
  }
  for (let y = -((offset % step) + step); y < height + step; y += step) {
    ctx.moveTo(0, y + 0.5);
    ctx.lineTo(width, y + 0.5);
  }
  ctx.stroke();
  ctx.restore();
}

function drawBackdrop(ctx, component, width, height, time) {
  const values = valuesOf(component);
  const hue = number(values.hue, 226);
  const wash = ctx.createLinearGradient(0, 0, width, height);
  wash.addColorStop(0, `hsl(${hue} 48% 9%)`);
  wash.addColorStop(0.52, `hsl(${(hue + 6) % 360} 40% 6%)`);
  wash.addColorStop(1, `hsl(${(hue + 42) % 360} 38% 10%)`);
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, width, height);

  const glowAmount = clamp(values.glow, 0, 100) / 100;
  if (glowAmount > 0) {
    const glow = ctx.createRadialGradient(width * 0.5, height * 0.47, 0, width * 0.5, height * 0.47, Math.max(width, height) * 0.54);
    glow.addColorStop(0, `hsla(${(hue + 30) % 360} 62% 66% / ${0.1 + glowAmount * 0.16})`);
    glow.addColorStop(0.48, `hsla(${(hue + 52) % 360} 58% 56% / ${glowAmount * 0.045})`);
    glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, width, height);
  }

  const stars = Math.round(clamp(values.stars, 0, 160));
  const seed = seedFor(component.id);
  for (let index = 0; index < stars; index++) {
    const x = hashAt(seed, index, 1) * width;
    const y = hashAt(seed, index, 2) * height;
    const radius = 0.35 + hashAt(seed, index, 3) * 1.25;
    const twinkle = 0.35 + 0.65 * Math.abs(Math.sin(time * (0.35 + hashAt(seed, index, 4) * 0.9) + hashAt(seed, index, 5) * TAU));
    ctx.fillStyle = alpha('#d6e8ff', 0.12 + twinkle * 0.55);
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, TAU);
    ctx.fill();
  }

  if (values.grid) drawGrid(ctx, width, height, alpha('#8bffda', 0.075), time * 5.5);

  if (values.vignette) {
    const vignette = ctx.createRadialGradient(width / 2, height / 2, Math.min(width, height) * 0.24, width / 2, height / 2, Math.max(width, height) * 0.7);
    vignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vignette.addColorStop(1, 'rgba(0, 0, 0, .52)');
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, width, height);
  }
}

function drawOrbit(ctx, component, width, height, time, selected) {
  const values = valuesOf(component);
  const centerX = width * 0.5;
  const centerY = height * 0.47;
  const radius = clamp(values.radius, 40, 340);
  const squash = clamp(values.squash, 20, 100) / 100;
  const speed = clamp(values.speed, 0.1, 3);
  const size = clamp(values.size, 2, 22);
  const direction = values.direction === 'ccw' ? -1 : 1;
  const seed = seedFor(component.id);
  const angle = (time * speed + hashAt(seed, 0, 9) * TAU) * direction;
  const bodyX = centerX + Math.cos(angle) * radius;
  const bodyY = centerY + Math.sin(angle) * radius * squash;

  ctx.save();
  ctx.strokeStyle = alpha(component.values.color, selected ? 0.28 : 0.11);
  ctx.lineWidth = selected ? 1.5 : 1;
  ctx.setLineDash(selected ? [4, 6] : []);
  ctx.beginPath();
  ctx.ellipse(centerX, centerY, radius, radius * squash, 0, 0, TAU);
  ctx.stroke();
  ctx.setLineDash([]);

  if (values.trail) {
    ctx.beginPath();
    const tail = Math.max(0.35, 0.78 / speed);
    for (let step = 0; step <= 24; step++) {
      const fraction = step / 24;
      const trailAngle = angle - tail * fraction * direction;
      const x = centerX + Math.cos(trailAngle) * radius;
      const y = centerY + Math.sin(trailAngle) * radius * squash;
      if (step === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = alpha(values.color, 0.32);
    ctx.lineWidth = Math.max(1, size * 0.34);
    ctx.lineCap = 'round';
    ctx.shadowColor = values.color;
    ctx.shadowBlur = size * 1.5;
    ctx.stroke();
    ctx.shadowBlur = 0;
  }

  if (selected) {
    ctx.beginPath();
    ctx.arc(bodyX, bodyY, size + 7, 0, TAU);
    ctx.strokeStyle = alpha(values.color, 0.52);
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 4]);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  const halo = ctx.createRadialGradient(bodyX, bodyY, 0, bodyX, bodyY, size * 5.5);
  halo.addColorStop(0, alpha(values.color, 0.36));
  halo.addColorStop(0.5, alpha(values.color, 0.09));
  halo.addColorStop(1, alpha(values.color, 0));
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(bodyX, bodyY, size * 5.5, 0, TAU);
  ctx.fill();

  const core = ctx.createRadialGradient(bodyX - size * 0.28, bodyY - size * 0.28, 0, bodyX, bodyY, size);
  core.addColorStop(0, '#ffffff');
  core.addColorStop(0.26, mix(values.color, 0.68));
  core.addColorStop(1, values.color);
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(bodyX, bodyY, size, 0, TAU);
  ctx.fill();
  ctx.restore();
}

function drawPulse(ctx, component, width, height, time, selected) {
  const values = valuesOf(component);
  const centerX = width * 0.5;
  const centerY = height * 0.47;
  const bpm = clamp(values.bpm, 20, 180);
  const reach = clamp(values.reach, 40, 340);
  const rings = Math.round(clamp(values.rings, 1, 5));
  const thickness = clamp(values.thickness, 1, 12);
  const color = values.color;
  const selectedBoost = selected ? 0.18 : 0;
  ctx.save();

  if (values.style === 'halo') {
    const breath = 0.5 + 0.5 * Math.sin(time * (bpm / 60) * TAU);
    const halo = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, reach * (0.36 + breath * 0.1));
    halo.addColorStop(0, alpha(color, 0.17 + breath * 0.08 + selectedBoost * 0.4));
    halo.addColorStop(0.55, alpha(color, 0.055 + selectedBoost * 0.1));
    halo.addColorStop(1, alpha(color, 0));
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(centerX, centerY, reach * 0.6, 0, TAU);
    ctx.fill();
  }

  for (let index = 0; index < rings; index++) {
    const offset = index / rings;
    const phase = ((time * bpm / 60) + offset) % 1;
    const radius = 8 + phase * reach;
    const opacity = Math.pow(1 - phase, 1.7) * (values.style === 'halo' ? 0.32 : 0.52) + selectedBoost * 0.1;
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius, 0, TAU);
    ctx.strokeStyle = alpha(color, opacity);
    ctx.lineWidth = Math.max(0.6, thickness * (1 - phase * 0.4));
    ctx.shadowColor = color;
    ctx.shadowBlur = selected ? 8 : 3;
    ctx.stroke();
    ctx.shadowBlur = 0;
  }

  const core = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, selected ? 12 : 8);
  core.addColorStop(0, alpha('#ffffff', 0.9));
  core.addColorStop(0.3, alpha(color, 0.72));
  core.addColorStop(1, alpha(color, 0));
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(centerX, centerY, selected ? 12 : 8, 0, TAU);
  ctx.fill();
  ctx.restore();
}

function drawParticles(ctx, component, width, height, time, selected) {
  const values = valuesOf(component);
  const count = Math.round(clamp(values.count, 12, 240));
  const speed = clamp(values.speed, 0.1, 2.5);
  const spread = clamp(values.spread, 20, 400);
  const size = clamp(values.size, 1, 8);
  const gravity = clamp(values.gravity, -1.5, 1.5);
  const centerX = width * 0.5;
  const centerY = height * 0.47;
  const seed = seedFor(component.id);
  const shape = values.shape;
  ctx.save();
  ctx.fillStyle = values.color;
  ctx.shadowColor = values.color;
  ctx.shadowBlur = selected ? 7 : size > 3 ? 4 : 0;

  for (let index = 0; index < count; index++) {
    const a = hashAt(seed, index, 1);
    const b = hashAt(seed, index, 2);
    const c = hashAt(seed, index, 3);
    let x;
    let y;
    if (shape === 'rain') {
      x = a * width;
      y = (b * height + time * speed * (38 + c * 50) + gravity * time * 24) % height;
    } else if (shape === 'burst') {
      const angle = a * TAU;
      const distance = ((time * speed * (42 + c * 36) + b * spread) % spread);
      x = centerX + Math.cos(angle) * distance;
      y = centerY + Math.sin(angle) * distance * 0.72 + gravity * time * 8;
    } else {
      x = (a * width + Math.cos(time * speed * 0.22 + index * 0.7) * spread * 0.16 + width) % width;
      y = (b * height + Math.sin(time * speed * 0.25 + index * 0.4) * spread * 0.09 + gravity * 9 + height) % height;
    }
    const flicker = 0.45 + 0.55 * Math.abs(Math.sin(time * (0.65 + c) + index));
    ctx.globalAlpha = 0.18 + flicker * 0.55;
    ctx.beginPath();
    ctx.arc(x, y, size * (0.55 + c * 0.7), 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

function drawWave(ctx, component, width, height, time, selected) {
  const values = valuesOf(component);
  const amplitude = clamp(values.amplitude, 0, 70);
  const frequency = clamp(values.frequency, 1, 8);
  const speed = clamp(values.speed, 0.1, 4);
  const lines = Math.round(clamp(values.lines, 1, 7));
  const color = values.color;
  ctx.save();
  for (let line = 0; line < lines; line++) {
    const baseY = height * (line + 1) / (lines + 1);
    const phase = time * speed + line * 0.9;
    ctx.beginPath();
    for (let x = -8; x <= width + 8; x += 8) {
      const wave = Math.sin(x / width * TAU * frequency + phase) * amplitude;
      const y = baseY + wave + (values.mirror ? Math.sin(x / width * TAU * (frequency * 0.5) - phase * 0.65) * amplitude * 0.32 : 0);
      if (x === -8) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = alpha(color, selected ? 0.46 : 0.26);
    ctx.lineWidth = selected ? 2.2 : 1.25;
    ctx.shadowColor = color;
    ctx.shadowBlur = selected ? 5 : 0;
    ctx.stroke();
    ctx.shadowBlur = 0;
  }
  ctx.restore();
}

function drawScan(ctx, component, width, height, time, selected) {
  const values = valuesOf(component);
  const speed = clamp(values.speed, 0.1, 4);
  const thickness = clamp(values.thickness, 2, 30);
  const opacity = clamp(values.opacity, 5, 80) / 100;
  const color = values.color;
  const horizontal = values.direction === 'horizontal';
  const boost = selected ? 0.12 : 0;
  const position = Math.abs(((time * speed * 0.18) % 2) - 1);
  ctx.save();
  const band = horizontal
    ? ctx.createLinearGradient(0, 0, width, 0)
    : ctx.createLinearGradient(0, 0, 0, height);
  band.addColorStop(0, alpha(color, 0));
  band.addColorStop(0.72, alpha(color, 0));
  band.addColorStop(0.94, alpha(color, Math.min(1, opacity + boost)));
  band.addColorStop(1, alpha('#ffffff', Math.min(0.5, opacity)));
  ctx.fillStyle = band;
  if (horizontal) ctx.fillRect(0, height * position - thickness / 2, width, thickness);
  else ctx.fillRect(width * position - thickness / 2, 0, thickness, height);
  ctx.strokeStyle = alpha(color, 0.14);
  ctx.lineWidth = 1;
  ctx.strokeRect(8.5, 8.5, Math.max(0, width - 17), Math.max(0, height - 17));
  ctx.restore();
}

function drawLabel(ctx, component, width, height, time, selected) {
  const values = valuesOf(component);
  const text = String(values.text ?? '');
  if (!text) return;
  const x = width * clamp(values.x, 5, 95) / 100;
  const y = height * clamp(values.y, 8, 92) / 100;
  const size = clamp(values.size, 10, 72);
  const align = values.align === 'left' ? 'left' : values.align === 'right' ? 'right' : 'center';
  ctx.save();
  ctx.font = `650 ${size}px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = values.color;
  if (values.glow) {
    ctx.shadowColor = values.color;
    ctx.shadowBlur = selected ? size * 0.42 : size * 0.26;
  }
  ctx.fillText(text, x, y);
  ctx.shadowBlur = 0;
  if (selected) {
    const metrics = ctx.measureText(text);
    const left = align === 'left' ? x - 5 : align === 'right' ? x - metrics.width - 5 : x - metrics.width / 2 - 5;
    ctx.strokeStyle = alpha(values.color, 0.38);
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 4]);
    ctx.strokeRect(left, y - size * 0.7 - 5, metrics.width + 10, size * 1.4 + 10);
    ctx.setLineDash([]);
  }
  ctx.restore();
}

function drawFocus(ctx, component, width, height) {
  if (!component) return;
  const values = valuesOf(component);
  const script = scriptById(component.scriptId);
  if (!script) return;
  // A thin outer mark makes the selected script legible without changing the
  // scene's composition. Individual renderers also add their own highlight.
  ctx.save();
  ctx.strokeStyle = alpha(script.accent || values.color || '#8bffda', 0.24);
  ctx.lineWidth = 1;
  ctx.setLineDash([2, 8]);
  ctx.strokeRect(9.5, 9.5, Math.max(0, width - 19), Math.max(0, height - 19));
  ctx.restore();
}

export function createSceneRenderer(canvas, options = {}) {
  if (!canvas || !canvas.getContext) throw Error('A canvas is required for the Script Board scene.');
  const context = canvas.getContext('2d');
  const getComponents = options.getComponents || (() => []);
  const getSelectedId = options.getSelectedId || (() => null);
  const getSoloId = options.getSoloId || (() => null);
  const reduceMotion = Boolean(options.reduceMotion);
  let width = 0;
  let height = 0;
  let dpr = 1;
  let time = 0;
  let last = 0;
  let frame = 0;
  let paused = Boolean(options.reduceMotion);
  let observer = null;
  let destroyed = false;

  function measure() {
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

  function paint() {
    if (!width || !height || destroyed) return;
    context.clearRect(0, 0, width, height);
    drawDefaultBackdrop(context, width, height, time);
    const components = activeComponents(getComponents());
    const soloId = getSoloId();
    const selectedId = getSelectedId();
    const soloComponent = soloId ? components.find(component => component.id === soloId) : null;
    const soloBackdrop = soloComponent?.scriptId === 'backdrop';

    for (const component of components) {
      if (component.scriptId !== 'backdrop') continue;
      if (soloBackdrop && component.id !== soloId) continue;
      drawBackdrop(context, component, width, height, time);
    }

    for (const component of components) {
      if (component.scriptId === 'backdrop') continue;
      if (soloId && component.id !== soloId) continue;
      if (component.scriptId === 'orbit') drawOrbit(context, component, width, height, time, component.id === selectedId);
      else if (component.scriptId === 'pulse') drawPulse(context, component, width, height, time, component.id === selectedId);
      else if (component.scriptId === 'particles') drawParticles(context, component, width, height, time, component.id === selectedId);
      else if (component.scriptId === 'wave') drawWave(context, component, width, height, time, component.id === selectedId);
      else if (component.scriptId === 'scan') drawScan(context, component, width, height, time, component.id === selectedId);
      else if (component.scriptId === 'label') drawLabel(context, component, width, height, time, component.id === selectedId);
    }

    if (!soloId) {
      const selected = components.find(component => component.id === selectedId);
      if (selected) drawFocus(context, selected, width, height);
    }
  }

  function loop(now) {
    if (destroyed || paused) return;
    if (!last) last = now;
    const delta = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    time += delta;
    paint();
    frame = requestAnimationFrame(loop);
  }

  function start() {
    if (destroyed || paused || frame) return;
    last = 0;
    frame = requestAnimationFrame(loop);
  }

  function stop() {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    last = 0;
  }

  function setPaused(next) {
    paused = Boolean(next);
    if (paused) {
      stop();
      paint();
    } else {
      start();
    }
  }

  function reset() {
    time = 0;
    paint();
  }

  function resize() {
    measure();
  }

  if (typeof ResizeObserver === 'function') {
    observer = new ResizeObserver(measure);
    observer.observe(canvas);
  } else {
    globalThis.addEventListener?.('resize', measure);
  }
  measure();
  if (!paused) start();

  return {
    start,
    stop,
    reset,
    resize,
    setPaused,
    isPaused: () => paused,
    render: paint,
    getTime: () => time,
    destroy() {
      destroyed = true;
      stop();
      observer?.disconnect();
      globalThis.removeEventListener?.('resize', measure);
    }
  };
}
