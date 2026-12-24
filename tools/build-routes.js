import { build, transform } from 'esbuild';
import { createHash } from 'node:crypto';
import { mkdir, mkdtemp, readFile as readFileRaw, readdir, rm as rmRaw, stat as statRaw, writeFile as writeFileRaw } from 'node:fs/promises';
import { basename, dirname, join, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { promisify } from 'node:util';
import { brotliCompress, constants as zlibConstants } from 'node:zlib';
import { PurgeCSS } from 'purgecss';
import { routes } from './route-catalog.js';
import { desktopCss, RESPONSIVE_QUERY } from './css-split.js';
import { splitCssForLazyLoad } from './css-lazy-split.js';
import { buildUiHistory } from './build-ui-history.js';
import { content as staticContent } from '../app/content-core.js';
import { docs as rubyReferenceDocs } from '../app/content/reference/ruby.js';
import { paintGutter } from '../src/editor-paint.js';

// OneDrive and antivirus scanners can briefly lock a generated file on
// Windows. Retry the transient sharing errors instead of failing the build.
const retryableFileCodes = new Set(['UNKNOWN', 'EBUSY', 'EPERM', 'EACCES']);
async function fileOperation(operation, ...args) {
  for (let attempt = 0; ; attempt += 1) {
    try {
      return await operation(...args);
    } catch (error) {
      if (!retryableFileCodes.has(error.code) || attempt >= 8) throw error;
      await new Promise(resolve => setTimeout(resolve, 40 * (attempt + 1)));
    }
  }
}
const readFile = (...args) => fileOperation(readFileRaw, ...args);
const writeFile = (...args) => fileOperation(writeFileRaw, ...args);
const rm = (...args) => fileOperation(rmRaw, ...args);
const stat = (...args) => fileOperation(statRaw, ...args);

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const appDirectory = join(root, 'app');
const purgeSafelist = {
  standard: [
    // State classes assembled at runtime. Everything else must appear literally
    // in the route's HTML or its module graph, or it is genuinely unused.
    /^is-/, /^has-/, /^theme-/, /^chip--/, /^code-token-/, /^dot--/,
    // Runtime state and theme attributes/classes. These never appear in the
    // static HTML, so PurgeCSS would otherwise remove Focus view and the
    // semantic editor-colour map from every route.
    /data-focus/, /focus-toggle/, /data-editor-theme/, /data-transform/, /data-sig-active/, /data-sig-pane/, /data-state/, /tok-/, /code-color/, /p-(?:keyword|string|number|symbol|comment|type|function|property|constant|identifier|operator|punctuation|method)/
  ]
};
// Modules whose cream and feature panels sit behind a user gesture or an
// idle callback. Their CSS moves to a separate late sheet that is loaded only
// when one of these modules is actually imported.
const lazyCssModules = [
  'insights-panel.js', 'ai.js', 'motion-mode.js', 'ai-studio.js', 'explore-reader.js',
  'playground-problem.js', 'lazy-app-method-modal.js', 'doc-reader.js', 'studio.js',
  'panel-drawer.js', 'trace-atlas.js', 'value-explorer.js', 'model-panel.js', 'type-actions.js',
  'nav-lazy-pages.js', 'core-foundation.js', 'brain.js', 'app-attributes.js', 'free-ai-nudge.js',
  'account-sync.js', 'nav-lazy-motion.js', 'value-history-panel.js', 'iteration-card.js'
];
async function routeSources(modules, { stopAt = null } = {}) {
  const seen = new Set();
  const contents = [];
  const importPattern = /(?:from\s*|import\s*\(\s*|import\s*)['"]([^'"]+)['"]/g;
  async function visit(file) {
    if (seen.has(file)) return;
    let source;
    let resolved = file;
    for (const candidate of [file, file + '.js', join(file, 'index.js')]) {
      try { source = await readFile(candidate, 'utf8'); resolved = candidate; break; } catch {}
    }
    if (!source) return;
    seen.add(file);
    seen.add(resolved);
    // The palette is a colour index, not markup. Its labels contain class
    // names, so feeding it to PurgeCSS would keep styles no page uses.
    if (resolved.endsWith('workspace-palette.js')) return;
    contents.push({ raw: source, extension: 'js' });
    for (const match of source.matchAll(importPattern)) {
      const specifier = match[1];
      if (!specifier.startsWith('.')) continue;
      const base = resolve(dirname(resolved), specifier);
      if (!base.startsWith(root + sep)) continue;
      const dynamic = /^import\s*\(/.test(match[0]);
      if (dynamic && stopAt) {
        const candidates = [base, base + '.js', join(base, 'index.js')];
        if (candidates.some(candidate => stopAt.has(resolve(candidate)))) continue;
      }
      await visit(base);
    }
  }
  for (const module of modules) await visit(join(appDirectory, module));
  return contents;
}

const moduleScriptPattern = () => /<script\b[^>]*\btype\s*=\s*["']module["'][^>]*>[\s\S]*?<\/script>/gi;
const sourcePattern = /\bsrc\s*=\s*["']([^"']+)["']/i;
const routePreloadPattern = /<link\b[^>]*\brel\s*=\s*["']modulepreload["'][^>]*\bhref\s*=\s*["']\.\/route-[\w-]+\.[A-Z0-9]+\.bundle\.js["'][^>]*>\s*/gi;
const stylePattern = /<link\b[^>]*\brel\s*=\s*["']stylesheet["'][^>]*>/gi;
const splitStylePattern = /<script\b[^>]*\bdata-style-split\b[^>]*>[\s\S]*?<\/script>/gi;
const hrefPattern = /\bhref\s*=\s*["']([^"']+)["']/i;
const sourceStylesPattern = /\bdata-sources\s*=\s*["']([^"']*)["']/i;
const coreSourceAttribute = /\bdata-core-sources\s*=/i;
const coreLinkPattern = /<link\b[^>]*\bdata-core-sources\s*=\s*["']([^"']*)["'][^>]*>/i;
const dataModulesPattern = /\bdata-modules\s*=\s*["']([^"']*)["']/i;
function sourceOf(tag) {
  return tag.match(sourcePattern)?.[1]?.replace(/^\.\//, '') || null;
}

function responsiveStyleScript(sourceList, desktopName, fullName, criticalCss = '', lateNames = null) {
  const config = JSON.stringify({ desktop: './' + desktopName, full: './' + fullName, ...(lateNames ? { lazy: './' + lateNames.desktop, lazyFull: './' + lateNames.full } : {}), query: RESPONSIVE_QUERY });
  const hasCore = sourceList.split(',').some(entry => entry.split(':')[0].replace(/^\.\//, '') === 'core-foundation.css');
  const coreFlag = hasCore ? "l.dataset.coreSources='';" : '';
  const script = `<script data-sources="${sourceList}" data-style-split>(()=>{const c=${config},m=matchMedia(c.query),links=()=>[...document.querySelectorAll('link[data-cf-route-style]')],wait=l=>new Promise(r=>{if(l.sheet)return r();l.addEventListener('load',r,{once:true});l.addEventListener('error',r,{once:true});setTimeout(r,1500)}),add=(h,late)=>{const l=document.createElement('link');l.rel='stylesheet';l.media='print';l.href=h;if(late)l.dataset.cfLateStyle='';else{${coreFlag}l.dataset.cfRouteStyle=''}document.head.append(l);return l},target=()=>m.matches?c.full:c.desktop,ensure=()=>{const h=target(),found=links().find(l=>l.getAttribute('href')===h);return wait(found||add(h))},activate=()=>{const h=target(),l=links().find(l=>l.getAttribute('href')===h);if(l){l.media='all';return Promise.resolve()}return ensure().then(()=>activate())};let lazyRequested=false,lazyHref='',lazyReady=null;const lateLinks=()=>[...document.querySelectorAll('link[data-cf-late-style]')],targetLazy=()=>m.matches?(c.lazyFull||c.lazy):c.lazy,activateLazy=()=>{const h=targetLazy();if(!h)return Promise.resolve();let l=lateLinks().find(x=>x.getAttribute('href')===h);if(l&&l.dataset.cfLateReady==='1'){for(const old of lateLinks())if(old!==l)old.media='print';l.media='all';lazyHref=h;return lazyReady=Promise.resolve()}if(lazyHref===h&&lazyReady)return lazyReady;if(!l)l=add(h,true);lazyHref=h;return lazyReady=new Promise(r=>{let settled=false;const fail=()=>{if(settled)return;settled=true;l.removeEventListener('load',onLoad);l.removeEventListener('error',fail);if(l.parentNode)l.remove();if(lazyHref===h){lazyHref='';lazyReady=null;}r()};const onLoad=()=>{if(settled)return;settled=true;l.dataset.cfLateReady='1';if(lazyHref!==h){r(activateLazy());return}for(const old of lateLinks())if(old!==l)old.media='print';l.media='all';r()};l.addEventListener('load',onLoad,{once:true});l.addEventListener('error',fail,{once:true});setTimeout(()=>{if(!settled)r()},3000)})},lazy=()=>{lazyRequested=true;return activateLazy()};window.__cfRouteStyles={desktop:c.desktop,full:c.full,ensure,activate,ensureLazy:lazy};const sync=()=>{if(document.documentElement.dataset.cfHydrated==='1')activate();if(lazyRequested)activateLazy()};m.addEventListener?.('change',sync)})()</script>`;
  // The critical sheet styles the static shell without waiting for a request.
  // The complete desktop sheet loads only when hydration starts (or when a
  // responsive media change needs the full sheet). No document.write, so no
  // viewport blocks first paint on the large sheet.
  return `<style data-critical>${criticalCss}</style>${script}`;
}

const staticEditorStart = '<!-- cf-static-editor:start -->';
const staticEditorEnd = '<!-- cf-static-editor:end -->';
const staticReferenceStart = '<!-- cf-static-reference:start -->';
const staticReferenceEnd = '<!-- cf-static-reference:end -->';
const bootScriptPattern = /<script\b[^>]*\bdata-bundle\s*=\s*["']\.\/route-index\.[A-Z0-9]+\.bundle\.js["'][^>]*>[\s\S]*?<\/script>/i;
const escapeHtml = text => String(text ?? '').replace(/[&<>]/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[char]));
const stripCriticalStyle = markup => markup.replace(/<style\b[^>]*\bdata-critical\b[^>]*>[\s\S]*?<\/style>/gi, '');

function renderIndexEditor() {
  const data = staticContent?.ruby;
  if (!data?.starter) return '';
  const source = data.starter;
  const gutter = escapeHtml(paintGutter(source.split('\n').length));
  // The static editor paints the plain textarea. The hydrated editor builds
  // its own highlight layer, so shipping a hidden tokenised copy here would
  // add markup the learner never sees.
  return `<div class="code-editor code-editor--highlighted" data-static-editor><pre class="code-gutter" aria-hidden="true">${gutter}</pre><textarea class="code-input" aria-label="ruby code editor" spellcheck="false" autocapitalize="off" autocomplete="off" wrap="off">${escapeHtml(source)}</textarea></div>`;
}

function renderIndexReference() {
  return (rubyReferenceDocs || []).map(doc => `<article class="reference-card"><button class="selected-method" type="button">${escapeHtml(doc.name)}</button></article>`).join('');
}

async function syncIndexStaticShell() {
  const htmlPath = join(appDirectory, 'index.html');
  let markup = await readFile(htmlPath, 'utf8');
  let next = markup;
  const replaceBlock = (start, end, html) => {
    if (!next.includes(start) || !next.includes(end)) return;
    next = next.replace(new RegExp(start.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '[\\s\\S]*?' + end.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')), () => start + html + end);
  };
  if (!next.includes(staticEditorStart)) {
    next = next.replace('<div id="editor"></div>', `<div id="editor">${staticEditorStart}${staticEditorEnd}</div>`);
  }
  if (!next.includes(staticReferenceStart)) {
    next = next.replace('<div id="reference-list" class="reference-list"></div>', `<div id="reference-list" class="reference-list">${staticReferenceStart}${staticReferenceEnd}</div>`);
  }
  replaceBlock(staticEditorStart, staticEditorEnd, renderIndexEditor());
  replaceBlock(staticReferenceStart, staticReferenceEnd, renderIndexReference());
  if (next === markup) return false;
  await writeFile(htmlPath, next);
  return true;
}

async function criticalCssFor() {
  // The static shell uses a compact, hand-written first-paint sheet. Purged
  // copies of the full design sheet are 20x larger and make the first style
  // and layout pass uneconomical. The full sheet still loads on hydration.
  const critical = await readFile(join(appDirectory, 'critical.css'), 'utf8');
  return (await transform(critical, { loader: 'css', minify: true })).code;
}

function indexBootScript(bundle, modules) {
  // Hydrate on first intent, or as soon as the page is idle after load. The
  // static shell paints first; starting the route bundle on the first idle
  // frame keeps that first paint small without making a quiet reader wait
  // seconds for the editor. Below-the-fold panels live in a template so the
  // browser does not style or lay them out before then.
  return `<script data-bundle="./${bundle}" data-modules="${modules.join(',')}">(()=>{let started=false,pendingRun=false,runUp=false,ran=false,pendingIntent=null;const root=document.documentElement,events=['pointerdown','keydown','touchstart','focusin','pointermove','wheel','click'];const cleanup=()=>events.forEach(t=>removeEventListener(t,start,true));const runNow=()=>{if(ran)return;ran=true;const button=document.getElementById('run');if(button)button.click()};const release=()=>{if(!pendingRun)return;runUp=true;if(root.dataset.cfHydrated==='1')runNow()};const cancel=()=>{pendingRun=false};const replayIntent=()=>{if(!pendingIntent)return;const selector=pendingIntent;pendingIntent=null;setTimeout(()=>{const el=document.querySelector(selector);if(el)el.click()},0)};function start(event){if(started)return;const target=event&&event.target;const closest=target&&typeof target.closest==='function'?target.closest.bind(target):null;if(closest&&closest('[data-static-run]')){pendingRun=true;if(event.type==='keydown'||event.type==='click')runUp=true;else{addEventListener('pointerup',release,{capture:true,once:true});addEventListener('touchend',release,{capture:true,once:true});addEventListener('pointercancel',cancel,{capture:true,once:true});addEventListener('touchcancel',cancel,{capture:true,once:true})}}else if(closest){if(closest('#coach-toggle'))pendingIntent='#coach-toggle';else if(closest('#playground-rail-tab'))pendingIntent='#playground-rail-tab';else if(closest('.unified-more > summary'))pendingIntent='.unified-more > summary'}started=true;cleanup();const styles=window.__cfRouteStyles&&window.__cfRouteStyles.ensure?window.__cfRouteStyles.ensure():Promise.resolve();const extras=()=>{if(!document.querySelector('script[data-cf-studio]')){const s=document.createElement('script');s.src='./studio-layout.js';s.dataset.cfStudio='';document.head.append(s)}setTimeout(()=>{if(!document.querySelector('link[rel=manifest]')){const l=document.createElement('link');l.rel='manifest';l.href='./manifest.webmanifest';document.head.append(l)}},1500)};const finish=()=>Promise.resolve().then(()=>window.__cfRouteStyles?.activate?.()).then(()=>{root.dataset.cfHydrated='1'}).then(extras).then(()=>{if(pendingRun&&runUp)runNow();replayIntent()});Promise.resolve(styles).catch(()=>{}).then(()=>{const run=()=>Promise.resolve(window.__cfRouteStyles?.activate?.()).then(()=>{root.dataset.cfBoot='1';return import('./${bundle}').then(finish)});return run().catch(error=>{console.error('Codefield boot failed',error);try{window.dispatchEvent(new CustomEvent('cf:chunk-error',{detail:{error}}))}catch{}try{const b=document.createElement('button');b.id='cf-update-ready';b.className='cf-update-ready';b.type='button';b.textContent='Update ready — Reload';b.setAttribute('aria-label','Reload Codefield to use the new version. Your drafts are saved.');b.addEventListener('click',()=>location.reload());document.body.append(b)}catch{}})})}events.forEach(t=>addEventListener(t,start,{capture:true,passive:true}));const quiet=()=>{if('requestIdleCallback' in window)requestIdleCallback(()=>start({type:'idle'}),{timeout:1200});else setTimeout(()=>start({type:'idle'}),250)};addEventListener('load',quiet,{once:true});window.__cfHydrate=start})()</script>`;
}

const brotli = promisify(brotliCompress);
async function writePrecompressedSidecars(names) {
  const targetDirectory = join(root, '.cache', 'precompressed', 'app');
  await mkdir(targetDirectory, { recursive: true });
  const sources = (await Promise.all(names.map(async name => {
    // Match server.js: only compressible files of 2048 bytes or more use a sidecar.
    if (!/\.(?:css|html|js|mjs|json|svg|wasm)$/.test(name)) return null;
    const sourcePath = join(appDirectory, name);
    try {
      const info = await stat(sourcePath);
      return info.size >= 2048 ? { name, sourcePath, info } : null;
    } catch {
      return null;
    }
  }))).filter(Boolean);
  const wanted = new Set(sources.map(source => source.name + '.br'));
  const existing = await readdir(targetDirectory).catch(() => []);
  await Promise.all(existing.filter(file => file.endsWith('.br') && !wanted.has(file)).map(file => rm(join(targetDirectory, file), { force: true })));
  const options = { params: { [zlibConstants.BROTLI_PARAM_QUALITY]: 11, [zlibConstants.BROTLI_PARAM_LGWIN]: 22 } };
  await Promise.all(sources.map(async ({ name, sourcePath, info: sourceInfo }) => {
    const target = join(targetDirectory, name + '.br');
    try {
      const sidecarInfo = await stat(target);
      if (sidecarInfo.mtimeMs >= sourceInfo.mtimeMs) return;
    } catch {}
    const raw = await readFile(sourcePath);
    const packed = await brotli(raw, options);
    await writeFile(target, packed);
  }));
}

async function syncStyles(route, modules) {
  const htmlPath = join(appDirectory, route + '.html');
  const markup = await readFile(htmlPath, 'utf8');
  const purgeMarkup = stripCriticalStyle(markup);
  // The shared shell stylesheet is bundled by syncCoreStyles. It is not a
  // source for this route, or the build would fold its own output back in.
  const tags = [
    ...[...markup.matchAll(stylePattern)].map(match => match[0]),
    ...[...markup.matchAll(splitStylePattern)].map(match => match[0])
  ].filter(tag => !coreSourceAttribute.test(tag));
  if (!tags.length) return { changed: false, names: [], bytes: 0 };

  // A bundled link records the original files in data-sources, so later
  // builds still read the real stylesheets instead of recursively minifying
  // their own output. New links added beside it are picked up too. Each tag is
  // its own bundle; a data-deferred tag is fetched only when its panel is used.
  const groups = [];
  for (const tag of tags) {
    const sources = [];
    const recorded = tag.match(sourceStylesPattern)?.[1];
    if (recorded) sources.push(...recorded.split(',').map(value => value.trim()).filter(Boolean).map(entry => {
      const [href, layer = ''] = entry.split(':');
      return { href: href.trim(), layer: layer.trim() };
    }).filter(source => source.href));
    else {
      const href = tag.match(hrefPattern)?.[1];
      if (href) sources.push({ href, layer: '' });
    }
    if (sources.length) groups.push({ tag, sources, deferred: /\bdata-deferred\b/.test(tag), responsive: /\bdata-responsive-split\b|\bdata-style-split\b/.test(tag) });
  }
  if (!groups.length) return { changed: false, names: [], bytes: 0 };
  const purgeModules = markup.includes('studio-layout.js') ? [...modules, 'studio-layout.js'] : modules;
  const deferredShellMarkup = route === 'index' ? await readFile(join(appDirectory, 'index-deferred.tpl'), 'utf8') : '';

  const replacements = new Map();
  const names = [];
  let totalBytes = 0;
  for (const group of groups) {
    const sheets = [];
    for (const source of group.sources) {
      if (/^(?:[a-z]+:)?\/\//i.test(source.href)) throw new Error(`${route}.html links a remote stylesheet: ${source.href}`);
      const sourcePath = resolve(appDirectory, source.href);
      if (!sourcePath.startsWith(root + sep)) throw new Error(`${route}.html stylesheet escapes the project: ${source.href}`);
      const sheet = await readFile(sourcePath, 'utf8');
      sheets.push(source.layer ? `@layer ${source.layer}{${sheet}}` : sheet);
    }
    let css = sheets.join('\n');
    let lateCss = '';
    if (process.env.CODEFIELD_PURGE_CSS !== '0' && !route.startsWith('scene-')) {
      const contentBase = [{ raw: purgeMarkup, extension: 'html' }, ...(deferredShellMarkup ? [{ raw: deferredShellMarkup, extension: 'html' }] : [])];
      if (route === 'index' && group.responsive) {
        const gated = new Set([
          ...lazyCssModules.map(module => resolve(appDirectory, module)),
          resolve(root, 'src', 'editor-lazy-find.js')
        ]);
        const purge = async content => (await new PurgeCSS().purge({
          content: [...contentBase, ...content],
          css: [{ raw: css }],
          safelist: purgeSafelist
        }))[0]?.css || css;
        const fullPurged = await purge(await routeSources(purgeModules));
        const initialPurged = await purge(await routeSources(purgeModules, { stopAt: gated }));
        const split = splitCssForLazyLoad(fullPurged, initialPurged);
        css = split.initialCss;
        lateCss = split.lateCss;
      } else {
        const purged = await new PurgeCSS().purge({
          content: [...contentBase, ...await routeSources(purgeModules)],
          css: [{ raw: css }],
          safelist: purgeSafelist
        });
        css = purged[0]?.css || css;
      }
    }
    const output = await transform(group.responsive ? desktopCss(css) : css, { loader: 'css', minify: true });
    const digest = createHash('sha256').update(output.code).digest('hex').slice(0, 10).toUpperCase();
    const name = `route-${route}${group.deferred ? '-deferred' : ''}.${digest}.css`;
    await writeFile(join(appDirectory, name), output.code);
    names.push(name);
    totalBytes += output.code.length;
    const sourceList = group.sources.map(source => source.layer ? `${source.href}:${source.layer}` : source.href).join(',');
    let bundled;
    if (group.responsive) {
      const full = await transform(css, { loader: 'css', minify: true });
      const fullDigest = createHash('sha256').update(full.code).digest('hex').slice(0, 10).toUpperCase();
      const fullName = `route-${route}-full.${fullDigest}.css`;
      await writeFile(join(appDirectory, fullName), full.code);
      names.push(fullName);
      totalBytes += full.code.length;
      let lateNames = null;
      if (lateCss) {
        const lateDesktop = await transform(desktopCss(lateCss), { loader: 'css', minify: true });
        const lateDigest = createHash('sha256').update(lateDesktop.code).digest('hex').slice(0, 10).toUpperCase();
        const lateName = `route-${route}-late.${lateDigest}.css`;
        await writeFile(join(appDirectory, lateName), lateDesktop.code);
        names.push(lateName);
        totalBytes += lateDesktop.code.length;
        const lateFull = await transform(lateCss, { loader: 'css', minify: true });
        const lateFullDigest = createHash('sha256').update(lateFull.code).digest('hex').slice(0, 10).toUpperCase();
        const lateFullName = `route-${route}-late-full.${lateFullDigest}.css`;
        await writeFile(join(appDirectory, lateFullName), lateFull.code);
        names.push(lateFullName);
        totalBytes += lateFull.code.length;
        lateNames = { desktop: lateName, full: lateFullName };
      }
      const criticalCss = await criticalCssFor(output.code, purgeMarkup);
      bundled = responsiveStyleScript(sourceList, name, fullName, criticalCss, lateNames);
    } else {
      bundled = `<link rel="stylesheet" href="./${name}" data-sources="${sourceList}"${group.deferred ? ' data-deferred disabled' : ''}>`;
    }
    replacements.set(group.tag, bundled);
  }

  const next = markup
    .replace(/<style\b[^>]*\bdata-critical\b[^>]*>[\s\S]*?<\/style>/gi, '')
    .replace(stylePattern, tag => replacements.get(tag) ?? tag)
    .replace(splitStylePattern, tag => replacements.get(tag) ?? tag);
  if (next !== markup) await writeFile(htmlPath, next);
  return { changed: next !== markup, names, bytes: totalBytes };
}

async function syncMarkup(route, modules, bundle) {
  const htmlPath = join(appDirectory, route + '.html');
  const markup = await readFile(htmlPath, 'utf8');
  if (route === 'index') {
    const loader = indexBootScript(bundle, modules);
    let next;
    if (bootScriptPattern.test(markup)) {
      next = markup.replace(bootScriptPattern, () => loader);
    } else {
      const tag = markup.match(moduleScriptPattern())?.[0];
      if (!tag) throw new Error('Could not find the Playground module script or boot loader in index.html');
      const recorded = tag.match(dataModulesPattern)?.[1];
      if (recorded && recorded !== modules.join(',')) {
        throw new Error(`index.html module scripts do not match tools/build-routes.js.\nExpected: ${modules.join(', ')}\nFound:    ${recorded}`);
      }
      next = markup.replace(tag, () => loader);
      next = next.replace(routePreloadPattern, '');
    }
    if (next === markup) return false;
    await writeFile(htmlPath, next);
    return true;
  }
  const tags = [...markup.matchAll(moduleScriptPattern())].map(match => match[0]);

  const preloaded = markup.includes(`<link rel="modulepreload" href="./${bundle}">`);
  if (tags.length === 1 && sourceOf(tags[0]) === bundle && (route === 'index' || preloaded)) return false;

  const recorded = tags.length === 1 ? tags[0].match(dataModulesPattern)?.[1] : null;
  const found = tags.map(sourceOf);
  const previousBundle = tags.length === 1 && /^route-[\w.-]+\.bundle\.js$/.test(found[0] || '');
  if (!recorded && !previousBundle && (found.length !== modules.length || found.some((source, index) => source !== modules[index]))) {
    throw new Error(
      `${route}.html module scripts do not match tools/build-routes.js.\n` +
      `Expected: ${modules.join(', ')}\n` +
      `Found:    ${found.map(source => source || '[inline module]').join(', ')}`
    );
  }

  let inserted = false;
  let next = markup.replace(moduleScriptPattern(), () => {
    if (inserted) return '';
    inserted = true;
    return `<script type="module" src="./${bundle}" data-modules="${modules.join(',')}"></script>`;
  });
  if (!inserted) throw new Error(`Could not insert the bundle script into ${route}.html`);
  // Start the route graph before the HTML parser reaches the module script.
  // The Playground has its own generated marker block; every other route gets
  // one preload that is replaced with the new hash on each build.
  if (route !== 'index') {
    next = next.replace(routePreloadPattern, '').replace(
      moduleScriptPattern(),
      tag => `<link rel="modulepreload" href="./${bundle}">\n  ${tag}`
    );
  }
  await writeFile(htmlPath, next);
  return true;
}

// The Playground head carries the shared shell sheets in one data-core-sources
// link. Fold them into one minified, content-hashed, immutable stylesheet, and
// keep the declared layer wrapping so the cascade is unchanged. The link keeps
// the source list, so later builds read the real files, not this output.
async function syncCoreStyles() {
  const htmlPath = join(appDirectory, 'index.html');
  const markup = await readFile(htmlPath, 'utf8');
  const link = markup.match(coreLinkPattern);
  if (!link) return { changed: false, name: '', raw: 0, bytes: 0, sources: 0 };

  const sources = link[1].split(',')
    .map(value => value.trim())
    .filter(Boolean)
    .map(entry => {
      const [href, layer] = entry.split(':');
      return { href, layer: layer || '' };
    });
  if (!sources.length) throw new Error('index.html core stylesheet has no data-core-sources entries.');

  const sheets = [];
  for (const source of sources) {
    const css = await readFile(join(appDirectory, source.href), 'utf8');
    sheets.push(source.layer ? `@layer ${source.layer}{${css}}` : css);
  }
  // The core shell is the largest stylesheet on the busiest route. Purge it
  // against the Playground markup and its full static/dynamic module graph,
  // using the same safelist as every route stylesheet. Runtime state classes
  // and theme tokens stay in the list above.
  let coreCss = sheets.join('\n');
  if (process.env.CODEFIELD_PURGE_CSS !== '0') {
    const purged = await new PurgeCSS().purge({
      content: [
        { raw: stripCriticalStyle(markup), extension: 'html' },
        ...await routeSources([...(routes.index || []), 'studio-layout.js'])
      ],
      css: [{ raw: coreCss }],
      safelist: purgeSafelist
    });
    coreCss = purged[0]?.css || coreCss;
  }
  const output = await transform(coreCss, { loader: 'css', minify: true });
  const digest = createHash('sha256').update(output.code).digest('hex').slice(0, 10).toUpperCase();
  const name = `route-core.${digest}.css`;
  await writeFile(join(appDirectory, name), output.code);

  const recorded = sources.map(source => (source.layer ? `${source.href}:${source.layer}` : source.href)).join(',');
  const bundled = `<link rel="stylesheet" href="./${name}" data-core-sources="${recorded}">`;
  const next = markup.replace(coreLinkPattern, bundled);
  if (next !== markup) await writeFile(htmlPath, next);
  return { changed: next !== markup, name, raw: sheets.reduce((total, sheet) => total + sheet.length, 0), bytes: output.code.length, sources: sources.length };
}

async function syncIndexPreloads(bundle){
  if(!bundle)return {changed:false};
  const htmlPath=join(appDirectory,'index.html');
  const markup=await readFile(htmlPath,'utf8');
  const start='<!-- cf-index-preload:start -->';
  const end='<!-- cf-index-preload:end -->';
  const from=markup.indexOf(start);
  const to=markup.indexOf(end,from+start.length);
  if(from<0||to<0)return {changed:false};
  // The Playground hydrates on first intent. Keep the entry out of the
  // initial request waterfall; the inline boot loader imports it on demand.
  const next=markup.slice(0,from+start.length)+'\n  '+markup.slice(to);
  if(next===markup)return {changed:false};
  await writeFile(htmlPath,next);
  return {changed:true,count:0};
}

const packPreloadStart = '<!-- cf-learn-pack-preload:start -->';
const packPreloadEnd = '<!-- cf-learn-pack-preload:end -->';
async function syncLearnPackPreload(bundleSource) {
  const htmlPath = join(appDirectory, 'learn.html');
  const markup = await readFile(htmlPath, 'utf8');
  const from = markup.indexOf(packPreloadStart);
  const to = markup.indexOf(packPreloadEnd, from + packPreloadStart.length);
  if (from < 0 || to < 0) return false;

  // The Learn bundle owns the lazy pack imports. Read their final hashed URLs
  // from the built bundle so the page can start the matching fetch before the
  // big route bundle has parsed.
  const urls = {};
  const pattern = /(?:"([^"]+)"|'([^']+)'|([A-Za-z][\w-]*)):\(\)=>import\("\.\/(route-chunk-[A-Z0-9]+\.js)"\)\.then\([^)]*\)/g;
  for (const match of bundleSource.matchAll(pattern)) {
    const track = match[1] || match[2] || match[3];
    urls[track] = `./${match[4]}`;
  }
  if (!urls.rust) throw new Error('Could not find the Rust content pack in the Learn bundle.');

  // A pack entry is tiny and imports the real content. Start the whole pack
  // graph, not just the entry, so the lesson text is already in flight while
  // the main Learn bundle loads.
  const graph = async entry => {
    const seen = new Set();
    const queue = [entry];
    while (queue.length) {
      const href = queue.shift();
      if (seen.has(href)) continue;
      seen.add(href);
      const source = await readFile(join(appDirectory, href.replace(/^\.\//, '')), 'utf8');
      for (const match of source.matchAll(/(?:from|import)\s*["'](\.\/route-chunk-[A-Z0-9]+\.js)["']/g)) {
        queue.push(match[1]);
      }
    }
    return [...seen];
  };
  for (const track of Object.keys(urls)) urls[track] = await graph(urls[track]);

  const stamp = `?pack-preload=${Date.now()}`;
  const [{ curriculum }, { curriculumIndex }, { LEARN_PROGRESS_KEY }, { CODE_LANGUAGES }, { languageStarts }] = await Promise.all([
    import(`${pathToFileURL(join(appDirectory, 'curriculum.js')).href}${stamp}`),
    import(`${pathToFileURL(join(appDirectory, 'content', 'curriculum-index.js')).href}${stamp}`),
    import(`${pathToFileURL(join(appDirectory, 'learn-progress.js')).href}${stamp}`),
    import(`${pathToFileURL(join(appDirectory, 'code-languages.js')).href}${stamp}`),
    import(`${pathToFileURL(join(appDirectory, 'learn-initial.js')).href}${stamp}`)
  ]);
  const allLessons = [...(curriculum.lessons || []), ...(curriculumIndex.lessons || [])];
  const lessons = {};
  for (const lesson of allLessons) {
    if (lesson.id && lesson.track) lessons[lesson.id] = lesson.track;
  }
  const byId = new Map(allLessons.map(lesson => [lesson.id, lesson]));
  const ordered = [...(curriculum.tracks || []), ...(curriculumIndex.tracks || [])]
    .flatMap(track => (track.lessonIds || []).map(id => byId.get(id)).filter(Boolean));
  const languageStart = languageStarts(ordered, CODE_LANGUAGES);
  const script = `<script>window.__cfLearnPackPreload=${JSON.stringify({key: LEARN_PROGRESS_KEY, urls, lessons, languageStart})};</script>`;
  const next = markup.slice(0, from + packPreloadStart.length) + `\n${script}\n` + markup.slice(to);
  if (next === markup) return false;
  await writeFile(htmlPath, next);
  return true;
}

// Keep the experiments isolated so they cannot invalidate the original Board's chunks.
async function buildScenes() {
  const names=[];
  const changedMarkup=new Set();
  for (const [route,entry] of [['scene-lab','scene-lab/lab.js'],['scene-project','scene-lab/project.js']]) {
    const styles=await syncStyles(route,[entry]);
    if(styles.changed) changedMarkup.add(route+'.html');
    const {outputFiles:[file]}=await build({
      entryPoints:[join(appDirectory,entry)], bundle:true,format:'esm',minify:true,
      plugins:[{name:'shared-compiler',setup(ctx){
        ctx.onResolve({filter:/^\.\.\/(workspace-editor|iron-engine\/core)\.js$/},args=>({path:args.path.slice(1),external:true}));
      }}],write:false,
      outdir:appDirectory,absWorkingDir:appDirectory
    });
    const digest=createHash('sha256').update(file.contents).digest('hex').slice(0,10).toUpperCase();
    const name='route-'+route+'.'+digest+'.bundle.js';
    await writeFile(join(appDirectory,name),file.contents);
    if(await syncMarkup(route,[entry],name)) changedMarkup.add(route+'.html');
    names.push(...styles.names,name);
  }
  return {names,changedMarkup};
}
async function buildRouteTree() {
  const timing = process.env.CODEFIELD_BUILD_TIMING === '1';
  const serial = process.env.CODEFIELD_BUILD_SERIAL === '1';
  const temporaryDirectory = await mkdtemp(join(root, 'tools', '.route-build-'));
  let outputs;
  const bundleByRoute = new Map();
  const changedMarkup = new Set();
  const styleNames = [];
  const shellChanged = await syncIndexStaticShell();
  if (shellChanged) changedMarkup.add('index.html');
  const buildsStarted = performance.now();
  let builds;
  let buildsSettled;
  try {
    const deferredShell = routes.index ? await readFile(join(appDirectory, 'index-deferred.tpl'), 'utf8') : '';
    await Promise.all(Object.entries(routes).map(async ([route, modules]) => {
      let entry = modules.map(module => `import ${JSON.stringify('../../app/' + module)};`).join('\n') + '\n';
      if (route === 'index') {
        if (!deferredShell.includes('<!-- cf-deferred-shell -->')) throw new Error('app/index-deferred.tpl is missing its marker');
        await writeFile(join(temporaryDirectory, 'index-shell.js'),
          `import {mountShell} from '../../app/index-shell.js';mountShell(${JSON.stringify(deferredShell)});\n`
        );
        entry = `import './index-shell.js';\n` + entry;
      }
      await writeFile(join(temporaryDirectory, route + '.js'), entry);
    }));

    const buildRoutes = routeNames => build({
      absWorkingDir: root,
      entryPoints: Object.fromEntries(routeNames.map(route => [
        route,
        join(temporaryDirectory, route + '.js')
      ])),
      outdir: appDirectory,
      entryNames: 'route-[name].bundle',
      chunkNames: 'route-chunk-[hash]',
      assetNames: 'route-asset-[hash]',
      bundle: true,
      splitting: true,
      // Keep the palette at its stable URL. The service worker precaches this
      // file, so a saved light or custom theme still works offline.
      external: ['./workspace-palette.js'],
      format: 'esm',
      platform: 'browser',
      target: ['es2022'],
      minify: true,
      sourcemap: false,
      legalComments: 'none',
      write: false,
      logLevel: 'warning'
    });
    const allRoutes = Object.keys(routes);
    // The Playground is the entry most visits use, and it imported 31 shared
    // static chunks before its first paint. A single-entry build inlines those
    // static imports. Dynamic imports still become separate lazy chunks.
    // Other routes stay grouped so their shared curriculum code is not copied
    // into every page.
    const passTime = async (name, promise) => {
      const started = performance.now();
      const result = await promise;
      if (timing) console.log(`  ${name}: ${(performance.now() - started).toFixed(0)} ms`);
      return result;
    };
    builds = Promise.all([
      allRoutes.includes('index') ? passTime('index build', buildRoutes(['index'])) : null,
      passTime('shared build', buildRoutes(allRoutes.filter(route => route !== 'index')))
    ].filter(Boolean)).then(result => {
      if (timing) console.log(`  route graph: ${(performance.now() - buildsStarted).toFixed(0)} ms`);
      return result;
    });
    // Handle a rejected graph while CSS is still running, then await it again
    // below so the normal path still sees the error.
    buildsSettled = builds.catch(() => {});

    // CSS and the route graph do not depend on each other. PurgeCSS is the
    // slowest part of a build, so run it while esbuild works instead of after
    // the graph. The graph then does not sit on the critical path.
    if (serial) await builds;
    const stylesStarted = performance.now();
    try {
      const core = await syncCoreStyles();
      if (core.name) styleNames.push(core.name);
      if (core.changed) changedMarkup.add('index.html');
      if (core.name) {
        console.log(`Core shell CSS: ${core.sources} sheets, ${(core.raw / 1024).toFixed(0)} KiB -> ${core.name} (${(core.bytes / 1024).toFixed(0)} KiB minified).`);
      }
      for (const [route, modules] of Object.entries(routes)) {
        const routeStarted = performance.now();
        const styles = await syncStyles(route, modules);
        if (timing) console.log(`  ${route} css: ${(performance.now() - routeStarted).toFixed(0)} ms`);
        styleNames.push(...styles.names);
        if (styles.changed) changedMarkup.add(route + '.html');
      }
    } catch (stylesError) {
      const buildError = await builds.then(() => null, error => error);
      if (buildError) {
        throw new AggregateError(
          [stylesError, buildError],
          `Route styles failed (${stylesError.message}); route bundles also failed (${buildError.message})`
        );
      }
      throw stylesError;
    }
    if (timing) console.log(`  route styles: ${(performance.now() - stylesStarted).toFixed(0)} ms`);

    const [indexBuild, sharedBuild] = await builds;
    outputs = [...(indexBuild?.outputFiles || []), ...sharedBuild.outputFiles];
    // esbuild's [hash] includes the temporary entry path, so an unchanged
    // build would still invalidate every browser cache. Hash the finished
    // bytes ourselves: the entry is not imported by anything, so renaming it
    // is safe, while shared chunks keep their content hash.
    for (const output of outputs) {
      const entry = basename(output.path).match(/^route-(.+)\.bundle\.js$/);
      if (!entry) continue;
      const digest = createHash('sha256').update(output.contents).digest('hex').slice(0, 10).toUpperCase();
      const name = `route-${entry[1]}.${digest}.bundle.js`;
      bundleByRoute.set(entry[1], name);
      output.path = join(appDirectory, name);
    }
  } finally {
    if (buildsSettled) await buildsSettled;
    await rm(temporaryDirectory, { recursive: true, force: true });
  }

  outputs = [...new Map(outputs.map(output => [output.path, output])).values()];
  for (const output of outputs) {
    if (dirname(output.path) !== appDirectory) {
      throw new Error(`Refusing to write a route bundle outside app/: ${output.path}`);
    }
    await writeFile(output.path, output.contents);
  }

  const markupStarted = performance.now();
  const indexPreload=await syncIndexPreloads(bundleByRoute.get('index'));
  if(indexPreload.changed)changedMarkup.add('index.html');
  if(indexPreload.count)console.log(`Index preload: ${indexPreload.count} startup module(s).`);
  for (const [route, modules] of Object.entries(routes)) {
    const bundle = bundleByRoute.get(route);
    if (!bundle) throw new Error(`No bundle was produced for ${route}.html`);
    if (await syncMarkup(route, modules, bundle)) changedMarkup.add(route + '.html');
    if (route === 'learn') {
      const source = await readFile(join(appDirectory, bundle), 'utf8');
      if (await syncLearnPackPreload(source)) changedMarkup.add('learn.html');
    }
  }
  if (timing) console.log(`  route markup: ${(performance.now() - markupStarted).toFixed(0)} ms`);
  const generated = new Set(outputs.map(output => output.path.slice(appDirectory.length + 1)));
  const scenes = await buildScenes();
  for (const name of scenes.names) generated.add(name);
  for (const route of scenes.changedMarkup) changedMarkup.add(route);
  for (const name of styleNames) generated.add(name);
  const precompressNames = new Set([...generated].filter(name => /^route-[\w.-]+\.(?:js|css)$/.test(name)));
  for (const name of await readdir(appDirectory)) if (name.endsWith('.html')) precompressNames.add(name);
  await writePrecompressedSidecars([...precompressNames]);
  // Include the unhashed shell files in the build identity so a shell-only
  // deploy still changes /api/build/version and triggers the update notice.
  const shellAssets = {};
  for (const name of ['pwa.js', 'update-recovery.js', 'offline-readiness.js', 'sw.js', 'offline.html', 'manifest.webmanifest']) {
    try {
      shellAssets[name] = createHash('sha256').update(await readFile(join(appDirectory, name))).digest('hex').slice(0, 16);
    } catch {}
  }
  const manifest = buildManifestFrom({
    assets: [...generated],
    routeBundles: Object.fromEntries(bundleByRoute),
    shell: shellAssets
  });
  await writeFile(join(appDirectory, 'build-manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
  const scripts = outputs.filter(output => /\.js$/.test(output.path));
  const stylesheets = await Promise.all(styleNames.map(name => readFile(join(appDirectory, name), 'utf8').then(text => text.length, () => 0)));
  console.log(`Built ${Object.keys(routes).length} route entries (${scripts.length} JS files, ${(scripts.reduce((total, output) => total + output.contents.length, 0) / 1024).toFixed(0)} KiB; ${stylesheets.length} CSS files, ${(stylesheets.reduce((total, bytes) => total + bytes, 0) / 1024).toFixed(0)} KiB).`);
  if (changedMarkup.size) console.log(`Updated ${[...changedMarkup].join(', ')}.`);
  return {generated,changedMarkup};
}

export function buildManifestFrom({ assets = [], routeBundles = {}, shell = {} } = {}) {
  const normalizedAssets = [...new Set((Array.isArray(assets) ? assets : [])
    .filter(value => typeof value === 'string')
    .map(value => value.trim().replace(/^\.\//, '').replace(/\\/g, '/'))
    .filter(Boolean))].sort();
  const bundles = Object.fromEntries(Object.entries(routeBundles && typeof routeBundles === 'object' ? routeBundles : {})
    .filter(([key, value]) => typeof key === 'string' && typeof value === 'string' && key && value)
    .map(([key, value]) => [key, value.replace(/^\.\//, '')])
    .sort(([a], [b]) => a.localeCompare(b)));
  const shellHashes = Object.fromEntries(Object.entries(shell && typeof shell === 'object' && !Array.isArray(shell) ? shell : {})
    .filter(([key, value]) => typeof key === 'string' && key && typeof value === 'string' && value)
    .map(([key, value]) => [key.replace(/^\.\//, ''), value])
    .sort(([a], [b]) => a.localeCompare(b)));
  const buildId = createHash('sha256')
    .update(JSON.stringify({ version: 1, assets: normalizedAssets, routeBundles: bundles, shell: shellHashes }))
    .digest('hex')
    .slice(0, 16)
    .toUpperCase();
  return { version: 1, buildId, assets: normalizedAssets, routeBundles: bundles, shell: shellHashes };
}

async function removeStaleRoutes(generated) {
  const stale = (await readdir(appDirectory)).filter(file =>
    /^route-[\w.-]+\.bundle\.js$/.test(file) ||
    /^route-chunk-[A-Z0-9]+\.js$/.test(file) ||
    /^route-asset-[A-Z0-9]+\./.test(file) ||
    /^route-[\w.-]+\.css$/.test(file)
  ).filter(file => !generated.has(file));
  await Promise.all(stale.map(file => rm(join(appDirectory, file), { force: true })));
  if (stale.length) console.log(`Removed ${stale.length} stale route file(s): ${stale.join(', ')}.`);
}

async function main() {
  if (process.argv.includes('--studio-only')) {
    await buildScenes();
    for (const [route, modules] of Object.entries(routes)) {
      if ((await readFile(join(appDirectory, route + '.html'), 'utf8')).includes('studio-layout.js')) await syncStyles(route, modules);
    }
    return;
  }

  // UI history counts the generated HTML. Record the source snapshot first,
  // then record it again after the route pass settles the markup. If the counts
  // changed, run the route pass once more so the page bundles the final data.
  // A repeat build then finds nothing to change and leaves the tree identical.
  await buildUiHistory();
  let result = await buildRouteTree();
  if (result.changedMarkup.size && await buildUiHistory()) {
    result = await buildRouteTree();
    if (result.changedMarkup.size && await buildUiHistory()) {
      await removeStaleRoutes(result.generated);
      throw new Error('UI history changed after the route build settled; the build did not converge.');
    }
  }
  await removeStaleRoutes(result.generated);
}

const isMain = Boolean(process.argv[1]) && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url));
if (isMain) {
  main().catch(error => {
    console.error(error.message || error);
    process.exitCode = 1;
  });
}
