// Run result stability helpers (RUN03).
//
// Pure text and state helpers shared by Playground and Practice. No DOM,
// timers or network. The UI keeps its previous output visible while a run is
// busy, labels it stale, and sends one concise completion announcement.

export const STALE_RUN_NOTE = 'The code changed during that run. Press Run again for the new code.';
export const STALE_DRAFT_NOTE = 'The draft changed. Run again for a result from this code.';

/**
 * Visible status for the Playground output header.
 * A busy rerun keeps the previous output and marks it stale.
 */
export function outputStatusLabel({busy = false, stale = false, hasOutput = false} = {}) {
  if (busy) return hasOutput ? 'RUNNING · PREVIOUS OUTPUT STALE' : 'RUNNING';
  if (stale) return 'STALE';
  return '';
}

/**
 * Visible status text for Practice while a manual run is busy.
 */
export function practiceRunStatus({hasOutput = false} = {}) {
  return hasOutput ? 'Running · previous result is stale' : 'Running…';
}

/**
 * Visible banner inside the Practice Tests pane while old results are shown.
 */
export function practiceStaleBanner({busy = false, hasOutput = false} = {}) {
  if (!hasOutput) return '';
  return busy
    ? 'RUNNING · PREVIOUS RESULT IS STALE'
    : 'STALE · PREVIOUS RESULT IS FROM AN EARLIER DRAFT';
}

/**
 * One concise screen-reader message for a completed manual run.
 * Callers send this to a single live region so completion is heard once.
 */
export function completionAnnouncement({surface = 'playground', ok = true, error = '', passed = null, total = null} = {}) {
  const reason = shortReason(error);
  if (!ok) return reason ? 'Run failed. ' + reason : 'Run failed.';
  if (surface === 'practice' && Number.isFinite(passed) && Number.isFinite(total) && total > 0) {
    const noun = total === 1 ? 'example' : 'examples';
    return `Run complete. ${passed} of ${total} ${noun} passed.`;
  }
  return surface === 'practice'
    ? 'Run complete. Examples finished.'
    : 'Run complete. Program finished.';
}

/** One concise screen-reader message when a late result is dropped. */
export function staleAnnouncement(source = 'run') {
  return source === 'draft'
    ? 'Draft changed. The previous result is stale.'
    : 'Run result dropped because the code changed. The previous output is stale.';
}

/** Short error reason for a live announcement: first line, bounded length. */
export function shortReason(error, limit = 140) {
  const line = String(error ?? '').split(/\r?\n/).map(part => part.trim()).find(Boolean) || '';
  if (!line) return '';
  const max = Math.max(20, Number.isFinite(limit) ? limit : 140);
  return line.length <= max ? line : line.slice(0, max - 1).trimEnd() + '…';
}
