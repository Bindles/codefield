// HV01 benchmark: 20 edit bursts on 200-line JavaScript and Python files.
// Exit status is non-zero when p95 latency is 50 ms or more, or when an old
// preview applies after a newer edit.
import {performance} from 'node:perf_hooks';
import {createLivePreviewEngine, previewProgram} from '../src/live-preview.js';

const BURSTS = 20;
const LINES = 200;
const P95_LIMIT_MS = 50;

function sourceFor(language, burst) {
  const rows = [];
  const assignments = LINES - 2;
  for (let index = 0; index < assignments; index++) {
    if (language === 'javascript') {
      rows.push(index === 0 ? 'let v0 = 0;' : `let v${index} = v${index - 1} + 1;`);
    } else {
      rows.push(index === 0 ? 'v0 = 0' : `v${index} = v${index - 1} + 1`);
    }
  }
  rows.push(language === 'javascript' ? `let burst = ${burst};` : `burst = ${burst}`);
  rows.push(language === 'javascript' ? `console.log(v${assignments - 1});` : `print(v${assignments - 1})`);
  return rows.join('\n');
}

function p95Of(values) {
  if (!values.length) return 0;
  const sorted = values.slice().sort((left, right) => left - right);
  return sorted[Math.min(sorted.length - 1, Math.ceil(sorted.length * 0.95) - 1)];
}

async function benchmark(language) {
  const durations = [];
  const state = {startedAt: 0, latestRevision: ''};
  let applied = 0;
  let staleApplies = 0;
  let supported = true;
  const engine = createLivePreviewEngine({
    apply: ({revision, preview}) => {
      applied += 1;
      if (revision !== state.latestRevision || preview?.supported !== true) staleApplies += 1;
      durations.push(performance.now() - state.startedAt);
    }
  });

  for (let burst = 0; burst < BURSTS; burst++) {
    const staleSource = sourceFor(language, -burst - 1);
    const source = sourceFor(language, burst);
    const finalPreview = previewProgram(language, source);
    supported = supported && finalPreview.supported;
    engine.schedule(language, staleSource);
    state.startedAt = performance.now();
    state.latestRevision = engine.schedule(language, source);
    await new Promise(resolve => setTimeout(resolve, 0));
  }

  const p95Ms = p95Of(durations);
  return {
    language,
    lines: LINES,
    bursts: BURSTS,
    supported,
    applied,
    staleApplies,
    p95Ms: Number(p95Ms.toFixed(3)),
    maxMs: Number(Math.max(0, ...durations).toFixed(3))
  };
}

const results = [await benchmark('javascript'), await benchmark('python')];
const ok = results.every(result =>
  result.supported && result.applied === BURSTS && result.staleApplies === 0 && result.p95Ms < P95_LIMIT_MS
);
console.log(JSON.stringify({ok, p95LimitMs: P95_LIMIT_MS, results}, null, 2));
if (!ok) process.exitCode = 1;
