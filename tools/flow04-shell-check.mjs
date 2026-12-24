// Focused FLOW04 browser check for collapsible panels, workspace rail and the
// runner at phone, tablet, desktop and landscape widths.
//
//   node tools/flow04-shell-check.mjs http://127.0.0.1:8766
//   node tools/flow04-shell-check.mjs http://127.0.0.1:8766 --strict
//
// The dev server serves built route CSS. When the served bundle is older than
// app/field-playground.css, this check applies the new source block as a
// labelled pre-build preview. --strict refuses that preview and requires the
// integrator build to include the rules. It writes no project files.
import {readFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {checkWorkspace} from './workspace-browser.mjs';

const cli = process.argv.slice(2);
const strict = cli.includes('--strict');
const root = dirname(dirname(fileURLToPath(import.meta.url)));
const fieldCss = readFileSync(join(root, 'app/field-playground.css'), 'utf8');
const marker = fieldCss.lastIndexOf('@layer phone-polish {');
if (marker < 0) throw new Error('FLOW04 phone-polish block is missing from app/field-playground.css');
const previewCss = fieldCss.slice(marker).trim();
const results = [];
let previewMode = null;

const check = (name, ok, detail = '') => {
  const text = typeof detail === 'string' ? detail : JSON.stringify(detail);
  results.push({name, ok: Boolean(ok), detail: text});
  if (!ok) console.log(`FAIL ${name} :: ${text}`);
};
const near = (a, b, tolerance = 1.5) => Math.abs(a - b) <= tolerance;
const sameDraft = (a, b) => Boolean(a && b && a.value === b.value && a.start === b.start && a.end === b.end);

let setupError = null;
try {
  await checkWorkspace(async ({base, goto, ev, page, until, clean, sleep}) => {
    let touchMode = false;

    const setViewport = async (width, height) => {
      await page('Emulation.setDeviceMetricsOverride', {width, height, deviceScaleFactor: 1, mobile: false});
      await sleep(380);
    };
    const setTouch = async on => {
      touchMode = Boolean(on);
      await page('Emulation.setTouchEmulationEnabled', touchMode ? {enabled: true, maxTouchPoints: 1} : {enabled: false});
      await sleep(120);
    };
    const pointOf = async selector => {
      const point = await ev(`(() => {
        const e = document.querySelector(${JSON.stringify(selector)});
        if (!e) return null;
        e.scrollIntoView({block: 'nearest', inline: 'nearest', behavior: 'instant'});
        const r = e.getBoundingClientRect(), c = getComputedStyle(e);
        if (r.width < 2 || r.height < 2 || c.display === 'none' || c.visibility === 'hidden' || e.hidden) return null;
        return {x: r.x + r.width / 2, y: r.y + r.height / 2, w: r.width, h: r.height};
      })()`);
      if (!point) throw new Error(`No visible target: ${selector}`);
      return point;
    };
    const clickPoint = async point => {
      await page('Input.dispatchMouseEvent', {type: 'mousePressed', x: point.x, y: point.y, button: 'left', clickCount: 1});
      await page('Input.dispatchMouseEvent', {type: 'mouseReleased', x: point.x, y: point.y, button: 'left', clickCount: 1});
      await sleep(450);
    };
    const mouseClick = async (selector, settle = 450) => {
      await clickPoint(await pointOf(selector));
      if (settle !== 450) await sleep(settle);
    };
    const touchPoint = async (point, settle = 450) => {
      await page('Input.dispatchTouchEvent', {type: 'touchStart', touchPoints: [{x: point.x, y: point.y}]});
      await page('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []});
      await sleep(settle);
    };
    const touchTap = async (selector, settle = 500) => {
      await touchPoint(await pointOf(selector), settle);
    };
    const touchDoubleTap = async point => {
      await touchPoint(point, 60);
      await touchPoint(point, 450);
    };
    const pressKey = async (key, code, vk, text = '') => {
      await page('Input.dispatchKeyEvent', {type: 'keyDown', key, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk, text, unmodifiedText: text});
      await page('Input.dispatchKeyEvent', {type: 'keyUp', key, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk});
      await sleep(280);
    };
    const dragPoint = async (point, dx) => {
      await page('Input.dispatchMouseEvent', {type: 'mousePressed', x: point.x, y: point.y, button: 'left', clickCount: 1});
      await page('Input.dispatchMouseEvent', {type: 'mouseMoved', x: point.x + dx, y: point.y, button: 'left', buttons: 1});
      await page('Input.dispatchMouseEvent', {type: 'mouseReleased', x: point.x + dx, y: point.y, button: 'left', clickCount: 1});
      await sleep(400);
    };
    const isVisible = rect => Boolean(rect && rect.display !== 'none' && rect.vis !== 'hidden' && !rect.hidden && rect.w > 0 && rect.h > 0);
    const withinX = (rect, clientW) => Boolean(rect && rect.x >= -1 && rect.right <= clientW + 1);
    const withinViewport = (rect, clientW, height) => withinX(rect, clientW) && Boolean(rect && rect.y >= -1 && rect.bottom <= height + 1);

    const servedSelectorPresent = () => ev(`(() => {
      const selectors = [];
      const walk = rules => {
        for (const r of rules) {
          if (r.selectorText) selectors.push(r.selectorText);
          else if (r.cssRules) walk(r.cssRules);
        }
      };
      for (const sheet of document.styleSheets) {
        try { walk(sheet.cssRules); } catch {}
      }
      return selectors.some(sel => /playground-rail-collapsed/.test(sel) && /\\.rail\\s*>\\s*\\.rail-tab/.test(sel));
    })()`);
    const applyPreview = async () => {
      await ev(`(() => {
        document.querySelector('#flow04-preview')?.remove();
        const style = document.createElement('style');
        style.id = 'flow04-preview';
        style.textContent = ${JSON.stringify(previewCss)};
        document.head.append(style);
        return true;
      })()`);
      await sleep(150);
    };
    const openPlayground = async (width, height) => {
      await setViewport(width, height);
      await goto(base + '/app/index.html');
      await until("document.documentElement.dataset.cfHydrated==='1' && !!document.querySelector('#playground-editor-area .code-input') && !!document.querySelector('#workspace-switch') && !!document.querySelector('#workspace-rail')");
      await sleep(500);
      if (previewMode === null) {
        previewMode = !(await servedSelectorPresent());
        if (previewMode) {
          if (strict) throw new Error('Served route CSS does not include the FLOW04 rail rule. Run the integrator build, then rerun with --strict.');
          console.log('NOTE: served CSS is older than app/field-playground.css. Applying the source phone-polish block as a pre-build preview; rerun with --strict after the integrator build.');
        }
      }
      if (previewMode) await applyPreview();
    };

    const playgroundState = () => ev(`(() => {
      const q = s => document.querySelector(s);
      const rr = s => {
        const e = q(s);
        if (!e) return null;
        const r = e.getBoundingClientRect(), c = getComputedStyle(e);
        return {x: +r.x.toFixed(1), y: +r.y.toFixed(1), w: +r.width.toFixed(1), h: +r.height.toFixed(1), right: +r.right.toFixed(1), bottom: +r.bottom.toFixed(1), display: c.display, vis: c.visibility, hidden: !!e.hidden, expanded: e.getAttribute('aria-expanded'), label: e.getAttribute('aria-label'), cw: e.clientWidth, sw: e.scrollWidth};
      };
      const shell = q('.shell'), cs = shell ? getComputedStyle(shell) : null;
      return {
        body: document.body.className,
        clientW: document.documentElement.clientWidth,
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        shell: cs ? {display: cs.display, cols: cs.gridTemplateColumns} : null,
        rail: rr('.rail'), tab: rr('#playground-rail-tab'), sw: rr('#workspace-switch'), drawer: rr('#workspace-rail'),
        main: rr('.workspace'), editor: rr('.editor-panel'), code: rr('#playground-editor-area textarea.code-input'),
        tools: rr('.editor-tools'), run: rr('#run'), output: rr('.output-panel'), live: rr('.live-preview'),
        outputText: q('#output')?.textContent || '',
        focus: document.activeElement?.id || document.activeElement?.className || document.activeElement?.tagName,
        focusInDrawer: !!document.activeElement?.closest?.('#workspace-rail'),
        key: localStorage.getItem('codefield.playground.rail.v1'),
        pinned: document.body.classList.contains('workspace-pinned'),
        collapsed: document.body.classList.contains('playground-rail-collapsed')
      };
    })()`);
    const playgroundDraft = () => ev(`(() => {
      const ta = document.querySelector('#playground-editor-area textarea.code-input');
      return {value: ta.value, start: ta.selectionStart, end: ta.selectionEnd};
    })()`);
    const typeDraft = async (selector, text, caret) => {
      await ev(`(() => {
        const ta = document.querySelector(${JSON.stringify(selector)});
        if (!ta) return false;
        ta.focus(); ta.select();
        return true;
      })()`);
      await page('Input.insertText', {text});
      await sleep(320);
      await ev(`(() => {
        const ta = document.querySelector(${JSON.stringify(selector)});
        ta.focus(); ta.setSelectionRange(${caret}, ${caret});
        return true;
      })()`);
      await sleep(160);
    };
    const toolbarMetrics = () => ev(`(() => {
      const t = document.querySelector('.editor-tools');
      if (!t) return null;
      const r = t.getBoundingClientRect(), c = getComputedStyle(t), docW = document.documentElement.clientWidth;
      const kids = [...t.children].filter(e => {
        const s = getComputedStyle(e), b = e.getBoundingClientRect();
        return s.display !== 'none' && s.visibility !== 'hidden' && !e.hidden && b.width > 0 && b.height > 0;
      }).map(e => {
        const b = e.getBoundingClientRect();
        return {cls: String(e.className || '').split(' ')[0] + (e.id ? '#' + e.id : ''), x: +b.x.toFixed(1), y: +b.y.toFixed(1), right: +b.right.toFixed(1), bottom: +b.bottom.toFixed(1), w: +b.width.toFixed(1), h: +b.height.toFixed(1), cw: e.clientWidth, sw: e.scrollWidth, txt: (e.textContent || '').replace(/\\s+/g, ' ').trim().slice(0, 20)};
      });
      return {
        x: +r.x.toFixed(1), y: +r.y.toFixed(1), w: +r.width.toFixed(1), h: +r.height.toFixed(1), right: +r.right.toFixed(1), bottom: +r.bottom.toFixed(1),
        display: c.display, cols: c.gridTemplateColumns, cw: t.clientWidth, sw: t.scrollWidth, docW, kids,
        allInside: kids.every(k => k.x >= r.x - 1 && k.right <= r.right + 1 && k.y >= r.y - 1 && k.bottom <= r.bottom + 1),
        allInDoc: kids.every(k => k.x >= -1 && k.right <= docW + 1),
        noLabelClip: kids.every(k => k.sw <= k.cw + 2)
      };
    })()`);
    const drawerLinks = () => ev(`(() => [...document.querySelectorAll('#workspace-rail a')].map(e => {
      const r = e.getBoundingClientRect(), c = getComputedStyle(e);
      return {t: e.textContent.trim(), x: r.x, y: r.y, w: r.width, h: r.height, right: r.right, bottom: r.bottom, display: c.display, vis: c.visibility};
    }).filter(l => l.display !== 'none' && l.vis !== 'hidden' && l.w > 0 && l.h > 0))()`);
    const pageState = () => ev(`(() => {
      const q = s => document.querySelector(s);
      const rr = s => { const e = q(s); if (!e) return null; const r = e.getBoundingClientRect(), c = getComputedStyle(e); return {x: r.x, y: r.y, w: r.width, h: r.height, right: r.right, bottom: r.bottom, display: c.display, vis: c.visibility}; };
      const sw = rr('#workspace-switch'), main = rr('main') || rr('.practice-main') || rr('.learn-shell');
      const drawer = q('#workspace-rail');
      return {
        path: location.pathname, body: document.body.className,
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        clientW: document.documentElement.clientWidth,
        sw, swVisible: !!sw && sw.display !== 'none' && sw.vis !== 'hidden' && sw.w > 0 && sw.h > 0,
        main, drawerOpen: !!drawer && !drawer.hidden && getComputedStyle(drawer).display !== 'none',
        pinned: document.body.classList.contains('workspace-pinned'),
        focus: document.activeElement?.id || document.activeElement?.tagName
      };
    })()`);
    const visibleLinkPoint = async label => ev(`(() => {
      const visible = e => { const r = e.getBoundingClientRect(), c = getComputedStyle(e); return r.width > 0 && r.height > 0 && c.display !== 'none' && c.visibility !== 'hidden' && !e.closest('[hidden]'); };
      const link = [...document.querySelectorAll('.unified-header a, #workspace-rail a')].find(a => a.textContent.trim() === ${JSON.stringify(label)} && visible(a));
      if (!link) return null;
      const r = link.getBoundingClientRect();
      return {x: r.x + r.width / 2, y: r.y + r.height / 2, w: r.width, h: r.height};
    })()`);
    const tapSharedLink = async label => {
      let point = await visibleLinkPoint(label);
      if (!point) {
        await mouseClick('.unified-more > summary', 300);
        point = await visibleLinkPoint(label);
      }
      if (!point) throw new Error(`Shared navigation link is not visible: ${label}`);
      if (touchMode) await touchPoint(point);
      else await clickPoint(point);
    };
    const practiceState = () => ev(`(() => {
      const q = s => document.querySelector(s);
      const rr = s => { const e = q(s); if (!e) return null; const r = e.getBoundingClientRect(), c = getComputedStyle(e); return {x: +r.x.toFixed(1), y: +r.y.toFixed(1), w: +r.width.toFixed(1), h: +r.height.toFixed(1), right: +r.right.toFixed(1), bottom: +r.bottom.toFixed(1), display: c.display, vis: c.visibility, hidden: !!e.hidden, expanded: e.getAttribute('aria-expanded')}; };
      return {
        body: document.body.className,
        clientW: document.documentElement.clientWidth,
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        list: rr('.problem-list-panel'), statement: rr('.statement'), workbench: rr('.workbench'),
        stmtTab: rr('#statement-rail-tab'), railTab: rr('#problem-rail-tab'), editor: rr('#practice-editor textarea'),
        focus: document.activeElement?.id || document.activeElement?.className || document.activeElement?.tagName
      };
    })()`);
    const practiceDraft = () => ev(`(() => { const ta = document.querySelector('#practice-editor textarea'); return {value: ta.value, start: ta.selectionStart, end: ta.selectionEnd}; })()`);

    // 1. Desktop Playground: draft, collapse, keyboard reopen, splitter reset, Space collapse.
    await openPlayground(1440, 900);
    let s = await playgroundState();
    check('Playground opens with an 80px workspace rail at 1440', near(s.rail?.w, 80) && isVisible(s.tab) && s.tab.expanded === 'true' && s.shell?.cols?.startsWith('80px'), {rail: s.rail, cols: s.shell?.cols});
    check('Open rail handle reads Hide menu and stays in the viewport', s.tab?.label === 'Hide menu' && withinViewport(s.tab, s.clientW, 900), s.tab);
    check('Initial Playground has no horizontal overflow', s.overflow <= 1, s.overflow);
    let tm = await toolbarMetrics();
    check('Toolbar fits at 1440', Boolean(tm && tm.cw >= tm.sw - 2 && tm.allInside && tm.allInDoc && tm.noLabelClip), tm);
    check('Live result is visible at 1440', isVisible(s.live) && s.live.h > 110 && s.live.w > 100, s.live);

    await typeDraft('#playground-editor-area textarea.code-input', '# flow04 draft\nputs "flow04 #{40 + 2}"\n', 10);
    const draft0 = await playgroundDraft();
    check('Playground draft is typed with a stable caret', draft0.value.includes('flow04') && draft0.start === 10 && draft0.end === 10, draft0);

    await mouseClick('#playground-rail-tab');
    const collapsed = await playgroundState();
    check('Pointer collapse keeps a filled 44px rail track', collapsed.collapsed && near(collapsed.rail?.w, 44) && collapsed.rail?.display === 'flex' && collapsed.rail?.vis === 'visible' && collapsed.shell?.cols?.split(' ')[0] === '44px', {cols: collapsed.shell?.cols, rail: collapsed.rail});
    check('Collapsed rail handle stays visible, labelled Open menu and in the viewport', isVisible(collapsed.tab) && collapsed.tab.expanded === 'false' && collapsed.tab.label === 'Open menu' && withinViewport(collapsed.tab, collapsed.clientW, 900), collapsed.tab);
    check('Collapsed handle is the topmost control at its center', await ev("(() => { const t=document.querySelector('#playground-rail-tab'); const r=t.getBoundingClientRect(); const hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2); return !!hit && (hit===t || t.contains(hit)); })()"), 'covered handle');
    check('No blank track: workspace starts at the 44px handle', collapsed.main && collapsed.main.x >= 43 && collapsed.main.x <= 45, collapsed.main);
    check('Collapse saves state, focuses a handle and has no overflow', collapsed.key === '1' && (collapsed.focus === 'workspace-switch' || collapsed.focus === 'playground-rail-tab' || /rail-item/.test(collapsed.focus)) && collapsed.overflow <= 1, {focus: collapsed.focus, key: collapsed.key, overflow: collapsed.overflow});
    check('Draft and caret survive pointer collapse', sameDraft(await playgroundDraft(), draft0), await playgroundDraft());

    await ev("document.querySelector('#playground-rail-tab').focus()");
    await pressKey('Enter', 'Enter', 13, '\r');
    const reopened = await playgroundState();
    check('Enter reopens the rail to 80px', near(reopened.rail?.w, 80) && reopened.tab?.expanded === 'true' && reopened.tab?.label === 'Hide menu' && reopened.key === '0', {rail: reopened.rail, tab: reopened.tab, key: reopened.key});
    check('Keyboard reopen focuses the current destination', await ev("(() => { const a=document.activeElement; return !!a?.classList?.contains('rail-item') && a.classList.contains('active'); })()"), reopened.focus);
    check('Keyboard reopen keeps the draft and caret', sameDraft(await playgroundDraft(), draft0));

    const editorWidth = () => ev("document.querySelector('.editor-panel').getBoundingClientRect().width");
    const w0 = await editorWidth();
    await dragPoint(await pointOf('.pane-grip:not([hidden])'), 28);
    const w1 = await editorWidth();
    check('Pointer drag resizes the editor pane', w1 > w0 + 12, {before: w0, after: w1});
    check('Pane drag keeps draft and caret', sameDraft(await playgroundDraft(), draft0));
    await ev("document.querySelector('.pane-grip:not([hidden])').focus()");
    await pressKey('Enter', 'Enter', 13, '\r');
    await sleep(300);
    const w2 = await editorWidth();
    check('Enter resets the pane width to its default', near(w2, w0, 3), {before: w0, dragged: w1, reset: w2});
    check('Pane reset keeps draft and caret', sameDraft(await playgroundDraft(), draft0));
    const gripDrag = await pointOf('.pane-grip:not([hidden])');
    await dragPoint(gripDrag, 22);
    const w3 = await editorWidth();
    check('A second drag changes the pane width before touch reset', w3 > w2 + 10, {before: w2, dragged: w3});
    const gripTouch = await pointOf('.pane-grip:not([hidden])');
    await setTouch(true);
    await touchDoubleTap(gripTouch);
    await setTouch(false);
    await sleep(300);
    const w4 = await editorWidth();
    check('Touch double-tap resets the pane width', near(w4, w0, 3), {before: w0, dragged: w3, reset: w4});

    await ev("document.querySelector('#playground-rail-tab').focus()");
    await pressKey(' ', 'Space', 32, ' ');
    const spaceCollapsed = await playgroundState();
    check('Space collapses the rail by keyboard', spaceCollapsed.collapsed && near(spaceCollapsed.rail?.w, 44) && spaceCollapsed.tab?.expanded === 'false' && isVisible(spaceCollapsed.tab), spaceCollapsed.tab);
    check('Space collapse keeps draft and caret', sameDraft(await playgroundDraft(), draft0));

    // 2. Resize while collapsed, drawer at 768 and 390, saved state on return.
    for (const [width, height] of [[1099, 850], [768, 900], [390, 844]]) {
      await setViewport(width, height);
      const st = await playgroundState();
      check(`No horizontal overflow after resize to ${width} with the rail collapsed`, st.overflow <= 1, st.overflow);
      check(`Shared workspace handle stays visible at ${width}`, isVisible(st.sw) && st.sw.w >= 30 && st.sw.h >= 30 && withinViewport(st.sw, st.clientW, height), st.sw);
      check(`Playground rail and attached tab are hidden below 1100 at ${width}`, !isVisible(st.rail) && !isVisible(st.tab), {rail: st.rail, tab: st.tab});
      check(`Narrow Playground shell leaves no empty rail column at ${width}`, !st.shell || st.shell.display !== 'grid' || !st.shell.cols.startsWith('44px'), st.shell);
      check(`Saved rail choice survives resize to ${width}`, st.key === '1', st.key);
      if (width === 768) {
        await ev("document.querySelector('#workspace-switch').focus()");
        await pressKey('Enter', 'Enter', 13, '\r');
        await sleep(300);
        const open = await playgroundState();
        check('Enter opens the shared workspace drawer at 768', isVisible(open.drawer) && open.drawer.w >= 44 && open.drawer.h > 300 && withinX(open.drawer, open.clientW) && open.pinned, open.drawer);
        const links = await drawerLinks();
        check('Shared drawer links fit the viewport with touch-sized targets at 768', links.length >= 6 && links.every(l => l.w >= 40 && l.h >= 44 && l.x >= -1 && l.right <= open.clientW + 1), links);
        check('Keyboard drawer opening moves focus to a link', open.focusInDrawer === true, open.focus);
        await pressKey('Escape', 'Escape', 27, '');
        const closed = await playgroundState();
        check('Escape closes the drawer, clears pinned state and returns focus', !isVisible(closed.drawer) && !closed.pinned && closed.focus === 'workspace-switch' && closed.overflow <= 1, {focus: closed.focus, pinned: closed.pinned, overflow: closed.overflow});
        check('Drawer close keeps the draft and caret', sameDraft(await playgroundDraft(), draft0));
      }
      if (width === 390) {
        await setTouch(true);
        await touchTap('#workspace-switch');
        await sleep(200);
        const open = await playgroundState();
        check('Touch opens the shared workspace drawer at 390', isVisible(open.drawer) && withinX(open.drawer, open.clientW) && open.pinned && open.overflow <= 1, open.drawer);
        const links = await drawerLinks();
        check('Shared drawer links fit at 390 with touch-sized targets', links.length >= 6 && links.every(l => l.w >= 40 && l.h >= 44 && l.x >= -1 && l.right <= open.clientW + 1), links);
        check('Drawer opening keeps the draft and caret', sameDraft(await playgroundDraft(), draft0));
        await touchTap('#workspace-switch');
        await sleep(200);
        const closed = await playgroundState();
        check('Touch toggles the shared drawer closed cleanly', !isVisible(closed.drawer) && !closed.pinned && closed.overflow <= 1 && closed.focus === 'workspace-switch', {focus: closed.focus, pinned: closed.pinned});
        await setTouch(false);
      }
    }
    await setViewport(1440, 900);
    const back = await playgroundState();
    check('Returning to 1440 restores the 44px collapsed handle', back.collapsed && near(back.rail?.w, 44) && isVisible(back.tab) && back.tab.expanded === 'false' && back.key === '1' && back.shell?.cols?.split(' ')[0] === '44px', {cols: back.shell?.cols, rail: back.rail, tab: back.tab});
    check('Resize round trip keeps the draft and caret', sameDraft(await playgroundDraft(), draft0), await playgroundDraft());

    await setTouch(true);
    await touchTap('#playground-rail-tab');
    await sleep(250);
    await setTouch(false);
    const touchOpen = await playgroundState();
    check('Touch reopens the desktop rail handle to 80px', !touchOpen.collapsed && near(touchOpen.rail?.w, 80) && touchOpen.tab?.expanded === 'true' && touchOpen.key === '0', {rail: touchOpen.rail, tab: touchOpen.tab, key: touchOpen.key});
    check('Touch reopen focuses the current destination', await ev("(() => { const a=document.activeElement; return !!a?.classList?.contains('rail-item'); })()"), touchOpen.focus);
    check('Touch reopen keeps the draft and caret', sameDraft(await playgroundDraft(), draft0));

    // 3. Width sweep for the toolbar, Run and output.
    for (const [width, height] of [[1024, 850], [844, 390], [768, 900], [430, 850], [390, 844], [360, 800], [320, 844], [1440, 900]]) {
      await setViewport(width, height);
      const st = await playgroundState();
      const metrics = await toolbarMetrics();
      check(`No horizontal overflow at ${width}x${height}`, st.overflow <= 1, st.overflow);
      check(`Run stays visible and unclipped at ${width}x${height}`, isVisible(st.run) && st.run.w >= 30 && st.run.h >= 24 && withinViewport(st.run, st.clientW, height) && st.run.sw <= st.run.cw + 2, st.run);
      check(`Editor stays visible at ${width}x${height}`, isVisible(st.editor) && st.editor.w >= 100 && st.editor.h >= 150 && withinX(st.editor, st.clientW) && isVisible(st.code) && st.code.w >= 60 && st.code.h >= 80, {editor: st.editor, code: st.code});
      check(`Toolbar fits without clipping at ${width}x${height}`, Boolean(metrics && metrics.cw >= metrics.sw - 2 && metrics.allInside && metrics.allInDoc && metrics.noLabelClip), metrics);
      if (width <= 430) {
        const rows = new Set(metrics.kids.map(kid => Math.round(kid.y))).size;
        check(`Phone toolbar wraps in the grid at ${width}px`, metrics.display === 'grid' && metrics.kids.length >= 5 && rows >= 2, {display: metrics.display, rows, kids: metrics.kids});
      }
      await mouseClick('#run');
      await until("!!document.querySelector('.output-panel:not([hidden])') && (document.querySelector('#output')?.textContent || '').includes('flow04 42')");
      await sleep(250);
      const after = await playgroundState();
      const output = after.output;
      check(`Run shows readable output at ${width}x${height}`, isVisible(output) && output.w >= 80 && output.h >= 80 && withinX(output, after.clientW) && output.y < height && output.bottom > 0 && after.outputText.includes('flow04 42'), {output, text: after.outputText.slice(0, 100)});
      const outputNode = await ev("(() => { const o=document.querySelector('#output'); if(!o) return null; const r=o.getBoundingClientRect(); return {cw:o.clientWidth,sw:o.scrollWidth,x:r.x,right:r.right,w:r.width,h:r.height}; })()");
      check(`Output text is not horizontally clipped at ${width}x${height}`, Boolean(outputNode && outputNode.cw > 0 && outputNode.sw <= outputNode.cw + 2 && outputNode.x >= -1 && outputNode.right <= after.clientW + 1), outputNode);
      check(`A live result or output panel stays visible at ${width}x${height}`, (isVisible(after.output) || isVisible(after.live)) && after.overflow <= 1, {live: after.live, output: after.output});
    }
    check('Width sweep and Run keep the draft and caret', sameDraft(await playgroundDraft(), draft0), await playgroundDraft());

    // 4. Shared navigation by touch between Playground, Practice and Learn.
    await setViewport(390, 844);
    await setTouch(true);
    await touchTap('#workspace-switch');
    await sleep(200);
    check('Playground touch drawer opens before navigation', isVisible((await playgroundState()).drawer));
    await tapSharedLink('Practice');
    await until("location.pathname.includes('problems-v2.html') && document.readyState === 'complete' && !!document.querySelector('#workspace-switch')");
    await sleep(900);
    let navPage = await pageState();
    check('Shared drawer touch link opens Practice at 390', navPage.body.includes('practice-page') && navPage.swVisible && withinViewport(navPage.sw, navPage.clientW, 844) && navPage.overflow <= 1 && navPage.main && navPage.main.w > 250, navPage);
    check('Navigation closes the shared drawer and clears pinned state', !navPage.drawerOpen && !navPage.pinned, navPage);

    await touchTap('#workspace-switch');
    await sleep(200);
    check('Practice touch drawer opens after navigation', (await pageState()).drawerOpen);
    await tapSharedLink('Editor');
    await until("location.pathname.endsWith('/index.html') && document.readyState === 'complete' && !!document.querySelector('#workspace-switch')");
    await until("document.documentElement.dataset.cfHydrated==='1' && !!document.querySelector('#playground-editor-area .editor-tools')");
    if (previewMode) await applyPreview();
    await sleep(500);
    navPage = await pageState();
    const returnedPlayground = await playgroundState();
    check('Shared drawer touch link returns to Playground at 390', navPage.body.includes('playground-page') && returnedPlayground.overflow <= 1 && isVisible(returnedPlayground.tools) && isVisible(returnedPlayground.sw), {navPage, tools: returnedPlayground.tools});
    await setTouch(false);

    // 5. Practice statement and search panels at 1440, with draft and caret.
    await setViewport(1440, 900);
    await goto(base + '/app/problems-v2.html?p=two-sum');
    await until("!!document.querySelector('#quick-code') || document.body.classList.contains('practice-problem-open')");
    if (!(await ev("document.body.classList.contains('practice-problem-open')"))) {
      await mouseClick('#quick-code');
      await until("document.body.classList.contains('practice-problem-open')");
    }
    await sleep(700);
    const p0 = await practiceState();
    check('Practice coding view is visible at 1440 with no overflow', /practice-problem-open/.test(p0.body) && p0.overflow <= 1 && isVisible(p0.statement) && p0.statement.w > 250 && isVisible(p0.stmtTab) && isVisible(p0.editor), p0);
    check('Practice problem rail control is present', isVisible(p0.railTab), p0.railTab);
    await typeDraft('#practice-editor textarea', '// flow04 practice\nfunction checker() { return 7; }\n', 7);
    const pd0 = await practiceDraft();
    check('Practice draft is typed with a stable caret', pd0.value.includes('checker') && pd0.start === 7 && pd0.end === 7, pd0);

    const statementW = p0.statement.w, statementX = p0.statement.x, workbenchX = p0.workbench.x;
    await mouseClick('#statement-rail-tab');
    const stmtClosed = await practiceState();
    check('Pointer collapse turns the Practice statement into a 44px handle', stmtClosed.statement.w >= 40 && stmtClosed.statement.w <= 50 && stmtClosed.stmtTab.expanded === 'false' && isVisible(stmtClosed.stmtTab) && stmtClosed.overflow <= 1, {statement: stmtClosed.statement, tab: stmtClosed.stmtTab});
    check('Practice statement collapse frees the code column without a blank track', stmtClosed.workbench.x < workbenchX - 20 && stmtClosed.workbench.w > p0.workbench.w + 20, {before: {x: workbenchX, w: p0.workbench.w}, after: {x: stmtClosed.workbench.x, w: stmtClosed.workbench.w}});
    check('Practice statement collapse keeps the draft and caret', sameDraft(await practiceDraft(), pd0), await practiceDraft());
    await ev("document.querySelector('#statement-rail-tab').focus()");
    await pressKey('Enter', 'Enter', 13, '\r');
    const stmtOpen = await practiceState();
    check('Enter reopens the Practice statement column', near(stmtOpen.statement.w, statementW, 3) && near(stmtOpen.statement.x, statementX, 3) && stmtOpen.stmtTab.expanded === 'true' && stmtOpen.overflow <= 1, {statement: stmtOpen.statement, tab: stmtOpen.stmtTab});
    check('Practice statement reopen returns focus to the statement', await ev("!!document.activeElement?.closest?.('.statement')"), stmtOpen.focus);
    check('Practice statement reopen keeps the draft and caret', sameDraft(await practiceDraft(), pd0), await practiceDraft());

    await setTouch(true);
    await touchTap('#problem-rail-tab');
    await sleep(250);
    await setTouch(false);
    const railClosed = await practiceState();
    const listHidden = await ev("(() => { const e=document.querySelector('.problem-list-panel'); return !e || e.hidden || getComputedStyle(e).display === 'none' || e.getBoundingClientRect().width < 2; })()");
    check('Touch collapses the Practice problem rail', railClosed.body.includes('problem-rail-collapsed') && listHidden && isVisible(railClosed.railTab) && railClosed.overflow <= 1, {body: railClosed.body, tab: railClosed.railTab});
    check('Practice rail collapse shifts the statement left without a blank track', railClosed.statement.x < statementX - 150, {before: statementX, after: railClosed.statement.x});
    check('Practice rail collapse keeps the draft and caret', sameDraft(await practiceDraft(), pd0), await practiceDraft());
    await ev("document.querySelector('#problem-rail-tab').focus()");
    await pressKey(' ', 'Space', 32, ' ');
    const railOpen = await practiceState();
    check('Space reopens the Practice problem rail and focuses search', !railOpen.body.includes('problem-rail-collapsed') && isVisible(railOpen.list) && railOpen.list.w > 200 && railOpen.focus === 'problem-search' && railOpen.overflow <= 1, {list: railOpen.list, focus: railOpen.focus});
    check('Practice rail reopen keeps the draft and caret', sameDraft(await practiceDraft(), pd0), await practiceDraft());

    // 6. Shared header navigation to Learn at desktop, Learn drawer keyboard,
    // then touch navigation back to Playground at 390.
    await setViewport(1440, 900);
    await tapSharedLink('Learn');
    await until("location.pathname.includes('learn.html') && document.readyState === 'complete' && !!document.querySelector('#workspace-switch')");
    await sleep(900);
    const learn0 = await pageState();
    check('Shared header link opens Learn at 1440 with the shared handle and no overflow', learn0.body.includes('learn-page') && learn0.swVisible && withinViewport(learn0.sw, learn0.clientW, 900) && learn0.overflow <= 1 && learn0.main && learn0.main.w > 300, learn0);
    await ev("document.querySelector('#workspace-switch').focus()");
    await pressKey('Enter', 'Enter', 13, '\r');
    await sleep(300);
    const learnOpen = await pageState();
    check('Enter opens the shared drawer on Learn at 1440', learnOpen.drawerOpen && learnOpen.overflow <= 1 && learnOpen.pinned, learnOpen);
    await pressKey('Escape', 'Escape', 27, '');
    await sleep(250);
    const learnClosed = await pageState();
    check('Escape closes the Learn drawer, clears pinned state and returns focus', !learnClosed.drawerOpen && !learnClosed.pinned && learnClosed.focus === 'workspace-switch' && learnClosed.overflow <= 1, learnClosed);
    await setViewport(390, 844);
    await setTouch(true);
    await touchTap('#workspace-switch');
    await sleep(200);
    const learnPhone = await pageState();
    check('Learn touch drawer opens at 390', learnPhone.drawerOpen && learnPhone.overflow <= 1 && learnPhone.pinned, learnPhone);
    await tapSharedLink('Editor');
    await until("location.pathname.endsWith('/index.html') && document.readyState === 'complete' && !!document.querySelector('#workspace-switch')");
    await until("document.documentElement.dataset.cfHydrated==='1' && !!document.querySelector('#playground-editor-area .editor-tools')");
    if (previewMode) await applyPreview();
    await sleep(500);
    const learnToPlayground = await pageState();
    const phonePlayground = await playgroundState();
    check('Learn touch drawer returns to Playground at 390', learnToPlayground.body.includes('playground-page') && phonePlayground.overflow <= 1 && isVisible(phonePlayground.tools) && isVisible(phonePlayground.sw), {learnToPlayground, tools: phonePlayground.tools});
    await setTouch(false);

    clean();
  });
} catch (error) {
  setupError = error;
  console.error(error?.stack || String(error));
}

const passed = results.filter(result => result.ok).length;
const failed = results.filter(result => !result.ok);
if (setupError) {
  console.log(`Checks aborted before completion${previewMode ? ' (served CSS is older than source; rebuild or run without --strict for the preview)' : ''}.`);
} else {
  console.log(`${passed}/${results.length} checks passed${previewMode ? ' (pre-build source preview)' : ''}`);
}
if (failed.length) console.log(`Failed: ${failed.map(result => result.name).join('; ')}`);
if (setupError) process.exitCode = 1;
else process.exitCode = failed.length ? 1 : 0;
