import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRun} from '../app/ai-run-adapter.js';
import {createRunModel, validateEvent} from '../app/ai-run-model.js';

const fixedNow = () => '2026-01-02T03:04:05.000Z';

test('adapter emits validated run.started, read, request, write and finish events', () => {
  const seen = [];
  const run = createRun({
    workflow: 'book-guide',
    title: 'Build a study guide',
    goal: 'Turn the chapter map into a guide.',
    runId: 'book-1',
    now: fixedNow,
    onEvent: event => seen.push(event)
  });
  assert.equal(run.id, 'book-1');
  assert.equal(run.started, true);
  assert.equal(seen.length, 1);
  assert.equal(seen[0].kind, 'run.started');
  assert.equal(seen[0].v, 1);
  assert.equal(seen[0].seq, 1);
  assert.equal(seen[0].ts, '2026-01-02T03:04:05.000Z');
  assert.equal(seen[0].data.workflow, 'book-guide');

  const readId = run.step('read', {path: 'book.json', summary: 'Chapter map', bytes: 4200});
  assert.equal(readId, 's1');
  run.step('request', {title: 'Request', summary: 'Ask the model for a guide.'});
  run.step('write', {path: 'guide.json', summary: 'Guide ready', added: 42, removed: 0});
  const last = run.finish({status: 'done', summary: 'Guide ready for review.'});
  assert.equal(last.kind, 'run.finished');
  assert.equal(run.isTerminal(), true);

  const events = run.events();
  assert.equal(events.length, seen.length);
  assert.deepEqual(events.map(event => event.kind), [
    'run.started', 'step.started', 'file.read', 'step.finished',
    'step.started', 'step.finished',
    'step.started', 'file.write', 'step.finished', 'run.finished'
  ]);
  for (const event of events) {
    assert.equal(validateEvent(event, {privacy: 'metadata'}).ok, true, event.kind);
    assert.equal(event.id, `book-1-${event.seq}`);
  }
  const model = createRunModel();
  for (const event of events) model.apply(event);
  const snapshot = model.snapshot();
  assert.equal(snapshot.run.title, 'Build a study guide');
  assert.equal(snapshot.run.workflow, 'book-guide');
  assert.equal(snapshot.run.status, 'done');
  assert.equal(snapshot.run.privacy, 'metadata');
  assert.deepEqual(snapshot.steps.map(step => step.title), ['Read book.json', 'Request', 'Write guide.json']);
  assert.deepEqual(snapshot.fileMap.files.map(file => file.path), ['book.json', 'guide.json']);
  assert.equal(snapshot.fileMap.files[0].reads, 1);
  assert.equal(snapshot.fileMap.files[0].bytes, 4200);
  assert.equal(snapshot.fileMap.files[1].writes, 1);
  assert.equal(snapshot.fileMap.files[1].added, 42);
  assert.equal(snapshot.steps[1].kind, 'run');
});

test('adapter whitelists fields so file content and secrets never enter the stream', () => {
  const secret = 'sk-this-must-never-leak-1234567890';
  const run = createRun({workflow: 'test', title: 'Safe write', runId: 'safe-1', now: fixedNow});
  run.step('write', {
    path: 'app/config.js',
    summary: 'Write config',
    added: 2,
    removed: 1,
    content: `export const key = '${secret}';`,
    code: `export const key = '${secret}';`,
    diff: `+export const key = '${secret}';`
  });
  run.step('read', {path: '.env', summary: 'Load env', bytes: 20, text: `KEY=${secret}`});
  const events = run.events();
  const serialised = JSON.stringify(events);
  assert.equal(serialised.includes(secret), false);
  assert.equal(serialised.includes('export const key'), false);
  const read = events.find(event => event.kind === 'file.read');
  assert.equal(read.sensitive, true);
  assert.equal(read.target.path, '.env');
  const write = events.find(event => event.kind === 'file.write');
  assert.equal(write.target.path, 'app/config.js');
  assert.equal('content' in write.data, false);
  assert.equal('diff' in write.data, false);
  const model = createRunModel();
  for (const event of events) model.apply(event);
  assert.equal(JSON.stringify(model.snapshot()).includes(secret), false);
  assert.equal(model.snapshot().fileMap.files.find(file => file.path === '.env').sensitive, true);
});

test('adapter rejects bad steps without consuming a sequence number', () => {
  const run = createRun({workflow: 'test', title: 'Bad steps', runId: 'bad-1', now: fixedNow});
  assert.throws(() => run.step('read', {summary: 'No path'}), /need a path/);
  assert.throws(() => run.step('read', {path: '   '}), /need a path/);
  assert.throws(() => run.beginStep('explode', {}), /Unknown step kind/);
  assert.throws(() => run.emit('file.read', {path: 'a.js'}), /needs a stepId/);
  assert.equal(run.events().length, 1);
  run.step('read', {path: 'app/a.js', summary: 'Read a'});
  const events = run.events();
  assert.deepEqual(events.map(event => event.seq), [1, 2, 3, 4]);
  assert.deepEqual(events.map(event => event.id), ['bad-1-1', 'bad-1-2', 'bad-1-3', 'bad-1-4']);
});

test('adapter maps test, command and summary fields through the model', () => {
  const run = createRun({workflow: 'test', title: 'Checks', runId: 'check-1', now: fixedNow});
  run.step('test', {path: 'tests/app.test.js', suite: 'app', passed: 2, failed: 1, skipped: 0, durationMs: 12});
  run.step('run', {command: 'node --test', exitCode: 1, durationMs: 40});
  run.emit('plan.updated', {data: {steps: ['Run tests', 'Fix failure']}});
  run.finish({status: 'done'});
  const model = createRunModel();
  for (const event of run.events()) model.apply(event);
  const snapshot = model.snapshot();
  assert.deepEqual(snapshot.plan, ['Run tests', 'Fix failure']);
  assert.equal(snapshot.steps[0].status, 'failed');
  assert.equal(snapshot.steps[0].test.failed, 1);
  assert.equal(snapshot.steps[1].command.command, 'node --test');
  assert.equal(snapshot.steps[1].command.exitCode, 1);
  assert.equal(snapshot.fileMap.tests[0].path, 'tests/app.test.js');
  assert.equal(snapshot.fileMap.tests[0].passed, 2);
});

test('adapter failed and cancelled runs are terminal and keep their reason', () => {
  const failedRun = createRun({workflow: 'test', title: 'Fail', runId: 'fail-1', now: fixedNow});
  failedRun.step('request', {title: 'Request', summary: 'Ask for an answer.'});
  failedRun.fail({message: 'The model server returned HTTP 503.', lastGoodStep: 's1'});
  assert.equal(failedRun.finish(), null);
  assert.equal(failedRun.step('read', {path: 'a.js'}), null);
  const model = createRunModel();
  for (const event of failedRun.events()) model.apply(event);
  const failed = model.snapshot();
  assert.equal(failed.run.status, 'failed');
  assert.equal(failed.run.message, 'The model server returned HTTP 503.');
  assert.equal(failed.run.lastGoodStep, 's1');
  assert.equal(failed.summary.blocker, 'The model server returned HTTP 503.');
  assert.equal(failed.currentStep.status, 'done');

  const cancelledRun = createRun({workflow: 'test', title: 'Cancel', runId: 'cancel-1', now: fixedNow});
  cancelledRun.step('request', {summary: 'Ask.'});
  cancelledRun.cancel({reason: 'Stopped.'});
  assert.equal(cancelledRun.fail('Too late'), null);
  const cancelModel = createRunModel();
  for (const event of cancelledRun.events()) cancelModel.apply(event);
  assert.equal(cancelModel.snapshot().run.status, 'cancelled');
  assert.equal(cancelModel.snapshot().run.message, 'Stopped.');
});

test('adapter caps events and steps and survives a throwing listener', () => {
  let calls = 0;
  const capped = createRun({
    workflow: 'test', title: 'Cap', runId: 'cap-1', now: fixedNow, maxEvents: 5, maxSteps: 2,
    onEvent: () => { calls += 1; if (calls === 2) throw new Error('listener failed'); }
  });
  assert.equal(capped.step('read', {path: 'a.js'}), 's1');
  assert.equal(capped.beginStep('read', {path: 'b.js'}), 's2');
  assert.equal(capped.beginStep('read', {path: 'c.js'}), null);
  assert.equal(capped.step('write', {path: 'd.js'}), null);
  assert.equal(capped.finish(), null);
  assert.equal(capped.events().length, 5);
  assert.equal(calls, 5);

  const copyRun = createRun({workflow: 'test', title: 'Copy', runId: 'copy-1', now: fixedNow});
  const copy = copyRun.events();
  copy[0].kind = 'tampered';
  copy.push({fake: true});
  assert.equal(copyRun.events()[0].kind, 'run.started');
  assert.equal(copyRun.events().length, 1);
});

test('Book Studio workflow emits read, request, write and finish with metadata only', async () => {
  const {createBookGuideWorkflow, runBookGuideWorkflow} = await import('../app/ai-run-workflow.js');
  const bookSecret = 'SECRET_BOOK_TEXT_do_not_emit_123';
  const guideSecret = 'SECRET_GUIDE_TEXT_do_not_emit_456';
  const book = {
    id: 'theme-book',
    title: 'Theme Book',
    chapters: [{id: 'c1', title: 'Chapter 1', sections: [{id: 's1', type: 'prose', text: bookSecret}]}]
  };
  const guide = {source: 'local', overview: guideSecret, chapters: [{chapterId: 'c1', focus: guideSecret}]};

  const workflow = createBookGuideWorkflow({book, runId: 'book-guide-1', now: fixedNow});
  workflow.read();
  workflow.request({summary: 'Ask for a study guide.'});
  workflow.write(guide);
  workflow.finish({summary: 'Study guide ready.'});
  const events = workflow.events();
  assert.deepEqual(events.map(event => event.kind), [
    'run.started',
    'step.started', 'file.read', 'step.finished',
    'step.started', 'step.finished',
    'step.started', 'file.write', 'step.finished',
    'run.finished'
  ]);
  const read = events.find(event => event.kind === 'file.read');
  assert.equal(read.target.path, 'books/theme-book/book.json');
  assert.equal(read.data.language, 'json');
  assert.ok(read.data.bytes > 0);
  assert.ok(read.data.lines > 0);
  assert.equal(read.data.revision, 'theme-book');
  assert.equal('content' in read.data, false);
  assert.equal('code' in read.data, false);
  const write = events.find(event => event.kind === 'file.write');
  assert.equal(write.target.path, 'books/theme-book/guide.json');
  assert.equal(write.data.action, 'write');
  assert.ok(write.data.added > 0);
  assert.equal(write.data.removed, 0);
  assert.equal(write.data.language, 'json');
  assert.equal(write.data.revision, 'local');
  assert.equal('content' in write.data, false);
  assert.equal('code' in write.data, false);
  const serialized = JSON.stringify(events);
  assert.equal(serialized.includes(bookSecret), false);
  assert.equal(serialized.includes(guideSecret), false);
  assert.equal(serialized.includes('SECRET_'), false);

  let saved = null;
  const result = await runBookGuideWorkflow({
    book,
    runId: 'book-guide-2',
    now: fixedNow,
    ask: async () => ({guide, message: 'Guide ready.'}),
    save: async value => { saved = value; }
  });
  assert.equal(saved, guide);
  assert.equal(result.guide, guide);
  assert.deepEqual(result.events.map(event => event.kind), [
    'run.started',
    'step.started', 'file.read', 'step.finished',
    'step.started', 'step.finished',
    'step.started', 'file.write', 'step.finished',
    'run.finished'
  ]);
  assert.equal(JSON.stringify(result.events).includes(guideSecret), false);
  assert.equal(JSON.stringify(result.events).includes(bookSecret), false);
});

test('Book Studio workflow marks a failed guide run without leaking the error text', async () => {
  const {runBookGuideWorkflow} = await import('../app/ai-run-workflow.js');
  const secret = 'SECRET_PROVIDER_ERROR_789';
  const seen = [];
  await assert.rejects(
    () => runBookGuideWorkflow({
      book: {id: 'fail-book', title: 'Fail Book', chapters: []},
      runId: 'book-guide-fail',
      now: fixedNow,
      onEvent: event => seen.push(event),
      ask: async () => { throw new Error(secret); }
    }),
    /SECRET_PROVIDER_ERROR_789/
  );
  assert.equal(seen[seen.length - 1].kind, 'run.failed');
  assert.equal(seen[seen.length - 1].data.message, 'The guide request failed.');
  assert.equal(JSON.stringify(seen).includes('SECRET_'), false);
});
