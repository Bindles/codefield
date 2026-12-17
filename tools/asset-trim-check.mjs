// PF02: confirm the Playground still gives its first action while the
// non-default language tokenizers, the run cheer and the backup panel load on
// demand instead of at boot.
//
// Run: node tools/asset-trim-check.mjs [http://127.0.0.1:8765]
// Evidence: .cache/perf/asset-trim.json

import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { openBrowser } from './lib/browser-session.mjs';

const BASE = (process.argv[2] || process.env.CODEFIELD_URL || 'http://127.0.0.1:8765').replace(/\/$/, '');
const OUT = '.cache/perf/asset-trim.json';
const checks = [];

function record(ok, label, detail = '') {
  checks.push({ ok: Boolean(ok), label, detail: String(detail ?? '') });
  console.log((ok ? '  ok   ' : '  FAIL ') + label + (detail ? ' · ' + detail : ''));
  return Boolean(ok);
}

async function pageStaticShell() {
  const out = { checks: [] };
  const check = (ok, label, detail = '') => {
    out.checks.push({ ok: Boolean(ok), label, detail: String(detail ?? '') });
    if (!ok) throw new Error('Check failed: ' + label + (detail ? ' · ' + detail : ''));
  };
  try {
    const input = document.querySelector('[data-static-editor] textarea.code-input');
    check(Boolean(input) && input.value.trim().length > 0, 'the static first paint has the editor and starter code', String(input?.value?.slice(0, 26)));
    const run = document.querySelector('.run[data-static-run]');
    check(Boolean(run), 'the static first paint has the Run control');
    check(document.documentElement.dataset.cfHydrated !== '1', 'the page is still the static shell before intent');
    const scripts = performance.getEntriesByType('resource').filter(entry => /\.js(\?|$)/.test(entry.name) || entry.initiatorType === 'script').map(entry => entry.name);
    out.scriptsAtBoot = scripts.length;
  } catch (error) { out.error = error.message; }
  return out;
}

async function pageHydrated() {
  const out = { checks: [] };
  const check = (ok, label, detail = '') => {
    out.checks.push({ ok: Boolean(ok), label, detail: String(detail ?? '') });
    if (!ok) throw new Error('Check failed: ' + label + (detail ? ' · ' + detail : ''));
  };
  const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
  try {
    if (document.documentElement.dataset.cfHydrated !== '1') window.__cfHydrate?.();
    for (let i = 0; i < 120 && document.documentElement.dataset.cfHydrated !== '1'; i += 1) await sleep(100);
    check(document.documentElement.dataset.cfHydrated === '1', 'the shell hydrates on intent');
    for (let i = 0; i < 60 && !document.querySelector('#editor textarea.code-input'); i += 1) await sleep(100);
    const input = document.querySelector('#editor textarea.code-input');
    const run = document.querySelector('#run');
    const picker = document.querySelector('#language');
    check(Boolean(input) && input.value.trim().length > 0, 'the hydrated editor holds starter code', String(input?.value?.slice(0, 26)));
    check(Boolean(run) && !run.disabled, 'the Run button is ready after hydration');
    check(picker?.value === 'ruby', 'the language picker shows the default language', picker?.value);

    let rubyHighlighted = false;
    for (let i = 0; i < 80 && !rubyHighlighted; i += 1) {
      await sleep(100);
      const layer = document.querySelector('.code-highlight');
      rubyHighlighted = Boolean(layer?.querySelector('.code-token-string'))
        && Boolean(layer?.querySelector('.code-token-method-generic'))
        && layer?.textContent.replace(/\n$/, '') === input.value;
    }
    check(rubyHighlighted, 'the deferred Ruby tokenizer paints the default editor with method colours');

    const setValue = (field, value) => {
      const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set;
      setter.call(field, value);
      field.dispatchEvent(new Event('input', { bubbles: true }));
      return true;
    };
    setValue(input, 'word = "hello".chars');
    let typed = false;
    for (let i = 0; i < 40 && !typed; i += 1) {
      await sleep(100);
      typed = (document.querySelector('.code-highlight')?.textContent || '').replace(/\n$/, '') === 'word = "hello".chars'
        && Boolean(document.querySelector('.code-highlight [class*="code-token-method-"]'));
    }
    check(typed, 'typing repaints with Ruby method colours');
    out.afterHydration = performance.getEntriesByType('resource').filter(entry => /\.js(\?|$)/.test(entry.name) || entry.initiatorType === 'script').length;
  } catch (error) { out.error = error.message; }
  return out;
}

async function pageSwitchTo(language) {
  const out = { checks: [] };
  const check = (ok, label, detail = '') => {
    out.checks.push({ ok: Boolean(ok), label, detail: String(detail ?? '') });
    if (!ok) throw new Error('Check failed: ' + label + (detail ? ' · ' + detail : ''));
  };
  const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
  try {
    const scripts = () => performance.getEntriesByType('resource').filter(entry => /\.js(\?|$)/.test(entry.name) || entry.initiatorType === 'script').length;
    const before = scripts();
    const picker = document.querySelector('#language');
    picker.value = language;
    picker.dispatchEvent(new Event('change', { bubbles: true }));
    let ready = false;
    let input = null;
    for (let i = 0; i < 80 && !ready; i += 1) {
      await sleep(100);
      input = document.querySelector('#editor textarea.code-input');
      ready = Boolean(input) && input.value.trim().length > 0
        && (document.querySelector('.code-highlight')?.textContent || '').replace(/\n$/, '') === input.value
        && Boolean(document.querySelector('.code-highlight .code-token-string, .code-highlight .code-token-keyword, .code-highlight .code-token-number, .code-highlight .code-token-comment'));
    }
    check(Boolean(input) && input.value.trim().length > 0, language + ' starter code opens');
    check(ready, language + ' highlighting loads and repaints the editor');
    check(scripts() > before, language + ' tokenizer chunk is requested on first use', before + ' -> ' + scripts());
    return out;
  } catch (error) { out.error = error.message; return out; }
}

async function pageJavaScriptRunAndCheer() {
  const out = { checks: [] };
  const check = (ok, label, detail = '') => {
    out.checks.push({ ok: Boolean(ok), label, detail: String(detail ?? '') });
    if (!ok) throw new Error('Check failed: ' + label + (detail ? ' · ' + detail : ''));
  };
  const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
  try {
    const scripts = () => performance.getEntriesByType('resource').filter(entry => /\.js(\?|$)/.test(entry.name) || entry.initiatorType === 'script').length;
    const picker = document.querySelector('#language');
    const beforeSwitch = scripts();
    picker.value = 'javascript';
    picker.dispatchEvent(new Event('change', { bubbles: true }));
    let input = null;
    for (let i = 0; i < 60; i += 1) {
      await sleep(100);
      input = document.querySelector('#editor textarea.code-input');
      if (input && Boolean(document.querySelector('.code-highlight .code-token-keyword')) && (document.querySelector('.code-highlight')?.textContent || '').replace(/\n$/, '') === input.value) break;
    }
    check(Boolean(input) && input.value.trim().length > 0, 'JavaScript starter code opens');
    check(Boolean(document.querySelector('.code-highlight .code-token-keyword')), 'JavaScript highlighting is immediate');
    const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set;
    setter.call(input, 'console.log(6 * 7);');
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await sleep(250);
    check((document.querySelector('.code-highlight')?.textContent || '').replace(/\n$/, '') === 'console.log(6 * 7);', 'typing updates the highlight layer');
    const beforeRun = scripts();
    document.querySelector('#run').click();
    let output = '';
    for (let i = 0; i < 100; i += 1) {
      await sleep(100);
      output = document.querySelector('#output')?.textContent || '';
      if (output.includes('42')) break;
    }
    check(output.includes('42'), 'the first Run prints 42', output.trim().slice(0, 40));
    let cheer = false;
    for (let i = 0; i < 40 && !cheer; i += 1) {
      await sleep(100);
      cheer = Boolean(document.querySelector('.run-cheer'));
    }
    check(cheer, 'the lazy run cheer loads after a successful run');
    out.afterRun = scripts();
    check(scripts() > beforeRun, 'the run cheer and run helpers load on demand', beforeRun + ' -> ' + scripts());
  } catch (error) { out.error = error.message; }
  return out;
}

async function pageBackupExport() {
  const out = { checks: [] };
  const check = (ok, label, detail = '') => {
    out.checks.push({ ok: Boolean(ok), label, detail: String(detail ?? '') });
    if (!ok) throw new Error('Check failed: ' + label + (detail ? ' · ' + detail : ''));
  };
  const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
  try {
    const scripts = () => performance.getEntriesByType('resource').filter(entry => /\.js(\?|$)/.test(entry.name) || entry.initiatorType === 'script').length;
    const before = scripts();
    const button = document.querySelector('#backup-export');
    check(Boolean(button), 'the backup export control exists');
    button.click();
    let status = '';
    for (let i = 0; i < 40; i += 1) {
      await sleep(100);
      status = document.querySelector('#backup-status')?.textContent || '';
      if (status.startsWith('Backup exported')) break;
    }
    check(status.startsWith('Backup exported'), 'the backup panel loads on demand and exports', status.trim().slice(0, 50));
    check(scripts() > before, 'the backup module is requested on click', before + ' -> ' + scripts());
  } catch (error) { out.error = error.message; }
  return out;
}

const report = {
  card: 'PF02',
  checkedAt: new Date().toISOString(),
  base: BASE,
  checks,
  passed: 0,
  failed: 0,
  consoleErrors: []
};

let session = null;
try {
  session = await openBrowser({ url: BASE + '/app/index.html', width: 1440, height: 900, settleMs: 400 });
  await session.waitFor('document.readyState === "complete"', { attempts: 200 });
  const shell = await session.evaluate(`(${pageStaticShell.toString()})()`);
  if (shell?.__error) record(false, 'static shell checks ran', shell.__error);
  else {
    for (const item of shell.checks) record(item.ok, item.label, item.detail);
    if (shell.error) record(false, 'static shell checks completed', shell.error);
    if (shell.scriptsAtBoot !== undefined) record(shell.scriptsAtBoot === 0, 'the static shell requests no script before intent', String(shell.scriptsAtBoot));
  }

  const hydrated = await session.evaluate(`(${pageHydrated.toString()})()`);
  if (hydrated?.__error) record(false, 'hydration checks ran', hydrated.__error);
  else {
    for (const item of hydrated.checks) record(item.ok, item.label, item.detail);
    if (hydrated.error) record(false, 'hydration checks completed', hydrated.error);
  }

  const python = await session.evaluate(`(${pageSwitchTo.toString()})('python')`);
  if (python?.__error) record(false, 'Python switch checks ran', python.__error);
  else {
    for (const item of python.checks) record(item.ok, item.label, item.detail);
    if (python.error) record(false, 'Python switch checks completed', python.error);
  }

  const rust = await session.evaluate(`(${pageSwitchTo.toString()})('rust')`);
  if (rust?.__error) record(false, 'Rust switch checks ran', rust.__error);
  else {
    for (const item of rust.checks) record(item.ok, item.label, item.detail);
    if (rust.error) record(false, 'Rust switch checks completed', rust.error);
  }

  const js = await session.evaluate(`(${pageJavaScriptRunAndCheer.toString()})()`);
  if (js?.__error) record(false, 'JavaScript run checks ran', js.__error);
  else {
    for (const item of js.checks) record(item.ok, item.label, item.detail);
    if (js.error) record(false, 'JavaScript run checks completed', js.error);
  }

  const backup = await session.evaluate(`(${pageBackupExport.toString()})()`);
  if (backup?.__error) record(false, 'backup checks ran', backup.__error);
  else {
    for (const item of backup.checks) record(item.ok, item.label, item.detail);
    if (backup.error) record(false, 'backup checks completed', backup.error);
  }

  const boot = JSON.parse(await readFile('.cache/perf/metafile.json', 'utf8'));
  const bootInputs = new Set(boot.topModules.map(([name]) => name.replaceAll('\\', '/')));
  for (const language of ['src/languages/python.js', 'src/languages/rust.js', 'src/languages/cpp.js', 'src/languages/go-elixir.js', 'app/backup.js', 'app/playground-cheer.js']) {
    record(!bootInputs.has(language), 'not in the boot graph: ' + language);
  }
  record(!boot.bootGraph.some(name => name.includes('lazy-tokenizers')), 'the lazy tokenizer registry is not a boot chunk');

  report.consoleErrors = [...new Set(session.consoleErrors())];
  record(report.consoleErrors.length === 0, 'no console error', report.consoleErrors[0] || '');
} catch (error) {
  record(false, 'browser check ran', error.message);
  if (session) report.consoleErrors = [...new Set(session.consoleErrors())];
} finally {
  await session?.close();
}

report.passed = checks.filter(item => item.ok).length;
report.failed = checks.length - report.passed;
await mkdir('.cache/perf', { recursive: true });
await writeFile(OUT, JSON.stringify(report, null, 2) + '\n');
console.log('\nChecks: ' + report.passed + '/' + checks.length + ' passed');
console.log('Evidence: ' + OUT);
if (report.failed) process.exitCode = 1;
