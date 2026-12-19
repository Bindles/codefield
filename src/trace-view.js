// Trace 2.0 view model.
//
// Hosts own layout; this module owns selection, filtering, navigation, source
// peek, and stale checks. It has no DOM and never parses raw runtime output.

import { sourceVersion } from './trace-contract.js';

export const TRACE_FILTERS = Object.freeze(['all', 'changes', 'calls', 'output', 'errors']);
export const TRACE_PANEL_STATES = Object.freeze(['empty', 'stale', 'unsupported', 'error', 'truncated', 'no-change', 'ready']);

/**
 * One state for the shared Trace panel. A stale source always wins: an edited
 * source never shows an old trace as if it were current.
 */
export function tracePanelState(trace, {source = null, supported = true} = {}) {
  const steps = Array.isArray(trace?.steps) ? trace.steps : [];
  const inferredSteps = steps.filter(step => step?.inferred === true).length;
  const base = {
    stale: false,
    truncated: false,
    truncatedKinds: [],
    inferredSteps,
    hasChanges: false,
    canStep: false,
    canRecord: true
  };
  if (!trace) {
    return {
      ...base,
      state: 'empty',
      title: 'No trace yet',
      message: 'Record a run to see each step.'
    };
  }
  const truncatedKinds = trace.truncated && typeof trace.truncated === 'object'
    ? Object.keys(trace.truncated).filter(key => trace.truncated[key])
    : [];
  const hasChanges = steps.some(step => Array.isArray(step?.changes) && step.changes.length > 0);
  const stale = source !== null && source !== undefined && Boolean(trace.sourceVersion) && trace.sourceVersion !== sourceVersion(source);
  if (stale) {
    return {
      ...base,
      state: 'stale',
      title: 'Source changed',
      message: 'This trace belongs to an earlier version of the source. Record again to refresh it.',
      stale: true
    };
  }
  if (!supported || trace.status === 'unsupported') {
    return {
      ...base,
      state: 'unsupported',
      title: 'Trace is not available',
      message: 'This language or item cannot record structured trace steps.'
    };
  }
  if (trace.status === 'error' || trace.error) {
    return {
      ...base,
      state: 'error',
      title: 'Run ended with an error',
      message: 'The steps before the error are still available.',
      inferredSteps,
      hasChanges,
      truncatedKinds,
      canStep: steps.length > 0
    };
  }
  if (trace.status === 'truncated' || truncatedKinds.length) {
    return {
      ...base,
      state: 'truncated',
      title: 'Trace is incomplete',
      message: 'The recording reached a limit. The steps shown are the recorded ones.',
      truncated: true,
      truncatedKinds,
      hasChanges,
      canStep: steps.length > 0
    };
  }
  if (!hasChanges) {
    return {
      ...base,
      state: 'no-change',
      title: 'No tracked values changed',
      message: 'The run finished without a changed variable. Calls and output may still be present.',
      inferredSteps,
      hasChanges,
      canStep: steps.length > 0
    };
  }
  return {
    ...base,
    state: 'ready',
    title: 'Trace ready',
    message: 'Use the steps to follow the recorded values.',
    inferredSteps,
    hasChanges,
    canStep: steps.length > 0
  };
}

function matchesFilter(step, filter) {
  if (filter === 'changes') return Array.isArray(step.changes) && step.changes.length > 0;
  if (filter === 'calls') return step.event === 'call' || step.event === 'return';
  if (filter === 'output') return step.event === 'output' || Boolean(step.outputDelta);
  if (filter === 'errors') return step.event === 'exception' || Boolean(step.error);
  return true;
}

export function createTraceView(trace, options = {}) {
  let current = trace || null;
  let filter = TRACE_FILTERS.includes(options.filter) ? options.filter : 'all';
  let selectedId = options.selectedId ?? current?.steps?.[0]?.id ?? null;

  function steps() {
    return Array.isArray(current?.steps) ? current.steps : [];
  }

  function indexOf(id) {
    return steps().findIndex(step => step.id === id);
  }

  function selectedIndex() {
    const index = indexOf(selectedId);
    return index >= 0 ? index : 0;
  }

  function selectedStep() {
    return steps()[selectedIndex()] || null;
  }

  function select(id) {
    if (indexOf(id) < 0) return selectedStep();
    selectedId = id;
    return selectedStep();
  }

  function selectIndex(index) {
    const list = steps();
    if (!list.length) return null;
    const next = Math.max(0, Math.min(list.length - 1, Number(index) || 0));
    selectedId = list[next].id;
    return list[next];
  }

  function visibleSteps() {
    const list = steps().filter(step => matchesFilter(step, filter));
    if (filter === 'all' || list.some(step => step.id === selectedId)) return list;
    const pinned = selectedStep();
    return pinned ? [{ ...pinned, pinned: true }, ...list] : list;
  }

  function stepAt(offset) {
    const list = steps();
    if (!list.length) return null;
    return list[Math.max(0, Math.min(list.length - 1, selectedIndex() + offset))] || null;
  }

  function nextMatching(predicate) {
    const list = steps();
    for (let index = selectedIndex() + 1; index < list.length; index++) {
      if (predicate(list[index])) return list[index];
    }
    return null;
  }

  function sourcePeek(source, radius = 1) {
    const step = selectedStep();
    if (!step || !Number.isInteger(step.line)) return null;
    const lines = String(source ?? '').split('\n');
    const from = Math.max(1, step.line - radius);
    const to = Math.min(lines.length, step.line + radius);
    return {
      line: step.line,
      from,
      to,
      lines: lines.slice(from - 1, to).map((text, index) => ({
        line: from + index,
        text,
        active: from + index === step.line
      }))
    };
  }

  function stale(source) {
    return Boolean(current && current.sourceVersion && current.sourceVersion !== sourceVersion(source));
  }

  function outputBeforeSelected() {
    return steps()
      .slice(0, selectedIndex() + 1)
      .map(step => step.outputDelta || '')
      .join('');
  }

  return {
    get trace() { return current; },
    get filter() { return filter; },
    get selectedId() { return selectedId; },
    get selectedIndex() { return selectedIndex(); },
    get stepCount() { return steps().length; },
    selectedStep,
    select,
    selectIndex,
    visibleSteps,
    next: () => stepAt(1),
    previous: () => stepAt(-1),
    nextChange: () => nextMatching(step => Array.isArray(step.changes) && step.changes.length > 0),
    nextCall: () => nextMatching(step => step.event === 'call' || step.event === 'return'),
    setFilter(next) {
      if (TRACE_FILTERS.includes(next)) filter = next;
      return filter;
    },
    setTrace(next) {
      current = next || null;
      selectedId = current?.steps?.[0]?.id ?? null;
      return selectedStep();
    },
    sourcePeek,
    stale,
    panelState({source = null, supported = true} = {}) {
      return tracePanelState(current, {source, supported});
    },
    outputBeforeSelected
  };
}
