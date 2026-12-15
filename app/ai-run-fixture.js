// Scripted AI workflow demo fixture (AW03).
//
// Eight deterministic steps for the "Add a dark-mode toggle" scenario in
// docs/ai-workflow-visualization.md section 9. The fixture is pure data: no
// DOM, no network, no clock and no randomness. Every call returns a fresh copy
// so a view or test cannot change the next run. The diff and the test result
// are synthetic and carry synthetic: true; the demo label says so too.

export const DEMO_RUN_ID = 'run_demo_1';
export const DEMO_TITLE = 'Add a dark-mode toggle';
export const DEMO_LABEL = 'Scripted demo. No model, no external requests, no files changed.';
export const DEMO_SPEEDS = Object.freeze([0.5, 1, 2]);
export const DEMO_BASE_INTERVAL_MS = 1600;

export const DEMO_STEPS = Object.freeze([
  Object.freeze({
    id: 's1',
    kind: 'plan',
    title: 'Plan',
    target: '',
    summary: 'Read the theme code, add a toggle, run the test.'
  }),
  Object.freeze({
    id: 's2',
    kind: 'read',
    title: 'Read app/appearance.js',
    target: 'app/appearance.js',
    summary: 'Find the current theme rules.'
  }),
  Object.freeze({
    id: 's3',
    kind: 'read',
    title: 'Read app/index.html',
    target: 'app/index.html',
    summary: 'Find the header where the toggle belongs.'
  }),
  Object.freeze({
    id: 's4',
    kind: 'write',
    title: 'Write app/appearance.js',
    target: 'app/appearance.js',
    summary: 'Add the toggle state and the saved choice.'
  }),
  Object.freeze({
    id: 's5',
    kind: 'write',
    title: 'Write app/field.css',
    target: 'app/field.css',
    summary: 'Add the toggle styles next to the theme rules.'
  }),
  Object.freeze({
    id: 's6',
    kind: 'test',
    title: 'Run the appearance test',
    target: 'tests/appearance.test.js',
    summary: 'Run the appearance test.'
  }),
  Object.freeze({
    id: 's7',
    kind: 'summarize',
    title: 'Summarize the change',
    target: '',
    summary: '2 files changed, 1 test passed, no new dependency.'
  }),
  Object.freeze({
    id: 's8',
    kind: 'finish',
    title: 'Finish',
    target: '',
    summary: 'Ready for review.'
  })
]);

const BASE_TIME = Date.UTC(2026, 11, 15, 10, 0, 0, 0);

function at(seq) {
  return new Date(BASE_TIME + (seq - 1) * 400).toISOString();
}

function buildEvents() {
  let seq = 0;
  const events = [];
  const add = (kind, fields = {}) => {
    seq += 1;
    events.push({
      v: 1,
      id: `demo-e${seq}`,
      runId: DEMO_RUN_ID,
      seq,
      ts: at(seq),
      kind,
      ...fields
    });
  };
  const step = (id, summary, fields) => {
    add('step.started', {
      stepId: id,
      summary,
      data: {kind: fields.kind, title: fields.title},
      ...(fields.target ? {target: fields.target} : {})
    });
  };
  const finish = (id, summary, evidence) => {
    add('step.finished', {stepId: id, summary, data: {status: 'done', evidence}});
  };

  add('run.started', {
    summary: DEMO_TITLE,
    data: {
      workflow: 'chat',
      title: DEMO_TITLE,
      goal: 'Add a theme toggle and test it.',
      actor: 'Codefield demo',
      model: 'scripted',
      privacy: 'code',
      scripted: true
    }
  });
  step('s1', 'Plan the change', {kind: 'plan', title: 'Plan'});
  add('plan.updated', {
    summary: '3 planned steps',
    data: {steps: ['Read the theme code', 'Add the toggle', 'Run the test']}
  });
  finish('s1', 'Read the theme code, add a toggle, run the test.', {plannedSteps: 3});

  step('s2', 'Read app/appearance.js', {
    kind: 'read',
    title: 'Read app/appearance.js',
    target: {kind: 'file', path: 'app/appearance.js'}
  });
  add('file.read', {
    stepId: 's2',
    summary: 'Read app/appearance.js',
    target: {kind: 'file', path: 'app/appearance.js'},
    data: {
      path: 'app/appearance.js',
      action: 'read',
      bytes: 1220,
      lines: 38,
      language: 'javascript',
      sensitive: false,
      revision: 'r1'
    }
  });
  finish('s2', 'Find the current theme rules.', {lines: 38, bytes: 1220});

  step('s3', 'Read app/index.html', {
    kind: 'read',
    title: 'Read app/index.html',
    target: {kind: 'file', path: 'app/index.html'}
  });
  add('file.read', {
    stepId: 's3',
    summary: 'Read app/index.html',
    target: {kind: 'file', path: 'app/index.html'},
    data: {
      path: 'app/index.html',
      action: 'read',
      bytes: 1840,
      lines: 52,
      language: 'html',
      sensitive: false,
      revision: 'r1'
    }
  });
  finish('s3', 'Find the header where the toggle belongs.', {matches: 1});

  step('s4', 'Write app/appearance.js', {
    kind: 'write',
    title: 'Write app/appearance.js',
    target: {kind: 'file', path: 'app/appearance.js'}
  });
  add('file.write', {
    stepId: 's4',
    summary: 'Write app/appearance.js',
    target: {kind: 'file', path: 'app/appearance.js'},
    data: {
      path: 'app/appearance.js',
      action: 'write',
      added: 12,
      removed: 3,
      bytes: 1680,
      lines: 47,
      language: 'javascript',
      sensitive: false,
      revision: 'r2'
    }
  });
  add('file.diff', {
    stepId: 's4',
    summary: 'Add the toggle state and the saved choice.',
    target: {kind: 'file', path: 'app/appearance.js'},
    data: {
      path: 'app/appearance.js',
      synthetic: true,
      diff: [
        '@@ -1,6 +1,15 @@',
        '+const themeToggle = document.getElementById("theme-toggle");',
        '+function setTheme(mode) {',
        '+  document.documentElement.dataset.theme = mode;',
        '+  localStorage.setItem("codefield.theme", mode);',
        '+}',
        '+themeToggle.addEventListener("change", () => {',
        '+  setTheme(themeToggle.checked ? "dark" : "light");',
        '+});'
      ].join('\n')
    }
  });
  finish('s4', 'Add the toggle state and the saved choice.', {added: 12, removed: 3});

  step('s5', 'Write app/field.css', {
    kind: 'write',
    title: 'Write app/field.css',
    target: {kind: 'file', path: 'app/field.css'}
  });
  add('file.write', {
    stepId: 's5',
    summary: 'Write app/field.css',
    target: {kind: 'file', path: 'app/field.css'},
    data: {
      path: 'app/field.css',
      action: 'write',
      added: 8,
      removed: 0,
      bytes: 460,
      lines: 18,
      language: 'css',
      sensitive: false,
      revision: 'r1'
    }
  });
  add('file.diff', {
    stepId: 's5',
    summary: 'Add the toggle styles next to the theme rules.',
    target: {kind: 'file', path: 'app/field.css'},
    data: {
      path: 'app/field.css',
      synthetic: true,
      diff: [
        '@@ -0,0 +1,8 @@',
        '+.theme-toggle {',
        '+  display: inline-flex;',
        '+  align-items: center;',
        '+  gap: 0.5rem;',
        '+}',
        '+.theme-toggle input { accent-color: var(--accent); }'
      ].join('\n')
    }
  });
  finish('s5', 'Add the toggle styles next to the theme rules.', {added: 8, removed: 0});

  step('s6', 'Run the appearance test', {
    kind: 'test',
    title: 'Run the appearance test',
    target: {kind: 'test', path: 'tests/appearance.test.js'}
  });
  add('test.started', {
    stepId: 's6',
    summary: 'Run the appearance test',
    target: {kind: 'test', path: 'tests/appearance.test.js'},
    data: {suite: 'appearance', count: 6, synthetic: true}
  });
  add('test.finished', {
    stepId: 's6',
    summary: '6 passed, 0 failed',
    target: {kind: 'test', path: 'tests/appearance.test.js'},
    data: {suite: 'appearance', passed: 6, failed: 0, skipped: 0, durationMs: 840, synthetic: true}
  });
  finish('s6', 'Run the appearance test.', {passed: 6, failed: 0});

  step('s7', 'Summarize the change', {kind: 'summarize', title: 'Summarize the change'});
  add('summary.updated', {
    stepId: 's7',
    summary: '2 files changed, 1 test passed, no new dependency.',
    data: {
      currentFile: 'app/field.css',
      currentAction: 'write',
      filesRead: ['app/appearance.js', 'app/index.html'],
      filesWritten: ['app/appearance.js', 'app/field.css'],
      added: 20,
      removed: 3,
      risk: 'No new dependency',
      blocker: '',
      nextHumanAction: 'Review the diff and try the toggle.'
    }
  });
  finish('s7', '2 files changed, 1 test passed, no new dependency.', {filesChanged: 2, testsPassed: 1});

  step('s8', 'Finish', {kind: 'finish', title: 'Finish'});
  finish('s8', 'Ready for review.', {outcome: 'done'});
  add('run.finished', {
    summary: 'Ready for review.',
    data: {status: 'done', evidence: {filesChanged: 2, testsPassed: 1}, synthetic: true}
  });

  return events;
}

const TEMPLATE = Object.freeze({
  runId: DEMO_RUN_ID,
  title: DEMO_TITLE,
  label: DEMO_LABEL,
  scripted: true,
  steps: DEMO_STEPS,
  events: Object.freeze(buildEvents())
});

function copy(value) {
  return JSON.parse(JSON.stringify(value));
}

export function createDemoFixture() {
  return copy(TEMPLATE);
}
