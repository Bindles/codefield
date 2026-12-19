import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createTraceDiffPainter,
  formatTraceDiff,
  parseSseEvent,
  streamLocalTrace,
  TRACE_STREAM_ENDPOINT
} from '../app/trace-stream.js';

function fakeDom() {
  const host = {
    children: [],
    append(node) {
      node.parent = this;
      this.children.push(node);
    },
    removeChild(node) {
      const index = this.children.indexOf(node);
      if (index >= 0) this.children.splice(index, 1);
    }
  };
  const doc = {
    createElement(tag) {
      const node = {
        tagName: String(tag).toUpperCase(),
        className: '',
        dataset: {},
        textContent: ''
      };
      node.remove = () => {
        const index = host.children.indexOf(node);
        if (index >= 0) host.children.splice(index, 1);
      };
      return node;
    }
  };
  return {host, doc};
}

function streamResponse(chunks, {status = 200, ok = true} = {}) {
  const encoder = new TextEncoder();
  const text = Array.isArray(chunks) ? chunks : [chunks];
  let index = 0;
  return {
    status,
    ok,
    body: {
      getReader() {
        return {
          async read() {
            if (index >= text.length) return {done: true, value: undefined};
            return {done: false, value: encoder.encode(text[index++])};
          },
          releaseLock() {}
        };
      }
    }
  };
}

const eventLine = value => `data: ${JSON.stringify(value)}\n\n`;

test('parseSseEvent handles comments, multiline data and invalid JSON', () => {
  assert.equal(parseSseEvent(''), null);
  assert.equal(parseSseEvent(': keep-alive\n\n'), null);
  const parsed = parseSseEvent('event: trace\ndata: {"type":"trace.diff",\ndata: "text":"x = 1"}');
  assert.deepEqual(parsed, {type: 'trace.diff', text: 'x = 1'});
  const broken = parseSseEvent('data: {not json');
  assert.equal(broken.type, 'parse.error');
  assert.equal(parseSseEvent('data: 42').type, 'parse.error');
});

test('formatTraceDiff keeps scalar, step and stderr lines compact', () => {
  assert.equal(formatTraceDiff({text: '__CF_SCALAR_3_total__42', stream: 'stdout'}), 'L3 total = 42');
  assert.equal(formatTraceDiff({text: '[step 4] x: 2', stream: 'stdout'}), 'L4 x: 2');
  assert.equal(formatTraceDiff({text: '[line 5] y = 3', stream: 'stdout'}), 'L5 y = 3');
  assert.equal(formatTraceDiff({text: 'boom', stream: 'stderr'}), '! boom');
  assert.equal(formatTraceDiff({text: '   '}), '');
});

test('the painter writes textContent and measures compile-to-paint latency', () => {
  const {host, doc} = fakeDom();
  const unprimed = createTraceDiffPainter({host: fakeDom().host, document: doc, now: () => 1000});
  assert.equal(unprimed.paint({type: 'trace.diff', text: 'before compile'}).latencyMs, null);
  const {host: paintedHost, doc: paintedDoc} = fakeDom();
  let tick = 1000;
  const painter = createTraceDiffPainter({host: paintedHost, document: paintedDoc, now: () => tick, maxLines: 2});

  painter.onEvent({type: 'compile.finished', ok: true, compileMs: 12, at: 1000});
  tick = 1010;
  const first = painter.paint({type: 'trace.diff', stream: 'stdout', line: 1, text: '<b>not html</b>', at: 1005});
  assert.equal(first.text, '<b>not html</b>');
  assert.equal(first.node.textContent, '<b>not html</b>');
  assert.equal(first.node.dataset.paintedAt, '1010');
  assert.equal(first.node.dataset.latencyMs, '10');
  assert.equal(first.latencyMs, 10);

  tick = 1025;
  painter.paint({type: 'trace.diff', stream: 'stdout', line: 2, text: '__CF_SCALAR_2_x__7', at: 1020});
  tick = 1030;
  painter.paint({type: 'trace.diff', stream: 'stderr', line: 1, text: 'warning', at: 1025});
  assert.equal(paintedHost.children.length, 2);
  assert.deepEqual(painter.stats(), {diffs: 3, firstPaintMs: 10, maxPaintMs: 30, compileMs: 12});
  assert.ok(paintedHost.children.every(node => typeof node.textContent === 'string'));
});

test('streamLocalTrace paints SSE diffs and stays under the 100 ms target', async () => {
  const {host, doc} = fakeDom();
  let tick = 1040;
  const painter = createTraceDiffPainter({host, document: doc, now: () => tick});
  const chunks = [
    eventLine({type: 'compile.started', language: 'go', at: 995}),
    eventLine({type: 'compile.finished', language: 'go', ok: true, compileMs: 5, cached: false, at: 1000}),
    'data: {bad json}\n\n',
    eventLine({type: 'trace.diff', language: 'go', stream: 'stdout', line: 1, text: 'x = 1', at: 1010}),
    eventLine({type: 'trace.diff', language: 'go', stream: 'stdout', line: 2, text: 'x = 2', at: 1012}),
    eventLine({type: 'run.finished', language: 'go', ok: true, exitCode: 0, durationMs: 20, at: 1030}),
    eventLine({type: 'done', ok: true, at: 1030})
  ];
  const seen = [];
  let request = null;
  const fetchImpl = async (url, options) => {
    request = {url, options};
    return streamResponse(chunks);
  };
  const result = await streamLocalTrace({
    language: 'go',
    code: 'package main',
    fetchImpl,
    painter,
    onEvent: event => seen.push(event.type)
  });
  assert.equal(request.url, TRACE_STREAM_ENDPOINT);
  assert.equal(request.options.method, 'POST');
  assert.equal(request.options.headers.Accept, 'text/event-stream');
  assert.equal(JSON.parse(request.options.body).language, 'go');
  assert.equal(result.ok, true);
  assert.equal(result.malformed, 1);
  assert.deepEqual(seen, ['compile.started', 'compile.finished', 'trace.diff', 'trace.diff', 'run.finished', 'done']);
  assert.equal(result.events.length, 6);
  assert.equal(result.diffs.length, 2);
  assert.equal(result.compile.ok, true);
  assert.equal(result.done.ok, true);
  assert.equal(host.children.length, 2);
  assert.equal(host.children[0].textContent, 'x = 1');
  assert.equal(host.children[1].textContent, 'x = 2');
  assert.equal(result.stats.firstPaintMs, 40);
  assert.equal(result.stats.maxPaintMs, 40);
  assert.ok(result.stats.maxPaintMs < 100);
});

test('streamLocalTrace handles unavailable routes, errors and missing bodies', async () => {
  const missingRoute = await streamLocalTrace({
    language: 'go',
    code: 'x',
    fetchImpl: async () => ({status: 404, ok: false})
  });
  assert.equal(missingRoute.ok, false);
  assert.equal(missingRoute.unavailable, true);

  const serverError = await streamLocalTrace({
    language: 'go',
    code: 'x',
    fetchImpl: async () => ({status: 500, ok: false})
  });
  assert.equal(serverError.ok, false);
  assert.equal(serverError.unavailable, false);
  assert.match(serverError.error, /HTTP 500/);

  const noBody = await streamLocalTrace({
    language: 'go',
    code: 'x',
    fetchImpl: async () => ({status: 200, ok: true, body: null})
  });
  assert.equal(noBody.ok, false);
  assert.match(noBody.error, /no body/);

  const noFetch = await streamLocalTrace({language: 'go', code: 'x', fetchImpl: null});
  assert.equal(noFetch.unavailable, true);
});

test('streamLocalTrace reports abort and interruption without throwing', async () => {
  const abortError = Object.assign(new Error('aborted'), {name: 'AbortError'});
  const aborted = await streamLocalTrace({
    language: 'go',
    code: 'x',
    signal: AbortSignal.abort(),
    fetchImpl: async () => { throw abortError; }
  });
  assert.equal(aborted.ok, false);
  assert.equal(aborted.cancelled, true);
  assert.equal(aborted.error, 'Cancelled.');

  const interrupted = await streamLocalTrace({
    language: 'go',
    code: 'x',
    fetchImpl: async () => ({
      status: 200,
      ok: true,
      body: {
        getReader() {
          let sent = false;
          return {
            async read() {
              if (!sent) {
                sent = true;
                return {done: false, value: new TextEncoder().encode(eventLine({type: 'compile.started', at: 1}))};
              }
              throw abortError;
            },
            releaseLock() {}
          };
        }
      }
    })
  });
  assert.equal(interrupted.ok, false);
  assert.equal(interrupted.cancelled, true);
  assert.equal(interrupted.events.length, 1);
});
