import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';

const app = new URL('../app/', import.meta.url);
const read = name => readFile(new URL(name, app), 'utf8');
const pngSize = buffer => ({
  width: buffer.readUInt32BE(16),
  height: buffer.readUInt32BE(20)
});

test('the manifest has a valid scope, start route, display, and colors', async () => {
  const manifest = JSON.parse(await read('manifest.webmanifest'));
  assert.equal(manifest.name, 'Codefield — see your code run');
  assert.equal(manifest.short_name, 'Codefield');
  assert.equal(manifest.lang, 'en');
  assert.equal(manifest.dir, 'ltr');
  assert.equal(manifest.display, 'standalone');
  assert.ok(manifest.display_override.includes('standalone'));
  assert.match(manifest.theme_color, /^#[0-9a-f]{6}$/i);
  assert.match(manifest.background_color, /^#[0-9a-f]{6}$/i);
  assert.match(manifest.start_url, /^\.\/index\.html/);
  assert.equal(manifest.scope, './');
  const base = new URL('manifest.webmanifest', app);
  const start = new URL(manifest.start_url, base);
  const scope = new URL(manifest.scope, base);
  assert.ok(scope.pathname.endsWith('/app/'), 'scope ends at the app directory');
  assert.ok(start.href.startsWith(scope.href), 'start_url stays inside scope');
});

test('the manifest ships 192, 512, and maskable icons at real sizes', async () => {
  const manifest = JSON.parse(await read('manifest.webmanifest'));
  const icons = new Map(manifest.icons.map(icon => [icon.src, icon]));
  assert.equal(icons.get('./icon-192.png')?.sizes, '192x192');
  assert.equal(icons.get('./icon-512.png')?.sizes, '512x512');
  assert.equal(icons.get('./icon-maskable-512.png')?.sizes, '512x512');
  assert.equal(icons.get('./icon-maskable-512.png')?.purpose, 'maskable');
  for (const [src, expected] of [['./icon-192.png', 192], ['./icon-512.png', 512], ['./icon-maskable-512.png', 512]]) {
    const file = new URL(src, app);
    assert.ok((await stat(file)).size > 1000, `${src} is a real icon`);
    const size = pngSize(await readFile(file));
    assert.equal(size.width, expected, `${src} width`);
    assert.equal(size.height, expected, `${src} height`);
  }
});

test('the shell caches the installed start route, offline page, runtimes, and maskable icon', async () => {
  const sw = await read('sw.js');
  assert.match(sw, /const CACHE = 'codefield-shell-v\d+'/);
  for (const asset of ['./index.html?source=pwa', './offline.html', './manifest.webmanifest', './pwa.js', './workspace-palette.js', './javascript-worker.js', './ruby-worker.js', './ruby-value-history.js', './python-worker.js', './icon-180.png', './icon-192.png', './icon-512.png', './icon-maskable-512.png']) {
    assert.ok(sw.includes(`'${asset}'`), `shell includes ${asset}`);
  }
  assert.match(sw, /SKIP_WAITING/);
  assert.match(sw, /startsWith\('codefield-'\)/);
  assert.match(sw, /request\.mode === 'navigate'/);
  assert.match(sw, /cdn\.jsdelivr\.net/);
  assert.match(sw, /runtimeResponse/);
  assert.match(sw, /route-chunk-\[A-Z0-9\]\{8,\}/, 'route chunks are cached as hashed assets');
  assert.match(sw, /CACHE_ROUTE_ASSETS/, 'the worker accepts a boot asset warm list');
  assert.match(sw, /cacheRouteAssets/, 'the worker caches warm route assets');
  assert.match(sw, /MAX_HASHED_ASSETS/, 'cached hashed assets stay bounded');
  assert.match(sw, /WARM_CONCURRENCY/, 'boot warming limits concurrent fetches');
  assert.match(sw, /ignoreVary: true/, 'static asset cache lookups are not lost to Vary: Accept-Encoding');
  assert.match(sw, /request\.headers\.has\('range'\)/, 'range requests bypass the service worker cache');
});

test('the install surface has a 180 icon, phone screenshots, a More entry, and an iPhone banner', async () => {
  const manifest = JSON.parse(await read('manifest.webmanifest'));
  const shots = new Map(manifest.screenshots.map(shot => [shot.src, shot]));
  for (const [src, label] of [['./screenshots/playground-phone.png', 'Playground'], ['./screenshots/practice-phone.png', 'Practice']]) {
    assert.equal(shots.get(src)?.sizes, '390x844');
    assert.equal(shots.get(src)?.form_factor, 'narrow');
    assert.ok(shots.get(src)?.label.includes(label));
    const size = pngSize(await readFile(new URL(src, app)));
    assert.deepEqual(size, {width: 390, height: 844});
  }
  const index = await read('index.html');
  assert.match(index, /rel="apple-touch-icon" sizes="180x180" href="\.\/icon-180\.png"/);
  const icon = pngSize(await readFile(new URL('./icon-180.png', app)));
  assert.deepEqual(icon, {width: 180, height: 180});
  const pwa = await read('pwa.js');
  assert.match(pwa, /cf-install-more/);
  assert.match(pwa, /cf-install-banner/);
  assert.match(pwa, /cf-install-banner-until/);
  assert.match(pwa, /cf-install-note/);
  assert.match(pwa, /Install available/);
  assert.match(pwa, /Full screen\. No browser bars\./);
  assert.match(pwa, /beforeinstallprompt/);
  assert.match(pwa, /Add to Home Screen/);
  assert.match(pwa, /square with an arrow pointing up/);
  assert.match(index, /apple-touch-startup-image/);
  assert.match(pwa, /cf-appbar/);
  assert.match(pwa, /cf-app-title/);
});

test('the installed iPhone shell has safe areas, a tab bar, and launch screens', async () => {
  const pwa = await read('pwa.js');
  assert.match(pwa, /navigator\.standalone === true/);
  assert.match(pwa, /safe-area-inset-top/);
  assert.match(pwa, /safe-area-inset-bottom/);
  assert.match(pwa, /cf-app-shell/);
  assert.match(pwa, /event\.stopPropagation\(\)/);
  const screens = [
    ['./splash-1170x2532.png', 1170, 2532],
    ['./splash-2532x1170.png', 2532, 1170],
    ['./splash-1179x2556.png', 1179, 2556],
    ['./splash-2556x1179.png', 2556, 1179],
    ['./splash-1284x2778.png', 1284, 2778],
    ['./splash-2778x1284.png', 2778, 1284]
  ];
  for (const [src, width, height] of screens) {
    const file = new URL(src, app);
    assert.ok((await stat(file)).size > 10000, `${src} is a real launch screen`);
    assert.deepEqual(pngSize(await readFile(file)), {width, height});
  }
  const index = await read('index.html');
  assert.match(index, /device-width: 390px/);
  assert.match(index, /device-width: 393px/);
  assert.match(index, /device-width: 428px/);
});

test('the registration offers a controlled update and reload', async () => {
  const pwa = await read('pwa.js');
  assert.match(pwa, /navigator\.serviceWorker\.register\('\.\/sw\.js'\)/);
  assert.match(pwa, /updatefound/);
  assert.match(pwa, /registration\.waiting/);
  assert.match(pwa, /controllerchange/);
  assert.match(pwa, /location\.reload\(\)/);
  assert.match(pwa, /cf-update-ready/);
  assert.match(pwa, /CACHE_ROUTE_ASSETS/, 'pwa.js warms the current boot route assets');
  assert.match(pwa, /getEntriesByType\?\.\('resource'\)/, 'pwa.js reads loaded resource URLs');
  assert.match(pwa, /firstVisitUncontrolled/, 'only an uncontrolled first visit sends the warm list');
  assert.match(pwa, /if \(!phone && !deferredInstallPrompt\)/, 'desktop visits without an install prompt skip the install observer');
  assert.match(pwa, /ensureUpdateRecovery/, 'pwa.js loads the shared update-recovery state machine');
  assert.match(pwa, /cf:flush-drafts/, 'the update button flushes drafts before reload');
  assert.match(pwa, /__cfUpdateRecovery/, 'the recovery controller is exposed for local checks');
});
