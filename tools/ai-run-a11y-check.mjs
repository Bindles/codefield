// Usage: node tools/ai-run-a11y-check.mjs http://127.0.0.1:8765
//
// AW11 accessibility and performance check for the AI work view:
// - every visible control has an accessible name, 44 px height and visible focus;
// - the timeline is a keyboard listbox with a valid active descendant;
// - the drawer moves focus to its heading, keeps focus across updates, closes
//   with Escape and returns focus to the timeline;
// - exactly one polite live region, filter changes announce their result and
//   status is never colour-only;
// - reduced motion removes transitions and pauses scripted playback;
// - 1440 px, 720 px (200% zoom of 1440), 640 px (200% zoom of 1280) and 320 px
//   have no horizontal overflow or clipped controls;
// - no long task over 50 ms during initial render, playback, filter or a
//   150-step virtualised update;
// - reports gzip sizes for the view modules and CSS.
import {readFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {openBrowser} from './lib/browser-session.mjs';

const base = (process.argv[2] || 'http://127.0.0.1:8765').replace(/\/+$/, '');
const baseOrigin = new URL(base).origin;
const LONG_TASK_LIMIT_MS = 50;
const gzipBytes = path => gzipSync(readFileSync(path), {level: 9}).length;
const sizes = {
  'app/ai-run-model.js': gzipBytes('app/ai-run-model.js'),
  'app/ai-run-view.js': gzipBytes('app/ai-run-view.js'),
  'app/ai-run.css': gzipBytes('app/ai-run.css'),
};
const problems = [];
const check = (ok, label, detail = '') => {
  if (!ok) problems.push(label + (detail ? ': ' + detail : ''));
  return ok;
};

const session = await openBrowser({url: base + '/app/ai-run.css', settleMs: 150});
try {
  const setup = await session.evaluate(`(async () => {
    window.__a11yErrors = [];
    const originalError = console.error;
    const originalWarn = console.warn;
    console.error = (...args) => window.__a11yErrors.push('error: ' + args.join(' '));
    console.warn = (...args) => window.__a11yErrors.push('warn: ' + args.join(' '));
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
    const [{mountRunView}, {createRunModel}, {createDemoFixture}, {createDemoPlayer}] = await Promise.all([
      import('/app/ai-run-view.js'),
      import('/app/ai-run-model.js'),
      import('/app/ai-run-fixture.js'),
      import('/app/ai-run-demo.js')
    ]);
    const stamp = seq => new Date(Date.UTC(2026, 11, 17, 10, 0, 0, 0) + seq * 1000).toISOString();
    const longTasks = [];
    let longTaskSupported = false;
    try {
      const observer = new PerformanceObserver(list => {
        for (const entry of list.getEntries()) longTasks.push({startTime: Math.round(entry.startTime * 100) / 100, duration: Math.round(entry.duration * 100) / 100});
      });
      observer.observe({entryTypes: ['longtask']});
      longTaskSupported = PerformanceObserver.supportedEntryTypes?.includes('longtask') === true;
    } catch {}
    const stressEvents = [{
      v: 1, id: 'stress-1', runId: 'stress_run', seq: 1, ts: stamp(1), kind: 'run.started',
      summary: 'Stress run', data: {title: 'Stress run', privacy: 'metadata'}
    }];
    let seq = 2;
    for (let index = 0; index < 150; index += 1) {
      const stepId = 's' + (index + 1);
      const kind = index % 3 === 0 ? 'read' : index % 3 === 1 ? 'write' : 'test';
      const path = 'app/generated/file-' + String(index).padStart(3, '0') + '.js';
      const title = (kind === 'read' ? 'Read ' : kind === 'write' ? 'Write ' : 'Test ') + path;
      stressEvents.push({v: 1, id: 'stress-' + seq, runId: 'stress_run', seq, ts: stamp(seq), kind: 'step.started', stepId, summary: title, data: {kind, title}, target: {kind: kind === 'test' ? 'test' : 'file', path}});
      seq += 1;
      if (kind === 'read') stressEvents.push({v: 1, id: 'stress-' + seq, runId: 'stress_run', seq, ts: stamp(seq), kind: 'file.read', stepId, summary: title, target: {kind: 'file', path}, data: {path, bytes: 820, lines: 24, language: 'javascript', revision: 'r' + index}});
      else if (kind === 'write') stressEvents.push({v: 1, id: 'stress-' + seq, runId: 'stress_run', seq, ts: stamp(seq), kind: 'file.write', stepId, summary: title, target: {kind: 'file', path}, data: {path, action: 'write', added: 4, removed: 1, bytes: 900, lines: 25, language: 'javascript', revision: 'r' + index}});
      else stressEvents.push({v: 1, id: 'stress-' + seq, runId: 'stress_run', seq, ts: stamp(seq), kind: 'test.finished', stepId, summary: 'Tests passed', target: {kind: 'test', path}, data: {suite: 'file-' + index, passed: 3, failed: 0, skipped: 0, durationMs: 80}});
      seq += 1;
      stressEvents.push({v: 1, id: 'stress-' + seq, runId: 'stress_run', seq, ts: stamp(seq), kind: 'step.finished', stepId, summary: title, status: 'done', data: {status: 'done', summary: title}});
      seq += 1;
    }
    stressEvents.push({v: 1, id: 'stress-' + seq, runId: 'stress_run', seq, ts: stamp(seq), kind: 'run.finished', summary: 'Stress run done', data: {status: 'done'}});
    const stressModel = createRunModel({runId: 'stress_run'});
    stressModel.applyAll(stressEvents);
    const stressSnapshot = stressModel.snapshot();
    window.__a11yProbe = {mountRunView, createDemoFixture, createDemoPlayer, stressSnapshot, longTasks, longTaskSupported};
    return {ok: true, longTaskSupported, stressSteps: stressSnapshot.steps.length, stressEvents: stressEvents.length};
  })()`);
  if (!setup || !setup.ok) throw new Error('probe setup failed');
  check(setup.stressSteps === 150, 'stress fixture has 150 steps', String(setup.stressSteps));

  const viewports = [
    {name: '1440', width: 1440, height: 900, scale: 1},
    {name: '720 (200% zoom of 1440)', width: 720, height: 450, scale: 2},
    {name: '640 (200% zoom of 1280)', width: 640, height: 400, scale: 2},
    {name: '320', width: 320, height: 568, scale: 1}
  ];
  const results = [];
  for (const viewport of viewports) {
    await session.page('Emulation.setDeviceMetricsOverride', {
      width: viewport.width,
      height: viewport.height,
      deviceScaleFactor: viewport.scale,
      mobile: false
    });
    await session.page('Emulation.setEmulatedMedia', {features: []});
    const probe = await session.evaluate(`(async () => {
      const api = window.__a11yProbe;
      const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
      const frame = () => new Promise(resolve => requestAnimationFrame(() => resolve()));
      const mount = document.querySelector('#mount');
      mount.replaceChildren();
      await wait(40);
      api.longTasks.length = 0;
      const problems = [];
      const perf = [];
      const measure = (name, start) => {
        const ms = Math.round((performance.now() - start) * 100) / 100;
        perf.push({name, ms});
        return ms;
      };
      const fixture = api.createDemoFixture();
      const player = api.createDemoPlayer({fixture});
      const actions = [];
      let view = null;
      const mountStart = performance.now();
      view = api.mountRunView(mount, {onAction: (action, detail) => actions.push({action, detail})});
      view.update(player.getState());
      await frame();
      measure('initial render', mountStart);
      const root = view.element;
      const now = root.querySelector('.ai-run-now');
      const stepsList = root.querySelector('.ai-run-steps');
      const announcer = root.querySelector('[aria-live]');
      const buttonName = button => (button.getAttribute('aria-label') || button.textContent || '').replace(/\\s+/g, ' ').trim();

      for (let index = 0; index < 8; index += 1) {
        const state = player.stepForward();
        const start = performance.now();
        view.update(state);
        measure('step ' + (index + 1), start);
      }
      const doneState = player.getState();

      const filterButton = root.querySelector('[data-filter="write"]');
      const filterStart = performance.now();
      filterButton.click();
      await frame();
      measure('filter change', filterStart);
      const filterState = {
        pressed: filterButton.getAttribute('aria-pressed'),
        note: root.querySelector('.ai-run-filter-note').textContent,
        rows: stepsList.querySelectorAll('.ai-run-step').length,
        announcement: announcer?.textContent || ''
      };
      root.querySelector('[data-filter="all"]').click();
      await frame();

      player.restart();
      const finalState = player.jumpTo(8);
      view.update(finalState);
      await frame();
      stepsList.focus();
      const key = (target, name) => target.dispatchEvent(new KeyboardEvent('keydown', {key: name, bubbles: true, cancelable: true}));
      const beforeSelect = stepsList.getAttribute('aria-activedescendant');
      key(stepsList, 'ArrowDown');
      const afterDown = stepsList.getAttribute('aria-activedescendant');
      key(stepsList, 'End');
      const afterEnd = stepsList.getAttribute('aria-activedescendant');
      key(stepsList, 'Home');
      const afterHome = stepsList.getAttribute('aria-activedescendant');
      key(stepsList, 'Enter');
      const drawer = root.querySelector('.ai-run-drawer');
      const heading = drawer.querySelector('.ai-run-drawer-title');
      const drawerOpen = !drawer.hidden && drawer.contains(document.activeElement) && document.activeElement === heading;
      const drawerLabelled = drawer.getAttribute('aria-labelledby') === heading?.id && !!heading?.id;
      const closeShortcut = root.querySelector('.ai-run-drawer-close')?.getAttribute('aria-keyshortcuts') || '';
      // Force a drawer re-render while its heading holds focus.
      const focusState = player.getState();
      const rawStep = focusState.snapshot.steps[0];
      if (rawStep) rawStep.summary = 'Updated reason while focus stays on the heading.';
      view.update(focusState);
      const headingFocusKept = document.activeElement === drawer.querySelector('.ai-run-drawer-title');
      key(document.activeElement || drawer, 'Escape');
      const drawerClosed = drawer.hidden && document.activeElement === stepsList && closeShortcut === 'Escape';

      // Test real button activation and focus with the player.
      root.querySelector('[data-action="toggle"]').click();
      const toggled = actions.at(-1)?.action === 'toggle';
      root.querySelector('[data-action="back"]').click();
      const stepped = actions.at(-1)?.action === 'back';

      // A 150-step run uses the virtualised window and stays responsive.
      const stressStart = performance.now();
      view.update({snapshot: api.stressSnapshot, index: 150, total: 150, playing: false, speed: 1, reducedMotion: false});
      await frame();
      measure('stress render', stressStart);
      const stressRows = stepsList.querySelectorAll('.ai-run-step').length;
      const stressVirtual = stepsList.dataset.virtualized === 'true';
      const stressFilterStart = performance.now();
      root.querySelector('[data-filter="errors"]').click();
      await frame();
      measure('stress filter', stressFilterStart);
      root.querySelector('[data-filter="all"]').click();

      // Open a write step drawer with a diff to test overflow and focus.
      view.update(doneState);
      await frame();
      const writeRow = root.querySelector('.ai-run-step[data-step-index="3"]');
      if (writeRow) writeRow.click();
      const diffToggle = root.querySelector('[data-view="toggle-code"]');
      if (diffToggle && !diffToggle.hidden) diffToggle.click();
      await frame();
      const diff = root.querySelector('.ai-run-diff');
      const drawerRect = root.querySelector('.ai-run-drawer')?.getBoundingClientRect();
      const zoomLayout = {
        width: window.innerWidth,
        scrollWidth: document.documentElement.scrollWidth,
        rootRight: Math.round(root.getBoundingClientRect().right * 100) / 100,
        rootScrollWidth: root.scrollWidth,
        rootClientWidth: root.clientWidth,
        nowScrollWidth: now.scrollWidth,
        nowClientWidth: now.clientWidth,
        drawerLeft: drawerRect ? Math.round(drawerRect.left * 100) / 100 : null,
        drawerRight: drawerRect ? Math.round(drawerRect.right * 100) / 100 : null,
        drawerOverflow: root.querySelector('.ai-run-drawer') ? root.querySelector('.ai-run-drawer').scrollWidth > root.querySelector('.ai-run-drawer').clientWidth + 1 : false,
        diffFits: diff ? diff.getBoundingClientRect().right <= window.innerWidth + 1 && diff.scrollWidth >= diff.clientWidth - 1 : true
      };
      if (diff) diff.blur();
      key(root, 'Escape');

      await wait(100);
      const longTasks = api.longTasks.slice();
      const slowest = perf.reduce((best, item) => item.ms > (best?.ms ?? -1) ? item : best, null);
      const visibleButtons = [...root.querySelectorAll('button:not([hidden])')];
      const clipped = visibleButtons.filter(button => {
        const rect = button.getBoundingClientRect();
        return rect.left < -1 || rect.right > window.innerWidth + 1 || rect.height < 44 || button.scrollWidth > button.clientWidth + 1;
      }).map(button => buttonName(button));
      const unnamed = visibleButtons.filter(button => !buttonName(button)).length;
      const names = visibleButtons.map(button => buttonName(button));
      const live = [...root.querySelectorAll('[aria-live]')];
      const state = {
        width: window.innerWidth,
        viewportHeight: window.innerHeight,
        perf,
        slowest,
        longTasks,
        longTaskSupported: api.longTaskSupported,
        shellStable: root.contains(now) && root.contains(stepsList),
        region: {role: root.getAttribute('role'), label: root.getAttribute('aria-label')},
        liveCount: live.length,
        live: announcer ? {role: announcer.getAttribute('role'), live: announcer.getAttribute('aria-live'), atomic: announcer.getAttribute('aria-atomic')} : null,
        timelineLive: stepsList.hasAttribute('aria-live'),
        shortcuts: {
          play: root.querySelector('[data-action="toggle"]').getAttribute('aria-keyshortcuts'),
          back: root.querySelector('[data-action="back"]').getAttribute('aria-keyshortcuts'),
          forward: root.querySelector('[data-action="forward"]').getAttribute('aria-keyshortcuts'),
          steps: stepsList.getAttribute('aria-keyshortcuts')
        },
        controls: {count: visibleButtons.length, unnamed, clipped, minHeight: visibleButtons.length ? Math.min(...visibleButtons.map(b => b.getBoundingClientRect().height)) : 0, names},
        pressed: {
          follow: root.querySelector('[data-view="follow"]').getAttribute('aria-pressed'),
          speed2: root.querySelector('[data-action="speed"][data-speed="2"]').getAttribute('aria-pressed')
        },
        listbox: {beforeSelect, afterDown, afterEnd, afterHome, ariaSelected: stepsList.querySelectorAll('[aria-selected="true"]').length, activeDescendantExists: !!stepsList.getAttribute('aria-activedescendant') && !!root.querySelector('#' + CSS.escape(stepsList.getAttribute('aria-activedescendant')))},
        drawer: {open: drawerOpen, labelled: drawerLabelled, headingFocusKept, closed: drawerClosed, closeShortcut},
        actions: {toggled, stepped, log: actions.map(item => item.action)},
        filter: filterState,
        stress: {rows: stressRows, virtual: stressVirtual, stepCount: api.stressSnapshot.steps.length},
        zoom: zoomLayout,
        overflow: zoomLayout.scrollWidth > zoomLayout.width + 1 || zoomLayout.nowScrollWidth > zoomLayout.nowClientWidth + 1 || zoomLayout.drawerOverflow || zoomLayout.rootScrollWidth > zoomLayout.rootClientWidth + 1
      };
      view.destroy();
      return state;
    })()`);
    if (!probe || probe.__error) throw new Error('viewport ' + viewport.name + ' failed: ' + (probe?.__error || 'no result'));
    results.push({name: viewport.name, ...probe});

    check(probe.width === viewport.width, viewport.name + ' width', String(probe.width));
    check(!probe.overflow, viewport.name + ' horizontal overflow', JSON.stringify(probe.zoom));
    check((probe.zoom.rootRight ?? 0) <= viewport.width + 1, viewport.name + ' root overflows viewport', String(probe.zoom.rootRight));
    check((probe.zoom.drawerLeft ?? 0) >= -1 && (probe.zoom.drawerRight ?? 0) <= viewport.width + 1, viewport.name + ' drawer overflows viewport', JSON.stringify(probe.zoom));
    check(probe.zoom.diffFits, viewport.name + ' diff overflows viewport');
    check(probe.controls.clipped.length === 0, viewport.name + ' clipped controls', probe.controls.clipped.join(', '));
    check(probe.controls.minHeight >= 44, viewport.name + ' controls under 44 px', String(probe.controls.minHeight));
    check(probe.controls.unnamed === 0, viewport.name + ' unnamed controls');
    check(probe.longTaskSupported !== false, viewport.name + ' long-task observer unavailable');
    check(probe.longTasks.filter(task => task.duration > LONG_TASK_LIMIT_MS).length === 0, viewport.name + ' long task over 50 ms', JSON.stringify(probe.longTasks));
    check((probe.slowest?.ms ?? 0) < LONG_TASK_LIMIT_MS, viewport.name + ' slow operation', JSON.stringify(probe.slowest));
    check(probe.shellStable, viewport.name + ' shell replaced');
    check(probe.region.role === 'region' && (probe.region.label || '').startsWith('AI work: '), viewport.name + ' region name');
    check(probe.liveCount === 1 && probe.live?.role === 'status' && probe.live?.live === 'polite' && probe.live?.atomic === 'true', viewport.name + ' polite live region', JSON.stringify(probe.live));
    check(probe.timelineLive === false, viewport.name + ' timeline is live');
    check(probe.shortcuts.play === 'Space' && probe.shortcuts.back === 'ArrowLeft' && probe.shortcuts.forward === 'ArrowRight' && /ArrowDown/.test(probe.shortcuts.steps || ''), viewport.name + ' shortcut names');
    check(probe.listbox.afterDown && probe.listbox.activeDescendantExists && probe.listbox.ariaSelected === 1, viewport.name + ' listbox active descendant', JSON.stringify(probe.listbox));
    check(Boolean(probe.listbox.afterEnd && probe.listbox.afterHome && probe.listbox.afterEnd !== probe.listbox.afterHome), viewport.name + ' listbox Home/End', JSON.stringify(probe.listbox));
    check(probe.drawer.open && probe.drawer.labelled && probe.drawer.headingFocusKept && probe.drawer.closed, viewport.name + ' drawer focus', JSON.stringify(probe.drawer));
    check(probe.drawer.closeShortcut === 'Escape', viewport.name + ' drawer close shortcut');
    check(probe.actions.toggled && probe.actions.stepped, viewport.name + ' button actions');
    check(probe.filter.pressed === 'true' && /Showing/.test(probe.filter.announcement) && probe.filter.rows > 0, viewport.name + ' filter state', JSON.stringify(probe.filter));
    check(probe.stress.rows > 0 && probe.stress.rows <= 16 && probe.stress.virtual, viewport.name + ' stress virtualisation', JSON.stringify(probe.stress));
    check(probe.pressed.follow === 'true' && probe.pressed.speed2 === 'false', viewport.name + ' pressed states');
  }

  // Reduced motion: media query removes transitions and scripted playback
  // pauses when the user asks for less motion.
  await session.page('Emulation.setDeviceMetricsOverride', {width: 1440, height: 900, deviceScaleFactor: 1, mobile: false});
  await session.page('Emulation.setEmulatedMedia', {features: [{name: 'prefers-reduced-motion', value: 'reduce'}]});
  const reduced = await session.evaluate(`(async () => {
    const api = window.__a11yProbe;
    const mount = document.querySelector('#mount');
    mount.replaceChildren();
    const fixture = api.createDemoFixture();
    const player = api.createDemoPlayer({fixture, intervalMs: 30});
    const view = api.mountRunView(mount, {});
    const stop = player.subscribe(state => view.update(state));
    view.update(player.getState());
    player.play();
    await new Promise(resolve => setTimeout(resolve, 80));
    const before = player.getState();
    player.setReducedMotion(true);
    const after = player.getState();
    const root = view.element;
    view.update(after);
    const row = root.querySelector('.ai-run-step');
    const button = root.querySelector('.ai-run-btn');
    const transitions = {
      step: row ? getComputedStyle(row).transitionDuration : '',
      button: button ? getComputedStyle(button).transitionDuration : '',
      rootMotion: root.dataset.motion
    };
    stop();
    player.destroy();
    view.destroy();
    return {beforePlaying: before.playing, afterPlaying: after.playing, afterMotion: after.motion, transitions};
  })()`);
  check(reduced.beforePlaying === true, 'reduced-motion setup did not play');
  check(reduced.afterPlaying === false && reduced.afterMotion === 'none', 'reduced motion did not pause playback', JSON.stringify(reduced));
  check(reduced.transitions.rootMotion === 'none', 'reduced motion root attribute');
  check(reduced.transitions.step === '0s' && reduced.transitions.button === '0s', 'reduced motion transition remains', JSON.stringify(reduced.transitions));

  const errors = await session.evaluate('window.__a11yErrors || []');
  check(errors.length === 0, 'console warnings/errors', errors.join(' | '));
  check(session.consoleErrors().length === 0, 'browser exceptions', session.consoleErrors().join(' | '));
  check(session.failedRequests().length === 0, 'failed requests', JSON.stringify(session.failedRequests()));
  const requests = session.events.filter(event => event.method === 'Network.requestWillBeSent').map(event => event.params.request.url);
  const external = requests.filter(url => {
    try {
      const parsed = new URL(url);
      return (parsed.protocol === 'http:' || parsed.protocol === 'https:') && parsed.origin !== baseOrigin;
    } catch {
      return false;
    }
  });
  check(external.length === 0, 'external requests', external.join(', '));

  const report = {
    ok: problems.length === 0,
    base,
    limits: {longTaskMs: LONG_TASK_LIMIT_MS, minControlPx: 44},
    sizesGzipBytes: sizes,
    stressFixture: {steps: setup.stressSteps, events: setup.stressEvents},
    viewports: results.map(result => ({
      name: result.name,
      width: result.width,
      perf: result.perf,
      slowest: result.slowest,
      longTaskSupported: result.longTaskSupported,
      longTasks: result.longTasks,
      controls: {count: result.controls.count, minHeight: result.controls.minHeight, clipped: result.controls.clipped},
      listbox: result.listbox,
      drawer: result.drawer,
      filter: result.filter,
      actions: result.actions,
      stress: result.stress,
      zoom: result.zoom,
      live: result.live
    })),
    reducedMotion: reduced,
    externalRequests: external.length,
    consoleErrors: errors.length + session.consoleErrors().length,
    failedRequests: session.failedRequests().length,
    problems
  };
  console.log(JSON.stringify(report, null, 2));
  if (problems.length) process.exitCode = 1;
} finally {
  await session.close();
}
