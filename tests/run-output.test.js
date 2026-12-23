import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {buildStatusText} from '../app/build-status.js';
import {runOutputParts, runOutputText, renderRunOutput} from '../app/run-output.js';
import {runPageCall, withRunContract} from '../app/run-result.js';
import {runStatusText} from '../app/run-text.js';

const diagnostic = 'error[E0502]: cannot borrow `values` as mutable\n --> main.rs:3:5';

test('a compiler failure appears once when error mirrors stderr', () => {
  const parts = runOutputParts({
    ok: false,
    output: 'before\n',
    stderr: diagnostic,
    error: `${diagnostic}\n`
  });

  assert.deepEqual(parts, ['before\n', diagnostic]);
  assert.equal(runOutputText({ok: false, stderr: diagnostic, error: diagnostic}), diagnostic);
});

test('a longer copy of the same diagnostic replaces the shorter copy', () => {
  const longer = `${diagnostic}\nhelp: consider a new binding`;
  assert.deepEqual(runOutputParts({ok: false, stderr: diagnostic, error: longer}), [longer]);
});

test('distinct output, stderr and fallback errors all survive', () => {
  const parts = runOutputParts({ok: false, output: 'printed', stderr: 'warning: x', error: 'Execution failed.'});
  assert.deepEqual(parts, ['printed', 'warning: x', 'Execution failed.']);
});

test('a successful value is included once and an empty result has a fallback', () => {
  assert.deepEqual(runOutputParts({ok: true, output: '5', value: '5'}), ['5']);
  assert.deepEqual(runOutputParts({ok: true, output: 'printed', value: '5'}), ['printed', '5']);
  assert.equal(runOutputText({ok: true}), '(no output)');
});

test('a page call normalizes a successful run into the shared result contract', async () => {
  const result = await runPageCall(
    async () => ({ok: true, output: '42\n', value: 42, traceRef: 'tr-1'}),
    {language: 'ruby', sourceText: 'puts 42', startedAt: 100, finishedAt: 160}
  );
  assert.equal(result.status, 'success');
  assert.equal(result.output, '42\n');
  assert.deepEqual(result.diagnostics, []);
  assert.match(result.revision, /^rev-/);
  assert.equal(result.traceRef, 'tr-1');
  assert.deepEqual(result.timing, {startedAt: 100, finishedAt: 160, durationMs: 60});
  assert.equal(runStatusText(result), 'Finished.');
  assert.deepEqual(runOutputParts(result), ['42\n']);
});

test('a page call normalizes an error run and a thrown failure into diagnostics', async () => {
  const result = await runPageCall(
    async () => ({ok: false, output: '', stderr: 'boom', error: 'boom'}),
    {language: 'ruby', sourceText: 'boom!', startedAt: 10, finishedAt: 25}
  );
  assert.equal(result.status, 'error');
  assert.equal(result.diagnostics.length, 1);
  assert.equal(result.diagnostics[0].severity, 'error');
  assert.match(result.diagnostics[0].cause, /boom/);
  assert.ok(result.diagnostics[0].nextAction);
  assert.equal(runStatusText(result), 'Could not run this example.');
  assert.ok(runOutputParts(result).some(part => /boom/.test(part)));

  const thrown = await runPageCall(
    async () => { throw new Error('runtime missing'); },
    {language: 'python', sourceText: 'print(1)', startedAt: 0, finishedAt: 5}
  );
  assert.equal(thrown.status, 'error');
  assert.match(thrown.diagnostics[0].cause, /runtime missing/);
  assert.equal(runStatusText(thrown), 'Could not run this example.');
});

test('a page call normalizes timeout and stopped runs', async () => {
  const timeout = await runPageCall(
    async () => ({ok: false, timedOut: true, output: '', error: 'Execution timed out.'}),
    {language: 'ruby', sourceText: 'loop {}', startedAt: 0, finishedAt: 10_000}
  );
  assert.equal(timeout.status, 'timeout');
  assert.match(timeout.diagnostics[0].nextAction, /infinite loop|large input/i);
  assert.equal(runStatusText(timeout), 'Timed out.');
  assert.ok(runOutputParts(timeout).some(part => /timed out/i.test(part)));

  const controller = new AbortController();
  controller.abort();
  const stopped = await runPageCall(
    async ({signal}) => signal.aborted ? {ok: false, error: 'Cancelled.', output: ''} : {ok: true},
    {language: 'ruby', sourceText: 'puts 1', signal: controller.signal, startedAt: 0, finishedAt: 3}
  );
  assert.equal(stopped.status, 'stopped');
  assert.equal(runStatusText(stopped), 'Stopped.');
});

class FakeNode {
  constructor(tag) {
    this.tagName = tag.toUpperCase();
    this.className = '';
    this.textContent = '';
    this.dataset = {};
    this.attributes = new Map();
    this.children = [];
    this.parentNode = null;
    this.classList = {add: (...names) => { this.className = [...new Set(this.className.split(/\s+/).filter(Boolean).concat(names))].join(' '); }, remove: (...names) => { const drop = new Set(names); this.className = this.className.split(/\s+/).filter(name => name && !drop.has(name)).join(' '); }};
  }
  setAttribute(name, value) { this.attributes.set(name, String(value)); }
  removeAttribute(name) { this.attributes.delete(name); }
  append(...children) { for (const child of children) { child.parentNode = this; this.children.push(child); } }
  insertBefore(child, before) { const index = this.children.indexOf(before); child.parentNode = this; this.children.splice(index < 0 ? this.children.length : index, 0, child); }
  get previousElementSibling() { const siblings = this.parentNode?.children || []; const index = siblings.indexOf(this); return index > 0 ? siblings[index - 1] : null; }
  remove() { const siblings = this.parentNode?.children || []; const index = siblings.indexOf(this); if (index >= 0) siblings.splice(index, 1); this.parentNode = null; }
}

test('the shared renderer hands a compiler failure to the surface for line focus', () => {
  globalThis.document = {createElement: tag => new FakeNode(tag)};
  const host = new FakeNode('div');
  const output = new FakeNode('pre');
  host.append(output);
  let focused = null;

  const baseline = renderRunOutput(output, {ok: false, phase: 'compile', language: 'rust', stderr: diagnostic}, {
    language: 'rust',
    onBaseline: (value, node) => { focused = {value, node}; }
  });

  assert.equal(focused.value, baseline);
  assert.equal(focused.node, output);
  assert.equal(focused.value.line, 3);
  assert.equal(output.textContent, diagnostic);
});

test('build status names cache hits and compile time', () => {
  assert.equal(buildStatusText(null), '');
  assert.equal(buildStatusText({ok: true}), '');
  assert.equal(buildStatusText({cached: false}), '');
  assert.equal(buildStatusText({cached: true}), 'Cached build');
  assert.equal(buildStatusText({cached: true, compileMs: 13}), 'Cached build · 13 ms');
  assert.equal(buildStatusText({cached: true, compileMs: 0}), 'Cached build · 0 ms');
  assert.equal(buildStatusText({compileMs: 312}), 'Compiled · 312 ms');
  assert.equal(buildStatusText({compileMs: 312.6}), 'Compiled · 313 ms');
  assert.equal(buildStatusText({cached: true, compileMs: Number.NaN}), 'Cached build');
  assert.equal(buildStatusText({cached: 'yes', compileMs: 12}), 'Compiled · 12 ms');
});

test('the shared renderer shows build status beside a successful compiled result and removes it later', () => {
  globalThis.document = {createElement: tag => new FakeNode(tag)};
  const host = new FakeNode('div');
  const output = new FakeNode('pre');
  host.append(output);

  const baseline = renderRunOutput(output, {ok: true, output: 'ok', cached: true, compileMs: 13}, {language: 'rust'});
  assert.equal(baseline, null);
  assert.equal(output.textContent, 'ok');
  assert.equal(host.children.length, 2);
  assert.equal(host.children[0].className, 'run-build-status');
  assert.equal(host.children[0].textContent, 'Cached build · 13 ms');
  assert.equal(host.children[0].dataset.buildStatus, '1');
  assert.equal(host.children[1], output);

  renderRunOutput(output, {ok: true, output: 'no status'}, {language: 'rust'});
  assert.equal(host.children.length, 1);
  assert.equal(host.children[0], output);
  assert.equal(output.textContent, 'no status');
});

test('a baseline failure keeps its build status in the companion row, not beside the output', () => {
  globalThis.document = {createElement: tag => new FakeNode(tag)};
  const host = new FakeNode('div');
  const output = new FakeNode('pre');
  host.append(output);

  renderRunOutput(output, {ok: true, output: 'ok', cached: true}, {language: 'rust'});
  assert.equal(host.children.length, 2);
  assert.equal(host.children[0].className, 'run-build-status');

  renderRunOutput(output, {ok: false, phase: 'compile', language: 'rust', stderr: diagnostic, cached: false, compileMs: 41}, {language: 'rust'});
  assert.equal(host.children.length, 2);
  const guide = host.children[0];
  assert.equal(guide.className, 'compiler-baseline-guide');
  assert.equal(host.children[1], output);
  const status = guide.children[0].children.find(child => child.className === 'run-build-status');
  assert.ok(status);
  assert.equal(status.textContent, 'Compiled · 41 ms');

  renderRunOutput(output, {ok: true, output: 'clean'}, {language: 'rust'});
  assert.equal(host.children.length, 1);
  assert.equal(host.children[0], output);
});

test('Playground results carry the shared run contract for success, error, timeout and stale', () => {
  const success = withRunContract(
    {ok: true, output: '42\n', value: '42'},
    {language: 'javascript', sourceText: 'console.log(42)', startedAt: 100, finishedAt: 160}
  );
  assert.equal(success.contract.status, 'success');
  assert.equal(success.contract.output, '42\n');
  assert.deepEqual(success.contract.diagnostics, []);
  assert.match(success.contract.revision, /^rev-/);
  assert.deepEqual(success.contract.timing, {startedAt: 100, finishedAt: 160, durationMs: 60});
  assert.equal(runStatusText(success.contract), 'Finished.');
  assert.deepEqual(runOutputParts(success.contract), ['42\n']);

  const failed = withRunContract(
    {ok: false, output: '', error: 'NameError: boom', diagnostics: [{message: 'boom', line: 2, severity: 'error'}]},
    {language: 'python', sourceText: 'boom', startedAt: 0, finishedAt: 5}
  );
  assert.equal(failed.contract.status, 'error');
  assert.equal(failed.contract.diagnostics[0].line, 2);
  assert.match(failed.contract.diagnostics[0].cause, /boom/);
  assert.ok(failed.contract.diagnostics[0].nextAction);
  assert.equal(runStatusText(failed.contract), 'Could not run this example.');

  const timeout = withRunContract(
    {ok: false, timedOut: true, error: 'Execution timed out.'},
    {language: 'ruby', sourceText: 'loop {}', startedAt: 0, finishedAt: 10_000}
  );
  assert.equal(timeout.contract.status, 'timeout');
  assert.match(timeout.contract.diagnostics[0].nextAction, /infinite loop|large input/i);
  assert.equal(runStatusText(timeout.contract), 'Timed out.');

  const stale = withRunContract(
    {ok: true, output: 'old output'},
    {language: 'ruby', sourceText: 'puts 1', status: 'stale', startedAt: 0, finishedAt: 10}
  );
  assert.equal(stale.contract.status, 'stale');
  assert.equal(stale.contract.output, 'old output');
  assert.deepEqual(stale.contract.diagnostics, []);
  assert.equal(runStatusText(stale.contract), 'The code changed before this run finished. Run again.');
});

test('Playground source routes run outcomes through the shared contract', async () => {
  const source = await readFile(new URL('../app/app.js', import.meta.url), 'utf8');
  assert.match(source, /from '\.\/run-result\.js'/);
  assert.match(source, /withRunContract\(/);
  assert.match(source, /function markRunStale[\s\S]*?withRunContract\(/);
  assert.match(source, /const result=withRunContract\(pipeline\.normalizeRunResult\(/);
});

test('Practice outcomes carry the shared run contract for pass, wrong answer, error, timeout, stopped and stale', () => {
  const passed = withRunContract(
    {ok: true, output: 'All examples passed', value: null},
    {language: 'python', sourceText: 'def two_sum(nums, target): return [0, 1]', startedAt: 0, finishedAt: 12}
  );
  assert.equal(passed.contract.status, 'success');
  assert.equal(passed.contract.output, 'All examples passed');
  assert.deepEqual(passed.contract.diagnostics, []);
  assert.match(passed.contract.revision, /^rev-/);
  assert.equal(runStatusText(passed.contract), 'Finished.');

  const wrongAnswer = withRunContract(
    {ok: true, output: '0/2 pass · Check the first mismatch.', value: null},
    {language: 'javascript', sourceText: 'function twoSum() { return []; }', startedAt: 0, finishedAt: 9}
  );
  assert.equal(wrongAnswer.contract.status, 'success', 'a wrong answer is a completed run, not a crash');
  assert.match(wrongAnswer.contract.output, /0\/2 pass/);
  assert.deepEqual(wrongAnswer.contract.diagnostics, []);

  const failed = withRunContract(
    {ok: false, output: '', error: 'NameError: boom', diagnostics: [{message: 'boom', line: 2, severity: 'error'}]},
    {language: 'python', sourceText: 'boom', startedAt: 0, finishedAt: 5}
  );
  assert.equal(failed.contract.status, 'error');
  assert.equal(failed.contract.diagnostics[0].line, 2);
  assert.match(failed.contract.diagnostics[0].cause, /boom/);
  assert.ok(failed.contract.diagnostics[0].nextAction);

  const timeout = withRunContract(
    {ok: false, timedOut: true, error: 'Execution timed out.'},
    {language: 'ruby', sourceText: 'loop {}', startedAt: 0, finishedAt: 10_000}
  );
  assert.equal(timeout.contract.status, 'timeout');
  assert.equal(runStatusText(timeout.contract), 'Timed out.');

  const stopped = withRunContract(
    {ok: false, stopped: true, error: 'Run stopped.'},
    {language: 'ruby', sourceText: 'loop {}', startedAt: 0, finishedAt: 40}
  );
  assert.equal(stopped.contract.status, 'stopped');
  assert.equal(runStatusText(stopped.contract), 'Stopped.');

  const stale = withRunContract(
    {ok: true, output: 'old output'},
    {language: 'ruby', sourceText: 'puts 1', status: 'stale', startedAt: 0, finishedAt: 10}
  );
  assert.equal(stale.contract.status, 'stale');
  assert.equal(stale.contract.output, 'old output');
  assert.deepEqual(stale.contract.diagnostics, []);
  assert.equal(runStatusText(stale.contract), 'The code changed before this run finished. Run again.');
});

test('Practice source routes manual and live run outcomes through the shared contract', async () => {
  const source = await readFile(new URL('../app/practice.js', import.meta.url), 'utf8');
  assert.match(source, /from '\.\/run-result\.js'/);
  assert.match(source, /withRunContract\(/);
  assert.doesNotMatch(source, /manualLifecycle\.settle\((?!withRunContract\()/);
  assert.doesNotMatch(source, /autoLifecycle\.settle\((?!withRunContract\()/);
});

test('Learn checkpoint, lab and snippet outcomes carry the shared run contract', () => {
  const checkpointError = withRunContract(
    {ok: false, output: 'before\n', value: null, error: 'NameError: missing name', diagnostics: [{message: 'missing name', line: 3, severity: 'error'}]},
    {language: 'python', sourceText: 'print(name)', startedAt: 0, finishedAt: 8}
  );
  assert.equal(checkpointError.contract.status, 'error');
  assert.equal(checkpointError.contract.diagnostics[0].line, 3);
  assert.ok(checkpointError.contract.diagnostics[0].nextAction);
  assert.equal(runStatusText(checkpointError.contract), 'Could not run this example.');

  const checkpointPass = withRunContract(
    {ok: true, output: '42', value: null, error: ''},
    {language: 'python', sourceText: 'print(42)', startedAt: 0, finishedAt: 6}
  );
  assert.equal(checkpointPass.contract.status, 'success');
  assert.equal(checkpointPass.contract.output, '42');
  assert.deepEqual(checkpointPass.contract.diagnostics, []);

  const labWrong = withRunContract(
    {ok: true, output: 'one of the checks failed', value: null, error: ''},
    {language: 'rust', sourceText: 'fn main() {}', startedAt: 0, finishedAt: 12}
  );
  assert.equal(labWrong.contract.status, 'success', 'a wrong lab output is a completed run');
  assert.match(labWrong.contract.revision, /^rev-/);

  const timeout = withRunContract(
    {ok: false, timedOut: true, error: 'Execution timed out.'},
    {language: 'python', sourceText: 'while True: pass', startedAt: 0, finishedAt: 10_000}
  );
  assert.equal(timeout.contract.status, 'timeout');
  assert.equal(runStatusText(timeout.contract), 'Timed out.');
});

test('Learn source routes checkpoint, lab and snippet outcomes through the shared contract', async () => {
  const source = await readFile(new URL('../app/learn.js', import.meta.url), 'utf8');
  assert.match(source, /from '\.\/run-result\.js'/);
  assert.match(source, /withRunContract\(/);
  assert.doesNotMatch(source, /checkpointLifecycle\.settle\((?!withRunContract\()/);
  assert.ok((source.match(/withRunContract\(await runProgram\(language, editor\.getValue\(\)\)/g) || []).length >= 2, 'lesson lab Run and Check wrap runProgram');
  assert.match(source, /withRunContract\(raw, \{language: snippetLanguage, sourceText: section\.code\}\)/);
});

test('Voice and Book Studio run outcomes carry the shared run contract', () => {
  const voicePreview = withRunContract(
    {ok: true, output: '42\n', value: '42'},
    {language: 'python', sourceText: 'print(42)', startedAt: 0, finishedAt: 7}
  );
  assert.equal(voicePreview.contract.status, 'success');
  assert.equal(voicePreview.contract.output, '42\n');
  assert.deepEqual(runOutputParts(voicePreview.contract), ['42\n']);
  assert.equal(runStatusText(voicePreview.contract), 'Finished.');

  const voiceFailure = withRunContract(
    {ok: false, output: '', error: 'NameError: missing name', diagnostics: [{message: 'missing name', line: 2, severity: 'error'}]},
    {language: 'python', sourceText: 'print(name)', startedAt: 0, finishedAt: 4}
  );
  assert.equal(voiceFailure.contract.status, 'error');
  assert.equal(voiceFailure.contract.diagnostics[0].line, 2);
  assert.ok(voiceFailure.contract.diagnostics[0].nextAction);

  const bookRun = withRunContract(
    {ok: false, output: '', error: 'Compilation failed.', diagnostics: [{message: 'expected ;', line: 1, severity: 'error'}]},
    {language: 'rust', sourceText: 'fn main() {}', startedAt: 0, finishedAt: 9}
  );
  assert.equal(bookRun.contract.status, 'error');
  assert.equal(bookRun.contract.diagnostics[0].line, 1);
  assert.match(bookRun.contract.revision, /^rev-/);

  const bookStale = withRunContract(
    {ok: true, output: 'old output'},
    {language: 'python', sourceText: 'print(1)', status: 'stale', startedAt: 0, finishedAt: 12}
  );
  assert.equal(bookStale.contract.status, 'stale');
  assert.deepEqual(bookStale.contract.diagnostics, []);
});

test('Voice and Book Studio sources route run outcomes through the shared contract', async () => {
  const voice = await readFile(new URL('../app/voice.js', import.meta.url), 'utf8');
  assert.match(voice, /from '\.\/run-result\.js'/);
  assert.match(voice, /withRunContract\(/);
  assert.doesNotMatch(voice, /autoLifecycle\.settle\((?!withRunContract\()/);
  assert.doesNotMatch(voice, /manualLifecycle\.settle\((?!withRunContract\()/);
  const lab = await readFile(new URL('../app/book-code-lab.js', import.meta.url), 'utf8');
  assert.match(lab, /from '\.\/run-result\.js'/);
  assert.match(lab, /withRunContract\(/);
  assert.match(lab, /withRunContract\(ran, \{language, sourceText: code, status: 'stale'\}\)/);
  assert.match(lab, /withRunContract\(ran, \{language, sourceText: code\}\)/);
  assert.match(lab, /withRunContract\(\{ok: false/);
});

test('the shared renderer keeps rustc first and clears its presentation on the next success', () => {
  globalThis.document = {createElement: tag => new FakeNode(tag)};
  const host = new FakeNode('div');
  const output = new FakeNode('pre');
  host.append(output);

  const baseline = renderRunOutput(output, {ok: false, phase: 'compile', language: 'rust', stderr: diagnostic}, {language: 'rust'});
  assert.equal(baseline.text, diagnostic);
  assert.equal(output.textContent, diagnostic);
  assert.equal(host.children.length, 2);
  assert.equal(host.children[0].className, 'compiler-baseline-guide');

  assert.equal(renderRunOutput(output, {ok: true, output: 'ok'}, {language: 'rust'}), null);
  assert.equal(output.textContent, 'ok');
  assert.equal(host.children.length, 1);
  assert.doesNotMatch(output.className, /compiler-baseline/);
});
