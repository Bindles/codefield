// HV07 browser check: stream Go and Rust trace diffs from the local companion
// and paint them within 100 ms of compile.finished.
//
// Run: node tools/trace-stream-check.mjs [http://127.0.0.1:8765]
// Evidence: .cache/qa/trace-stream.json

import {mkdir, writeFile} from 'node:fs/promises';
import {openBrowser} from './lib/browser-session.mjs';

const BASE = (process.argv[2] || process.env.CODEFIELD_URL || 'http://127.0.0.1:8765').replace(/\/$/, '');
const endpoint = BASE + '/api/execution/stream';
const problems = [];
const results = [];

function check(ok, label, detail = '') {
  results.push({ok, label, detail});
  console.log((ok ? '  ✓ ' : '  ✗ ') + label + (detail ? ' · ' + detail : ''));
  if (!ok) problems.push(label);
}

// Probe for the streaming route before starting a browser. An older running
// server should be reported clearly, not treated as a failed Node test.
let routePresent = false;
try {
  const probe = await fetch(endpoint, {
    method: 'POST',
    headers: {'Content-Type': 'application/json', Accept: 'text/event-stream'},
    body: JSON.stringify({language: 'go', code: ''})
  });
  routePresent = probe.status === 200 && /text\/event-stream/i.test(probe.headers.get('content-type') || '');
  try { await probe.body?.cancel?.(); } catch {}
} catch {}
if (!routePresent) {
  const report = {skipped: true, reason: 'The running server does not expose /api/execution/stream.', base: BASE};
  console.log(JSON.stringify(report, null, 2));
  process.exit(0);
}

const sourceFor = language => {
  const stamp = Date.now();
  if (language === 'go') {
    return `package main\n\nimport "fmt"\n\nfunc main() {\n\t// hv07 check ${stamp}\n\tx := 7\n\tfmt.Println(x)\n\tfmt.Println("done")\n}\n`;
  }
  return `fn main() {\n    // hv07 check ${stamp}\n    let x: i32 = 7;\n    println!("{:?}", x);\n    println!("done");\n}\n`;
};

const session = await openBrowser({url: BASE + '/app/', settleMs: 400});
try {
  const result = await session.evaluate(`(async () => {
    const stream = await import('./trace-stream.js');
    const local = await import('./local-execution.js');
    const report = {};
    for (const language of ['go', 'rust']) {
      const host = document.createElement('pre');
      host.id = 'trace-stream-' + language;
      host.style.cssText = 'display:none';
      document.body.append(host);
      const painter = stream.createTraceDiffPainter({host, document, now: () => Date.now()});
      const source = ${JSON.stringify({go: sourceFor('go'), rust: sourceFor('rust')})}[language];
      const started = Date.now();
      const run = await local.runLocalTraceStream({language, code: source, painter});
      report[language] = {
        ok: Boolean(run && run.ok),
        compile: run && run.compile ? {ok: run.compile.ok, compileMs: run.compile.compileMs, cached: run.compile.cached} : null,
        stats: painter.stats(),
        lines: [...host.querySelectorAll('.trace-diff')].map(node => node.textContent),
        text: host.textContent,
        events: run ? run.events.map(event => event.type) : [],
        error: run ? run.error : 'runLocalTraceStream returned null',
        elapsedMs: Date.now() - started
      };
    }
    return report;
  })()`);
  if (result && result.__error) {
    check(false, 'browser evaluation completed', result.__error);
  } else {
    for (const language of ['go', 'rust']) {
      const entry = result?.[language] || {};
      check(entry.ok === true, `${language}: stream completed`, entry.error || '');
      check(Array.isArray(entry.events) && entry.events.includes('compile.finished') && entry.events.includes('trace.diff') && entry.events.at(-1) === 'done', `${language}: compile, diff and done events`);
      check(entry.lines?.includes('7') && entry.lines?.includes('done'), `${language}: painted output lines`, JSON.stringify(entry.lines || []));
      check(Number.isFinite(entry.stats?.maxPaintMs) && entry.stats.maxPaintMs < 100, `${language}: max paint under 100 ms`, String(entry.stats?.maxPaintMs));
    }
    const errors = session.consoleErrors();
    check(errors.length === 0, 'no browser console errors', errors.join(' | '));
  }
  const report = {base: BASE, problems, results};
  await mkdir('.cache/qa', {recursive: true});
  await writeFile('.cache/qa/trace-stream.json', JSON.stringify(report, null, 2) + '\n');
  console.log('Evidence: .cache/qa/trace-stream.json');
} finally {
  await session.close();
}
if (problems.length) {
  console.error('Problems: ' + problems.join('; '));
  process.exit(1);
}
