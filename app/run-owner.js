// One owner for every run on a surface.
//
// Each surface (Playground, Practice) can have a manual run and an auto run.
// This module decides which one may reach the screen:
//
//   - a manual run cancels the pending auto run;
//   - a newer run cancels the older one;
//   - an auto run never starts while a manual run is pending;
//   - a result may apply only when its id is still current, it was not
//     cancelled, and the editor still holds the source revision it started on.
//
// No DOM, timers or network. app.js and practice.js use it, and the tests drive
// it through hundreds of reordered completions without a browser.

/**
 * @returns {{
 *   begin: (options?: {trigger?: string, revision?: string}) => number|null,
 *   cancel: (id: number|null, reason?: string) => boolean,
 *   isCurrent: (id: number|null) => boolean,
 *   shouldApply: (id: number|null, options?: {revisionNow?: string|null}) => boolean,
 *   settle: (id: number|null, options?: {applied?: boolean}) => boolean,
 *   currentRevision: () => string,
 *   snapshot: () => object|null,
 *   log: () => object[]
 * }}
 */
export function createRunOwner() {
  let sequence = 0;
  let current = null;
  const history = [];

  function begin({trigger = 'manual', revision = ''} = {}) {
    const kind = trigger === 'auto' ? 'auto' : 'manual';
    // An auto run must never start on top of a pending manual run. The caller
    // gets null and skips its work.
    if (kind === 'auto' && current && !current.settled && !current.cancelled && current.kind === 'manual') {
      return null;
    }
    if (current && !current.settled && !current.cancelled) {
      // A manual run cancels the pending auto preview. A newer run of the same
      // kind replaces the older one. Both stay in the log for evidence.
      current.cancelled = kind === 'manual' && current.kind === 'auto' ? 'manual' : 'superseded';
    }
    sequence += 1;
    current = {
      id: sequence,
      kind,
      revision: String(revision || ''),
      cancelled: '',
      settled: false,
      applied: false
    };
    history.push(current);
    if (history.length > 100) history.shift();
    return current.id;
  }

  function cancel(id, reason = 'cancelled') {
    if (id === null || id === undefined) return false;
    const entry = history.find(item => item.id === id);
    if (!entry || entry.settled) return false;
    entry.cancelled = String(reason || 'cancelled');
    return true;
  }

  function isCurrent(id) {
    return Boolean(current && id !== null && id !== undefined && current.id === id && !current.settled && !current.cancelled);
  }

  function shouldApply(id, {revisionNow = null} = {}) {
    if (!isCurrent(id)) return false;
    if (revisionNow !== null && current.revision && String(revisionNow) !== current.revision) return false;
    return true;
  }

  function settle(id, {applied = true} = {}) {
    if (!current || current.id !== id || current.settled) return false;
    current.settled = true;
    current.applied = applied === true && !current.cancelled;
    return true;
  }

  function currentRevision() {
    return current ? current.revision : '';
  }

  function snapshot() {
    return current ? {...current} : null;
  }

  function log() {
    return history.map(item => ({...item}));
  }

  return {begin, cancel, isCurrent, shouldApply, settle, currentRevision, snapshot, log};
}
