// Bug Hunt model.
//
// A pack is broken starter code plus a handful of failing cases and one
// reference diagnosis. The learner fixes the code, then names the root cause.
// Running the cases uses the same language workers as the practice workspace;
// this module only builds the harness and reads its sentinel line.

const SENTINEL = '__CF_BUG__';

function casesPayload(pack) {
  return JSON.stringify((Array.isArray(pack?.tests) ? pack.tests : []).map(test => ({
    name: String(test.name || ''),
    args: Array.isArray(test.args) ? test.args : []
  })));
}

/** Build a runnable program that prints one JSON line of case results. */
export function buildBugHarness(pack, code) {
  if (!pack?.functionName) throw new Error('A bug pack needs a function name.');
  const source = String(code ?? '');
  const payload = casesPayload(pack);
  if (pack.language === 'python') {
    return `${source}

# Codefield bug-hunt harness
import json as __cf_bug_json

def __cf_bug_encode(value):
    if isinstance(value, float) and (value != value or value in (float('inf'), float('-inf'))):
        return {"type": "number", "text": str(value)}
    try:
        return {"type": "json", "text": __cf_bug_json.dumps(value)}
    except Exception:
        return {"type": "text", "text": str(value)}

__cf_bug_cases = __cf_bug_json.loads(${JSON.stringify(payload)})
__cf_bug_results = []
for __cf_bug_item in __cf_bug_cases:
    try:
        __cf_bug_actual = ${pack.functionName}(*__cf_bug_item["args"])
        __cf_bug_results.append({"name": __cf_bug_item["name"], "actual": __cf_bug_encode(__cf_bug_actual), "error": ""})
    except Exception as __cf_bug_error:
        __cf_bug_results.append({"name": __cf_bug_item["name"], "actual": None, "error": str(__cf_bug_error)})
print("${SENTINEL}" + __cf_bug_json.dumps(__cf_bug_results))
`;
  }
  if (pack.language === 'ruby') {
    return `${source}

# Codefield bug-hunt harness
require 'json'
__cf_bug_cases = JSON.parse(${JSON.stringify(payload)})
__cf_bug_results = __cf_bug_cases.map do |item|
  begin
    __cf_bug_actual = ${pack.functionName}(*item['args'])
    __cf_bug_text = begin JSON.generate(__cf_bug_actual) rescue __cf_bug_actual.to_s end
    {name: item['name'], actual: {type: 'json', text: __cf_bug_text}, error: ''}
  rescue => error
    {name: item['name'], actual: nil, error: error.message}
  end
end
puts "${SENTINEL}" + JSON.generate(__cf_bug_results)
`;
  }
  return `${source}

// Codefield bug-hunt harness
function __cfBugEncode(value) {
  if (typeof value === 'number' && !Number.isFinite(value)) {
    return {__type: 'number', text: String(value)};
  }
  try {
    const text = JSON.stringify(value);
    return text === undefined ? {__type: 'undefined'} : {__type: 'json', text};
  } catch {
    return {__type: 'text', text: String(value)};
  }
}
const __cfBugCases = ${payload};
const __cfBugResults = __cfBugCases.map(item => {
  try {
    const actual = ${pack.functionName}(...item.args);
    return {name: item.name, actual: __cfBugEncode(actual), error: ''};
  } catch (error) {
    return {name: item.name, actual: null, error: String(error && error.message || error)};
  }
});
console.log('${SENTINEL}' + JSON.stringify(__cfBugResults));
`;
}

function decodeActual(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return value;
  if (value.__type === 'undefined') return undefined;
  const type = value.__type || value.type;
  const text = value.text;
  if (type === 'json') {
    try { return JSON.parse(text); } catch { return text; }
  }
  if (type === 'number') return Number(text);
  if (type === 'text') return text;
  return value;
}

/** Readable rendering for values JSON cannot represent (NaN, Infinity, undefined). */
export function displayBugValue(value) {
  if (value === undefined) return 'undefined';
  if (typeof value === 'number' && !Number.isFinite(value)) return String(value);
  try { return JSON.stringify(value) ?? String(value); } catch { return String(value); }
}

/** Read the last sentinel line. Returns null when the program never reached it. */
export function parseBugResults(output) {
  const lines = String(output ?? '').split(/\r?\n/);
  for (let index = lines.length - 1; index >= 0; index -= 1) {
    const line = lines[index].trim();
    if (!line.startsWith(SENTINEL)) continue;
    try {
      const rows = JSON.parse(line.slice(SENTINEL.length));
      if (!Array.isArray(rows)) return null;
      return rows.map(row => ({
        name: String(row?.name || ''),
        actual: decodeActual(row?.actual),
        error: String(row?.error || '')
      }));
    } catch {
      return null;
    }
  }
  return null;
}

function canonical(value) {
  if (value === undefined) return 'undefined';
  if (value === null) return 'null';
  if (Array.isArray(value)) return '[' + value.map(canonical).join(',') + ']';
  if (typeof value === 'object') {
    return '{' + Object.keys(value).sort().map(key => JSON.stringify(key) + ':' + canonical(value[key])).join(',') + '}';
  }
  if (typeof value === 'number' && Number.isNaN(value)) return 'NaN';
  return JSON.stringify(value) ?? String(value);
}

export function sameValue(left, right) {
  return canonical(left) === canonical(right);
}

/** Pair the harness rows with the authored expectations. */
export function evaluateBugPack(pack, rows) {
  const tests = Array.isArray(pack?.tests) ? pack.tests : [];
  const results = tests.map((test, index) => {
    const row = Array.isArray(rows) ? rows[index] : null;
    return {
      name: test.name,
      args: test.args,
      expected: test.expected,
      actual: row ? row.actual : undefined,
      error: row?.error || '',
      passed: Boolean(row) && !row.error && sameValue(row.actual, test.expected)
    };
  });
  return {
    results,
    passed: results.length > 0 && results.every(row => row.passed),
    passedCount: results.filter(row => row.passed).length,
    total: results.length
  };
}

function normalizeWords(value) {
  return String(value ?? '')
    .toLowerCase()
    .replace(/[’']/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * A diagnosis is prose, so "correct" would be dishonest. We report which
 * reference ideas it named and require two of them before calling it a match.
 */
export function diagnosisMatch(pack, text) {
  const terms = (Array.isArray(pack?.diagnosisTerms) ? pack.diagnosisTerms : [])
    .map(term => ({term, normalized: normalizeWords(term)}))
    .filter(item => item.normalized);
  const answer = ' ' + normalizeWords(text) + ' ';
  const matched = terms.filter(item => answer.includes(' ' + item.normalized + ' '));
  const needed = Math.min(2, Math.max(1, terms.length));
  return {
    matched: matched.length >= needed,
    matchedTerms: matched.map(item => item.term),
    totalTerms: terms.length,
    needed,
    coverage: terms.length ? matched.length / terms.length : 0
  };
}

