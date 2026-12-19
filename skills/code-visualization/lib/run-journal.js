// Run journal: one record for every program run on a surface.
//
// A race is easier to prove than to describe. Every run gets a stable id, the
// source revision it started from and the output that reached the screen. The
// snapshot lists the runs that broke an ordering rule, so a check can point at
// the exact run instead of a vague "sometimes the old result wins".
//
// The journal keeps no timers, touches no DOM and sends nothing. A surface may
// keep the last 200 runs and expose the snapshot for local checks only.

const DEFAULT_LIMIT = 200;
const OUTPUT_LIMIT = 400;

/** Stable opaque source identity. Same input, same revision. */
export function sourceRevision(source) {
  const text = String(source ?? '');
  let hash = 0x811c9dc5;
  for (let index = 0; index < text.length; index++) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return 'rev-' + (hash >>> 0).toString(16).padStart(8, '0');
}

function clean(value, limit = OUTPUT_LIMIT) {
  const text = String(value ?? '');
  return text.length > limit ? text.slice(0, limit) + '…' : text;
}

export function createRunJournal({limit = DEFAULT_LIMIT, now = () => Date.now()} = {}) {
  const entries = [];
  const counters = new Map();
  let sequence = 0;

  function begin({surface = 'playground', revision = '', language = '', trigger = 'manual', label = '', traceId = ''} = {}) {
    sequence += 1;
    const kind = trigger === 'auto' ? 'a' : 'm';
    const counterKey = surface + ':' + kind;
    const ordinal = (counters.get(counterKey) || 0) + 1;
    counters.set(counterKey, ordinal);
    const entry = {
      id: surface + '-' + kind + ordinal,
      sequence,
      ordinal,
      surface,
      revision: String(revision ?? ''),
      language: String(language ?? ''),
      trigger: trigger === 'auto' ? 'auto' : 'manual',
      label: clean(label, 80),
      traceId: clean(traceId, 120),
      startedAt: now(),
      settledAt: null,
      settled: false,
      applied: false,
      applies: 0,
      status: 'pending',
      output: '',
      revisionNow: null
    };
    entries.push(entry);
    if (entries.length > limit) entries.splice(0, entries.length - limit);
    return entry.id;
  }

  function settle(id, {status = 'ok', output = '', revisionNow = null, applied = true} = {}) {
    const entry = entries.find(item => item.id === id);
    if (!entry) return null;
    entry.settled = true;
    entry.status = String(status);
    entry.output = clean(output);
    entry.revisionNow = revisionNow === null ? null : String(revisionNow);
    if (applied) {
      entry.applies += 1;
      entry.applied = true;
    }
    if (entry.settledAt === null) entry.settledAt = now();
    return entry.id;
  }

  function apply(id, {output = '', revisionNow = null} = {}) {
    return settle(id, {status: 'ok', output, revisionNow, applied: true});
  }

  function release(id, {status = 'cancelled', revisionNow = null} = {}) {
    return settle(id, {status, output: '', revisionNow, applied: false});
  }

  function violations() {
    const seen = new Set();
    const list = [];
    const push = item => {
      const key = item.kind + ':' + item.id;
      if (seen.has(key)) return;
      seen.add(key);
      list.push(item);
    };
    const finished = entries.filter(item => item.settled);

    for (const entry of finished) {
      if (entry.applied && entry.revision && entry.revisionNow && entry.revision !== entry.revisionNow) {
        push({
          kind: 'stale-apply',
          id: entry.id,
          surface: entry.surface,
          trigger: entry.trigger,
          startedRevision: entry.revision,
          editorRevisionAtApply: entry.revisionNow
        });
      }
      if (entry.applies > 1) {
        push({kind: 'duplicate-apply', id: entry.id, surface: entry.surface, applies: entry.applies});
      }
      if (!entry.applied) continue;
      const later = finished.filter(other =>
        other.surface === entry.surface && other.sequence > entry.sequence && other.applied &&
        other.settledAt !== null && other.settledAt < entry.settledAt
      );
      if (later.length) {
        push({
          kind: 'late-apply',
          id: entry.id,
          surface: entry.surface,
          trigger: entry.trigger,
          appliedAfter: later.map(other => other.id)
        });
      }
    }

    for (const entry of finished) {
      if (!entry.applied || entry.trigger !== 'auto') continue;
      const manual = finished.find(other =>
        other.surface === entry.surface && other.trigger === 'manual' &&
        other.sequence > entry.sequence && other.startedAt <= entry.settledAt
      );
      if (manual) {
        push({kind: 'auto-not-cancelled', id: entry.id, surface: entry.surface, manualId: manual.id});
      }
    }

    return list;
  }

  function snapshot() {
    return {
      limit,
      total: entries.length,
      pending: entries.filter(item => !item.settled).map(item => item.id),
      counts: entries.reduce((counts, item) => {
        counts[item.surface] = (counts[item.surface] || 0) + 1;
        return counts;
      }, {}),
      entries: entries.map(item => ({...item})),
      violations: violations()
    };
  }

  function reset() {
    entries.length = 0;
    counters.clear();
    sequence = 0;
  }

  return {begin, settle, apply, release, snapshot, reset, violations};
}
