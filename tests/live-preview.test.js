import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {
  LIVE_PREVIEW_LANGUAGES,
  createLivePreviewEngine,
  previewProgram
} from '../src/live-preview.js';
import {sourceRevision} from '../app/run-journal.js';

function fakeScheduler() {
  let nextId = 0;
  let queue = [];
  return {
    schedule(callback, ms) {
      const id = ++nextId;
      queue.push({id, callback, ms, cancelled: false});
      return id;
    },
    cancel(id) {
      const item = queue.find(entry => entry.id === id);
      if (item) item.cancelled = true;
    },
    fire() {
      const items = queue.splice(0);
      for (const item of items) if (!item.cancelled) item.callback();
    },
    pending() {
      return queue.filter(item => !item.cancelled).length;
    }
  };
}

test('JavaScript preview reads assignments, arithmetic and console.log', () => {
  const source = `// a comment
let x = 2;
const y = x + 3;
console.log("value", y);
console.log([1, 2, 3].length);`;
  const preview = previewProgram('javascript', source);
  assert.equal(preview.supported, true);
  assert.equal(preview.language, 'javascript');
  assert.equal(preview.output, 'value 5\n3');
  assert.equal(preview.revision, sourceRevision(source));
  assert.ok(preview.steps.includes('x = 2'));
  assert.ok(preview.steps.includes('output → value 5'));
  assert.deepEqual(LIVE_PREVIEW_LANGUAGES, ['javascript', 'python']);
});

test('Python preview reads assignments, lists, len and print', () => {
  const source = `# a comment
x = 2
y = x * 4
items = [1, 2, 3]
print("value", y)
print(len(items))`;
  const preview = previewProgram('python', source);
  assert.equal(preview.supported, true);
  assert.equal(preview.output, 'value 8\n3');
  assert.equal(preview.revision, sourceRevision(source));
  assert.ok(preview.steps.includes('y = 8'));
});

test('unsupported or unsafe programs stay unsupported instead of running', () => {
  for (const source of [
    'function f() { return 1; }',
    'while (true) {}',
    'eval("1 + 1")',
    'import os',
    'x = input()',
    'console.log(process.env)'
  ]) {
    const preview = previewProgram(source.includes('import') ? 'python' : 'javascript', source);
    assert.equal(preview.supported, false, source);
    assert.equal(preview.output, '');
    assert.deepEqual(preview.steps, []);
    assert.equal(preview.revision, sourceRevision(source));
  }
  assert.equal(previewProgram('ruby', 'puts 1').supported, false);
});

test('the engine applies only the newest schedule and counts cancelled previews', () => {
  const scheduler = fakeScheduler();
  const applied = [];
  const engine = createLivePreviewEngine({
    apply: value => applied.push(value),
    schedule: scheduler.schedule,
    cancel: scheduler.cancel,
    now: () => 10
  });
  const firstRevision = engine.schedule('javascript', 'console.log(1);');
  const secondRevision = engine.schedule('javascript', 'console.log(2);');
  assert.notEqual(firstRevision, secondRevision);
  assert.equal(scheduler.pending(), 1);
  scheduler.fire();
  assert.equal(applied.length, 1);
  assert.equal(applied[0].code, 'console.log(2);');
  assert.equal(applied[0].revision, secondRevision);
  assert.equal(applied[0].preview.output, '2');
  assert.deepEqual(engine.stats(), {scheduled: 2, applied: 1, cancelled: 1, staleDropped: 0, lastLatencyMs: 0});
});

test('an outdated revision is dropped before apply', () => {
  const scheduler = fakeScheduler();
  let calls = 0;
  const applied = [];
  const engine = createLivePreviewEngine({
    apply: value => applied.push(value),
    schedule: scheduler.schedule,
    cancel: scheduler.cancel,
    revisionOf: () => {
      calls += 1;
      return calls === 1 ? 'rev-first' : 'rev-changed';
    }
  });
  engine.schedule('python', 'x = 1\nprint(x)');
  scheduler.fire();
  assert.equal(applied.length, 0);
  assert.equal(engine.stats().staleDropped, 1);
  assert.equal(engine.stats().applied, 0);
});

test('cancel and flush control the pending preview without duplicate apply', () => {
  const scheduler = fakeScheduler();
  let applied = 0;
  let clock = 100;
  const engine = createLivePreviewEngine({
    apply: () => { applied += 1; },
    schedule: scheduler.schedule,
    cancel: scheduler.cancel,
    now: () => {
      clock += 5;
      return clock;
    }
  });
  const revision = engine.schedule('javascript', 'console.log(10);');
  assert.equal(engine.isCurrent(revision), true);
  assert.equal(engine.isCurrent('other'), false);
  assert.equal(engine.flush(), true);
  assert.equal(applied, 1);
  assert.equal(engine.flush(), false);
  scheduler.fire();
  assert.equal(applied, 1);
  assert.equal(engine.stats().applied, 1);
  assert.ok(engine.stats().lastLatencyMs >= 0);

  engine.schedule('javascript', 'console.log(11);');
  engine.cancel();
  scheduler.fire();
  assert.equal(applied, 1);
  assert.equal(engine.stats().cancelled, 1);
  assert.equal(engine.isCurrent(revision), false);
});

test('the default engine applies a zero-debounce preview in the same task turn', async () => {
  const applied = [];
  const engine = createLivePreviewEngine({apply: value => applied.push(value)});
  engine.schedule('javascript', 'console.log(7);');
  assert.equal(applied.length, 0);
  await Promise.resolve();
  assert.equal(applied.length, 1);
  assert.equal(applied[0].preview.output, '7');
});

test('a cancelled schedule is interpreted zero times and only the newest source runs', () => {
  const scheduler = fakeScheduler();
  const applied = [];
  let interpreted = 0;
  const engine = createLivePreviewEngine({
    apply: value => applied.push(value),
    interpret: (language, code) => {
      interpreted += 1;
      return previewProgram(language, code);
    },
    schedule: scheduler.schedule,
    cancel: scheduler.cancel
  });
  engine.schedule('javascript', 'console.log(1);');
  engine.schedule('javascript', 'console.log(2);');
  assert.equal(interpreted, 0);
  scheduler.fire();
  assert.equal(interpreted, 1);
  assert.equal(applied.length, 1);
  assert.equal(applied[0].preview.output, '2');
  engine.schedule('javascript', 'console.log(3);');
  engine.cancel();
  scheduler.fire();
  assert.equal(interpreted, 1);
  assert.equal(applied.length, 1);
});

test('preview tokenizer reads decimal numbers and dollar identifiers', () => {
  const preview = previewProgram('javascript', 'let $n1 = .5;\nlet $n2 = $n1 + 1.5;\nconsole.log($n2, 1.);');
  assert.equal(preview.supported, true);
  assert.equal(preview.output, '2 1');
});

test('the preview source does not evaluate user code', () => {
  const moduleSource = readFileSync(new URL('../src/live-preview.js', import.meta.url), 'utf8');
  assert.equal(moduleSource.includes('eval('), false);
  assert.equal(moduleSource.includes('new Function'), false);
  assert.ok(moduleSource.includes('without executing user code'));
});
