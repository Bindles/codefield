import { copyText } from './clipboard.js';
import {compilerBaseline} from '../src/compiler-baseline.js';
import {buildStatusNode} from './build-status.js';

export {buildStatusText} from './build-status.js';

const COMPANION = 'compiler-baseline-guide';
const originalTitles = new WeakMap();

function removeBuildStatus(node) {
  const previous = node?.previousElementSibling;
  if (previous?.dataset?.buildStatus === '1') previous.remove?.();
}

function removeCompanion(node) {
  const previous = node?.previousElementSibling;
  if (previous?.dataset?.compilerCompanion === '1') previous.remove?.();
}

function companionFor(baseline, result) {
  const guide = document.createElement('div');
  guide.className = COMPANION;
  guide.dataset.compilerCompanion = '1';
  guide.setAttribute('role', 'note');
  guide.setAttribute('aria-label', `${baseline.tool} diagnostic metadata`);

  const identity = document.createElement('div');
  identity.className = 'compiler-baseline-identity';
  const tool = document.createElement('span');
  tool.className = 'compiler-baseline-tool';
  tool.textContent = baseline.tool.toUpperCase() + ' ';
  const label = document.createElement('strong');
  label.className = 'compiler-baseline-label';
  label.textContent = [baseline.code, baseline.location].filter(Boolean).join(' · ') || 'compiler diagnostic';
  const note = document.createElement('span');
  note.className = 'compiler-baseline-note';
  note.textContent = baseline.exact === false ? '· Structured compiler diagnostic' : '· Compiler output · boilerplate removed';
  identity.append(tool, label, note);
  const status = buildStatusNode(result);
  if (status) identity.append(status);

  const actions = document.createElement('div');
  actions.className = 'compiler-baseline-actions';
  if (baseline.reference) {
    const reference = document.createElement('a');
    reference.className = 'compiler-baseline-reference';
    reference.href = baseline.reference;
    reference.target = '_blank';
    reference.rel = 'noopener noreferrer';
    reference.textContent = 'Rust error index ↗';
    reference.title = `Official documentation for ${baseline.code}`;
    actions.append(reference);
  }
  const copy = document.createElement('button');
  copy.type = 'button';
  copy.className = 'compiler-baseline-copy';
  copy.textContent = 'Copy compiler output';
  copy.onclick = async () => {
    if (await copyText(baseline.displayText || baseline.text)) {
      copy.textContent = 'Copied';
    } else {
      copy.textContent = 'Select the text';
      copy.disabled = true;
    }
  };
  actions.append(copy);
  guide.append(identity, actions);
  return guide;
}

function insertCompanion(node, baseline, result) {
  removeCompanion(node);
  const guide = companionFor(baseline, result);
  if (node.parentNode?.insertBefore) node.parentNode.insertBefore(guide, node);
  else node.before?.(guide);
  return guide;
}

export function revealCompilerNode(node, {offset = 76} = {}) {
  if (!node || typeof node.getBoundingClientRect !== 'function') return;
  const box = node.getBoundingClientRect();
  if (box.top >= offset && box.bottom <= window.innerHeight - 8) return;
  node.style.scrollMarginTop = `${offset}px`;
  node.scrollIntoView({
    block: 'start',
    behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
  });
}

export function clearCompilerBaseline(node) {
  if (!node) return;
  removeCompanion(node);
  removeBuildStatus(node);
  node.classList.remove('compiler-baseline');
  if (node.dataset) {
    for (const key of ['compiler', 'compilerLabel', 'compilerCode', 'compilerLocation', 'compilerReference', 'compilerLine']) {
      delete node.dataset[key];
    }
  }
  // The diagnostic text is the accessible content. Never remove a caller's
  // own label or title when the compiler presentation is cleared; restore the
  // title the node had before the compiler block replaced it.
  if (originalTitles.has(node)) {
    const title = originalTitles.get(node);
    if (title) node.setAttribute('title', title);
    else node.removeAttribute?.('title');
    originalTitles.delete(node);
  }
}

function paint(node, baseline) {
  node.textContent = baseline.displayText || baseline.text;
  node.classList.add('compiler-baseline');
  node.dataset.compiler = baseline.tool;
  if (baseline.label) node.dataset.compilerLabel = baseline.label;
  if (baseline.code) node.dataset.compilerCode = baseline.code;
  if (baseline.location) node.dataset.compilerLocation = baseline.location;
  if (baseline.reference) node.dataset.compilerReference = baseline.reference;
  if (Number.isInteger(baseline.line)) node.dataset.compilerLine = String(baseline.line);
  if (!originalTitles.has(node)) originalTitles.set(node, node.getAttribute?.('title') || '');
  node.setAttribute('title', `${baseline.label || baseline.tool} — ${baseline.exact === false ? 'compiler diagnostic' : 'compiler output'}`);
}

/**
 * Apply the compiler's own text to an existing output element and add a small
 * provenance row. The row never repeats the diagnostic; it only names the tool,
 * its source span, and the official error-code page, plus a copy action. The
 * displayed and copied text drops compiler banners and generic footer lines.
 */
export function applyCompilerBaseline(node, result, language = '') {
  if (!node) return null;
  const baseline = compilerBaseline(result, language);
  if (!baseline) {
    clearCompilerBaseline(node);
    return null;
  }
  removeBuildStatus(node);
  insertCompanion(node, baseline, result);
  paint(node, baseline);
  return baseline;
}

/**
 * Append a compiler-first output block. The caller owns placement and can use
 * onShown to reveal its pane before the learner is expected to read it.
 */
export function showCompilerBaseline(host, result, language = '', {className = '', onShown} = {}) {
  if (!host) return null;
  const baseline = compilerBaseline(result, language);
  if (!baseline) return null;
  const node = document.createElement('pre');
  node.className = ['compiler-baseline', className].filter(Boolean).join(' ');
  for (const old of host.querySelectorAll?.('[data-compiler-companion]') || []) old.remove();
  for (const old of [...(host.children || [])]) if (old.dataset?.buildStatus === '1') old.remove?.();
  const guide = companionFor(baseline, result);
  paint(node, baseline);
  host.append(guide, node);
  onShown?.(node, baseline);
  return {node, baseline, guide};
}
