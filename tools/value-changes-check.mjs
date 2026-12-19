// VIS04 browser check: render the value-change explanation for the four
// visual fixtures and confirm the text, accessible label and live region.
//
// Run: node tools/value-changes-check.mjs [http://127.0.0.1:8765]
// Evidence: .cache/qa/value-changes.json

import {mkdir, writeFile} from 'node:fs/promises';
import {openBrowser} from './lib/browser-session.mjs';

const BASE = (process.argv[2] || process.env.CODEFIELD_URL || 'http://127.0.0.1:8765').replace(/\/$/, '');
const problems = [];
const results = [];

function check(ok, label, detail = '') {
  results.push({ok, label, detail});
  console.log((ok ? '  ✓ ' : '  ✗ ') + label + (detail ? ' · ' + detail : ''));
  if (!ok) problems.push(label);
}

const fixtures = {
  alias: {
    source: 'let a = [1, 2];\nlet b = a;\nb.push(3);',
    steps: [
      {line: 1, event: 'assignment', variables: [
        {name: 'a', type: 'Array', display: '[1, 2]'},
        {name: 'b', type: 'Array', display: '[1, 2]'}
      ]},
      {line: 3, event: 'mutation', variables: [
        {name: 'a', type: 'Array', display: '[1, 2, 3]'},
        {name: 'b', type: 'Array', display: '[1, 2, 3]'}
      ]}
    ],
    index: 1,
    expectedKind: 'alias',
    expectedText: 'Shared reference: a and b both change from [1, 2] to [1, 2, 3].'
  },
  branch: {
    source: 'let x = 2;\nlet y = 1;\nif (x > 1) {\n  y = 3;\n}',
    steps: [
      {line: 2, event: 'line', variables: [{name: 'x', display: '2'}, {name: 'y', display: '1'}]},
      {line: 3, event: 'condition', variables: [{name: 'x', display: '2'}, {name: 'y', display: '1'}], result: true},
      {line: 4, event: 'line', variables: [{name: 'x', display: '2'}, {name: 'y', display: '3'}]}
    ],
    index: 2,
    expectedKind: 'branch',
    expectedText: 'Condition (x > 1) is true; then branch runs. y 1 → 3.'
  },
  loop: {
    source: 'let total = 0;\nfor (const n of nums) {\n  total += n;\n}',
    steps: [
      {line: 1, event: 'assignment', variables: [{name: 'total', type: 'Integer', display: '0'}]},
      {line: 3, event: 'iteration', iteration: 2, variables: [
        {name: 'total', type: 'Integer', display: '3'},
        {name: 'n', type: 'Integer', display: '3'}
      ]}
    ],
    index: 1,
    expectedKind: 'loop',
    expectedText: 'Loop pass 2 over nums: total 0 → 3; n is 3.'
  },
  recursion: {
    source: 'function fact(n) {\n  if (n <= 1) return 1;\n  return n * fact(n - 1);\n}',
    steps: [
      {line: 4, event: 'call', variables: [{name: 'n', type: 'Integer', display: '2'}]},
      {line: 4, event: 'call', call: {name: 'fact', args: [1], depth: 3}, variables: [{name: 'n', type: 'Integer', display: '1'}]}
    ],
    index: 1,
    expectedKind: 'recursion',
    expectedText: 'Recursive call fact(1) at depth 3: n 2 → 1.'
  }
};

const session = await openBrowser({url: BASE + '/app/', settleMs: 400});
try {
  const report = await session.evaluate(`(async () => {
    const {mountExecutionScene} = await import('./execution-scene.js');
    const host = document.createElement('div');
    host.id = 'value-changes-check';
    host.style.cssText = 'position:fixed;left:-9999px;top:0;width:720px;';
    document.body.append(host);
    const scene = mountExecutionScene(host, {captions: true});
    const fixtures = ${JSON.stringify(fixtures)};
    const out = {};
    for (const [name, fixture] of Object.entries(fixtures)) {
      scene.setSteps(fixture.steps, fixture.source, fixture.index);
      await new Promise(resolve => requestAnimationFrame(resolve));
      const wrap = host.querySelector('.xscene-value-change');
      const text = wrap?.querySelector('.xscene-value-change-text')?.textContent || '';
      const live = [...host.querySelectorAll('.sr-only')].map(node => node.textContent).join(' ');
      out[name] = {
        kind: scene.valueExplanation?.kind || '',
        explanationText: scene.valueExplanation?.text || '',
        text,
        hidden: Boolean(wrap?.hidden),
        ariaLabel: wrap?.getAttribute('aria-label') || '',
        live,
        canvasLabel: host.querySelector('.xscene-canvas')?.getAttribute('aria-label') || ''
      };
    }
    scene.destroy();
    host.remove();
    return out;
  })()`);
  if (report && report.__error) {
    check(false, 'browser evaluation completed', report.__error);
  } else {
    for (const [name, fixture] of Object.entries(fixtures)) {
      const entry = report?.[name] || {};
      check(entry.kind === fixture.expectedKind, `${name}: explanation kind`, entry.kind || '(missing)');
      check(entry.text === fixture.expectedText, `${name}: visible textual equivalent`, entry.text || '(missing)');
      check(entry.hidden === false, `${name}: explanation is visible`, String(entry.hidden));
      check(Boolean(entry.ariaLabel) && entry.ariaLabel.includes('.'), `${name}: accessible label`, entry.ariaLabel || '(missing)');
      check(entry.canvasLabel.includes(entry.ariaLabel), `${name}: live/canvas summary includes explanation`, entry.canvasLabel.slice(0, 100));
    }
    const errors = session.consoleErrors();
    check(errors.length === 0, 'no browser console errors', errors.join(' | '));
  }
  const reportFile = {base: BASE, problems, results};
  await mkdir('.cache/qa', {recursive: true});
  await writeFile('.cache/qa/value-changes.json', JSON.stringify(reportFile, null, 2) + '\n');
  console.log('Evidence: .cache/qa/value-changes.json');
} finally {
  await session.close();
}
if (problems.length) {
  console.error('Problems: ' + problems.join('; '));
  process.exit(1);
}
