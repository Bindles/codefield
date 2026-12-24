import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {
  PRIMARY_GROUPS,
  MORE_GROUPS,
  DESTINATION_SECTIONS,
  NAV_ICONS,
  navIconPath,
  destinationIsCurrent
} from '../app/navigation-model.js';

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('every shared navigation destination has a coherent stroke icon', () => {
  const names = [
    ...PRIMARY_GROUPS.map(group => group.name),
    ...MORE_GROUPS.map(group => group.name),
    ...DESTINATION_SECTIONS.flatMap(section => section.links.map(link => link.name))
  ];
  for (const name of names) {
    assert.ok(Object.hasOwn(NAV_ICONS, name), `missing icon for ${name}`);
    const path = navIconPath(name);
    assert.match(path, /^M/, `${name} icon starts a stroke path`);
    assert.ok(path.length >= 12, `${name} icon has a real path`);
  }
  for (const action of ['More', 'Second display', 'Motion mode']) {
    assert.ok(Object.hasOwn(NAV_ICONS, action), `missing action icon for ${action}`);
  }
  assert.equal(navIconPath('Unknown destination'), NAV_ICONS.More, 'unknown names use the shared fallback');
});

test('query destinations only mark current when their query matches', () => {
  const forge = './learn.html?lesson=forge-line-keeper-lamp';
  assert.equal(destinationIsCurrent(forge, 'https://codefield.local/app/learn.html?lesson=forge-line-keeper-lamp&language=javascript'), true);
  assert.equal(destinationIsCurrent(forge, 'https://codefield.local/app/learn.html?lesson=values-types'), false);
  assert.equal(destinationIsCurrent(forge, 'https://codefield.local/app/learn.html'), false);
  assert.equal(destinationIsCurrent('./learn.html', 'https://codefield.local/app/learn.html?lesson=welcome'), true);
  assert.equal(destinationIsCurrent('./learning-lab.html', 'https://codefield.local/app/learning-lab.html'), true);
  assert.equal(destinationIsCurrent('./learning-lab.html', 'https://codefield.local/app/learn.html'), false);
  assert.equal(destinationIsCurrent('#runtimes', 'https://codefield.local/app/learn.html'), false);
  assert.equal(destinationIsCurrent('', 'https://codefield.local/app/learn.html'), false);
});

test('navigation builder renders icons, visible labels and query-aware current state', () => {
  const js = read('app/unified-nav.js');
  assert.match(js, /import \{[^}]*navIconPath[^}]*destinationIsCurrent[^}]*\} from '\.\/navigation-model\.js'/, 'nav imports the icon and current helpers');
  assert.match(js, /function createNavIcon\(name\)[\s\S]*setAttribute\('class', 'unified-nav-icon'\)[\s\S]*setAttribute\('viewBox', '0 0 24 24'\)[\s\S]*setAttribute\('aria-hidden', 'true'\)[\s\S]*navIconPath\(name\)/);
  assert.match(js, /item\.append\(createNavIcon\(name\), navLabel\(name\)\)/);
  assert.match(js, /summary\.append\(createNavIcon\('More'\), navLabel\('More'\)\)/);
  assert.match(js, /menuActionIcon\('Second display'\)/);
  assert.match(js, /menuActionIcon\('Motion mode'\)/);
  assert.match(js, /destinationIsCurrent\(item\.href, location\)/, 'destination links use query-aware current checks');
  assert.doesNotMatch(js, /page === path/, 'no destination marks current from the path alone');
});

test('shared nav CSS keeps icons, focus rings and menu motion consistent', () => {
  const css = read('app/unified-nav.css');
  assert.match(css, /\.unified-nav \.unified-nav-icon\{[^}]*width:15px;height:15px;[^}]*fill:none;stroke:currentColor/);
  assert.match(css, /body > header\.unified-header\{[^}]*min-width:0!important;max-width:100%!important;box-sizing:border-box!important\}/, 'header can shrink inside the app grid after icons are added');
  assert.match(css, /body > header\.unified-header \.unified-more-display-icon \.unified-nav-icon\{width:15px;height:15px;opacity:1\}/, 'More action icons use the same 15px size');
  assert.match(css, /body > header\.unified-header :is\(a, button, summary, input, select, textarea\):focus-visible\{[^}]*outline:2px solid #f8cf81!important;[^}]*box-shadow:0 0 0 3px rgba\(248,207,129,\.22\)!important/);
  const menuKeyframes = css.match(/@keyframes cf-nav-menu-in\{([^}]*)\}\s*@keyframes|@keyframes cf-nav-menu-in\{([^}]*)\}/);
  assert.ok(menuKeyframes, 'menu animation keyframes exist');
  const body = menuKeyframes.slice(1).find(Boolean);
  assert.match(body, /opacity/);
  assert.match(body, /transform/);
  assert.doesNotMatch(body, /height|width|padding|margin|top:|left:|inset/);
  assert.match(css, /@media \(prefers-reduced-motion:no-preference\)\{[\s\S]*?html:not\(\[data-motion="off"\]\) body > header\.unified-header \.unified-more\[open\] > div\{animation:cf-nav-menu-in/);
  assert.match(css, /@media \(prefers-reduced-motion:reduce\)\{[\s\S]*?\.unified-more\[open\] > div\{animation:none!important\}[\s\S]*?\.unified-nav \*[\s\S]*?animation:none!important;transition:none!important/);
  assert.match(css, /html\[data-motion="off"\] body > header\.unified-header \.unified-more\[open\] > div\{animation:none!important\}/);
});

test('shell motion only animates opacity and transform and disables under reduced motion', () => {
  const css = read('app/workspace-shell.css');
  for (const name of ['cf-shell-panel-in', 'cf-shell-result-in']) {
    const match = css.match(new RegExp(`@keyframes ${name} \\{([\\s\\S]*?)\\n\\}`));
    assert.ok(match, `${name} keyframes exist`);
    assert.match(match[1], /opacity/);
    assert.match(match[1], /transform: translateY\(/);
    assert.doesNotMatch(match[1], /height|width|padding|margin|top:|left:|right:|bottom:|grid|font/);
  }
  assert.match(css, /@media \(prefers-reduced-motion: no-preference\) \{[\s\S]*?html:not\(\[data-motion="off"\]\) \.ws-dock \{[\s\S]*?animation: cf-shell-panel-in/);
  assert.match(css, /html:not\(\[data-motion="off"\]\) :is\([\s\S]*?\.playground-visualizer > \.output-panel:not\(\[hidden\]\)[\s\S]*?\.checkpoint-result:not\(\[hidden\]\)[\s\S]*?\.practice-result-pane:not\(\[hidden\]\)[\s\S]*?animation: cf-shell-result-in/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\) \{[\s\S]*?animation: none !important;[\s\S]*?transition: none !important;/);
  assert.match(css, /html\[data-motion="off"\] \.ws-dock,[\s\S]*?animation: none !important;[\s\S]*?transition: none !important;/);
});
