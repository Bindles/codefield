import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('Playground compact view keeps the editor and runner side by side above the dock', () => {
  const css = read('app/playground-phone.css');
  const block = css.slice(css.indexOf('/* VIEW02: compact keyboard/short-landscape dual view.'));
  assert.ok(block.length > 1000, 'VIEW02 Playground block is present');
  assert.match(block, /@layer phone-polish\s*\{/);
  assert.match(block, /#playground-editor-area > \.code-map/);
  assert.match(block, /#playground-editor-area > \.insights-panel/);
  assert.match(block, /@media \(max-height:\s*480px\)[\s\S]*?\.live-visualizer\s*\{[\s\S]*?display:\s*none\s*!important/);
  assert.match(block, /html\.cf-compact-viewport body\.playground-page #playground-editor-area#playground-editor-area\s*\{/);
  assert.match(block, /grid-template-columns:\s*minmax\(0,\s*3fr\)\s*minmax\(0,\s*2fr\)\s*!important/);
  assert.match(block, /grid-template-areas:\s*"pad runner"\s*!important/);
  assert.match(block, /height:\s*calc\(var\(--cf-vv-height,\s*100dvh\)\s*-\s*92px\)\s*!important/);
  assert.match(block, /\.ws-dock\[data-ws-dock\]\s*\{[\s\S]*?height:\s*calc\(32px \+ env\(safe-area-inset-bottom, 0px\)\)\s*!important/);
  assert.match(block, /\.live-preview-body #live-preview-output\s*\{[\s\S]*?min-height:\s*60px\s*!important/);
});

test('Learn compact view and split widths keep editor and learning output visible', () => {
  const css = read('app/playground-cockpit.css');
  const block = css.slice(css.indexOf('/* VIEW02: Learn keeps code and results visible at split widths'));
  assert.ok(block.length > 2000, 'VIEW02 Learn/Practice block is present');
  assert.match(block, /@layer field\s*\{/);
  assert.match(block, /@media \(min-width: 760px\)[\s\S]*?\.checkpoint-editor \.code-editor\s*\{[\s\S]*?height:\s*clamp\(200px,\s*24dvh,\s*280px\)\s*!important/);
  assert.match(block, /@media \(min-width: 760px\)[\s\S]*?\.learning-output\s*\{[\s\S]*?height:\s*clamp\(118px,\s*15dvh,\s*160px\)\s*!important/);
  assert.match(block, /html\.cf-compact-viewport body\.learn-page \.learn-shell\s*\{[\s\S]*?height:\s*calc\(var\(--cf-vv-height,\s*100dvh\)\s*-\s*60px\)\s*!important/);
  assert.match(block, /html\.cf-compact-viewport body\.learn-page \.learn-workbench \.learning-workspace\s*\{[\s\S]*?grid-template-columns:\s*minmax\(0,\s*1fr\)\s*!important/);
  assert.match(block, /@media \(min-width: 700px\)[\s\S]*?grid-template-columns:\s*minmax\(0,\s*1\.15fr\)\s*minmax\(240px,\s*0\.85fr\)\s*!important/);
});

test('Practice exposes the touch pad on phones and keeps both panes in compact view', () => {
  const css = read('app/playground-cockpit.css');
  const block = css.slice(css.indexOf('/* VIEW02: Learn keeps code and results visible at split widths'));
  assert.match(block, /@media \(max-width: 759px\)[\s\S]*?#practice-editor \.mobile-pad-controls\s*\{[\s\S]*?display:\s*block\s*!important/);
  assert.match(block, /#practice-editor \.mobile-pad-row button\s*\{[\s\S]*?min-height:\s*30px\s*!important/);
  assert.match(block, /html\.cf-compact-viewport body\.practice-page\.practice-problem-open \.practice-display\s*\{[\s\S]*?grid-template-columns:\s*minmax\(0,\s*3fr\)\s*minmax\(0,\s*2fr\)\s*!important/);
  assert.match(block, /html\.cf-compact-viewport body\.practice-page\.practice-problem-open \.practice-status-strip\s*\{\s*display:\s*none\s*!important/);
  assert.match(block, /grid-template-columns:\s*repeat\(3,\s*minmax\(0,\s*1fr\)\)\s*!important/);
});

test('shared viewport monitor publishes compact mode and visual viewport height', () => {
  const js = read('app/studio-layout.js');
  assert.match(js, /root\.style\.setProperty\('--cf-vv-height',\s*vh\+'px'\)/);
  assert.match(js, /root\.classList\.toggle\('cf-compact-viewport',\s*compact\)/);
  assert.match(js, /root\.dataset\.cfViewport\s*=\s*compact\?'compact':'full'/);
  assert.match(js, /window\.visualViewport\?\.addEventListener\('resize',\s*sync/);
  assert.match(js, /addEventListener\('orientationchange',\s*sync/);
  assert.doesNotMatch(js, /scrollIntoView/);
});
