// Usage: node tools/ai-run-detail-check.mjs http://127.0.0.1:8765
// Focused browser check for AW05: advanced timeline, detail drawer and
// virtualization.
// - detail drawer shows step metadata, command/test evidence, Copy path and a
//   bounded diff only when privacy is code and Show code is on;
// - Enter opens the drawer, Escape/Close returns focus to the timeline;
// - listbox keyboard navigation, filters, Follow and selected state work;
// - 500 events / 124 steps virtualize above 100 rows with a bounded DOM window;
// - status is carried by text, not color only;
// - 320 and 1440 px layouts have no horizontal overflow and 44 px controls;
// - 0 external requests, 0 console errors/warnings, 0 exceptions, 0 failed loads.
import {openBrowser} from './lib/browser-session.mjs';

const rootUrl = 'http://127.0.0.1:8765';
const base = (process.argv[2] || rootUrl).replace(/\/+$/, '');
const baseOrigin = new URL(base).origin;
const session = await openBrowser({url: base + '/app/ai-run.css', settleMs: 150});
const problems = [];

try {
  const setup = await session.evaluate(`(async () => {
    window.__detailErrors = [];
    const originalError = console.error;
    const originalWarn = console.warn;
    console.error = (...args) => window.__detailErrors.push('error: ' + args.join(' '));
    console.warn = (...args) => window.__detailErrors.push('warn: ' + args.join(' '));
    document.documentElement.style.margin = '0';
    document.body.style.margin = '0';
    document.body.innerHTML = '<main id="probe-page" style="padding:16px;min-height:100vh;background:#0b1116"><div id="mount"></div></main>';
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = '/app/ai-run.css';
    await new Promise((resolve, reject) => {
      link.addEventListener('load', resolve, {once: true});
      link.addEventListener('error', () => reject(new Error('stylesheet failed')), {once: true});
      document.head.append(link);
    });
    const viewModule = await import('/app/ai-run-view.js');
    const {createRunModel} = await import('/app/ai-run-model.js');
    const {createDemoPlayer} = await import('/app/ai-run-demo.js');
    const {createDemoFixture} = await import('/app/ai-run-fixture.js');
    window.__detail = {
      mountRunView: viewModule.mountRunView,
      TIMELINE_VIRTUALIZE_ABOVE: viewModule.TIMELINE_VIRTUALIZE_ABOVE,
      TIMELINE_ROW_HEIGHT: viewModule.TIMELINE_ROW_HEIGHT,
      TIMELINE_WINDOW: viewModule.TIMELINE_WINDOW,
      createRunModel,
      createDemoPlayer,
      createDemoFixture
    };
    return {ok: true};
  })()`);
  if (!setup || !setup.ok) throw new Error('probe setup failed');

  const demo = await session.evaluate(`(async () => {
    const api = window.__detail;
    const problems = [];
    const check = (ok, message) => { if (!ok) problems.push(message); };
    const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
    const frame = () => new Promise(resolve => requestAnimationFrame(() => resolve()));
    const mount = document.querySelector('#mount');
    mount.replaceChildren();
    const actions = [];
    const view = api.mountRunView(mount, {onAction: (action, detail) => actions.push({action, detail})});
    window.__demoView = view;
    const root = view.element;
    const list = root.querySelector('.ai-run-steps');
    const drawer = root.querySelector('.ai-run-drawer');
    const scriptLabel = 'Scripted demo. No model, no external requests, no files changed.';
    const fixture = api.createDemoFixture();
    const model = api.createRunModel();
    model.applyAll(fixture.events);
    const snapshot = model.snapshot();
    const demoState = {
      snapshot,
      title: 'Add a dark-mode toggle',
      label: scriptLabel,
      index: 8,
      total: 8,
      playing: false,
      speed: 1,
      reducedMotion: false,
      motion: 'step'
    };
    const factMap = () => {
      const map = {};
      for (const fact of drawer.querySelectorAll('.ai-run-drawer-fact')) {
        map[fact.querySelector('dt')?.textContent || ''] = fact.querySelector('dd')?.textContent || '';
      }
      return map;
    };
    const row = index => list.querySelector('.ai-run-step[data-step-index="' + index + '"]');
    const press = (key, target = document.activeElement || document.body) => {
      const event = new KeyboardEvent('keydown', {key, bubbles: true, cancelable: true});
      target.dispatchEvent(event);
    };

    view.update(demoState);
    await frame();
    const liveRegions = () => root.querySelectorAll('[aria-live]').length;
    check(liveRegions() === 1, 'root live regions: ' + liveRegions());
    check(list.getAttribute('role') === 'listbox', 'timeline role');
    check(list.getAttribute('aria-label') === 'Run steps', 'timeline label');
    check(list.tabIndex === 0 && !list.hasAttribute('aria-live'), 'timeline focus/live');
    check(drawer.hidden === true && drawer.children.length === 0, 'drawer starts hidden and empty');
    const filterLabels = [...root.querySelectorAll('.ai-run-filter')].map(button => button.textContent.trim());
    check(filterLabels.join(',') === 'All,Read,Write,Test,Errors', 'filter labels: ' + filterLabels.join(','));
    const follow = root.querySelector('[data-view="follow"]');
    check(follow?.getAttribute('aria-pressed') === 'true', 'Follow default pressed');
    check(root.querySelector('.ai-run-filter-note')?.textContent === '8 steps', 'filter note initial');
    check(root.querySelectorAll('.ai-run-step').length === 8, 'eight demo rows');
    const statusLabels = [...root.querySelectorAll('.ai-run-step-status')].map(el => el.textContent.trim());
    check(statusLabels.every(label => label === 'Done'), 'visible status labels: ' + statusLabels.join(','));
    const visibleButtons = [...root.querySelectorAll('button')].filter(button => button.getClientRects().length > 0);
    check(visibleButtons.every(button => button.textContent.trim().length > 0), 'button without a name');
    check(visibleButtons.every(button => button.getBoundingClientRect().height >= 44), 'visible button under 44 px');

    // Write step drawer: metadata, diff gate, focus and copy.
    row(3).click();
    await frame();
    check(drawer.hidden === false, 'drawer did not open on row click');
    check(document.activeElement?.classList?.contains('ai-run-drawer-title'), 'heading did not get focus on open');
    check(liveRegions() === 1, 'drawer added a live region');
    check(drawer.getAttribute('aria-labelledby') === drawer.querySelector('.ai-run-drawer-title')?.id, 'drawer labelledby');
    check(drawer.querySelector('.ai-run-drawer-title')?.textContent === 'Write: Write app/appearance.js', 'write drawer title');
    check(drawer.querySelector('.ai-run-drawer-meta')?.textContent.includes('Done'), 'drawer meta status text');
    check(drawer.querySelector('.ai-run-drawer-why')?.textContent.includes('Why this step?'), 'why label');
    check(drawer.querySelector('.ai-run-drawer-why')?.textContent.includes('Add the toggle state and the saved choice.'), 'why summary');
    let facts = factMap();
    check(facts.Path === 'app/appearance.js', 'drawer path: ' + facts.Path);
    check(facts.Action === 'Write', 'drawer action: ' + facts.Action);
    check(facts.Lines === '12 added, 3 removed', 'drawer lines: ' + facts.Lines);
    check(facts.Size === '1680 bytes', 'drawer bytes: ' + facts.Size);
    check(facts['File lines'] === '47', 'drawer file lines: ' + facts['File lines']);
    check(facts.Language === 'javascript', 'drawer language: ' + facts.Language);
    check(facts.Revision === 'r2', 'drawer revision: ' + facts.Revision);
    check(!drawer.querySelector('.ai-run-diff'), 'diff shown before Show code');
    check(drawer.querySelector('.ai-run-drawer-note')?.textContent.includes('Show code'), 'code-off note missing');
    const codeToggle = drawer.querySelector('[data-view="toggle-code"]');
    check(codeToggle?.getAttribute('aria-pressed') === 'false', 'Show code default state');
    codeToggle.focus();
    codeToggle.click();
    await frame();
    const shownToggle = drawer.querySelector('[data-view="toggle-code"]');
    check(shownToggle?.getAttribute('aria-pressed') === 'true', 'Show code pressed state');
    check(shownToggle?.textContent.trim() === 'Hide code', 'Hide code label');
    check(document.activeElement === shownToggle, 'Show code focus not preserved');
    const diff = drawer.querySelector('.ai-run-diff');
    check(!!diff && diff.textContent.includes('+const themeToggle'), 'diff code not shown');
    check(diff?.textContent.split('\\n').length <= 120, 'diff not bounded');

    // Focus on the diff survives a drawer rebuild; unrelated run changes do not rebuild it.
    diff.focus();
    const drawerNodeBefore = drawer.querySelector('.ai-run-drawer-title');
    view.update(Object.assign({}, demoState, {playing: true}));
    await frame();
    check(drawer.querySelector('.ai-run-drawer-title') === drawerNodeBefore, 'unrelated update rebuilt drawer');
    check(document.activeElement === drawer.querySelector('.ai-run-diff'), 'diff focus lost on unrelated update');
    const updatedSnapshot = JSON.parse(JSON.stringify(snapshot));
    updatedSnapshot.steps[3].title = 'Write app/appearance.js updated';
    view.update(Object.assign({}, demoState, {snapshot: updatedSnapshot, playing: false}));
    await frame();
    check(drawer.querySelector('.ai-run-drawer-title')?.textContent.includes('updated'), 'drawer did not update selected step');
    check(document.activeElement === drawer.querySelector('.ai-run-diff'), 'diff focus lost on drawer rebuild');
    // Selection follows the step id, not its old array index.
    const inserted = JSON.parse(JSON.stringify(snapshot));
    inserted.steps.unshift({id: 's0', kind: 'read', status: 'done', title: 'Read inserted step', summary: 'Inserted before the selected step.'});
    view.update(Object.assign({}, demoState, {snapshot: inserted, playing: false}));
    await frame();
    check(drawer.querySelector('.ai-run-drawer-title')?.textContent.includes('Write app/appearance.js'), 'selection drifted after step insertion');
    check(list.querySelector('.ai-run-step[aria-selected="true"]')?.dataset.stepId === 's4', 'selected row drifted after step insertion');
    view.update(demoState);
    await frame();
    const restoredDiff = drawer.querySelector('.ai-run-diff');
    check(!!restoredDiff && restoredDiff.textContent.includes('+const themeToggle'), 'diff missing after restoring demo state');
    const copy = drawer.querySelector('[data-view="copy-path"]');
    copy.click();
    await wait(80);
    const copyStatus = drawer.querySelector('[data-view="copy-status"]');
    check(copy && !!copyStatus && copyStatus.hidden === false && copyStatus.textContent.trim().length > 0, 'copy path feedback missing');
    check(copy.getAttribute('aria-describedby') === copyStatus.id, 'copy status not associated');
    check(copy.textContent.trim() === 'Path copied' || copy.textContent.trim() === 'Copy failed', 'copy button feedback label');
    const copyText = copyStatus?.textContent || '';
    press('Escape');
    await frame();
    check(drawer.hidden === true && drawer.children.length === 0, 'Escape did not close drawer');
    check(document.activeElement === list, 'Escape did not return focus to the timeline');
    const selectedRow = list.querySelector('.ai-run-step[aria-selected="true"]');
    check(selectedRow?.dataset.stepIndex === '3', 'selected row lost after close');
    check(list.getAttribute('aria-activedescendant') === selectedRow?.id, 'aria-activedescendant mismatch after close');

    // Keyboard selection and Enter open; Close button returns focus.
    list.focus();
    press('ArrowDown');
    await frame();
    check(list.querySelector('.ai-run-step[aria-selected="true"]')?.dataset.stepIndex === '4', 'ArrowDown selection');
    press('Enter');
    await frame();
    check(drawer.hidden === false, 'Enter did not open drawer');
    check(drawer.querySelector('.ai-run-drawer-title')?.textContent.includes('Write app/field.css'), 'Enter drawer step');
    drawer.querySelector('[data-view="close-drawer"]').click();
    await frame();
    check(drawer.hidden === true && document.activeElement === list, 'Close button focus return');
    press('Home');
    await frame();
    check(list.querySelector('.ai-run-step[aria-selected="true"]')?.dataset.stepIndex === '0', 'Home selection');
    press('End');
    await frame();
    check(list.querySelector('.ai-run-step[aria-selected="true"]')?.dataset.stepIndex === '7', 'End selection');
    check(list.getAttribute('aria-activedescendant') === list.querySelector('.ai-run-step[aria-selected="true"]')?.id, 'activedescendant after End');

    // Test and read steps show test/read facts.
    row(5).click();
    await frame();
    facts = factMap();
    check(drawer.querySelector('.ai-run-drawer-title')?.textContent === 'Test: Run the appearance test', 'test drawer title');
    check(facts['Test suite'] === 'appearance', 'test suite: ' + facts['Test suite']);
    check(facts.Tests === '6 passed, 0 failed, 0 skipped', 'test counts: ' + facts.Tests);
    check(facts.Duration === '840 ms', 'test duration: ' + facts.Duration);
    check(facts.Result === 'Passed', 'test result: ' + facts.Result);
    check(facts.Path === 'tests/appearance.test.js', 'test path: ' + facts.Path);
    check(!drawer.querySelector('.ai-run-drawer-diff'), 'read/test drawer has diff');
    drawer.querySelector('[data-view="close-drawer"]').click();
    await frame();
    row(1).click();
    await frame();
    facts = factMap();
    check(facts.Action === 'Read' && facts.Size === '1220 bytes' && facts['File lines'] === '38', 'read drawer facts');
    check(drawer.querySelector('.ai-run-drawer-why')?.textContent.includes('Find the current theme rules.'), 'read why');
    press('Escape');
    await frame();

    // A sensitive path never exposes its diff when Show code is on.
    const secretSnapshot = {
      run: {title: 'Code run', status: 'done', privacy: 'code'},
      steps: [{
        id: 's1', kind: 'write', status: 'done', title: 'Write .env', summary: 'Write env settings.',
        target: {kind: 'file', path: '.env'},
        touches: [{path: '.env', action: 'write', added: 1, removed: 0, sensitive: true}],
        evidence: [{kind: 'file.diff', path: '.env', diff: 'SECRET=1', seq: 2}]
      }],
      currentStep: {id: 's1'}, summary: {}, events: [], gaps: []
    };
    view.update({snapshot: secretSnapshot, title: 'Code run', label: '', index: 1, total: 1, playing: false, speed: 1, reducedMotion: true, motion: 'none'});
    await frame();
    row(0).click();
    await frame();
    facts = factMap();
    check(facts['Sensitive path'] === 'Yes', 'sensitive fact missing');
    check(!drawer.querySelector('[data-view="toggle-code"]'), 'sensitive diff showed code toggle');
    check(!drawer.querySelector('.ai-run-diff') && !drawer.textContent.includes('SECRET=1'), 'sensitive diff leaked');
    check(drawer.querySelector('.ai-run-drawer-note')?.textContent.includes('privacy'), 'sensitive diff note');
    drawer.querySelector('[data-view="close-drawer"]').click();
    await frame();
    view.update(demoState);
    await frame();

    // Filters.
    const clickFilter = value => root.querySelector('[data-filter="' + value + '"]').click();
    clickFilter('test');
    await frame();
    check(root.querySelectorAll('.ai-run-step').length === 1, 'Test filter row count');
    check(root.querySelector('.ai-run-step-kind')?.textContent === 'Test', 'Test filter kind');
    check(root.querySelector('.ai-run-filter-note')?.textContent === '1 of 8 steps shown', 'Test filter note');
    clickFilter('errors');
    await frame();
    check(root.querySelectorAll('.ai-run-step').length === 0, 'Errors filter row count');
    check(root.querySelector('.ai-run-empty')?.hidden === false && root.querySelector('.ai-run-empty')?.textContent === 'No steps match this filter.', 'filter empty message');
    check(root.querySelector('.ai-run-filter-note')?.textContent === '0 of 8 steps shown', 'Errors filter note');
    clickFilter('read');
    await frame();
    check(root.querySelectorAll('.ai-run-step').length === 2, 'Read filter row count');
    clickFilter('write');
    await frame();
    check(root.querySelectorAll('.ai-run-step').length === 2, 'Write filter row count');
    clickFilter('all');
    await frame();
    check(root.querySelectorAll('.ai-run-step').length === 8, 'All filter row count');
    row(3).click();
    await frame();
    clickFilter('test');
    await frame();
    check(drawer.hidden === true, 'drawer stayed open after filter hid selected row');
    check(root.querySelectorAll('.ai-run-step').length === 1, 'filter from open drawer');
    clickFilter('all');
    await frame();
    check(follow.focus && true, 'follow handle');
    follow.click();
    check(follow.getAttribute('aria-pressed') === 'false', 'Follow off state');
    follow.click();
    check(follow.getAttribute('aria-pressed') === 'true', 'Follow on state');

    // Metadata-only run: even hostile raw diff evidence must stay hidden.
    const ev = (seq, kind, extra) => Object.assign({
      v: 1, id: 'meta-' + seq, runId: 'meta_run', seq,
      ts: new Date(Date.UTC(2026, 11, 15, 10, 0, seq)).toISOString(), kind
    }, extra || {});
    const metaModel = api.createRunModel();
    metaModel.applyAll([
      ev(1, 'run.started', {summary: 'Meta run', data: {title: 'Meta run', privacy: 'metadata'}}),
      ev(2, 'step.started', {stepId: 's1', summary: 'Write app/x.js', data: {kind: 'write', title: 'Write app/x.js'}, target: {kind: 'file', path: 'app/x.js'}}),
      ev(3, 'file.write', {stepId: 's1', target: {kind: 'file', path: 'app/x.js'}, data: {path: 'app/x.js', added: 1, removed: 0}}),
      ev(4, 'file.diff', {stepId: 's1', target: {kind: 'file', path: 'app/x.js'}, data: {path: 'app/x.js', diff: '+const secret = 1;'}}),
      ev(5, 'step.finished', {stepId: 's1', summary: 'Wrote one line.', data: {status: 'done'}})
    ]);
    const hostile = JSON.parse(JSON.stringify(metaModel.snapshot()));
    hostile.steps[0].evidence = [{kind: 'file.diff', path: 'app/x.js', diff: '+const secret = 1;', seq: 4}];
    view.update({snapshot: hostile, title: 'Meta run', label: '', index: 1, total: 1, playing: false, speed: 1, reducedMotion: true, motion: 'none'});
    await frame();
    row(0).click();
    await frame();
    facts = factMap();
    check(drawer.hidden === false, 'metadata drawer did not open');
    check(!drawer.querySelector('[data-view="toggle-code"]'), 'metadata run showed code toggle');
    check(!drawer.querySelector('.ai-run-diff') && !drawer.textContent.includes('secret = 1'), 'metadata run exposed raw diff');
    check(drawer.querySelector('.ai-run-drawer-note')?.textContent.includes('metadata only'), 'metadata diff note');
    check(facts.Action === 'Write' && facts.Lines === '1 added, 0 removed', 'metadata facts');
    drawer.querySelector('[data-view="close-drawer"]').click();
    await frame();

    // Failed command state: command evidence, error, visible Failed status.
    const failModel = api.createRunModel();
    failModel.applyAll([
      ev(1, 'run.started', {summary: 'Run tests', data: {title: 'Run tests', privacy: 'metadata'}}),
      ev(2, 'step.started', {stepId: 's1', summary: 'Run the tests', data: {kind: 'run', title: 'Run the tests'}}),
      ev(3, 'command.started', {stepId: 's1', summary: 'npm test', data: {command: 'npm test', cwd: 'app'}}),
      ev(4, 'command.finished', {stepId: 's1', summary: 'npm test failed', data: {command: 'npm test', exitCode: 2, durationMs: 1300}}),
      ev(5, 'error', {stepId: 's1', summary: 'Command failed', data: {message: 'Command failed'}}),
      ev(6, 'step.finished', {stepId: 's1', summary: 'Command failed', data: {status: 'failed'}}),
      ev(7, 'run.failed', {summary: 'Run failed', data: {message: 'Tests failed'}})
    ]);
    view.update({snapshot: failModel.snapshot(), title: 'Run tests', label: '', index: 6, total: 6, playing: false, speed: 1, reducedMotion: true, motion: 'none'});
    await frame();
    check(root.querySelector('[data-now="word"]')?.textContent === 'Failed', 'failed state word');
    row(0).click();
    await frame();
    facts = factMap();
    check(drawer.querySelector('.ai-run-drawer-meta')?.textContent.includes('Failed'), 'failed drawer status text');
    check(facts.Command === 'npm test', 'command fact: ' + facts.Command);
    check(facts['Working folder'] === 'app', 'cwd fact: ' + facts['Working folder']);
    check(facts['Exit code'] === '2', 'exit code fact: ' + facts['Exit code']);
    check(facts.Duration === '1300 ms', 'command duration fact: ' + facts.Duration);
    check(facts.Error === 'Command failed', 'error fact: ' + facts.Error);
    drawer.querySelector('[data-view="close-drawer"]').click();
    await frame();

    // Restore the demo done state for layout checks.
    view.update(demoState);
    await frame();
    check(actions.length === 0, 'view emitted unexpected actions');
    return {
      problems,
      facts,
      copyText,
      cleanLabels: statusLabels,
      sampleDiff: diff?.textContent || ''
    };
  })()`);
  if (!demo || demo.__error || demo.problems.length) throw new Error('demo probe problems: ' + JSON.stringify(demo && (demo.__error || demo.problems) || 'no result'));
  problems.push(...demo.problems);

  const layouts = [];
  for (const width of [1440, 320]) {
    await session.page('Emulation.setDeviceMetricsOverride', {width, height: width === 320 ? 820 : 900, deviceScaleFactor: 1, mobile: false});
    const layout = await session.evaluate(`(async () => {
      const api = window.__detail;
      const view = window.__demoView;
      const root = view.element;
      const frame = () => new Promise(resolve => requestAnimationFrame(() => resolve()));
      const close = root.querySelector('[data-view="close-drawer"]');
      if (close) close.click();
      await frame();
      root.querySelector('.ai-run-step[data-step-index="3"]').click();
      await frame();
      const toggle = root.querySelector('[data-view="toggle-code"]');
      if (toggle && toggle.getAttribute('aria-pressed') === 'false') toggle.click();
      await frame();
      const rect = root.getBoundingClientRect();
      const drawer = root.querySelector('.ai-run-drawer');
      const diff = root.querySelector('.ai-run-diff');
      const buttons = [...root.querySelectorAll('button')].filter(button => button.getClientRects().length > 0);
      const links = [...document.querySelectorAll('.demo-links a, .demo-foot a')];
      return {
        width: window.innerWidth,
        scrollWidth: document.documentElement.scrollWidth,
        rootRight: Math.round(rect.right * 100) / 100,
        rootWidth: Math.round(rect.width * 100) / 100,
        rootScrollWidth: root.scrollWidth,
        rootClientWidth: root.clientWidth,
        drawerRight: Math.round(drawer.getBoundingClientRect().right * 100) / 100,
        drawerHidden: drawer.hidden,
        diffRight: diff ? Math.round(diff.getBoundingClientRect().right * 100) / 100 : 0,
        diffPresent: !!diff,
        minButtonHeight: buttons.length ? Math.min(...buttons.map(button => button.getBoundingClientRect().height)) : 0,
        minLinkHeight: links.length ? Math.min(...links.map(link => link.getBoundingClientRect().height)) : 44,
        buttonsNamed: buttons.every(button => button.textContent.trim().length > 0),
        liveRegions: root.querySelectorAll('[aria-live]').length,
        virtualized: root.querySelector('.ai-run-steps')?.dataset.virtualized || '',
        rowCount: root.querySelectorAll('.ai-run-step').length
      };
    })()`);
    layouts.push(layout);
    if (layout.scrollWidth > layout.width + 1) problems.push(width + ' px horizontal overflow ' + layout.scrollWidth);
    if (layout.rootRight > width + 1 || layout.drawerRight > width + 1 || layout.diffRight > width + 1) problems.push(width + ' px drawer/diff overflow');
    if (layout.rootScrollWidth > layout.rootClientWidth + 1) problems.push(width + ' px root content overflow');
    if (layout.drawerHidden || !layout.diffPresent) problems.push(width + ' px drawer/diff not visible');
    if (layout.minButtonHeight < 44 || layout.minLinkHeight < 44) problems.push(width + ' px control under 44 px');
    if (!layout.buttonsNamed) problems.push(width + ' px unnamed button');
    if (layout.liveRegions !== 1) problems.push(width + ' px live regions ' + layout.liveRegions);
    if (layout.rowCount !== 8 || layout.virtualized !== 'false') problems.push(width + ' px demo rows changed');
  }
  await session.page('Emulation.setDeviceMetricsOverride', {width: 1440, height: 900, deviceScaleFactor: 1, mobile: false});

  const virtual = await session.evaluate(`(async () => {
    const api = window.__detail;
    const problems = [];
    const check = (ok, message) => { if (!ok) problems.push(message); };
    const frame = () => new Promise(resolve => requestAnimationFrame(() => resolve()));
    window.__demoView.destroy();
    const mount = document.querySelector('#mount');
    mount.replaceChildren();
    const model = api.createRunModel();
    const events = [{
      v: 1, id: 'big-1', runId: 'big_run', seq: 1,
      ts: new Date(Date.UTC(2026, 11, 15, 10, 0, 1)).toISOString(),
      kind: 'run.started', summary: 'Big run', data: {title: 'Big run', privacy: 'code'}
    }];
    let seq = 1;
    for (let i = 0; i < 124; i++) {
      const stepId = 's' + (i + 1);
      const stamp = new Date(Date.UTC(2026, 11, 15, 10, 0, 2 + i * 4)).toISOString();
      const title = i === 0 ? 'Read item 0 ' + 'long-title-'.repeat(12) : 'Read item ' + i;
      events.push({v: 1, id: 'big-e' + (++seq), runId: 'big_run', seq, ts: stamp, kind: 'step.started', stepId, summary: 'Read item ' + i, data: {kind: 'read', title}});
      events.push({v: 1, id: 'big-e' + (++seq), runId: 'big_run', seq, ts: stamp, kind: 'file.read', stepId, target: {kind: 'file', path: 'app/item-' + i + '.js'}, data: {path: 'app/item-' + i + '.js', bytes: 100 + i, lines: 10, language: 'javascript'}});
      events.push({v: 1, id: 'big-e' + (++seq), runId: 'big_run', seq, ts: stamp, kind: 'message.delta', stepId, data: {text: 'note '}});
      events.push({v: 1, id: 'big-e' + (++seq), runId: 'big_run', seq, ts: stamp, kind: 'step.finished', stepId, summary: 'Read item ' + i, data: {status: 'done'}});
    }
    for (let i = 0; i < 3; i++) {
      const stamp = new Date(Date.UTC(2026, 11, 15, 10, 30, i)).toISOString();
      events.push({v: 1, id: 'big-e' + (++seq), runId: 'big_run', seq, ts: stamp, kind: 'plan.updated', summary: 'Plan note ' + i, data: {steps: ['Read item 0']}});
    }
    model.applyAll(events);
    const snapshot = model.snapshot();
    const view = api.mountRunView(mount, {onAction: () => {}});
    window.__virtualView = view;
    const root = view.element;
    const list = root.querySelector('.ai-run-steps');
    const drawer = root.querySelector('.ai-run-drawer');
    const press = (key, target = document.activeElement || document.body) => {
      target.dispatchEvent(new KeyboardEvent('keydown', {key, bubbles: true, cancelable: true}));
    };
    const options = () => [...list.querySelectorAll('.ai-run-step')];
    check(snapshot.events.length === 500, 'model event cap: ' + snapshot.events.length);
    check(snapshot.steps.length === 124, 'model step count: ' + snapshot.steps.length);
    view.update({
      snapshot,
      title: 'Big run',
      label: '',
      index: 124,
      total: 124,
      playing: false,
      speed: 1,
      reducedMotion: true,
      motion: 'none'
    });
    await frame();
    let items = options();
    check(list.dataset.virtualized === 'true', 'large list not virtualized');
    check(items.length === api.TIMELINE_WINDOW, 'virtual window count: ' + items.length);
    check(items[0]?.getAttribute('aria-setsize') === '124', 'aria-setsize: ' + items[0]?.getAttribute('aria-setsize'));
    check(items.every(item => item.getAttribute('role') === 'option' && item.id), 'option roles/ids');
    const initialIndices = items.map(item => Number(item.dataset.stepIndex));
    check(new Set(initialIndices).size === initialIndices.length, 'duplicate virtual rows');
    check(initialIndices.every(index => Number.isInteger(index) && index >= 0 && index < 124), 'virtual indices range');
    const active = list.querySelector('.ai-run-step[aria-current="step"]');
    const listRect = list.getBoundingClientRect();
    const activeRect = active?.getBoundingClientRect();
    const activeVisible = !!activeRect && activeRect.bottom >= listRect.top - 1 && activeRect.top <= listRect.bottom + 1;
    check(!!active && activeVisible, 'Follow did not keep the active step visible');
    const initialScrollTop = list.scrollTop;

    list.scrollTop = 0;
    list.dispatchEvent(new Event('scroll'));
    await frame();
    items = options();
    check(items.length === api.TIMELINE_WINDOW, 'rows after scroll top: ' + items.length);
    check(Number(items[0]?.dataset.stepIndex) === 0 && items[0]?.getAttribute('aria-posinset') === '1', 'top window mismatch');
    check(items[items.length - 1]?.getAttribute('aria-posinset') === String(api.TIMELINE_WINDOW), 'top window end');
    check(root.querySelectorAll('.ai-run-spacer').length === 1, 'top spacer count');

    list.focus();
    await frame();
    press('Home');
    await frame();
    let selected = list.querySelector('.ai-run-step[aria-selected="true"]');
    check(selected && Number(selected.dataset.stepIndex) === 0, 'Home selection on large list');
    check(list.getAttribute('aria-activedescendant') === selected?.id, 'activedescendant Home');
    press('ArrowDown');
    await frame();
    selected = list.querySelector('.ai-run-step[aria-selected="true"]');
    check(selected && Number(selected.dataset.stepIndex) === 1, 'ArrowDown selection on large list');
    check(list.getAttribute('aria-activedescendant') === selected?.id, 'activedescendant ArrowDown');
    check(!!active && activeVisible, 'active step visibility kept');
    press('Enter');
    await frame();
    check(drawer.hidden === false, 'Enter drawer on large list');
    check(drawer.querySelector('.ai-run-drawer-title')?.textContent === 'Read: Read item 1', 'large drawer title: ' + drawer.querySelector('.ai-run-drawer-title')?.textContent);
    check(root.querySelectorAll('[aria-live]').length === 1, 'large drawer live regions');
    press('Escape');
    await frame();
    check(drawer.hidden === true && document.activeElement === list, 'large Escape focus return');
    press('End');
    await frame();
    selected = list.querySelector('.ai-run-step[aria-selected="true"]');
    check(selected && Number(selected.dataset.stepIndex) === 123 && selected.getAttribute('aria-posinset') === '124', 'End selection on large list');
    check(list.getAttribute('aria-activedescendant') === selected?.id, 'activedescendant End');
    check(options().length === api.TIMELINE_WINDOW, 'window count after End: ' + options().length);
    check(!!selected && list.scrollTop > 0, 'End did not scroll the list');

    const follow = root.querySelector('[data-view="follow"]');
    follow.click();
    check(follow.getAttribute('aria-pressed') === 'false', 'Follow off on large list');
    list.scrollTop = 0;
    list.dispatchEvent(new Event('scroll'));
    await frame();
    check(Number(options()[0]?.dataset.stepIndex) === 0, 'scroll top after Follow off');
    follow.click();
    await frame();
    check(follow.getAttribute('aria-pressed') === 'true', 'Follow on large list');
    check(list.scrollTop > 0, 'Follow on did not scroll to active step');
    const afterFollow = list.querySelector('.ai-run-step[aria-current="step"]');
    const afterRect = afterFollow?.getBoundingClientRect();
    const afterListRect = list.getBoundingClientRect();
    check(!!afterRect && afterRect.bottom >= afterListRect.top - 1 && afterRect.top <= afterListRect.bottom + 1, 'Follow active step not visible after toggle');

    // Follow works after filtering resets the scroll position.
    root.querySelector('[data-filter="write"]').click();
    await frame();
    check(root.querySelectorAll('.ai-run-step').length === 0, 'large Run filter should be empty');
    root.querySelector('[data-filter="all"]').click();
    await frame();
    const activeAfterFilter = list.querySelector('.ai-run-step[aria-current="step"]');
    check(list.scrollTop > 0 && !!activeAfterFilter, 'Follow lost after filter change');

    list.scrollTop = 0;
    list.dispatchEvent(new Event('scroll'));
    await frame();
    list.querySelector('.ai-run-step[data-step-index="0"]').click();
    await frame();
    let facts = {};
    for (const fact of drawer.querySelectorAll('.ai-run-drawer-fact')) {
      facts[fact.querySelector('dt')?.textContent || ''] = fact.querySelector('dd')?.textContent || '';
    }
    check(drawer.hidden === false && facts.Path === 'app/item-0.js', 'large read drawer path: ' + facts.Path);
    check(facts.Action === 'Read' && facts['File lines'] === '10', 'large read drawer facts');
    check(drawer.querySelector('.ai-run-drawer-why')?.textContent.includes('Read item 0'), 'large read drawer why');
    drawer.querySelector('[data-view="close-drawer"]').click();
    await frame();
    check(drawer.hidden === true && document.activeElement === list, 'large close focus return');

    // All visible status labels carry text, not color only.
    check(options().every(item => item.querySelector('.ai-run-step-status')?.textContent.trim() === 'Done'), 'large status labels');
    check(!!root.querySelector('[data-now="word"]')?.textContent.trim(), 'Now word text missing');
    return {
      problems,
      events: snapshot.events.length,
      steps: snapshot.steps.length,
      domRows: options().length,
      window: api.TIMELINE_WINDOW,
      rowHeight: api.TIMELINE_ROW_HEIGHT,
      virtualizeAbove: api.TIMELINE_VIRTUALIZE_ABOVE,
      initialScrollTop: Math.round(initialScrollTop),
      initialIndices,
      topFirstIndex: Number(options()[0]?.dataset.stepIndex)
    };
  })()`);
  if (!virtual || virtual.__error || virtual.problems.length) throw new Error('virtual probe problems: ' + JSON.stringify(virtual && (virtual.__error || virtual.problems) || 'no result'));
  problems.push(...virtual.problems);

  await session.page('Emulation.setDeviceMetricsOverride', {width: 320, height: 780, deviceScaleFactor: 1, mobile: false});
  const narrow = await session.evaluate(`(async () => {
    await new Promise(resolve => requestAnimationFrame(() => resolve()));
    const root = window.__virtualView.element;
    const list = root.querySelector('.ai-run-steps');
    const rows = [...list.querySelectorAll('.ai-run-step')];
    return {
      width: window.innerWidth,
      docWidth: document.documentElement.scrollWidth,
      rootRight: Math.round(root.getBoundingClientRect().right * 100) / 100,
      listOverflow: list.scrollWidth - list.clientWidth,
      rowCount: rows.length,
      maxRowOverflow: rows.length ? Math.max(...rows.map(row => row.scrollHeight - row.clientHeight)) : 0
    };
  })()`);
  if (narrow.__error) throw new Error(narrow.__error);
  if (narrow.docWidth > narrow.width + 1 || narrow.rootRight > narrow.width + 1) problems.push('320 px virtual page overflow ' + JSON.stringify(narrow));
  if (narrow.listOverflow > 1) problems.push('320 px virtual list overflow ' + narrow.listOverflow);
  if (narrow.rowCount !== 16 || narrow.maxRowOverflow > 1) problems.push('320 px virtual row clipping ' + JSON.stringify(narrow));
  await session.page('Emulation.setDeviceMetricsOverride', {width: 1440, height: 900, deviceScaleFactor: 1, mobile: false});

  const pageErrors = await session.evaluate('window.__detailErrors || []');
  const consoleMessages = session.events
    .filter(event => event.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(event.params.type))
    .map(event => event.params.args.map(arg => arg.value ?? arg.description ?? '').join(' '));
  const exceptions = session.consoleErrors();
  const requests = session.events
    .filter(event => event.method === 'Network.requestWillBeSent')
    .map(event => event.params.request.url);
  const externalRequests = requests.filter(url => {
    try {
      const parsed = new URL(url);
      return (parsed.protocol === 'http:' || parsed.protocol === 'https:') && parsed.origin !== baseOrigin;
    } catch {
      return false;
    }
  });
  const failedRequests = session.failedRequests();
  problems.push(...pageErrors, ...consoleMessages, ...exceptions);
  if (externalRequests.length) problems.push('external requests: ' + externalRequests.join(', '));
  if (failedRequests.length) problems.push('failed requests: ' + JSON.stringify(failedRequests));

  console.log(JSON.stringify({
    ok: problems.length === 0,
    base,
    requests: requests.length,
    externalRequests: externalRequests.length,
    consoleErrors: pageErrors.length + consoleMessages.length + exceptions.length,
    failedRequests: failedRequests.length,
    demo: {facts: demo.facts, copyText: demo.copyText, sampleDiffLines: demo.sampleDiff.split('\n').length},
    layouts,
    virtual,
    problems
  }, null, 2));
  if (problems.length) process.exitCode = 1;
} finally {
  await session.close();
}
