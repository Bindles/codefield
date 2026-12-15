// Usage: node tools/ai-run-work-map-check.mjs http://127.0.0.1:8765
// Focused browser check for AW06 work map:
// - files as rounded SVG nodes, reads dashed into the current step, writes
//   solid out, tests as mint badges, current file ring and text label;
// - grouped phone list fallback below 760 px and a visually hidden file list on
//   desktop with the same read/write/test facts;
// - deterministic layout and fixed coordinates; bounded 12-node map with a
//   full hidden/phone list; no horizontal overflow at 320, 759, 760, 1440;
// - 60 fps-style update cost (no long task over 50 ms);
// - 0 external requests, 0 console errors/warnings, 0 exceptions, 0 failed loads.
import {openBrowser} from './lib/browser-session.mjs';

const base = (process.argv[2] || 'http://127.0.0.1:8765').replace(/\/+$/, '');
const baseOrigin = new URL(base).origin;
const session = await openBrowser({url: base + '/app/ai-run.css', settleMs: 150});
const problems = [];

try {
  const setup = await session.evaluate(`(async () => {
    window.__mapErrors = [];
    const originalError = console.error;
    const originalWarn = console.warn;
    console.error = (...args) => window.__mapErrors.push('error: ' + args.join(' '));
    console.warn = (...args) => window.__mapErrors.push('warn: ' + args.join(' '));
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
    const {createDemoFixture} = await import('/app/ai-run-fixture.js');
    window.__mapProbe = {
      mountRunView: viewModule.mountRunView,
      describeWorkMap: viewModule.describeWorkMap,
      WORK_MAP_MAX_NODES: viewModule.WORK_MAP_MAX_NODES,
      createRunModel,
      createDemoFixture
    };
    return {ok: true};
  })()`);
  if (!setup || setup.__error || !setup.ok) throw new Error('probe setup failed: ' + JSON.stringify(setup));

  const demo = await session.evaluate(`(async () => {
    const api = window.__mapProbe;
    const problems = [];
    const check = (ok, message) => { if (!ok) problems.push(message); };
    const frame = () => new Promise(resolve => requestAnimationFrame(() => resolve()));
    const mount = document.querySelector('#mount');
    const view = api.mountRunView(mount, {onAction: () => {}});
    window.__mapView = view;
    const fixture = api.createDemoFixture();
    const model = api.createRunModel();
    model.applyAll(fixture.events);
    const snapshot = model.snapshot();
    const demoState = {
      snapshot,
      title: 'Add a dark-mode toggle',
      label: 'Scripted demo. No model, no external requests, no files changed.',
      index: 8,
      total: 8,
      playing: false,
      speed: 1,
      reducedMotion: false,
      motion: 'step'
    };
    window.__mapDemoState = demoState;
    view.update(demoState);
    await frame();
    const root = view.element;
    const section = root.querySelector('.ai-run-map');
    const figure = root.querySelector('.ai-run-map-figure');
    const svg = root.querySelector('.ai-run-map-svg');
    const list = root.querySelector('.ai-run-map-list');
    const hidden = root.querySelector('.ai-run-map-hidden');
    check(!!section && section.getAttribute('aria-label') === 'Work map', 'map section missing');
    check(root.querySelectorAll('[aria-live]').length === 1, 'map added a live region');
    check(root.querySelector('.ai-run-map-empty')?.hidden === true, 'empty note shown with files');
    check(figure?.hidden === false && svg instanceof SVGElement, 'desktop figure/svg missing');
    check(svg?.getAttribute('viewBox')?.startsWith('0 0 440 '), 'viewBox: ' + svg?.getAttribute('viewBox'));
    check(svg?.querySelectorAll('.ai-run-map-node').length === 4, 'node count: ' + svg?.querySelectorAll('.ai-run-map-node').length);
    const nodePaths = [...svg.querySelectorAll('.ai-run-map-node')].map(node => node.getAttribute('data-path'));
    check(nodePaths.join(',') === 'app/appearance.js,app/field.css,app/index.html,tests/appearance.test.js', 'node order: ' + nodePaths.join(','));
    const current = svg.querySelector('.ai-run-map-node[data-path="app/field.css"]');
    check(current?.getAttribute('data-current') === 'true', 'current file node');
    check(!!current?.querySelector('.ai-run-map-current-ring'), 'current ring missing');
    check(current?.querySelector('.ai-run-map-current-label')?.textContent === 'Current file', 'current text label missing');
    check(svg.querySelector('.ai-run-map-hub-label')?.textContent.startsWith('Now:'), 'hub label: ' + svg.querySelector('.ai-run-map-hub-label')?.textContent);
    const appearance = svg.querySelector('.ai-run-map-node[data-path="app/appearance.js"]');
    check(appearance?.querySelector('.ai-run-map-node-counts')?.textContent === 'Read 1 · Write 1', 'appearance counts');
    const testNode = svg.querySelector('.ai-run-map-node[data-path="tests/appearance.test.js"]');
    check(testNode?.querySelector('.ai-run-map-badge text')?.textContent === '✓ 6 tests passed', 'test badge: ' + testNode?.querySelector('.ai-run-map-badge text')?.textContent);
    const edges = [...svg.querySelectorAll('.ai-run-map-edge')];
    const readEdges = edges.filter(edge => edge.getAttribute('data-edge-kind') === 'read');
    const writeEdges = edges.filter(edge => edge.getAttribute('data-edge-kind') === 'write');
    check(edges.length === 4 && readEdges.length === 2 && writeEdges.length === 2, 'edge counts');
    check(readEdges.every(edge => edge.getAttribute('stroke-dasharray') === '6 4' && edge.classList.contains('ai-run-map-edge--read')), 'read edge style');
    check(writeEdges.every(edge => edge.getAttribute('stroke-dasharray') === 'none' && edge.classList.contains('ai-run-map-edge--write')), 'write edge style');
    check(readEdges.every(edge => Number(edge.getAttribute('y2')) === 52), 'read edges do not point into the hub');
    check(writeEdges.every(edge => Number(edge.getAttribute('y1')) === 52), 'write edges do not point out of the hub');
    const markerIds = [...svg.querySelectorAll('marker')].map(marker => marker.id);
    check(markerIds.length === 2 && edges.every(edge => markerIds.includes((edge.getAttribute('marker-end') || '').replace(/^url\\(#|\\)$/g, ''))), 'arrow markers missing');
    check(root.querySelectorAll('.ai-run-map-arrow').length === 2, 'arrow definitions missing');
    const hiddenItems = [...hidden.querySelectorAll('li')].map(item => item.textContent);
    check(hidden.className.includes('ai-run-sr-only') && hiddenItems.length === 4, 'hidden list count');
    check(hiddenItems.some(line => line.includes('app/appearance.js: 1 read; 1 write; +12 -3.')), 'hidden read/write facts');
    check(hiddenItems.some(line => line.includes('tests/appearance.test.js: tests: 6 passed, 0 failed.')), 'hidden test facts');
    check(hiddenItems.some(line => line.includes('app/field.css: 1 write; +8 -0; current file.')), 'hidden current fact');
    const legend = root.querySelector('.ai-run-map-legend')?.textContent || '';
    check(legend.includes('dashed') && legend.includes('solid') && legend.includes('badge'), 'legend missing');
    check(getComputedStyle(list).display === 'none', 'phone list visible at desktop');
    check(figure.getBoundingClientRect().width > 200, 'map figure too narrow');
    const timelineRect = root.querySelector('.ai-run-timeline').getBoundingClientRect();
    const mapRect = section.getBoundingClientRect();
    check(Math.abs(timelineRect.top - mapRect.top) < 2 && mapRect.left >= timelineRect.right - 1, 'desktop timeline/map not side by side');
    check(root.querySelectorAll('.ai-run-step').length === 8, 'timeline rows changed');

    // Updating with the same state is deterministic and stable.
    const firstSvg = svg.innerHTML;
    view.update(demoState);
    await frame();
    check(svg.innerHTML === firstSvg, 'map markup changed on the same state');
    check(api.describeWorkMap(demoState).nodes.map(node => [node.path, node.x, node.y]).join('|') ===
      api.describeWorkMap(demoState).nodes.map(node => [node.path, node.x, node.y]).join('|'), 'layout not deterministic');

    // Render cost: fixed coordinates, no layout reads, bounded nodes.
    let maxUpdateMs = 0;
    let totalUpdateMs = 0;
    const runs = 40;
    for (let i = 0; i < runs; i++) {
      const started = performance.now();
      view.update(demoState);
      const elapsed = performance.now() - started;
      totalUpdateMs += elapsed;
      if (elapsed > maxUpdateMs) maxUpdateMs = elapsed;
    }
    check(maxUpdateMs < 50, 'update exceeded 50 ms: ' + maxUpdateMs.toFixed(2));

    // Empty state.
    view.update({});
    await frame();
    check(root.querySelector('.ai-run-map-empty')?.hidden === false, 'empty map note missing');
    check(root.querySelector('.ai-run-map-empty')?.textContent === 'No files touched yet.', 'empty map text');
    check(svg.querySelectorAll('.ai-run-map-node').length === 0 && figure.hidden === true, 'empty map still shows nodes');
    check(hidden.hidden === true && list.hidden === true, 'empty map list visibility');
    check(root.querySelectorAll('[aria-live]').length === 1, 'empty map live region');

    // Large run: 15 files, capped map nodes, complete hidden and phone lists, failed test badge.
    const manyFiles = Array.from({length: 15}, (_, index) => ({
      path: 'app/file-' + String(index).padStart(2, '0') + '.js',
      reads: 1,
      writes: index % 2,
      added: index % 2 ? 3 : 0,
      removed: 0,
      actions: index % 2 ? ['read', 'write'] : ['read'],
      tests: index === 11 ? {count: 2, passed: 1, failed: 1, skipped: 0, status: 'fail'} : {count: 0, passed: 0, failed: 0, skipped: 0, status: ''}
    }));
    const manyState = {
      snapshot: {
        run: {title: 'Many files', status: 'done', privacy: 'metadata'},
        currentStep: {id: 's1', title: 'Review files'},
        summary: {currentFile: 'app/file-03.js'},
        fileMap: {files: manyFiles, edges: []},
        steps: [{id: 's1', kind: 'finish', status: 'done', title: 'Review files'}],
        events: []
      },
      title: 'Many files',
      label: '',
      index: 1,
      total: 1,
      playing: false,
      speed: 1,
      reducedMotion: true,
      motion: 'none'
    };
    view.update(manyState);
    await frame();
    check(svg.querySelectorAll('.ai-run-map-node').length === api.WORK_MAP_MAX_NODES, 'cap node count: ' + svg.querySelectorAll('.ai-run-map-node').length);
    const more = root.querySelector('.ai-run-map-more');
    check(more?.hidden === false && more.textContent.includes('Showing 12 of 15 files'), 'more-files note: ' + more?.textContent);
    check(hidden.querySelectorAll('li').length === 15, 'hidden list does not include all files');
    check(svg.querySelectorAll('.ai-run-map-badge--failed').length === 1, 'failed test badge missing');
    check(svg.querySelector('.ai-run-map-node[data-path="app/file-02.js"] .ai-run-map-current-label') === null, 'wrong current node');
    check(svg.querySelector('.ai-run-map-node[data-path="app/file-03.js"] .ai-run-map-current-label') !== null, 'current node missing in cap');
    const deterministic = api.describeWorkMap(manyState);
    check(JSON.stringify(api.describeWorkMap(manyState)) === JSON.stringify(deterministic), 'large layout not deterministic');
    window.__mapManyState = manyState;

    view.update(demoState);
    await frame();
    return {
      problems,
      nodePaths,
      edges: {read: readEdges.length, write: writeEdges.length},
      hiddenItems: hiddenItems.length,
      renderTiming: {runs, maxUpdateMs: Math.round(maxUpdateMs * 100) / 100, avgUpdateMs: Math.round((totalUpdateMs / runs) * 100) / 100}
    };
  })()`);
  if (!demo || demo.__error || demo.problems.length) throw new Error('demo probe: ' + JSON.stringify(demo && (demo.__error || demo.problems) || 'no result'));
  problems.push(...demo.problems);

  const widths = [];
  for (const width of [1440, 760, 759, 320]) {
    await session.page('Emulation.setDeviceMetricsOverride', {width, height: width <= 760 ? 800 : 900, deviceScaleFactor: 1, mobile: false});
    const probe = await session.evaluate(`(async () => {
      await new Promise(resolve => requestAnimationFrame(() => resolve()));
      const view = window.__mapView;
      const root = view.element;
      const figure = root.querySelector('.ai-run-map-figure');
      const list = root.querySelector('.ai-run-map-list');
      const section = root.querySelector('.ai-run-map');
      const rect = root.getBoundingClientRect();
      const figureStyle = getComputedStyle(figure);
      const listStyle = getComputedStyle(list);
      const groups = [...list.querySelectorAll('.ai-run-map-group')].map(group => ({
        key: group.dataset.group,
        title: group.querySelector('.ai-run-map-group-title')?.textContent || '',
        items: group.querySelectorAll('.ai-run-map-group-item').length
      }));
      const buttons = [...root.querySelectorAll('button')].filter(button => button.getClientRects().length > 0);
      return {
        width: window.innerWidth,
        scrollWidth: document.documentElement.scrollWidth,
        rootRight: Math.round(rect.right * 100) / 100,
        sectionRight: Math.round(section.getBoundingClientRect().right * 100) / 100,
        figureDisplay: figureStyle.display,
        listDisplay: listStyle.display,
        groups,
        groupText: list.textContent,
        hiddenText: root.querySelector('.ai-run-map-hidden')?.textContent || '',
        liveRegions: root.querySelectorAll('[aria-live]').length,
        minButtonHeight: buttons.length ? Math.min(...buttons.map(button => button.getBoundingClientRect().height)) : 0,
        figureWidth: Math.round(figure.getBoundingClientRect().width)
      };
    })()`);
    if (probe.__error) throw new Error(probe.__error);
    widths.push(probe);
    if (probe.scrollWidth > probe.width + 1 || probe.rootRight > probe.width + 1 || probe.sectionRight > probe.width + 1) {
      problems.push(width + ' px horizontal overflow ' + JSON.stringify({scroll: probe.scrollWidth, root: probe.rootRight, section: probe.sectionRight}));
    }
    if (probe.liveRegions !== 1) problems.push(width + ' px live regions ' + probe.liveRegions);
    if (width < 760) {
      if (probe.figureDisplay !== 'none') problems.push(width + ' px figure visible below 760');
      if (probe.listDisplay === 'none') problems.push(width + ' px phone list hidden below 760');
      if (probe.groups.map(group => group.key).join(',') !== 'read,written,tested') problems.push(width + ' px group order ' + probe.groups.map(group => group.key).join(','));
      if (probe.groups.map(group => group.items).join(',') !== '2,2,1') problems.push(width + ' px group counts ' + probe.groups.map(group => group.items).join(','));
      if (!probe.groupText.includes('Current file') || !probe.groupText.includes('6 tests passed')) problems.push(width + ' px phone list facts missing');
      if (!probe.hiddenText.includes('appearance.js')) problems.push(width + ' px hidden list missing at narrow width');
    } else {
      if (probe.figureDisplay === 'none') problems.push(width + ' px figure hidden at ' + width);
      if (probe.listDisplay !== 'none') problems.push(width + ' px phone list visible at ' + width);
      if (width === 760 && probe.figureWidth <= 200) problems.push('760 px figure too narrow');
    }
    if (width === 320 && probe.minButtonHeight < 44) problems.push('320 px control under 44 px');
  }

  await session.page('Emulation.setDeviceMetricsOverride', {width: 320, height: 800, deviceScaleFactor: 1, mobile: false});
  const manyNarrow = await session.evaluate(`(async () => {
    window.__mapView.update(window.__mapManyState);
    await new Promise(resolve => requestAnimationFrame(() => resolve()));
    const root = window.__mapView.element;
    const list = root.querySelector('.ai-run-map-list');
    const figure = root.querySelector('.ai-run-map-figure');
    const rect = root.getBoundingClientRect();
    return {
      scrollWidth: document.documentElement.scrollWidth,
      rootRight: Math.round(rect.right * 100) / 100,
      figureDisplay: getComputedStyle(figure).display,
      listItems: list.querySelectorAll('.ai-run-map-group-item').length,
      moreHidden: root.querySelector('.ai-run-map-more')?.hidden === false,
      hiddenCount: root.querySelectorAll('.ai-run-map-hidden li').length,
      listText: list.textContent
    };
  })()`);
  if (manyNarrow.__error) throw new Error(manyNarrow.__error);
  if (manyNarrow.scrollWidth > 321 || manyNarrow.rootRight > 321) problems.push('320 px capped map overflow');
  if (manyNarrow.figureDisplay !== 'none' || manyNarrow.listItems !== 23) problems.push('320 px capped map list mismatch ' + JSON.stringify(manyNarrow));
  if (!manyNarrow.moreHidden || manyNarrow.hiddenCount !== 15) problems.push('320 px capped map facts missing');
  if (!manyNarrow.listText.includes('✗ 1 failed')) problems.push('320 px failed test badge missing');

  const pageErrors = await session.evaluate('window.__mapErrors || []');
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
    demo,
    widths: widths.map(item => ({
      width: item.width, figureDisplay: item.figureDisplay, listDisplay: item.listDisplay,
      groups: item.groups, scrollWidth: item.scrollWidth, minButtonHeight: item.minButtonHeight
    })),
    manyNarrow,
    problems
  }, null, 2));
  if (problems.length) process.exitCode = 1;
} finally {
  await session.close();
}
