import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const read = path => readFile(new URL(path, root), 'utf8');

test('Playground boot loader replays cold first intent after hydration', async () => {
  const source = await read('tools/build-routes.js');
  assert.match(source, /pendingIntent=null/, 'the loader tracks one pending first intent');
  assert.match(source, /closest\('#coach-toggle'\)/, 'the loader recognises a cold coach click');
  assert.match(source, /closest\('#playground-rail-tab'\)/, 'the loader recognises a cold rail tab click');
  assert.match(source, /closest\('\.unified-more > summary'\)/, 'the loader recognises a cold More click');
  assert.match(source, /const replayIntent=\(\)=>\{[\s\S]*?document\.querySelector\(selector\)[\s\S]*?\.click\(\)/, 'the loader replays the intent on the hydrated control');
  assert.match(source, /if\(pendingRun&&runUp\)runNow\(\);replayIntent\(\)/, 'replay runs after the hydrated marker is set');
  assert.match(source, /closest\('\[data-static-run\]'\)/, 'the existing static Run replay stays in place');
  assert.match(source, /\.then\(\(\)=>\{root\.dataset\.cfHydrated='1'\}\)/, 'hydration still finishes before replay');
  assert.match(source, /Promise\.resolve\(window\.__cfRouteStyles\?\.activate\?\.\(\)\)/, 'the active route stylesheet wait stays in place');
  assert.match(source, /requestIdleCallback\(\(\)=>start\(\{type:'idle'\}\),\{timeout:1200\}\)/, 'a quiet reader hydrates on the first idle frame after load');
  assert.match(source, /else setTimeout\(\(\)=>start\(\{type:'idle'\}\),250\)/, 'browsers without requestIdleCallback hydrate after a short fallback');
  assert.doesNotMatch(source, /setTimeout\(start,3500\)/, 'hydration no longer waits 3.5 seconds after load');
});

test('Playground critical CSS paints a saved collapsed rail before hydration', async () => {
  const css = await read('app/critical.css');
  assert.match(css, /\.sr-only\{/, 'critical CSS carries the visually hidden utility');
  assert.match(css, /@media \(min-width:1100px\)\{/, 'collapsed first-paint rules are desktop scoped');
  assert.match(css, /body\.playground-page\.playground-rail-collapsed \.shell\{grid-template-columns:44px minmax\(0,1fr\)!important\}/, 'the saved rail column is applied before the full sheet');
  assert.match(css, /body\.playground-page\.playground-rail-collapsed \.rail-menu,body\.playground-page\.playground-rail-collapsed \.rail-view\{display:none!important\}/, 'the closed menu is hidden before hydration');
  assert.match(css, /body\.playground-page\.playground-rail-collapsed \.rail-tab \.rail-label-closed\{display:block!important\}/, 'the closed label is visible before hydration');
});

test('Playground keeps a level-one heading in the static shell', async () => {
  const html = await read('app/index.html');
  assert.match(html, /<body class="playground-page">\s*<h1 class="sr-only">Codefield Playground<\/h1>/, 'the Playground has a static h1');
});
