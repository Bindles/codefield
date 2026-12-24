import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read = name => readFileSync(new URL(`../${name}`, import.meta.url), 'utf8');
const space = text => text.replace(/\s+/g, ' ');
const field = read('app/field-playground.css');
const phoneBlock = field.slice(field.lastIndexOf('@layer phone-polish {'));

function ruleAfter(css, selector) {
  const index = css.indexOf(selector);
  assert.ok(index >= 0, `missing selector ${selector}`);
  const open = css.indexOf('{', index + selector.length);
  assert.ok(open >= 0, `missing block for ${selector}`);
  let depth = 0;
  for (let i = open; i < css.length; i += 1) {
    if (css[i] === '{') depth += 1;
    else if (css[i] === '}') {
      depth -= 1;
      if (depth === 0) return css.slice(open + 1, i);
    }
  }
  throw new Error(`unbalanced block for ${selector}`);
}

test('desktop collapsed rail keeps its 44px track and attached handle', () => {
  assert.ok(phoneBlock.length > 0, 'FLOW04 phone-polish block exists');
  const media = ruleAfter(phoneBlock, '@media (min-width: 1100px)');
  assert.match(space(media), /html body\.playground-page\.playground-rail-collapsed \.shell \{[^}]*grid-template-columns: 44px minmax\(0, 1fr\) !important/);
  assert.match(space(media), /html body\.playground-page\.playground-rail-collapsed \.rail \{[^}]*visibility: visible !important/);
  assert.match(space(media), /html body\.playground-page\.playground-rail-collapsed \.rail > \.rail-tab \{[^}]*display: flex !important/);
  assert.doesNotMatch(field, /playground-rail-collapsed\s+\.rail-tab\s*\{\s*display:\s*none/i);
  assert.doesNotMatch(field, /playground-rail-collapsed\s+\.shell\s*\{\s*grid-template-columns:\s*0\b/i);
  const critical = space(read('app/critical.css'));
  assert.match(critical, /playground-rail-collapsed \.shell\{grid-template-columns:44px minmax\(0,1fr\)!important\}/);
  assert.match(critical, /playground-rail-collapsed \.rail-tab\{[^}]*flex-direction:column/);
});

test('phone toolbar uses a three-column grid inside phone-polish at 430px and below', () => {
  const media = ruleAfter(phoneBlock, '@media (max-width: 430px)');
  const parentSelector = 'html body.playground-page #playground-editor-area > .editor-panel > .editor-tools';
  const parent = space(ruleAfter(media, parentSelector));
  assert.match(parent, /display: grid !important/);
  assert.match(parent, /grid-template-columns: repeat\(3, minmax\(0, 1fr\)\) !important/);
  assert.match(parent, /overflow: visible !important/);
  assert.match(parent, /gap: 2px !important/);
  const children = space(ruleAfter(media, `${parentSelector} > *`));
  assert.match(children, /width: 100% !important/);
  assert.match(children, /min-width: 0 !important/);
  assert.match(children, /text-overflow: ellipsis !important/);
  assert.match(children, /padding: 3px 4px !important/);
});

test('owned shell CSS does not hide the collapsed Playground rail handle', () => {
  const cssFiles = ['app/field-playground.css', 'app/shell.css', 'app/core-foundation.css', 'app/unified-nav.css'];
  for (const file of cssFiles) {
    const source = read(file);
    assert.doesNotMatch(source, /playground-rail-collapsed\s+\.rail-tab\s*\{[^}]*display:\s*none/i, `${file} hides the collapsed rail tab`);
    assert.doesNotMatch(source, /playground-rail-collapsed\s+\.rail\s*\{[^}]*visibility:\s*hidden/i, `${file} hides the collapsed rail`);
    assert.doesNotMatch(source, /playground-rail-collapsed\s+\.shell\s*\{[^}]*grid-template-columns:\s*0\b/i, `${file} leaves a zero-width rail track`);
  }
});

test('workspace rail exposes keyboard, focus and shared-drawer contracts', () => {
  const rail = read('app/workspace-rail.js');
  const nav = read('app/unified-nav.js');
  assert.match(rail, /mountWorkspaceRail/);
  assert.match(rail, /toggle\.onclick/);
  assert.match(rail, /aria-expanded/);
  assert.match(rail, /aria-controls/);
  assert.match(rail, /event\.key==='Escape'/);
  assert.match(rail, /toggle\.focus\(\{preventScroll:true\}\)/);
  assert.match(rail, /drawer\.hidden=!open/);
  assert.match(rail, /workspace-pinned/);
  assert.match(rail, /codefield\.playground\.rail\.v1/);
  for (const label of ['Editor', 'Reference', 'Practice', 'Scene Lab']) assert.ok(rail.includes(label), `rail link ${label}`);
  assert.match(nav, /import \{mountWorkspaceRail\} from '\.\/workspace-rail\.js'/);
  assert.match(nav, /mountWorkspaceDock\(\)/);
  assert.match(nav, /installShellLauncher/);
});
