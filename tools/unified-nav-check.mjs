/**
 * Focused browser check for the unified shell and grouped workspace menu.
 * Usage: node tools/unified-nav-check.mjs http://127.0.0.1:8765
 *
 * Checks the shared header, rail, grouped More menu, search, current-page
 * state and Scene Lab integration at desktop and phone widths.
 */
import {spawn} from 'node:child_process';
import {existsSync} from 'node:fs';
import {mkdtemp, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

const base = (process.argv[2] || process.env.CODEFIELD_URL || 'http://127.0.0.1:8765').replace(/\/$/, '');
const candidates = [
  process.env.CODECHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
].filter(Boolean);
const browserPath = candidates.find(path => existsSync(path));
if (!browserPath) {
  console.error('No Chrome or Edge found. Set CODECHROME_PATH.');
  process.exit(2);
}

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const profile = await mkdtemp(join(tmpdir(), 'cf-unified-nav-'));
const port = 9600 + Math.floor(Math.random() * 90);
const child = spawn(browserPath, [
  '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
  '--disable-extensions', '--mute-audio', '--hide-scrollbars',
  `--user-data-dir=${profile}`, `--remote-debugging-port=${port}`, 'about:blank'
], {stdio: 'ignore'});

let version;
for (let attempt = 0; attempt < 80 && !version; attempt += 1) {
  try { version = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json(); } catch { await sleep(200); }
}
if (!version) {
  child.kill();
  await rm(profile, {recursive: true, force: true}).catch(() => {});
  console.error('Browser did not start.');
  process.exit(2);
}

const socket = new WebSocket(version.webSocketDebuggerUrl);
await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
let id = 0;
const pending = new Map();
const errors = [];
const requests = [];
socket.onmessage = event => {
  const message = JSON.parse(event.data);
  if (message.id && pending.has(message.id)) {
    const item = pending.get(message.id);
    pending.delete(message.id);
    if (message.error) item.reject(Error(message.error.message));
    else item.resolve(message.result);
    return;
  }
  if (message.method === 'Runtime.exceptionThrown') {
    const details = message.params.exceptionDetails;
    errors.push(details.exception?.description || details.text || 'Runtime exception');
  }
  if (message.method === 'Runtime.consoleAPICalled' && message.params.type === 'error') {
    errors.push(message.params.args.map(arg => arg.value ?? arg.description ?? '').join(' '));
  }
  if (message.method === 'Network.requestWillBeSent') requests.push(message.params.request?.url || '');
};
const send = (method, params = {}, sessionId) => new Promise((resolve, reject) => {
  const messageId = ++id;
  pending.set(messageId, {resolve, reject});
  socket.send(JSON.stringify({id: messageId, method, params, sessionId}));
});
const {targetId} = await send('Target.createTarget', {url: 'about:blank'});
const {sessionId} = await send('Target.attachToTarget', {targetId, flatten: true});
const page = (method, params = {}) => send(method, params, sessionId);
const evaluate = async expression => {
  const result = await page('Runtime.evaluate', {expression, awaitPromise: true, returnByValue: true});
  if (result.exceptionDetails) throw Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
  return result.result?.value;
};
const waitFor = async (expression, timeout = 12000) => {
  const started = Date.now();
  while (Date.now() - started < timeout) {
    if (await evaluate(expression)) return true;
    await sleep(120);
  }
  return false;
};
const rect = async selector => evaluate(`(() => {
  const element = document.querySelector(${JSON.stringify(selector)});
  if (!element) return null;
  const box = element.getBoundingClientRect();
  return {x: box.x, y: box.y, w: box.width, h: box.height};
})()`);
const realClick = async selector => {
  const box = await rect(selector);
  if (!box || !box.w || !box.h) throw Error(`Missing clickable element: ${selector}`);
  const x = box.x + box.w / 2;
  const y = box.y + box.h / 2;
  await page('Input.dispatchMouseEvent', {type: 'mouseMoved', x, y});
  await page('Input.dispatchMouseEvent', {type: 'mousePressed', x, y, button: 'left', clickCount: 1});
  await page('Input.dispatchMouseEvent', {type: 'mouseReleased', x, y, button: 'left', clickCount: 1});
};

await page('Page.enable');
await page('Runtime.enable');
await page('Network.enable');
await page('Network.setCacheDisabled', {cacheDisabled: true});
await page('Emulation.setEmulatedMedia', {features: [{name: 'prefers-reduced-motion', value: 'no-preference'}]});

const failures = [];
const checks = [];
const check = (name, ok, detail = '') => {
  checks.push({name, ok: Boolean(ok), detail});
  if (!ok) failures.push({name, detail});
};

const viewports = [
  {label: '1440', width: 1440, height: 900, mobile: false},
  {label: '768', width: 768, height: 900, mobile: false},
  {label: '390', width: 390, height: 844, mobile: true}
];
const routes = [
  {path: 'index.html', label: 'Playground', current: 'Playground', kind: 'primary'},
  {path: 'learn.html', label: 'Learn', current: 'Learn', kind: 'primary'},
  {path: 'problems-v2.html?mode=problem', label: 'Practice', current: 'Practice', kind: 'primary'},
  {path: 'book-studio.html', label: 'Books', current: 'Books', kind: 'more'},
  {path: 'projects.html', label: 'Files', current: 'Files', kind: 'more'},
  {path: 'language-reference.html', label: 'Language reference', current: 'Language reference', kind: 'more'},
  {path: 'scene-lab.html', label: 'Scene Lab', current: 'Scene Lab', kind: 'primary', h1: 'Scene Lab'},
  {path: 'scene-project.html', label: 'Scene Project', current: 'Scene project', kind: 'more', h1: 'Scene Project'},
  {path: 'program-board.html', label: 'Program Board', current: 'Program Board', kind: 'more'}
];

for (const viewport of viewports) {
  await page('Emulation.setDeviceMetricsOverride', {
    width: viewport.width, height: viewport.height, deviceScaleFactor: 1, mobile: viewport.mobile
  });
  for (const route of routes) {
    errors.length = 0;
    requests.length = 0;
    await page('Page.navigate', {url: `${base}/app/${route.path}`});
    await waitFor('document.readyState === "complete"', 15000);
    const ready = await waitFor('!!document.querySelector("body > header.unified-header")', 12000);
    check(`${viewport.label}px ${route.label}: unified header mounts`, ready);
    if (!ready) continue;
    const navReady = await waitFor('document.querySelectorAll(".unified-links a[data-nav-primary]").length === 6 && !!document.querySelector(".workspace-switch")', 15000);
    check(`${viewport.label}px ${route.label}: unified nav initializes`, navReady);
    if (!navReady) continue;
    await sleep(150);

    const shell = await evaluate(`(() => {
      const header = document.querySelector('body > header.unified-header');
      const links = [...document.querySelectorAll('.unified-links a[data-nav-primary]')];
      const current = document.querySelector('.unified-nav [aria-current="page"]');
      const summary = document.querySelector('.unified-more > summary');
      const h1 = document.querySelector('h1');
      const skip = document.querySelector('.skip-link');
      const skipBox = skip?.getBoundingClientRect();
      const headerBox = header?.getBoundingClientRect();
      return {
        brand: header?.querySelector('.brand')?.textContent.trim() || '',
        links: links.map(link => link.textContent.trim()),
        current: current?.textContent.trim() || '',
        currentVisible: current ? current.getClientRects().length > 0 : false,
        summaryCurrent: summary?.classList.contains('is-current') || false,
        hasMore: Boolean(summary),
        hasSwitch: Boolean(document.querySelector('.workspace-switch')),
        hasSkip: Boolean(skip),
        skipOffscreen: skipBox ? skipBox.bottom <= 0 || skipBox.right <= 0 : false,
        skipBox: skipBox ? {top: skipBox.top, bottom: skipBox.bottom, left: skipBox.left, right: skipBox.right} : null,
        headerTop: headerBox?.top ?? 0,
        headerBottom: headerBox?.bottom ?? 0,
        headerHeight: Math.round(headerBox?.height ?? 0),
        verticalOverflow: document.documentElement.scrollHeight - innerHeight,
        hasLauncher: Boolean(document.querySelector('#cf-term-launch')),
        h1: h1?.textContent.trim() || '',
        styleSheets: [...document.styleSheets].map(sheet => sheet.href || '').filter(Boolean),
        panelsVisible: [...document.querySelectorAll('.panel')].map(panel => {
          const box = panel.getBoundingClientRect();
          const style = getComputedStyle(panel);
          return box.width > 0 && box.height > 0 && style.display !== 'none' && style.visibility !== 'hidden';
        }),
        overflow: document.documentElement.scrollWidth - innerWidth
      };
    })()`);
    check(`${viewport.label}px ${route.label}: brand and six primary groups`, shell.brand.includes('Codefield') && shell.links.length === 6, JSON.stringify(shell.links));
    check(`${viewport.label}px ${route.label}: More, rail switch and skip link exist`, shell.hasMore && shell.hasSwitch && shell.hasSkip, JSON.stringify({more: shell.hasMore, rail: shell.hasSwitch, skip: shell.hasSkip}));
    check(`${viewport.label}px ${route.label}: current page is marked`, shell.current === route.current, JSON.stringify({expected: route.current, actual: shell.current}));
    const summaryShouldBeCurrent = route.kind === 'more' || !shell.currentVisible;
    check(`${viewport.label}px ${route.label}: More current state follows hidden page`, shell.summaryCurrent === summaryShouldBeCurrent, JSON.stringify({expected: summaryShouldBeCurrent, actual: shell.summaryCurrent}));
    check(`${viewport.label}px ${route.label}: no page overflow`, shell.overflow <= 1, String(shell.overflow));
    check(`${viewport.label}px ${route.label}: skip link stays off-screen until focused`, shell.skipOffscreen, JSON.stringify(shell.skipBox));
    check(`${viewport.label}px ${route.label}: header starts at the top`, shell.headerTop <= 1, String(shell.headerTop));
    if (route.path.startsWith('scene-') || route.path === 'program-board.html') {
      const sharedSheets = [...new Set([...requests, ...shell.styleSheets])]
        .filter(url => /\/(?:signature|lyra)\.css(?:\?|$)/.test(url));
      check(`${viewport.label}px ${route.label}: shared signature and lyra CSS are not requested`, sharedSheets.length === 0, sharedSheets.join(', '));
      check(`${viewport.label}px ${route.label}: header keeps its 56px row`, shell.headerHeight === 56, String(shell.headerHeight));
    }
    if (route.path.startsWith('scene-')) {
      check(`${viewport.label}px ${route.label}: all scene panels are visible`, shell.panelsVisible.length >= 5 && shell.panelsVisible.every(Boolean), JSON.stringify(shell.panelsVisible));
    }
    if (route.path.startsWith('scene-') && viewport.width >= 1000) {
      check(`${viewport.label}px ${route.label}: no vertical overflow`, shell.verticalOverflow <= 1, String(shell.verticalOverflow));
      check(`${viewport.label}px ${route.label}: no terminal launcher over the scene panels`, !shell.hasLauncher);
    }
    if (route.h1) check(`${viewport.label}px ${route.label}: h1 is present`, shell.h1 === route.h1, JSON.stringify(shell.h1));

    await realClick('.unified-more > summary');
    const opened = await waitFor('document.querySelector(".unified-more")?.open === true && !!document.querySelector(".unified-more-section")', 12000);
    check(`${viewport.label}px ${route.label}: first More click opens the grouped menu`, opened);
    if (!opened) {
      check(`${viewport.label}px ${route.label}: no runtime errors`, errors.length === 0, errors.join(' | '));
      continue;
    }
    await sleep(250);

    const menu = await evaluate(`(() => {
      const more = document.querySelector('.unified-more');
      const box = more.querySelector(':scope > div')?.getBoundingClientRect();
      const headings = [...more.querySelectorAll('.unified-more-heading')].map(node => node.textContent.trim());
      const sections = [...more.querySelectorAll('.unified-more-section')].map(node => node.dataset.navSection);
      const links = [...more.querySelectorAll('a')].map(node => node.textContent.trim());
      const search = more.querySelector('.workspace-search');
      return {
        box: box ? {left: box.left, right: box.right, top: box.top, bottom: box.bottom, width: box.width} : null,
        headings, sections, links,
        hasSearch: Boolean(search),
        overflow: document.documentElement.scrollWidth - innerWidth
      };
    })()`);
    check(`${viewport.label}px ${route.label}: grouped headings and four destination sections`, ['Workspaces', 'Learn', 'Practice', 'Build', 'Reference'].every(name => menu.headings.includes(name)) && JSON.stringify(menu.sections) === JSON.stringify(['learn', 'practice', 'build', 'reference']), JSON.stringify(menu.headings));
    for (const name of ['Scene project', 'Ruby Trail', 'Problem Maker', 'Algorithm Studio', 'Delivery board', 'Offline playground']) {
      check(`${viewport.label}px ${route.label}: menu has ${name}`, menu.links.includes(name));
    }
    check(`${viewport.label}px ${route.label}: menu fits inside the viewport`, Boolean(menu.box) && menu.box.left >= -1 && menu.box.right <= viewport.width + 1 && menu.box.width >= 190, JSON.stringify(menu.box));
    if (route.path.startsWith('scene-') || route.path === 'program-board.html') {
      check(`${viewport.label}px ${route.label}: menu opens below the header`, Boolean(menu.box) && menu.box.top >= shell.headerBottom - 1, JSON.stringify({menuTop: menu.box?.top, headerBottom: shell.headerBottom}));
    }
    check(`${viewport.label}px ${route.label}: menu search exists`, menu.hasSearch);

    const searched = await evaluate(`(async () => {
      const more = document.querySelector('.unified-more');
      const search = more.querySelector('.workspace-search');
      const set = value => {
        search.value = value;
        search.dispatchEvent(new Event('input', {bubbles: true}));
      };
      set('scene');
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      const sceneLink = [...more.querySelectorAll('.unified-more-section a')].find(node => node.textContent.trim() === 'Scene project');
      const build = more.querySelector('.unified-more-section[data-nav-section="build"]');
      const learn = more.querySelector('.unified-more-section[data-nav-section="learn"]');
      const workspaces = more.querySelector('.unified-more-workspaces');
      const first = {
        sceneVisible: Boolean(sceneLink) && !sceneLink.classList.contains('is-filtered-out') && !sceneLink.closest('.is-empty'),
        buildShown: Boolean(build) && !build.classList.contains('is-empty'),
        learnHidden: Boolean(learn) && learn.classList.contains('is-empty'),
        workspacesHidden: Boolean(workspaces) && workspaces.classList.contains('is-empty'),
        bugHuntFiltered: [...learn.querySelectorAll('a')].find(node => node.textContent.trim() === 'Bug Hunt')?.classList.contains('is-filtered-out') === true
      };
      set('no-such-workspace-xyz');
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      const empty = more.querySelector('.workspace-search-empty');
      const none = {emptyShown: Boolean(empty) && !empty.hidden, allSectionsHidden: [...more.querySelectorAll('.unified-more-section')].every(node => node.classList.contains('is-empty'))};
      set('');
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      return {
        first, none,
        restored: [...more.querySelectorAll('.unified-more-section')].every(node => !node.classList.contains('is-empty')),
        searchValue: search.value
      };
    })()`);
    check(`${viewport.label}px ${route.label}: search keeps matching section and hides empty ones`, searched.first.sceneVisible && searched.first.buildShown && searched.first.learnHidden && searched.first.workspacesHidden && searched.first.bugHuntFiltered, JSON.stringify(searched.first));
    check(`${viewport.label}px ${route.label}: empty search shows status and hides sections`, searched.none.emptyShown && searched.none.allSectionsHidden, JSON.stringify(searched.none));
    check(`${viewport.label}px ${route.label}: clearing search restores every section`, searched.restored && searched.searchValue === '', JSON.stringify(searched));
    check(`${viewport.label}px ${route.label}: no runtime errors`, errors.length === 0, errors.join(' | '));

    await realClick('.unified-more > summary');
    await sleep(120);
  }
}

socket.close();
child.kill();
await rm(profile, {recursive: true, force: true}).catch(() => {});
console.log(JSON.stringify({
  ok: failures.length === 0,
  summary: {total: checks.length, passed: checks.length - failures.length, failed: failures.length},
  failures,
  checks
}, null, 2));
process.exit(failures.length ? 1 : 0);
