#!/usr/bin/env node
// Self-check for the code-visualization skill.
// Fixture checks plus optional live Python and Ruby runs. No writes, no network.

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const load = name => import(new URL(`../lib/${name}`, import.meta.url).href);
const readFixture = name => JSON.parse(readFileSync(fileURLToPath(new URL(`../fixtures/${name}`, import.meta.url)), 'utf8'));

const modules = {
  'trace-contract.js': await load('trace-contract.js'),
  'trace-format.js': await load('trace-format.js'),
  'trace-diff.js': await load('trace-diff.js'),
  'trace-story.js': await load('trace-story.js'),
  'trace-normalize.js': await load('trace-normalize.js'),
  'trace-output.js': await load('trace-output.js'),
  'trace-sources.js': await load('trace-sources.js'),
  'debug-print.js': await load('debug-print.js'),
  'javascript-trace.js': await load('javascript-trace.js'),
  'vendor/acorn.js': await load('vendor/acorn.js'),
  'run-journal.js': await load('run-journal.js'),
  'step-events.js': await load('step-events.js'),
  'execution-scene-model.js': await load('execution-scene-model.js'),
  'value-changes.js': await load('value-changes.js'),
  'trace-atlas-model.js': await load('trace-atlas-model.js'),
  'xray-flow.js': await load('xray-flow.js'),
  'trace-walkthrough-model.js': await load('trace-walkthrough-model.js')
};

function inferLineHookSteps(source, steps) {
  return modules['trace-output.js'].applyInferredConditions(source, steps.map(step => ({
    ...step,
    variables: (step.variables || []).map(variable => ({ ...variable }))
  })));
}

const fn = 'function';
const contract = {
  'trace-contract.js': {
    TRACE_VERSION: 'number', TRACE_EVENTS: 'array', TRACE_CHANGE_KINDS: 'array',
    TRACE_STATUSES: 'array', DEFAULT_TRACE_LIMITS: 'object', normalizeTraceLimits: fn,
    sourceVersion: fn, validateTrace: fn, assertTrace: fn, truncationFlags: fn
  },
  'trace-format.js': {
    readOwnValue: fn, createValueFormatter: fn, formatValue: fn, formatSnapshot: fn,
    TRACE_VALUE_LIMITS: 'object'
  },
  'trace-diff.js': { diffValues: fn, diffSnapshots: fn, changesSummary: fn },
  'trace-story.js': { storyForStep: fn, changeClause: fn, argumentsText: fn, frameName: fn },
  'trace-normalize.js': {
    normalizeTraceLanguage: fn, normalizeTypeName: fn, inferType: fn, inferEntryLine: fn,
    inferEntryName: fn, normalizeVariables: fn, normalizeError: fn, buildTrace: fn
  },
  'trace-output.js': { parseRuntimeOutput: fn, applyInferredConditions: fn },
  'trace-sources.js': {
    instrumentPracticeJavaScript: fn, instrumentJavaScript: fn, instrumentInterpreted: fn,
    instrumentPythonStructured: fn, instrumentRubyStructured: fn
  },
  'debug-print.js': { debugSource: fn, probePreview: fn, goScratchOutput: fn },
  'javascript-trace.js': { traceJavaScript: fn },
  'vendor/acorn.js': { parse: fn, tokenizer: fn, Parser: fn, version: 'string' },
  'run-journal.js': { sourceRevision: fn, createRunJournal: fn },
  'step-events.js': {
    STEP_EVENT_VERSION: 'number', STEP_EVENT_LIMITS: 'object', STEP_EVENT_KINDS: 'array',
    stepEventId: fn, createStepEvents: fn, stepEventSummary: fn
  },
  'execution-scene-model.js': {
    SCENE_EVENT_LABELS: 'object', SCENE_EVENT_TONES: 'object', eventLabel: fn,
    eventTone: fn, arrayCells: fn, sceneValue: fn, loopDescriptor: fn,
    iterationExpression: fn, iterationContext: fn, sceneVariables: fn, codeWindow: fn,
    buildSceneModel: fn, iterationOutcome: fn, sceneCaption: fn, sceneSummary: fn
  },
  'value-changes.js': { VALUE_CHANGE_KINDS: 'array', explainValueChanges: fn },
  'trace-atlas-model.js': {
    ATLAS_LAYOUT: 'object', ATLAS_TONES: 'object', eventTone: fn, atlasLines: fn,
    atlasBlocks: fn, buildAtlasModel: fn, atlasPointPath: fn, atlasStepSummary: fn,
    atlasStepLabel: fn, atlasValueHistory: fn, ATLAS_EVENT_GROUPS: 'array',
    atlasEventCounts: fn, nextAtlasEventIndex: fn
  },
  'xray-flow.js': { xrayBindingNames: fn, analyzeXrayFlow: fn },
  'trace-walkthrough-model.js': { WALKTHROUGH_BEAT_LIMIT: 'number', planWalkthrough: fn, beatWindow: fn }
};

const failed = [];
let checks = 0;
function check(name, body) {
  try {
    body();
    checks += 1;
  } catch (error) {
    failed.push({ name, message: String(error?.message || error) });
  }
}

check('exports: every module matches the contract', () => {
  assert.equal(Object.keys(modules).length, 17);
  assert.equal(Object.keys(contract).length, 17);
  for (const [file, expected] of Object.entries(contract)) {
    const mod = modules[file];
    assert.ok(mod, `missing module ${file}`);
    for (const [name, kind] of Object.entries(expected)) {
      const value = mod[name];
      if (kind === 'function') assert.equal(typeof value, 'function', `${file} export ${name} must be a function`);
      else if (kind === 'array') assert.ok(Array.isArray(value), `${file} export ${name} must be an array`);
      else if (kind === 'object') assert.ok(value && typeof value === 'object', `${file} export ${name} must be an object`);
      else assert.equal(typeof value, kind, `${file} export ${name} must be a ${kind}`);
    }
  }
  assert.equal(modules['trace-contract.js'].TRACE_VERSION, 2);
  assert.equal(modules['step-events.js'].STEP_EVENT_VERSION, 1);
});

check('parser: structured records and plain output parse cleanly', () => {
  const log = [
    '__CODEFIELD_STEP__{"line":1,"event":"line","variables":[{"name":"x","value":"1"}]}',
    '__CODEFIELD_STEP__{"line":2,"event":"condition","variables":[{"name":"x","value":"1"}],"result":true}',
    'plain output'
  ].join('\n');
  const parsed = modules['trace-output.js'].parseRuntimeOutput(log, 'python');
  assert.equal(parsed.steps.length, 2);
  assert.equal(parsed.steps[0].line, 1);
  assert.deepEqual(parsed.steps[0].variables, [{ name: 'x', value: '1' }]);
  assert.equal(parsed.steps[1].event, 'condition');
  assert.equal(parsed.steps[1].result, true);
  assert.equal(parsed.output, 'plain output');
});

check('conditions: trailing comments and skipped else headers infer the right truth', () => {
  const { applyInferredConditions } = modules['trace-output.js'];
  const python = [
    'if price > 10:  # big order',
    '    total = 1',
    'else:',
    '    total = 0'
  ].join('\n');
  const py = applyInferredConditions(python, [
    { line: 1, event: 'line', variables: [] },
    { line: 2, event: 'line', variables: [] },
    { line: 1, event: 'line', variables: [] },
    { line: 4, event: 'line', variables: [] }
  ]);
  assert.deepEqual(py.map(step => step.event), ['condition', 'line', 'condition', 'line']);
  assert.deepEqual(py.map(step => step.result ?? null), [true, null, false, null]);

  const ruby = applyInferredConditions('if total > 0 # check total\n  total -= 1\nend', [
    { line: 1, event: 'line', variables: [] },
    { line: 2, event: 'line', variables: [] },
    { line: 1, event: 'line', variables: [] },
    { line: 3, event: 'line', variables: [] }
  ]);
  assert.deepEqual(ruby.map(step => [step.event, step.result ?? null]), [
    ['condition', true], ['line', null], ['condition', false], ['line', null]
  ]);
});

check('conditions: unless and until invert the body result', () => {
  const { applyInferredConditions } = modules['trace-output.js'];
  const run = (source, bodyLine, endLine) => applyInferredConditions(source, [
    { line: 1, event: 'line', variables: [] },
    { line: bodyLine, event: 'line', variables: [] },
    { line: 1, event: 'line', variables: [] },
    { line: endLine, event: 'line', variables: [] }
  ]).map(step => [step.event, step.result ?? null]);
  const expected = [['condition', false], ['line', null], ['condition', true], ['line', null]];
  assert.deepEqual(run('unless done\n  puts 1\nend', 2, 3), expected);
  assert.deepEqual(run('until done\n  step\nend', 2, 3), expected);
});

check('scene: fallback inference agrees with line hooks for skipped and elif guards', () => {
  const { buildTrace } = modules['trace-normalize.js'];
  const { buildSceneModel } = modules['execution-scene-model.js'];
  const guardIsFalse = (source, rawSteps, guardLine) => {
    const trace = buildTrace({ language: 'python', source, rawSteps, limits: { steps: 120 } });
    const index = trace.steps.findIndex(step => step.line === guardLine && step.event === 'line');
    assert.ok(index > 0, `no line step at guard line ${guardLine}`);
    const scene = buildSceneModel({ source, steps: trace.steps, index, trace });
    assert.equal(scene.condition?.truth, false);
  };
  guardIsFalse(
    'a = False\nif a:\n    x = 1\nprint(a)',
    [
      { line: 1, event: 'line', variables: [{ name: 'a', value: 'False' }] },
      { line: 2, event: 'line', variables: [{ name: 'a', value: 'False' }] },
      { line: 4, event: 'line', variables: [{ name: 'a', value: 'False' }] }
    ],
    2
  );
  guardIsFalse(
    'a = False\nb = True\nif a:\n    x = 1\nelif b:\n    x = 2\nprint(b)',
    [
      { line: 1, event: 'line', variables: [{ name: 'a', value: 'False' }] },
      { line: 2, event: 'line', variables: [{ name: 'a', value: 'False' }, { name: 'b', value: 'True' }] },
      { line: 3, event: 'line', variables: [{ name: 'a', value: 'False' }, { name: 'b', value: 'True' }] },
      { line: 6, event: 'line', variables: [{ name: 'a', value: 'False' }, { name: 'b', value: 'True' }, { name: 'x', value: '2' }] },
      { line: 7, event: 'line', variables: [{ name: 'a', value: 'False' }, { name: 'b', value: 'True' }, { name: 'x', value: '2' }] }
    ],
    3
  );
});

const fixtures = ['python-tuple-loop', 'ruby-method'];
const loaded = [];
for (const name of fixtures) {
  const fixture = readFixture(`${name}.json`);
  loaded.push(fixture);
  let trace = null;

  check(`${name}: trace builds, validates, and matches the expected events`, () => {
    const { buildTrace } = modules['trace-normalize.js'];
    const { validateTrace } = modules['trace-contract.js'];
    // The Ruby fixture stores line-hook observations; infer condition events
    // first, as the pipeline does for Ruby.
    const rawSteps = fixture.language === 'ruby'
      ? inferLineHookSteps(fixture.source, fixture.rawSteps)
      : fixture.rawSteps;
    trace = buildTrace({ language: fixture.language, source: fixture.source, rawSteps, limits: { steps: 120 } });
    const validation = validateTrace(trace);
    assert.equal(validation.ok, true, validation.errors.join('; '));
    assert.equal(trace.status, fixture.expect.trace.status);
    assert.equal(trace.steps.length, fixture.expect.trace.steps);
    const events = {};
    for (const step of trace.steps) events[step.event] = (events[step.event] || 0) + 1;
    assert.deepEqual(events, fixture.expect.trace.events);
  });

  check(`${name}: atlas matches points, lines, blocks, loop passes, and changes`, () => {
    const { buildAtlasModel } = modules['trace-atlas-model.js'];
    const model = buildAtlasModel({ trace, steps: trace.steps, source: fixture.source });
    assert.equal(model.points.length, fixture.expect.atlas.points);
    assert.equal(model.visitedLines, fixture.expect.atlas.visitedLines);
    assert.equal(model.stats.lines, fixture.expect.atlas.lines);
    assert.deepEqual(model.blocks.map(block => block.kind), fixture.expect.atlas.blockKinds);
    assert.equal(model.stats.loopPasses, fixture.expect.atlas.loopPasses);
    assert.equal(model.stats.changes, fixture.expect.atlas.changes);
  });

  check(`${name}: xray edges and loop bindings match`, () => {
    const { analyzeXrayFlow, xrayBindingNames } = modules['xray-flow.js'];
    const xray = analyzeXrayFlow(fixture.source, fixture.tracked.map(name => ({ name })));
    assert.deepEqual(xray.edges, fixture.expect.xray.edges);
    assert.deepEqual(xrayBindingNames(fixture.bindings), fixture.expect.xray.bindingNames);
  });

  check(`${name}: scene model matches the selected step`, () => {
    const { buildSceneModel } = modules['execution-scene-model.js'];
    const scene = buildSceneModel({ source: fixture.source, steps: trace.steps, index: fixture.expect.scene.index, trace });
    assert.equal(scene.empty, false);
    assert.equal(scene.event, fixture.expect.scene.event);
    assert.equal(scene.activeLine, fixture.expect.scene.activeLine);
    assert.equal(scene.iteration?.item?.name || '', fixture.expect.scene.iterationItem);
    assert.equal(scene.condition?.truth ?? null, fixture.expect.scene.conditionTruth);
    assert.equal(scene.valueExplanation?.kind || '', fixture.expect.scene.valueChangeKind);
  });

  check(`${name}: step events and walkthrough beats match`, () => {
    const { createStepEvents } = modules['step-events.js'];
    const { planWalkthrough } = modules['trace-walkthrough-model.js'];
    const events = createStepEvents({ source: fixture.source, language: fixture.language, trace });
    assert.equal(events.events.length, fixture.expect.stepEvents.total);
    assert.ok(events.traceId.startsWith(fixture.expect.stepEvents.traceIdPrefix));
    const walkthrough = planWalkthrough(fixture.source, trace.steps);
    assert.equal(walkthrough.source, fixture.expect.walkthrough.source);
    assert.equal(walkthrough.beats.length, fixture.expect.walkthrough.beats);
    assert.equal(walkthrough.beats.filter(beat => beat.variables.length > 0).length, fixture.expect.walkthrough.variableBeats);
    assert.ok(walkthrough.beats.every(beat => beat.variables.every(item => typeof item.value === 'string')));
  });
}

check('instrumentation: Python, Ruby, and JavaScript generators emit usable code', () => {
  const { instrumentPythonStructured, instrumentRubyStructured, instrumentPracticeJavaScript } = modules['trace-sources.js'];
  const { parseRuntimeOutput } = modules['trace-output.js'];
  const python = instrumentPythonStructured('print("hello")');
  assert.match(python, /__CODEFIELD_STEP__/);
  assert.match(python, /__cf_condition_line/);
  assert.match(python, /__cf_branch_between/);
  const ruby = instrumentRubyStructured('numbers = [1, 2]\nnumbers.each { |n| n }');
  assert.match(ruby, /__CODEFIELD_STEP__/);
  assert.match(ruby, /TracePoint\.new\(:line, :call, :return, :b_call, :b_return\)/);
  assert.match(ruby, /__cf_frames/);

  const source = 'function solve(items) {\n  let i = 0;\n  while (i < items.length) {\n    if (items[i] > 7) return items[i];\n    i++;\n  }\n  return 0;\n}';
  const instrumented = instrumentPracticeJavaScript(source, true).code;
  assert.match(instrumented, /__cfObserve/);
  const logs = [];
  const value = vm.runInNewContext(instrumented + '\nsolve([1, 9])', { console: { log: message => logs.push(String(message)) } });
  assert.equal(value, 9);
  const parsed = parseRuntimeOutput(logs.join('\n'), 'javascript');
  const kinds = parsed.steps.map(step => step.event);
  assert.ok(kinds.includes('condition'), 'JavaScript trace has a condition step');
  assert.ok(kinds.includes('return'), 'JavaScript trace has a return step');
});

let pythonRuntime = 'skip';
check('runtime: Python tracer produces real post-line steps (skipped when Python is absent)', () => {
  const candidates = [process.env.PYTHON, 'python', 'python3'].filter(Boolean);
  let command = '';
  for (const candidate of candidates) {
    const probe = spawnSync(candidate, ['--version'], { encoding: 'utf8', timeout: 5000 });
    if (probe.status === 0) { command = candidate; break; }
  }
  if (!command) {
    pythonRuntime = 'skip';
    return;
  }
  pythonRuntime = 'fail';
  const fixture = loaded.find(item => item.language === 'python');
  const { instrumentPythonStructured } = modules['trace-sources.js'];
  const { parseRuntimeOutput } = modules['trace-output.js'];
  const run = spawnSync(command, ['-'], {
    input: instrumentPythonStructured(fixture.source),
    encoding: 'utf8',
    timeout: 15000
  });
  assert.equal(run.status, 0, run.stderr || 'python exited non-zero');
  const parsed = parseRuntimeOutput(run.stdout, 'python');
  assert.ok(parsed.steps.length > 5, 'Python run emitted post-line steps');
  assert.deepEqual(parsed.steps.filter(step => step.event === 'condition').map(step => step.result), [true, false]);
  assert.match(parsed.output, /12 1/);

  const raising = spawnSync(command, ['-'], {
    input: instrumentPythonStructured('def fail():\n    raise ValueError("boom")\nfail()'),
    encoding: 'utf8',
    timeout: 15000
  });
  assert.notEqual(raising.status, 0, 'the raising sample must exit non-zero');
  const raisingSteps = parseRuntimeOutput(raising.stdout, 'python').steps;
  assert.ok(raisingSteps.some(step => step.event === 'line'), 'raising run still records line steps');
  assert.equal(raisingSteps.some(step => step.event === 'return'), false, 'exception unwind must not invent a return');

  const returnsNone = spawnSync(command, ['-'], {
    input: instrumentPythonStructured('def nothing():\n    return None\nnothing()'),
    encoding: 'utf8',
    timeout: 15000
  });
  assert.equal(returnsNone.status, 0, returnsNone.stderr || 'return None sample failed');
  const noneReturns = parseRuntimeOutput(returnsNone.stdout, 'python').steps.filter(step => step.event === 'return');
  assert.equal(noneReturns.length, 1, 'a normal None return is still observed');
  assert.equal(noneReturns[0].result, 'None');
  pythonRuntime = 'pass';
});

function findRuby() {
  const wslShell = 'PATH="$HOME/.local/share/mise/shims:$HOME/.asdf/shims:$HOME/.rbenv/shims:$HOME/.local/bin:$PATH"; ruby';
  const candidates = [];
  if (process.env.RUBY) candidates.push({ cmd: process.env.RUBY, args: [], probe: [process.env.RUBY, ['--version']] });
  candidates.push({ cmd: 'ruby', args: [], probe: ['ruby', ['--version']] });
  candidates.push({ cmd: 'wsl', args: ['-e', 'bash', '-lc', wslShell], probe: ['wsl', ['-e', 'bash', '-lc', `${wslShell} --version`]] });
  for (const candidate of candidates) {
    const probe = spawnSync(candidate.probe[0], candidate.probe[1], { encoding: 'utf8', timeout: 8000 });
    if (probe.status === 0 && /ruby/i.test(probe.stdout || '')) return candidate;
  }
  return null;
}

let rubyRuntime = 'skip';
check('runtime: Ruby tracer runs the Ruby fixture (skipped when Ruby is absent)', () => {
  const runner = findRuby();
  if (!runner) {
    rubyRuntime = 'skip';
    return;
  }
  rubyRuntime = 'fail';
  const fixture = loaded.find(item => item.language === 'ruby');
  const { instrumentRubyStructured } = modules['trace-sources.js'];
  const { parseRuntimeOutput } = modules['trace-output.js'];
  const run = spawnSync(runner.cmd, runner.args, {
    input: instrumentRubyStructured(fixture.source),
    encoding: 'utf8',
    timeout: 15000
  });
  assert.equal(run.status, 0, run.stderr || 'ruby exited non-zero');
  const parsed = parseRuntimeOutput(run.stdout, 'ruby');
  assert.match(parsed.output, /18/);
  const normalize = steps => steps.map(step => ({
    line: step.line,
    event: step.event,
    variables: (step.variables || [])
      .map(variable => ({ name: String(variable.name), value: String(variable.value) }))
      .sort((a, b) => a.name.localeCompare(b.name)),
    ...(step.result === undefined ? {} : { result: step.result })
  }));
  assert.deepEqual(normalize(parsed.steps), normalize(fixture.rawSteps), 'live Ruby steps must match the fixture raw steps');
  assert.deepEqual(parsed.steps.filter(step => step.event === 'iteration').map(step => step.result), ['nil', '18']);
  assert.deepEqual(parsed.steps.filter(step => step.event === 'return').map(step => step.result), ['18']);
  const inferred = inferLineHookSteps(fixture.source, parsed.steps);
  assert.deepEqual(inferred.filter(step => step.event === 'condition').map(step => step.result), [false, true]);
  rubyRuntime = 'pass';
});

const result = {
  ok: failed.length === 0,
  checks,
  failed,
  fixtures: fixtures,
  runtime: { javascript: 'pass', python: pythonRuntime, ruby: rubyRuntime }
};
console.log(JSON.stringify(result));
if (!result.ok) {
  for (const item of failed) console.error(`FAIL ${item.name}: ${item.message}`);
  process.exit(1);
}
