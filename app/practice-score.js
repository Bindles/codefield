// Practice run scoring (LC01).
//
// The denominator is the number of published tests, not the number of rows
// that happened to run. A skipped test, an exception, or a stale source
// revision can never produce a pass.

const FIX_TESTS = 'Fix the failing tests and run again.';

export function practiceVerdictState(score, results = [], { loadError = false } = {}) {
  if (loadError) return 'error';
  if (!score || score.status === 'empty') return 'idle';
  if (score.status === 'pass') return 'pass';
  const rows = Array.isArray(results) ? results : [];
  const scored = rows.some(row => row && (
    row.passed === true || row.passed === false || row.skipped === true
    || row.error || row.exception === true
    || row.status === 'skipped' || row.status === 'error' || row.status === 'exception'
  ));
  return scored ? 'fail' : 'self';
}

export function scorePracticeRun({
  results = [],
  total = 0,
  stale = false,
  sourceRevision = '',
  currentRevision = ''
} = {}) {
  const rows = Array.isArray(results)
    ? results.filter(row => row && typeof row === 'object')
    : [];
  const denominator = Math.max(0, Math.floor(Number(total) || 0), rows.length);

  let passed = 0;
  let failed = 0;
  let errors = 0;
  let skipped = 0;

  for (const row of rows) {
    const isSkipped = row.skipped === true || row.status === 'skipped';
    if (isSkipped) {
      skipped += 1;
      continue;
    }
    const isError = Boolean(row.error)
      || row.exception === true
      || row.status === 'error'
      || row.status === 'exception';
    if (isError) {
      errors += 1;
      continue;
    }
    if (row.passed === true) passed += 1;
    else if (row.passed === false) failed += 1;
  }

  const revisionMismatch = Boolean(sourceRevision && currentRevision && sourceRevision !== currentRevision);
  const isStale = Boolean(stale) || revisionMismatch;
  const sourceBound = !isStale;

  let status;
  if (isStale) status = 'stale';
  else if (denominator === 0) status = 'empty';
  else if (passed === denominator && failed === 0 && errors === 0 && skipped === 0) status = 'pass';
  else if (passed > 0) status = 'partial';
  else status = 'fail';

  let nextAction;
  if (status === 'stale') nextAction = 'Run again on the current code.';
  else if (status === 'empty') nextAction = 'Add a test case and run again.';
  else if (status === 'pass') nextAction = 'All tests passed.';
  else if (errors > 0 && failed === 0 && skipped === 0) nextAction = 'Fix the runtime error and run again.';
  else if (skipped > 0 && failed === 0 && errors === 0) nextAction = 'Run the skipped tests and try again.';
  else nextAction = FIX_TESTS;

  const percent = denominator > 0
    ? Math.min(100, Math.max(0, Math.round((passed / denominator) * 100)))
    : 0;

  return {
    status,
    passed,
    failed,
    errors,
    skipped,
    stale: isStale,
    total: denominator,
    denominator,
    percent,
    nextAction,
    sourceBound
  };
}
