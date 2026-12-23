// Bug Hunt workspace.
//
// Broken code, failing cases, and a diagnosis field. The tests are real runs in
// the local workers; the diagnosis is matched against the reference ideas and
// then shown in full. Solving the tests and naming the cause are separate
// signals, and both feed the shared memory ledger.

import {createEditor} from './workspace-editor.js';
import {tokenizers, runProgram} from './languages.js';
import {BUG_HUNTS, findBugHunt} from './bug-hunts.js';
import {buildBugHarness, parseBugResults, evaluateBugPack, diagnosisMatch, displayBugValue} from './bug-hunt-model.js';
import {RECALL_UPDATED_EVENT, buildLedgerCards, captureBugOutcome, loadRecallState} from './recall-model.js';
import {readLearnerState, getDraft} from './learner-state.js';
import {migrateLearnerState, saveBugHuntDraft, recordBugHuntSolve} from './learner-state-migrate.js';

const $ = selector => document.querySelector(selector);
const recallStorage = (() => {
  try { return window.localStorage; } catch { return null; }
})();

migrateLearnerState(recallStorage, { write: true });
let ledger = readLearnerState(recallStorage);
const draftKey = id => `bug-hunt:${id}`;
function refreshLedger() { ledger = readLearnerState(recallStorage); }
function draftFor(id) { return getDraft(ledger, draftKey(id)); }
function savedDiagnosis(id) { return draftFor(id)?.meta?.diagnosis || ''; }
function isSolved(id) { return Boolean(ledger.progress.labs[draftKey(id)]?.passed); }

const query = new URLSearchParams(location.search);
let pack = findBugHunt(query.get('pack')) || BUG_HUNTS[0];
let editor = null;
let lastEvaluation = null;
let lastDiagnosis = null;
let lastRunError = '';
let hinted = false;

function node(tag, className, text) {
  const item = document.createElement(tag);
  if (className) item.className = className;
  if (text !== undefined) item.textContent = text;
  return item;
}

function button(text, className, action) {
  const item = node('button', className, text);
  item.type = 'button';
  item.addEventListener('click', action);
  return item;
}

function chip(text, tone = '') {
  return node('span', 'bh-chip' + (tone ? ' bh-chip--' + tone : ''), text);
}

function ledgerSummary() {
  const state = loadRecallState(recallStorage);
  const cards = buildLedgerCards(state);
  return {
    count: cards.length,
    due: cards.filter(card => state.cards?.[card.id]?.dueAt > 0 && state.cards[card.id].dueAt <= Date.now()).length
  };
}

function renderList() {
  const list = $('#pack-list');
  list.replaceChildren();
  for (const item of BUG_HUNTS) {
    const done = isSolved(item.id);
    const choice = node('button', 'bh-pack-choice');
    choice.type = 'button';
    choice.setAttribute('aria-current', String(item.id === pack.id));
    const mark = node('span', 'bh-pack-mark', done ? '✓' : '○');
    mark.setAttribute('aria-hidden', 'true');
    const copy = node('span', 'bh-pack-copy');
    copy.append(node('strong', undefined, item.title), node('small', undefined, `${item.language} · ${item.minutes} min · ${done ? 'solved' : item.level}`));
    choice.append(mark, copy);
    choice.onclick = () => openPack(item.id);
    list.append(choice);
  }
  const stats = ledgerSummary();
  $('#ledger-line').textContent = stats.count
    ? `${stats.count} card${stats.count === 1 ? '' : 's'} in your memory ledger${stats.due ? ` · ${stats.due} due` : ''}.`
    : 'Solved hunts and failed cases become recall cards here.';
}

function openPack(id) {
  const next = findBugHunt(id);
  if (!next) return;
  saveDraft();
  pack = next;
  lastEvaluation = null;
  lastDiagnosis = null;
  lastRunError = '';
  hinted = false;
  const url = new URL(location.href);
  url.searchParams.set('pack', pack.id);
  history.replaceState(null, '', url);
  render();
}

function saveDraft() {
  if (!editor || !pack) return;
  saveBugHuntDraft(recallStorage, {
    packId: pack.id, title: pack.title, language: pack.language,
    code: editor.getValue(), diagnosis: savedDiagnosis(pack.id), now: new Date().toISOString()
  });
  refreshLedger();
}

function saveDiagnosis(answer) {
  if (!pack) return;
  saveBugHuntDraft(recallStorage, {
    packId: pack.id, title: pack.title, language: pack.language,
    code: editor?.getValue?.() ?? draftFor(pack.id)?.code ?? '',
    diagnosis: answer, now: new Date().toISOString()
  });
  refreshLedger();
}

function render() {
  renderList();
  document.title = `${pack.title} — Bug Hunt`;
  const main = $('#hunt-main');
  editor?.destroy();
  editor = null;
  main.replaceChildren();

  const head = node('header', 'bh-head');
  const titleWrap = node('div');
  titleWrap.append(node('p', 'bh-eyebrow', 'BUG HUNT · FIND THE CAUSE'),
    node('h1', 'bh-title', pack.title));
  const chips = node('div', 'bh-chips');
  chips.append(
    chip(pack.language, 'lang'),
    chip(pack.level),
    chip(`${pack.minutes} min`),
    ...(isSolved(pack.id) ? [chip('solved', 'solved')] : [])
  );
  titleWrap.append(chips);
  head.append(titleWrap);
  main.append(head);

  const brief = node('section', 'bh-brief');
  brief.append(
    node('p', 'bh-brief-label', 'THE REPORT'),
    node('p', 'bh-brief-text', pack.brief),
    node('p', 'bh-brief-hint', 'Run the cases first. Read the failing input, not just the error. Then name the cause in one sentence.')
  );
  main.append(brief);

  const testsCard = node('section', 'bh-tests');
  const testHead = node('div', 'bh-section-head');
  testHead.append(node('h2', undefined, 'Failing cases'), node('span', 'bh-test-status', 'Not run yet'));
  testsCard.append(testHead);
  const table = node('div', 'bh-test-table');
  testsCard.append(table);
  const output = node('pre', 'bh-output');
  output.hidden = true;
  testsCard.append(output);
  main.append(testsCard);

  const codeCard = node('section', 'bh-code');
  const codeHead = node('div', 'bh-section-head');
  codeHead.append(node('h2', undefined, 'Broken code'), node('span', 'bh-code-note', 'Edit it, then run the cases'));
  codeCard.append(codeHead);
  const editorHost = node('div', 'bh-editor');
  codeCard.append(editorHost);
  const actions = node('div', 'bh-actions');
  const run = button('Run cases', 'bh-primary', () => runCases());
  run.id = 'bh-run';
  const reset = button('Reset the broken code', 'bh-quiet', () => {
    editor?.setValue(pack.starter);
    saveDraft();
    lastEvaluation = null;
    lastDiagnosis = null;
    renderTestTable();
  });
  const showFix = button('Show the reference fix', 'bh-quiet', () => toggleFix());
  showFix.hidden = !hinted;
  actions.append(run, reset, showFix);
  codeCard.append(actions);
  main.append(codeCard);

  const diagnosis = node('section', 'bh-diagnosis');
  const diagnosisHead = node('div', 'bh-section-head');
  diagnosisHead.append(node('h2', undefined, 'Your diagnosis'), node('span', 'bh-diagnosis-required', 'one sentence · the root cause'));
  diagnosis.append(diagnosisHead);
  diagnosis.append(node('p', 'bh-diagnosis-prompt', 'Not what the output is. Why does the code produce it, and which line makes that happen?'));
  const label = node('label', 'bh-field');
  label.append(node('span', undefined, 'What is actually wrong?'));
  const textarea = document.createElement('textarea');
  textarea.rows = 3;
  textarea.maxLength = 400;
  textarea.placeholder = 'The loop ... so ...';
  textarea.value = savedDiagnosis(pack.id);
  textarea.setAttribute('aria-label', 'Your diagnosis for this bug pack');
  label.append(textarea);
  diagnosis.append(label);
  const diagnosisActions = node('div', 'bh-actions');
  const submit = button('Submit diagnosis', 'bh-secondary', () => submitDiagnosis());
  const diagnosisStatus = node('p', 'bh-diagnosis-status');
  diagnosisStatus.setAttribute('role', 'status');
  diagnosisActions.append(submit);
  diagnosis.append(diagnosisActions, diagnosisStatus);
  const diagnosisResult = node('div', 'bh-diagnosis-result');
  diagnosisResult.hidden = true;
  diagnosis.append(diagnosisResult);
  main.append(diagnosis);

  const hints = document.createElement('details');
  hints.className = 'bh-hints';
  hints.append(node('summary', undefined, `Hints (${pack.hints.length})`));
  for (const hint of pack.hints) hints.append(node('p', undefined, hint));
  main.append(hints);

  const fix = node('section', 'bh-fix');
  fix.hidden = true;
  const fixHead = node('div', 'bh-section-head');
  fixHead.append(node('h2', undefined, 'One reference fix'), node('span', 'bh-code-note', 'there are other correct versions'));
  const fixCopy = node('p', 'bh-fix-copy', pack.diagnosis);
  const fixPre = node('pre', 'bh-fix-code', pack.fixed);
  const use = button('Put this fix in the editor', 'bh-quiet', () => {
    editor?.setValue(pack.fixed);
    saveDraft();
    renderTestTable();
    $('#bh-run')?.focus();
  });
  fix.append(fixHead, fixCopy, fixPre, use);
  main.append(fix);

  const foot = node('nav', 'bh-foot');
  const index = BUG_HUNTS.findIndex(item => item.id === pack.id);
  const next = BUG_HUNTS[index + 1] || BUG_HUNTS[0];
  if (next && next.id !== pack.id) {
    const nextButton = button(`Next: ${next.title} →`, 'bh-quiet', () => openPack(next.id));
    foot.append(nextButton);
  }
  const learn = node('a', 'bh-quiet', 'Open your memory loop →');
  learn.href = './learn.html?recall=1';
  foot.append(learn);
  main.append(foot);

  mountEditor(editorHost, textarea, diagnosisStatus, diagnosisResult, showFix);
  renderTestTable();
  if (lastEvaluation) paintEvaluation(lastEvaluation);
  textarea.addEventListener('input', () => saveDiagnosis(textarea.value));
  textarea.addEventListener('keydown', event => {
    if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      submitDiagnosis();
    }
  });

  function mountEditor(host, diagnosisField, statusNode, resultNode, fixButton) {
    editor = createEditor(host, {
      language: pack.language,
      surface: 'bug-hunt',
      value: draftFor(pack.id)?.code ?? pack.starter,
      label: `${pack.title} bug hunt editor`,
      tokenize: tokenizers[pack.language],
      autoIndent: true,
      onChange: () => {
        saveDraft();
        lastEvaluation = null;
        lastRunError = '';
        statusNode.textContent = '';
        resultNode.hidden = true;
        fixButton.hidden = !hinted;
        testsCard.querySelector('.bh-test-status').textContent = 'Not run yet';
        testsCard.querySelector('.bh-test-status').classList.remove('is-pass', 'is-fail');
        paintUnrun();
      }
    });
  }

  async function runCases() {
    if (!editor) return;
    hinted = true;
    showFix.hidden = false;
    const runButton = run;
    runButton.disabled = true;
    runButton.textContent = 'Running…';
    $('#bh-status')?.remove();
    const status = testsCard.querySelector('.bh-test-status');
    status.textContent = 'Running in a fresh worker…';
    const code = editor.getValue();
    saveDraft();
    let result;
    try {
      result = await runProgram(pack.language, buildBugHarness(pack, code));
    } catch (error) {
      result = {ok: false, error: error.message, output: ''};
    }
    runButton.disabled = false;
    runButton.textContent = 'Run cases';
    if (!editor || editor.getValue() !== code) return;
    if (!result.ok) {
      lastEvaluation = null;
      lastRunError = `${result.error || 'The program failed.'}${result.output ? `\n${result.output}` : ''}`.trim();
      status.textContent = 'Program failed before the cases finished';
      output.hidden = false;
      output.textContent = lastRunError;
      output.classList.add('is-error');
      paintUnrun();
      return;
    }
    const rows = parseBugResults(result.output);
    if (!rows) {
      lastEvaluation = null;
      lastRunError = 'The harness line was not printed. Check for an early return, an exit call, or a syntax error.';
      status.textContent = 'Cases did not report';
      output.hidden = false;
      output.textContent = [result.output, lastRunError].filter(Boolean).join('\n');
      output.classList.add('is-error');
      paintUnrun();
      return;
    }
    lastEvaluation = evaluateBugPack(pack, rows);
    lastRunError = '';
    output.hidden = true;
    output.classList.remove('is-error');
    paintEvaluation(lastEvaluation);
    const evidence = captureBugOutcome(recallStorage, {
      packId: pack.id,
      title: pack.title,
      language: pack.language,
      passed: lastEvaluation.passed,
      diagnosisMatched: Boolean(lastDiagnosis?.matched),
      diagnosis: textarea.value,
      reference: pack.diagnosis
    });
    if (evidence?.saved) window.dispatchEvent(new Event(RECALL_UPDATED_EVENT));
    if (lastEvaluation.passed) markSolved();
  }

  function paintEvaluation(evaluation) {
    const status = testsCard.querySelector('.bh-test-status');
    status.textContent = evaluation.passed ? `All ${evaluation.total} cases pass` : `${evaluation.passedCount}/${evaluation.total} cases pass`;
    status.classList.toggle('is-pass', evaluation.passed);
    status.classList.toggle('is-fail', !evaluation.passed);
    table.replaceChildren();
    for (const row of evaluation.results) {
      const item = node('div', 'bh-test-row' + (row.passed ? ' is-pass' : ' is-fail'));
      const mark = node('span', 'bh-test-mark', row.passed ? '✓' : '×');
      const copy = node('span', 'bh-test-copy');
      copy.append(node('strong', undefined, row.name), node('small', undefined, `input ${JSON.stringify(row.args)}`));
      const expected = node('code', 'bh-test-expected', `expected ${displayBugValue(row.expected)}`);
      const actual = node('code', 'bh-test-actual', row.error ? `error: ${row.error}` : `actual ${displayBugValue(row.actual)}`);
      item.append(mark, copy, expected, actual);
      table.append(item);
    }
  }

  function paintUnrun() {
    table.replaceChildren();
    for (const test of pack.tests) {
      const item = node('div', 'bh-test-row');
      item.append(
        node('span', 'bh-test-mark', '·'),
        (() => {
          const copy = node('span', 'bh-test-copy');
          copy.append(node('strong', undefined, test.name), node('small', undefined, `input ${JSON.stringify(test.args)}`));
          return copy;
        })(),
        node('code', 'bh-test-expected', `expected ${displayBugValue(test.expected)}`),
        node('code', 'bh-test-actual', 'not run')
      );
      table.append(item);
    }
  }

  function renderTestTable() {
    if (lastEvaluation) paintEvaluation(lastEvaluation);
    else paintUnrun();
  }

  function submitDiagnosis() {
    const answer = textarea.value.trim();
    if (!answer) {
      diagnosisStatus.textContent = 'Write one sentence about the cause first.';
      return;
    }
    lastDiagnosis = diagnosisMatch(pack, answer);
    saveDiagnosis(answer);
    diagnosisResult.hidden = false;
    diagnosisResult.replaceChildren();
    const verdict = lastDiagnosis.matched
      ? 'Your diagnosis names the cause.'
      : `Your diagnosis names ${lastDiagnosis.matchedTerms.length} of the reference ideas.`;
    diagnosisResult.append(
      node('strong', 'bh-diagnosis-verdict' + (lastDiagnosis.matched ? ' is-pass' : ''), verdict),
      node('p', 'bh-diagnosis-reference', pack.diagnosis)
    );
    if (lastDiagnosis.matchedTerms.length) {
      const terms = node('p', 'bh-diagnosis-terms', 'You named: ' + lastDiagnosis.matchedTerms.join(' · '));
      diagnosisResult.append(terms);
    }
    diagnosisStatus.textContent = lastDiagnosis.matched
      ? 'Naming the cause is the part that transfers. It is now part of your memory ledger.'
      : 'Compare your sentence with the reference. The passing output alone is not the whole fix.';
    hinted = true;
    showFix.hidden = false;
    const evidence = captureBugOutcome(recallStorage, {
      packId: pack.id,
      title: pack.title,
      language: pack.language,
      passed: Boolean(lastEvaluation?.passed),
      diagnosisMatched: lastDiagnosis.matched,
      diagnosis: answer,
      reference: pack.diagnosis
    });
    if (evidence?.saved) window.dispatchEvent(new Event(RECALL_UPDATED_EVENT));
    if (lastDiagnosis.matched && lastEvaluation?.passed) markSolved();
    diagnosisResult.scrollIntoView({block: 'nearest', behavior: 'smooth'});
  }

  function markSolved() {
    recordBugHuntSolve(recallStorage, {
      packId: pack.id, title: pack.title, language: pack.language,
      diagnosisMatched: Boolean(lastDiagnosis?.matched), now: new Date().toISOString()
    });
    refreshLedger();
    renderList();
    if (!main.querySelector('.bh-solved-note')) {
      const note = node('p', 'bh-solved-note', '✓ Solved. The card is in your memory ledger; it will ask you for the cause, not the output.');
      main.querySelector('.bh-diagnosis')?.after(note);
    }
  }

  function toggleFix() {
    hinted = true;
    const fixPanel = main.querySelector('.bh-fix');
    if (!fixPanel) return;
    fixPanel.hidden = !fixPanel.hidden;
    showFix.textContent = fixPanel.hidden ? 'Show the reference fix' : 'Hide the reference fix';
  }
}

$('#pack-list') && render();
