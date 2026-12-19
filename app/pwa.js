// Install Codefield as an app. The service worker keeps a small shell, run
// workers and the static build available; the page still loads its routes
// normally. Signed-out data stays on this device.
const isStandalone = () =>
  window.matchMedia?.('(display-mode: standalone)').matches
  || window.navigator.standalone === true;
const isApplePhone = () =>
  /iphone|ipad|ipod/i.test(navigator.userAgent)
  || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const isAndroidPhone = () => /android/i.test(navigator.userAgent);
const isPhoneWidth = () =>
  window.matchMedia?.('(max-width: 900px)').matches
  && (window.matchMedia?.('(pointer: coarse)').matches || isApplePhone() || isAndroidPhone());
const appShellPage = () => (location.pathname.split('/').pop() || 'index.html').replace(/\.html$/, '') + '.html';
const APP_SHELL_PAGES = new Set([
  'index.html', 'problems-v2.html', 'practice.html', 'learn.html', 'learn-v2.html'
]);
const APP_SHELL_TITLES = {
  'index.html': 'Playground',
  'problems-v2.html': 'Practice',
  'practice.html': 'Practice',
  'learn.html': 'Learn',
  'learn-v2.html': 'Learn'
};
if (isStandalone()) document.documentElement.classList.add('cf-standalone');
let deferredInstallPrompt = null;
let installEntry = null;
let installBanner = null;
let installStyleAdded = false;
let nativeStyleAdded = false;
let nativeShellMounted = false;
let nativeFixedObserver = null;
let nativeBodyPaddingSaved = null;
const nativeFixedSaved = new Map();

function addNativeStyle() {
  if (nativeStyleAdded || !document.head) return;
  nativeStyleAdded = true;
  const style = document.createElement('style');
  style.id = 'cf-native-style';
  style.textContent = `
html.cf-standalone{-webkit-text-size-adjust:100%;background:#0c101a}
html.cf-standalone body{overscroll-behavior-y:none;-webkit-tap-highlight-color:transparent}
html.cf-standalone :is(body>header,.cf-appbar,.cf-app-title){-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
html.cf-standalone :is(button,a,summary,select){touch-action:manipulation}
html.cf-app-shell body{padding-bottom:calc(64px + env(safe-area-inset-bottom,0px))!important}
html.cf-app-shell :is(body>main,body>.practice-shell,body>.learn-shell){margin-left:env(safe-area-inset-left,0px)!important;margin-right:env(safe-area-inset-right,0px)!important;width:auto!important;max-width:100%!important;min-width:0!important;box-sizing:border-box!important}
html.cf-app-shell body>header.top,html.cf-app-shell body>header.unified-header{padding-left:max(8px,env(safe-area-inset-left,0px))!important;padding-right:max(8px,env(safe-area-inset-right,0px))!important;padding-top:calc(6px + env(safe-area-inset-top,0px))!important;height:auto!important;min-height:calc(56px + env(safe-area-inset-top,0px))!important}
html.cf-app-shell body>header .brand,html.cf-app-shell body>header .sig-page-label,html.cf-app-shell body>header .unified-links,html.cf-app-shell body>header .unified-more>summary{display:none!important}
html.cf-app-shell body>header .unified-nav{flex:0 0 auto!important;width:0!important;min-width:0!important;overflow:visible!important}
html.cf-app-shell body>header .unified-more{width:0!important;margin:0!important}
html.cf-app-shell body>header .unified-more>div{position:fixed!important;top:calc(64px + env(safe-area-inset-top,0px))!important;right:max(8px,env(safe-area-inset-right,0px))!important;left:max(8px,env(safe-area-inset-left,0px))!important;bottom:auto!important;width:auto!important;max-width:none!important;max-height:calc(100dvh - 164px - env(safe-area-inset-top,0px) - env(safe-area-inset-bottom,0px))!important;overflow:auto!important;overscroll-behavior:contain!important;z-index:95!important;background:#1a1229!important;border-radius:14px!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important;-webkit-overflow-scrolling:touch}
html.cf-app-shell body>header .unified-more>div :is(a,.unified-more-display,.motion-more-toggle){min-height:44px!important;padding:7px 11px!important;font-size:14px!important}
html.cf-app-shell body>header .focus-toggle{margin-left:6px!important}
html.cf-app-shell body>header .focus-toggle::before{content:none!important}
html.cf-app-shell body>header :is(button,a):active{opacity:.82}
@media(prefers-reduced-motion:no-preference){html.cf-app-shell body>header .unified-more[open]>div{animation:cf-more-in .16s ease-out}}
@keyframes cf-more-in{from{opacity:0;transform:translateY(-4px)}to{opacity:1;transform:none}}
.cf-app-title{display:none;flex:1 1 auto;min-width:0;overflow:hidden;color:#f4f8ff;font:750 15px/1.2 system-ui,sans-serif;letter-spacing:-.02em;white-space:nowrap;text-overflow:ellipsis}
html.cf-app-shell .cf-app-title{display:block}
.cf-appbar{display:none;position:fixed;left:0;right:0;bottom:0;z-index:90;box-sizing:border-box;grid-template-columns:repeat(4,minmax(0,1fr));align-items:stretch;gap:2px;padding:5px max(6px,env(safe-area-inset-left,0px)) calc(5px + env(safe-area-inset-bottom,0px)) max(6px,env(safe-area-inset-right,0px));border-top:1px solid rgba(255,255,255,.09);background:rgba(12,17,25,.9);backdrop-filter:blur(22px) saturate(150%);-webkit-backdrop-filter:blur(22px) saturate(150%);box-shadow:0 -8px 24px rgba(0,0,0,.22)}
html.cf-app-shell .cf-appbar{display:grid}
.cf-appbar a,.cf-appbar button{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;min-width:0;min-height:46px;padding:4px 2px;border:0;border-radius:10px;background:transparent;color:#8294a6;font:650 9.5px/1.1 system-ui,sans-serif;text-decoration:none;cursor:pointer;-webkit-appearance:none;appearance:none;transition:background .12s ease,color .12s ease,transform .12s ease}
.cf-appbar svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.cf-appbar a[aria-current="page"],.cf-appbar button[aria-expanded="true"]{color:#d7ffed;background:linear-gradient(180deg,rgba(168,236,211,.14),rgba(168,236,211,.03))}
.cf-appbar a[aria-current="page"] svg,.cf-appbar button[aria-expanded="true"] svg{filter:drop-shadow(0 0 8px rgba(168,236,211,.35))}
.cf-appbar :is(a,button):active{transform:scale(.94);opacity:.82}
.cf-appbar span{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.cf-appbar{transition:transform .18s ease,opacity .18s ease}
html.cf-keyboard .cf-appbar{transform:translateY(110%);opacity:0;pointer-events:none}
@media(prefers-reduced-motion:reduce){.cf-appbar,.cf-appbar :is(a,button){transition:none}}
`;
  document.head.append(style);
}

function setNativeFixedOffsets(on) {
  if (!nativeShellMounted && on) return;
  const selector = '#run,#practice-status-strip,.cf-term-launch,#practice-insights,#cf-update-ready,.brain-launch,.brain-nudge';
  for (const node of document.querySelectorAll(selector)) {
    const sideProps = node.matches('#practice-status-strip') ? ['padding-left', 'padding-right']
      : node.matches('.cf-term-launch') ? ['left']
      : node.matches('#run') ? ['right'] : [];
    if (on) {
      if (!nativeFixedSaved.has(node)) {
        const props = {};
        for (const name of ['bottom', ...sideProps]) {
          props[name] = {value: node.style.getPropertyValue(name), priority: node.style.getPropertyPriority(name)};
        }
        nativeFixedSaved.set(node, props);
      }
      const extra = node.matches('#practice-insights') ? 40 : node.matches('#run,.brain-launch,.brain-nudge,#cf-update-ready') ? 8 : 2;
      node.style.setProperty('bottom', 'calc(' + (58 + extra) + 'px + env(safe-area-inset-bottom, 0px))', 'important');
      if (node.matches('#practice-status-strip')) {
        node.style.setProperty('padding-right', 'max(10px, env(safe-area-inset-right, 0px))', 'important');
      }
      if (node.matches('.cf-term-launch')) node.style.setProperty('left', 'max(8px, env(safe-area-inset-left, 0px))', 'important');
      if (node.matches('#run')) node.style.setProperty('right', 'max(10px, env(safe-area-inset-right, 0px))', 'important');
    } else {
      const saved = nativeFixedSaved.get(node);
      if (!saved) continue;
      for (const [name, original] of Object.entries(saved)) {
        if (original.value) node.style.setProperty(name, original.value, original.priority);
        else node.style.removeProperty(name);
      }
      nativeFixedSaved.delete(node);
    }
  }
  if (!on) return;
  const strip = document.querySelector('#practice-status-strip');
  const term = document.querySelector('.cf-term-launch');
  if (strip && term && getComputedStyle(strip).display !== 'none' && getComputedStyle(term).display !== 'none') {
    const paddingLeft = Math.max(49, Math.ceil(term.getBoundingClientRect().right + 8));
    strip.style.setProperty('padding-left', paddingLeft + 'px', 'important');
  }
}

function watchNativeFixed() {
  if (nativeFixedObserver || !document.body) return;
  const relevant = '#practice-insights,#cf-update-ready,.brain-launch,.brain-nudge';
  // Output and editor updates fire many times while a program runs. Only
  // rescan when one of the late, position-fixed controls actually appears.
  nativeFixedObserver = new MutationObserver(records => {
    if (!nativeShellMounted) return;
    for (const record of records) {
      for (const node of record.addedNodes) {
        if (node.nodeType === 1 && (node.matches?.(relevant) || node.querySelector?.(relevant))) {
          setNativeFixedOffsets(true);
          return;
        }
      }
    }
  });
  nativeFixedObserver.observe(document.body, {childList: true, subtree: true});
}

const APP_ICONS = {
  playground: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m8.5 7-5 5 5 5M15.5 7l5 5-5 5"/></svg>',
  practice: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8"/><path d="m8.5 12 2.2 2.2 4.8-5"/></svg>',
  learn: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H11v17H6.5A2.5 2.5 0 0 0 4 22Z"/><path d="M20 5.5A2.5 2.5 0 0 0 17.5 3H13v17h4.5A2.5 2.5 0 0 1 20 22Z"/></svg>',
  more: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="19" cy="12" r="1.4"/></svg>'
};

function nativeTab(name, label, href, current) {
  const item = document.createElement('a');
  item.href = href;
  item.innerHTML = APP_ICONS[name] + '<span>' + label + '</span>';
  item.setAttribute('aria-label', label);
  if (current) item.setAttribute('aria-current', 'page');
  return item;
}

function removeNativeShell() {
  if (!nativeShellMounted) return;
  nativeShellMounted = false;
  document.documentElement.classList.remove('cf-app-shell');
  document.querySelector('.cf-appbar')?.remove();
  document.querySelector('.cf-app-title')?.remove();
  if (nativeBodyPaddingSaved) {
    if (nativeBodyPaddingSaved.value) document.body.style.setProperty('padding-bottom', nativeBodyPaddingSaved.value, nativeBodyPaddingSaved.priority);
    else document.body.style.removeProperty('padding-bottom');
    nativeBodyPaddingSaved = null;
  }
  setNativeFixedOffsets(false);
  nativeFixedObserver?.disconnect();
  nativeFixedObserver = null;
  document.documentElement.classList.remove('cf-keyboard');
}

function mountNativeShell() {
  if (!isStandalone() || !isPhoneWidth() || !APP_SHELL_PAGES.has(appShellPage())) {
    removeNativeShell();
    return false;
  }
  if (nativeShellMounted && document.querySelector('.cf-appbar')) return true;
  const header = document.querySelector('body > header');
  const more = document.querySelector('.unified-more');
  if (!header || !more) return false;
  addNativeStyle();
  nativeShellMounted = true;
  document.documentElement.classList.add('cf-app-shell');
  nativeBodyPaddingSaved = {
    value: document.body.style.getPropertyValue('padding-bottom'),
    priority: document.body.style.getPropertyPriority('padding-bottom')
  };
  document.body.style.setProperty('padding-bottom', 'calc(64px + env(safe-area-inset-bottom, 0px))', 'important');

  const title = document.createElement('span');
  title.className = 'cf-app-title';
  title.textContent = APP_SHELL_TITLES[appShellPage()] || 'Codefield';
  const brand = header.querySelector(':scope > .brand');
  if (brand) brand.after(title);
  else header.prepend(title);

  const page = appShellPage();
  const bar = document.createElement('nav');
  bar.className = 'cf-appbar';
  bar.setAttribute('aria-label', 'App sections');
  bar.append(
    nativeTab('playground', 'Playground', './index.html', page === 'index.html'),
    nativeTab('practice', 'Practice', './problems-v2.html?mode=problem', page === 'problems-v2.html' || page === 'practice.html'),
    nativeTab('learn', 'Learn', './learn.html', page === 'learn.html' || page === 'learn-v2.html')
  );

  const moreButton = document.createElement('button');
  moreButton.type = 'button';
  moreButton.innerHTML = APP_ICONS.more + '<span>More</span>';
  moreButton.setAttribute('aria-label', 'More sections');
  moreButton.setAttribute('aria-expanded', 'false');
  if (!more.id) more.id = 'cf-more-menu';
  moreButton.setAttribute('aria-controls', more.id);
  moreButton.addEventListener('click', event => {
    // The shared header closes More on any document click. Keep this click
    // inside the app bar so a bottom-tab press can open the same sheet.
    event.stopPropagation();
    more.open = !more.open;
    if (more.open) more.querySelector(':scope > div')?.scrollTo({top: 0});
  });
  const syncMore = () => {
    moreButton.setAttribute('aria-expanded', String(more.open));
    moreButton.classList.toggle('is-open', more.open);
  };
  more.addEventListener('toggle', syncMore);
  document.addEventListener('click', event => {
    if (more.open && !more.contains(event.target) && !moreButton.contains(event.target)) more.open = false;
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && more.open) {
      more.open = false;
      moreButton.focus({preventScroll: true});
    }
  });
  bar.append(moreButton);
  document.body.append(bar);

  bar.querySelectorAll('a[aria-current="page"]').forEach(item => {
    item.addEventListener('click', event => {
      event.preventDefault();
      window.scrollTo({top: 0, behavior: 'smooth'});
    });
  });
  setNativeFixedOffsets(true);
  watchNativeFixed();
  watchKeyboard();
  return true;
}

let keyboardWatched = false;
function watchKeyboard() {
  const viewport = window.visualViewport;
  if (!viewport || keyboardWatched) return;
  keyboardWatched = true;
  const editing = () => {
    const active = document.activeElement;
    return !!active && active.matches('textarea, input:not([type="button"]):not([type="submit"]):not([type="checkbox"]):not([type="radio"]), [contenteditable="true"]');
  };
  const sync = () => {
    const open = nativeShellMounted && editing() && viewport.height < window.innerHeight - 140;
    document.documentElement.classList.toggle('cf-keyboard', open);
  };
  viewport.addEventListener('resize', sync, {passive: true});
  viewport.addEventListener('scroll', sync, {passive: true});
  document.addEventListener('focusin', sync);
  document.addEventListener('focusout', () => window.setTimeout(sync, 80));
  sync();
}

function syncNativeShell() {
  if (!isStandalone()) {
    removeNativeShell();
    return;
  }
  if (mountNativeShell()) setNativeFixedOffsets(true);
}

function watchNativeShell() {
  if (!isStandalone()) return;
  const start = () => {
    if (!mountNativeShell()) {
      const observer = new MutationObserver(() => {
        if (mountNativeShell()) observer.disconnect();
      });
      observer.observe(document.documentElement, {childList: true, subtree: true});
      window.setTimeout(() => observer.disconnect(), 10000);
    }
  };
  // A deferred classic script can run while the page is already interactive.
  // Wait for DOMContentLoaded so the module-built More menu exists first.
  if (document.readyState === 'complete') start();
  else document.addEventListener('DOMContentLoaded', start, {once: true});
  window.addEventListener('resize', () => window.setTimeout(syncNativeShell, 120), {passive: true});
  window.addEventListener('load', () => setNativeFixedOffsets(nativeShellMounted), {once: true});
  window.setTimeout(() => setNativeFixedOffsets(nativeShellMounted), 1200);
}
watchNativeShell();

function addInstallStyle() {
  if (installStyleAdded || !document.head) return;
  installStyleAdded = true;
  const style = document.createElement('style');
  style.id = 'cf-install-style';
  style.textContent = `
.cf-install-more{display:flex;align-items:center;gap:8px;width:100%;min-height:44px;padding:8px 10px;border:0;border-radius:5px;background:transparent;color:#e7f3ef;text-align:left;font:650 13px/1.2 system-ui,sans-serif;cursor:pointer}
.cf-install-more:hover,.cf-install-more:focus-visible{background:#30453f;outline:2px solid #c9b6ff;outline-offset:-2px}
.cf-install-more-icon{display:grid;place-items:center;width:20px;height:20px;border:1px solid #6d5a91;border-radius:5px;color:#d8c5ff;font:800 12px/1 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace}
.cf-install-note{position:absolute!important;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0 0 0 0);clip-path:inset(50%);white-space:nowrap;border:0}
.cf-install-banner{display:flex;align-items:center;gap:10px;width:100%;box-sizing:border-box;padding:9px max(12px,env(safe-area-inset-left,0px)) 9px max(12px,env(safe-area-inset-right,0px));border-bottom:1px solid rgba(201,182,255,.24);background:linear-gradient(105deg,#2a1b45,#16242a 72%);color:#f8f3ff;box-shadow:0 10px 24px #0003;font:400 12px/1.35 system-ui,sans-serif}
.cf-install-banner-icon{display:grid;place-items:center;flex:none;width:36px;height:36px;border:1px solid #6d5a91;border-radius:10px;background:#241737;color:#e6d8ff;font:800 19px/1 system-ui,sans-serif}
.cf-install-banner-copy{flex:1 1 auto;min-width:0}
.cf-install-banner-copy strong{display:block;color:#fff;font:750 13px/1.25 system-ui,sans-serif;letter-spacing:-.01em}
.cf-install-banner-copy span{display:block;margin-top:2px;color:#c8bdd9;font:500 13px/1.35 system-ui,sans-serif}
.cf-install-banner-action{flex:none;min-height:44px;padding:0 14px;border:0;border-radius:9px;background:linear-gradient(135deg,#ffe8b5,#ffcfe8 50%,#c9e9ff);color:#251934;font:800 13px/1.2 system-ui,sans-serif;cursor:pointer}
.cf-install-banner-action:hover,.cf-install-banner-action:focus-visible{filter:brightness(1.04);outline:2px solid #fff;outline-offset:2px}
.cf-install-banner-close{display:grid;place-items:center;flex:none;width:44px;height:44px;padding:0;border:1px solid rgba(201,182,255,.22);border-radius:9px;background:transparent;color:#c8bdd9;font:400 20px/1 system-ui,sans-serif;cursor:pointer}
.cf-install-banner-close:hover,.cf-install-banner-close:focus-visible{border-color:#c9b6ff;color:#fff;outline:2px solid #c9b6ff;outline-offset:1px}
html.cf-booting .cf-install-banner,html.cf-standalone .cf-install-banner{display:none!important}
@media(max-width:360px){.cf-install-banner{gap:8px;padding-left:10px;padding-right:10px}.cf-install-banner-icon{display:none}.cf-install-banner-action{padding:0 10px}}
.cf-install-actions{display:flex;gap:8px;align-items:stretch}
.cf-install-actions>*{flex:1 1 0;width:auto;margin:0}
.cf-install-copy{min-height:44px;border:1px solid rgba(201,182,255,.32);border-radius:9px;background:transparent;color:#e7ddf5;font:700 13px/1.2 system-ui,sans-serif;cursor:pointer}
.cf-install-copy:hover,.cf-install-copy:focus-visible{border-color:#c9b6ff;color:#fff;outline:2px solid #c9b6ff;outline-offset:2px}
.unified-more>summary.cf-install-available::after{content:'';display:inline-block;width:6px;height:6px;margin-left:4px;border-radius:50%;background:#c9b6ff;vertical-align:middle;box-shadow:0 0 0 2px rgba(201,182,255,.18)}
.cf-install-dialog{width:min(390px,calc(100vw - 24px));margin:auto;padding:0;border:1px solid rgba(201,182,255,.32);border-radius:16px;background:linear-gradient(155deg,#1b1230,#120c21 72%);color:#f8f3ff;box-shadow:0 28px 80px #000b;font:400 14px/1.5 system-ui,sans-serif}
.cf-install-dialog::backdrop{background:rgba(4,2,10,.76);backdrop-filter:blur(3px)}
.cf-install-dialog-body{padding:20px 20px 18px}
.cf-install-dialog-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;margin-bottom:8px}
.cf-install-dialog h2{margin:0;font-size:19px;line-height:1.2;letter-spacing:-.02em}
.cf-install-dialog p{margin:0;color:#c8bdd9}
.cf-install-dialog ol{margin:15px 0 18px;padding-left:22px;color:#e7ddf5}
.cf-install-dialog li{margin:0 0 9px;padding-left:3px}
.cf-install-dialog li:last-child{margin-bottom:0}
.cf-install-dialog strong{color:#fff}
.cf-install-close{display:grid;place-items:center;flex:none;width:44px;height:44px;padding:0;border:1px solid rgba(201,182,255,.22);border-radius:8px;background:transparent;color:#c8bdd9;font:400 18px/1 system-ui,sans-serif;cursor:pointer}
.cf-install-close:hover,.cf-install-close:focus-visible{border-color:#c9b6ff;color:#fff;outline:2px solid #c9b6ff;outline-offset:1px}
.cf-install-gotit{width:100%;min-height:44px;border:0;border-radius:9px;background:linear-gradient(135deg,#ffe8b5,#ffcfe8 50%,#c9e9ff);color:#251934;font:800 13px/1.2 system-ui,sans-serif;cursor:pointer}
.cf-install-gotit:hover,.cf-install-gotit:focus-visible{filter:brightness(1.04);outline:2px solid #fff;outline-offset:2px}
@media (prefers-reduced-motion: no-preference){.cf-install-dialog[open]{animation:cf-install-in .16s ease-out}}
@keyframes cf-install-in{from{opacity:0;transform:translateY(5px)}to{opacity:1;transform:none}}
`;
  document.head.append(style);
}

function removeInstallEntry() {
  const summary = installEntry?.closest('.unified-more')?.querySelector('summary');
  summary?.classList.remove('cf-install-available');
  summary?.querySelector('.cf-install-note')?.remove();
  installEntry?.remove();
  installEntry = null;
}

const isIosThirdPartyBrowser = () => /crios|fxios|edgios/i.test(navigator.userAgent);

function installInstructions() {
  if (isApplePhone()) {
    if (isIosThirdPartyBrowser()) {
      return {
        lead: 'Open this page in Safari to install Codefield.',
        copyLink: true,
        steps: [
          'Copy the address from this browser.',
          'Open Safari and paste the address.',
          'Tap Share, then Add to Home Screen.'
        ]
      };
    }
    return {
      lead: 'Add Codefield to your Home Screen. It opens full screen, with no browser bars.',
      steps: [
        'Tap the Share button in Safari. It is the square with an arrow pointing up.',
        'Scroll and tap Add to Home Screen.',
        'Tap Add in the top-right corner.'
      ]
    };
  }
  return {
    lead: 'Install Codefield from your browser menu.',
    steps: [
      'Open the browser menu.',
      'Tap Install app or Add to Home screen.',
      'Confirm the install.'
    ]
  };
}

const INSTALL_BANNER_UNTIL = 'cf-install-banner-until';
function installBannerSnoozed() {
  try {
    return Number(localStorage.getItem(INSTALL_BANNER_UNTIL)) > Date.now();
  } catch {
    return false;
  }
}
function snoozeInstallBanner() {
  try {
    localStorage.setItem(INSTALL_BANNER_UNTIL, String(Date.now() + 30 * 24 * 60 * 60 * 1000));
  } catch {}
}
function removeInstallBanner() {
  installBanner?.remove();
  installBanner = null;
}

function mountInstallBanner() {
  if (installBanner || isStandalone() || !isApplePhone() || installBannerSnoozed()) return;
  const existing = document.getElementById('cf-install-banner');
  if (existing) {
    installBanner = existing;
    return;
  }
  const header = document.querySelector('body > header');
  if (!header) return;
  addInstallStyle();
  const thirdParty = isIosThirdPartyBrowser();
  const banner = document.createElement('aside');
  banner.id = 'cf-install-banner';
  banner.className = 'cf-install-banner';
  banner.setAttribute('role', 'region');
  banner.setAttribute('aria-labelledby', 'cf-install-banner-title');

  const icon = document.createElement('span');
  icon.className = 'cf-install-banner-icon';
  icon.setAttribute('aria-hidden', 'true');
  icon.textContent = '⌂';

  const copy = document.createElement('div');
  copy.className = 'cf-install-banner-copy';
  const title = document.createElement('strong');
  title.id = 'cf-install-banner-title';
  title.textContent = thirdParty ? 'Use Safari to install' : 'Install Codefield';
  const note = document.createElement('span');
  note.textContent = thirdParty
    ? 'Copy this address, open it in Safari, then tap Share.'
    : 'Full screen. No browser bars.';
  copy.append(title, note);

  const action = document.createElement('button');
  action.type = 'button';
  action.className = 'cf-install-banner-action';
  action.textContent = thirdParty ? 'How' : 'Add';
  action.addEventListener('click', () => showInstallHelp());

  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'cf-install-banner-close';
  close.setAttribute('aria-label', 'Not now');
  close.title = 'Not now';
  close.textContent = '×';
  close.addEventListener('click', () => {
    snoozeInstallBanner();
    removeInstallBanner();
    mountInstallEntry();
    const next = document.querySelector('.unified-more > summary') || document.querySelector('body > header a[href], body > header button');
    next?.focus({ preventScroll: true });
  });

  banner.append(icon, copy, action, close);
  header.after(banner);
  installBanner = banner;
}

function showInstallHelp() {
  addInstallStyle();
  const opener = document.activeElement;
  const previous = document.querySelector('.cf-install-dialog');
  previous?.remove();
  const info = installInstructions();
  const dialog = document.createElement('dialog');
  dialog.className = 'cf-install-dialog';
  dialog.setAttribute('aria-labelledby', 'cf-install-title');
  const body = document.createElement('div');
  body.className = 'cf-install-dialog-body';
  const head = document.createElement('div');
  head.className = 'cf-install-dialog-head';
  const title = document.createElement('h2');
  title.id = 'cf-install-title';
  title.textContent = 'Install Codefield';
  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'cf-install-close';
  close.setAttribute('aria-label', 'Close install steps');
  close.textContent = '×';
  close.addEventListener('click', () => dialog.close());
  head.append(title, close);
  const lead = document.createElement('p');
  lead.textContent = info.lead;
  const list = document.createElement('ol');
  for (const step of info.steps) {
    const item = document.createElement('li');
    item.textContent = step;
    list.append(item);
  }
  const done = document.createElement('button');
  done.type = 'button';
  done.className = 'cf-install-gotit';
  done.textContent = 'Got it';
  done.addEventListener('click', () => dialog.close());
  const actions = document.createElement('div');
  actions.className = 'cf-install-actions';
  if (info.copyLink) {
    const copy = document.createElement('button');
    copy.type = 'button';
    copy.className = 'cf-install-copy';
    copy.textContent = 'Copy link';
    copy.addEventListener('click', async () => {
      let copied = false;
      try {
        const {copyText} = await import('./clipboard.js');
        copied = await copyText(location.href);
      } catch {}
      copy.textContent = copied ? 'Link copied' : 'Copy the address above';
    });
    actions.append(copy);
  }
  actions.append(done);
  body.append(head, lead, list, actions);
  dialog.append(body);
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', () => {
    dialog.remove();
    if (opener instanceof HTMLElement && opener !== document.body && opener.isConnected) {
      opener.focus({preventScroll: true});
    }
  }, { once: true });
  document.body.append(dialog);
  if (typeof dialog.showModal === 'function') dialog.showModal();
  else dialog.setAttribute('open', '');
  done.focus();
}

function mountInstallEntry() {
  if (installEntry || isStandalone()) return;
  if (!isApplePhone() && !isAndroidPhone() && !deferredInstallPrompt) return;
  const menu = document.querySelector('.unified-more > div');
  if (!menu) return;
  addInstallStyle();
  const apple = isApplePhone();
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'cf-install-more';
  button.setAttribute('aria-label', apple ? 'Add Codefield to your Home Screen' : 'Install Codefield on this phone');
  const icon = document.createElement('span');
  icon.className = 'cf-install-more-icon';
  icon.setAttribute('aria-hidden', 'true');
  icon.textContent = apple ? '⌂' : '↓';
  const label = document.createElement('span');
  label.textContent = apple ? 'Add to Home Screen' : 'Install app';
  button.append(icon, label);
  button.addEventListener('click', async () => {
    menu.closest('details').open = false;
    if (!deferredInstallPrompt) {
      showInstallHelp();
      return;
    }
    const prompt = deferredInstallPrompt;
    deferredInstallPrompt = null;
    try {
      await prompt.prompt();
      await prompt.userChoice;
    } catch {}
    removeInstallEntry();
  });
  menu.prepend(button);
  const summary = menu.closest('details')?.querySelector('summary');
  if (summary) {
    summary.classList.add('cf-install-available');
    if (!summary.querySelector('.cf-install-note')) {
      const note = document.createElement('span');
      note.className = 'cf-install-note';
      note.textContent = ' Install available';
      summary.append(note);
    }
  }
  installEntry = button;
}

window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault();
  deferredInstallPrompt = event;
  mountInstallEntry();
  watchInstallEntry();
});

// index.html captures this one-shot event before the deferred PWA script runs.
if (window.__cfInstallPrompt) {
  deferredInstallPrompt = window.__cfInstallPrompt;
  window.__cfInstallPrompt = null;
}

window.addEventListener('appinstalled', () => {
  removeInstallEntry();
  removeInstallBanner();
});

// The shared header mounts after the route module runs. Wait for its More
// menu, then add the install action in normal menu flow instead of covering
// the editor or the result.
let installObserver = null;
let installObserverTimer = 0;
function stopInstallWatch() {
  installObserver?.disconnect();
  installObserver = null;
  if (installObserverTimer) {
    window.clearTimeout(installObserverTimer);
    installObserverTimer = 0;
  }
}
function watchInstallEntry() {
  if (isStandalone()) return;
  const phone = isApplePhone() || isAndroidPhone();
  if (phone || deferredInstallPrompt) mountInstallEntry();
  mountInstallBanner();
  if (installEntry) { stopInstallWatch(); return; }
  // Desktop browsers without an install prompt have nothing to mount. Skip the
  // document-wide observer and its ten-second timer on the common desktop visit.
  if (!phone && !deferredInstallPrompt) { stopInstallWatch(); return; }
  if (installObserver) return;
  installObserver = new MutationObserver(() => {
    mountInstallEntry();
    mountInstallBanner();
    if (installEntry) stopInstallWatch();
  });
  installObserver.observe(document.documentElement, {childList: true, subtree: true});
  installObserverTimer = window.setTimeout(stopInstallWatch, 10000);
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', watchInstallEntry, {once: true});
else watchInstallEntry();

// Chunk-failure and offline recovery load on every page, before the optional
// service worker starts. The module never reloads without a learner action.
let updateRecovery = null;
const ensureUpdateRecovery = () => {
  if (updateRecovery) return Promise.resolve(updateRecovery);
  return import('./update-recovery.js').then(({ createUpdateRecovery }) => {
    if (!updateRecovery) {
      updateRecovery = createUpdateRecovery({ window, document, navigator, location });
      window.__cfUpdateRecovery = updateRecovery;
    }
    return updateRecovery;
  }).catch(() => null);
};
void ensureUpdateRecovery();

// OPS03: keep runtime availability honest while offline. Playground and Files
// share this controller so cache state and reconnect checks stay in one place.
let offlineReadiness = null;
const ensureOfflineReadiness = () => {
  if (offlineReadiness) return Promise.resolve(offlineReadiness);
  if (window.__cfOfflineReadiness) {
    offlineReadiness = window.__cfOfflineReadiness;
    return Promise.resolve(offlineReadiness);
  }
  return import('./offline-readiness.js').then(({ getOfflineReadiness }) => {
    if (!offlineReadiness) {
      offlineReadiness = window.__cfOfflineReadiness || getOfflineReadiness({
        window, document, navigator,
        fetchImpl: typeof window.fetch === 'function' ? window.fetch.bind(window) : null
      });
      window.__cfOfflineReadiness = offlineReadiness;
      if (!offlineReadiness.state?.initialized) void offlineReadiness.refresh();
    }
    return offlineReadiness;
  }).catch(() => null);
};
void ensureOfflineReadiness();

// A new service worker waits until the learner chooses "Update ready — Reload".
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  const bootAssetUrls = () => {
    const urls = new Set();
    // Cache the current workspace page too: the first visit is uncontrolled,
    // so the navigation response itself is not stored by the fetch handler.
    try {
      if (/^\/app(?:\/|$)/.test(location.pathname)) urls.add(location.origin + location.pathname);
    } catch {}
    const add = value => {
      try {
        const url = new URL(value, location.href);
        if (url.origin === location.origin && /(?:^|\/)(?:route-chunk-[A-Z0-9]{8,}\.js|route-[\w-]+\.[A-Z0-9]+\.(?:bundle\.)?(?:js|css))$/.test(url.pathname)) urls.add(url.href);
      } catch {}
    };
    for (const entry of performance.getEntriesByType?.('resource') || []) add(entry.name);
    for (const node of document.querySelectorAll('link[rel="stylesheet"][href]:not([data-deferred]),link[rel="modulepreload"][href],script[src]')) {
      add(node.getAttribute('href') || node.getAttribute('src'));
    }
    return [...urls].slice(0, 64);
  };
  const showUpdate = registration => {
    if (!registration?.waiting) return;
    const existingButton = document.getElementById('cf-update-ready');
    if (existingButton) {
      void ensureUpdateRecovery().then(recovery => recovery?.updateReady?.({ registration }));
      return;
    }
    // A version poll may have shown the generic recovery notice first.
    // Replace it with the service-worker-aware reload button instead of
    // leaving two "Update ready" controls on the page.
    document.getElementById('cf-update-recovery')?.remove();
    const button = document.createElement('button');
    button.type = 'button';
    button.id = 'cf-update-ready';
    button.className = 'cf-update-ready';
    button.textContent = 'Update ready — Reload';
    button.setAttribute('aria-label', 'Reload Codefield to use the new version');
    button.addEventListener('click', () => {
      button.disabled = true;
      try {
        window.dispatchEvent(new Event('cf:flush-drafts'));
        window.codefieldFlushDrafts?.();
      } catch {}
      void ensureUpdateRecovery().then(recovery => recovery?.flushDrafts?.());
      registration.waiting?.postMessage({ type: 'SKIP_WAITING' });
      navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), { once: true });
    });
    document.body.append(button);
    void ensureUpdateRecovery().then(recovery => recovery?.updateReady?.({ registration }));
  };

  // Warming is only for the first visit, before a worker controls the page.
  // Later pages fetch hashed assets through assetResponse, which caches them.
  const firstVisitUncontrolled = !navigator.serviceWorker.controller;
  const register = () => navigator.serviceWorker.register('./sw.js').then(registration => {
    showUpdate(registration);
    registration.addEventListener('updatefound', () => {
      const worker = registration.installing;
      worker?.addEventListener('statechange', () => {
        if (worker.state === 'installed' && navigator.serviceWorker.controller) showUpdate(registration);
      });
    });
    // The first visit loads route chunks before the worker exists. Store those
    // current boot assets once after activation so the next visit and offline
    // reload can serve them cache-first.
    if (!firstVisitUncontrolled) return;
    navigator.serviceWorker.ready.then(ready => {
      const urls = bootAssetUrls();
      if (urls.length) ready.active?.postMessage({type: 'CACHE_ROUTE_ASSETS', urls});
    }).catch(() => {});
  }).catch(() => {});
  // The app is usable before the offline shell exists. Register after first
  // paint so shell caching never competes with the initial route.
  const scheduleRegister = () => ('requestIdleCallback' in window ? requestIdleCallback(register, {timeout: 4000}) : setTimeout(register, 1200));
  if (document.readyState === 'complete') scheduleRegister();
  else window.addEventListener('load', scheduleRegister, {once:true});
}
