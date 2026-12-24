// FLOW06 browser check: shared nav icons/destinations/focus states, current-page
// state, layout-stable motion and reduced-motion behavior.
//
//   node tools/flow06-shell-check.mjs http://127.0.0.1:8766
//
// Run against a rebuilt app or an isolated preview copy. Fresh browser profiles
// at 390x844 and 1440x900; no project files are written.

import {openBrowser, sleep} from './lib/browser-session.mjs';
import {PRIMARY_GROUPS, MORE_GROUPS, DESTINATION_SECTIONS, pageOfHref} from '../app/navigation-model.js';

const rawBase = process.argv[2] || process.env.CODEFIELD_URL || 'http://127.0.0.1:8766';
const base = rawBase.replace(/\/+$/, '').replace(/\/app$/, '');
const appBase = base + '/app/';

const STANDALONE = new Set(['how.html', 'delivery-board.html', 'demo.html', 'offline.html']);
const entries = [
  ...PRIMARY_GROUPS.map(group => ({section: 'Primary', name: group.name, href: group.href, page: pageOfHref(group.href)})),
  ...MORE_GROUPS.map(group => ({section: 'Workspaces', name: group.name, href: group.href, page: pageOfHref(group.href)})),
  ...DESTINATION_SECTIONS.flatMap(section => section.links.map(link => ({section: section.title, name: link.name, href: link.href, page: pageOfHref(link.href)})))
];
const routed = entries.filter(entry => !entry.href.startsWith('#') && !STANDALONE.has(entry.page));
const standalone = entries.filter(entry => STANDALONE.has(entry.page));
const anchor = entries.filter(entry => entry.href.startsWith('#'));

let checks = 0;
let failures = 0;
function check(ok, label, detail = '') {
  checks += 1;
  if (ok) {
    console.log('  ✓ ' + label);
  } else {
    failures += 1;
    console.error('  ✗ ' + label + (detail ? ' :: ' + detail : ''));
  }
}

const js = value => JSON.stringify(value);
const urlFor = entry => appBase + entry.href.replace(/^\.\//, '');

async function waitFor(session, expression, {attempts = 160, interval = 100} = {}) {
  for (let i = 0; i < attempts; i += 1) {
    if (await session.evaluate(expression) === true) return true;
    await sleep(interval);
  }
  return false;
}

async function goto(session, url, readyExpression, label) {
  session.events.length = 0;
  await session.goto(url);
  const ready = await waitFor(session, readyExpression, {attempts: 240});
  if (ready) await sleep(350);
  check(ready, label + ': page initialized');
  return ready;
}

const NAV_READY = `document.querySelectorAll('.unified-links a[data-nav-primary]').length === 6 && !!document.querySelector('.unified-more > summary')`;
const PLAYGROUND_READY = `document.documentElement.dataset.cfHydrated === '1' && !!document.querySelector('.code-input') && !!document.querySelector('#run') && document.querySelectorAll('.unified-links a[data-nav-primary]').length === 6`;

async function pressKey(session, key) {
  const map = {
    Enter: {code: 'Enter', vk: 13, text: '\r'},
    Escape: {code: 'Escape', vk: 27, text: ''},
    Tab: {code: 'Tab', vk: 9, text: ''}
  };
  const spec = map[key];
  await session.page('Input.dispatchKeyEvent', {type: 'keyDown', key, code: spec.code, windowsVirtualKeyCode: spec.vk, nativeVirtualKeyCode: spec.vk, ...(spec.text ? {text: spec.text} : {})});
  await session.page('Input.dispatchKeyEvent', {type: 'keyUp', key, code: spec.code, windowsVirtualKeyCode: spec.vk, nativeVirtualKeyCode: spec.vk});
}

async function pointOf(session, selector, {scroll = true} = {}) {
  return session.evaluate(`(() => {
    const el = document.querySelector(${js(selector)});
    if (!el) return null;
    if (${scroll}) el.scrollIntoView({block: 'center', inline: 'center', behavior: 'instant'});
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return null;
    const x = r.x + r.width / 2, y = r.y + r.height / 2;
    const hit = document.elementFromPoint(x, y);
    return {x, y, ok: Boolean(hit && (hit === el || el.contains(hit) || hit.contains(el)))};
  })()`);
}

async function clickPoint(session, point, settle = 300) {
  await session.page('Input.dispatchMouseEvent', {type: 'mousePressed', x: point.x, y: point.y, button: 'left', clickCount: 1});
  await session.page('Input.dispatchMouseEvent', {type: 'mouseReleased', x: point.x, y: point.y, button: 'left', clickCount: 1});
  await sleep(settle);
}

async function click(session, selector, settle = 300) {
  const point = await pointOf(session, selector);
  if (!point) throw new Error('No visible control: ' + selector);
  if (!point.ok) throw new Error('Control is covered: ' + selector);
  await clickPoint(session, point, settle);
  return point;
}

const METRICS = `(() => {
  const rect = selector => {
    const el = document.querySelector(selector);
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return {x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height)};
  };
  return {
    header: rect('body > header.unified-header'),
    nav: rect('.unified-nav'),
    switch: rect('.workspace-switch'),
    editor: rect('.editor-panel') || rect('.code-editor') || rect('.learn-workbench'),
    scrollY: Math.round(scrollY),
    docW: document.documentElement.scrollWidth,
    innerW: innerWidth
  };
})()`;

function rectsClose(a, b, tolerance = 1) {
  if (!a || !b) return a === b;
  return ['x', 'y', 'w', 'h'].every(key => Math.abs(a[key] - b[key]) <= tolerance);
}

async function metrics(session) {
  return session.evaluate(METRICS);
}

async function settle(session, {maxSteps = 16, interval = 160} = {}) {
  let last = '';
  for (let i = 0; i < maxSteps; i += 1) {
    const signature = await session.evaluate(`(() => {
      const rect = sel => { const el = document.querySelector(sel); if (!el) return null; const r = el.getBoundingClientRect(); return [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)]; };
      return JSON.stringify([rect('.unified-nav'), rect('.unified-actions'), document.querySelectorAll('.unified-actions > *').length]);
    })()`);
    if (signature && signature === last) return signature;
    last = signature;
    await sleep(interval);
  }
  return last;
}

// The shell mounts app attributes and the free-AI nudge after the first trusted
// gesture. Trigger that once so measurements happen on the settled header.
async function primeHeader(session) {
  await pressKey(session, 'Tab');
  await waitFor(session, `!!document.querySelector('.attr-toggle, #app-attributes')`, {attempts: 100});
  await settle(session);
  await sleep(220);
}

async function checkStable(session, before, label, {navWidth = true} = {}) {
  const after = await metrics(session);
  check(rectsClose(before.header, after.header), `${label}: header does not jump`, `${js(before.header)} -> ${js(after.header)}`);
  const navStable = navWidth
    ? rectsClose(before.nav, after.nav)
    : Boolean(before.nav && after.nav && Math.abs(before.nav.x - after.nav.x) <= 1 && Math.abs(before.nav.y - after.nav.y) <= 1 && Math.abs(before.nav.h - after.nav.h) <= 1);
  check(navStable, `${label}: nav row does not jump`, `${js(before.nav)} -> ${js(after.nav)}`);
  check(before.scrollY === after.scrollY, `${label}: scroll position is stable`, `${before.scrollY} -> ${after.scrollY}`);
  return after;
}

async function checkViewport(session, viewport, {deepNavigation}) {
  console.log(`\nViewport ${viewport.name} ${viewport.width}x${viewport.height}`);
  await session.page('Emulation.setDeviceMetricsOverride', {width: viewport.width, height: viewport.height, deviceScaleFactor: 1, mobile: false});
  await session.page('Emulation.setEmulatedMedia', {features: [{name: 'prefers-reduced-motion', value: 'no-preference'}]});

  // ---------- Learn navigation, icons, focus, menu animation ----------
  await goto(session, appBase + 'learn.html?lesson=welcome&language=javascript', NAV_READY, 'Learn');
  await settle(session);
  await primeHeader(session);
  check(await session.evaluate(`matchMedia('(prefers-reduced-motion: no-preference)').matches === true`), 'motion emulation starts at no-preference');
  check(await session.evaluate(`document.documentElement.scrollWidth <= innerWidth + 1`), 'Learn has no horizontal overflow');

  const welcomeState = await session.evaluate(`(() => {
    const current = document.querySelector('.unified-links a[data-nav-primary][aria-current="page"]');
    const forge = document.querySelector('.unified-more a[href*="forge-line-keeper-lamp"]');
    const summary = document.querySelector('.unified-more > summary');
    return {
      current: current?.querySelector('.unified-nav-label')?.textContent.trim() || '',
      currentVisible: Boolean(current && current.getClientRects().length),
      forgeCurrent: forge?.getAttribute('aria-current') || null,
      summaryCurrent: summary?.classList.contains('is-current') || false
    };
  })()`);
  check(welcomeState.current === 'Learn', 'Learn page marks the Learn primary link current', js(welcomeState));
  check(welcomeState.forgeCurrent === null, 'Forge Line is not current on the welcome lesson', js(welcomeState));
  check(welcomeState.summaryCurrent === !welcomeState.currentVisible, 'More current state follows any hidden current primary link', js(welcomeState));

  // Open More with keyboard Enter and inspect the panel animation.
  await session.evaluate(`document.querySelector('.unified-more > summary').focus(); true`);
  const beforeMenu = await metrics(session);
  await pressKey(session, 'Enter');
  await sleep(25);
  const menuAnimation = await session.evaluate(`(() => {
    const menu = document.querySelector('.unified-more > div');
    const style = getComputedStyle(menu);
    const animations = [...(menu.getAnimations?.({subtree: false}) || [])].map(animation => ({
      name: animation.animationName,
      state: animation.playState,
      keys: animation.effect.getKeyframes().map(frame => Object.keys(frame).filter(key => !['offset', 'computedOffset', 'easing', 'composite'].includes(key)))
    }));
    return {open: document.querySelector('.unified-more')?.open, display: style.display, animationName: style.animationName, duration: style.animationDuration, animations};
  })()`);
  check(menuAnimation.open === true, 'Enter opens the More menu', js(menuAnimation));
  check(menuAnimation.animationName === 'cf-nav-menu-in', 'More panel uses the shared menu entrance animation', js(menuAnimation));
  const layoutMotionKeys = menuAnimation.animations.flatMap(animation => animation.keys.flat());
  check(menuAnimation.animations.every(animation => animation.keys.flat().every(key => ['opacity', 'transform'].includes(key))), 'More menu animation only changes opacity and transform', js(menuAnimation.animations));
  check(!layoutMotionKeys.some(key => /height|width|padding|margin|top|left|right|bottom|font|grid/.test(key)), 'More menu animation has no layout properties', js(layoutMotionKeys));
  await sleep(220);
  await checkStable(session, beforeMenu, 'More menu open');
  check(await session.evaluate(`document.querySelector('.unified-more')?.open === true`), 'More menu stays open after animation');
  const menuBox = await session.evaluate(`(() => { const r = document.querySelector('.unified-more > div')?.getBoundingClientRect(); return r ? {left: r.left, right: r.right, top: r.top, bottom: r.bottom} : null; })()`);
  check(Boolean(menuBox && menuBox.left >= -1 && menuBox.right <= viewport.width + 1 && menuBox.top >= 0 && menuBox.bottom <= viewport.height + 1), 'More menu fits inside the viewport', js(menuBox));

  // Icons and labels for every destination.
  const navInfo = await session.evaluate(`(() => {
    const labelOf = el => (el.querySelector('.unified-nav-label')?.textContent || el.textContent || '').trim();
    const linkInfo = el => {
      const icon = el.querySelector(':scope > .unified-nav-icon');
      const rect = icon?.getBoundingClientRect();
      const style = icon ? getComputedStyle(icon) : null;
      return {
        label: labelOf(el),
        href: el.getAttribute('href') || '',
        tag: el.tagName,
        icon: Boolean(icon),
        viewBox: icon?.getAttribute('viewBox') || '',
        hidden: icon?.getAttribute('aria-hidden') || '',
        iconText: icon?.textContent.trim() || '',
        cssW: style?.width || '',
        cssH: style?.height || '',
        w: Math.round(rect?.width || 0),
        h: Math.round(rect?.height || 0),
        visible: Boolean(el.getClientRects().length && el.getBoundingClientRect().width > 1),
        focusable: el.tabIndex >= 0 && !el.disabled && !el.closest('[hidden]')
      };
    };
    const links = [...document.querySelectorAll('.unified-links a[data-nav-primary], .unified-more > div a[href]')].map(linkInfo);
    const summary = document.querySelector('.unified-more > summary');
    const sIcon = summary?.querySelector(':scope > .unified-nav-icon');
    const actions = [...document.querySelectorAll('.unified-more-display')].map(button => {
      const icon = button.querySelector('.unified-nav-icon');
      const rect = icon?.getBoundingClientRect();
      const style = icon ? getComputedStyle(icon) : null;
      return {label: labelOf(button), icon: Boolean(icon), viewBox: icon?.getAttribute('viewBox') || '', hidden: icon?.getAttribute('aria-hidden') || '', iconText: icon?.textContent.trim() || '', cssW: style?.width || '', cssH: style?.height || '', w: Math.round(rect?.width || 0), h: Math.round(rect?.height || 0), visible: Boolean(button.getClientRects().length)};
    });
    return {
      links,
      summary: {icon: Boolean(sIcon), viewBox: sIcon?.getAttribute('viewBox') || '', hidden: sIcon?.getAttribute('aria-hidden') || '', iconText: sIcon?.textContent.trim() || '', cssW: sIcon ? getComputedStyle(sIcon).width : '', cssH: sIcon ? getComputedStyle(sIcon).height : '', w: Math.round(sIcon?.getBoundingClientRect().width || 0), h: Math.round(sIcon?.getBoundingClientRect().height || 0)},
      actions,
      iconCount: document.querySelectorAll('.unified-nav-icon').length
    };
  })()`);
  const destinationLabels = [...new Set(entries.map(entry => entry.name))];
  const missingEntries = destinationLabels.filter(name => !navInfo.links.some(link => link.label === name));
  check(missingEntries.length === 0, 'shared nav contains every destination label', missingEntries.join(', '));
  const iconless = navInfo.links.filter(link => !link.icon || link.viewBox !== '0 0 24 24' || link.hidden !== 'true' || link.iconText !== '' || link.cssW !== '15px' || link.cssH !== '15px');
  check(iconless.length === 0, 'every destination link has the shared 15px stroke icon', js(iconless.slice(0, 3)));
  const visibleIconMismatch = navInfo.links.filter(link => link.visible && (link.w !== 15 || link.h !== 15));
  check(visibleIconMismatch.length === 0, 'visible destination icons render at 15x15', js(visibleIconMismatch.slice(0, 3)));
  check(navInfo.summary.icon && navInfo.summary.viewBox === '0 0 24 24' && navInfo.summary.hidden === 'true' && navInfo.summary.iconText === '' && navInfo.summary.cssW === '15px' && navInfo.summary.cssH === '15px' && navInfo.summary.w === 15 && navInfo.summary.h === 15, 'More summary uses the same 15px icon', js(navInfo.summary));
  const actionMismatch = navInfo.actions.filter(action => !action.icon || action.viewBox !== '0 0 24 24' || action.hidden !== 'true' || action.iconText !== '' || action.cssW !== '15px' || action.cssH !== '15px' || (action.visible && (action.w !== 15 || action.h !== 15)));
  check(actionMismatch.length === 0, 'More action buttons use the same 15px icons', js(actionMismatch));
  check(navInfo.links.every(link => link.focusable || !link.visible), 'every visible destination link is focusable');

  // Every visible destination link and action has the same keyboard focus ring.
  const focusInfo = await session.evaluate(`(() => {
    const labelOf = el => (el.querySelector('.unified-nav-label')?.textContent || el.textContent || '').trim().slice(0, 32);
    const chosen = [...document.querySelectorAll('.unified-links a[data-nav-primary], .unified-more > summary, .unified-more > div :is(a, button)')]
      .filter(el => el.getClientRects().length && el.getBoundingClientRect().width > 1);
    const out = [];
    for (const el of chosen) {
      el.focus({preventScroll: true});
      const style = getComputedStyle(el);
      out.push({label: labelOf(el), focusVisible: el.matches(':focus-visible'), outline: style.outlineStyle + ' ' + style.outlineWidth + ' ' + style.outlineColor, offset: style.outlineOffset});
    }
    return out;
  })()`);
  check(focusInfo.length >= 8, 'visible navigation entries were focus-checked', String(focusInfo.length));
  const badFocus = focusInfo.filter(item => !item.focusVisible || item.outline !== 'solid 2px rgb(248, 207, 129)' || item.offset !== '2px');
  check(badFocus.length === 0, 'every navigation entry shows the same visible focus ring', js(badFocus.slice(0, 4)));

  // Keyboard Tab moves from the search box into the menu links.
  await session.evaluate(`document.querySelector('.unified-more .workspace-search')?.focus(); true`);
  await pressKey(session, 'Tab');
  const tabState = await session.evaluate(`(() => { const active = document.activeElement; const menu = document.querySelector('.unified-more'); return {tag: active?.tagName, label: (active?.querySelector?.('.unified-nav-label')?.textContent || active?.textContent || '').trim().slice(0, 32), inside: Boolean(menu?.contains(active))}; })()`);
  check(tabState.inside === true, 'Tab from menu search reaches a menu entry', js(tabState));

  // In-page anchor destination: Languages & runtimes opens the runtime picker.
  const anchorClicked = await session.evaluate(`(() => { const link = document.querySelector('.unified-more a[href="#runtimes"]'); if (!link) return false; link.click(); return true; })()`);
  const pickerReady = anchorClicked ? await waitFor(session, `!!document.querySelector('dialog.runtime-picker[open]')`, {attempts: 80}) : false;
  check(pickerReady, 'Languages & runtimes opens the runtime picker without leaving the page', String(pickerReady));
  if (pickerReady) {
    await session.evaluate(`document.querySelector('dialog.runtime-picker')?.close(); true`);
    await sleep(100);
  }

  // Re-open and close More with keyboard; Escape returns focus to the summary.
  if (!(await session.evaluate(`document.querySelector('.unified-more')?.open === true`))) {
    await session.evaluate(`document.querySelector('.unified-more > summary').focus(); true`);
    await pressKey(session, 'Enter');
    await sleep(200);
  }
  await pressKey(session, 'Escape');
  await sleep(120);
  const closedState = await session.evaluate(`(() => ({open: document.querySelector('.unified-more')?.open, focusSummary: document.activeElement === document.querySelector('.unified-more > summary')}))()`);
  check(closedState.open === false && closedState.focusSummary === true, 'Escape closes More and returns focus to its summary', js(closedState));

  // More menu opens from a keyboard tap at phone width and no overflow appears.
  const closedWidth = await session.evaluate(`({scrollW: document.documentElement.scrollWidth, innerW: innerWidth})`);
  check(closedWidth.scrollW <= closedWidth.innerW + 1, 'header stays within the viewport with the menu closed', js(closedWidth));

  // Forge Line query current state.
  await goto(session, appBase + 'learn.html?lesson=forge-line-keeper-lamp&language=javascript', NAV_READY, 'Learn Forge Line');
  const forgeState = await session.evaluate(`(() => {
    const forge = document.querySelector('.unified-more a[href*="forge-line-keeper-lamp"]');
    const welcomeCurrent = document.querySelector('.unified-links a[data-nav-primary][aria-current="page"]');
    return {forgeCurrent: forge?.getAttribute('aria-current') || null, forgeLabel: forge?.querySelector('.unified-nav-label')?.textContent.trim() || '', primary: welcomeCurrent?.querySelector('.unified-nav-label')?.textContent.trim() || ''};
  })()`);
  check(forgeState.forgeCurrent === 'page' && forgeState.forgeLabel === 'The Forge Line', 'Forge Line is current only on its matching lesson query', js(forgeState));
  check(forgeState.primary === 'Learn', 'Learn primary link stays marked current on its lesson', js(forgeState));

  // More page current state on Learning Lab.
  await goto(session, appBase + 'learning-lab.html', NAV_READY, 'Learning Lab');
  const moreState = await session.evaluate(`(() => {
    const summary = document.querySelector('.unified-more > summary');
    const current = [...document.querySelectorAll('.unified-more a[aria-current="page"]')].map(a => a.querySelector('.unified-nav-label')?.textContent.trim() || '');
    return {summaryCurrent: summary?.classList.contains('is-current') || false, summaryLabel: summary?.getAttribute('aria-label') || '', current};
  })()`);
  check(moreState.summaryCurrent === true, 'More summary is marked current on a More destination', js(moreState));
  check(moreState.current.includes('Learning Lab'), 'Learning Lab link is marked current', js(moreState));
  check(await session.evaluate(`document.querySelectorAll('.unified-links a[data-nav-primary][aria-current="page"]').length === 0`), 'no primary link is marked current on a More destination');

  // ---------- Playground result reveal motion ----------
  await goto(session, appBase, PLAYGROUND_READY, 'Playground');
  await settle(session);
  await sleep(400);
  await primeHeader(session);
  check(await session.evaluate(`getComputedStyle(document.querySelector('.ws-dock')).animationName === 'cf-shell-panel-in'`), 'shared dock uses the panel-in animation', await session.evaluate(`getComputedStyle(document.querySelector('.ws-dock')).animationName`));
  const editorReady = await session.evaluate(`(() => {
    const input = document.querySelector('.code-input');
    if (!input) return false;
    input.focus();
    const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set;
    setter.call(input, 'puts 6 * 7');
    input.dispatchEvent(new Event('input', {bubbles: true}));
    input.dispatchEvent(new Event('change', {bubbles: true}));
    return input.value === 'puts 6 * 7';
  })()`);
  check(editorReady, 'Playground editor accepts the motion-test draft');
  await sleep(250);
  const runPoint = await pointOf(session, '#run');
  check(Boolean(runPoint && runPoint.ok), 'Playground Run is visible and uncovered');
  await sleep(80);
  const beforeRun = await metrics(session);
  await clickPoint(session, runPoint, 25);
  const resultAnimation = await session.evaluate(`(() => {
    const panel = [...document.querySelectorAll('.playground-visualizer > .output-panel:not([hidden]), .playground-visualizer > .live-preview:not([hidden])')].find(el => el.getBoundingClientRect().width > 1);
    if (!panel) return {panel: null, animations: []};
    const animations = [...panel.getAnimations({subtree: true})].map(animation => ({
      name: animation.animationName || '',
      state: animation.playState,
      keys: animation.effect.getKeyframes().map(frame => Object.keys(frame).filter(key => !['offset', 'computedOffset', 'easing', 'composite'].includes(key)))
    })).filter(animation => animation.state === 'running' || animation.name === 'cf-shell-result-in');
    return {panel: panel.className, animations};
  })()`);
  check(resultAnimation.animations.some(animation => animation.name === 'cf-shell-result-in'), 'result reveal starts the shared result animation', js(resultAnimation));
  check(resultAnimation.animations.every(animation => animation.keys.flat().every(key => ['opacity', 'transform'].includes(key))), 'result reveal animates only opacity and transform', js(resultAnimation.animations));
  await checkStable(session, beforeRun, 'result reveal (first frame)', {navWidth: false});
  const ran = await waitFor(session, `[...document.querySelectorAll('#live-preview-output, #output')].some(el => el.textContent.includes('42'))`, {attempts: 100});
  check(ran, 'Playground Run shows 42 during the motion check');
  await sleep(180);
  await checkStable(session, beforeRun, 'result reveal (settled)', {navWidth: false});
  check(await session.evaluate(`document.documentElement.scrollWidth <= innerWidth + 1`), 'Playground stays within the viewport after Run');

  // ---------- Reduced motion ----------
  await session.page('Emulation.setEmulatedMedia', {features: [{name: 'prefers-reduced-motion', value: 'reduce'}]});
  await sleep(80);
  await goto(session, appBase, PLAYGROUND_READY, 'Playground reduced motion');
  await settle(session);
  await sleep(500);
  await primeHeader(session);
  check(await session.evaluate(`matchMedia('(prefers-reduced-motion: reduce)').matches === true`), 'reduced-motion emulation is active');
  check(await session.evaluate(`getComputedStyle(document.querySelector('.ws-dock')).animationName === 'none'`), 'reduced motion disables the dock animation');
  const reducedSummary = await pointOf(session, '.unified-more > summary');
  if (reducedSummary) await clickPoint(session, reducedSummary, 35);
  const reducedMenu = await session.evaluate(`(() => { const menu = document.querySelector('.unified-more > div'); return {open: document.querySelector('.unified-more')?.open === true, animationName: getComputedStyle(menu).animationName, animations: menu.getAnimations?.({subtree: false}).length || 0}; })()`);
  check(reducedMenu.open === true, 'More menu still opens with reduced motion', js(reducedMenu));
  check(reducedMenu.animationName === 'none' && reducedMenu.animations === 0, 'reduced motion disables the More menu animation', js(reducedMenu));
  await pressKey(session, 'Escape');
  await sleep(80);
  const liveTab = await session.evaluate(`(() => { const b = [...document.querySelectorAll('.live-preview-tabs button')].find(el => /Run & atlas/i.test(el.textContent) || /^Run$/i.test(el.textContent.trim())); if (!b) return null; const r = b.getBoundingClientRect(); return {x: r.x + r.width / 2, y: r.y + r.height / 2}; })()`);
  if (liveTab) {
    await clickPoint(session, liveTab, 80);
    const reducedResult = await session.evaluate(`(() => { const panel = [...document.querySelectorAll('.playground-visualizer > .output-panel:not([hidden]), .playground-visualizer > .live-preview:not([hidden])')].find(el => el.getBoundingClientRect().width > 1); return {visible: Boolean(panel), animations: panel ? panel.getAnimations({subtree: true}).length : -1}; })()`);
    check(reducedResult.visible === true, 'result tab still switches with reduced motion', js(reducedResult));
    check(reducedResult.animations === 0, 'reduced motion disables result reveal animation', js(reducedResult));
  }

  // ---------- Motion off (attribute) under normal media ----------
  await session.page('Emulation.setEmulatedMedia', {features: [{name: 'prefers-reduced-motion', value: 'no-preference'}]});
  await goto(session, appBase, PLAYGROUND_READY, 'Playground motion off');
  await settle(session);
  await sleep(400);
  await primeHeader(session);
  await session.evaluate(`document.documentElement.dataset.motion = 'off'; true`);
  check(await session.evaluate(`document.documentElement.dataset.motion === 'off'`), 'data-motion=off stays set after shell hydration');
  check(await session.evaluate(`getComputedStyle(document.querySelector('.ws-dock')).animationName === 'none'`), 'data-motion=off disables the dock animation');
  const offSummary = await pointOf(session, '.unified-more > summary');
  if (offSummary) await clickPoint(session, offSummary, 35);
  const motionOffMenu = await session.evaluate(`(() => { const menu = document.querySelector('.unified-more > div'); return {open: document.querySelector('.unified-more')?.open === true, animationName: getComputedStyle(menu).animationName, animations: menu.getAnimations?.({subtree: false}).length || 0}; })()`);
  check(motionOffMenu.open === true, 'More menu still opens with data-motion=off', js(motionOffMenu));
  check(motionOffMenu.animationName === 'none' && motionOffMenu.animations === 0, 'data-motion=off disables the More menu animation', js(motionOffMenu));
  await pressKey(session, 'Escape');
  await session.evaluate(`document.documentElement.dataset.motion = 'on'; true`);

  const errors = session.consoleErrors();
  check(errors.length === 0, 'no runtime console errors in this viewport', errors.slice(0, 3).join(' | '));

  if (deepNavigation) {
    // ---------- Every routed destination renders the shared nav with current state ----------
    for (const entry of routed) {
      session.events.length = 0;
      await session.goto(urlFor(entry));
      const ready = await waitFor(session, NAV_READY, {attempts: 220});
      check(ready, `destination ${entry.name} (${entry.section}) mounts shared nav`, entry.href);
      if (!ready) continue;
      await sleep(250);
      const current = await session.evaluate(`(() => [...document.querySelectorAll('.unified-nav [aria-current="page"]')].map(el => (el.querySelector('.unified-nav-label')?.textContent || el.textContent || '').trim()))()`);
      check(current.includes(entry.name), `destination ${entry.name}: current-page state is correct`, js(current));
      const pageErrors = session.consoleErrors();
      check(pageErrors.length === 0, `destination ${entry.name}: no runtime console errors`, pageErrors.slice(0, 2).join(' | '));
      const overflow = await session.evaluate(`document.documentElement.scrollWidth > innerWidth + 1`);
      check(overflow === false, `destination ${entry.name}: no horizontal overflow`);
    }
    // Standalone pages keep their own header by design; still verify they resolve cleanly.
    for (const entry of standalone) {
      session.events.length = 0;
      await session.goto(urlFor(entry));
      const loaded = await session.evaluate(`document.readyState === 'complete' && Boolean(document.querySelector('body > header'))`);
      check(loaded, `standalone destination ${entry.name} resolves with its own header`, entry.href);
      const hasNav = await session.evaluate(`Boolean(document.querySelector('.unified-header, .unified-nav'))`);
      check(hasNav === false, `standalone destination ${entry.name} is documented as not mounting the shared nav`, entry.href);
    }
  }
}

// ---------- HTTP status for every destination ----------
console.log(`Destination inventory: ${entries.length} entries (${routed.length} routed, ${standalone.length} standalone, ${anchor.length} in-page anchor)`);
for (const entry of entries) {
  if (entry.href.startsWith('#')) continue;
  let status = 0;
  let detail = '';
  try {
    const response = await fetch(urlFor(entry), {redirect: 'follow'});
    status = response.status;
    detail = response.url;
  } catch (error) {
    detail = error.message;
  }
  check(status === 200, `HTTP 200: ${entry.name} (${entry.href})`, `status=${status} ${detail}`);
}
for (const entry of anchor) {
  check(entry.href === '#runtimes' && entry.name === 'Languages & runtimes', `in-page anchor ${entry.name} is wired to the runtime picker`, entry.href);
}

for (const viewport of [
  {name: 'phone', width: 390, height: 844, deepNavigation: false},
  {name: 'desktop', width: 1440, height: 900, deepNavigation: true}
]) {
  const session = await openBrowser({url: 'about:blank', width: viewport.width, height: viewport.height, settleMs: 400});
  try {
    await checkViewport(session, viewport, {deepNavigation: viewport.deepNavigation});
  } catch (error) {
    check(false, `${viewport.name} check stopped`, error.message);
  } finally {
    await session.close();
  }
}

console.log(`\nDestination list checked:\n${entries.map(entry => `  - ${entry.section}: ${entry.name} (${entry.href})${STANDALONE.has(entry.page) ? ' [standalone]' : ''}`).join('\n')}`);
console.log(`\nFLOW06 shell check finished: ${checks} checks, ${failures} failed.`);
if (failures) process.exit(1);
