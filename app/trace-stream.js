// Streaming trace diffs from the local companion (HV07).
//
// The local server sends Server-Sent Events. This module parses those events,
// paints each diff line with textContent (never innerHTML), and measures how
// long the first and slowest paint took after compile.finished. The module has
// no DOM dependency at import time so Node tests can use a tiny stub.

export const TRACE_STREAM_ENDPOINT = '/api/execution/stream';

/** Parse one SSE block. Comments and non-data lines are ignored. */
export function parseSseEvent(block) {
  const lines = String(block ?? '').replace(/\r\n?/g, '\n').split('\n');
  const data = [];
  for (const line of lines) {
    if (!line || line.startsWith(':')) continue;
    if (!line.startsWith('data:')) continue;
    data.push(line.slice(5).replace(/^ /, ''));
  }
  if (!data.length) return null;
  try {
    const value = JSON.parse(data.join('\n'));
    return value && typeof value === 'object' && !Array.isArray(value)
      ? value
      : {type: 'parse.error', error: 'The trace event is not an object.'};
  } catch {
    return {type: 'parse.error', error: 'The trace event is not valid JSON.'};
  }
}

/** One compact line for a trace diff event. */
export function formatTraceDiff(event = {}) {
  const line = String(event.text ?? event.lineText ?? '').trim();
  if (!line) return '';
  const scalar = /^__CF_SCALAR_(\d+)_([A-Za-z_]\w*)__(.*)$/.exec(line);
  if (scalar) return `L${scalar[1]} ${scalar[2]} = ${scalar[3]}`;
  const step = /^\[step (\d+)\] (.*)$/.exec(line);
  if (step) return `L${step[1]} ${step[2]}`;
  const ruby = /^\[line (\d+)\] (.*)$/.exec(line);
  if (ruby) return `L${ruby[1]} ${ruby[2]}`;
  return event.stream === 'stderr' ? `! ${line}` : line;
}

function appendNode(host, node) {
  if (!host) return;
  if (typeof host.append === 'function') host.append(node);
  else if (typeof host.appendChild === 'function') host.appendChild(node);
}

function trimHost(host, maxLines) {
  if (!host || !Number.isFinite(maxLines) || maxLines < 1) return;
  const children = host.children || host.childNodes;
  if (!children) return;
  while (children.length > maxLines) {
    const oldest = children[0];
    if (!oldest) break;
    if (typeof oldest.remove === 'function') oldest.remove();
    else if (typeof host.removeChild === 'function') host.removeChild(oldest);
    else break;
  }
}

/**
 * Paint trace diffs into a host element and track compile-to-paint latency.
 * `compile.finished` starts the clock; each `trace.diff` records one line.
 */
export function createTraceDiffPainter({
  host,
  document: providedDocument,
  now = () => Date.now(),
  maxLines = 200
} = {}) {
  const doc = providedDocument
    || host?.ownerDocument
    || (typeof document !== 'undefined' ? document : null);
  let compileFinishedAt = null;
  let compileMs = 0;
  let diffs = 0;
  let firstPaintMs = null;
  let maxPaintMs = 0;

  function onEvent(event) {
    if (!event || event.type !== 'compile.finished') return compileFinishedAt;
    const at = Number(event.at);
    compileFinishedAt = Number.isFinite(at) ? at : now();
    const elapsed = Number(event.compileMs);
    if (Number.isFinite(elapsed)) compileMs = Math.max(0, elapsed);
    return compileFinishedAt;
  }

  function paint(event) {
    if (!event || event.type !== 'trace.diff') return null;
    const text = formatTraceDiff(event);
    if (!text) return null;
    const paintedAt = now();
    const latencyMs = compileFinishedAt === null
      ? null
      : Math.max(0, paintedAt - compileFinishedAt);

    let node = null;
    if (doc && typeof doc.createElement === 'function') {
      node = doc.createElement('div');
      node.className = 'trace-diff';
      if (node.dataset) {
        node.dataset.stream = String(event.stream || 'stdout');
        node.dataset.line = String(Number(event.line) || 0);
        node.dataset.paintedAt = String(paintedAt);
        if (latencyMs !== null) node.dataset.latencyMs = String(latencyMs);
      }
      node.textContent = text;
      appendNode(host, node);
      trimHost(host, maxLines);
    } else if (host) {
      appendNode(host, `${text}\n`);
    }

    diffs += 1;
    if (latencyMs !== null) {
      if (firstPaintMs === null) firstPaintMs = latencyMs;
      if (latencyMs > maxPaintMs) maxPaintMs = latencyMs;
    }
    return {event, text, paintedAt, latencyMs, node};
  }

  function stats() {
    return {diffs, firstPaintMs, maxPaintMs, compileMs};
  }

  function reset() {
    compileFinishedAt = null;
    compileMs = 0;
    diffs = 0;
    firstPaintMs = null;
    maxPaintMs = 0;
  }

  return {onEvent, paint, stats, reset, get compileFinishedAt() { return compileFinishedAt; }};
}

async function readTextBody(body, onText) {
  if (!body) return false;
  if (typeof body.getReader === 'function') {
    const reader = body.getReader();
    const decoder = new TextDecoder();
    try {
      while (true) {
        const {done, value} = await reader.read();
        if (done) break;
        onText(typeof value === 'string' ? value : decoder.decode(value, {stream: true}));
      }
      const tail = decoder.decode();
      if (tail) onText(tail);
    } finally {
      try { reader.releaseLock?.(); } catch {}
    }
    return true;
  }
  if (typeof body[Symbol.asyncIterator] === 'function') {
    const decoder = new TextDecoder();
    for await (const chunk of body) {
      onText(typeof chunk === 'string' ? chunk : decoder.decode(chunk, {stream: true}));
    }
    const tail = decoder.decode();
    if (tail) onText(tail);
    return true;
  }
  return false;
}

function emptyStats(painter, diffs = 0) {
  if (painter && typeof painter.stats === 'function') return painter.stats();
  return {diffs, firstPaintMs: null, maxPaintMs: 0, compileMs: 0};
}

/**
 * POST a local program and consume its SSE trace stream.
 * Returns a plain result object for every outcome, including unavailable
 * routes, malformed events, non-OK responses and aborts.
 */
export async function streamLocalTrace({
  language = '',
  code = '',
  signal,
  fetchImpl = globalThis.fetch,
  endpoint = TRACE_STREAM_ENDPOINT,
  onEvent,
  painter
} = {}) {
  const events = [];
  const diffs = [];
  let compile = null;
  let done = null;
  let malformed = 0;
  let status = 0;
  let cancelled = false;
  let unavailable = false;
  let error = '';

  const result = ok => ({
    ok,
    cancelled,
    unavailable,
    status,
    events,
    diffs,
    compile,
    done,
    error,
    malformed,
    stats: emptyStats(painter, diffs.length)
  });

  if (typeof fetchImpl !== 'function') {
    error = 'The local trace stream is unavailable.';
    unavailable = true;
    return result(false);
  }

  let response;
  try {
    response = await fetchImpl(endpoint, {
      method: 'POST',
      headers: {'Content-Type': 'application/json', Accept: 'text/event-stream'},
      body: JSON.stringify({language, code}),
      signal
    });
  } catch (caught) {
    if (signal?.aborted || caught?.name === 'AbortError' || caught?.name === 'TimeoutError') {
      cancelled = true;
      error = 'Cancelled.';
    } else {
      error = 'The local trace stream is unavailable.';
      unavailable = true;
    }
    return result(false);
  }

  status = Number(response?.status) || 0;
  if ([403, 404, 405, 501].includes(status)) {
    unavailable = true;
    error = 'The local trace stream is unavailable.';
    return result(false);
  }
  if (!response || response.ok === false) {
    error = `The local trace stream returned HTTP ${status || 'error'}.`;
    return result(false);
  }
  if (!response.body) {
    error = 'The local trace stream returned no body.';
    return result(false);
  }

  let buffer = '';
  function handleBlock(block) {
    const event = parseSseEvent(block);
    if (!event) return;
    if (event.type === 'parse.error') {
      malformed += 1;
      return;
    }
    events.push(event);
    if (event.type === 'compile.finished') compile = event;
    if (event.type === 'done') done = event;
    if (typeof onEvent === 'function') {
      try { onEvent(event); } catch {}
    }
    if (event.type === 'compile.finished') painter?.onEvent?.(event);
    if (event.type === 'trace.diff') {
      const painted = painter && typeof painter.paint === 'function' ? painter.paint(event) : null;
      diffs.push(painted || {event});
    }
  }
  function consume(text) {
    buffer += text;
    buffer = buffer.replace(/\r\n/g, '\n');
    let boundary = buffer.indexOf('\n\n');
    while (boundary >= 0) {
      const block = buffer.slice(0, boundary);
      buffer = buffer.slice(boundary + 2);
      handleBlock(block);
      boundary = buffer.indexOf('\n\n');
    }
  }

  try {
    const read = await readTextBody(response.body, consume);
    if (!read) {
      error = 'The local trace stream returned no body.';
      return result(false);
    }
    if (buffer.trim()) handleBlock(buffer);
  } catch (caught) {
    if (signal?.aborted || caught?.name === 'AbortError' || caught?.name === 'TimeoutError') {
      cancelled = true;
      error = 'Cancelled.';
    } else {
      error = 'The local trace stream was interrupted.';
    }
    return result(false);
  }

  if (cancelled) error = 'Cancelled.';
  else if (!done) error = error || 'The local trace stream ended early.';
  else if (done.ok === false) error = error || 'The local program did not finish.';
  return result(Boolean(done && done.ok !== false && !cancelled));
}
