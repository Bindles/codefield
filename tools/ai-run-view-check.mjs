// Usage: node tools/ai-run-view-check.mjs http://127.0.0.1:8765
// Browser check for the AW04 view shell, Now card and simple step list:
// - every state renders with its word, target, summary and action;
// - the Now card updates in place with no height shift at 320 and 1440 px;
// - controls drive the scripted player; preview/failed actions emit events;
// - the Now card has a polite status label and the timeline is not a live region;
// - reduced motion removes the step transition;
// - 0 external requests, 0 console errors, 0 exceptions, 0 failed same-origin loads.
import {openBrowser} from './lib/browser-session.mjs';

const base = (process.argv[2] || 'http://127.0.0.1:8765').replace(/\/+$/, '');
const baseOrigin = new URL(base).origin;
const session = await openBrowser({url: base + '/app/ai-run.css', settleMs: 150});

try {
  const setup = await session.evaluate(`(async () => {
    window.__viewProbeErrors = [];
    const originalError = console.error;
    const originalWarn = console.warn;
    console.error = (...args) => window.__viewProbeErrors.push('error: ' + args.join(' '));
    console.warn = (...args) => window.__viewProbeErrors.push('warn: ' + args.join(' '));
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
    if (!document.querySelector('link[href="/app/ai-run.css"]')) throw new Error('stylesheet missing');
    const {mountRunView} = await import('/app/ai-run-view.js');
    const {createRunModel} = await import('/app/ai-run-model.js');
    const {createDemoPlayer} = await import('/app/ai-run-demo.js');
    const {createDemoFixture} = await import('/app/ai-run-fixture.js');

    const stamp = seq => new Date(Date.UTC(2026, 11, 15, 10, 0, 0, 0) + seq * 1000).toISOString();
    const ev = (seq, kind, extra = {}) => ({
      v: 1,
      id: 'probe-' + seq,
      runId: 'probe_run',
      seq,
      ts: stamp(seq),
      kind,
      ...extra
    });
    const start = ev(1, 'run.started', {
      summary: 'Add a dark-mode toggle',
      data: {title: 'Add a dark-mode toggle', privacy: 'metadata'}
    });
    const stepStart = (seq, id, kind, title, extra = {}) => ev(seq, 'step.started', {
      stepId: id,
      summary: title,
      data: {kind, title},
      ...extra
    });
    const snapshot = events => {
      const model = createRunModel();
      model.applyAll(events);
      return model.snapshot();
    };
    const scriptLabel = 'Scripted demo. No model, no external requests, no files changed.';
    const chrome = (snap, overrides = {}) => ({
      ...snap,
      title: 'Add a dark-mode toggle',
      label: scriptLabel,
      index: 0,
      total: 8,
      playing: true,
      speed: 1,
      reducedMotion: false,
      motion: 'step',
      ...overrides
    });

    const readSnap = snapshot([
      start,
      stepStart(2, 's1', 'read', 'Read app/appearance.js', {target: {kind: 'file', path: 'app/appearance.js'}}),
      ev(3, 'file.read', {stepId: 's1', summary: 'Read app/appearance.js', target: {kind: 'file', path: 'app/appearance.js'}, data: {path: 'app/appearance.js', bytes: 1220, lines: 38}})
    ]);
    const writeSnap = snapshot([
      start,
      stepStart(2, 's1', 'write', 'Write app/appearance.js', {target: {kind: 'file', path: 'app/appearance.js'}}),
      ev(3, 'file.write', {stepId: 's1', summary: 'Write app/appearance.js', target: {kind: 'file', path: 'app/appearance.js'}, data: {path: 'app/appearance.js', action: 'write', added: 12, removed: 3, bytes: 1680, lines: 47}})
    ]);
    const doneSnap = snapshot([
      start,
      stepStart(2, 's1', 'write', 'Write app/appearance.js', {target: {kind: 'file', path: 'app/appearance.js'}}),
      ev(3, 'file.write', {stepId: 's1', summary: 'Write app/appearance.js', target: {kind: 'file', path: 'app/appearance.js'}, data: {path: 'app/appearance.js', action: 'write', added: 12, removed: 3}}),
      stepStart(4, 's2', 'write', 'Write app/field.css', {target: {kind: 'file', path: 'app/field.css'}}),
      ev(5, 'file.write', {stepId: 's2', summary: 'Write app/field.css', target: {kind: 'file', path: 'app/field.css'}, data: {path: 'app/field.css', action: 'write', added: 8, removed: 0}}),
      stepStart(6, 's3', 'summarize', 'Summarize the change'),
      ev(7, 'summary.updated', {stepId: 's3', data: {filesWritten: ['app/appearance.js', 'app/field.css'], added: 20, removed: 3}}),
      ev(8, 'run.finished', {data: {status: 'done'}})
    ]);
    const states = [
      {name: 'idle', state: chrome({})},
      {name: 'planning', state: chrome(snapshot([start, stepStart(2, 's1', 'plan', 'Plan the change')]), {index: 1})},
      {name: 'reading', state: chrome(readSnap, {index: 3})},
      {name: 'writing', state: chrome(writeSnap, {index: 4})},
      {
        name: 'running',
        state: chrome(snapshot([
          start,
          stepStart(2, 's1', 'run', 'Run the test command'),
          ev(3, 'command.started', {stepId: 's1', data: {command: 'npm test', cwd: '.'}})
        ]), {index: 5})
      },
      {
        name: 'testing',
        state: chrome(snapshot([
          start,
          stepStart(2, 's1', 'test', 'Run the appearance test', {target: {kind: 'test', path: 'tests/appearance.test.js'}}),
          ev(3, 'test.started', {stepId: 's1', target: {kind: 'test', path: 'tests/appearance.test.js'}, data: {suite: 'appearance', count: 6}})
        ]), {index: 6})
      },
      {
        name: 'waiting',
        state: chrome(snapshot([
          start,
          stepStart(2, 's1', 'ask', 'Ask before writing'),
          ev(3, 'approval.requested', {stepId: 's1', data: {question: 'Apply the change?', options: ['Yes', 'No']}})
        ]), {index: 3})
      },
      {name: 'paused', state: chrome(readSnap, {index: 3, playing: false, paused: true})},
      {name: 'done', state: chrome(doneSnap, {index: 8, playing: false})},
      {
        name: 'failed',
        state: chrome(snapshot([
          start,
          stepStart(2, 's1', 'run', 'Run the build'),
          ev(3, 'run.failed', {data: {message: 'Build stopped: missing dependency', lastGoodStep: 's1'}})
        ]), {index: 8, playing: false})
      },
      {
        name: 'stopped',
        state: chrome(snapshot([
          start,
          stepStart(2, 's1', 'run', 'Run the build'),
          ev(3, 'run.cancelled', {data: {reason: 'Stopped by the user'}})
        ]), {index: 8, playing: false})
      },
      {
        name: 'no-steps',
        state: chrome(snapshot([start, ev(2, 'run.finished', {data: {status: 'done'}})]), {index: 8, playing: false})
      },
      {
        name: 'gap',
        state: chrome(snapshot([
          start,
          stepStart(2, 's1', 'read', 'Read app/appearance.js'),
          stepStart(5, 's2', 'read', 'Read app/index.html')
        ]), {index: 2})
      }
    ];

    window.__viewProbe = {
      mountRunView,
      createDemoPlayer,
      createDemoFixture,
      states,
      scriptLabel,
      snapshot,
      ev,
      start,
      stepStart,
      readSnap,
      doneSnap,
      errors: window.__viewProbeErrors
    };
    return {ok: true, states: states.length};
  })()`);
  if (!setup || !setup.ok) throw new Error('probe setup failed');

  const results = [];
  for (const width of [1440, 320]) {
    await session.page('Emulation.setDeviceMetricsOverride', {
      width,
      height: width === 320 ? 780 : 900,
      deviceScaleFactor: 1,
      mobile: false
    });
    const probe = await session.evaluate(`(async () => {
      const api = window.__viewProbe;
      const mount = document.querySelector('#mount');
      mount.replaceChildren();
      const actions = [];
      const view = api.mountRunView(mount, {onAction: (action, detail) => actions.push({action, detail})});
      const root = view.element;
      const now = root.querySelector('.ai-run-now');
      const announcer = root.querySelector('[role="status"]');
      const stepsList = root.querySelector('.ai-run-steps');
      const liveRegions = () => [...root.querySelectorAll('[aria-live]')];
      const initialNow = now;
      const seen = [];
      const heights = [];
      const tops = [];
      const widths = [];
      const expectedWords = {
        idle: 'Idle', planning: 'Planning', reading: 'Reading', writing: 'Writing',
        running: 'Running', testing: 'Testing', waiting: 'Waiting for you', paused: 'Paused',
        done: 'Done', failed: 'Failed', stopped: 'Stopped', 'no-steps': 'Done', gap: 'Reading'
      };
      const expectedKeys = {
        idle: 'idle', planning: 'planning', reading: 'reading', writing: 'writing',
        running: 'running', testing: 'testing', waiting: 'waiting', paused: 'paused',
        done: 'done', failed: 'failed', stopped: 'stopped', 'no-steps': 'done', gap: 'reading'
      };
      const problems = [];
      for (const entry of api.states) {
        view.update(entry.state);
        const rect = now.getBoundingClientRect();
        heights.push(Math.round(rect.height * 100) / 100);
        tops.push(Math.round(rect.top * 100) / 100);
        widths.push(Math.round(rect.width * 100) / 100);
        const word = now.querySelector('[data-now="word"]').textContent;
        seen.push({name: entry.name, key: root.dataset.state, word, summary: now.querySelector('[data-now="summary"]').textContent, stepTitle: now.querySelector('[data-now="step-title"]').textContent, rows: stepsList.children.length, reviewHidden: root.querySelector('[data-action="review"]').hidden, retryHidden: root.querySelector('[data-action="retry"]').hidden, gapHidden: root.querySelector('[data-now="gap"]').hidden, emptyHidden: root.querySelector('[data-now="empty"]').hidden});
        if (root.dataset.state !== expectedKeys[entry.name]) problems.push(entry.name + ': key ' + root.dataset.state);
        if (word !== expectedWords[entry.name]) problems.push(entry.name + ': word ' + word);
        if (now !== initialNow) problems.push(entry.name + ': now card replaced');
        if (!root.getAttribute('aria-label')?.startsWith('AI work: ')) problems.push(entry.name + ': root label');
        if (root.getAttribute('role') !== 'region') problems.push(entry.name + ': root role');
        if (liveRegions().length !== 1 || announcer.getAttribute('role') !== 'status' || announcer.getAttribute('aria-live') !== 'polite' || announcer.getAttribute('aria-atomic') !== 'true') problems.push(entry.name + ': live region');
        if (!announcer.textContent.trim()) problems.push(entry.name + ': empty announcement');
        if (stepsList.hasAttribute('aria-live')) problems.push(entry.name + ': timeline live');
        if (entry.name === 'done') {
          if (!now.textContent.includes('Done') || !now.textContent.includes('2 files changed')) problems.push('done: summary');
          if (root.querySelector('[data-action="review"]').hidden) problems.push('done: review hidden');
        }
        if (entry.name === 'failed') {
          if (!now.textContent.includes('missing dependency')) problems.push('failed: reason');
          if (root.querySelector('[data-action="retry"]').hidden) problems.push('failed: retry hidden');
        }
        if (entry.name === 'waiting' && (!now.textContent.includes('Apply the change?') || !now.textContent.includes('Yes / No'))) problems.push('waiting: question/options');
        if (entry.name === 'no-steps' && !now.textContent.includes('Showing the answer only')) problems.push('no-steps: message');
        if (entry.name === 'gap' && root.querySelector('[data-now="gap"]').hidden) problems.push('gap: banner');
        if (entry.name === 'reading' && !now.textContent.includes('app/appearance.js')) problems.push('reading: file');
        if (entry.name === 'running' && !now.textContent.includes('npm test')) problems.push('running: command');
        if (entry.name === 'paused' && !now.querySelector('[data-action="toggle"]').textContent.includes('Play')) problems.push('paused: play label');
      }
      const heightSpread = Math.max(...heights) - Math.min(...heights);
      const topSpread = Math.max(...tops) - Math.min(...tops);
      const widthSpread = Math.max(...widths) - Math.min(...widths);
      if (heightSpread > 1) problems.push('now height shifts: ' + heightSpread);
      if (topSpread > 1) problems.push('now top shifts: ' + topSpread);
      if (widthSpread > 1) problems.push('now width shifts: ' + widthSpread);
      const doc = document.documentElement;
      if (doc.scrollWidth > window.innerWidth + 1) problems.push('page horizontal overflow ' + doc.scrollWidth + ' > ' + window.innerWidth);
      const rootRect = root.getBoundingClientRect();
      if (rootRect.right > window.innerWidth + 1) problems.push('root overflows viewport ' + rootRect.right);
      if (now.scrollWidth > now.clientWidth + 1) problems.push('now card horizontal overflow');
      const buttons = [...root.querySelectorAll('button:not([hidden])')];
      if (buttons.some(button => button.getBoundingClientRect().height < 44)) problems.push('button under 44px');
      const buttonNames = buttons.map(button => button.textContent.trim());
      if (buttons.some(button => !button.textContent.trim())) problems.push('button without a name');

      // Check DOM identity for the step list while the same state updates.
      const beforeList = stepsList;
      const beforeNow = now;
      view.update(api.states.find(entry => entry.name === 'reading').state);
      if (stepsList !== beforeList || now !== beforeNow) problems.push('update replaced shell nodes');

      // Reduced motion removes the step transition.
      await new Promise(resolve => {
        const link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = '/app/ai-run.css';
        link.onload = resolve;
        document.head.append(link);
      });
      view.update({...api.states.find(entry => entry.name === 'reading').state, reducedMotion: true, motion: 'none'});
      await new Promise(resolve => setTimeout(resolve, 30));
      const motion = getComputedStyle(root.querySelector('.ai-run-step')).transitionDuration;
      if (root.dataset.motion !== 'none') problems.push('motion attribute');
      if (motion !== '0s') problems.push('reduced motion transition: ' + motion);

      view.destroy();
      return {
        ok: problems.length === 0,
        width: window.innerWidth,
        problems,
        heightSpread,
        topSpread,
        widthSpread,
        heights: [...new Set(heights)],
        rootWidth: Math.round(rootRect.width),
        actions,
        buttonNames,
        seen: seen.map(item => ({name: item.name, key: item.key, word: item.word, rows: item.rows, reviewHidden: item.reviewHidden, retryHidden: item.retryHidden, gapHidden: item.gapHidden, emptyHidden: item.emptyHidden})),
        reducedMotionTransition: motion
      };
    })()`);
    results.push(probe);
    if (!probe || !probe.ok) throw new Error('width ' + width + ' problems: ' + JSON.stringify(probe?.problems || 'no result'));
  }

  await session.page('Emulation.setDeviceMetricsOverride', {width: 1440, height: 900, deviceScaleFactor: 1, mobile: false});
  await session.page('Emulation.setEmulatedMedia', {features: [{name: 'prefers-reduced-motion', value: 'reduce'}]});
  const interactiveProbe = await session.evaluate(`(async () => {
    const api = window.__viewProbe;
    const mount = document.querySelector('#mount');
    mount.replaceChildren();
    const fixture = api.createDemoFixture();
    const player = api.createDemoPlayer({fixture, intervalMs: 35});
    const events = [];
    const view = api.mountRunView(mount, {
      onAction: (action, detail) => {
        events.push({action, speed: detail.speed});
        if (action === 'toggle') player.toggle();
        else if (action === 'back') player.stepBack();
        else if (action === 'forward') player.stepForward();
        else if (action === 'restart') player.restart();
        else if (action === 'speed') player.setSpeed(detail.speed);
      }
    });
    const unsubscribe = player.subscribe(state => view.update(state));
    view.update(player.getState());
    const root = view.element;
    const now = root.querySelector('.ai-run-now');
    const click = action => {
      const button = root.querySelector('[data-action="' + action + '"]');
      if (!button || button.hidden || button.disabled) throw new Error('button unavailable: ' + action);
      button.click();
    };
    const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
    const initial = {word: now.querySelector('[data-now="word"]').textContent, play: root.querySelector('[data-action="toggle"]').textContent.trim()};
    click('toggle');
    await wait(90);
    const playingState = player.getState();
    const afterPlay = {index: playingState.index, playing: playingState.playing, word: now.querySelector('[data-now="word"]').textContent, toggle: root.querySelector('[data-action="toggle"]').textContent.trim()};
    click('toggle');
    const pausedState = player.getState();
    const afterPause = {index: pausedState.index, playing: pausedState.playing, word: now.querySelector('[data-now="word"]').textContent};
    click('forward');
    const afterForward = player.getState().index;
    click('back');
    const afterBack = player.getState().index;
    const speedButton = root.querySelector('[data-action="speed"][data-speed="2"]');
    speedButton.click();
    const afterSpeed = {speed: player.getState().speed, pressed: speedButton.getAttribute('aria-pressed')};
    click('restart');
    const afterRestart = {index: player.getState().index, word: now.querySelector('[data-now="word"]').textContent};
    for (let index = 0; index < 8; index++) click('forward');
    const doneState = player.getState();
    const afterDone = {index: doneState.index, finished: doneState.finished, word: now.querySelector('[data-now="word"]').textContent, summary: now.querySelector('[data-now="summary"]').textContent, reviewHidden: root.querySelector('[data-action="review"]').hidden, rows: root.querySelectorAll('.ai-run-step').length, kinds: [...root.querySelectorAll('.ai-run-step-kind')].map(el => el.textContent), statuses: [...root.querySelectorAll('.ai-run-step-status')].map(el => el.textContent)};
    click('review');
    const afterReview = events.at(-1)?.action;
    // Now show a failed generic state and press Retry.
    const failed = api.snapshot([
      api.start,
      api.stepStart(2, 's1', 'run', 'Run the build'),
      api.ev(3, 'run.failed', {data: {message: 'Build stopped: missing dependency', lastGoodStep: 's1'}})
    ]);
    view.update(failed);
    click('retry');
    const afterRetry = events.at(-1)?.action;
    const nodesStable = root.contains(now);
    const mediaReducedTransition = getComputedStyle(root.querySelector('.ai-run-step')).transitionDuration;
    unsubscribe();
    player.destroy();
    view.destroy();
    return {ok: true, initial, afterPlay, afterPause, afterForward, afterBack, afterSpeed, afterRestart, afterDone, afterReview, afterRetry, nodesStable, mediaReducedTransition, actions: events.map(item => item.action)};
  })()`);
  if (!interactiveProbe || !interactiveProbe.ok) throw new Error('interactive probe failed');
  if (interactiveProbe.initial.word !== 'Idle' || interactiveProbe.initial.play !== 'Play') throw new Error('initial view mismatch');
  if (!interactiveProbe.afterPlay.playing || interactiveProbe.afterPlay.index < 1) throw new Error('play did not advance');
  if (interactiveProbe.afterPlay.toggle !== 'Pause') throw new Error('Pause label missing');
  if (interactiveProbe.afterPause.playing || interactiveProbe.afterPause.word !== 'Paused') throw new Error('pause state mismatch');
  if (interactiveProbe.afterForward !== interactiveProbe.afterPause.index + 1) throw new Error('step forward failed');
  if (interactiveProbe.afterBack !== interactiveProbe.afterPause.index) throw new Error('step back failed');
  if (interactiveProbe.afterSpeed.speed !== 2 || interactiveProbe.afterSpeed.pressed !== 'true') throw new Error('speed control failed');
  if (interactiveProbe.afterRestart.index !== 0 || interactiveProbe.afterRestart.word !== 'Idle') throw new Error('restart failed');
  if (!interactiveProbe.afterDone.finished || interactiveProbe.afterDone.word !== 'Done' || interactiveProbe.afterDone.summary !== '2 files changed' || interactiveProbe.afterDone.rows !== 8) throw new Error('done state mismatch ' + JSON.stringify(interactiveProbe.afterDone));
  if (interactiveProbe.afterDone.kinds.join(',') !== 'Plan,Read,Read,Write,Write,Test,Summarize,Finish') throw new Error('step kind labels mismatch: ' + interactiveProbe.afterDone.kinds.join(','));
  if (!interactiveProbe.afterDone.statuses.every(label => label === 'Done')) throw new Error('step status labels mismatch');
  if (interactiveProbe.afterDone.reviewHidden) throw new Error('review action hidden');
  if (interactiveProbe.afterReview !== 'review' || interactiveProbe.afterRetry !== 'retry') throw new Error('result actions failed');
  if (!interactiveProbe.nodesStable) throw new Error('now card replaced during playback');
  if (interactiveProbe.mediaReducedTransition !== '0s') throw new Error('reduced motion CSS transition: ' + interactiveProbe.mediaReducedTransition);

  const consoleErrors = session.events
    .filter(event => event.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(event.params.type))
    .map(event => event.params.args.map(arg => arg.value ?? arg.description ?? '').join(' '));
  const exceptions = session.consoleErrors();
  const pageErrors = await session.evaluate('window.__viewProbeErrors || []');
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
  const problems = [...consoleErrors, ...exceptions, ...pageErrors];
  if (problems.length) throw new Error('Console errors: ' + problems.join(' | '));
  if (externalRequests.length) throw new Error('External requests: ' + externalRequests.join(', '));
  if (failedRequests.length) throw new Error('Failed requests: ' + JSON.stringify(failedRequests));

  console.log(JSON.stringify({
    ok: true,
    base,
    requests: requests.length,
    externalRequests: externalRequests.length,
    consoleErrors: problems.length,
    failedRequests: failedRequests.length,
    widths: results.map(result => ({
      width: result.width,
      heightSpread: result.heightSpread,
      topSpread: result.topSpread,
      widthSpread: result.widthSpread,
      heights: result.heights,
      rootWidth: result.rootWidth,
      reducedMotionTransition: result.reducedMotionTransition,
      states: result.seen.length
    })),
    interactive: interactiveProbe
  }, null, 2));
} finally {
  await session.close();
}
