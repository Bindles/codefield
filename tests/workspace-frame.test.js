import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('shared workspace frame defines tokens, panes, header, switch, bottom row and splitter', () => {
  const css = read('app/workspace-shell.css');
  assert.match(css, /@layer field\s*\{/);
  for (const token of [
    '--ws-header-h', '--ws-pane-radius', '--ws-pane-border', '--ws-pane-border-w',
    '--ws-pane-top-w', '--ws-pane-position', '--ws-pane-bg', '--ws-pane-color',
    '--ws-pane-shadow', '--ws-pane-divider-w', '--ws-pane-head-h', '--ws-pane-head-bg',
    '--ws-bottom-h', '--ws-bottom-bg', '--ws-switch-h'
  ]) assert.ok(css.includes(token), `missing ${token}`);
  for (const selector of [
    '.ws-app-header', '.ws-main', '.ws-frame', '.ws-pane-grid', '.ws-pane',
    '.ws-pane--flush', '.ws-pane--inset', '.ws-pane-head', '.ws-pane-body',
    '.ws-pane-switch', '.ws-bottom-row', '.pane-grip', '.ws-splitter'
  ]) assert.ok(css.includes(selector), `missing ${selector}`);
  assert.match(css, /@media \(max-width: 1099px\)/);
  assert.match(css, /@media \(max-width: 759px\)/);
});

test('Playground static shell and deferred template use the shared frame hooks', () => {
  const html = read('app/index.html');
  const deferred = read('app/index-deferred.tpl');
  assert.ok(html.includes('class="top unified-header ws-app-header"'));
  assert.ok(html.includes('class="shell ws-main"'));
  assert.ok(html.includes('class="workspace ws-frame"'));
  assert.ok(html.includes('class="editor-area ws-pane-grid"'));
  assert.ok(html.includes('class="panel code-map ws-pane"'));
  assert.ok(html.includes('class="panel editor-panel ws-pane"'));
  assert.ok(html.includes('class="method-rail ws-pane"'));
  assert.ok(html.includes('class="playground-visualizer ws-pane"'));
  assert.ok(html.includes('id="editor" class="ws-pane-body"'));
  assert.ok(html.includes('class="live-preview-body ws-pane-body"'));
  assert.ok(deferred.includes('class="panel-bar ws-pane-head"'));
  assert.ok(deferred.includes('class="editor-foot ws-bottom-row"'));
});

test('Playground runtime adds the shared hooks to created panes and keeps switch state', () => {
  const app = read('app/app.js');
  const editor = read('app/workspace-editor.js');
  const insights = read('app/insights-panel.js');
  const adapters = read('app/run-stage-adapters.js');
  const dock = read('app/method-dock.js');
  const widths = read('app/pane-widths.js');
  assert.ok(app.includes("codeMap.className='panel code-map ws-pane'"));
  assert.ok(app.includes("editorArea.className='editor-area ws-pane-grid'"));
  assert.ok(app.includes("methodRail.className='method-rail ws-pane'"));
  assert.ok(app.includes("visualizerRail.className='playground-visualizer ws-pane'"));
  assert.ok(app.includes("methodExplorerHead.className='method-explorer-head ws-pane-head'"));
  assert.ok(editor.includes("root.className=options.playground?'insights-panel ws-pane':'insights-panel'"));
  assert.ok(editor.includes("if(options.playground) insights.element?.classList.add('ws-pane')"));
  assert.ok(editor.includes("viewSwitch.className='editor-view-switch ws-pane-switch'"));
  assert.ok(editor.includes("area.dataset.wsView=writingFocus?'single':'split'"));
  assert.ok(insights.includes("root.className='insights-panel'") && !insights.includes('insights-panel ws-pane'));
  assert.ok(adapters.includes("drawerTabsElement.className = 'live-preview-tabs ws-pane-head'"));
  assert.ok(dock.includes("dock.className = 'method-dock ws-pane-body'"));
  assert.ok(widths.includes("handle.className='pane-grip ws-splitter'"));
});

test('Learn, Practice and other resizable routes load the shared frame sheet', () => {
  const learn = read('app/learn.html');
  const practice = read('app/problems-v2.html');
  const langref = read('app/language-reference.html');
  const projects = read('app/projects.html');
  const index = read('app/index.html');
  assert.ok(learn.includes('data-sources="./field.css,./workspace-shell.css,./field-study.css,'));
  assert.ok(practice.includes('data-sources="./field.css,./workspace-shell.css,./field-study.css,'));
  assert.ok(langref.includes('data-sources="./field.css,./workspace-shell.css,'));
  assert.ok(projects.includes('data-sources="./field.css,./workspace-shell.css,'));
  assert.ok(index.includes('data-sources="./field.css,./workspace-shell.css,'));
  assert.ok(learn.includes('<header class="top ws-app-header">'));
  assert.ok(learn.includes('<main class="learn-shell ws-main ws-frame">'));
  assert.ok(practice.includes('<header class="top ws-app-header">'));
  assert.ok(practice.includes('<main class="practice-shell ws-main">'));
});

test('Learn and Practice adopt shared pane surfaces, headers and bodies', () => {
  const learn = read('app/learn.html');
  const practice = read('app/problems-v2.html');
  const practiceJs = read('app/practice.js');
  assert.ok(learn.includes('class="lesson-pane ws-pane ws-pane--flush"'));
  assert.ok(learn.includes('class="lesson-pane-head ws-pane-head"'));
  assert.ok(learn.includes('class="lesson-main ws-pane-body"'));
  assert.ok(learn.includes('class="learn-workbench ws-pane ws-pane--flush"'));
  assert.ok(learn.includes('class="workbench-head ws-pane-head"'));
  assert.ok(learn.includes('class="workbench-scroll ws-pane-body"'));
  assert.ok(practice.includes('class="problem-main ws-frame"'));
  assert.ok(practice.includes('class="problem-list-panel ws-pane"'));
  assert.ok(practice.includes('class="statement ws-pane"'));
  assert.ok(practice.includes('class="statement-body ws-pane-body"'));
  assert.ok(practice.includes('class="workbench ws-pane"'));
  assert.ok(practiceJs.includes("practiceDisplay.className='practice-display ws-pane-grid'"));
  assert.ok(practiceJs.includes("resultRail.className='practice-result-rail ws-pane'"));
  assert.ok(practiceJs.includes("atlasPane.className='practice-result-pane practice-atlas-pane ws-pane ws-pane--inset'"));
  assert.ok(practiceJs.includes("valuesPane.className='practice-result-pane practice-values-pane ws-pane ws-pane--inset'"));
  assert.ok(practiceJs.includes("pane.classList.add('practice-result-pane','ws-pane','ws-pane--inset')"));
  assert.ok(practiceJs.includes("padColumn.className = 'practice-pad-column ws-pane ws-pane--inset'"));
});

test('shared pane variants reset inherited surface tokens', () => {
  const css = read('app/workspace-shell.css');
  const block = selector => {
    const match = css.match(new RegExp(selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ' \\{([^}]*)\\}'));
    assert.ok(match, `missing block ${selector}`);
    return match[1];
  };
  const inset = block('body .ws-pane.ws-pane--inset');
  for (const token of [
    '--ws-pane-border-w: 1px', '--ws-pane-top-w: 1px', '--ws-pane-divider-w: 1px',
    '--ws-pane-radius: 9px', '--ws-pane-bg: var(--field-inset, #101317)',
    '--ws-pane-color: var(--field-muted, #c0c6d0)', '--ws-pane-shadow: none',
    '--ws-pane-edge: var(--ws-pane-border)', '--ws-pane-position: relative'
  ]) assert.ok(inset.includes(token), `inset variant missing ${token}`);
  const flush = block('body .ws-pane.ws-pane--flush');
  for (const token of [
    '--ws-pane-border-w: 0px', '--ws-pane-top-w: 0px', '--ws-pane-divider-w: 0px',
    '--ws-pane-radius: 0px', '--ws-pane-bg: var(--field-panel, #16191e)',
    '--ws-pane-edge: var(--ws-pane-border)', '--ws-pane-position: relative'
  ]) assert.ok(flush.includes(token), `flush variant missing ${token}`);
  const nested = css.match(/:where\(body \.ws-pane \.ws-pane:not\(\.ws-pane--flush\):not\(\.ws-pane--inset\)\) \{([^}]*)\}/)?.[1];
  assert.ok(nested, 'nested plain pane reset exists');
  for (const token of ['--ws-pane-border-w: 1px', '--ws-pane-top-w: 2px', '--ws-pane-divider-w: 1px', '--ws-pane-radius: 12px', '--ws-pane-position: relative']) {
    assert.ok(nested.includes(token), `nested plain pane reset missing ${token}`);
  }
});

test('Learn and Practice CSS consume shared pane rules instead of duplicating them', () => {
  const learn = read('app/learn-redesign.css');
  const practice = read('app/practice-workspace.css');
  const fieldStudy = read('app/field-study.css');
  for (const token of [
    '--ws-pane-head-h: 58px', '--ws-pane-head-pad: 0 14px 0 16px',
    '--ws-pane-head-gap: 10px', '--ws-pane-head-pad: 0 54px 0 16px',
    '--ws-pane-head-gap: 8px', '--ws-pane-head-pad: 0 12px 0 10px',
    '--ws-pane-head-pad: 0 50px 0 12px', '--ws-pane-head-h: 50px',
    '--ws-pane-divider-w: 1px'
  ]) assert.ok(learn.includes(token), `learn-redesign.css missing ${token}`);
  assert.doesNotMatch(learn, /body\.learn-page \.lesson-pane,\s*body\.learn-page \.learn-workbench \{[^}]*(?:border:|border-radius:|background:)/);
  const sharedHeadDecl = /(?:^|[;\s{])(?:height|min-height|padding|gap|border|background)\s*:/;
  const lessonHeadBlock = learn.match(/body\.learn-page \.lesson-pane-head \{([^}]*)\}/)?.[1];
  const workbenchHeadBlock = learn.match(/body\.learn-page \.workbench-head \{([^}]*)\}/)?.[1];
  assert.ok(lessonHeadBlock, 'Learn lesson header block exists');
  assert.ok(workbenchHeadBlock, 'Learn workbench header block exists');
  assert.doesNotMatch(lessonHeadBlock, sharedHeadDecl);
  assert.doesNotMatch(workbenchHeadBlock, sharedHeadDecl);
  assert.match(learn, /@container lesson \(max-width: 540px\) \{[\s\S]*?\.lesson-pane-head \{[\s\S]*?--ws-pane-head-pad: 0 12px 0 10px;/);
  assert.match(learn, /@container workbench \(max-width: 470px\) \{[\s\S]*?\.workbench-head \{[\s\S]*?--ws-pane-head-pad: 0 50px 0 12px;/);
  assert.ok(learn.includes('body.learn-page .core-panel-dialog[open] .workbench-head { --ws-pane-head-pad: 0 14px 0 16px; }'));
  assert.match(learn, /@media \(max-height: 480px\) and \(orientation: landscape\) \{[\s\S]*?\.workbench-head \{ --ws-pane-head-h: 50px; \}/);
  assert.doesNotMatch(learn, /body\.learn-page \.lesson-main \{[^}]*(?:flex:\s*1|min-height:\s*0)/);
  assert.doesNotMatch(learn, /body\.learn-page \.workbench-scroll \{[^}]*(?:flex:\s*1|min-height:\s*0)/);

  const listBlock = practice.match(/(?:^|\n)\.problem-list-panel \{([^}]*)\}/)?.[1] ?? '';
  assert.ok(listBlock.includes('--ws-pane-position: sticky'), 'Practice problem list keeps its page position token');
  assert.doesNotMatch(listBlock, /(?:background|border|border-radius)\s*:/);
  const statementBlock = practice.match(/(?:^|\n)\.statement \{([^}]*)\}/)?.[1] ?? '';
  assert.ok(statementBlock.length > 0, 'Practice statement base rule exists');
  assert.doesNotMatch(statementBlock, /(?:background|border|border-radius)\s*:/);
  const workbenchBlock = practice.match(/(?:^|\n)\.workbench \{([^}]*)\}/)?.[1] ?? '';
  assert.ok(workbenchBlock.length > 0, 'Practice workbench base rule exists');
  assert.doesNotMatch(workbenchBlock, /(?:background|border|border-radius)\s*:/);
  assert.ok(practice.includes('--ws-pane-border-w: 0px'), 'space drawer mirror uses the shared border token');
  assert.ok(practice.includes('--ws-pane-position: sticky'));
  assert.ok(practice.includes('--ws-pane-position: static'));
  const mobileStatement = practice.match(/html body\.practice-page\.practice-problem-open \.problem-grid\[class\] > \.statement\[class\] \{([^}]*)\}/)?.[1] ?? '';
  assert.ok(mobileStatement.length > 0, 'Practice mobile statement rule exists');
  assert.doesNotMatch(mobileStatement, /(?:position|border-radius|background)\s*:/, 'Practice mobile statement leaves surface and position to shared rules');

  assert.ok(!fieldStudy.includes(':is(.problem-list-panel,.statement'), 'Practice pane surfaces are owned by .ws-pane');
  assert.ok(!fieldStudy.includes('.practice-result-pane,.practice-pad-column,.method-peek'), 'Practice inset surfaces are owned by .ws-pane--inset');
  assert.doesNotMatch(fieldStudy, /\.practice-page \.problem-list-panel \{border-top:/);
  assert.match(fieldStudy, /\.practice-page \.problem-list-panel \{--ws-pane-edge:var\(--cf-mint\)\}/);
  assert.match(fieldStudy, /\.practice-page \.problem-main \.statement \{--ws-pane-edge:var\(--cf-lilac\)\}/);
  assert.match(fieldStudy, /\.practice-page \.problem-main \.workbench \{--ws-pane-edge:#ffa572\}/);
  assert.match(fieldStudy, /\.practice-page \.problem-main \.practice-result-rail\{[\s\S]*?--ws-pane-edge:var\(--cf-blue\)/);
  assert.match(fieldStudy, /\.practice-result-rail\[data-view=tests\]\{--ws-pane-edge:var\(--cf-lilac\)\}/);
});

test('shared Help and Terminal dock is one component across Learn, Practice and Playground', () => {
  const shell = read('app/workspace-shell.css');
  const dock = read('app/workspace-dock.js');
  for (const selector of [
    '.ws-dock', '.ws-dock-label', '.ws-dock-actions', '.ws-dock-button',
    '.ws-dock--inline', '.ws-dock-help[data-state="error"]'
  ]) assert.ok(shell.includes(selector), `missing ${selector}`);
  assert.match(dock, /export function mountWorkspaceDock/);
  assert.ok(dock.includes('wsDockAction'));
  assert.ok(dock.includes("import('./brain.js')"));
  assert.ok(dock.includes("import('./code-terminal.js')"));
  assert.ok(dock.includes('__codefieldOpenPlaygroundTerminal'));
  assert.ok(!dock.includes('ensurePlaygroundInsights'));
  assert.ok(!dock.includes("dispatchEvent(new Event('pointerdown'"));
  assert.ok(dock.includes('Backquote'));
  assert.ok(dock.includes('Retry Brain'));
});

test('Learn, Practice and Playground mount the shared dock host in every layout mode', () => {
  const learn = read('app/learn.html');
  const practice = read('app/problems-v2.html');
  const index = read('app/index.html');
  assert.ok(learn.includes('class="learn-shell-foot"'));
  assert.ok(learn.includes('class="ws-dock" data-ws-dock role="group" aria-label="Workspace tools"'));
  assert.ok(!learn.includes('learn-utility-dock'));
  assert.ok(practice.includes('class="ws-dock ws-dock--inline" data-ws-dock'));
  assert.match(practice, /<div class="practice-status-strip"[^>]*>\s*<div class="ws-dock ws-dock--inline" data-ws-dock/);
  assert.ok(index.includes('<section class="workspace ws-frame">'));
  assert.ok(index.includes('<div class="ws-dock" data-ws-dock role="group" aria-label="Workspace tools"></div></section></main>'));

  const learnCss = read('app/learn-redesign.css');
  assert.ok(!learnCss.includes('.learn-utility-dock'));
  assert.ok(learnCss.includes('body.learn-page .learn-shell-foot {'));
  assert.ok(learnCss.includes('body.learn-page .learn-shell-foot { display: contents; }'));
  assert.ok(learnCss.includes('body.learn-page.has-ws-dock .cf-term:not(.is-embedded)'));
  const practiceCss = read('app/practice-frame.css');
  assert.ok(!practiceCss.includes('#cf-term-launch'));
  assert.ok(practiceCss.includes('.practice-status-strip > .ws-dock'));
  assert.ok(practiceCss.includes('not(.practice-problem-open) .practice-status-strip'));
  assert.ok(practiceCss.includes('body.practice-page.has-ws-dock .cf-term:not(.is-embedded)'));
  assert.ok(practiceCss.includes('bottom: calc(46px + env(safe-area-inset-bottom, 0px)) !important'));
  const fieldStudy = read('app/field-study.css');
  assert.ok(fieldStudy.includes('.practice-page.practice-problem-open .practice-status-strip :is(#problem-rail-tab,.practice-insight-toggle)'));
  assert.ok(fieldStudy.includes('> :not(#problem-rail-tab):not(.ws-dock)'));
  assert.ok(!fieldStudy.includes('.practice-page .practice-status-strip :is(#problem-rail-tab,.practice-insight-toggle)'));
  const frame = read('app/workspace-frame.css');
  assert.ok(frame.includes('body.playground-page .ws-dock[data-ws-dock]'));
  assert.ok(frame.includes('body.playground-page.playground-rail-collapsed .ws-dock[data-ws-dock]'));
  assert.ok(read('app/playground-phone.css').includes('.insights-panel.insights-expanded'));
});

test('workspace dock owns the shared launchers without stale page overrides', () => {
  const nav = read('app/unified-nav.js');
  const brain = read('app/brain.js');
  const terminal = read('app/code-terminal.js');
  const insights = read('app/insights-panel.js');
  const editor = read('app/workspace-editor.js');
  const studio = read('app/studio-layout.js');
  assert.ok(nav.includes("import {mountWorkspaceDock, loadBrain, loadShell} from './workspace-dock.js'"));
  assert.ok(nav.includes('mountWorkspaceDock()'));
  assert.ok(nav.includes("!document.querySelector('[data-ws-dock]')"));
  assert.ok(!nav.includes('dockLearnControl'));
  assert.ok(brain.includes("!document.querySelector('#brain-launch') && !document.querySelector('[data-ws-dock]')"));
  assert.ok(terminal.includes('[data-ws-dock-action="terminal"]'));
  assert.ok(insights.includes('[data-ws-dock-action="terminal"]'));
  assert.ok(insights.includes('function syncTerminalLaunchState()'));
  assert.ok(insights.includes("active==='Terminal' && root.classList.contains('insights-expanded')"));
  assert.ok(insights.includes('data-ws-view-action="split"'));
  assert.ok(editor.includes("write.dataset.wsViewAction='single'"));
  assert.ok(editor.includes("explore.dataset.wsViewAction='split'"));
  assert.ok(editor.includes('viewSwitch.hiddenSurfaces'));
  assert.ok(editor.includes('window.__codefieldOpenPlaygroundTerminal=openPlaygroundTerminal'));
  assert.ok(editor.includes('delete window.__codefieldOpenPlaygroundTerminal'));
  assert.ok(editor.includes('optionalPromise=Promise.all'));
  assert.ok(editor.includes('if(!insights && insightsShell) await mountInsightsLazy();'));
  assert.ok(studio.includes("if(!panel.classList.contains('is-shell-view') && !panel.querySelector('.cf-term'))"));
  const cockpit = read('app/playground-cockpit.css');
  assert.ok(!cockpit.includes('html body.playground-page #cf-term-launch'));
});

test('Playground-specific CSS consumes shared frame rules instead of owning duplicates', () => {
  const field = read('app/field.css');
  const bootstrap = read('app/workspace-bootstrap.css');
  const playground = read('app/field-playground.css');
  assert.ok(!field.includes('.pane-grip::before'), 'splitter styles must live in workspace-shell.css');
  assert.ok(!bootstrap.includes('.editor-view-switch'), 'switch styles must live in workspace-shell.css');
  assert.ok(!playground.includes('editor-view-switch'), 'Playground must use the shared pane switch');
  assert.ok(!playground.includes('min-height:39px'), 'Playground method header must use the shared pane header');
  assert.ok(!playground.includes('height: 56px !important; min-height: 56px'), 'Playground editor header must use the shared pane header');
  assert.ok(!playground.includes('min-height: 38px !important; align-items: center !important;'), 'Playground footer must use the shared bottom row');
  assert.ok(!playground.includes('gap: 16px !important; justify-content: flex-start !important; padding: 0 16px !important;'), 'Playground footer must not keep local spacing');
  assert.ok(!playground.includes('height: 47px !important; min-height: 47px'), 'Playground method header must not keep a local height');
  assert.ok(!playground.includes('flex: 0 0 55px !important'), 'Playground result tabs must use the shared pane header');
  assert.ok(!playground.includes('background: none !important; border: 0 !important'), 'Playground methods pane must use the shared pane surface');
  assert.ok(playground.includes('grid-template-rows: var(--ws-pane-head-h) minmax(0,1fr)'));
  assert.ok(playground.includes('--ws-pane-edge:#c9b6ff'));
  assert.ok(playground.includes('--ws-pane-edge:#9ccfff'));
  assert.ok(playground.includes('--ws-pane-edge:#f5accd'));
  assert.ok(playground.includes('--ws-pane-edge:#cdb3fa'));
});

test('each workspace owns its content rules and shared sheets keep shared parts', () => {
  const shell = read('app/shell.css');
  const learn = read('app/learn-redesign.css');
  const practice = read('app/practice-workspace.css');
  const playground = read('app/playground-workspace.css');
  const modern = read('app/modern.css');
  const signature = read('app/signature.css');

  for (const selector of [
    '.lesson-prose {', '.objectives {', '.lesson-callout {', '.snippet {',
    '.quiz {', '.retrieval {', '.checkpoint {', '.hint-list {', '.solution-box {', '.lesson-foot {', '.notebook {'
  ]) {
    assert.ok(!shell.includes(selector), `shell.css must not own Learn content: ${selector}`);
    assert.ok(learn.includes(selector), `learn-redesign.css must own Learn content: ${selector}`);
  }
  assert.ok(learn.includes('.go-visual{'), 'learn-redesign.css owns the Go visual lesson block');
  const picker = read('app/learn-path-picker.css');
  assert.ok(picker.includes('.path-modal {') && picker.includes('.path-modal .track-panel {'), 'shared Learn path picker owns its dialog and track list');
  assert.ok(!learn.includes('.path-modal') && !shell.includes('.path-modal'), 'Learn and shell sheets do not duplicate the shared path picker');
  for (const selector of ['.library {', '.method-card {', '.coach {', '#coach {']) {
    assert.ok(shell.includes(selector), `shell.css must keep the shared ${selector} rules`);
  }

  for (const selector of [
    '.practice-empty {', '.compiler-baseline-guide {', '.workbench {', '.results {', '.briefing-card {', '.open-any {'
  ]) {
    assert.ok(!shell.includes(selector), `shell.css must not own Practice content: ${selector}`);
    assert.ok(practice.includes(selector), `practice-workspace.css must own Practice content: ${selector}`);
  }
  assert.ok(practice.includes('.briefing { display: grid; gap: 12px; }'));
  assert.ok(practice.includes('.briefing-quiz .quiz {'));
  assert.ok(practice.includes('.objectives {'), 'Practice briefing keeps the lesson objectives styles');
  assert.ok(practice.includes('.lesson-prose {'), 'Practice briefing keeps the lesson prose styles');
  assert.ok(practice.includes('.snippet {'), 'Practice briefing keeps the code snippet styles');
  assert.ok(practice.includes('.hint-list {'), 'Practice hints keep the hint list styles');
  assert.ok(practice.includes('#battle{'), 'Practice owns the battle room base');
  assert.ok(!modern.includes('.statement-body{padding:12px 14px'), 'Practice base typography left modern.css');

  assert.ok(playground.includes('.playground-problem{'), 'Playground owns the problem handoff bar');
  assert.ok(playground.includes('.live-preview {'), 'Playground owns the live preview content rules');
  assert.ok(playground.includes('body.playground-page .problem-picker-dialog {'), 'Playground owns the problem picker');
  assert.ok(playground.includes('#live-preview-output[data-verification="pending"]'), 'Playground owns the live preview verification state');
  assert.ok(!modern.includes('.playground-problem{'), 'Playground problem handoff left modern.css');
  assert.ok(!modern.includes('.go-visual{'), 'Learn Go visual left modern.css');
  assert.ok(!modern.includes('#battle{'), 'Practice battle base left modern.css');
  assert.ok(!modern.includes('/* Right-hand auto-run: the same compact visual language as the execution scene. */'), 'Playground live preview content left modern.css');
  assert.ok(!signature.includes('.problem-picker-dialog'), 'Playground problem picker left signature.css');

  const learnHtml = read('app/learn.html');
  const practiceHtml = read('app/problems-v2.html');
  const playgroundHtml = read('app/index.html');
  assert.match(learnHtml, /data-sources="[^"]*learn-redesign\.css/);
  assert.ok(!learnHtml.includes('practice-workspace.css'), 'Learn does not load the Practice sheet');
  assert.ok(!learnHtml.includes('playground-workspace.css'), 'Learn does not load the Playground sheet');
  assert.match(practiceHtml, /practice-workspace\.css/);
  assert.ok(!practiceHtml.includes('learn-redesign.css'), 'Practice does not load the Learn sheet');
  assert.ok(!practiceHtml.includes('playground-workspace.css'), 'Practice does not load the Playground sheet');
  assert.match(playgroundHtml, /data-sources="[^"]*playground-workspace\.css/);
  assert.ok(!playgroundHtml.includes('learn-redesign.css'), 'Playground does not load the Learn sheet');
  assert.ok(!playgroundHtml.includes('practice-workspace.css'), 'Playground does not load the Practice sheet');
});

test('Playground loads deferred dock and run stage modules on demand', () => {
  const app = read('app/app.js');
  assert.ok(!app.includes("import { mountMethodDock } from './method-dock.js'"));
  assert.ok(!app.includes("import { buildMethodDockRecord } from './method-record.js'"));
  assert.ok(!app.includes("from './run-stage-adapters.js'"));
  assert.ok(app.includes("import('./run-stage-adapters.js')"));
  assert.ok(app.includes("import('./method-dock.js')"));
  assert.ok(app.includes("import('./method-record.js')"));
  assert.ok(app.includes('function mountChromeModules(){'));
  assert.ok(app.includes('loadPlaygroundChromeModules()'));
  assert.ok(app.includes("requestIdleCallback(mountChromeModules,{timeout:900})"));
});
