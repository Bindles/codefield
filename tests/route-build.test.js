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

const appDirectory = fileURLToPath(new URL('../app/', import.meta.url));
const digest = contents => createHash('sha256').update(contents).digest('hex').slice(0, 10).toUpperCase();
const attribute = (tag, name) => tag.match(new RegExp('\\b' + name + '\\s*=\\s*"([^"]*)"', 'i'))?.[1] || '';

test('generated route HTML points at content-hashed, existing assets', async () => {
  const pages = (await readdir(appDirectory)).filter(file => file.endsWith('.html'));
  let routed = 0;
  for (const page of pages) {
    const markup = await readFile(resolve(appDirectory, page), 'utf8');
    const modules = [...markup.matchAll(/<script\b[^>]*\btype="module"[^>]*><\/script>/gi)].map(match => match[0]);
    if (!modules.length) continue;
    routed += 1;
    assert.equal(modules.length, 1, `${page} has one route module`);
    const source = attribute(modules[0], 'src').replace(/^\.\//, '');
    assert.match(source, /^route-[\w-]+\.[A-Z0-9]+\.bundle\.js$/, `${page} uses a hashed route bundle`);
    assert.ok(attribute(modules[0], 'data-modules'), `${page} records its source modules`);
    for (const module of attribute(modules[0], 'data-modules').split(',')) {
      await access(resolve(appDirectory, module));
    }
    const bundle = await readFile(resolve(appDirectory, source));
    assert.equal(source.match(/\.([A-Z0-9]+)\.bundle\.js$/)[1], digest(bundle), `${page} bundle hash is current`);
    if (page !== 'index.html') {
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
      const sources = attribute(tag, 'data-sources').split(',').filter(Boolean).map(entry => entry.split(':')[0].replace(/^\.\//, ''));
      for (const stylesheet of sources) await access(resolve(appDirectory, stylesheet));
      for (const sheet of ['compact-error.css', 'core-foundation.css', 'playground-cockpit.css', 'signature.css', 'lyra.css', 'playground-phone.css']) {
        assert.ok(sources.includes(sheet), `${page} responsive split includes ${sheet}`);
      }
      const configMatch = tag.match(/const c=(\{.*?\}),m=matchMedia/);
      assert.ok(configMatch, `${page} responsive split records its stylesheet config`);
      const config = JSON.parse(configMatch[1]);
      assert.equal(config.query, RESPONSIVE_QUERY, `${page} responsive split uses the shared query`);
      for (const [variant, pattern] of [['desktop', /^route-index\.[A-Z0-9]+\.css$/], ['full', /^route-index-full\.[A-Z0-9]+\.css$/]]) {
        const name = config[variant].replace(/^\.\//, '');
        assert.match(name, pattern, `${page} ${variant} split stylesheet is hashed`);
        const css = await readFile(resolve(appDirectory, name));
        const cssText = css.toString('utf8');
        assert.equal(name.match(/\.([A-Z0-9]+)\.css$/)[1], digest(css), `${page} ${variant} split stylesheet hash is current`);
        assert.doesNotMatch(cssText, /@import\s+url\(/, `${page} ${variant} split stylesheet has no @import chain`);
        assert.match(cssText, /\.compact-error/, `${page} ${variant} split stylesheet includes the error card`);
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
  assert.equal(routed, 30, 'every routed page including the two Scene Lab views was checked');
});

test('Playground boot keeps method-info behind the lazy loader', async () => {
  for (const file of ['app.js', 'workspace-editor.js']) {
    const source = await readFile(resolve(appDirectory, file), 'utf8');
    assert.doesNotMatch(source, /from\s*['"]\.\/method-info\.js['"]/, `${file} imports method-info statically`);
  }
  const loader = await readFile(resolve(appDirectory, 'method-info-loader.js'), 'utf8');
  assert.match(loader, /import\('\.\/method-info\.js'\)/, 'the lazy loader owns the method-info dynamic import');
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
