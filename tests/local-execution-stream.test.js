import test from 'node:test';
import assert from 'node:assert/strict';
import {readdir} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {join} from 'node:path';
import {runLocalStream} from '../server/execution.js';
import {runLocalTraceStream} from '../app/local-execution.js';

const CACHE_ROOT = join(process.cwd(), '.cache', 'execution');

function types(events) {
  return events.map(event => event.type);
}

async function stagingDirs() {
  if (!existsSync(CACHE_ROOT)) return [];
  const entries = await readdir(CACHE_ROOT, {withFileTypes: true});
  return entries.filter(entry => entry.name.startsWith('build-')).map(entry => entry.name).sort();
}

async function assertNoNewStaging(before) {
  const after = await stagingDirs();
  const created = after.filter(name => !before.includes(name));
  assert.deepEqual(created, [], 'a new staging directory was left behind');
}

test('runLocalStream compiles and streams Go trace diffs', {timeout: 120_000}, async () => {
  const beforeStaging = await stagingDirs();
  const source = `package main\n\nimport "fmt"\n\nfunc main() {\n\t// hv07 go ${process.pid} ${Date.now()}\n\tx := 7\n\tfmt.Println(x)\n\tfmt.Println("done")\n}\n`;
  const events = [];
  const summary = await runLocalStream({language: 'go', code: source, onEvent: event => events.push(event)});
  assert.equal(summary.ok, true);
  assert.equal(summary.language, 'go');
  assert.equal(summary.exitCode, 0);
  assert.equal(events[0].type, 'compile.started');
  assert.equal(events[1].type, 'compile.finished');
  assert.equal(events[1].ok, true);
  const finishedIndex = events.findIndex(event => event.type === 'run.finished');
  const diffs = events.filter(event => event.type === 'trace.diff');
  assert.ok(diffs.length >= 2, 'expected streamed Go output lines');
  assert.deepEqual(diffs.map(event => event.text), ['7', 'done']);
  assert.ok(diffs.every(event => event.stream === 'stdout' && event.line >= 1 && Number.isFinite(event.at)));
  assert.ok(diffs.every(event => event.at >= events[1].at));
  assert.ok(finishedIndex > events.indexOf(diffs[0]));
  assert.equal(events.at(-1).type, 'done');
  assert.equal(events.at(-1).ok, true);
  assert.equal(events[finishedIndex].ok, true);
  assert.equal(events[finishedIndex].exitCode, 0);
  await assertNoNewStaging(beforeStaging);
});

test('runLocalStream compiles and streams Rust trace diffs', {timeout: 120_000}, async () => {
  const beforeStaging = await stagingDirs();
  const source = `fn main() {\n    // hv07 rust ${process.pid} ${Date.now()}\n    let x: i32 = 7;\n    println!("{:?}", x);\n    println!("done");\n}\n`;
  const events = [];
  const summary = await runLocalStream({language: 'rust', code: source, onEvent: event => events.push(event)});
  assert.equal(summary.ok, true);
  assert.equal(summary.language, 'rust');
  assert.equal(summary.exitCode, 0);
  assert.equal(events[0].type, 'compile.started');
  const compiled = events.find(event => event.type === 'compile.finished');
  assert.equal(compiled.ok, true);
  const diffs = events.filter(event => event.type === 'trace.diff');
  assert.ok(diffs.length >= 2, 'expected streamed Rust output lines');
  assert.deepEqual(diffs.map(event => event.text), ['7', 'done']);
  assert.ok(diffs.every(event => event.at >= compiled.at));
  assert.equal(events.at(-1).type, 'done');
  assert.equal(events.at(-1).ok, true);
  await assertNoNewStaging(beforeStaging);
});

test('runLocalStream reports compile failures without running the program', {timeout: 60_000}, async () => {
  const beforeStaging = await stagingDirs();
  const source = `package main\n\nfunc main() {\n\tx :=\n}\n`;
  const events = [];
  const summary = await runLocalStream({language: 'go', code: source, onEvent: event => events.push(event)});
  assert.equal(summary.ok, false);
  assert.deepEqual(types(events), ['compile.started', 'compile.finished', 'done']);
  assert.equal(events[1].ok, false);
  assert.equal(events[1].error, 'Compilation failed.');
  assert.ok(events[1].diagnostics.length > 0);
  assert.equal(events[2].ok, false);
  await assertNoNewStaging(beforeStaging);
});

test('runLocalStream rejects unsupported languages and pre-aborted signals', async () => {
  await assert.rejects(() => runLocalStream({language: 'javascript', code: 'console.log(1)'}), /not available/);
  const controller = new AbortController();
  controller.abort();
  const events = [];
  const summary = await runLocalStream({language: 'go', code: 'package main\nfunc main(){}', signal: controller.signal, onEvent: event => events.push(event)});
  assert.equal(summary.aborted, true);
  assert.equal(summary.ok, false);
  assert.deepEqual(types(events), ['compile.started', 'compile.finished', 'done']);
  assert.equal(events[1].error, 'Cancelled.');
});

test('runLocalTraceStream streams through the client and falls back when the route is missing', async () => {
  const encoder = new TextEncoder();
  const chunks = [
    `data: ${JSON.stringify({type: 'compile.started', language: 'go', at: 1000})}\n\n`,
    `data: ${JSON.stringify({type: 'compile.finished', language: 'go', ok: true, compileMs: 4, at: 1004})}\n\n`,
    `data: ${JSON.stringify({type: 'trace.diff', language: 'go', stream: 'stdout', line: 1, text: 'x = 1', at: 1010})}\n\n`,
    `data: ${JSON.stringify({type: 'run.finished', language: 'go', ok: true, exitCode: 0, durationMs: 10, at: 1020})}\n\n`,
    `data: ${JSON.stringify({type: 'done', ok: true, at: 1020})}\n\n`
  ];
  const fetchImpl = async (url, options) => {
    if (url === '/api/execution/capabilities') {
      return {ok: true, status: 200, json: async () => ({providers: [{language: 'go'}]})};
    }
    assert.equal(url, '/api/execution/stream');
    assert.equal(options.method, 'POST');
    let index = 0;
    return {
      ok: true,
      status: 200,
      body: {
        getReader() {
          return {
            async read() {
              if (index >= chunks.length) return {done: true};
              return {done: false, value: encoder.encode(chunks[index++])};
            },
            releaseLock() {}
          };
        }
      }
    };
  };
  const result = await runLocalTraceStream({language: 'go', code: 'package main', fetchImpl});
  assert.ok(result);
  assert.equal(result.ok, true);
  assert.equal(result.events.length, 5);
  assert.equal(result.diffs.length, 1);

  const missingFetch = async url => {
    if (url === '/api/execution/capabilities') {
      return {ok: true, status: 200, json: async () => ({providers: [{language: 'go'}, {language: 'rust'}]})};
    }
    return {ok: false, status: 404};
  };
  const missing = await runLocalTraceStream({language: 'go', code: 'package main', fetchImpl: missingFetch});
  assert.equal(missing, null);
  const absent = await runLocalTraceStream({language: 'rust', code: 'fn main() {}', fetchImpl: missingFetch});
  assert.equal(absent, null);
});
