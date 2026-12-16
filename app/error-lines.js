// Editor error-line collection shared by the Playground error paths and the
// voice/Learn/Practice pages. This module has no imports so pages that only
// need line numbers do not pull the full compact-error diagnostic UI in.
export function errorLinesFor(result, baseline = null, {max = 8} = {}) {
  const limit = Number.isInteger(max) && max > 0 ? max : 8;
  const lines = [];
  const add = value => {
    const line = Number(value);
    if (!Number.isInteger(line) || line < 1 || lines.includes(line)) return;
    lines.push(line);
  };
  const issues = [
    ...(Array.isArray(result?.diagnostics) ? result.diagnostics : []),
    ...(Array.isArray(result?.official?.issues) ? result.official.issues : [])
  ];
  for (const issue of issues) {
    if (!issue || typeof issue !== 'object') continue;
    const severity = String(issue.severity || 'error').toLowerCase();
    if (severity === 'warning' || severity === 'note' || severity === 'info') continue;
    add(issue.line);
  }
  add(baseline?.line);
  return lines.slice(0, limit);
}
