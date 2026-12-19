// Resource bounds for every browser run (RUN04).
//
// Pure constants and text helpers for the Playground and Practice. The browser
// workers keep self-contained copies of the cap because javascript-worker.js is
// also executed through runInNewContext in the unit tests. No DOM, timers or
// network.

export const RUN_LIMITS = Object.freeze({
  outputChars: 200_000,
  runMs: 10_000,
  startMs: 60_000,
  practiceRunMs: 8_000,
  compileMs: 45_000
});

/** Failure text when a run hits the output cap. */
export function outputLimitMessage(limit = RUN_LIMITS.outputChars) {
  const chars = Number.isFinite(limit) && limit > 0 ? Math.floor(limit) : RUN_LIMITS.outputChars;
  return `Output limit reached (${chars.toLocaleString('en-US')} characters). Run stopped.`;
}

/** Failure text when a worker run exceeds its time limit. */
export function timeoutMessage(ms = RUN_LIMITS.runMs) {
  const seconds = Math.max(0.1, (Number.isFinite(ms) && ms > 0 ? ms : RUN_LIMITS.runMs) / 1000);
  const text = Number.isInteger(seconds) ? String(seconds) : seconds.toFixed(1);
  return `Execution timed out after ${text} seconds.`;
}

/** Failure text when Practice's example worker exceeds its time limit. */
export function practiceTimeoutMessage(ms = RUN_LIMITS.practiceRunMs) {
  const seconds = Math.max(0.1, (Number.isFinite(ms) && ms > 0 ? ms : RUN_LIMITS.practiceRunMs) / 1000);
  const text = Number.isInteger(seconds) ? String(seconds) : seconds.toFixed(1);
  return `Stopped after ${text} seconds. Check for an infinite loop.`;
}

/** Visible note after a learner stops a run. */
export function stoppedNote() {
  return 'Run stopped. Press Run to try again.';
}

/** Visible status and stage text after a learner stops a run. */
export function stoppedStatus() {
  return 'STOPPED';
}

/** Live-region message when a learner stops a run. */
export function stoppedAnnouncement() {
  return 'Run stopped.';
}

/** Visible banner when Practice keeps the previous result after a stop. */
export function practiceStoppedBanner({hasOutput = false} = {}) {
  return hasOutput ? 'STOPPED · PREVIOUS RESULT KEPT' : '';
}

