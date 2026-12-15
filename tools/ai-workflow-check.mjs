// Usage: node tools/ai-workflow-check.mjs http://127.0.0.1:8765
// Focused browser check for the AW07 demo route and flag:
// - default route (flag off) loads no view CSS, no module, no view DOM and makes
//   no external request;
// - ?aiwork=1 lazy-loads only the hashed demo CSS and JS bundle, with 0 external
//   requests, 0 console errors, 0 exceptions and 0 failed requests;
// - the thin demo shows the Now card and simple step list, the scripted label
//   stays visible, controls and keyboard shortcuts work, and Review changes
//   returns focus to the step list;
// - 320 and 1440 px layouts have no horizontal overflow, 44 px controls and a
//   stable Now card height;
// - existing HTML, navigation and the shared route catalog do not reference the
//   demo route.
import {openBrowser} from './lib/browser-session.mjs';
import {readFileSync, readdirSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const appDirectory = join(root, 'app');
const base = (process.argv[2] || 'http://127.0.0.1:8765').replace(/\/+$/, '');
const baseOrigin = new URL(base).origin;

const problems = [];
const existingHtml = readdirSync(appDirectory)
  .filter(name => name.endsWith('.html') && name !== 'ai-workflow.html' && name !== 'ui-history.html');
for (const name of existingHtml) {
  const source = readFileSync(join(appDirectory, name), 'utf8');
  if (/ai-workflow|aiwork/i.test(source)) problems.push(`existing HTML references the demo: app/${name}`);
}
for (const name of ['index.html', 'unified-nav.js']) {
  const source = readFileSync(join(appDirectory, name), 'utf8');
  if (/ai-workflow|aiwork/i.test(source)) problems.push(`existing navigation or route references the demo: app/${name}`);
}
const catalog = readFileSync(join(root, 'tools', 'route-catalog.js'), 'utf8');
if (/ai-workflow|aiwork/i.test(catalog)) problems.push('the shared route catalog references the demo route');

const session = await openBrowser({url: base + '/app/ai-workflow.html', settleMs: 250});
try {
  const off = await session.evaluate(`(() => {
    const off = document.getElementById('aiwork-off');
    const styleMeta = document.querySelector('meta[name="aiwork-style"]')?.content || '';
    const scriptMeta = document.querySelector('meta[name="aiwork-script"]')?.content || '';
    const links = [...document.querySelectorAll('link[rel="stylesheet"]')].map(link => link.getAttribute('href') || '');
    const scripts = [...document.scripts].map(script => script.getAttribute('src')).filter(Boolean);
    return {
      title: document.title,
      offVisible: !!off && !off.hidden && getComputedStyle(off).display !== 'none',
      offText: off?.textContent || '',
      loadingHidden: document.getElementById('aiwork-loading')?.hidden === true,
      errorHidden: document.getElementById('aiwork-error')?.hidden === true,
      hasView: !!document.querySelector('.ai-run'),
      hasDemo: typeof window.__aiWorkflowDemo !== 'undefined',
      styleMeta,
      scriptMeta,
      links,
      scripts,
      resources: performance.getEntriesByType('resource').map(entry => entry.name)
    };
  })()`);
  if (!off.offVisible || !off.offText.includes('This demo is off') || !off.offText.includes('?aiwork=1')) problems.push('off state note missing');
  if (!off.loadingHidden || !off.errorHidden) problems.push('off state loading/error visibility');
  if (off.hasView || off.hasDemo) problems.push('off state mounted the demo');
  if (off.links.length || off.scripts.length) problems.push('off state loaded stylesheet or script assets');
  if (off.resources.some(url => /ai-workflow\.|ai-run\./i.test(url))) problems.push('off state fetched demo assets');
  if (!/^\.\/ai-workflow\.[A-Z0-9]{10}\.css$/.test(off.styleMeta) || !/^\.\/ai-workflow\.[A-Z0-9]{10}\.js$/.test(off.scriptMeta)) {
    problems.push('built demo meta paths are missing or invalid');
  }

  const offRequests = session.events.filter(event => event.method === 'Network.requestWillBeSent').map(event => event.params.request.url);
  const offExternal = offRequests.filter(url => {
    try {
      const parsed = new URL(url);
      return (parsed.protocol === 'http:' || parsed.protocol === 'https:') && parsed.origin !== baseOrigin;
    } catch {
      return false;
    }
  });
  if (offExternal.length) problems.push('off external requests: ' + offExternal.join(', '));
  if (offRequests.some(url => /ai-workflow\.[A-Z0-9]{10}\.(?:js|css)|ai-run\.(?:js|css)/i.test(url))) {
    problems.push('off state requested demo assets');
  }
  if (session.consoleErrors().length) problems.push('off exceptions: ' + session.consoleErrors().join(' | '));
  const offConsole = session.events
    .filter(event => event.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(event.params.type))
    .map(event => event.params.args.map(arg => arg.value ?? arg.description ?? '').join(' '));
  if (offConsole.length) problems.push('off console: ' + offConsole.join(' | '));

  await session.goto(base + '/app/ai-workflow.html?aiwork=1');
  await session.waitFor("document.querySelector('.ai-run') && document.getElementById('aiwork-loading')?.hidden === true", {attempts: 100, interval: 100});

  const on = await session.evaluate(`(() => {
    const root = document.querySelector('.ai-run');
    const meta = {
      style: document.querySelector('meta[name="aiwork-style"]')?.content || '',
      script: document.querySelector('meta[name="aiwork-script"]')?.content || ''
    };
    const links = [...document.querySelectorAll('link[rel="stylesheet"]')].map(link => link.getAttribute('href') || '');
    const scripts = [...document.scripts].map(script => script.getAttribute('src')).filter(Boolean);
    const anchors = [...document.querySelectorAll('a')].map(link => link.getAttribute('href') || '');
    return {
      hasDemo: typeof window.__aiWorkflowDemo === 'object' && !!window.__aiWorkflowDemo,
      offHidden: document.getElementById('aiwork-off')?.hidden === true,
      loadingHidden: document.getElementById('aiwork-loading')?.hidden === true,
      errorHidden: document.getElementById('aiwork-error')?.hidden === true,
      meta,
      links,
      scripts,
      anchors,
      title: document.querySelector('.ai-run-title')?.textContent || '',
      script: document.querySelector('.ai-run-script')?.textContent || '',
      word: root?.querySelector('[data-now="word"]')?.textContent || '',
      progress: root?.querySelector('[data-now="progress"]')?.textContent || '',
      label: root?.getAttribute('aria-label') || '',
      region: root?.getAttribute('role') || '',
      liveRegions: root ? root.querySelectorAll('[aria-live]').length : 0,
      rows: root ? root.querySelectorAll('.ai-run-step').length : 0,
      footer: document.querySelector('.demo-foot')?.textContent || '',
      resources: performance.getEntriesByType('resource').map(entry => entry.name)
    };
  })()`);
  if (!on.hasDemo) problems.push('demo controller did not start');
  if (!on.offHidden || !on.loadingHidden || !on.errorHidden) problems.push('on state visibility');
  if (on.title !== 'Add a dark-mode toggle') problems.push('demo title mismatch: ' + on.title);
  if (!on.script.includes('Scripted demo. No model, no external requests, no files changed.')) problems.push('scripted label missing');
  if (on.word !== 'Idle' || on.progress !== '0 of 8' || on.rows !== 0) problems.push('initial demo state mismatch');
  if (on.region !== 'region' || !on.label.startsWith('AI work: ')) problems.push('demo region label missing');
  if (on.liveRegions !== 1) problems.push('demo live region count ' + on.liveRegions);
  if (!on.footer.toLowerCase().includes('no external requests')) problems.push('footer honesty note missing');
  if (on.anchors.some(href => /^[a-z]+:\/\//i.test(href))) problems.push('demo has an external link');
  if (!on.links.some(href => href === on.meta.style)) problems.push('hashed stylesheet not linked on flag');
  if (!on.resources.some(url => url.endsWith(on.meta.script.replace(/^\.\//, '')))) problems.push('hashed script not loaded on flag');
  if (on.links.some(href => /ai-run\.css$/.test(href))) problems.push('unhashed stylesheet loaded on flag');

  const onRequests = session.events.filter(event => event.method === 'Network.requestWillBeSent').map(event => event.params.request.url);
  const onExternal = onRequests.filter(url => {
    try {
      const parsed = new URL(url);
      return (parsed.protocol === 'http:' || parsed.protocol === 'https:') && parsed.origin !== baseOrigin;
    } catch {
      return false;
    }
  });
  if (onExternal.length) problems.push('on external requests: ' + onExternal.join(', '));
  const demoAssets = onRequests.filter(url => /ai-workflow\.[A-Z0-9]{10}\.(?:js|css)$/i.test(url));
  if (demoAssets.length !== 2) problems.push('expected two hashed demo assets, got ' + demoAssets.length);
  const forbiddenLoads = onRequests.filter(url => /(?:unified-nav|workspace-editor|ai-client|ai-run-model|ai-run-view|app\/ai\.js)/i.test(url));
  if (forbiddenLoads.length) problems.push('demo loaded unrelated product modules: ' + forbiddenLoads.join(', '));
  const failedOn = session.failedRequests();
  if (failedOn.length) problems.push('on failed requests: ' + JSON.stringify(failedOn));
  const onExceptions = session.consoleErrors();
  if (onExceptions.length) problems.push('on exceptions: ' + onExceptions.join(' | '));
  const onConsole = session.events
    .filter(event => event.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(event.params.type))
    .map(event => event.params.args.map(arg => arg.value ?? arg.description ?? '').join(' '));
  if (onConsole.length) problems.push('on console: ' + onConsole.join(' | '));

  const interactive = await session.evaluate(`(async () => {
    const api = window.__aiWorkflowDemo;
    const root = document.querySelector('.ai-run');
    const click = selector => {
      const button = root.querySelector(selector);
      if (!button || button.hidden || button.disabled) throw new Error('control unavailable: ' + selector);
      button.click();
      return button;
    };
    const key = (name, target = document.body) => {
      target.dispatchEvent(new KeyboardEvent('keydown', {key: name, bubbles: true, cancelable: true}));
    };
    const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
    const word = () => root.querySelector('[data-now="word"]').textContent;
    click('[data-action="speed"][data-speed="2"]');
    const speedPressed = root.querySelector('[data-action="speed"][data-speed="2"]').getAttribute('aria-pressed');
    click('[data-action="toggle"]');
    await wait(900);
    const played = {index: api.getState().index, playing: api.getState().playing, toggle: root.querySelector('[data-action="toggle"]').textContent.trim(), word: word()};
    click('[data-action="toggle"]');
    const paused = {index: api.getState().index, playing: api.getState().playing, word: word()};
    click('[data-action="forward"]');
    const afterForward = api.getState().index;
    click('[data-action="back"]');
    const afterBack = api.getState().index;
    document.body.focus();
    key('ArrowRight');
    const afterKeyRight = api.getState().index;
    key('ArrowLeft');
    const afterKeyLeft = api.getState().index;
    key('Home');
    const afterHome = api.getState().index;
    key('End');
    const afterEnd = {index: api.getState().index, word: word(), summary: root.querySelector('[data-now="summary"]').textContent, rows: root.querySelectorAll('.ai-run-step').length, kinds: [...root.querySelectorAll('.ai-run-step-kind')].map(el => el.textContent), reviewHidden: root.querySelector('[data-action="review"]').hidden};
    const indexBeforeDrawer = api.getState().index;
    root.querySelector('.ai-run-step[data-step-index="3"]').click();
    const drawerOpened = !root.querySelector('.ai-run-drawer').hidden;
    root.querySelector('[data-view="toggle-code"]').click();
    const diffNode = root.querySelector('.ai-run-diff');
    diffNode.focus();
    const fireOnDiff = key => diffNode.dispatchEvent(new KeyboardEvent('keydown', {key, bubbles: true, cancelable: true}));
    for (const key of [' ', 'Home', 'End', 'ArrowLeft', 'ArrowRight']) fireOnDiff(key);
    const drawerKeys = {
      drawerOpened,
      indexUnchanged: api.getState().index === indexBeforeDrawer,
      stillOpen: root.querySelector('.ai-run-drawer').hidden === false,
      diffFocused: document.activeElement === root.querySelector('.ai-run-diff')
    };
    fireOnDiff('Escape');
    const drawerClosed = root.querySelector('.ai-run-drawer').hidden && document.activeElement === root.querySelector('.ai-run-steps');
    click('[data-action="review"]');
    const focusAfterReview = document.activeElement?.className || '';
    key('Home');
    key(' ');
    const afterSpacePlay = {playing: api.getState().playing, index: api.getState().index};
    key(' ');
    const afterSpacePause = {playing: api.getState().playing};
    click('[data-action="restart"]');
    const afterRestart = {index: api.getState().index, word: word(), rows: root.querySelectorAll('.ai-run-step').length};
    return {speedPressed, played, paused, afterForward, afterBack, afterKeyRight, afterKeyLeft, afterHome, afterEnd, drawerKeys, drawerClosed, focusAfterReview, afterSpacePlay, afterSpacePause, afterRestart};
  })()`);
  if (interactive.speedPressed !== 'true') problems.push('speed button state');
  if (!interactive.played.playing || interactive.played.index < 1 || interactive.played.toggle !== 'Pause') problems.push('play did not advance');
  if (interactive.paused.playing || interactive.paused.word !== 'Paused') problems.push('pause state mismatch');
  if (interactive.afterForward !== interactive.paused.index + 1 || interactive.afterBack !== interactive.paused.index) problems.push('step buttons mismatch');
  if (interactive.afterKeyRight !== interactive.afterBack + 1 || interactive.afterKeyLeft !== interactive.afterBack) problems.push('arrow shortcuts mismatch');
  if (interactive.afterHome !== 0) problems.push('Home shortcut mismatch');
  if (interactive.afterEnd.index !== 8 || interactive.afterEnd.word !== 'Done' || interactive.afterEnd.summary !== '2 files changed' || interactive.afterEnd.rows !== 8) problems.push('End/done state mismatch');
  if (interactive.afterEnd.kinds.join(',') !== 'Plan,Read,Read,Write,Write,Test,Summarize,Finish') problems.push('done kind labels mismatch');
  if (interactive.afterEnd.reviewHidden) problems.push('Review changes hidden at done');
  if (!interactive.drawerKeys.drawerOpened || !interactive.drawerKeys.indexUnchanged || !interactive.drawerKeys.stillOpen || !interactive.drawerKeys.diffFocused) {
    problems.push('playback shortcuts intercepted drawer/diff keys: ' + JSON.stringify(interactive.drawerKeys));
  }
  if (!interactive.drawerClosed) problems.push('Escape did not close the drawer and return focus');
  if (!interactive.focusAfterReview.includes('ai-run-subtitle')) problems.push('Review changes did not focus the step list');
  if (!interactive.afterSpacePlay.playing) problems.push('Space did not play');
  if (interactive.afterSpacePause.playing) problems.push('Space did not pause');
  if (interactive.afterRestart.index !== 0 || interactive.afterRestart.word !== 'Idle' || interactive.afterRestart.rows !== 0) problems.push('restart mismatch');

  const layouts = [];
  for (const width of [1440, 320]) {
    await session.page('Emulation.setDeviceMetricsOverride', {width, height: width === 320 ? 780 : 900, deviceScaleFactor: 1, mobile: false});
    const layout = await session.evaluate(`(async () => {
      const api = window.__aiWorkflowDemo;
      const root = document.querySelector('.ai-run');
      const now = root.querySelector('.ai-run-now');
      api.player.jumpTo(0);
      await new Promise(resolve => requestAnimationFrame(resolve));
      const idleHeight = Math.round(now.getBoundingClientRect().height * 100) / 100;
      api.player.jumpTo(8);
      await new Promise(resolve => requestAnimationFrame(resolve));
      const doneHeight = Math.round(now.getBoundingClientRect().height * 100) / 100;
      const buttons = [...document.querySelectorAll('button:not([hidden])')];
      const links = [...document.querySelectorAll('.demo-links a, .demo-foot a')];
      return {
        width: window.innerWidth,
        scrollWidth: document.documentElement.scrollWidth,
        rootWidth: Math.round(root.getBoundingClientRect().width),
        nowHeightSpread: Math.round(Math.abs(doneHeight - idleHeight) * 100) / 100,
        minButtonHeight: buttons.length ? Math.min(...buttons.map(button => button.getBoundingClientRect().height)) : 0,
        minLinkHeight: links.length ? Math.min(...links.map(link => link.getBoundingClientRect().height)) : 0,
        scriptVisible: root.querySelector('.ai-run-script')?.getBoundingClientRect().height > 0,
        doneWord: root.querySelector('[data-now="word"]').textContent
      };
    })()`);
    layouts.push(layout);
    if (layout.scrollWidth > layout.width + 1) problems.push(width + ' px horizontal overflow ' + layout.scrollWidth);
    if (layout.minButtonHeight < 44 || layout.minLinkHeight < 44) problems.push(width + ' px control under 44 px');
    if (layout.nowHeightSpread > 1) problems.push(width + ' px Now card height shift ' + layout.nowHeightSpread);
    if (!layout.scriptVisible || layout.doneWord !== 'Done') problems.push(width + ' px layout state mismatch');
  }

  console.log(JSON.stringify({
    ok: problems.length === 0,
    base,
    off: {
      requests: offRequests.length,
      externalRequests: offExternal.length,
      hasView: off.hasView,
      links: off.links.length,
      scripts: off.scripts.length,
      assets: {style: off.styleMeta, script: off.scriptMeta}
    },
    on: {
      requests: onRequests.length,
      externalRequests: onExternal.length,
      demoAssets: demoAssets.length,
      failedRequests: failedOn.length,
      consoleErrors: onConsole.length + onExceptions.length,
      title: on.title,
      word: on.word,
      progress: on.progress
    },
    interactive,
    layouts,
    problems
  }, null, 2));
  if (problems.length) process.exitCode = 1;
} finally {
  await session.close();
}
