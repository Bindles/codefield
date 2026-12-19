import {
  buildAtlasModel,
  atlasPointPath,
  atlasStepSummary,
  atlasStepLabel,
  ATLAS_LAYOUT,
  atlasValueHistory,
  ATLAS_EVENT_GROUPS,
  atlasEventCounts,
  nextAtlasEventIndex
} from './trace-atlas-model.js';
import { sourceVersion } from '../src/trace-contract.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const EVENT_LABELS = {
  start: 'Start', line: 'Line', condition: 'Condition', iteration: 'Iteration',
  assignment: 'Assignment', mutation: 'Mutation', call: 'Call', return: 'Return',
  output: 'Output', exception: 'Exception', end: 'End'
};
const LEGEND = [['mint', 'value'], ['gold', 'branch'], ['lilac', 'flow'], ['blue', 'output'], ['coral', 'error']];

let stylesheet = false;
function ensureStyles() {
  if (stylesheet || typeof document === 'undefined') return;
  stylesheet = true;
  if (document.querySelector('link[data-trace-atlas], link[href$="trace-atlas.css"]')) return;
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.dataset.traceAtlas = '';
  link.href = new URL('./trace-atlas.css', import.meta.url).href;
  document.head.append(link);
}

function node(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined && text !== null) element.textContent = text;
  return element;
}

function svgNode(tag, attributes = {}, text) {
  const element = document.createElementNS(SVG_NS, tag);
  for (const [name, value] of Object.entries(attributes)) {
    if (value !== undefined && value !== null) element.setAttribute(name, String(value));
  }
  if (text !== undefined && text !== null) element.textContent = text;
  return element;
}

function pad(value) {
  return String(value).padStart(2, '0');
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function display(value, fallback = '—') {
  if (value && typeof value === 'object' && typeof value.display === 'string') return value.display;
  if (value === null || value === undefined) return fallback;
  return String(value);
}

function truncate(value, length = 46) {
  const text = String(value ?? '').replace(/\s+/g, ' ').trim();
  return text.length > length ? text.slice(0, Math.max(1, length - 1)) + '…' : text;
}

function lineFor(model, step) {
  if (!model || !step || !Number.isInteger(step.line)) return '';
  return model.lines[step.line - 1] || '';
}

/**
 * Mount the Trace Atlas overlay and its launcher.
 *
 * The editor remains the default writing surface. The Atlas reads the
 * canonical session trace and asks the shared recorder for a new run only
 * when the learner explicitly chooses Run & map. Opening the Atlas is an
 * explicit act.
 */
export function mountTraceAtlas(options = {}) {
  ensureStyles();
  const {
    language = '',
    getTrace = () => null,
    getSteps = () => [],
    getSource = () => '',
    getStale = () => false,
    getIndex = () => 0,
    onRecord = null,
    onSelect = () => {}
  } = options;

  const overlay = node('div', 'trace-atlas');
  overlay.hidden = true;
  overlay.setAttribute('aria-hidden', 'true');
  overlay.innerHTML = `
    <div class="atlas-scrim" data-close="1"></div>
    <section class="atlas-shell" role="dialog" aria-modal="true" aria-labelledby="atlas-title" aria-describedby="atlas-described">
      <header class="atlas-head">
        <div class="atlas-ident">
          <span class="atlas-mark" aria-hidden="true">✦</span>
          <div>
            <span class="atlas-kicker">TRACE ATLAS</span>
            <h2 id="atlas-title">The shape of your run<span>.</span></h2>
            <p id="atlas-described">One map for the whole execution. The editor stays the writing surface; open this when you want to see how the pieces fit.</p>
          </div>
        </div>
        <div class="atlas-head-actions">
          <span class="atlas-status" data-live><i></i><span>Waiting for a run</span></span>
          <button type="button" class="atlas-button atlas-record" data-action="record" hidden>Run &amp; map</button>
          <button type="button" class="atlas-button atlas-close" data-action="close">Return to writing <kbd>esc</kbd></button>
        </div>
      </header>
      <div class="atlas-body">
        <section class="atlas-stage" aria-label="Execution map">
          <div class="atlas-stage-top">
            <div class="atlas-metrics" aria-label="Trace summary">
              <span><b data-metric="steps">0</b><small>beats</small></span>
              <span><b data-metric="lines">0</b><small>lines</small></span>
              <span><b data-metric="variables">0</b><small>values</small></span>
              <span><b data-metric="changes">0</b><small>changes</small></span>
            </div>
            <div class="atlas-zoom-tools" aria-label="Map zoom">
              <button type="button" class="atlas-icon" data-action="zoom-out" aria-label="Zoom out">−</button>
              <button type="button" class="atlas-icon" data-action="zoom-in" aria-label="Zoom in">+</button>
              <button type="button" class="atlas-button" data-action="fit">Fit</button>
            </div>
          </div>
          <div class="atlas-viewport" data-viewport>
            <svg class="atlas-svg" data-map role="img" aria-label="Execution map"></svg>
            <div class="atlas-empty" data-empty hidden>
              <span class="atlas-empty-mark" aria-hidden="true">✦</span>
              <strong>No execution to map yet.</strong>
              <p>Run this code once to light the map. Every recorded beat will appear here without changing the writing surface.</p>
              <button type="button" class="atlas-button" data-action="record">Run &amp; map</button>
              <button type="button" class="atlas-button" data-action="close">Back to writing</button>
            </div>
            <p class="atlas-hint">Drag to roam <span>·</span> Scroll to zoom <span>·</span> Click a beat to focus</p>
          </div>
          <div class="atlas-scrub">
            <button type="button" class="atlas-play" data-action="play" aria-label="Play execution">▶</button>
            <label class="atlas-range-label">
              <span class="sr-only">Execution step</span>
              <input type="range" min="0" max="0" value="0" data-range>
            </label>
            <span class="atlas-position" data-position>0 / 0</span>
          </div>
          <div class="atlas-landmarks" data-landmarks role="group" aria-label="Jump to landmarks" hidden></div>
          <div class="atlas-minimap-wrap">
            <span class="atlas-minimap-label">WHOLE RUN</span>
            <svg class="atlas-minimap" data-minimap aria-hidden="true"></svg>
            <span class="atlas-minimap-note" data-minimap-note>fit</span>
          </div>
          <div class="atlas-run-output" data-run-output hidden>
            <strong>RUN OUTPUT</strong>
            <pre data-run-output-text></pre>
          </div>
        </section>
        <aside class="atlas-focus" aria-label="Focused step" aria-live="polite">
          <div class="atlas-focus-top">
            <span class="atlas-focus-step" data-focus-step>— / —</span>
            <span class="atlas-focus-event" data-focus-event>—</span>
          </div>
          <h3 data-focus-title>Focus a beat</h3>
          <p class="atlas-focus-story" data-focus-story>Select a point in the map to unfold its story.</p>
          <pre class="atlas-focus-code" data-focus-code></pre>
          <div class="atlas-focus-section" data-focus-result hidden></div>
          <section class="atlas-focus-block">
            <h4>What moved</h4>
            <div data-focus-changes></div>
          </section>
          <section class="atlas-focus-block atlas-history-block" data-focus-history-wrap aria-live="off" hidden>
            <h4>Value history</h4>
            <div class="atlas-history" data-focus-history></div>
          </section>
          <section class="atlas-focus-block">
            <h4>Frame values</h4>
            <div class="atlas-values" data-focus-values></div>
          </section>
          <div class="atlas-focus-nav">
            <button type="button" class="atlas-button" data-action="prev">← Previous</button>
            <button type="button" class="atlas-button atlas-next" data-action="next">Next →</button>
          </div>
        </aside>
      </div>
      <footer class="atlas-foot">
        <div class="atlas-legend" aria-label="Event colours"></div>
        <span class="atlas-stale" data-stale hidden>This map is from an earlier edit. Run again to refresh it.</span>
        <span class="atlas-foot-note">The editor is still waiting underneath.</span>
      </footer>
    </section>`;
  document.body.append(overlay);

  const launch = node('button', 'atlas-launch');
  launch.type = 'button';
  launch.innerHTML = '<span class="atlas-spark" aria-hidden="true">✦</span><span class="atlas-launch-label">Atlas</span><small>run to map</small>';
  launch.title = 'Open the execution atlas';

  const scrim = overlay.querySelector('[data-close]');
  const shell = overlay.querySelector('.atlas-shell');
  const viewport = overlay.querySelector('[data-viewport]');
  const map = overlay.querySelector('[data-map]');
  const empty = overlay.querySelector('[data-empty]');
  const live = overlay.querySelector('[data-live]');
  const statusText = live.querySelector('span');
  const recordButtons = [...overlay.querySelectorAll('[data-action="record"]')];
  const position = overlay.querySelector('[data-position]');
  const range = overlay.querySelector('[data-range]');
  const playButton = overlay.querySelector('[data-action="play"]');
  const focusStep = overlay.querySelector('[data-focus-step]');
  const focusEvent = overlay.querySelector('[data-focus-event]');
  const focusTitle = overlay.querySelector('[data-focus-title]');
  const focusStory = overlay.querySelector('[data-focus-story]');
  const focusCode = overlay.querySelector('[data-focus-code]');
  const focusResult = overlay.querySelector('[data-focus-result]');
  const focusChanges = overlay.querySelector('[data-focus-changes]');
  const focusHistoryWrap = overlay.querySelector('[data-focus-history-wrap]');
  const focusHistory = overlay.querySelector('[data-focus-history]');
  const focusValues = overlay.querySelector('[data-focus-values]');
  const landmarks = overlay.querySelector('[data-landmarks]');
  const previous = overlay.querySelector('[data-action="prev"]');
  const next = overlay.querySelector('[data-action="next"]');
  const stale = overlay.querySelector('[data-stale]');
  const minimap = overlay.querySelector('[data-minimap]');
  const minimapNote = overlay.querySelector('[data-minimap-note]');
  const runOutput = overlay.querySelector('[data-run-output]');
  const runOutputText = overlay.querySelector('[data-run-output-text]');
  const legend = overlay.querySelector('.atlas-legend');
  for (const [tone, label] of LEGEND) {
    const item = node('span', 'atlas-legend-item');
    item.append(node('i', 'tone-' + tone), node('span', undefined, label));
    legend.append(item);
  }

  let open = false;
  let model = null;
  let lastTrace = null;
  let recordedSource = null;
  let index = 0;
  let scene = null;
  let trail = null;
  let progress = null;
  let beam = null;
  let nodeElements = [];
  let viewportRect = null;
  let scale = 1;
  let tx = 0;
  let ty = 0;
  let fitMode = true;
  let fitScale = 1;
  let drag = null;
  let historyName = '';
  let historyModel = null;
  let historyList = [];
  let playTimer = null;
  let previousFocus = null;
  let resizeObserver = null;
  let destroyed = false;
  let recording = false;
  let inerted = [];

  const getPoints = () => model?.points || [];
  const getCount = () => getPoints().length;

  function updateLaunch() {
    const count = Array.isArray(getSteps()) ? getSteps().length : 0;
    recordButtons.forEach(button => { button.hidden = !onRecord; });
    const headerRecord = overlay.querySelector('.atlas-record');
    if (headerRecord) headerRecord.textContent = count ? 'Run again' : 'Run & map';
    const label = launch.querySelector('small');
    label.textContent = count ? `${count} beat${count === 1 ? '' : 's'}` : 'run to map';
    launch.dataset.state = count ? 'ready' : 'empty';
    launch.setAttribute('aria-label', count
      ? `Open the execution atlas with ${count} recorded beats`
      : 'Open the execution atlas. Run code first to record beats.');
  }

  function isStale(trace) {
    if (getStale()) return true;
    const current = String(getSource() ?? '');
    return Boolean(trace?.sourceVersion && current && trace.sourceVersion !== sourceVersion(current));
  }

  function refresh(force = false) {
    const trace = getTrace();
    const changedTrace = trace !== lastTrace;
    if (changedTrace) {
      recordedSource = trace ? getSource() : null;
      lastTrace = trace;
    }
    updateLaunch();
    // Source edits while the Atlas is closed only affect the badge. Building
    // the full scene is work for opening or for a newly recorded trace.
    if (!open && !force) return;
    const steps = getSteps();
    // A trace has only a source identity, not the source text. Keep the text
    // from the moment it was recorded so line numbers stay aligned after edits.
    const source = recordedSource ?? trace?.source ?? getSource();
    model = buildAtlasModel({ trace, steps, source });
    if (!open) return;
    index = clamp(index, 0, Math.max(0, getCount() - 1));
    render();
    if (fitMode) fit();
  }

  function focusDialog() {
    overlay.querySelector('[data-action="close"]')?.focus({ preventScroll: true });
  }

  function setBackgroundInert(on) {
    if (on) {
      inerted = [];
      for (const child of document.body.children) {
        if (child === overlay || child.tagName === 'SCRIPT' || child.inert) continue;
        try { child.inert = true; inerted.push(child); } catch { /* older browser */ }
      }
    } else {
      for (const child of inerted) child.inert = false;
      inerted = [];
    }
  }

  function openAtlas() {
    if (destroyed || open) return;
    refresh(true);
    open = true;
    index = clamp(Number(getIndex()) || 0, 0, Math.max(0, getCount() - 1));
    previousFocus = document.activeElement;
    overlay.hidden = false;
    overlay.setAttribute('aria-hidden', 'false');
    document.body.classList.add('atlas-open');
    setBackgroundInert(true);
    // Layout is available synchronously after unhiding. Render before the
    // animation frame so a background tab (where rAF may be paused) still
    // gets the whole map, then refit once the browser has painted.
    measure();
    render();
    fit();
    focusDialog();
    requestAnimationFrame(() => {
      if (!open) return;
      measure();
      fit();
      if (!shell.contains(document.activeElement)) focusDialog();
    });
  }

  function closeAtlas() {
    if (!open) return;
    stopPlay();
    open = false;
    overlay.hidden = true;
    overlay.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('atlas-open');
    setBackgroundInert(false);
    const returnFocus = previousFocus;
    previousFocus = null;
    if (returnFocus && typeof returnFocus.focus === 'function') {
      requestAnimationFrame(() => returnFocus.focus());
    }
  }

  function measure() {
    const width = Math.max(320, viewport.clientWidth || 900);
    const height = Math.max(240, viewport.clientHeight || 560);
    map.setAttribute('viewBox', `0 0 ${width} ${height}`);
    return { width, height };
  }

  function fit() {
    if (!model) return;
    const { width, height } = measure();
    const padding = 28;
    const raw = Math.min(
      (width - padding * 2) / Math.max(1, model.width),
      (height - padding * 2) / Math.max(1, model.height),
      1.35
    );
    fitScale = Math.max(0.14, raw);
    scale = fitScale;
    tx = (width - model.width * scale) / 2;
    ty = (height - model.height * scale) / 2;
    fitMode = true;
    applyTransform();
  }

  function clampPan() {
    if (!model) return;
    const { width, height } = measure();
    const margin = 56;
    const sceneWidth = model.width * scale;
    const sceneHeight = model.height * scale;
    if (sceneWidth <= width - margin * 2) tx = (width - sceneWidth) / 2;
    else tx = clamp(tx, width - sceneWidth - margin, margin);
    if (sceneHeight <= height - margin * 2) ty = (height - sceneHeight) / 2;
    else ty = clamp(ty, height - sceneHeight - margin, margin);
  }

  function updateMiniViewport() {
    if (!viewportRect || !model) return;
    const { width, height } = measure();
    const x = clamp(-tx / scale, 0, model.width);
    const y = clamp(-ty / scale, 0, model.height);
    const w = Math.min(model.width - x, width / scale);
    const h = Math.min(model.height - y, height / scale);
    viewportRect.setAttribute('x', Math.max(0, x));
    viewportRect.setAttribute('y', Math.max(0, y));
    viewportRect.setAttribute('width', Math.max(1, w));
    viewportRect.setAttribute('height', Math.max(1, h));
    minimapNote.textContent = `${Math.round(scale * 100)}%`;
  }

  function applyTransform() {
    if (!scene || !model) return;
    scene.setAttribute('transform', `translate(${tx} ${ty}) scale(${scale})`);
    overlay.dataset.zoom = scale < 0.72 ? 'far' : scale < 1.25 ? 'mid' : 'near';
    updateMiniViewport();
  }

  function zoomAt(factor, clientX, clientY) {
    if (!model) return;
    const rect = viewport.getBoundingClientRect();
    const px = (clientX ?? rect.left + rect.width / 2) - rect.left;
    const py = (clientY ?? rect.top + rect.height / 2) - rect.top;
    const beforeX = (px - tx) / scale;
    const beforeY = (py - ty) / scale;
    const nextScale = clamp(scale * factor, 0.12, 4.5);
    fitMode = false;
    scale = nextScale;
    tx = px - beforeX * scale;
    ty = py - beforeY * scale;
    clampPan();
    applyTransform();
  }

  function syncIndex(next) {
    if (!open || !getCount()) return;
    const value = clamp(Number(next) || 0, 0, getCount() - 1);
    if (value === index) return;
    index = value;
    paintSelection();
    renderFocus();
  }

  function select(next, options = {}) {
    const points = getPoints();
    if (!points.length) {
      index = 0;
      renderFocus();
      return;
    }
    if (!options.fromPlay) stopPlay();
    index = clamp(Number(next) || 0, 0, points.length - 1);
    if (options.center) centerOn(index);
    paintSelection();
    renderFocus();
    if (options.emit !== false) onSelect(index);
  }

  function centerOn(next) {
    if (!model || !model.points[next]) return;
    const { width, height } = measure();
    const point = model.points[next];
    const screenX = point.x * scale + tx;
    const screenY = point.y * scale + ty;
    if (screenX > 80 && screenX < width - 80 && screenY > 70 && screenY < height - 70) return;
    tx = width / 2 - point.x * scale;
    ty = height / 2 - point.y * scale;
    clampPan();
    applyTransform();
  }

  function render() {
    if (!model) return;
    for (const [name, value] of Object.entries(model.stats)) {
      const target = overlay.querySelector(`[data-metric="${name}"]`);
      if (target) target.textContent = String(value);
    }
    const status = getCount() ? 'Trace ready' : 'Waiting for a run';
    statusText.textContent = status;
    live.classList.toggle('is-ready', Boolean(getCount()));
    overlay.querySelector('[data-map]').setAttribute(
      'aria-label',
      getCount()
        ? `Execution map with ${getCount()} recorded beats across ${model.stats.lines} lines. Use the step controls to focus a beat.`
        : 'Execution map. No beats recorded yet.'
    );
    empty.hidden = Boolean(getCount());
    stale.hidden = !isStale(model.trace);
    const output = model.trace?.output || '';
    const traceError = model.trace?.error;
    const errorText = traceError ? [traceError.type, traceError.message].filter(Boolean).join(': ') : '';
    const runText = [output, errorText].filter(Boolean).join('\n');
    runOutput.hidden = !runText;
    runOutputText.textContent = runText;
    renderMap();
    renderMinimap();
    renderLandmarks();
    renderFocus();
    if (!getCount()) {
      position.textContent = '0 / 0';
      range.max = 0;
      range.value = 0;
      range.disabled = true;
      previous.disabled = true;
      next.disabled = true;
      playButton.disabled = true;
      return;
    }
    range.disabled = false;
    playButton.disabled = false;
    range.max = getCount() - 1;
    range.value = index;
    position.textContent = `${pad(index + 1)} / ${pad(getCount())}`;
    previous.disabled = index === 0;
    next.disabled = index === getCount() - 1;
    paintSelection();
    if (!fitMode) applyTransform();
  }

  function renderLandmarks() {
    if (!landmarks) return;
    landmarks.replaceChildren();
    const points = getPoints();
    if (!points.length) {
      landmarks.hidden = true;
      return;
    }
    const counts = atlasEventCounts(points);
    const groups = ATLAS_EVENT_GROUPS.filter(group => counts[group.id] > 0);
    if (!groups.length) {
      landmarks.hidden = true;
      return;
    }
    landmarks.hidden = false;
    landmarks.append(node('span', 'atlas-landmarks-label', 'LANDMARKS'));
    for (const group of groups) {
      const count = counts[group.id];
      const button = node('button', 'atlas-landmark');
      button.type = 'button';
      button.dataset.landmark = group.id;
      button.setAttribute('aria-label', `${group.label}: ${count} beat${count === 1 ? '' : 's'}. Jump to next.`);
      button.append(
        node('span', 'atlas-landmark-label', group.label),
        node('b', 'atlas-landmark-count', String(count))
      );
      button.addEventListener('click', () => {
        const nextIndex = nextAtlasEventIndex(getPoints(), index, group.id);
        if (nextIndex >= 0) select(nextIndex, { emit: true, center: true });
      });
      landmarks.append(button);
    }
  }

  function renderMap() {
    map.replaceChildren();
    map.style.setProperty('--atlas-code-width', `${ATLAS_LAYOUT.codeWidth}px`);
    const defs = svgNode('defs');
    const gradient = svgNode('linearGradient', { id: 'atlas-trail-gradient', x1: '0', y1: '0', x2: '1', y2: '0' });
    gradient.append(
      svgNode('stop', { offset: '0%', 'stop-color': '#8bffda' }),
      svgNode('stop', { offset: '42%', 'stop-color': '#b7a7ff' }),
      svgNode('stop', { offset: '76%', 'stop-color': '#ffd28a' }),
      svgNode('stop', { offset: '100%', 'stop-color': '#8ec8ff' })
    );
    const glow = svgNode('filter', { id: 'atlas-glow', x: '-200%', y: '-200%', width: '400%', height: '400%' });
    glow.append(svgNode('feGaussianBlur', { stdDeviation: '5', result: 'blur' }));
    const merge = svgNode('feMerge');
    merge.append(svgNode('feMergeNode', { in: 'blur' }), svgNode('feMergeNode', { in: 'SourceGraphic' }));
    glow.append(merge);
    defs.append(gradient, glow);
    map.append(defs);

    scene = svgNode('g', { class: 'atlas-scene' });
    map.append(scene);

    // Nested source regions are drawn first so the execution path lives on top.
    for (const block of model.blocks) {
      const x = 8 + Math.min(4, block.depth) * 10;
      const blockNode = svgNode('g', { class: `atlas-block tone-${block.kind === 'loop' ? 'lilac' : block.kind === 'branch' ? 'gold' : 'mint'}` });
      blockNode.append(svgNode('rect', {
        x,
        y: block.yStart + 7,
        width: Math.max(20, ATLAS_LAYOUT.codeWidth - x + 34),
        height: Math.max(20, block.yEnd - block.yStart - 5),
        rx: 8,
        class: 'atlas-block-shape'
      }));
      if (block.label) {
        const label = svgNode('text', {
          x: x + 8,
          y: block.yStart + 19,
          class: 'atlas-block-label'
        }, block.label + (block.visits > 1 ? `  ↻ ${block.visits}` : ''));
        blockNode.append(label);
      }
      scene.append(blockNode);
    }

    // Every line is a lane. Executed lanes glow; untouched lanes stay quiet.
    // Visited lines are focusable jump targets and show their beat count.
    const lineStats = new Map((model.lineStats || []).map(stat => [stat.line, stat]));
    model.lines.forEach((text, lineIndex) => {
      const lineNumberValue = lineIndex + 1;
      const stat = lineStats.get(lineNumberValue);
      const visited = Boolean(stat && stat.visits > 0);
      const y = ATLAS_LAYOUT.top + lineIndex * ATLAS_LAYOUT.row;
      const lane = svgNode('line', {
        x1: ATLAS_LAYOUT.codeWidth + 12,
        x2: model.width - 24,
        y1: y,
        y2: y,
        class: visited ? 'atlas-lane is-visited' : 'atlas-lane'
      });
      const lineNumber = svgNode('text', {
        x: ATLAS_LAYOUT.codeLeft,
        y,
        class: visited ? 'atlas-line-number is-visited' : 'atlas-line-number'
      }, String(lineNumberValue).padStart(2, '0'));
      const code = svgNode('text', {
        x: ATLAS_LAYOUT.codeLeft + 28,
        y,
        class: visited ? 'atlas-code-text is-visited' : 'atlas-code-text'
      }, truncate(text || ' ', 42));
      if (!visited) {
        scene.append(lane, lineNumber, code);
        return;
      }
      const visits = svgNode('text', {
        x: ATLAS_LAYOUT.codeLeft + 6,
        y,
        class: 'atlas-line-visits'
      }, '×' + stat.visits);
      const row = svgNode('g', {
        class: 'atlas-line-row',
        'data-line': lineNumberValue,
        role: 'button',
        tabindex: '0',
        'aria-label': `Line ${lineNumberValue}, ${stat.visits} visit${stat.visits === 1 ? '' : 's'}. Jump to next beat on this line.`
      });
      const hit = svgNode('rect', {
        x: 4,
        y: y - ATLAS_LAYOUT.row + 7,
        width: ATLAS_LAYOUT.codeWidth + 14,
        height: ATLAS_LAYOUT.row - 4,
        rx: 4,
        class: 'atlas-line-hit',
        'aria-hidden': 'true'
      });
      row.append(hit, lane, lineNumber, code, visits);
      scene.append(row);
    });

    const axisY = 19;
    const interval = Math.max(1, Math.ceil(getCount() / 10));
    getPoints().forEach((point, pointIndex) => {
      if (pointIndex % interval !== 0) return;
      const tick = svgNode('g', { class: 'atlas-tick' });
      tick.append(
        svgNode('line', { x1: point.x, x2: point.x, y1: axisY + 3, y2: axisY + 9 }),
        svgNode('text', { x: point.x, y: axisY }, `#${String(pointIndex + 1).padStart(2, '0')}`)
      );
      scene.append(tick);
    });

    const path = atlasPointPath(getPoints());
    if (path) {
      trail = svgNode('path', { d: path, class: 'atlas-trail', 'stroke-linecap': 'round' });
      scene.append(trail);
      progress = svgNode('path', { d: path, class: 'atlas-trail-progress', 'stroke-linecap': 'round' });
      scene.append(progress);
    }

    beam = svgNode('line', {
      x1: 0,
      x2: 0,
      y1: 18,
      y2: model.height - 18,
      class: 'atlas-beam'
    });
    scene.append(beam);

    nodeElements = [];
    getPoints().forEach((point, pointIndex) => {
      const event = String(point.event || 'line');
      const group = svgNode('g', {
        class: `atlas-step tone-${point.tone}${point.changed ? ' is-changed' : ''}`,
        transform: `translate(${point.x} ${point.y})`,
        'data-index': pointIndex,
        role: 'button',
        tabindex: '0',
        'aria-label': atlasStepLabel(point, pointIndex)
      });
      group.append(
        svgNode('circle', { r: 11, class: 'atlas-halo' }),
        svgNode('circle', { r: 4.6, class: 'atlas-core' })
      );
      if (point.changed || event === 'condition' || event === 'return' || event === 'exception') {
        const summary = atlasStepSummary(point);
        group.append(svgNode('text', {
          x: 11,
          y: pointIndex % 2 ? 17 : -11,
          class: 'atlas-value-label'
        }, truncate(summary, 25)));
      }
      nodeElements.push(group);
      scene.append(group);
    });

    const zeroLine = svgNode('line', {
      x1: ATLAS_LAYOUT.codeWidth + 24,
      x2: ATLAS_LAYOUT.codeWidth + 24,
      y1: 28,
      y2: model.height - 24,
      class: 'atlas-zero'
    });
    scene.append(zeroLine);
  }

  function renderMinimap() {
    minimap.replaceChildren();
    minimap.setAttribute('viewBox', `0 0 ${model.width} ${model.height}`);
    minimap.setAttribute('preserveAspectRatio', 'xMidYMid meet');
    const path = atlasPointPath(getPoints());
    if (path) minimap.append(svgNode('path', { d: path, class: 'atlas-minimap-path' }));
    viewportRect = svgNode('rect', { class: 'atlas-minimap-view', x: 0, y: 0, width: 1, height: 1 });
    minimap.append(viewportRect);
  }

  function paintSelection() {
    if (!model) return;
    nodeElements.forEach((element, elementIndex) => {
      element.classList.toggle('is-selected', elementIndex === index);
      element.classList.toggle('is-neighbor', Math.abs(elementIndex - index) === 1);
      element.setAttribute('aria-pressed', String(elementIndex === index));
    });
    const point = getPoints()[index];
    if (beam && point) {
      beam.setAttribute('x1', point.x);
      beam.setAttribute('x2', point.x);
      beam.classList.add('is-visible');
    }
    if (progress) {
      progress.setAttribute('d', atlasPointPath(getPoints().slice(0, index + 1)));
    }
  }

  function histories() {
    if (historyModel !== model) {
      historyModel = model;
      historyList = atlasValueHistory(getPoints());
    }
    return historyList;
  }

  function renderHistory() {
    if (!focusHistoryWrap || !focusHistory) return;
    const list = histories();
    if (!list.length || !model || model.empty) {
      focusHistoryWrap.hidden = true;
      focusHistory.replaceChildren();
      return;
    }
    focusHistoryWrap.hidden = false;
    if (!list.some(item => item.name === historyName)) historyName = list[0].name;
    const active = list.find(item => item.name === historyName) || list[0];
    const points = active.points;
    const totalSteps = Math.max(1, getCount());
    const currentPoint = points.find(point => point.index === index) || null;
    const focusedElement = document.activeElement;
    const focusedDotStep = focusedElement?.classList?.contains('atlas-history-dot') ? focusedElement.dataset.step : '';
    const focusedPicker = focusedElement?.tagName === 'SELECT' && focusHistory.contains(focusedElement);
    focusHistory.replaceChildren();
    if (list.length > 1) {
      const picker = node('label', 'atlas-history-picker');
      picker.append(node('span', undefined, 'Tracked value'));
      const select = node('select');
      select.setAttribute('aria-label', 'Tracked value');
      for (const item of list) {
        const option = node('option', undefined, item.name);
        option.value = item.name;
        option.selected = item.name === active.name;
        select.append(option);
      }
      select.addEventListener('change', () => {
        historyName = select.value;
        renderHistory();
      });
      picker.append(select);
      focusHistory.append(picker);
    } else {
      focusHistory.append(node('p', 'atlas-history-name', 'Tracking ' + active.name));
    }
    let shown = points;
    if (points.length > 240) {
      const stride = Math.ceil(points.length / 240);
      shown = points.filter((point, pointIndex) => pointIndex % stride === 0 || pointIndex === points.length - 1);
      if (currentPoint && !shown.some(point => point.index === currentPoint.index)) {
        shown.push(currentPoint);
        shown.sort((a, b) => a.index - b.index);
      }
    }
    const chartWidth = 240;
    const chartHeight = 64;
    const left = 30;
    const right = 8;
    const top = 9;
    const bottom = 16;
    const plotWidth = chartWidth - left - right;
    const plotHeight = chartHeight - top - bottom;
    const xAt = stepIndex => totalSteps <= 1
      ? left + plotWidth / 2
      : left + (clamp(stepIndex, 0, totalSteps - 1) / (totalSteps - 1)) * plotWidth;
    const span = active.max - active.min;
    const yAt = value => span === 0
      ? top + plotHeight / 2
      : top + plotHeight - ((value - active.min) / span) * plotHeight;
    const svg = svgNode('svg', {
      class: 'atlas-history-chart',
      viewBox: `0 0 ${chartWidth} ${chartHeight}`,
      role: 'group',
      'aria-label': `Value history for ${active.name}, from step ${points[0].index + 1} to ${points.at(-1).index + 1}. Range ${active.min} to ${active.max}.`
    });
    for (const fraction of [0, 0.5, 1]) {
      const y = top + plotHeight * fraction;
      svg.append(svgNode('line', { x1: left, x2: left + plotWidth, y1: y, y2: y, class: 'atlas-history-grid' }));
    }
    const bounds = svgNode('g', { class: 'atlas-history-bounds', 'aria-hidden': 'true' });
    bounds.append(
      svgNode('text', { x: left - 5, y: top + 3, 'text-anchor': 'end', class: 'atlas-history-bound' }, String(active.max)),
      svgNode('text', { x: left - 5, y: top + plotHeight + 3, 'text-anchor': 'end', class: 'atlas-history-bound' }, String(active.min))
    );
    svg.append(bounds);
    const d = shown.map((point, pointIndex) => (
      `${pointIndex ? 'L' : 'M'} ${xAt(point.index).toFixed(2)} ${yAt(point.value).toFixed(2)}`
    )).join(' ');
    svg.append(svgNode('path', { d, class: 'atlas-history-line' }));
    const markerX = xAt(index);
    svg.append(svgNode('line', {
      x1: markerX,
      x2: markerX,
      y1: top - 3,
      y2: top + plotHeight + 3,
      class: 'atlas-history-marker'
    }));
    const chartPoints = shown.map(point => ({
      point,
      x: xAt(point.index),
      y: yAt(point.value),
      active: point.index === index
    }));
    const tabbableStep = chartPoints.some(item => item.active) ? index : (chartPoints[0]?.point.index ?? -1);
    for (const item of chartPoints) {
      const hit = svgNode('circle', {
        cx: item.x.toFixed(2),
        cy: item.y.toFixed(2),
        r: 12,
        class: 'atlas-history-hit',
        'aria-hidden': 'true'
      });
      hit.addEventListener('click', event => {
        event.stopPropagation();
        select(item.point.index, { emit: true, center: true });
      });
      svg.append(hit);
    }
    chartPoints.forEach((item, shownIndex) => {
      const point = item.point;
      const dot = svgNode('circle', {
        cx: item.x.toFixed(2),
        cy: item.y.toFixed(2),
        r: item.active ? 4.4 : 2.8,
        class: 'atlas-history-dot' + (item.active ? ' is-active' : ''),
        'data-step': point.index,
        tabindex: point.index === tabbableStep ? '0' : '-1',
        role: 'button',
        'aria-label': `Step ${point.index + 1}: ${active.name} = ${point.display}`,
        'aria-pressed': String(item.active)
      });
      dot.append(svgNode('title', {}, `Step ${point.index + 1}: ${active.name} = ${point.display}`));
      dot.addEventListener('click', event => {
        event.stopPropagation();
        select(point.index, { emit: true, center: true });
      });
      dot.addEventListener('keydown', event => {
        let nextShown = -1;
        if (event.key === 'ArrowRight' || event.key === 'ArrowDown') nextShown = Math.min(chartPoints.length - 1, shownIndex + 1);
        else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') nextShown = Math.max(0, shownIndex - 1);
        else if (event.key === 'Home') nextShown = 0;
        else if (event.key === 'End') nextShown = chartPoints.length - 1;
        if (nextShown < 0) return;
        event.preventDefault();
        event.stopPropagation();
        const targetStep = chartPoints[nextShown].point.index;
        if (targetStep !== index) select(targetStep, { emit: true, center: true });
        focusHistory.querySelector(`.atlas-history-dot[data-step="${targetStep}"]`)?.focus({ preventScroll: true });
      });
      svg.append(dot);
    });
    const note = currentPoint
      ? 'Step ' + (index + 1) + ' · ' + active.name + ' = ' + currentPoint.display + ' · range ' + active.min + ' to ' + active.max
      : 'Step ' + (index + 1) + ' · ' + active.name + ' not recorded on this beat · range ' + active.min + ' to ' + active.max;
    focusHistory.append(svg, node('p', 'atlas-history-note', note));
    if (focusedPicker) focusHistory.querySelector('select')?.focus({ preventScroll: true });
    else if (focusedDotStep) {
      focusHistory.querySelector(`.atlas-history-dot[data-step="${focusedDotStep}"]`)?.focus({ preventScroll: true });
    }
  }

  function emptyFocus() {
    focusStep.textContent = '— / —';
    focusEvent.textContent = '—';
    focusTitle.textContent = 'Focus a beat';
    focusStory.textContent = 'Select a point in the map to unfold its story.';
    focusCode.textContent = '';
    focusResult.hidden = true;
    focusChanges.replaceChildren(node('p', 'atlas-muted', 'No recorded changes yet.'));
    focusHistoryWrap.hidden = true;
    focusHistory.replaceChildren();
    focusValues.replaceChildren(node('p', 'atlas-muted', 'No recorded frame values yet.'));
  }

  function renderFocus() {
    const points = getPoints();
    const step = points[index];
    if (!step) {
      emptyFocus();
      return;
    }
    const event = String(step.event || 'line');
    focusStep.textContent = `STEP ${pad(index + 1)} / ${pad(points.length)}`;
    focusEvent.textContent = EVENT_LABELS[event] || event;
    focusEvent.dataset.tone = step.tone;
    focusTitle.textContent = step.line ? `Line ${step.line} · ${EVENT_LABELS[event] || event}` : EVENT_LABELS[event] || event;
    focusStory.textContent = step.story || atlasStepSummary(step);
    const codeLine = lineFor(model, step);
    focusCode.textContent = codeLine ? codeLine.replace(/\t/g, '  ') : 'No source line attached.';
    focusCode.hidden = !codeLine;

    const extra = [];
    if (step.result !== undefined && step.result !== null) {
      extra.push({ label: 'Result', value: display(step.result) });
    }
    if (step.outputDelta !== undefined && step.outputDelta !== '') {
      extra.push({ label: 'Printed', value: display(step.outputDelta) });
    }
    if (step.error) {
      extra.push({ label: 'Error', value: [step.error.type, step.error.message].filter(Boolean).join(': ') || 'Exception' });
    }
    focusResult.replaceChildren();
    focusResult.hidden = extra.length === 0;
    for (const item of extra) {
      const row = node('div', 'atlas-result-row');
      row.append(node('small', null, item.label), node('code', null, item.value));
      focusResult.append(row);
    }

    focusChanges.replaceChildren();
    const changes = Array.isArray(step.changes) ? step.changes : [];
    if (!changes.length) {
      focusChanges.append(node('p', 'atlas-muted', event === 'start' || event === 'end' ? 'Boundary beat — no values moved.' : 'No tracked value changed on this line.'));
    } else {
      for (const change of changes.slice(0, 12)) {
        const row = node('div', 'atlas-change');
        row.append(
          node('code', 'atlas-change-path', change.path),
          node('span', 'atlas-change-before', display(change.before, '∅')),
          node('b', null, '→'),
          node('span', 'atlas-change-after', display(change.after, '∅'))
        );
        focusChanges.append(row);
      }
      if (changes.length > 12) focusChanges.append(node('p', 'atlas-muted', `+ ${changes.length - 12} more changes`));
    }

    focusValues.replaceChildren();
    const values = step.snapshot?.vars || step.variables || [];
    if (!values.length) {
      focusValues.append(node('p', 'atlas-muted', 'No frame snapshot attached.'));
    } else {
      for (const value of values.slice(0, 16)) {
        const row = node('div', 'atlas-value');
        row.append(
          node('code', 'atlas-value-name', value.name),
          node('span', 'atlas-value-display', display(value.display ?? value.value)),
          node('small', null, value.type || 'value')
        );
        focusValues.append(row);
      }
      if (values.length > 16) focusValues.append(node('p', 'atlas-muted', `+ ${values.length - 16} more values`));
    }
    renderHistory();

    range.value = index;
    position.textContent = `${pad(index + 1)} / ${pad(points.length)}`;
    previous.disabled = index === 0;
    next.disabled = index === points.length - 1;
    playButton.setAttribute('aria-label', playTimer ? 'Pause execution' : 'Play execution');
    playButton.textContent = playTimer ? '❚❚' : '▶';
  }

  function stopPlay() {
    if (playTimer) clearInterval(playTimer);
    playTimer = null;
    playButton.textContent = '▶';
    playButton.setAttribute('aria-label', 'Play execution');
  }

  function togglePlay() {
    if (playTimer) {
      stopPlay();
      return;
    }
    if (getCount() < 2) return;
    if (index >= getCount() - 1) select(0, { fromPlay: true });
    playTimer = setInterval(() => {
      if (index >= getCount() - 1) {
        stopPlay();
        return;
      }
      select(index + 1, { fromPlay: true });
    }, 760);
    playButton.textContent = '❚❚';
    playButton.setAttribute('aria-label', 'Pause execution');
  }

  function miniCenter(event) {
    if (!model) return;
    const point = minimap.createSVGPoint();
    point.x = event.clientX;
    point.y = event.clientY;
    const local = point.matrixTransform(minimap.getScreenCTM().inverse());
    const { width, height } = measure();
    if (scale <= fitScale * 1.15) {
      scale = Math.min(1.5, Math.max(0.9, fitScale * 1.8));
    }
    fitMode = false;
    tx = width / 2 - local.x * scale;
    ty = height / 2 - local.y * scale;
    clampPan();
    applyTransform();
  }

  function nextPointOnLine(line) {
    const stat = (model?.lineStats || []).find(item => item.line === line);
    if (!stat || !stat.indexes?.length) return -1;
    return stat.indexes.find(pointIndex => pointIndex > index) ?? stat.indexes[0];
  }

  function jumpToLine(line) {
    const nextIndex = nextPointOnLine(Number(line));
    if (nextIndex >= 0) select(nextIndex, { emit: true, center: true });
  }

  function onPointerDown(event) {
    if (event.button !== 0 || event.target.closest('[data-close]')) return;
    drag = {
      startX: event.clientX,
      startY: event.clientY,
      x: event.clientX,
      y: event.clientY,
      tx,
      ty,
      moved: false,
      target: event.target.closest?.('.atlas-step, .atlas-line-row')
    };
    viewport.classList.add('is-dragging');
    try { viewport.setPointerCapture(event.pointerId); } catch { /* pointer capture is a progressive enhancement */ }
  }

  function onPointerMove(event) {
    if (!drag) return;
    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;
    if (Math.abs(dx) + Math.abs(dy) > 3) drag.moved = true;
    if (!drag.moved) return;
    fitMode = false;
    tx = drag.tx + dx;
    ty = drag.ty + dy;
    clampPan();
    applyTransform();
  }

  function onPointerUp(event) {
    if (!drag) return;
    const target = drag.target;
    const moved = drag.moved;
    drag = null;
    viewport.classList.remove('is-dragging');
    if (!moved && target) {
      if (target.matches('.atlas-line-row')) jumpToLine(Number(target.dataset.line));
      else select(Number(target.dataset.index), { emit: true, center: true });
    }
    try { viewport.releasePointerCapture(event.pointerId); } catch { /* already released */ }
  }

  function onWheel(event) {
    event.preventDefault();
    const factor = Math.exp(-event.deltaY * 0.0015);
    zoomAt(factor, event.clientX, event.clientY);
  }

  function onKeyDown(event) {
    if (!open) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      closeAtlas();
      return;
    }
    if (event.key === 'Tab') {
      const focusable = [...shell.querySelectorAll('button:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex="0"]')]
        .filter(element => element.getClientRects().length > 0);
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (!shell.contains(document.activeElement)) {
        event.preventDefault();
        first.focus();
      } else if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
      return;
    }
    const target = event.target;
    if (target.matches?.('input, textarea, select')) return;
    if (target.closest?.('.atlas-step') && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault();
      select(Number(target.closest('.atlas-step').dataset.index), { emit: true, center: true });
      return;
    }
    if (target.closest?.('.atlas-line-row') && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault();
      jumpToLine(Number(target.closest('.atlas-line-row').dataset.line));
      return;
    }
    if (target.closest?.('.atlas-history-dot') && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault();
      select(Number(target.closest('.atlas-history-dot').dataset.step), { emit: true, center: true });
      return;
    }
    if (target.matches?.('button')) return;
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      select(index - 1, { emit: true, center: true });
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      select(index + 1, { emit: true, center: true });
    } else if (event.key === ' ' || event.key === 'Spacebar') {
      event.preventDefault();
      togglePlay();
    } else if (event.key === '+' || event.key === '=') {
      event.preventDefault();
      zoomAt(1.22);
    } else if (event.key === '-') {
      event.preventDefault();
      zoomAt(1 / 1.22);
    } else if (event.key === '0') {
      event.preventDefault();
      fit();
    }
  }

  async function record() {
    if (!onRecord || recording) return;
    recording = true;
    recordButtons.forEach(button => { button.disabled = true; });
    const previous = statusText.textContent;
    let failed = false;
    statusText.textContent = 'Recording execution…';
    live.classList.remove('is-ready');
    try {
      await onRecord();
      refresh(true);
      index = 0;
      paintSelection();
      renderFocus();
      if (fitMode) fit();
    } catch (error) {
      failed = true;
      statusText.textContent = error?.message || 'Recording failed';
      live.classList.remove('is-ready');
    } finally {
      recording = false;
      recordButtons.forEach(button => { button.disabled = false; });
      if (!failed && !getCount()) statusText.textContent = previous || 'Waiting for a run';
    }
  }

  function action(name) {
    if (name === 'close') closeAtlas();
    else if (name === 'record') record();
    else if (name === 'fit') fit();
    else if (name === 'zoom-in') zoomAt(1.22);
    else if (name === 'zoom-out') zoomAt(1 / 1.22);
    else if (name === 'prev') select(index - 1, { emit: true, center: true });
    else if (name === 'next') select(index + 1, { emit: true, center: true });
    else if (name === 'play') togglePlay();
  }

  launch.addEventListener('click', openAtlas);
  scrim.addEventListener('click', closeAtlas);
  overlay.addEventListener('click', event => {
    const button = event.target.closest('[data-action]');
    if (button) action(button.dataset.action);
  });
  viewport.addEventListener('pointerdown', onPointerDown);
  viewport.addEventListener('pointermove', onPointerMove);
  viewport.addEventListener('pointerup', onPointerUp);
  viewport.addEventListener('pointercancel', onPointerUp);
  viewport.addEventListener('wheel', onWheel, { passive: false });
  viewport.addEventListener('dblclick', fit);
  minimap.addEventListener('click', miniCenter);
  range.addEventListener('input', () => select(Number(range.value), { emit: true, center: true }));
  document.addEventListener('keydown', onKeyDown);
  if (typeof ResizeObserver === 'function') {
    resizeObserver = new ResizeObserver(() => {
      if (!open || !model) return;
      measure();
      if (fitMode) fit();
      else {
        clampPan();
        applyTransform();
      }
    });
    resizeObserver.observe(viewport);
  }

  updateLaunch();
  emptyFocus();
  return {
    open: openAtlas,
    close: closeAtlas,
    refresh,
    syncIndex,
    launch,
    get element() { return overlay; },
    get isOpen() { return open; },
    get index() { return index; },
    destroy() {
      destroyed = true;
      stopPlay();
      closeAtlas();
      setBackgroundInert(false);
      resizeObserver?.disconnect();
      document.removeEventListener('keydown', onKeyDown);
      launch.remove();
      overlay.remove();
      document.body.classList.remove('atlas-open');
    }
  };
}
