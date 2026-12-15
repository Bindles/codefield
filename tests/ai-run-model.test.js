import test from 'node:test';
import assert from 'node:assert/strict';
import {
  RUN_MODEL_VERSION,
  MAX_EVENTS,
  MAX_STEPS,
  MAX_SUMMARY_CHARS,
  MAX_EVENT_DATA_BYTES,
  MAX_STEP_EVIDENCE_BYTES,
  MAX_RUN_EVIDENCE_BYTES,
  EVENT_KINDS,
  STEP_KINDS,
  isSensitivePath,
  redactPath,
  redactText,
  validateEvent,
  createRunModel,
  reduceRunEvents
} from '../app/ai-run-model.js';

const encoder = new TextEncoder();
const bytes = value => encoder.encode(typeof value === 'string' ? value : JSON.stringify(value)).length;
const stamp = seq => `2026-12-15T10:00:${String(seq % 60).padStart(2, '0')}.${String(seq).padStart(3, '0')}Z`;

function event(seq, kind, extra = {}) {
  return {
    v: RUN_MODEL_VERSION,
    id: `e${seq}`,
    runId: 'run_1',
    seq,
    ts: stamp(seq),
    kind,
    ...extra
  };
}

function stepStarted(seq, stepId, kind = 'read', title = `Step ${stepId}`) {
  return event(seq, 'step.started', {
    stepId,
    summary: title,
    data: {kind, title}
  });
}

function exampleStream() {
  return [
    event(1, 'run.started', {
      summary: 'Add a dark-mode toggle',
      data: {
        workflow: 'chat',
        title: 'Add a dark-mode toggle',
        goal: 'Add a theme toggle and test it.',
        actor: 'Codefield demo',
        model: 'scripted',
        privacy: 'metadata'
      }
    }),
    event(2, 'plan.updated', {
      summary: '3 steps',
      data: {steps: ['Read the theme code', 'Add the toggle', 'Run the test']}
    }),
    stepStarted(3, 's2', 'read', 'Read app/appearance.js'),
    event(4, 'file.read', {
      stepId: 's2',
      summary: 'Read app/appearance.js',
      target: {kind: 'file', path: 'app/appearance.js'},
      data: {bytes: 1220, lines: 38, language: 'javascript', sensitive: false, revision: 'r1'}
    }),
    event(5, 'step.finished', {
      stepId: 's2',
      data: {status: 'done', summary: 'Theme code read', evidence: {hash: 'abc'}}
    }),
    stepStarted(6, 's4', 'write', 'Write app/appearance.js'),
    event(7, 'file.write', {
      stepId: 's4',
      summary: 'Write app/appearance.js',
      target: {kind: 'file', path: 'app/appearance.js'},
      data: {added: 12, removed: 3, bytes: 1680, language: 'javascript', sensitive: false, revision: 'r2'}
    }),
    event(8, 'step.finished', {stepId: 's4', data: {status: 'done'}}),
    stepStarted(9, 's6', 'test', 'Run the test'),
    event(10, 'test.finished', {
      stepId: 's6',
      summary: '6 passed',
      target: {kind: 'test', path: 'tests/appearance.test.js'},
      data: {suite: 'appearance', passed: 6, failed: 0, skipped: 0, durationMs: 840}
    }),
    event(11, 'step.finished', {stepId: 's6', data: {status: 'done'}}),
    event(12, 'run.finished', {summary: '2 files changed, 1 test passed', data: {status: 'done'}})
  ];
}

test('the v1 example stream builds run, steps, file map and summary', () => {
  const model = createRunModel();
  const results = model.applyAll(exampleStream());
  assert.equal(results.length, 12);
  assert.ok(results.every(result => result.accepted));

  const run = model.run();
  assert.equal(run.id, 'run_1');
  assert.equal(run.workflow, 'chat');
  assert.equal(run.title, 'Add a dark-mode toggle');
  assert.equal(run.goal, 'Add a theme toggle and test it.');
  assert.equal(run.actor, 'Codefield demo');
  assert.equal(run.model, 'scripted');
  assert.equal(run.privacy, 'metadata');
  assert.equal(run.status, 'done');
  assert.equal(run.startedAt, stamp(1));
  assert.equal(run.endedAt, stamp(12));

  assert.deepEqual(model.plan(), ['Read the theme code', 'Add the toggle', 'Run the test']);
  const steps = model.steps();
  assert.equal(steps.length, 3);
  assert.deepEqual(steps.map(step => step.id), ['s2', 's4', 's6']);
  assert.deepEqual(steps.map(step => step.kind), ['read', 'write', 'test']);
  assert.deepEqual(steps.map(step => step.seq), [1, 2, 3]);
  assert.ok(steps.every(step => step.status === 'done'));
  assert.equal(model.currentStep().id, 's6');
  assert.deepEqual(steps[0].evidence, [{kind: 'step.finished', value: {hash: 'abc'}, seq: 5}]);

  const map = model.fileMap();
  const appearance = map.files.find(file => file.path === 'app/appearance.js');
  assert.ok(appearance);
  assert.equal(appearance.reads, 1);
  assert.equal(appearance.writes, 1);
  assert.deepEqual(appearance.actions, ['read', 'write']);
  assert.equal(appearance.added, 12);
  assert.equal(appearance.removed, 3);
  assert.equal(appearance.bytes, 1680);
  assert.equal(appearance.lines, 38);
  assert.equal(appearance.language, 'javascript');
  assert.equal(appearance.revision, 'r2');
  assert.equal(appearance.sensitive, false);
  assert.deepEqual(map.edges, [
    {stepId: 's2', path: 'app/appearance.js', action: 'read', seq: 4},
    {stepId: 's4', path: 'app/appearance.js', action: 'write', seq: 7}
  ]);
  assert.equal(map.tests.length, 1);
  assert.equal(map.tests[0].stepId, 's6');
  assert.equal(map.tests[0].passed, 6);

  const summary = model.summary();
  assert.equal(summary.currentFile, 'app/appearance.js');
  assert.equal(summary.currentAction, 'write');
  assert.deepEqual(summary.filesRead, ['app/appearance.js']);
  assert.deepEqual(summary.filesWritten, ['app/appearance.js']);
  assert.equal(summary.added, 12);
  assert.equal(summary.removed, 3);
  assert.deepEqual(summary.commands, []);
  assert.equal(summary.tests.length, 1);
  assert.equal(summary.tests[0].passed, 6);
  assert.equal(summary.blocker, '');
  assert.equal(summary.risk, '');
  assert.equal(summary.nextHumanAction, '');

  const snapshot = model.snapshot();
  assert.equal(snapshot.events.length, 12);
  assert.deepEqual(model.gaps(), []);
  assert.deepEqual(model.collapsed(), {events: 0, steps: 0});
  assert.equal(JSON.parse(JSON.stringify(snapshot)).events[0].id, 'e1');
});

test('the exported constants match the v1 contract', () => {
  assert.equal(RUN_MODEL_VERSION, 1);
  assert.equal(MAX_EVENTS, 500);
  assert.equal(MAX_STEPS, 200);
  assert.equal(MAX_SUMMARY_CHARS, 240);
  assert.equal(MAX_EVENT_DATA_BYTES, 4096);
  assert.equal(MAX_STEP_EVIDENCE_BYTES, 4096);
  assert.equal(MAX_RUN_EVIDENCE_BYTES, 65536);
  assert.equal(EVENT_KINDS.length, 19);
  assert.equal(STEP_KINDS.length, 10);
  assert.ok(EVENT_KINDS.includes('file.read'));
  assert.ok(!EVENT_KINDS.includes('tool.started'));
  assert.ok(STEP_KINDS.includes('approve'));
});

test('validation rejects malformed events without throwing', () => {
  const model = createRunModel();
  const cases = [
    [null, 'invalid_event'],
    ['event', 'invalid_event'],
    [[], 'invalid_event'],
    [{...event(1, 'run.started'), v: 2}, 'unsupported_version'],
    [(() => { const item = event(1, 'run.started'); delete item.v; return item; })(), 'unsupported_version'],
    [event(1, 'tool.started'), 'unknown_kind'],
    [event(1, 'run.started', {kind: ''}), 'unknown_kind'],
    [event(1, 'run.started', {id: ''}), 'invalid_event'],
    [event(1, 'run.started', {runId: ''}), 'invalid_event'],
    [event(1, 'run.started', {seq: 0}), 'invalid_event'],
    [event(1, 'run.started', {seq: 1.5}), 'invalid_event'],
    [event(1, 'run.started', {seq: '1'}), 'invalid_event'],
    [event(1, 'run.started', {ts: 'not-a-date'}), 'invalid_event'],
    [event(1, 'file.read', {data: {bytes: 1}}), 'missing_step_id'],
    [event(1, 'file.read', {stepId: 's1', data: {bytes: 1}}), 'invalid_event'],
    [event(1, 'file.read', {stepId: 's1', target: {kind: 'file'}}), 'invalid_event'],
    [event(1, 'step.started', {stepId: 's1', data: {kind: 'dance'}}), 'invalid_event'],
    [event(1, 'step.started', {stepId: 's1', data: []}), 'invalid_event'],
    [event(1, 'step.started', {stepId: 's1', target: 'file'}), 'invalid_event'],
    [event(1, 'run.started', {summary: 42}), 'invalid_event']
  ];
  for (const [raw, reason] of cases) {
    let result;
    assert.doesNotThrow(() => { result = model.apply(raw); });
    assert.equal(result.accepted, false, JSON.stringify(raw));
    assert.equal(result.reason, reason, JSON.stringify(raw));
  }

  const hostile = {};
  Object.defineProperty(hostile, 'v', {enumerable: true, get() { throw new Error('boom'); }});
  assert.doesNotThrow(() => model.apply(hostile));
  assert.equal(model.apply(hostile).accepted, false);
  assert.equal(model.apply(hostile).reason, 'invalid_event');

  const throwingKey = event(1, 'step.started', {stepId: 's1', data: {}});
  Object.defineProperty(throwingKey.data, 'kind', {enumerable: true, get() { throw new Error('data boom'); }});
  assert.doesNotThrow(() => model.apply(throwingKey));
  assert.equal(model.apply(throwingKey).accepted, false);

  assert.deepEqual(model.applyAll('not an array'), []);
  assert.equal(model.events().length, 0);
  assert.equal(model.run(), null);
  assert.equal(model.currentStep(), null);
  assert.deepEqual(model.steps(), []);
  assert.deepEqual(model.fileMap(), {files: [], edges: [], tests: []});
  assert.deepEqual(model.gaps(), []);
});

test('run-scoped events do not need a stepId, and step-scoped events do', () => {
  const model = createRunModel();
  assert.equal(model.apply(event(1, 'run.started', {summary: 'Start'})).accepted, true);
  assert.equal(model.apply(event(2, 'plan.updated', {data: {steps: ['One']}})).accepted, true);
  assert.equal(model.apply(event(3, 'run.finished', {data: {status: 'done'}})).accepted, true);

  const second = createRunModel();
  assert.equal(second.apply(event(1, 'summary.updated', {data: {risk: 'none'}})).reason, 'missing_step_id');
  assert.equal(second.apply(event(1, 'approval.requested', {data: {question: 'Continue?'}})).reason, 'missing_step_id');
  assert.equal(second.apply(event(1, 'message.delta', {data: {text: 'hi'}})).reason, 'missing_step_id');
});

test('duplicate ids and duplicate seqs are tolerated once', () => {
  const model = createRunModel();
  const first = event(1, 'run.started', {summary: 'Start'});
  assert.equal(model.apply(first).accepted, true);
  const duplicateId = model.apply({...first});
  assert.equal(duplicateId.accepted, false);
  assert.equal(duplicateId.duplicate, true);
  assert.equal(duplicateId.reason, 'duplicate');

  const duplicateSeq = model.apply(event(1, 'plan.updated', {data: {steps: ['Other']}}));
  assert.equal(duplicateSeq.accepted, false);
  assert.equal(duplicateSeq.duplicate, true);
  assert.equal(model.events().length, 1);
  assert.deepEqual(model.plan(), []);
  assert.equal(model.apply(event(2, 'step.started', {stepId: 's1', data: {kind: 'read'}})).accepted, true);
  assert.equal(model.steps().length, 1);
});

test('out-of-order delivery produces the same projection as ordered delivery', () => {
  const ordered = exampleStream();
  const shuffled = [ordered[11], ordered[7], ordered[3], ordered[9], ordered[0], ordered[5], ordered[1], ordered[6], ordered[10], ordered[2], ordered[8], ordered[4]];
  const a = createRunModel();
  const b = createRunModel();
  a.applyAll(ordered);
  const results = b.applyAll(shuffled);
  assert.ok(results.every(result => result.accepted));
  for (const selector of ['run', 'plan', 'steps', 'currentStep', 'fileMap', 'summary', 'gaps', 'collapsed', 'events']) {
    assert.deepEqual(b[selector](), a[selector](), selector);
  }
});

test('a finished run shows the last work item even when earlier steps have no finish event', () => {
  const stream = [
    event(1, 'run.started', {summary: 'Compact stream'}),
    event(2, 'file.read', {stepId: 's2', target: {kind: 'file', path: 'app/appearance.js'}, data: {bytes: 1220}}),
    event(3, 'file.write', {stepId: 's4', target: {kind: 'file', path: 'app/appearance.js'}, data: {added: 12, removed: 3}}),
    event(4, 'test.finished', {stepId: 's6', target: {kind: 'test', path: 'tests/appearance.test.js'}, data: {passed: 6, failed: 0, skipped: 0, durationMs: 840}}),
    event(5, 'run.finished', {data: {status: 'done'}})
  ];
  const model = createRunModel();
  model.applyAll(stream);
  assert.equal(model.currentStep().id, 's6');
  assert.equal(model.currentStep().kind, 'test');
  assert.equal(model.fileMap().files.length, 2);
});

test('a step can arrive after its first file, command or test event', () => {
  const lateStart = [
    event(1, 'run.started', {summary: 'Start'}),
    event(2, 'file.read', {stepId: 's1', target: {kind: 'file', path: 'src/main.js'}, data: {bytes: 10}}),
    event(3, 'step.started', {stepId: 's1', summary: 'Read main', data: {kind: 'read', title: 'Read main'}}),
    event(4, 'step.finished', {stepId: 's1', data: {status: 'done'}})
  ];
  const earlyStart = [lateStart[0], lateStart[2], lateStart[1], lateStart[3]];
  const a = createRunModel();
  const b = createRunModel();
  a.applyAll(earlyStart);
  const late = createRunModel();
  late.applyAll(lateStart);
  b.applyAll([lateStart[3], lateStart[1], lateStart[0], lateStart[2]]);
  assert.deepEqual(late.snapshot(), a.snapshot());
  assert.deepEqual(b.snapshot(), a.snapshot());
  assert.equal(a.steps()[0].title, 'Read main');
  assert.equal(a.fileMap().files[0].reads, 1);
});

test('missing seqs are reported as gaps and never guessed', () => {
  const model = createRunModel();
  model.apply(event(1, 'run.started', {summary: 'Start'}));
  model.apply(stepStarted(2, 's1'));
  model.apply(event(5, 'step.finished', {stepId: 's1', data: {status: 'done'}}));
  assert.deepEqual(model.gaps(), [{afterSeq: 2, beforeSeq: 5, missing: 2}]);
  assert.equal(model.currentStep().id, 's1');
  assert.equal(model.steps().length, 1);
  assert.equal(model.steps()[0].status, 'done');

  const later = createRunModel();
  later.apply(event(4, 'plan.updated', {data: {steps: ['A']}}));
  assert.deepEqual(later.gaps(), [{afterSeq: 0, beforeSeq: 4, missing: 3}]);
});

test('events are capped at 500 and older events collapse', () => {
  const model = createRunModel();
  model.apply(stepStarted(1, 's1'));
  for (let seq = 2; seq <= 650; seq++) {
    const result = model.apply(event(seq, 'message.delta', {stepId: 's1', data: {text: 'x'}}));
    assert.equal(result.accepted, true);
  }
  assert.equal(model.events().length, MAX_EVENTS);
  assert.equal(model.events()[0].seq, 151);
  assert.equal(model.events().at(-1).seq, 650);
  assert.deepEqual(model.collapsed(), {events: 150, steps: 0});
  assert.equal(model.counts().events, 500);
  assert.equal(model.counts().collapsedEvents, 150);
  assert.equal(model.summary().currentFile, '');
  assert.equal(model.currentStep().id, 's1');
  assert.equal(model.apply(event(651, 'message.delta', {stepId: 's1', data: {text: 'x'}})).accepted, true);
  assert.equal(model.collapsed().events, 151);
  assert.equal(model.events()[0].seq, 152);
});

test('steps are capped at 200 and older steps collapse while the newest stay current', () => {
  const model = createRunModel();
  model.apply(event(1, 'run.started', {summary: 'Many steps'}));
  for (let index = 1; index <= 250; index++) {
    const result = model.apply(stepStarted(index + 1, `s${index}`, 'read', `Read ${index}`));
    assert.equal(result.accepted, true);
  }
  const steps = model.steps();
  assert.equal(steps.length, MAX_STEPS);
  assert.equal(steps[0].id, 's51');
  assert.equal(steps.at(-1).id, 's250');
  assert.equal(steps[0].seq, 51);
  assert.equal(model.collapsed().steps, 50);
  assert.equal(model.counts().totalSteps, 250);
  assert.equal(model.counts().steps, 200);
  assert.equal(model.currentStep().id, 's250');
  assert.equal(model.currentStep().seq, 250);
});

test('events after run.finished are dropped, but a new run id starts a new run', () => {
  const model = createRunModel();
  model.apply(event(1, 'run.started', {summary: 'Done soon'}));
  model.apply(stepStarted(2, 's1'));
  model.apply(event(3, 'run.finished', {data: {status: 'done'}, summary: 'Finished'}));
  const late = model.apply(event(4, 'file.read', {stepId: 's1', target: {kind: 'file', path: 'later.js'}, data: {bytes: 1}}));
  assert.equal(late.accepted, false);
  assert.equal(late.reason, 'after_finish');
  assert.equal(model.fileMap().files.length, 0);
  assert.equal(model.run().status, 'done');

  const nextRun = model.apply({
    ...event(1, 'run.started', {id: 'new-e1', runId: 'run_2', summary: 'Second run'}),
    data: {title: 'Second run'}
  });
  assert.equal(nextRun.accepted, true);
  assert.equal(nextRun.newRun, true);
  assert.equal(model.run().id, 'run_2');
  assert.equal(model.run().title, 'Second run');
  assert.equal(model.events().length, 1);
  assert.equal(model.steps().length, 0);
  assert.equal(model.fileMap().files.length, 0);
});

test('an earlier event that arrives after a terminal event is kept, later ones are removed', () => {
  const model = createRunModel();
  model.apply(event(1, 'run.started', {summary: 'Start'}));
  model.apply(event(3, 'step.started', {stepId: 's1', data: {kind: 'read', title: 'After end'}}));
  const terminal = model.apply(event(2, 'run.finished', {data: {status: 'done'}}));
  assert.equal(terminal.accepted, true);
  assert.equal(model.run().status, 'done');
  assert.deepEqual(model.events().map(item => item.seq), [1, 2]);
  assert.equal(model.steps().length, 0);
  const replay = model.apply(event(3, 'step.started', {stepId: 's1', data: {kind: 'read', title: 'After end'}}));
  assert.equal(replay.accepted, false);
});

test('a model with a fixed runId rejects events for another run', () => {
  const model = createRunModel({runId: 'run_a'});
  assert.equal(model.apply(event(1, 'run.started', {runId: 'run_b'})).reason, 'run_mismatch');
  assert.equal(model.apply(event(1, 'run.started', {runId: 'run_a'})).accepted, true);
  assert.equal(model.run().id, 'run_a');
  assert.equal(model.apply(event(2, 'run.finished', {runId: 'run_a', data: {status: 'done'}})).accepted, true);
  assert.equal(model.apply(event(3, 'run.started', {runId: 'run_b'})).reason, 'run_mismatch');
});

test('home paths are replaced, absolute paths are shortened by default, and fullPaths opts in', () => {
  assert.equal(redactPath('C:\\Users\\alice\\project\\src\\app.js'), '~/project/src/app.js');
  assert.equal(redactPath('/home/bob/project/readme.md'), '~/project/readme.md');
  assert.equal(redactPath('/Users/carol/code/app.js'), '~/code/app.js');
  assert.equal(redactPath('/opt/private/data/report.csv'), '…/data/report.csv');
  assert.equal(redactPath('/opt/private/data/report.csv', {fullPaths: true}), '/opt/private/data/report.csv');
  assert.equal(redactPath('/home/bob/project/src/main.js', {workspace: '/home/bob/project'}), 'src/main.js');
  assert.equal(redactPath('C:\\Users\\alice\\proj\\a.js', {workspace: 'C:/Users/alice/proj'}), 'a.js');
  assert.equal(redactPath('src\\lib\\a.js'), 'src/lib/a.js');

  const model = createRunModel();
  model.apply(event(1, 'run.started', {summary: 'Path test'}));
  const read = model.apply(event(2, 'file.read', {
    stepId: 's1',
    target: {kind: 'file', path: 'C:\\Users\\alice\\project\\src\\app.js'},
    data: {bytes: 12, lines: 2}
  }));
  assert.equal(read.accepted, true);
  assert.equal(model.events()[1].target.path, '~/project/src/app.js');
  assert.equal(model.events()[1].redacted, true);
  assert.equal(model.fileMap().files[0].path, '~/project/src/app.js');
  assert.equal(model.summary().currentFile, '~/project/src/app.js');

  const full = createRunModel({fullPaths: true});
  full.apply(event(1, 'run.started', {summary: 'Full path'}));
  full.apply(event(2, 'file.read', {stepId: 's1', target: {kind: 'file', path: '/opt/data/report.csv'}, data: {}}));
  assert.equal(full.fileMap().files[0].path, '/opt/data/report.csv');
  assert.equal(full.events()[1].redacted, false);
});

test('sensitive paths are marked and their content is never kept', () => {
  assert.equal(isSensitivePath('project/.env'), true);
  assert.equal(isSensitivePath('.env.local'), true);
  assert.equal(isSensitivePath('.env.example'), false);
  assert.equal(isSensitivePath('~/.ssh/id_rsa'), true);
  assert.equal(isSensitivePath('secrets/api.txt'), true);
  assert.equal(isSensitivePath('src/app.js'), false);

  const model = createRunModel({privacy: 'code'});
  model.apply(event(1, 'run.started', {data: {privacy: 'code'}}));
  model.apply(event(2, 'file.read', {
    stepId: 's1',
    target: {kind: 'file', path: 'project/.env'},
    data: {bytes: 24, content: 'API_KEY=super-secret-value', text: 'super-secret-value'}
  }));
  model.apply(event(3, 'file.diff', {
    stepId: 's1',
    target: {kind: 'file', path: 'project/.env'},
    data: {diff: '--- a/.env\n+++ b/.env\n+API_KEY=super-secret-value'}
  }));
  const file = model.fileMap().files[0];
  assert.equal(file.path, 'project/.env');
  assert.equal(file.sensitive, true);
  const readData = model.events()[1].data;
  assert.equal(readData.content, '[redacted content]');
  assert.equal(readData.text, '[redacted content]');
  assert.equal(model.events()[1].redacted, true);
  const nested = model.apply(event(20, 'file.read', {
    stepId: 's1',
    target: {kind: 'file', path: 'private/notes.txt'},
    data: {file: {content: 'private body', diff: 'private diff'}, meta: {text: 'nested text'}}
  }));
  assert.equal(nested.accepted, true);
  const nestedData = model.events().at(-1).data;
  assert.equal(nestedData.file.content, '[redacted content]');
  assert.equal(nestedData.file.diff, '[redacted content]');
  assert.equal(nestedData.meta.text, '[redacted content]');
  assert.ok(!JSON.stringify(model.snapshot()).includes('private body'));
  assert.deepEqual(model.events()[2].data, {diff: '[redacted diff]'});
  assert.equal(model.events()[2].redacted, true);
  const json = JSON.stringify(model.snapshot());
  assert.ok(!json.includes('super-secret-value'));
  assert.ok(!json.includes('API_KEY='));
});

test('file diffs stay only when privacy is code and the path is not sensitive', () => {
  const metadata = createRunModel();
  metadata.apply(event(1, 'run.started', {data: {privacy: 'metadata'}}));
  metadata.apply(event(2, 'file.diff', {
    stepId: 's1',
    target: {kind: 'file', path: 'src/app.js'},
    data: {diff: '+const theme = "dark";'},
    summary: 'Diff'
  }));
  assert.equal(metadata.events()[1].data.diff, '[redacted diff]');
  assert.equal(metadata.events()[1].redacted, true);
  assert.deepEqual(metadata.currentStep().evidence, [{kind: 'file.diff', path: 'src/app.js', redacted: true, seq: 2}]);

  const code = createRunModel();
  code.apply(event(1, 'run.started', {data: {privacy: 'code'}}));
  code.apply(event(2, 'file.diff', {
    stepId: 's1',
    target: {kind: 'file', path: 'src/app.js'},
    data: {diff: '+const theme = "dark";'},
    summary: 'Diff'
  }));
  // The run metadata is rebuilt from the first event, so the diff is known to
  // be allowed when events arrive in order.
  assert.equal(code.events()[1].redacted, false);
  assert.equal(code.events()[1].data.diff, '+const theme = "dark";');
  assert.equal(code.currentStep().evidence[0].diff, '+const theme = "dark";');
});

test('secrets, emails, IPs, binary data and prototype keys are removed from event fields', () => {
  assert.equal(redactText('mail dev@example.org from 10.0.0.5'), 'mail [redacted email] from [redacted ip]');
  assert.equal(redactText('Bearer abcdef123456'), 'Bearer [redacted]');
  assert.equal(redactText('token=abcdef123456'), 'token=[redacted]');
  assert.equal(redactText('MY_API_KEY=abc123 my_token: xyz'), 'MY_API_KEY=[redacted] my_token: [redacted]');
  assert.equal(redactText('C:\\Users\\alice\\project'), '~/project');

  const raw = event(2, 'command.finished', {
    stepId: 's1',
    summary: 'Contact dev@example.org or visit 192.168.1.20 in /home/alice/work',
    data: {
      command: 'curl -H "Authorization: Bearer abcdef123456" https://user:pass@example.com/x',
      cwd: 'C:\\Users\\alice\\project',
      apiKey: 'sk-1234567890abcdef',
      token: 'tok_1234567890',
      cookie: 'session=abc123',
      password: 'hunter2',
      note: 'home /home/alice/project/x.js email bob@example.com ip 10.0.0.7',
      email: 'alice@example.org',
      ip: '172.16.0.5',
      nested: {authorization: 'Bearer nested-secret', safe: 'keep'}
    }
  });
  raw.data.authorized = true;
  raw.summary = raw.summary;
  const model = createRunModel();
  model.apply(event(1, 'run.started', {summary: 'Start'}));
  const result = model.apply(raw);
  assert.equal(result.accepted, true);
  const accepted = model.events()[1];
  assert.equal(accepted.redacted, true);
  const json = JSON.stringify(accepted);
  for (const secret of ['abcdef123456', 'sk-1234567890abcdef', 'tok_1234567890', 'session=abc123', 'hunter2', 'user:pass', 'dev@example.org', 'alice@example.org', 'bob@example.com', '192.168.1.20', '10.0.0.7', '172.16.0.5', 'nested-secret', '/home/alice', 'C:\\\\Users\\\\alice']) {
    assert.ok(!json.includes(secret), `leaked ${secret}`);
  }
  assert.ok(accepted.summary.length <= MAX_SUMMARY_CHARS);
  assert.ok(accepted.summary.includes('[redacted email]'));
  assert.ok(accepted.summary.includes('[redacted ip]'));
  assert.ok(accepted.summary.includes('~/work'));
  assert.equal(accepted.data.cwd, '~/project');
  assert.equal(accepted.data.apiKey, '[redacted]');
  assert.equal(accepted.data.token, '[redacted]');
  assert.equal(accepted.data.cookie, '[redacted]');
  assert.equal(accepted.data.password, '[redacted]');
  assert.equal(accepted.data.email, '[redacted email]');
  assert.equal(accepted.data.ip, '[redacted ip]');
  assert.equal(accepted.data.nested.authorization, '[redacted]');
  assert.equal(accepted.data.nested.safe, 'keep');
  assert.ok(accepted.data.note.includes('~/project/x.js'));
  assert.ok(accepted.data.note.includes('[redacted email]'));
  assert.ok(accepted.data.note.includes('[redacted ip]'));
  assert.equal(accepted.data.authorized, true);
  assert.equal(redactText('/home/alice\\project'), '~/project');

  const delta = model.apply(event(3, 'message.delta', {stepId: 's1', data: {text: 'abc\u0000def'}}));
  assert.equal(delta.accepted, true);
  assert.equal(model.events()[2].data.text, '[redacted binary]');
  model.apply(event(4, 'file.write', {stepId: 's1', target: {kind: 'file', path: 'assets/logo.png'}, data: {contentBase64: 'AAAA', binary: true}}));
  assert.equal(model.events()[3].data.contentBase64, '[redacted binary]');
  assert.equal(model.events()[3].data.binary, '[redacted binary]');

  const pollution = JSON.parse('{"__proto__":{"polluted":true},"constructor":"x","safe":1}');
  const clean = model.apply(event(5, 'summary.updated', {stepId: 's1', data: {...pollution, risk: 'ok', 'dev@example.org': 'value', 'sk-1234567890abcdef': 'key leak'}}));
  assert.equal(clean.accepted, true);
  assert.equal(Object.prototype.polluted, undefined);
  assert.equal(Object.hasOwn(model.events()[4].data, '__proto__'), false);
  assert.equal(Object.hasOwn(model.events()[4].data, 'constructor'), false);
  assert.equal(model.events()[4].data.safe, 1);
  assert.equal(model.events()[4].data['[redacted email]'], 'value');
  assert.ok(!JSON.stringify(model.events()[4]).includes('dev@example.org'));
  assert.ok(!JSON.stringify(model.events()[4]).includes('sk-1234567890abcdef'));
  assert.equal(model.summary().risk, 'ok');

  const cyclic = {name: 'root'};
  cyclic.self = cyclic;
  const cyclicResult = model.apply(event(6, 'summary.updated', {stepId: 's1', data: {risk: 'cyclic', nested: cyclic}}));
  assert.equal(cyclicResult.accepted, true);
  assert.equal(model.events()[5].data.nested.self, '[redacted cycle]');
  assert.doesNotThrow(() => JSON.stringify(model.snapshot()));
});

test('event.data is capped at 4 KB and long strings are shortened', () => {
  const model = createRunModel({privacy: 'code'});
  model.apply(event(1, 'run.started', {data: {privacy: 'code'}}));
  const longDiff = 'a'.repeat(12000);
  const result = model.apply(event(2, 'file.diff', {
    stepId: 's1',
    target: {kind: 'file', path: 'src/app.js'},
    data: {diff: longDiff, nested: {payload: 'b'.repeat(6000), items: Array.from({length: 150}, (_, index) => `item-${index}`)}}
  }));
  assert.equal(result.accepted, true);
  const accepted = model.events()[1];
  assert.ok(bytes(accepted.data) <= MAX_EVENT_DATA_BYTES);
  assert.ok(JSON.stringify(accepted.data).length <= MAX_EVENT_DATA_BYTES);
  assert.equal(accepted.redacted, true);
  assert.ok(accepted.data.diff.length < longDiff.length);
  assert.equal(accepted.data.nested.items.length, 100);
});

test('evidence is capped at 4 KB per step and 64 KB per run', () => {
  const model = createRunModel();
  model.apply(event(1, 'run.started', {summary: 'Evidence'}));
  model.apply(stepStarted(2, 's1', 'test', 'Test evidence'));
  for (let index = 0; index < 10; index++) {
    model.apply(event(3 + index, 'error', {stepId: 's1', data: {message: `error-${index} ` + 'm'.repeat(900)}}));
  }
  const step = model.steps()[0];
  assert.ok(bytes(step.evidence) <= MAX_STEP_EVIDENCE_BYTES);
  assert.equal(step.evidenceTruncated, true);
  assert.ok(step.evidence.length >= 1);
  assert.ok(JSON.stringify(step.evidence).includes('error-9'));

  const many = createRunModel();
  many.apply(event(1, 'run.started', {summary: 'Many evidence'}));
  let seq = 2;
  for (let index = 0; index < 40; index++) {
    const stepId = `s${index}`;
    many.apply(stepStarted(seq++, stepId, 'test', `Step ${index}`));
    for (let errorIndex = 0; errorIndex < 4; errorIndex++) {
      many.apply(event(seq++, 'error', {stepId, data: {message: `step-${index}-error-${errorIndex} ` + 'e'.repeat(680)}}));
    }
  }
  const totalEvidenceBytes = many.steps().reduce((sum, item) => sum + bytes(item.evidence), 0);
  assert.ok(totalEvidenceBytes <= MAX_RUN_EVIDENCE_BYTES);
  assert.ok(many.steps().some(item => item.evidenceTruncated === true));
  assert.equal(many.events().length, 201);
  assert.ok(many.steps().length <= 200);
});

test('currentStep follows the active, waiting, failed and settled step', () => {
  const model = createRunModel();
  model.apply(event(1, 'run.started', {summary: 'Flow'}));
  model.apply(stepStarted(2, 's1', 'read', 'Read'));
  assert.equal(model.currentStep().id, 's1');
  assert.equal(model.currentStep().status, 'active');
  model.apply(event(3, 'step.finished', {stepId: 's1', data: {status: 'done'}}));
  assert.equal(model.currentStep().id, 's1');
  assert.equal(model.currentStep().status, 'done');
  model.apply(stepStarted(4, 's2', 'write', 'Write'));
  assert.equal(model.currentStep().id, 's2');
  model.apply(event(5, 'approval.requested', {stepId: 's3', data: {question: 'Apply?', options: ['Yes', 'No']}}));
  assert.equal(model.currentStep().id, 's2');
  model.apply(event(6, 'step.finished', {stepId: 's2', data: {status: 'done'}}));
  assert.equal(model.currentStep().id, 's3');
  assert.equal(model.currentStep().status, 'waiting');
  assert.deepEqual(model.currentStep().approval.options, ['Yes', 'No']);
  assert.equal(model.apply(event(7, 'approval.resolved', {stepId: 's3', data: {choice: 'Yes'}})).accepted, true);
  assert.equal(model.currentStep().id, 's3');
  assert.equal(model.currentStep().status, 'done');
  assert.equal(model.currentStep().approval.choice, 'Yes');

  model.apply(stepStarted(8, 's4', 'run', 'Run tests'));
  model.apply(event(9, 'error', {stepId: 's4', data: {message: 'Test failed'}}));
  model.apply(event(10, 'run.failed', {data: {status: 'failed'}, summary: 'Run failed'}));
  assert.equal(model.run().status, 'failed');
  assert.equal(model.currentStep().id, 's4');
  assert.equal(model.currentStep().error, 'Test failed');
  assert.equal(model.summary().blocker, 'Test failed');

  const cancelled = createRunModel();
  cancelled.apply(event(1, 'run.started', {}));
  cancelled.apply(stepStarted(2, 's1', 'run', 'Run'));
  cancelled.apply(event(3, 'run.cancelled', {data: {reason: 'Stopped'}, summary: 'Stopped'}));
  assert.equal(cancelled.run().status, 'cancelled');
  assert.equal(cancelled.run().endedAt, stamp(3));
});

test('commands and tests are summarized once and update the file map', () => {
  const model = createRunModel();
  model.apply(event(1, 'run.started', {summary: 'Checks'}));
  model.apply(stepStarted(2, 's1', 'run', 'Run build'));
  model.apply(event(3, 'command.started', {stepId: 's1', data: {command: 'npm test', cwd: 'project'}}));
  model.apply(event(4, 'command.finished', {stepId: 's1', data: {command: 'npm test', exitCode: 2, durationMs: 1200}}));
  assert.equal(model.steps()[0].status, 'failed');
  assert.equal(model.steps()[0].command.exitCode, 2);
  assert.equal(model.summary().commands.length, 1);
  assert.deepEqual(model.summary().commands[0], {stepId: 's1', command: 'npm test', exitCode: 2, durationMs: 1200, seq: 3});

  model.apply(stepStarted(5, 's2', 'test', 'Run tests'));
  model.apply(event(6, 'test.started', {stepId: 's2', data: {suite: 'unit', count: 7}, target: {kind: 'test', path: 'tests/unit.test.js'}}));
  model.apply(event(7, 'test.finished', {
    stepId: 's2',
    target: {kind: 'test', path: 'tests/unit.test.js'},
    data: {suite: 'unit', passed: 5, failed: 2, skipped: 1, durationMs: 830}
  }));
  const testStep = model.steps()[1];
  assert.equal(testStep.kind, 'test');
  assert.equal(testStep.status, 'failed');
  assert.equal(testStep.test.passed, 5);
  assert.equal(testStep.test.failed, 2);
  assert.equal(testStep.test.skipped, 1);
  assert.equal(testStep.test.status, 'fail');
  const testFile = model.fileMap().files.find(file => file.path === 'tests/unit.test.js');
  assert.ok(testFile);
  assert.equal(testFile.tests.passed, 5);
  assert.equal(testFile.tests.failed, 2);
  assert.equal(testFile.tests.skipped, 1);
  assert.equal(testFile.tests.count, 8);
  assert.equal(testFile.tests.status, 'fail');
  assert.equal(model.summary().tests.length, 1);
  assert.equal(model.summary().tests[0].passed, 5);
});

test('a completed code run cannot carry its privacy into a new run diff', () => {
  const model = createRunModel();
  model.apply(event(1, 'run.started', {data: {privacy: 'code'}}));
  model.apply(event(2, 'run.finished', {data: {status: 'done'}}));
  const next = model.apply({
    ...event(1, 'file.diff', {id: 'r2-e1', runId: 'run_2', stepId: 's1', target: {kind: 'file', path: 'src/app.js'}, data: {diff: '+const mode = "dark";'}})
  });
  assert.equal(next.accepted, true);
  assert.equal(next.newRun, true);
  assert.equal(model.run().id, 'run_2');
  assert.equal(model.events()[0].data.diff, '[redacted diff]');
  assert.equal(model.events()[0].redacted, true);
  assert.equal(model.currentStep().evidence[0].redacted, true);
});

test('summary.updated overrides computed fields and clears explicit values', () => {
  const cleared = createRunModel();
  cleared.apply(event(1, 'run.started', {}));
  cleared.apply(event(2, 'error', {stepId: 's1', data: {message: 'First failure'}}));
  assert.equal(cleared.summary().blocker, 'First failure');
  cleared.apply(event(3, 'summary.updated', {stepId: 's1', data: {blocker: ''}}));
  assert.equal(cleared.summary().blocker, '');

  const model = createRunModel();
  model.apply(event(1, 'run.started', {summary: 'Summary'}));
  model.apply(event(2, 'file.read', {stepId: 's1', target: {kind: 'file', path: 'src/a.js'}, data: {bytes: 10}}));
  model.apply(event(3, 'file.write', {stepId: 's2', target: {kind: 'file', path: 'src/a.js'}, data: {added: 2, removed: 1}}));
  model.apply(event(4, 'summary.updated', {
    stepId: 's3',
    data: {
      currentFile: 'src/a.js',
      currentAction: 'writing',
      filesRead: ['src/a.js', 'src/b.js'],
      filesWritten: ['src/a.js'],
      added: 9,
      removed: 4,
      risk: 'Low risk',
      openRisk: 'Overridden risk',
      blocker: 'Waiting for review',
      nextAction: 'Review the diff'
    }
  }));
  const summary = model.summary();
  assert.equal(summary.currentFile, 'src/a.js');
  assert.equal(summary.currentAction, 'writing');
  assert.deepEqual(summary.filesRead, ['src/a.js', 'src/b.js']);
  assert.deepEqual(summary.filesWritten, ['src/a.js']);
  assert.equal(summary.added, 9);
  assert.equal(summary.removed, 4);
  assert.equal(summary.risk, 'Overridden risk');
  assert.equal(summary.blocker, 'Waiting for review');
  assert.equal(summary.nextHumanAction, 'Review the diff');
  assert.equal(model.steps().find(step => step.id === 's3').kind, 'summarize');
});

test('plan, message, approval and finish events stay bounded and typed', () => {
  const model = createRunModel();
  model.apply(event(1, 'run.started', {summary: 'Plan'}));
  model.apply(event(2, 'plan.updated', {
    data: {
      steps: [
        'Read the code',
        {title: 'Write the change', id: 'plan-2'},
        {title: 42},
        'x'.repeat(300)
      ]
    }
  }));
  const plan = model.plan();
  assert.equal(plan.length, 3);
  assert.equal(plan[0], 'Read the code');
  assert.equal(plan[1], 'Write the change');
  assert.ok(plan[2].length <= 160);

  model.apply(event(3, 'message.delta', {stepId: 's1', data: {text: 'Hello '}}));
  model.apply(event(4, 'message.delta', {stepId: 's1', data: {text: 'world'}}));
  assert.equal(model.steps()[0].message, 'Hello world');
  model.apply(event(5, 'message.delta', {stepId: 's1', data: {text: 'z'.repeat(5000)}}));
  assert.ok(model.steps()[0].message.length <= 4096);
  assert.equal(model.steps()[0].redacted, true);

  model.apply(event(6, 'step.finished', {stepId: 's1', data: {status: 'skipped', summary: 'Skipped step'}}));
  assert.equal(model.steps()[0].status, 'skipped');
  assert.equal(model.steps()[0].summary, 'Skipped step');
  model.apply(event(7, 'step.started', {stepId: 's2', summary: 'Check', data: {kind: 'run', title: 'Run check'}}));
  model.apply(event(8, 'command.finished', {stepId: 's2', data: {command: 'false', exitCode: 1}}));
  assert.equal(model.steps()[1].status, 'failed');
  model.apply(event(9, 'step.finished', {stepId: 's2', data: {status: 'done'}}));
  assert.equal(model.steps()[1].status, 'done');
});

test('validateEvent and reduceRunEvents expose the same contract', () => {
  const valid = validateEvent(event(1, 'run.started', {summary: '  Hello   world  '}));
  assert.equal(valid.ok, true);
  assert.equal(valid.event.summary, 'Hello world');
  assert.equal(valid.event.redacted, false);
  const unknown = validateEvent(event(1, 'unknown.event'));
  assert.deepEqual({ok: unknown.ok, reason: unknown.reason}, {ok: false, reason: 'unknown_kind'});
  const missing = validateEvent(event(1, 'file.read', {data: {path: 'a.js'}}));
  assert.equal(missing.ok, false);
  assert.equal(missing.reason, 'missing_step_id');

  const snapshot = reduceRunEvents(exampleStream());
  assert.equal(snapshot.run.id, 'run_1');
  assert.equal(snapshot.steps.length, 3);
  assert.equal(snapshot.currentStep.id, 's6');
  assert.equal(snapshot.summary.added, 12);
  const empty = reduceRunEvents([]);
  assert.equal(empty.run, null);
  assert.equal(empty.currentStep, null);
  assert.deepEqual(empty.steps, []);
  assert.deepEqual(empty.gaps, []);
});

test('reset clears the model and reuses the fixed runId option', () => {
  const model = createRunModel({runId: 'run_a'});
  model.apply(event(1, 'run.started', {runId: 'run_a', summary: 'One'}));
  model.apply({...stepStarted(2, 's1'), runId: 'run_a'});
  assert.equal(model.steps().length, 1);
  model.reset();
  assert.equal(model.run(), null);
  assert.equal(model.steps().length, 0);
  assert.equal(model.events().length, 0);
  assert.equal(model.counts().runsSeen, 0);
  assert.equal(model.apply(event(1, 'run.started', {runId: 'run_a', summary: 'Again'})).accepted, true);
  assert.equal(model.apply(event(2, 'run.started', {runId: 'run_b', summary: 'Other'})).reason, 'run_mismatch');
});

test('default metadata privacy drops file content, prompts, provider responses and command output', () => {
  const model = createRunModel();
  model.apply(event(1, 'run.started', {data: {privacy: 'metadata'}}));
  model.apply(event(2, 'file.read', {
    stepId: 's1',
    target: {kind: 'file', path: 'src/theme.js'},
    data: {
      bytes: 40,
      code: 'const secretTheme = "pine";',
      content: 'raw file body',
      nested: {text: 'nested raw text', note: 'kept note'}
    }
  }));
  model.apply(event(3, 'file.write', {
    stepId: 's2',
    target: {kind: 'file', path: 'src/theme.js'},
    data: {action: 'write', added: 1, removed: 0, content: 'raw write body'}
  }));
  model.apply(event(4, 'command.finished', {
    stepId: 's3',
    data: {command: 'npm test', exitCode: 0, output: 'raw command output', stdout: 'raw stdout'}
  }));
  model.apply(event(5, 'message.delta', {
    stepId: 's4',
    data: {
      text: 'Visible assistant message.',
      prompt: 'system prompt secret',
      rawPrompt: 'raw user prompt',
      response: 'raw provider response',
      providerResponse: {text: 'nested provider response'},
      completion: 'raw completion'
    }
  }));
  const json = JSON.stringify(model.snapshot());
  for (const leaked of ['raw file body', 'const secretTheme', 'nested raw text', 'raw write body', 'raw command output', 'raw stdout', 'system prompt secret', 'raw user prompt', 'raw provider response', 'nested provider response', 'raw completion']) {
    assert.ok(!json.includes(leaked), `leaked ${leaked}`);
  }
  const events = model.events();
  assert.equal(events[1].data.content, '[redacted content]');
  assert.equal(events[1].data.code, '[redacted content]');
  assert.equal(events[1].data.nested.text, '[redacted content]');
  assert.equal(events[1].data.nested.note, 'kept note');
  assert.equal(events[2].data.content, '[redacted content]');
  assert.equal(events[3].data.output, '[redacted content]');
  assert.equal(events[3].data.stdout, '[redacted content]');
  assert.equal(events[3].data.command, 'npm test');
  assert.equal(events[4].data.text, 'Visible assistant message.');
  assert.equal(events[4].data.prompt, '[redacted]');
  assert.equal(events[4].data.response, '[redacted]');
  assert.equal(events[4].data.providerResponse, '[redacted]');
  assert.equal(events[4].data.completion, '[redacted]');

  const code = createRunModel();
  code.apply(event(1, 'run.started', {data: {privacy: 'code'}}));
  code.apply(event(2, 'file.write', {stepId: 's1', target: {kind: 'file', path: 'src/theme.js'}, data: {content: 'kept code body'}}));
  code.apply(event(3, 'message.delta', {stepId: 's2', data: {text: 'note', prompt: 'still secret'}}));
  assert.equal(code.events()[1].data.content, 'kept code body');
  assert.equal(code.events()[2].data.prompt, '[redacted]');
  assert.ok(!JSON.stringify(code.snapshot()).includes('still secret'));
});

test('run.failed surfaces its message and last good step as the blocker', () => {
  const model = createRunModel();
  model.apply(event(1, 'run.started', {summary: 'Build'}));
  model.apply(stepStarted(2, 's1', 'read', 'Read source'));
  model.apply(event(3, 'step.finished', {stepId: 's1', data: {status: 'done'}}));
  model.apply(stepStarted(4, 's2', 'write', 'Write fix'));
  model.apply(event(5, 'run.failed', {
    data: {message: 'Compile error: missing semicolon', lastGoodStep: 's1'},
    summary: 'Run failed'
  }));
  const run = model.run();
  assert.equal(run.status, 'failed');
  assert.equal(run.message, 'Compile error: missing semicolon');
  assert.equal(run.lastGoodStep, 's1');
  assert.equal(model.summary().blocker, 'Compile error: missing semicolon');

  const derived = createRunModel();
  derived.apply(event(1, 'run.started', {}));
  derived.apply(stepStarted(2, 's1', 'read', 'Read'));
  derived.apply(event(3, 'step.finished', {stepId: 's1', data: {status: 'done'}}));
  derived.apply(stepStarted(4, 's2', 'write', 'Write'));
  derived.apply(event(5, 'run.failed', {data: {message: 'Write failed'}}));
  assert.equal(derived.run().lastGoodStep, 's1');
  assert.equal(derived.summary().blocker, 'Write failed');
});

test('compressed IPv6, file URLs and shortened sensitive paths are redacted and marked', () => {
  assert.equal(redactText('fe80::1'), '[redacted ip]');
  assert.equal(redactText('host 2001:db8::1 port'), 'host [redacted ip] port');
  assert.equal(redactText('loopback ::1 ok'), 'loopback [redacted ip] ok');
  assert.equal(redactText('std::vector<a::before>'), 'std::vector<a::before>');
  const url = redactText('file:///Users/alice/project/app.js');
  assert.equal(url, 'file://~/project/app.js');
  assert.ok(!url.includes('alice'));

  const model = createRunModel();
  model.apply(event(1, 'run.started', {data: {privacy: 'code'}}));
  model.apply(event(2, 'file.read', {
    stepId: 's1',
    target: {kind: 'file', path: '/opt/private/data/report.csv'},
    data: {bytes: 40, content: 'confidential report rows'}
  }));
  const accepted = model.events()[1];
  assert.equal(accepted.sensitive, true);
  assert.equal(accepted.data.content, '[redacted content]');
  const file = model.fileMap().files[0];
  assert.equal(file.path, '…/data/report.csv');
  assert.equal(file.sensitive, true);
  assert.equal(model.currentStep().touches[0].sensitive, true);
  assert.ok(!JSON.stringify(model.snapshot()).includes('confidential report rows'));
});

test('file.diff projection is identical in ordered and reversed delivery', () => {
  const started = event(1, 'run.started', {data: {privacy: 'code'}});
  const diff = event(2, 'file.diff', {
    stepId: 's1',
    target: {kind: 'file', path: 'src/app.js'},
    data: {diff: '+const theme = "dark";'}
  });
  const ordered = createRunModel();
  assert.equal(ordered.apply(started).accepted, true);
  assert.equal(ordered.apply(diff).accepted, true);
  const reversed = createRunModel();
  reversed.apply(diff);
  assert.equal(reversed.events()[0].data.diff, '[redacted diff]');
  assert.ok(!JSON.stringify(reversed.snapshot()).includes('const theme'));
  reversed.apply(started);
  assert.equal(reversed.events()[1].data.diff, '+const theme = "dark";');
  assert.equal(reversed.currentStep().evidence[0].diff, '+const theme = "dark";');
  assert.deepEqual(reversed.snapshot(), ordered.snapshot());

  const metaStart = event(1, 'run.started', {data: {privacy: 'metadata'}});
  const metaOrdered = createRunModel();
  metaOrdered.apply(metaStart);
  metaOrdered.apply(diff);
  const metaReversed = createRunModel();
  metaReversed.apply(diff);
  metaReversed.apply(metaStart);
  assert.deepEqual(metaReversed.snapshot(), metaOrdered.snapshot());
  assert.equal(metaReversed.events()[1].data.diff, '[redacted diff]');

  const outOfOrderTerminal = createRunModel();
  outOfOrderTerminal.apply(event(3, 'run.finished', {data: {status: 'done'}}));
  outOfOrderTerminal.apply(diff);
  outOfOrderTerminal.apply(started);
  assert.equal(outOfOrderTerminal.events()[1].data.diff, '+const theme = "dark";');
  assert.equal(outOfOrderTerminal.currentStep().evidence[0].diff, '+const theme = "dark";');
});

test('delete actions and zero-test runs report the real action and failure', () => {
  const model = createRunModel();
  model.apply(event(1, 'run.started', {}));
  model.apply(stepStarted(2, 's1', 'write', 'Remove old file'));
  model.apply(event(3, 'file.write', {
    stepId: 's1',
    target: {kind: 'file', path: 'src/old.js'},
    data: {action: 'delete', added: 0, removed: 10}
  }));
  assert.equal(model.summary().currentFile, 'src/old.js');
  assert.equal(model.summary().currentAction, 'delete');
  const written = model.fileMap().files.find(file => file.path === 'src/old.js');
  assert.ok(written.actions.includes('delete'));
  assert.equal(written.removed, 10);

  model.apply(stepStarted(4, 's2', 'test', 'Empty test file'));
  model.apply(event(5, 'test.started', {
    stepId: 's2',
    target: {kind: 'test', path: 'tests/empty.test.js'},
    data: {suite: 'empty', count: 0}
  }));
  model.apply(event(6, 'test.finished', {
    stepId: 's2',
    target: {kind: 'test', path: 'tests/empty.test.js'},
    data: {suite: 'empty', passed: 0, failed: 0, skipped: 0}
  }));
  const testStep = model.steps().find(step => step.id === 's2');
  assert.equal(testStep.status, 'failed');
  assert.equal(testStep.test.status, 'fail');
  const testFile = model.fileMap().files.find(file => file.path === 'tests/empty.test.js');
  assert.equal(testFile.tests.status, 'fail');
});
