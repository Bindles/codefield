// Real Book Studio workflow adapter for the AI work view (AW10).
//
// The workflow emits metadata only: file paths, byte and line counts, language
// and revision. It never puts book text, guide text, prompts or model answers
// into the event stream. The adapter is DOM-free and safe to import in Node.

import {createRun} from './ai-run-adapter.js';

function cleanText(value, max = 160) {
  const text = String(value ?? '').replace(/\s+/g, ' ').trim();
  if (text.length <= max) return text;
  return text.slice(0, Math.max(0, max - 1)).trimEnd() + '…';
}

function byteLength(value) {
  const text = String(value ?? '');
  try {
    return new TextEncoder().encode(text).length;
  } catch {
    return text.length;
  }
}

function lineCount(value) {
  const text = String(value ?? '');
  if (!text) return 0;
  return text.split(/\r?\n/).length;
}

function safeSegment(value) {
  const text = cleanText(value, 80)
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return text || 'book';
}

function bookMetrics(book) {
  let text = '';
  try {
    text = JSON.stringify(book ?? {});
  } catch {
    text = '';
  }
  return {bytes: byteLength(text), lines: lineCount(text)};
}

function guideMetrics(guide) {
  let text = '';
  try {
    text = JSON.stringify(guide ?? {});
  } catch {
    text = '';
  }
  return {bytes: byteLength(text), lines: lineCount(text)};
}

export function createBookGuideWorkflow(options = {}) {
  const book = options.book && typeof options.book === 'object' ? options.book : {};
  const title = cleanText(options.title, 160) || `Build a study guide for ${cleanText(book.title, 120) || 'this book'}`;
  const goal = cleanText(options.goal, 240) || 'Turn the book into a study guide.';
  const activeRun = options.run || createRun({
    workflow: 'book-guide',
    title,
    goal,
    actor: 'Codefield Book Studio',
    privacy: 'metadata',
    runId: options.runId,
    now: options.now,
    onEvent: options.onEvent
  });
  const segment = safeSegment(book.id || 'book');
  const bookPath = `books/${segment}/book.json`;
  const guidePath = `books/${segment}/guide.json`;
  const bookInfo = bookMetrics(book);
  let finished = false;

  function read() {
    if (finished) return null;
    return activeRun.step('read', {
      path: bookPath,
      summary: `Read ${cleanText(book.title, 100) || 'the book'}`,
      bytes: bookInfo.bytes,
      lines: bookInfo.lines,
      language: 'json',
      revision: cleanText(book.id, 120) || 'book'
    });
  }

  function request(requestOptions = {}) {
    if (finished) return null;
    return activeRun.step('request', {
      title: cleanText(requestOptions.title, 80) || 'Request',
      summary: cleanText(requestOptions.summary, 240) || 'Ask for a study guide.'
    });
  }

  function write(guide) {
    if (finished) return null;
    const info = guideMetrics(guide);
    return activeRun.step('write', {
      path: guidePath,
      summary: 'Write study guide',
      added: info.lines,
      removed: 0,
      bytes: info.bytes,
      lines: info.lines,
      language: 'json',
      revision: cleanText(guide?.source, 120) || 'guide'
    });
  }

  function finish(finishOptions = {}) {
    finished = true;
    return activeRun.finish({
      status: finishOptions.status || 'done',
      summary: cleanText(finishOptions.summary, 240) || 'Study guide ready.'
    });
  }

  function fail(error) {
    finished = true;
    // Only a caller-supplied safe string is recorded. An Error object may
    // contain provider text or file content, so it becomes a generic message.
    const message = typeof error === 'string'
      ? cleanText(error, 240) || 'Book guide failed.'
      : 'Book guide failed.';
    return activeRun.fail({message});
  }

  return {
    run: activeRun,
    read,
    request,
    write,
    finish,
    fail,
    events: () => activeRun.events(),
    get finished() {
      return finished;
    }
  };
}

export async function runBookGuideWorkflow(options = {}) {
  const workflow = createBookGuideWorkflow(options);
  workflow.read();
  workflow.request({summary: options.requestSummary || 'Ask for a study guide.'});
  try {
    const answer = typeof options.ask === 'function' ? await options.ask(options.book) : options.guide;
    const guide = answer && typeof answer === 'object' && answer.guide && typeof answer.guide === 'object'
      ? answer.guide
      : (answer && typeof answer === 'object' ? answer : {});
    workflow.write(guide);
    if (typeof options.save === 'function') await options.save(guide);
    workflow.finish({summary: answer?.message || options.summary || 'Study guide ready.'});
    return {guide, events: workflow.events(), run: workflow.run};
  } catch (error) {
    workflow.fail('The guide request failed.');
    throw error;
  }
}
