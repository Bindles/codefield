import { test } from 'node:test';
import assert from 'node:assert/strict';
import { access, readFile, readdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { curriculum } from '../app/curriculum.js';
import { curriculumIndex } from '../app/content/curriculum-index.js';
import { CODE_LANGUAGES } from '../app/code-languages.js';
import { languageStarts } from '../app/learn-initial.js';
import { RESPONSIVE_QUERY } from '../tools/css-split.js';
import { buildManifestFrom } from '../tools/build-routes.js';

const appDirectory = fileURLToPath(new URL('../app/', import.meta.url));
const digest = contents => createHash('sha256').update(contents).digest('hex').slice(0, 10).toUpperCase();
const attribute = (tag, name) => tag.match(new RegExp('\\b' + name + '\\s*=\\s*"([^"]*)"', 'i'))?.[1] || '';

test('generated route HTML points at content-hashed, existing assets', async () => {
  const pages = (await readdir(appDirectory)).filter(file => file.endsWith('.html'));
  let routed = 0;
  for (const page of pages) {
    const markup = await readFile(resolve(appDirectory, page), 'utf8');
    const modules = [...markup.matchAll(/<script\b[^>]*\btype="module"[^>]*><\/script>/gi)].map(match => match[0]);
    const bootLoader = page === 'index.html'
      ? markup.match(/<script\b[^>]*\bdata-bundle="\.\/(route-index\.[A-Z0-9]+\.bundle\.js)"[^>]*\bdata-modules="([^"]+)"[^>]*>/i)
      : null;
    if (!modules.length && !bootLoader) continue;
    routed += 1;
    if (page === 'index.html') {
      assert.equal(modules.length, 0, 'index.html defers its route module through the boot loader');
      assert.ok(bootLoader, 'index.html has one inline boot loader with a hashed bundle and module list');
      const source = bootLoader[1];
      assert.match(source, /^route-index\.[A-Z0-9]+\.bundle\.js$/, `${page} uses a hashed route bundle`);
      for (const module of bootLoader[2].split(',')) {
        await access(resolve(appDirectory, module));
      }
      const bundle = await readFile(resolve(appDirectory, source));
      const bundleText = bundle.toString('utf8');
      assert.equal(source.match(/\.([A-Z0-9]+)\.bundle\.js$/)[1], digest(bundle), `${page} bundle hash is current`);
      assert.match(bundleText, /cf-deferred-shell/, 'index bundle reveals the deferred shell before the app modules run');
      const shellSource = await readFile(resolve(appDirectory, 'index-shell.js'), 'utf8');
      assert.match(shellSource, /export function mountShell/, 'the shell mount logic lives in a source module, not the build script');
      for (const marker of ['data-static-editor-bar', 'data-static-editor-foot', "node.id === 'reference'", "node.id === 'start-flow-host'", "classList.contains('panel-bar')", "classList.contains('editor-foot')"]) {
        assert.ok(shellSource.includes(marker), `app/index-shell.js keeps the ${marker} mount rule`);
      }
      assert.ok(bundleText.indexOf('cf-deferred-shell') < bundleText.indexOf('#selected-detail'), 'the shell mount runs before app entry code');
      const preloads = [...markup.matchAll(/<link\b[^>]*\brel="modulepreload"[^>]*>/gi)];
      assert.equal(preloads.length, 0, 'index.html keeps its route bundle out of the initial waterfall');
      assert.match(markup, /<style\b[^>]*\bdata-critical\b[^>]*>[\s\S]*?<\/style>/i, 'index.html inlines its first-paint CSS');
      assert.match(markup, /@layer cf-critical/, 'index.html keeps critical CSS below the full design sheet');
      assert.doesNotMatch(markup, /id="cf-deferred-shell"/i, 'index.html keeps the deferred shell out of first paint');
      const deferredShell = await readFile(resolve(appDirectory, 'index-deferred.tpl'), 'utf8');
      assert.match(deferredShell, /<!-- cf-deferred-shell -->/, 'the deferred shell source carries its marker');
      assert.match(deferredShell, /id="practice"/, 'the deferred shell source holds the below-fold panels');
      assert.doesNotMatch(markup, /<link\b[^>]*\brel="manifest"[^>]*>/i, 'index.html keeps the manifest link out of first paint');
      assert.doesNotMatch(markup, /<script\b[^>]*\bsrc="\.\/studio-layout\.js"[^>]*>/i, 'index.html loads studio layout only after hydration');
      assert.match(markup, /<link\b[^>]*\brel="icon"[^>]*\bhref="data:image\/svg\+xml/i, 'index.html inlines its favicon');
      const critical = markup.match(/<style\b[^>]*\bdata-critical\b[^>]*>([\s\S]*?)<\/style>/i)?.[1] || '';
      assert.match(critical, /scrollbar-gutter:stable/, 'index.html reserves the scrollbar gutter before hydration');
      assert.match(critical, /html:not\(\[data-cf-hydrated\]\) \.code-highlight\{display:none\}/, 'index.html hides the static highlight before hydration');
      assert.match(critical, /html:not\(\[data-cf-hydrated\]\) \.code-input\{[^}]*color:#cbd5e3/, 'index.html keeps pre-hydration typing visible');
      const loader = markup.match(/<script\b[^>]*\bdata-bundle="\.\/route-index\.[A-Z0-9]+\.bundle\.js"[^>]*>([\s\S]*?)<\/script>/i)?.[1] || '';
      assert.match(loader, /\.then\(\(\)=>\{root\.dataset\.cfHydrated='1'\}\)/, 'index.html marks hydration only after the bundle imports');
      assert.match(markup, /data-static-run/, 'the static Run control is marked for the first-tap replay');
      assert.doesNotMatch(loader, /getElementById\('cf-deferred-shell'\)/, 'the boot loader does not carry deferred shell markup');
      assert.match(loader, /closest\('\[data-static-run\]'\)/, 'index.html replays a tap on the static Run control after hydration');
      assert.match(loader, /Promise\.resolve\(window\.__cfRouteStyles\?\.activate\?\.\(\)\)/, 'index.html waits for the active route stylesheet before revealing');
      assert.match(markup, /dataset\.coreSources=''/, 'the route stylesheet link marks the folded core styles so core-foundation does not fetch them again');
    } else {
      assert.equal(modules.length, 1, `${page} has one route module`);
      const source = attribute(modules[0], 'src').replace(/^\.\//, '');
      assert.match(source, /^route-[\w-]+\.[A-Z0-9]+\.bundle\.js$/, `${page} uses a hashed route bundle`);
      assert.ok(attribute(modules[0], 'data-modules'), `${page} records its source modules`);
      for (const module of attribute(modules[0], 'data-modules').split(',')) {
        await access(resolve(appDirectory, module));
      }
      const bundle = await readFile(resolve(appDirectory, source));
      assert.equal(source.match(/\.([A-Z0-9]+)\.bundle\.js$/)[1], digest(bundle), `${page} bundle hash is current`);
      const preloads = [...markup.matchAll(/<link\b[^>]*\brel="modulepreload"[^>]*>/gi)].map(match => match[0]);
      assert.equal(preloads.length, 1, `${page} has one route preload`);
      assert.ok(preloads[0].includes(`href="./${source}"`), `${page} preloads its own bundle`);
    }

    // The responsive split writes its stylesheet link from an inline script;
    // ignore script text so only real head links are counted here.
    const styleMarkup = markup.replace(/<script\b[\s\S]*?<\/script>/gi, '');
    const styles = [...styleMarkup.matchAll(/<link\b[^>]*\brel="stylesheet"[^>]*>/gi)].map(match => match[0]);
    const splitStyles = [...markup.matchAll(/<script\b[^>]*\bdata-style-split\b[^>]*>[\s\S]*?<\/script>/gi)].map(match => match[0]);
    if (page === 'index.html') assert.equal(splitStyles.length, 1, 'index.html has one responsive style split');
    else assert.equal(splitStyles.length, 0, `${page} has no responsive style split`);
    // The Playground also links one shared shell sheet (route-core) that the
    // build folds out of its head @import chain. It is hashed like a route
    // sheet, and the build must not leave a serial @import fetch behind.
    // The Playground's responsive split replaces that link with a desktop and
    // full variant, so its core sources are checked through the split below.
    const coreSheets = styles.filter(tag => attribute(tag, 'data-core-sources'));
    const routeSheets = styles.filter(tag => !attribute(tag, 'data-core-sources'));
    if (page === 'index.html' && splitStyles.length) {
      assert.equal(coreSheets.length, 0, 'index.html folds its core sheets into the responsive split');
    } else {
      assert.ok(coreSheets.length <= 1, `${page} has at most one shared core stylesheet`);
      if (page === 'index.html') assert.equal(coreSheets.length, 1, 'index.html has one shared core stylesheet');
    }
    for (const tag of splitStyles) {
      assert.match(attribute(tag, 'data-sources'), /core-foundation\.css/, 'the split script keeps its data-sources list for build and fallback discovery');
      assert.doesNotMatch(tag, /\.dataset\.sources\s*=/, 'the runtime link does not duplicate the source list');
      const sources = attribute(tag, 'data-sources').split(',').filter(Boolean).map(entry => entry.split(':')[0].replace(/^\.\//, ''));
      for (const stylesheet of sources) await access(resolve(appDirectory, stylesheet));
      for (const sheet of ['compact-error.css', 'core-foundation.css', 'playground-cockpit.css', 'signature.css', 'lyra.css', 'playground-phone.css']) {
        assert.ok(sources.includes(sheet), `${page} responsive split includes ${sheet}`);
      }
      assert.doesNotMatch(tag, /document\.write/, `${page} responsive split does not block first paint on the full sheet`);
      const configMatch = tag.match(/const c=(\{.*?\}),m=matchMedia/);
      assert.ok(configMatch, `${page} responsive split records its stylesheet config`);
      const config = JSON.parse(configMatch[1]);
      assert.equal(config.query, RESPONSIVE_QUERY, `${page} responsive split uses the shared query`);
      assert.match(tag, /return ensure\(\)\.then\(\(\)=>activate\(\)\)/, `${page} responsive split re-checks the target sheet after a pending load`);
      for (const [variant, pattern] of [['desktop', /^route-index\.[A-Z0-9]+\.css$/], ['full', /^route-index-full\.[A-Z0-9]+\.css$/]]) {
        const name = config[variant].replace(/^\.\//, '');
        assert.match(name, pattern, `${page} ${variant} split stylesheet is hashed`);
        const css = await readFile(resolve(appDirectory, name));
        const cssText = css.toString('utf8');
        assert.equal(name.match(/\.([A-Z0-9]+)\.css$/)[1], digest(css), `${page} ${variant} split stylesheet hash is current`);
        assert.doesNotMatch(cssText, /@import\s+url\(/, `${page} ${variant} split stylesheet has no @import chain`);
        assert.match(cssText, /\.compact-error/, `${page} ${variant} split stylesheet includes the error card`);
      }
      assert.match(tag, /ensureLazy/, `${page} responsive split exposes the late stylesheet loader`);
      for (const [variant, pattern] of [['lazy', /^route-index-late\.[A-Z0-9]+\.css$/], ['lazyFull', /^route-index-late-full\.[A-Z0-9]+\.css$/]]) {
        assert.ok(config[variant], `${page} responsive split records its ${variant} stylesheet`);
        const name = config[variant].replace(/^\.\//, '');
        assert.match(name, pattern, `${page} ${variant} split stylesheet is hashed`);
        const css = await readFile(resolve(appDirectory, name));
        const cssText = css.toString('utf8');
        assert.equal(name.match(/\.([A-Z0-9]+)\.css$/)[1], digest(css), `${page} ${variant} split stylesheet hash is current`);
        assert.doesNotMatch(cssText, /@import\s+url\(/, `${page} ${variant} split stylesheet has no @import chain`);
        assert.doesNotMatch(cssText, /\.compact-error/, `${page} ${variant} split stylesheet leaves eager rules out`);
      }
    }
    for (const tag of coreSheets) {
      const name = attribute(tag, 'href').replace(/^\.\//, '');
      assert.match(name, /^route-core\.[A-Z0-9]+\.css$/, `${page} uses a hashed core stylesheet`);
      const coreSources = attribute(tag, 'data-core-sources').split(',').filter(Boolean).map(entry => entry.split(':')[0]);
      for (const stylesheet of coreSources) await access(resolve(appDirectory, stylesheet));
      for (const sheet of ['compact-error.css', 'core-foundation.css', 'playground-cockpit.css', 'signature.css', 'lyra.css']) {
        assert.ok(coreSources.includes(sheet), `${page} core bundle includes ${sheet}`);
      }
      const css = await readFile(resolve(appDirectory, name));
      const cssText = css.toString('utf8');
      assert.equal(name.match(/\.([A-Z0-9]+)\.css$/)[1], digest(css), `${page} core stylesheet hash is current`);
      assert.doesNotMatch(cssText, /@import\s+url\(/, `${page} core stylesheet has no @import chain`);
      assert.match(cssText, /\.compact-error/, `${page} core stylesheet includes the error card`);
    }
    if (routeSheets.length) {
      assert.ok(routeSheets.length <= 2, `${page} has at most two route stylesheets`);
      const deferred = routeSheets.filter(tag => /\bdata-deferred\b/.test(tag));
      if (page === 'index.html' && splitStyles.length) {
        assert.equal(routeSheets.length, 1, 'index.html has one deferred route stylesheet');
        assert.equal(deferred.length, 1, 'index.html marks its route stylesheet deferred');
        assert.match(deferred[0], /\bdisabled\b/, 'index.html starts its deferred stylesheet disabled');
      } else {
        assert.doesNotMatch(routeSheets[0], /\bdata-deferred\b/, `${page} starts with the blocking route stylesheet`);
        assert.doesNotMatch(routeSheets[0], /\bdisabled\b/, `${page} starts with its blocking stylesheet enabled`);
        if (routeSheets.length > 1) {
          assert.match(routeSheets[1], /\bdata-deferred\b/, `${page} puts the deferred route stylesheet second`);
          assert.equal(deferred.length, 1, `${page} marks one route stylesheet deferred`);
          assert.match(deferred[0], /\bdisabled\b/, `${page} starts its deferred stylesheet disabled`);
        } else {
          assert.equal(deferred.length, 0, `${page} has no deferred stylesheet without a split`);
        }
      }
      for (const tag of routeSheets) {
        const name = attribute(tag, 'href').replace(/^\.\//, '');
        assert.match(name, /^route-[\w-]+\.[A-Z0-9]+\.css$/, `${page} uses a hashed stylesheet`);
        const sources = attribute(tag, 'data-sources').split(',').filter(Boolean).map(entry => entry.split(':')[0].replace(/^\.\//, ''));
        assert.ok(sources.length, `${page} records its stylesheet sources`);
        for (const stylesheet of sources) await access(resolve(appDirectory, stylesheet));
        const css = await readFile(resolve(appDirectory, name));
        assert.equal(name.match(/\.([A-Z0-9]+)\.css$/)[1], digest(css), `${page} stylesheet hash is current`);
      }
    }

    assert.doesNotMatch(markup, /workspace-palette\.js/, `${page} does not load the palette eagerly`);
  }
  assert.equal(routed, 32, 'every routed page including the two Scene Lab views and two static pages was checked');
});

test('build manifest is deterministic and records sorted route assets', () => {
  const first = buildManifestFrom({
    assets: ['route-learn.X.bundle.js', './route-index.Y.bundle.js', 'route-index.Y.bundle.js'],
    routeBundles: { learn: 'route-learn.X.bundle.js', index: 'route-index.Y.bundle.js' }
  });
  const second = buildManifestFrom({
    assets: ['route-index.Y.bundle.js', 'route-learn.X.bundle.js'],
    routeBundles: { index: 'route-index.Y.bundle.js', learn: 'route-learn.X.bundle.js' }
  });
  assert.deepEqual(first, second);
  assert.equal(first.version, 1);
  assert.match(first.buildId, /^[A-F0-9]{16}$/);
  assert.deepEqual(first.assets, ['route-index.Y.bundle.js', 'route-learn.X.bundle.js']);
  assert.deepEqual(Object.keys(first.routeBundles), ['index', 'learn']);
  assert.notEqual(buildManifestFrom({assets: ['different.js']}).buildId, first.buildId);
  const shellOne = buildManifestFrom({assets: ['route-a.js'], shell: {'pwa.js': 'HASH-ONE'}});
  const shellTwo = buildManifestFrom({assets: ['route-a.js'], shell: {'pwa.js': 'HASH-TWO'}});
  assert.notEqual(shellOne.buildId, shellTwo.buildId, 'shell-only changes alter the build id');
  assert.deepEqual(shellOne.shell, {'pwa.js': 'HASH-ONE'});
});

test('stylesheet fallbacks read explicit bundled-link markers', async () => {
  const signature = await readFile(resolve(appDirectory, 'signature.js'), 'utf8');
  assert.match(signature, /link\[data-core-sources\],link\[data-sources\*="signature\.css"\]/, 'signature.js checks bundled link markers');
  assert.doesNotMatch(signature, /\],\[data-sources\*="signature\.css"\]/, 'signature.js does not treat an unrelated data-sources element as a bundled link');
  assert.match(signature, /document\.body\?\.dataset\.core === 'off'/, 'signature.js skips shared sheets on core opt-out pages');
  for (const page of ['scene-lab.html', 'scene-project.html']) {
    const markup = await readFile(resolve(appDirectory, page), 'utf8');
    assert.match(markup, /<body\b[^>]*\bdata-core="off"/, `${page} opts out of core`);
  }
  const core = await readFile(resolve(appDirectory, 'core-foundation.js'), 'utf8');
  assert.match(core, /link\[data-core-sources\],link\[data-sources\*="\.\/core-foundation\.css"\]/, 'core-foundation.js checks bundled link markers');
});

test('Playground boot keeps method-info behind the lazy loader', async () => {
  for (const file of ['app.js', 'workspace-editor.js']) {
    const source = await readFile(resolve(appDirectory, file), 'utf8');
    assert.doesNotMatch(source, /from\s*['"]\.\/method-info\.js['"]/, `${file} imports method-info statically`);
  }
  const loader = await readFile(resolve(appDirectory, 'method-info-loader.js'), 'utf8');
  assert.match(loader, /import\('\.\/method-info\.js'\)/, 'the lazy loader owns the method-info dynamic import');
});

test('Playground run stage does not pull in algorithm execution', async () => {
  const adapters = await readFile(resolve(appDirectory, 'run-stage-adapters.js'), 'utf8');
  assert.doesNotMatch(adapters, /algorithm-run\.js|pseudocode\.js/, 'shared adapters stay free of algorithm modules');
  const algorithm = await readFile(resolve(appDirectory, 'algorithm.js'), 'utf8');
  assert.match(algorithm, /from\s*['"]\.\/algorithm-stage\.js['"]/, 'Algorithm Studio uses its own stage adapter');
  const stage = await readFile(resolve(appDirectory, 'algorithm-stage.js'), 'utf8');
  assert.match(stage, /from\s*['"]\.\/algorithm-run\.js['"]/, 'the algorithm stage owns the algorithm-run import');
});

test('Learn pack preload covers every lesson and points at existing packs', async () => {
  const markup = await readFile(resolve(appDirectory, 'learn.html'), 'utf8');
  const match = markup.match(/window\.__cfLearnPackPreload=(\{[\s\S]*?\});<\/script>/);
  assert.ok(match, 'Learn embeds a generated pack preload map');
  const data = JSON.parse(match[1]);
  const lessons = [...curriculum.lessons, ...curriculumIndex.lessons];
  for (const lesson of lessons) {
    assert.equal(data.lessons[lesson.id], lesson.track, `${lesson.id} maps to its track`);
  }
  assert.equal(data.lessons['arrays-loops'], 'core');
  assert.equal(data.lessons['rust-first-steps'], 'rust');
  assert.equal(data.key, 'codefield.learn.v1');
  assert.ok(!data.urls[data.lessons['arrays-loops']], 'a core lesson starts no content pack');
  assert.ok(data.urls.rust.length > 1, 'the Rust pack graph is preloaded from its entry');

  for (const urls of Object.values(data.urls)) {
    for (const href of urls) await access(resolve(appDirectory, href.replace(/^\.\//, '')));
  }

  const byId = new Map(lessons.map(lesson => [lesson.id, lesson]));
  const ordered = [...curriculum.tracks, ...curriculumIndex.tracks]
    .flatMap(track => track.lessonIds.map(id => byId.get(id)).filter(Boolean));
  assert.deepEqual(data.languageStart, languageStarts(ordered, CODE_LANGUAGES), 'language starts match the Learn order');
});
