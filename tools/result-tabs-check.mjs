/**
 * Focused browser check for the six equal Practice result tabs.
 * Usage: node tools/result-tabs-check.mjs http://127.0.0.1:8765
 * Requires the dev server and Microsoft Edge or Google Chrome.
 */
import {spawn} from 'node:child_process';
import {existsSync} from 'node:fs';
import {mkdtemp, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

const base = (process.argv[2] || process.env.CODEFIELD_URL || 'http://127.0.0.1:8765').replace(/\/$/, '');
const widths = [1440, 1024, 780, 390, 320];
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
const profile = await mkdtemp(join(tmpdir(), 'cf-result-tabs-'));
const port = 9800 + Math.floor(Math.random() * 90);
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
socket.onmessage = event => {
  const message = JSON.parse(event.data);
  if (message.id && pending.has(message.id)) {
    const item = pending.get(message.id);
    pending.delete(message.id);
    if (message.error) item.reject(Error(message.error.message));
    else item.resolve(message.result);
  }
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
const waitFor = async (expression, timeout = 15000) => {
  const started = Date.now();
  while (Date.now() - started < timeout) {
    if (await evaluate(expression)) return;
    await sleep(120);
  }
  throw Error(`Timed out waiting for ${expression}`);
};

await page('Page.enable');
await page('Runtime.enable');
await page('Emulation.setDeviceMetricsOverride', {width: 1440, height: 900, deviceScaleFactor: 1, mobile: false});
const practiceUrl = `${base}/app/problems-v2.html?mode=problem&p=two-sum`;
await page('Page.navigate', {url: practiceUrl});
try {
  await waitFor(`document.querySelectorAll('.practice-result-links button').length === 6`, 20000);
} catch {
  await page('Page.navigate', {url: `${practiceUrl}&retry=${Date.now()}`});
  await waitFor(`document.querySelectorAll('.practice-result-links button').length === 6`, 25000);
}
try {
  await waitFor(`(document.querySelector('.practice-result-links')?.getBoundingClientRect().width || 0) > 150`, 20000);
} catch {
  const debug = await evaluate(`(() => {
    const links = document.querySelector('.practice-result-links');
    const rail = document.querySelector('.practice-result-rail');
    const dock = document.querySelector('.practice-dock');
    const box = el => el ? {w: Math.round(el.getBoundingClientRect().width), cls: el.className, parent: el.parentElement?.className} : null;
    const displayRules = [];
    for (const sheet of document.styleSheets) {
      try {
        for (const rule of sheet.cssRules) {
          if (!rule.style?.display || !rule.selectorText) continue;
          let matches = false;
          try { matches = links.matches(rule.selectorText); } catch {}
          if (matches) displayRules.push({href: sheet.href, selector: rule.selectorText, display: rule.style.display, priority: rule.style.getPropertyPriority('display')});
        }
      } catch {}
    }
    return {links: box(links), rail: box(rail), dock: box(dock), body: document.body.className, count: document.querySelectorAll('.practice-result-links').length, inline: links.getAttribute('style'), displayRules: displayRules.slice(-8)};
  })()`);
  throw Error(`Result links are not in a wide rail: ${JSON.stringify(debug)}`);
}

const failures = [];
const check = (ok, label, detail) => {
  if (!ok) failures.push({label, detail});
  console.log(`${ok ? '✔' : '✖'} ${label}${detail ? ` · ${detail}` : ''}`);
};

for (const width of widths) {
  const height = width <= 390 ? 844 : width === 780 ? 800 : 900;
  await page('Emulation.setDeviceMetricsOverride', {width, height, deviceScaleFactor: 1, mobile: width <= 430});
  await sleep(450);
  const data = await evaluate(`(() => {
    const links = document.querySelector('.practice-result-links');
    const buttons = [...links.querySelectorAll('button')];
    const boxes = buttons.map(button => {
      const r = button.getBoundingClientRect();
      return {text: button.textContent, w: Math.round(r.width * 10) / 10, h: Math.round(r.height * 10) / 10,
        sw: button.scrollWidth, cw: button.clientWidth, sh: button.scrollHeight, ch: button.clientHeight};
    });
    const cs = getComputedStyle(links);
    return {
      count: buttons.length,
      display: cs.display,
      columns: cs.gridTemplateColumns,
      buttons: boxes,
      linksWidth: Math.round(links.getBoundingClientRect().width * 10) / 10,
      linksScrollWidth: links.scrollWidth,
      linksClientWidth: links.clientWidth,
            pageOverflow: document.documentElement.scrollWidth - innerWidth
    };
  })()`);
  const switching = await evaluate(`(async () => {
    const full = document.querySelector('.practice-result-links button[data-pane="full"]');
    const pane = document.querySelector('.practice-full-output');
    full.click();
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    return {selected: full.getAttribute('aria-selected'), hidden: pane.hidden};
  })()`);
  check(switching.selected === 'true' && switching.hidden === false, `${width}px: Full tab opens its pane`, JSON.stringify(switching));

  const widthsPx = data.buttons.map(button => button.w);
  const heightsPx = data.buttons.map(button => button.h);
  const equalWidths = Math.max(...widthsPx) - Math.min(...widthsPx) <= 1;
  const equalHeights = Math.max(...heightsPx) - Math.min(...heightsPx) <= 1;
  const noTextClip = data.buttons.every(button => button.sw <= button.cw + 1 && button.sh <= button.ch + 1);
  const noRailOverflow = data.linksScrollWidth <= data.linksClientWidth + 1;
  const tracks = data.columns.split(/\s+/).filter(Boolean).map(parseFloat);
  // Six equal tabs sit in one six-column row, or wrap to equal columns (3x2 or
  // 2x3) when the result rail is narrower than one row of labels.
  const grid = data.display === 'grid' && [2, 3, 6].includes(tracks.length) && Math.max(...tracks) - Math.min(...tracks) <= 1;
  check(data.count === 6, `${width}px: six visible result buttons`, `count ${data.count}`);
  check(data.display === 'grid' && grid, `${width}px: computed equal-column tab grid`, `${data.display} / ${data.columns}`);
  check(equalWidths, `${width}px: equal button widths`, widthsPx.join(', '));
  check(equalHeights, `${width}px: equal button heights`, heightsPx.join(', '));
  check(noRailOverflow, `${width}px: six tabs fit the rail`, `${data.linksScrollWidth} <= ${data.linksClientWidth}`);
  check(noTextClip, `${width}px: no clipped label`, data.buttons.map(button => `${button.text}:${button.sw}/${button.cw},${button.sh}/${button.ch}`).join(' | '));
  check(data.pageOverflow <= 0, `${width}px: no page overflow`, String(data.pageOverflow));
}

socket.close();
child.kill();
await rm(profile, {recursive: true, force: true}).catch(() => {});
if (failures.length) {
  console.error(`\n${failures.length} result-tab check(s) failed.`);
  process.exit(1);
}
console.log(`\nAll result-tab checks passed at ${widths.join(', ')} px.`);
