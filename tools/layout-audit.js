// Layout audit: measures the three core routes at many viewport sizes.
//
// Every claim about a "stuck" page, a clipped panel or a split layout is
// checked here against a real headless browser at the size in question, so a
// layout regression shows up as a named failure with the numbers that caused
// it. Run: node tools/layout-audit.js [baseUrl] [--widths=1440x900,...]
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const base = (process.argv[2] || process.env.CODEFIELD_URL || 'http://127.0.0.1:8765').replace(/\/$/, '');
const widthArg = process.argv.find(a => a.startsWith('--widths='));
const sizes = (widthArg ? widthArg.slice(9).split(',') : [
  '1512x950', '1440x900', '1366x768', '1280x720',
  '1200x800', '1199x800', '1140x800', '1050x800', '1024x768', '900x800',
  '821x1180', '820x1180', '768x1024', '761x900',
  '700x800', '430x932', '390x844'
]).map(pair => pair.split('x').map(Number));
const routeFilter = process.argv.find(a => a.startsWith('--routes='))?.slice(9).split(',');

const browsers = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/usr/bin/google-chrome'];
const browser = browsers.find(p => existsSync(p));
if (!browser) { console.error('No browser found'); process.exit(2); }

const sleep = ms => new Promise(r => setTimeout(r, ms));
const profile = await mkdtemp(join(tmpdir(), 'cf-layout-'));
const port = 9800 + Math.floor(Math.random() * 150);
const child = spawn(browser, ['--headless=new', '--disable-gpu', '--no-first-run', '--mute-audio', `--user-data-dir=${profile}`, `--remote-debugging-port=${port}`, 'about:blank'], { stdio: 'ignore' });
let version;
for (let i = 0; i < 80 && !version; i += 1) {
  try { version = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json(); } catch { await sleep(200); }
}
if (!version) { console.error('Browser did not start'); child.kill(); process.exit(2); }
const ws = new WebSocket(version.webSocketDebuggerUrl);
await new Promise(r => { ws.onopen = r; });
let id = 0; const pending = new Map(); const events = [];
ws.onmessage = e => {
  const m = JSON.parse(e.data);
  if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.reject(Error(m.error.message)) : p.resolve(m.result); }
  else if (m.method) events.push(m);
};
const send = (method, params = {}, sessionId) => new Promise((resolve, reject) => { const i = ++id; pending.set(i, { resolve, reject }); ws.send(JSON.stringify({ id: i, method, params, sessionId })); });
const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
const page = (m, p = {}) => send(m, p, sessionId);
await page('Page.enable'); await page('Runtime.enable'); await page('Network.enable'); await page('Log.enable');
await page('Network.setCacheDisabled', { cacheDisabled: true });
const ev = async expression => {
  const r = await page('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) return { __error: r.exceptionDetails.exception?.description || r.exceptionDetails.text };
  return r.result?.value;
};
const consoleErrors = () => [...new Set(events
  .filter(e => e.method === 'Runtime.exceptionThrown' || (e.method === 'Log.entryAdded' && e.params?.entry?.level === 'error'))
  .map(e => e.params?.exceptionDetails?.exception?.description || e.params?.entry?.text))];

// What counts as the working surface for each route. Anything that clips its
// own content with no scrollbar, or overlaps a sibling, is reported.
const routes = [
  {
    id: 'playground',
    url: '/app/index.html',
    ready: '.workspace',
    key: '#editor',
    boxes: ['.workspace', '.editor-area', '.code-map', '.editor-panel', '#editor', '.code-editor', '.execution-rail', '.live-preview', '.output-panel', '.compact-runner', '.method-rail', '.insights-panel'],
    scrollables: ['.live-preview-body', '.compact-runner-output', '.method-dock', '.insights-body', '.code-input']
  },
  {
    id: 'practice',
    url: '/app/problems-v2.html?p=two-sum',
    ready: '.practice-shell',
    key: '#practice-editor',
    boxes: ['.practice-shell', '.problem-main', '.problem-head', '.problem-grid', '.statement', '.statement-body', '#briefing', '.briefing', '.workbench', '.practice-display', '.practice-pad-column', '#practice-editor', '.practice-result-rail', '.practice-result-rail .practice-result-pane:not([hidden])'],
    scrollables: ['.statement', '.practice-result-rail', '.practice-result-pane:not([hidden])', '.code-input'],
    noStart: true
  },
  {
    id: 'leetcode',
    url: '/app/problems-v2.html',
    ready: '.practice-shell',
    key: '.briefing',
    boxes: ['.practice-shell', '.problem-main', '.problem-head', '.briefing', '.briefing-card', '.practice-quick', '.problem-list-panel', '.brain-nudge'],
    scrollables: ['.problem-list-panel', '.briefing'],
    noStart: true
  },
  {
    id: 'learn',
    url: '/app/learn.html?lesson=arrays-loops&language=javascript',
    ready: '.learn-shell',
    key: '.learn-workbench .code-editor',
    boxes: ['.learn-shell', '.lesson-pane', '.lesson-main', '.learn-workbench', '.workbench-scroll', '.checkpoint', '.learn-workbench .code-editor'],
    scrollables: ['.lesson-main', '.workbench-scroll', '.code-input']
  }
].filter(r => !routeFilter || routeFilter.includes(r.id));

const results = [];
const check = (name, ok, detail = '') => { results.push({ name, ok: Boolean(ok), detail: String(detail).slice(0, 900) }); };

function sizeOf(r) { return r ? [Math.round(r.width), Math.round(r.height)] : null; }

const probe = (route) => ev(`(() => {
  for (const a of document.getAnimations()) { try { a.finish(); } catch { try { a.cancel(); } catch {} } }
  const visible = el => { if (!el) return false; const c = getComputedStyle(el); const r = el.getBoundingClientRect(); return c.display !== 'none' && c.visibility !== 'hidden' && r.width > 1 && r.height > 1; };
  const info = el => { if (!el) return null; const c = getComputedStyle(el); const r = el.getBoundingClientRect(); return {
    box: [Math.round(r.width), Math.round(r.height), Math.round(r.top), Math.round(r.left)],
    shown: visible(el), scroll: [el.scrollHeight, el.clientHeight, el.scrollWidth, el.clientWidth],
    overflow: c.overflow, minH: c.minHeight, maxH: c.maxHeight, display: c.display, pos: c.position
  }; };
  const sels = ${JSON.stringify(route.boxes)};
  const boxes = {};
  for (const s of sels) boxes[s] = info(document.querySelector(s));
  const scrolls = {};
  for (const s of ${JSON.stringify(route.scrollables)}) scrolls[s] = info(document.querySelector(s));
  const key = document.querySelector(${JSON.stringify(route.key)});
  const keyRect = key ? key.getBoundingClientRect() : null;
  const cover = keyRect && keyRect.width > 2 && keyRect.height > 2
    ? (() => { const x = Math.min(innerWidth - 2, Math.max(2, keyRect.left + keyRect.width / 2)); const y = Math.min(innerHeight - 2, Math.max(2, keyRect.top + keyRect.height / 2)); const hit = document.elementFromPoint(x, y); return hit ? (hit.closest(${JSON.stringify(route.key)}) ? 'self' : (hit.className || hit.tagName).toString().slice(0, 60)) : 'none'; })()
    : null;
  // Siblings that overlap: the rail stacking panels on top of one another is
  // the classic symptom of a fixed-height parent with taller children.
  const overlaps = [];
  const containers = ['.editor-area', '.execution-rail', '.practice-display', '.problem-grid', '.learn-shell', '.workbench'];
  for (const cs of containers) {
    const host = document.querySelector(cs);
    if (!host) continue;
    const kids = [...host.children].filter(visible).filter(k => !k.hidden);
    for (let i = 0; i < kids.length; i += 1) for (let j = i + 1; j < kids.length; j += 1) {
      const a = kids[i].getBoundingClientRect(), b = kids[j].getBoundingClientRect();
      const ox = Math.min(a.right, b.right) - Math.max(a.left, b.left);
      const oy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
      if (ox > 6 && oy > 6) overlaps.push({ host: cs, a: (kids[i].className || '').toString().slice(0, 46), b: (kids[j].className || '').toString().slice(0, 46), ox: Math.round(ox), oy: Math.round(oy) });
    }
  }
  // Content that is taller than its box and cannot scroll: unreachable text.
  const clipped = [];
  for (const el of document.querySelectorAll('body *')) {
    if (!visible(el)) continue;
    const c = getComputedStyle(el);
    if (!/hidden|clip/.test(c.overflowY)) continue;
    const extra = el.scrollHeight - el.clientHeight;
    if (extra > 8 && el.clientHeight > 24) {
      const cls = (el.className || '').toString().split(' ')[0];
      if (!cls) continue;
      clipped.push({ cls, id: el.id, parent: (el.parentElement?.className || '').toString().split(' ')[0], extra, h: el.clientHeight, sh: el.scrollHeight });
    }
  }
  const bodyStyle = getComputedStyle(document.body);
  // A horizontal scrollbar inside a panel is almost always a layout leak. The
  // chip rows and code surfaces are the only places that may scroll sideways.
  const alwaysAllow = /(code-input|code-highlight|editor-host|code-editor|unified-nav|compact-runner-tabs|editor-tools|path-track-steps|track-scroll)/;
  // Carousels may scroll sideways only when their bar is invisible; if the bar
  // is drawn, that is exactly the ugly scroller this audit exists to catch.
  const allowIfBlind = /(code-map-chips|study-shelf-list)/;
  // A data row can scroll when the bar is visible, so the learner can see
  // that more cells exist. A hidden bar is still a leak.
  const allowIfThin = /(pv-row|pv-matrix)/;
  const hscrolls = [];
  for (const el of document.querySelectorAll('body *')) {
    if (!visible(el)) continue;
    const c = getComputedStyle(el);
    if (!/auto|scroll/.test(c.overflowX)) continue;
    const extra = el.scrollWidth - el.clientWidth;
    if (extra < 4 || el.clientWidth < 80 || el.clientHeight < 20) continue;
    const cls = (el.className || '').toString();
    if (alwaysAllow.test(cls) || (allowIfBlind.test(cls) && c.scrollbarWidth === 'none') || (allowIfThin.test(cls) && c.scrollbarWidth === 'thin') || el.tagName === 'PRE' || el.closest('pre')) continue;
    const right = el.getBoundingClientRect().right;
    const wide = [...el.children].filter(k => k.getBoundingClientRect().right > right + 1)
      .map(k => ((k.className || '').toString().split(' ')[0] || k.tagName) + ':+' + Math.round(k.getBoundingClientRect().right - right)).slice(0, 4);
    hscrolls.push({ cls: (cls.split(' ')[0] || el.tagName), extra, sbw: c.scrollbarWidth, wide });
  }
  const wide = [...document.querySelectorAll('body *')]
    .filter(visible)
    .map(el => ({ el, r: el.getBoundingClientRect() }))
    .filter(({ r }) => r.right > innerWidth + 1 || r.left < -1)
    .map(({ el, r }) => ({ c: (el.className || '').toString().split(' ')[0] || el.tagName.toLowerCase(), l: Math.round(r.left), r: Math.round(r.right), w: Math.round(r.width) }))
    .slice(0, 8);
  return {
    viewport: [innerWidth, innerHeight],
    bodyZoom: bodyStyle.zoom,
    wide,
    hscrolls: hscrolls.slice(0, 8),
    body: [Math.round(document.body.getBoundingClientRect().width), Math.round(document.body.getBoundingClientRect().height)],
    bodyOverflow: bodyStyle.overflowY,
    bodyScroll: [document.body.scrollHeight, document.body.clientHeight],
    page: [document.documentElement.scrollHeight, innerHeight, document.documentElement.scrollWidth, innerWidth],
    boxes, scrolls, key: keyRect ? [Math.round(keyRect.width), Math.round(keyRect.height)] : null, keyTop: keyRect ? Math.round(keyRect.top) : null, cover,
    overlaps, clipped: clipped.slice(0, 12),
    // Legibility: controls a learner must hit, and labels that get cut off.
    tiny: [...document.querySelectorAll('button,[role="button"],a[href],summary,select')]
      .filter(el => visible(el))
      .map(el => { const r = el.getBoundingClientRect(); return { el, r }; })
      .filter(({ el, r }) => {
        // Inline prose links are exempt (WCAG target-size inline exception).
        if (el.matches('a[href]') && getComputedStyle(el).display === 'inline') return false;
        return r.height < 24 || r.width < 24;
      })
      .map(({ el }) => ({ c: (el.className || '').toString().split(' ')[0] || el.tagName.toLowerCase(), h: Math.round(el.getBoundingClientRect().height), w: Math.round(el.getBoundingClientRect().width), t: (el.textContent || '').trim().slice(0, 22) })).slice(0, 12),
    // Contrast of the reading surfaces against their real background.
    contrast: (() => {
      const parse = c => {
        const str = String(c).trim();
        if (str.startsWith('#')) {
          const h = str.slice(1);
          const n = h.length === 3 ? h.split('').map(x => x + x).join('') : h;
          return { r: parseInt(n.slice(0, 2), 16), g: parseInt(n.slice(2, 4), 16), b: parseInt(n.slice(4, 6), 16), a: n.length === 8 ? parseInt(n.slice(6, 8), 16) / 255 : 1 };
        }
        const open = str.indexOf('('), close = str.lastIndexOf(')');
        if (open < 0 || close < 0) return null;
        const head = str.slice(0, open), body = str.slice(open + 1, close).trim();
        if (head === 'rgb' || head === 'rgba') {
          const p = body.split(',').map(x => Number(x.trim()));
          return p.length >= 3 ? { r: p[0], g: p[1], b: p[2], a: p[3] === undefined ? 1 : p[3] } : null;
        }
        if (head === 'color') {
          const slash = body.split('/');
          const parts = slash[0].trim().split(' ').filter(Boolean);
          const p = parts.slice(parts[0] === 'srgb' ? 1 : 0).map(Number);
          const alpha = slash[1] === undefined ? 1 : Number(slash[1].trim());
          return p.length >= 3 ? { r: Math.round(p[0] * 255), g: Math.round(p[1] * 255), b: Math.round(p[2] * 255), a: alpha } : null;
        }
        return null;
      };
      const lum = ({ r, g, b }) => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
      const bgOf = el => { for (let n = el; n && n !== document.documentElement; n = n.parentElement) { const c = parse(getComputedStyle(n).backgroundColor); if (c && c.a >= 0.72) return c; } return { r: 10, g: 10, b: 14, a: 1 }; };
      const ratio = (a, b) => { const l1 = lum(a), l2 = lum(b); const hi = Math.max(l1, l2), lo = Math.min(l1, l2); return (hi + 0.05) / (lo + 0.05); };
      const out = {};
      // The textarea goes transparent when syntax highlighting is on; the
      // visible glyphs live in .code-highlight.
      for (const [k, s] of Object.entries({ statement: '.statement-body p', lesson: '.lesson-main p', output: '#output', practice: '.practice-result-pane p', nudge: '.brain-nudge p', editor: '.code-highlight' })) {
        const el = document.querySelector(s);
        if (!el || !el.getClientRects().length) { out[k] = null; continue; }
        const fg = parse(getComputedStyle(el).color);
        out[k] = fg ? Math.round(ratio(fg, bgOf(el)) * 10) / 10 : null;
      }
      return out;
    })(),
    // Micro-labels inside the working surfaces: kickers and rail tags that
    // structure a failure. Below 10px they stop being readable.
    micro: [...document.querySelectorAll('.practice-result-pane *, .compact-runner *, .execution-rail *, .learn-workbench *')]
      .filter(el => el.children.length === 0 && visible(el) && (el.textContent || '').trim())
      // An icon-only button keeps its accessible name in aria-label and draws
      // the glyph with a masked ::before. Its hidden text is not a reading label.
      .filter(el => {
        const text = (el.textContent || '').trim();
        if (!(el.getAttribute('aria-label') && text.length <= 2)) return true;
        const before = getComputedStyle(el, '::before');
        return !(parseFloat(getComputedStyle(el).fontSize) === 0 && before.content !== 'none' && before.maskImage !== 'none');
      })
      .map(el => ({ c: (el.className || '').toString().split(' ')[0] || el.tagName.toLowerCase(), fs: Math.round(parseFloat(getComputedStyle(el).fontSize) * 10) / 10, t: el.textContent.trim().slice(0, 18) }))
      .filter(x => x.fs < 10).slice(0, 12),
    fonts: (() => {
      const g = s => { const el = document.querySelector(s); if (!el || !el.getClientRects().length) return null; return Math.round(parseFloat(getComputedStyle(el).fontSize) * 10) / 10; };
      return { statement: g('.statement-body p') || g('.statement-body'), lesson: g('.lesson-main p'), output: g('#output'), practice: g('.practice-result-pane'), editor: g('.code-input') };
    })(),
    // Which reading surfaces are actually on screen. A null sample only counts
    // as a pass when its surface is hidden; if it is visible we must measure it.
    surfaces: Object.fromEntries(Object.entries({ statement: '.statement-body', lesson: '.lesson-main', output: '#output', practice: '.practice-result-pane', editor: '.code-input' }).map(([k, s]) => { const el = document.querySelector(s); return [k, !!el && el.getClientRects().length > 0]; })),
    truncated: [...document.querySelectorAll('button,a[href],summary')]
      .filter(el => visible(el) && !el.closest('.lesson-main, .statement'))
      .filter(el => { const c = getComputedStyle(el); return (c.overflow !== 'visible' || c.textOverflow === 'ellipsis') && el.clientWidth > 4 && el.scrollWidth > el.clientWidth + 2; })
      .map(el => ({ c: (el.className || '').toString().split(' ')[0] || el.tagName.toLowerCase(), w: Math.round(el.clientWidth), sw: Math.round(el.scrollWidth), t: (el.textContent || '').trim().slice(0, 22) })).slice(0, 10),
    classes: document.body.className,
    padKids: [...document.querySelectorAll('.practice-pad-column > *')].map(el => ({ c: (el.className || '').toString().split(' ')[0] || el.tagName, h: Math.round(el.getBoundingClientRect().height), d: getComputedStyle(el).display, ov: getComputedStyle(el).overflowY })),
    text: (document.querySelector('.problem-main')?.innerText || '').replace(/\s+/g, ' ').slice(0, 260),
    tab: document.body.dataset.practiceTab || '',
    styles: (() => {
      const g = s => { const el = document.querySelector(s); if (!el) return null; const c = getComputedStyle(el); const r = el.getBoundingClientRect(); return { h: Math.round(r.height), w: Math.round(r.width), pad: c.padding, margin: c.margin, display: c.display, gap: c.gap, dir: c.flexDirection }; };
      return { map: g('.code-map'), head: g('.code-map-head'), body: g('.code-map-body'), bodyDiv: g('.code-map-body > div'), chip: g('.map-chip'), hint: g('.code-map-head p'),
        chipRows: [...document.querySelectorAll('.code-map-chips')].map(el => [el.scrollWidth, el.clientWidth]),
        bodyKids: [...document.querySelectorAll('.code-map-body > div > *')].map(el => ({ c: (el.className || '').toString().slice(0, 26) || el.tagName, h: Math.round(el.getBoundingClientRect().height), w: Math.round(el.getBoundingClientRect().width), d: getComputedStyle(el).display, ws: getComputedStyle(el).whiteSpace, ov: getComputedStyle(el).overflowX })) };
    })()
  };
})()`);

async function goto(url, noStart = false) {
  events.length = 0;
  const target = new URL(url);
  await page('Page.navigate', { url });
  // Wait for the new document, not an old readyState that can still be
  // "complete" while Page.navigate is committing the next route.
  for (let i = 0; i < 150; i += 1) {
    const state = await ev('({ready:document.readyState,path:location.pathname+location.search})');
    if (state?.ready === 'complete' && state.path === target.pathname + target.search) break;
    await sleep(100);
  }
  // Start the Playground's intent-gated hydration before measuring layouts.
  await page('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 4, y: 4 });
  await sleep(1000);
  // Learn mounts its workbench and lesson after the route bundle. Under a busy
  // test run that can be later than the generic settle time; wait for the real
  // rendered lesson so an empty static skeleton is never measured.
  if (url.includes('/learn.html')) {
    for (let i = 0; i < 100; i += 1) {
      const ready = await ev(`(() => {
        if (document.documentElement.classList.contains('cf-learn-booting')) return false;
        const lesson = document.querySelector('.lesson-main');
        const p = lesson?.querySelector('p');
        return Boolean(document.querySelector('.learn-workbench') && lesson && p && (p.textContent || '').trim());
      })()`);
      if (ready) break;
      await sleep(100);
    }
    await sleep(250);
  }
  if (!noStart) await ev(`(() => { const start = document.querySelector('#briefing-start'); if (start && document.querySelector('#briefing') && !document.querySelector('#briefing').hidden) start.click(); return true; })()`);
  await sleep(900);
}

const report = { sizes: [], checks: results };
for (const [width, height] of sizes) {
  await page('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
  for (const route of routes) {
    await goto(`${base}${route.url}`, route.noStart === true);
    if (route.id === 'practice' || route.id === 'leetcode') {
      for (let i = 0; i < 40; i += 1) {
        const loaded = await ev(`(() => {
          const title = document.querySelector('#problem-title')?.textContent?.trim() || '';
          const visible = !document.querySelector('#briefing')?.hidden || !document.querySelector('#problem-grid')?.hidden;
          return visible && !/^(Choose a problem|Loading…|Preparing the lesson…)?$/.test(title);
        })()`);
        if (loaded) break;
        await sleep(100);
      }
      await sleep(300);
    }
    let p = await probe(route);
    const label = `${route.id}@${width}x${height}`;
    if (p.__error) { check(`${label} probes`, false, p.__error); continue; }
    // On phones the code pane is the other tab. Tap it, then measure the
    // surface the learner actually works in.
    let firstTab = route.id === 'practice' ? p : null;
    const keyBlank = !p.key || p.key[0] < 40 || p.key[1] < 40;
    if (route.id === 'practice' && keyBlank) {
      await ev(`(() => {
        const start = document.querySelector('#briefing-start');
        if (start && !document.querySelector('#briefing')?.hidden) start.click();
        else document.querySelector('.practice-mobile-tabs [data-practice-tab="code"]')?.click();
        return true;
      })()`);
      await sleep(900);
      await ev(`(() => {
        if (document.body.dataset.practiceTab !== 'code') document.querySelector('.practice-mobile-tabs [data-practice-tab="code"]')?.click();
        return true;
      })()`);
      await sleep(200);
      p = await probe(route);
    }
    if (route.id === 'learn' && (keyBlank || (p.cover && p.cover !== 'self' && p.cover !== 'none'))) {
      firstTab = p;
      for (let i = 0; i < 8; i += 1) {
        await ev(`(() => { const b = document.querySelector('button[data-learn-tab="code"]'); if (b) b.click(); return true; })()`);
        await sleep(250);
        p = await probe(route);
        if (p.key && p.key[0] > 80 && p.key[1] > 80) break;
      }
    }
    if (route.id === 'practice') {
      // On a phone the reading pane is the Study briefing; on desktop it can be
      // the statement beside the editor. Either one must have real height.
      const statement = p.boxes['.statement']?.box || firstTab?.boxes['.statement']?.box;
      const briefing = p.boxes['.briefing']?.box || firstTab?.boxes['.briefing']?.box || p.boxes['#briefing']?.box || firstTab?.boxes['#briefing']?.box;
      // At small widths the Study pane is a document flow that can report a
      // zero rect in the same frame it becomes visible. The main workspace
      // height is the stable signal that the reading surface has room.
      const studyMain = firstTab?.boxes['.problem-main']?.box;
      const readingHeight = Math.max(statement?.[1] || 0, briefing?.[1] || 0, studyMain?.[1] || 0);
      check(`${label}: reading pane has size`, readingHeight >= 220, `statement ${JSON.stringify(statement)} briefing ${JSON.stringify(briefing)} studyMain ${JSON.stringify(studyMain)}`);
    }
    const pageW = p.page[2] - p.page[3];
    check(`${label}: no horizontal page overflow`, pageW <= 1, `scroll/client width ${p.page[2]}/${p.page[3]} wide=${JSON.stringify(p.wide)}`);
    // A locked body with taller content is the trap: the page cannot scroll and
    // everything below the window is simply gone.
    check(`${label}: locked page has no hidden overflow`,
      !(/hidden/.test(p.bodyOverflow || '') && p.bodyScroll[0] > p.bodyScroll[1] + 4),
      `body overflow ${p.bodyOverflow}, ${p.bodyScroll[0]}px of content in ${p.bodyScroll[1]}px`);
    check(`${label}: key surface has size`, Array.isArray(p.key) && p.key[0] > 80 && p.key[1] > 80, `key ${JSON.stringify(p.key)} cover=${p.cover}`);
    check(`${label}: key surface not covered`, p.cover === null || p.cover === 'self' || p.cover === 'none', `hit ${p.cover}`);
    check(`${label}: no sibling overlap`, p.overlaps.length === 0, JSON.stringify(p.overlaps));
    check(`${label}: no unreachable clipped content`, p.clipped.length === 0, JSON.stringify(p.clipped));
    check(`${label}: no stray horizontal scrollbars`, p.hscrolls.length === 0, JSON.stringify(p.hscrolls));

    // Scroll trap: the page must reach its own bottom and come back, and every
    // scrollable-looking box must actually move when asked.
    const scrollState = await ev(`(async () => {
      const doc = document.documentElement;
      const before = scrollY;
      scrollTo(0, doc.scrollHeight);
      await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      const bottom = scrollY;
      scrollTo(0, 0);
      await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      const back = scrollY;
      const dead = [];
      for (const el of document.querySelectorAll('body *')) {
        const c = getComputedStyle(el);
        if (!/auto|scroll/.test(c.overflowY)) continue;
        if (el.scrollHeight - el.clientHeight < 12) continue;
        if (el.clientHeight < 20) continue;
        const was = el.scrollTop;
        el.scrollTop = 0;
        const start = el.scrollTop;
        el.scrollTop = el.scrollHeight;
        const moved = el.scrollTop > start + 1;
        el.scrollTop = was;
        if (!moved) dead.push(((el.className || '').toString().split(' ')[0] || el.tagName) + ':' + (el.scrollHeight - el.clientHeight) + ':' + c.overflowY + ':' + c.scrollBehavior + ':' + el.scrollTop);
      }
      return { before, bottom, back, canScroll: doc.scrollHeight > innerHeight + 2, dead: [...new Set(dead)].slice(0, 8) };
    })()`);
    check(`${label}: page scrolls back to the top`, scrollState.back === 0, JSON.stringify(scrollState));
    check(`${label}: a page taller than the window actually scrolls`, !scrollState.canScroll || scrollState.bottom > 0, JSON.stringify(scrollState));
    check(`${label}: every scroll area actually scrolls`, scrollState.dead.length === 0, JSON.stringify(scrollState.dead));
    check(`${label}: no console errors`, consoleErrors().length === 0, consoleErrors().join('\n'));
    // Tab rows must fit: a key that needs a sideways scroll is a hidden key.
    const rows = await ev(`(() => { const out = [];
      for (const s of ['.practice-result-links', '.insights-tabs', '.statement-tabs']) {
        const el = document.querySelector(s); if (!el) continue;
        const c = getComputedStyle(el); if (c.display === 'none' || el.clientHeight < 10) continue;
        out.push({ s, sw: el.scrollWidth, cw: el.clientWidth, sbw: c.scrollbarWidth });
      } return out; })()`);
    const badRows = (rows || []).filter(r => r.sw > r.cw + 2);
    check(`${label}: tab rows fit without sideways scroll`, badRows.length === 0, JSON.stringify(badRows));
    check(`${label}: controls are big enough to hit`, p.tiny.length === 0, JSON.stringify(p.tiny));
    check(`${label}: control labels are not truncated`, p.truncated.length === 0, JSON.stringify(p.truncated));
    const tooSmall = Object.entries(p.fonts || {}).filter(([, v]) => typeof v === 'number' && v < 11.5);
    check(`${label}: reading text is at least 11.5px`, tooSmall.length === 0, JSON.stringify(p.fonts));
    // A sample that does not exist must not count as a pass: every reading
    // surface that is on screen has to be measured.
    const missing = Object.entries(p.surfaces || {}).filter(([k, on]) => on && typeof p.fonts?.[k] !== 'number').map(([k]) => k);
    check(`${label}: every visible reading surface is measured`, missing.length === 0, JSON.stringify({ missing, fonts: p.fonts, surfaces: p.surfaces }));
    check(`${label}: rail labels are at least 10px`, p.micro.length === 0, JSON.stringify(p.micro));
    const lowContrast = Object.entries(p.contrast || {}).filter(([, v]) => typeof v === 'number' && v < 4.5);
    check(`${label}: reading text meets 4.5:1 contrast`, lowContrast.length === 0, JSON.stringify(p.contrast));
    if (route.id === 'playground' && p.styles?.map) {
      if (width >= 1100) check(`${label}: code map is a single strip`, p.styles.map.h <= 42, JSON.stringify(p.styles.map));
      const clippedChips = (p.styles.chipRows || []).filter(([sw, cw]) => sw > cw + 2);
      check(`${label}: code map chips all reachable`, clippedChips.length === 0, JSON.stringify({ rows: p.styles.chipRows, map: p.styles.map }));
    }

    if (route.id === 'practice' && width >= 1000) {
      // Exercise the same toggles as the bottom bar and restore saved preferences.
      const toggle = async selector => {
        await ev('document.querySelector(' + JSON.stringify(selector) + ')?.click()');
        await sleep(330);
      };
      const inspect = () => ev(`(() => {
        const rect = sel => document.querySelector(sel)?.getBoundingClientRect();
        return { statement: rect('.statement')?.width, grid: rect('.problem-grid')?.width,
          work: rect('.workbench')?.width, bottom: rect('.workbench')?.bottom,
          editor: rect('.practice-pad-column .code-input')?.width, insights: rect('#practice-insights')?.top, codeBottom: rect('.practice-pad-column .code-input')?.bottom,
          main: rect('.problem-main')?.width, list: rect('.problem-list-panel')?.width };
      })()`);
      const initial = await inspect();
      check(label + ': open statement keeps the 340px floor', initial.statement >= 339.5 && initial.statement <= Math.min(560, initial.grid * 0.4) + 1, JSON.stringify(initial));
      await toggle('.sig-brief-toggle');
      const folded = await inspect();
      check(label + ': folded statement becomes a 44px rail and releases the column', folded.statement >= 40 && folded.statement <= 46 && folded.work >= folded.grid - folded.statement - 12 && folded.editor > initial.editor, JSON.stringify(folded));
      if (width >= 1200) {
        await toggle('#problem-rail-tab');
        const wide = await inspect();
        check(label + ': folded search releases its column', !wide.list && wide.main > initial.main && wide.statement >= 40 && wide.statement <= 46 && wide.work >= wide.grid - wide.statement - 12, JSON.stringify(wide));
      }
      await toggle('.practice-insight-toggle');
      const docked = await inspect();
      check(label + ': insights clear the workbench', docked.insights >= docked.bottom, JSON.stringify(docked));
      await toggle('#practice-insights .insights-expand');
      const expanded = await inspect();
      check(label + ': expanded insights leave code visible', expanded.insights < docked.insights && expanded.insights >= expanded.codeBottom, JSON.stringify(expanded));
      await toggle('#practice-insights .insights-expand');
      await toggle('.practice-insight-toggle');
      if (width >= 1200) await toggle('#problem-rail-tab');
      await toggle('.sig-brief-toggle');
      const restored = await inspect();
      check(label + ': restored statement and editor fit', restored.statement > 0 && Math.abs(restored.work - initial.work) < 3, JSON.stringify(restored));
    }

    // Capture the split/single decision from the DOM, not from intent.
    const split = route.id === 'practice'
      ? (p.boxes['.statement']?.shown && p.boxes['.workbench']?.shown ? 'split' : 'single')
      : 'n/a';
    report.sizes.push({
      size: `${width}x${height}`, route: route.id,
      bodyZoom: p.bodyZoom, body: p.body, page: p.page, tab: p.tab, split,
      boxes: Object.fromEntries(Object.entries(p.boxes).filter(([, v]) => v && v.shown).map(([k, v]) => [k, v.box])),
      styles: p.styles,
      padKids: p.padKids,
      fonts: p.fonts,
      contrast: p.contrast,
      text: p.text,
      deadScrolls: scrollState.dead
    });
  }
}

const failed = results.filter(r => !r.ok);
console.log(JSON.stringify({ summary: { total: results.length, passed: results.length - failed.length, failed: failed.length }, failed, sizes: report.sizes }, null, 1));
const outFile = join(tmpdir(), 'codefield-layout-audit.json');
await writeFile(outFile, JSON.stringify({ failed, sizes: report.sizes }, null, 1));
console.error(`written: ${outFile}`);
ws.close(); child.kill(); await sleep(300); await rm(profile, { recursive: true, force: true }).catch(() => {});
process.exit(failed.length ? 1 : 0);
