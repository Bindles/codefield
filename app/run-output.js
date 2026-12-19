import {displayErrorText} from '../src/official-error.js';
import {applyCompilerBaseline} from './compiler-baseline-view.js';
import {buildStatusNode} from './build-status.js';
import {formatRunDiagnostics} from './run-result.js';

// A contract result has `status` and `revision` and no legacy `ok` field.
// Every legacy result keeps the existing renderer path below.
export function isRunContractResult(result) {
  return Boolean(result && typeof result === 'object' &&
    !Object.hasOwn(result, 'ok') && typeof result.status === 'string' &&
    Object.hasOwn(result, 'revision') && Object.hasOwn(result, 'diagnostics'));
}

function paintBuildStatus(node, result) {
  const previous = node?.previousElementSibling;
  if (previous?.dataset?.buildStatus === '1') previous.remove?.();
  const status = buildStatusNode(result);
  if (!status || !node?.parentNode?.insertBefore) return null;
  node.parentNode.insertBefore(status, node);
  return status;
}

/**
 * Build the visible lines for a run result. `error` now carries rustc's own
 * text for compiler failures, so a naive `[output, stderr, error]` join prints
 * the whole diagnostic twice. Keep the first occurrence of each distinct part.
 */
export function runOutputParts(result, {value = true} = {}) {
  if (!result || typeof result !== 'object') return [];
  if (isRunContractResult(result)) {
    const parts = [];
    if (result.output) parts.push(String(result.output));
    const diagnostics = formatRunDiagnostics(result.diagnostics);
    if (diagnostics) parts.push(diagnostics);
    return parts;
  }
  const parts = [];
  const add = candidate => {
    if (candidate === undefined || candidate === null) return;
    const text = String(candidate);
    const key = text.trim();
    if (!key || key === 'undefined') return;
    const normalized = parts.map(part => part.trim());
    if (normalized.includes(key)) return;
    // stderr and error usually differ only by a trailing newline, but either
    // side can carry a longer version of the same diagnostic.
    if (normalized.some(part => part.includes(key))) return;
    const covered = normalized.findIndex(part => key.includes(part));
    if (covered >= 0) parts.splice(covered, 1);
    parts.push(text);
  };
  add(result.output);
  add(result.stderr);
  if (result.ok) {
    if (value) add(result.value);
  } else {
    const errorText = displayErrorText(result) || result.error;
    add(errorText);
    if (result.error && result.error !== errorText) add(result.error);
  }
  return parts;
}

export function runOutputText(result, options) {
  return runOutputParts(result, options).join('\n') || '(no output)';
}

/**
 * Paint a run result into a single output node. Compiler failures keep the
 * compiler's block (plus its provenance row), with display-only boilerplate
 * removed; every other result uses the shared de-duplicated text. One helper
 * means a surface cannot accidentally replace the compiler with a weaker
 * summary.
 */
export function renderRunOutput(node, result, {language = '', value = true, onBaseline} = {}) {
  if (!node) return null;
  if (isRunContractResult(result)) {
    node.textContent = runOutputText(result, {value});
    paintBuildStatus(node, result);
    return null;
  }
  const baseline = applyCompilerBaseline(node, result, language || result?.language || '');
  if (baseline) {
    onBaseline?.(baseline, node);
    return baseline;
  }
  node.textContent = runOutputText(result, {value});
  paintBuildStatus(node, result);
  return null;
}
