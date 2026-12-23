import { copyText } from './clipboard.js';
import { newId } from './portable-id.js';
import {mountPaneWidths} from './pane-widths.js';
import {createRunLifecycle, createSelectionEmitter, bindSelectionEvents} from './run-lifecycle.js';
import {createRunJournal,sourceRevision} from './run-journal.js';
import {createRunOwner} from './run-owner.js';
import {attachCasePicker} from './example-review.js';
import './core-foundation.js';
import {createValueHistoryPanel} from './value-history-panel.js';
import {solutionFilename} from './language-filenames.js';
import {checkpointProgress,exampleProgress} from './checkpoint-progress.js';
import {scorePracticeRun,practiceVerdictState} from './practice-score.js';
import {graduatedHints,hintState} from './practice-hints.js';
import {coachEvidencePacket, coachHintStep, coachLadderContext} from './coach-ladder.js';
import {describeMismatch,successExplanation} from './practice-feedback.js';
import {draftKey as draftKeyFor,readDraft,writeDraft} from './practice-drafts.js';
import {rememberWorkspaceLocation} from './navigation-model.js';
import {creditPracticeSolve, filterPracticeProblems, keyboardCommand, nextUnsolvedSlug} from './practice-loop.js';
import {nextAction} from './next-step.js';
import {readLearnerState} from './learner-state.js';
import {renderStatus} from './status-view.js';
import {captureTestOutcome, RECALL_UPDATED_EVENT} from './recall-model.js';
import {followOutput} from './follow-output.js';
import {createCelebration,likelyLanguage} from './practice-celebration.js';
import {publishBrainState} from './brain-model.js';
import {battleRoom} from './battle-room.js';
import {interpretedExample} from './interpreted-examples.js';
import {runExamples, buildScript, describeExamplesTrace} from './multilang-judge.js';
import {completionAnnouncement, practiceRunStatus, practiceStaleBanner} from './run-stability.js';
import {practiceStoppedBanner, stoppedAnnouncement} from './resource-bound.js';
import {traceFromPracticeLogs} from './practice-trace.js';
import {latestIteration} from './iteration-card.js';
import {mountExecutionScene} from './execution-scene.js';
import {tokenizeRuby} from '../src/languages/ruby.js';
import {tokenizePython} from '../src/languages/python.js';
import {tokenizeRust} from '../src/languages/rust.js';
import {tokenizeCpp} from '../src/languages/cpp.js';
import {runProgram, tokenizers as languageTokenizers} from './languages.js';
import {practiceData, catalogIndex, authoredQuestions} from './practice-data.js';
import {filterCatalog} from './catalog.js';
import {shouldRenderLocalSearch, localProblemSearch} from './practice-search.js';
import {createBoundedCache} from './search-cache.js';
import {compareText} from './search-text.js';
import {orderedPath,roadmaps,structuredPaths,structuredPath,nextPathStep} from './roadmaps.js';
import {variants} from './variants.js';
import {programs} from './problem-programs.js';
import {compiledScript} from './compiled-practice.js';
import {problemStarter} from './problem-starter.js';
const traceConsent = new Set();
const runJournal=createRunJournal();
const runOwner=createRunOwner();
let practiceRunId=null,practiceAutoId=null,practiceOwnerId=null,practiceAutoOwnerId=null;
const journalRevision=()=>{try{return sourceRevision(editor?.getValue?.()??'')}catch{return ''}};
function beginPracticeRun(trigger){
 const ownerId=runOwner.begin({trigger,revision:journalRevision()});
 if(ownerId===null)return null;
 practiceOwnerId=ownerId;
 practiceRunId=runJournal.begin({surface:'practice',revision:journalRevision(),language:languageSelect?.value||'',trigger});
 return practiceRunId;
}
function finishPracticeRun(status,output=''){
 if(practiceRunId===null)return;
 if(practiceOwnerId!==null){try{runOwner.settle(practiceOwnerId)}catch{}}
 practiceOwnerId=null;
 runJournal.settle(practiceRunId,{status,output,revisionNow:journalRevision()});
 practiceRunId=null;
}
function settlePracticeAuto(status,output){
 if(practiceAutoId===null)return;
 if(practiceAutoOwnerId!==null){try{runOwner.settle(practiceAutoOwnerId)}catch{}}
 practiceAutoOwnerId=null;
 runJournal.settle(practiceAutoId,{status,output,revisionNow:journalRevision()});
 practiceAutoId=null;
}
function dropPracticeRun(status='superseded'){
 if(practiceOwnerId!==null){try{runOwner.cancel(practiceOwnerId,status)}catch{}}
 practiceOwnerId=null;
 if(practiceRunId===null)return;
 try{runJournal.release(practiceRunId,{status,revisionNow:journalRevision()})}catch{}
 practiceRunId=null;
}
function dropPracticeAuto(status='superseded'){
 if(practiceAutoOwnerId!==null){try{runOwner.cancel(practiceAutoOwnerId,status)}catch{}}
 practiceAutoOwnerId=null;
 if(practiceAutoId===null)return;
 try{runJournal.release(practiceAutoId,{status,revisionNow:journalRevision()})}catch{}
 practiceAutoId=null;
}
try{if(new URLSearchParams(location.search).get('debug')==='run'){window.__codefieldRuns=()=>runJournal.snapshot();window.__codefieldRunsReset=()=>runJournal.reset()}}catch{}
let traceToolsPromise;
const traceTools = () => traceToolsPromise ??= import('./trace.js');
let traceArmed = false;
import { createEditor } from './workspace-editor.js';
import { tokenizeJavaScript } from '../src/languages/javascript.js';
import { createJudgeRunner, testsFromProblem } from './judge.js';
import {diagnostic,errorCard} from './compact-error.js';
import {errorLinesFor} from './error-lines.js';
import {compilerBaseline} from '../src/compiler-baseline.js';
import { runOutputParts, runOutputText } from './run-output.js';
import { withRunContract } from './run-result.js';
import {mountPracticeStage} from './run-stage-adapters.js';
import {mountPanelDrawer} from './panel-drawer.js';
import { sanitizeHtml, textOf } from './sanitize.js';
import { mountProblemVisual } from './problem-visual.js';
import { lazyCoach } from './lazy-coach.js';
import { initLibraryLazy } from './library-loader.js';
import { lessonMeta, relatedLessons } from './lesson-map.js';
import { briefingFor } from './briefings.js';
import { loadLibrary, saveLibrary, saveProblemDraft, saveProblemCode, findProblemFolder, childFile, extensionFor } from './workspace-library.js';
import { runOnce } from './run-js.js';
import { typeForParam } from './type-for-param.js';

const $ = selector => document.querySelector(selector);
const roomId=new URLSearchParams(location.search).get('room');
const storageKey = 'codefield.practice.v1'+(roomId?'.room.'+roomId:'');


let store = { drafts: {}, draftMeta: {}, attempts: {}, solutions: [] };
try {
  const saved = JSON.parse(localStorage.getItem(storageKey) || '{}');
  store = { drafts: saved.drafts || {}, draftMeta: saved.draftMeta || {}, attempts: saved.attempts || {}, solutions: Array.isArray(saved.solutions) ? saved.solutions : [] };
} catch {}

const saveStore = () => {
  try {
    localStorage.setItem(storageKey, JSON.stringify(store));
  } catch {}
};

let practiceStage = null;
let practiceScene = null;
let practiceStopButton = null;
let practiceRunBusy = false;
let practiceRunIdleLabel = '▶  Run examples';
let manualAbort = null;
let manualTraceRunner = null;
let solutionCompare = null;
let solutionCompareLoad = null;
let solutionCompareToken = 0;
const state = {
  query: '',
  difficulty: '',
  tag: '',
  language: '',
  track: '',
  progress: '',
  sort: 'match',
  free: false,
  scope: 'all',
  catalogMode: false,
  limit: 60,
  items: [],
  loaded: 0,
  total: 0,
  source: '',
  warning: '',
  warningKind: '',
  loading: false,
  selected: '',
  problem: null,
  plan: null,
  lastReport: '',
  lastRunRevision: '',
  hintIndex: 0,
  runToken: 0,
  tab: 'description',
  variant: false
};

let editor = null;
let listController = null;
let listToken = 0;
let problemController = null;
const runner = createJudgeRunner();

const statusNodes = {
  problem: $('#practice-status-problem'),
  progress: $('#practice-status-progress'),
  run: $('#practice-status-run')
};
let strictEnabled = false;
let strictReviewToken = 0;
let strictLanguageModule = null;
let strictLanguagePromise = null;
function loadStrictLanguage() {
  if (strictLanguageModule) return Promise.resolve(strictLanguageModule);
  if (!strictLanguagePromise) {
    strictLanguagePromise = import('./strict-language.js').then(module => {
      strictLanguageModule = module;
      return module;
    }).catch(error => {
      strictLanguagePromise = null;
      throw error;
    });
  }
  return strictLanguagePromise;
}
try { strictEnabled = localStorage.getItem('codefield.practice.strict.v1') === '1'; } catch {}
let strictToggle = null;
function setPracticeRun(runState = 'idle', label = '') {
  if (!statusNodes.run) return;
  const labels = {idle: 'Not run', loading: 'Loading…', running: 'Running…', pass: 'PASS', fail: 'FAIL', error: 'Error'};
  const value = label || labels[runState] || 'Not run';
  statusNodes.run.dataset.state = runState;
  statusNodes.run.textContent = value;
  statusNodes.run.title = label || value;
}
function syncPracticeStatus(runState = null) {
  const problem = state.problem;
  if (statusNodes.problem) {
    statusNodes.problem.textContent = problem
      ? `${problem.number ? '#' + problem.number + ' ' : ''}${problem.title}`
      : (runState === 'loading' ? 'Loading problem…' : 'Choose a problem');
  }
  if (statusNodes.progress) {
    if (!problem) statusNodes.progress.textContent = runState === 'loading' ? 'Fetching the problem…' : 'Pick one from the list';
    else {
      const solved = Boolean(store.attempts?.[problem.slug]?.passed);
      statusNodes.progress.textContent = [problem.difficulty || 'Practice', solved ? 'Previously passed' : ''].filter(Boolean).join(' · ');
    }
  }
  if (runState) setPracticeRun(runState);
}
function setPracticeRunBusy(busy, label) {
  const button = $('#test-run');
  if (button) {
    if (busy) {
      if (!practiceRunBusy) practiceRunIdleLabel = button.textContent || '▶  Run examples';
      practiceRunBusy = true;
      button.disabled = true;
      button.setAttribute('aria-busy', 'true');
      button.textContent = label || 'Running…';
    } else if (practiceRunBusy) {
      practiceRunBusy = false;
      button.disabled = false;
      button.setAttribute('aria-busy', 'false');
      button.textContent = practiceRunIdleLabel || '▶  Run examples';
    } else {
      button.setAttribute('aria-busy', 'false');
    }
  } else if (!busy) {
    practiceRunBusy = false;
  }
  if (practiceStopButton) {
    practiceStopButton.hidden = !busy;
    practiceStopButton.disabled = !busy;
  }
}
function stopPracticeRun() {
  if (!practiceRunBusy) return;
  state.runToken++;
  manualAbort?.abort(); manualAbort = null;
  runner.cancel('Run stopped.');
  cancelTrace();
  manualTraceRunner?.dispose(); manualTraceRunner = null;
  dropPracticeRun('cancelled');
  manualLifecycle.cancel();
  const hasOutput = hasPracticeResults();
  setPracticeRunBusy(false);
  setPracticeResultsState({busy:false,stale:hasOutput,banner:practiceStoppedBanner({hasOutput})});
  $('#test-status').textContent = 'Run stopped';
  progressV2?.update({state:'idle',title:'Run stopped',next:'Run examples to check again'});
  practiceStage?.stopped?.(stoppedAnnouncement());
  $('#test-run')?.focus?.({preventScroll:true});
}
function inferRunState(text = '') {
  if (/stale|draft changed/i.test(text)) return ['idle', 'STALE'];
  if (/^run stopped$/i.test(text)) return ['idle', 'STOPPED'];
  const ratio = text.match(/\b(\d+)\s*\/\s*(\d+)\s*pass/i);
  if (ratio) return Number(ratio[2]) && Number(ratio[1]) === Number(ratio[2]) ? ['pass', 'PASS'] : ['fail', ratio[1]+'/'+ratio[2]+' passed'];
  if (/running|preparing|fetching/i.test(text)) return ['running', 'Running…'];
  if (/all examples passed|all available examples passed|all pass|\bPASS\b/i.test(text)) return ['pass', 'PASS'];
  if (/could not run|execution failed|failed|could not load|error|review your results|keep going/i.test(text)) return ['fail', 'FAIL'];
  return ['idle', 'Not run'];
}
let practiceBusy = false;
function hasPracticeResults() {
  const container = $('#results');
  if (!container) return false;
  if (container.querySelector('.results-head, .result-row, .practice-cases, .compact-error, pre')) return true;
  const text = container.textContent.trim();
  return Boolean(text) && !container.querySelector('.results-empty');
}
function setPracticeResultsState({busy = false, stale = false, banner = ''} = {}) {
  practiceBusy = Boolean(busy);
  const has = hasPracticeResults();
  const container = $('#results');
  if (container) {
    container.setAttribute('aria-busy', String(Boolean(busy)));
    if (stale && has) container.dataset.stale = 'true';
    else delete container.dataset.stale;
  }
  if (fullOutput) {
    if (stale && has) fullOutput.dataset.stale = 'true';
    else delete fullOutput.dataset.stale;
  }
  if (valuesPane) {
    if (stale && has) valuesPane.dataset.stale = 'true';
    else delete valuesPane.dataset.stale;
  }
  if (staleBanner) {
    const show = Boolean(banner) && has;
    staleBanner.hidden = !show;
    if (show && staleBanner.dataset.statusText !== banner) {
      staleBanner.dataset.statusText = banner;
      renderStatus(staleBanner, {
        state: 'stale',
        surface: 'problems-v2.html',
        surfaceName: 'Practice',
        cause: banner,
        nextStep: 'Run again to use the current code. Your input is kept.',
        handlers: {
          retry: () => {
            $('#test-run')?.click();
            return {ok: true, keptInput: true};
          }
        }
      });
    } else if (!show) {
      staleBanner.replaceChildren();
      delete staleBanner.dataset.statusText;
    }
  }
  return has;
}
let traceRunner, traceTimer, traceVersion = 0, traceController;
const lastKey = 'codefield.practice.last.v1';
function rememberProblem(stage) {
  if (!state.problem) return;
  try {
    const previous = JSON.parse(localStorage.getItem(lastKey) || 'null');
    localStorage.setItem(lastKey, JSON.stringify({slug:state.problem.slug,title:state.problem.title,language:languageSelect.value,stage:stage || (previous?.slug === state.problem.slug ? previous.stage : 'learn')}));
  } catch {}
}
function syncPracticeWorkspaceLocation() {
  if (!state.problem?.slug) return;
  try {
    const url = new URL(location.href);
    url.searchParams.set('p', state.problem.slug);
    url.searchParams.set('language', languageSelect.value);
    history.replaceState(null, '', '?' + url.searchParams.toString());
    rememberWorkspaceLocation(localStorage, location);
  } catch {}
}
const languageSelect = $('#practice-language');
const manualLifecycle = createRunLifecycle({source:'manual'});
const autoLifecycle = createRunLifecycle({source:'auto'});
const selectionEmitter = createSelectionEmitter({language:()=>languageSelect?.value||''});
let detachPracticeSelection = () => {};
const browserPanel = $('#problem-browser');
const problemPanel = document.querySelector('.problem-list-panel');
const PROBLEM_RAIL_KEY = 'codefield.practice.problem-rail.v1';
const RECENT_SEARCH_KEY = 'codefield.practice.recent-searches.v1';
const progressCard = document.querySelector('.progress-card');
browserPanel.querySelector('.path-controls').append(progressCard);
const approachBar = document.querySelector('.approach-bar');
const savedWork = document.createElement('details');
savedWork.className = 'practice-saved-work';
const savedWorkTitle = document.createElement('summary');
savedWorkTitle.textContent = 'Saved approaches';
approachBar.before(savedWork);
savedWork.append(savedWorkTitle, approachBar);
const guide = document.createElement('details');
guide.className = 'practice-guide';
guide.innerHTML = '<summary>How this workspace fits together</summary><p>Read the description on the left. Choose a language and write your solution in the editor. Live examples check the published examples after you pause. Run examples checks them on demand. Hints and the study guide help when you get stuck. Files and saved approaches keep your work in this browser.</p>';
document.querySelector('.workbench-actions').after(guide);
let sprintDeadline = 0, sprintTimer = 0, sprintSlug = '';
const sprintKey = 'codefield.practice.sprint.v1';
function saveSprint() {
  try { if (sprintDeadline) localStorage.setItem(sprintKey,JSON.stringify({deadline:sprintDeadline,slug:sprintSlug,minutes:$('#sprint-minutes').value})); else localStorage.removeItem(sprintKey); } catch {}
}
const topicSelect=$('#path-topic');
const pathTracks=document.createElement('optgroup');
pathTracks.label='Structured paths';
for(const path of structuredPaths)pathTracks.append(new Option(path.title,path.id));
const topicTracks=document.createElement('optgroup');
topicTracks.label='Topic paths';
for(const topic of Object.keys(roadmaps))topicTracks.append(new Option(topic,topic));
topicSelect.replaceChildren(pathTracks,topicTracks);
let savedPath='foundations';
try { savedPath=localStorage.getItem('codefield.path') || 'foundations'; } catch {}
topicSelect.value=(structuredPath(savedPath)||roadmaps[savedPath])?savedPath:'foundations';
const prettySlug=slug=>String(slug||'').replaceAll('-',' ');
function showRoadmap() {
  const topic=topicSelect.value || 'foundations';
  const track=structuredPath(topic);
  const steps=track?track.steps.map(step=>step.slug):(roadmaps[topic]||[]);
  const done=steps.filter(slug=>store.attempts[slug]?.passed).length;
  const next=steps.find(slug=>!store.attempts[slug]?.passed)||steps[0];
  $('#path-status').textContent=track
    ? `${done}/${steps.length} solved · next: ${prettySlug(next)}`
    : `${done}/${steps.length} solved · ${steps.map(prettySlug).join(' → ')}`;
}
topicSelect.onchange=()=>{try {localStorage.setItem('codefield.path',topicSelect.value);}catch{} showRoadmap();};
showRoadmap();
async function choosePath(random = false) {
  let catalog;
  try { catalog=await catalogIndex(); } catch { $('#path-status').textContent='The bundled catalog could not be opened.'; return; }
  let candidates = orderedPath(topicSelect.value,catalog).filter(item => item.slug !== state.selected);
  const track=structuredPath(topicSelect.value);
  if (!candidates.length && track) {
    candidates=track.steps.filter(step=>step.slug!==state.selected).map(step=>({slug:step.slug,title:step.title||prettySlug(step.slug)}));
  }
  if (!candidates.length) { $('#path-status').textContent = 'No other problems in this path yet.'; return; }
  const unseen = candidates.filter(item => !store.attempts[item.slug]?.passed);
  const pool = unseen.length ? unseen : candidates;
  const item = pool[random ? Math.floor(Math.random()*pool.length) : 0];
  $('#path-status').textContent = `Opening ${item.title||prettySlug(item.slug)} · ${unseen.length} unsolved in this path`;
  await openProblem(item.slug);
}
$('#path-next').onclick = () => choosePath();
$('#path-random').onclick = () => choosePath(true);

/* ── Guided paths and my path ───────────────────────────────────────────── */
const customPathKey = 'codefield.practice.customPath.v1';
let customPath = [];
try {
  const saved = JSON.parse(localStorage.getItem(customPathKey) || '[]');
  customPath = Array.isArray(saved) ? [...new Set(saved.filter(item => typeof item === 'string' && item))] : [];
} catch {}
const saveCustomPath = () => { try { localStorage.setItem(customPathKey, JSON.stringify(customPath)); } catch {} };
const pathDialog = $('#path-dialog');
const expandedTracks = new Set();
let pathRenderVersion = 0;
function titleForSlug(slug, bySlug) {
  return bySlug.get(slug)?.title || prettySlug(slug).replace(/\b\w/g, letter => letter.toUpperCase());
}
function difficultyForSlug(slug, bySlug) {
  return bySlug.get(slug)?.difficulty || '';
}
function pathSolved(slug) { return Boolean(store.attempts[slug]?.passed); }
function continueTrack(track) {
  return track.steps.find(step => !pathSolved(step.slug)) || track.steps[0] || null;
}
function pathCard(track, bySlug) {
  const solved = track.steps.filter(step => pathSolved(step.slug)).length;
  const next = continueTrack(track);
  const article = document.createElement('article');
  article.className = 'path-track';
  article.dataset.track = track.id;
  const top = document.createElement('div');
  top.className = 'path-track-top';
  const level = document.createElement('span');
  level.className = 'path-level';
  level.textContent = track.level;
  const count = document.createElement('span');
  count.className = 'path-track-count';
  count.textContent = `${solved} / ${track.steps.length} solved`;
  top.append(level, count);
  const heading = document.createElement('h4');
  heading.textContent = track.title;
  const summary = document.createElement('p');
  summary.className = 'path-summary';
  summary.textContent = track.summary;
  const tags = document.createElement('div');
  tags.className = 'path-tags';
  for (const tag of track.tags.slice(0, 4)) {
    const chip = document.createElement('span');
    chip.textContent = tag;
    tags.append(chip);
  }
  const meter = document.createElement('div');
  meter.className = 'path-meter';
  const fill = document.createElement('i');
  fill.style.width = `${Math.round(solved / track.steps.length * 100)}%`;
  meter.append(fill);
  const actions = document.createElement('div');
  actions.className = 'path-track-actions';
  const start = document.createElement('button');
  start.type = 'button';
  start.className = 'pill-button path-continue';
  start.dataset.openSlug = next?.slug || '';
  start.disabled = !next;
  start.textContent = solved === track.steps.length ? 'Review the first problem' : `Continue with ${next?.title || titleForSlug(next?.slug, bySlug)} →`;
  const view = document.createElement('button');
  view.type = 'button';
  view.className = 'text-button';
  view.dataset.trackToggle = track.id;
  view.setAttribute('aria-expanded', String(expandedTracks.has(track.id)));
  view.textContent = expandedTracks.has(track.id) ? 'Hide steps' : `View ${track.steps.length} steps`;
  actions.append(start, view);
  article.append(top, heading, summary, tags, meter, actions);

  const steps = document.createElement('ol');
  steps.className = 'path-track-steps';
  steps.hidden = !expandedTracks.has(track.id);
  track.steps.forEach((step, index) => {
    const item = document.createElement('li');
    item.className = pathSolved(step.slug) ? 'is-solved' : '';
    const number = document.createElement('span');
    number.className = 'path-step-number';
    number.textContent = pathSolved(step.slug) ? '✓' : String(index + 1).padStart(2, '0');
    const body = document.createElement('div');
    const open = document.createElement('button');
    open.type = 'button';
    open.className = 'path-step-open';
    open.dataset.openSlug = step.slug;
    open.textContent = step.title || titleForSlug(step.slug, bySlug);
    const meta = document.createElement('span');
    meta.className = 'path-step-meta';
    const difficulty = step.difficulty || difficultyForSlug(step.slug, bySlug);
    meta.textContent = [difficulty, pathSolved(step.slug) ? 'solved' : ''].filter(Boolean).join(' · ');
    const why = document.createElement('p');
    why.textContent = step.why;
    body.append(open, meta, why);
    item.append(number, body);
    steps.append(item);
  });
  article.append(steps);
  return article;
}
async function renderPathDialog() {
  if (!pathDialog) return;
  const version = ++pathRenderVersion;
  let catalog = [];
  try { catalog = await catalogIndex(); } catch {}
  if (version !== pathRenderVersion) return;
  const bySlug = new Map(catalog.map(problem => [problem.slug, problem]));
  const solvedCount = structuredPaths.reduce((total, track) => total + track.steps.filter(step => pathSolved(step.slug)).length, 0);
  const allSteps = structuredPaths.reduce((total, track) => total + track.steps.length, 0);
  $('#path-overall').textContent = `${solvedCount} / ${allSteps} guided steps solved`;

  const started = structuredPaths
    .map(track => ({ track, done: track.steps.filter(step => pathSolved(step.slug)).length }))
    .filter(item => item.done > 0 && item.done < item.track.steps.length)
    .sort((a, b) => b.done - a.done)[0];
  const activeTrack = started?.track || (structuredPaths.reduce((best, track) => {
    const done = track.steps.filter(step => pathSolved(step.slug)).length;
    return done > best.done ? { track, done } : best;
  }, { track: structuredPaths[0], done: -1 }).track);
  const next = continueTrack(activeTrack);
  const start = $('#path-start');
  start.replaceChildren();
  if (next) {
    const copy = document.createElement('div');
    const eyebrow = document.createElement('p');
    eyebrow.className = 'eyebrow';
    eyebrow.textContent = 'RECOMMENDED NEXT';
    const heading = document.createElement('h3');
    heading.textContent = next.title || titleForSlug(next.slug, bySlug);
    const why = document.createElement('p');
    why.textContent = next.why;
    const meta = document.createElement('span');
    meta.className = 'path-start-meta';
    meta.textContent = `${activeTrack.title} · ${difficultyForSlug(next.slug, bySlug) || 'next step'}`;
    copy.append(eyebrow, heading, why, meta);
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'run';
    button.dataset.openSlug = next.slug;
    button.textContent = `Open ${next.title || titleForSlug(next.slug, bySlug)} →`;
    start.append(copy, button);
  }

  const tracks = $('#path-tracks');
  tracks.replaceChildren(...structuredPaths.map(track => pathCard(track, bySlug)));

  const myList = $('#my-path-list');
  myList.replaceChildren();
  const addCurrent = $('#my-path-add-current');
  const currentTitle = state.selected ? titleForSlug(state.selected, bySlug) : '';
  addCurrent.disabled = !state.selected || customPath.includes(state.selected);
  addCurrent.textContent = !state.selected ? '+ Open a problem first' : customPath.includes(state.selected) ? '✓ Current problem is in My path' : `+ Add ${currentTitle}`;
  if (!customPath.length) {
    const empty = document.createElement('p');
    empty.className = 'path-empty';
    empty.textContent = 'Nothing here yet. Open any problem, then add it from this panel to build your own ordered path.';
    myList.append(empty);
  } else {
    const nextMine = customPath.find(slug => !pathSolved(slug)) || customPath[0];
    const continueRow = document.createElement('div');
    continueRow.className = 'my-path-continue';
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'pill-button';
    button.dataset.openSlug = nextMine;
    button.textContent = `Continue My path with ${titleForSlug(nextMine, bySlug)} →`;
    continueRow.append(button);
    myList.append(continueRow);
    customPath.forEach((slug, index) => {
      const row = document.createElement('div');
      row.className = 'my-path-row';
      const number = document.createElement('span');
      number.className = 'my-path-number';
      number.textContent = pathSolved(slug) ? '✓' : String(index + 1);
      const open = document.createElement('button');
      open.type = 'button';
      open.className = 'path-step-open';
      open.dataset.openSlug = slug;
      open.textContent = titleForSlug(slug, bySlug);
      const meta = document.createElement('span');
      meta.className = 'my-path-meta';
      meta.textContent = difficultyForSlug(slug, bySlug);
      const controls = document.createElement('div');
      controls.className = 'my-path-controls';
      for (const [action, label, title] of [['up','↑','Move up'],['down','↓','Move down'],['remove','✕','Remove from My path']]) {
        const control = document.createElement('button');
        control.type = 'button';
        control.className = 'my-path-control';
        control.dataset.myAction = action;
        control.dataset.slug = slug;
        control.textContent = label;
        control.title = title;
        control.disabled = (action === 'up' && index === 0) || (action === 'down' && index === customPath.length - 1);
        controls.append(control);
      }
      row.append(number, open, meta, controls);
      myList.append(row);
    });
  }
}
function openPathDialog() {
  if (!pathDialog) return;
  if (!pathDialog.open) pathDialog.showModal();
  renderPathDialog().catch(error => toast(error.message));
}
function openPathProblem(slug) {
  if (!slug) return;
  if (pathDialog?.open) pathDialog.close();
  openProblem(slug);
}
$('#path-open').onclick = openPathDialog;
$('#path-open-quick').onclick = openPathDialog;
$('#empty-start-path').onclick = () => openPathProblem(nextPathStep('foundations', store.attempts)?.slug || 'two-sum');
$('#guided-path-close').onclick = () => pathDialog?.close();
pathDialog?.addEventListener('click', event => {
  if (event.target === pathDialog) { pathDialog.close(); return; }
  const open = event.target.closest('[data-open-slug]');
  if (open && !open.disabled) { openPathProblem(open.dataset.openSlug); return; }
  const toggle = event.target.closest('[data-track-toggle]');
  if (toggle) {
    const id = toggle.dataset.trackToggle;
    if (expandedTracks.has(id)) expandedTracks.delete(id); else expandedTracks.add(id);
    renderPathDialog().catch(error => toast(error.message));
    return;
  }
  const action = event.target.closest('[data-my-action]');
  if (action) {
    const index = customPath.indexOf(action.dataset.slug);
    if (index < 0) return;
    if (action.dataset.myAction === 'remove') customPath.splice(index, 1);
    if (action.dataset.myAction === 'up' && index > 0) [customPath[index - 1], customPath[index]] = [customPath[index], customPath[index - 1]];
    if (action.dataset.myAction === 'down' && index < customPath.length - 1) [customPath[index + 1], customPath[index]] = [customPath[index], customPath[index + 1]];
    saveCustomPath();
    renderPathDialog().catch(error => toast(error.message));
  }
});
$('#my-path-add-current').onclick = () => {
  if (!state.selected) { toast('Open a problem first, then add it to My path.'); return; }
  if (!customPath.includes(state.selected)) customPath.push(state.selected);
  saveCustomPath();
  renderPathDialog().catch(error => toast(error.message));
};
function updateSprint() {
  if (!sprintDeadline) return;
  const remaining = Math.max(0, Math.ceil((sprintDeadline-Date.now())/1000));
  $('#sprint-status').textContent = remaining ? `${Math.floor(remaining/60)}:${String(remaining%60).padStart(2,'0')} remaining` : 'Time is up. Review your solution or try the next problem.';
  if (!remaining) { clearInterval(sprintTimer); sprintTimer=0; sprintDeadline=0; saveSprint(); $('#sprint-next').hidden=false; }
}
function syncSprintTimer() {
  clearInterval(sprintTimer); sprintTimer=0;
  if (!document.hidden && sprintDeadline && sprintDeadline > Date.now()) sprintTimer=setInterval(updateSprint, 1000);
}
$('#sprint-start').onclick = () => {
  if (!state.problem) { $('#sprint-status').textContent='Open a problem first.'; return; }
  sprintSlug=state.selected;
  sprintDeadline = Date.now() + Number($('#sprint-minutes').value)*60000;
  syncSprintTimer(); updateSprint();
  saveSprint();
  $('#sprint-next').hidden=true;
};
$('#sprint-next').onclick = async () => { await choosePath(); if(state.problem) $('#sprint-start').click(); };
function sprintSolved() {
  if (!sprintDeadline) return;
  clearInterval(sprintTimer); sprintTimer=0; sprintDeadline=0;
  saveSprint();
  $('#sprint-status').textContent='Examples passed! Continue with the next problem.';
  $('#sprint-next').hidden=false;
}
try {
  const saved=JSON.parse(localStorage.getItem(sprintKey) || 'null');
  if(saved?.deadline > Date.now() && saved.slug) {
    sprintDeadline=saved.deadline; sprintSlug=saved.slug; $('#sprint-minutes').value=saved.minutes;
    syncSprintTimer(); updateSprint();
    window.__initialSlug=saved.slug;
  } else if(saved) localStorage.removeItem(sprintKey);
} catch {}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { clearInterval(sprintTimer); sprintTimer=0; flushPracticeDraft(); }
  else if (sprintDeadline) { syncSprintTimer(); updateSprint(); }
});
window.addEventListener('pagehide', flushPracticeDraft);
browserPanel.open = true;
// The library is a permanent column on wide desktops and a drawer below that.
// Keeping the drawer mounted at every width left the 292px grid column empty
// and collapsed the statement/workbench row to zero height.
const problemHome = { parent: problemPanel.parentElement, next: problemPanel.nextSibling };
let problemDrawer = null;
function syncProblemDrawer() {
  const wide = window.matchMedia('(min-width: 1200px)').matches;
  if (wide && problemDrawer) {
    const panel = problemDrawer.panel;
    problemHome.parent.insertBefore(panel, problemHome.next);
    problemDrawer.destroy();
    problemDrawer = null;
  } else if (!wide && !problemDrawer) {
    problemDrawer = mountPanelDrawer({
      panel: problemPanel,
      trigger: '#problems-toggle',
      title: 'Problem library',
      eyebrow: 'PRACTICE · BROWSE',
      side: 'left',
      initialFocus: '#problem-search',
      onOpen: () => { browserPanel.open = true; }
    });
  }
}
syncProblemDrawer();
window.addEventListener('resize', syncProblemDrawer);
problemPanel?.addEventListener('click', event => {
  const item = event.target.closest('.problem-item');
  if (!item) return;
  if (state.query) rememberSearch(state.query);
  problemDrawer?.close({restoreFocus: false});
});

// Phase 1 collapsible UI: one tab owns the wide problem rail. The rail is a
// normal grid column, so collapsing it gives the canvas the space back without
// covering the page. The tab is the only handle: open it sits at the panel's
// top right; collapsed it becomes the slim left rail.
const problemRailWide = window.matchMedia('(min-width: 1200px)');
const problemRailTab = $('#problem-rail-tab');
const practiceBar=document.querySelector('.practice-status-strip');
practiceBar.prepend(problemRailTab);
document.body.append(practiceBar);
const insightToggle=document.createElement('button');
insightToggle.type='button';
insightToggle.className='practice-insight-toggle';
insightToggle.textContent='Insights';
insightToggle.setAttribute('aria-controls','practice-insights');
insightToggle.setAttribute('aria-expanded','false');
practiceBar.insertBefore(insightToggle,$('#practice-status-problem'));
function setInsights(open){
  document.body.classList.toggle('practice-insights-open',open);
  insightToggle.setAttribute('aria-expanded',String(open));
  insightToggle.title=open?'Collapse Code insights':'Open Code insights';
  try{localStorage.setItem('codefield.practice.insights',open?'1':'0');}catch{}
}
insightToggle.onclick=()=>setInsights(insightToggle.getAttribute('aria-expanded')!=='true');
try{setInsights(localStorage.getItem('codefield.practice.insights')==='1');}catch{}
const minimizeSearch=document.createElement('button');
minimizeSearch.type='button';
minimizeSearch.className='search-minimize';
minimizeSearch.title='Move Search to the bottom bar';
minimizeSearch.setAttribute('aria-label',minimizeSearch.title);
minimizeSearch.textContent='−';
minimizeSearch.onclick=()=>{setProblemRail(true, { pulse: true });problemRailTab.focus({preventScroll:true});};
browserPanel.querySelector('.problem-search-field').append(minimizeSearch);
const moreMenu=document.querySelector('.practice-more-menu');
const more=moreMenu.parentElement;
const moreButton=document.createElement('button');
moreButton.type='button';
moreButton.className='pill-button';
moreButton.textContent='More';
moreMenu.popover='auto';
moreButton.popoverTargetElement=moreMenu;
more.replaceWith(moreButton,moreMenu);
moreMenu.addEventListener('beforetoggle',event=>{
  if(event.newState!=='open')return;
  const rect=moreButton.getBoundingClientRect();
  moreMenu.style.top=Math.max(4,Math.min(innerHeight-116,rect.bottom+5))+'px';
  moreMenu.style.left=Math.max(4,Math.min(innerWidth-216,rect.left))+'px';
});
const problemRailList = $('#problem-list');
let problemRailScroll = 0;
let problemRailCallTimer = 0;
function storedRailCollapsed() {
  try { return localStorage.getItem(PROBLEM_RAIL_KEY) === '1'; } catch { return false; }
}
function saveRailCollapsed(collapsed) {
  try { localStorage.setItem(PROBLEM_RAIL_KEY, collapsed ? '1' : '0'); } catch {}
}
function railCollapsed() {
  return document.body.classList.contains('problem-rail-collapsed');
}
function setProblemRail(collapsed, { pulse = false, focusSearch = false, save = true } = {}) {
  const active = Boolean(collapsed && problemRailWide.matches);
  if (active && !railCollapsed()) problemRailScroll = problemRailList?.scrollTop || 0;
  document.body.classList.toggle('problem-rail-collapsed', active);
  document.body.classList.toggle('problem-rail-calling', Boolean(active && pulse));
  if (browserPanel) {
    browserPanel.inert = active;
    browserPanel.toggleAttribute('aria-hidden', active);
  }
  if (problemRailTab) {
    problemRailTab.setAttribute('aria-expanded', String(!active));
    problemRailTab.setAttribute('aria-label', active ? 'Open problem search' : 'Hide problem search');
    problemRailTab.title = active ? 'Open the problem search' : 'Collapse the problem search';
  }
  clearTimeout(problemRailCallTimer);
  if (active && pulse) {
    problemRailCallTimer = window.setTimeout(() => document.body.classList.remove('problem-rail-calling'), 4300);
  }
  if (!active) {
    if (problemRailList) problemRailList.scrollTop = problemRailScroll;
    if (focusSearch) {
      const input = $('#problem-search');
      input?.focus({ preventScroll: true });
      syncRecentSearches();
    }
  }
  if (save) saveRailCollapsed(active);
}
function syncProblemRail() {
  setProblemRail(storedRailCollapsed(), { pulse: false, focusSearch: false, save: false });
}
problemRailTab?.addEventListener('click', () => {
  if(!problemRailWide.matches){$('#problems-toggle').click();return;}
  const collapse = !railCollapsed();
  setProblemRail(collapse, { pulse: collapse, focusSearch: !collapse, save: true });
});
problemRailWide.addEventListener('change', syncProblemRail);
syncProblemRail();
$('#problems-toggle')?.addEventListener('click', event => {
  if (!problemRailWide.matches) return;
  event.preventDefault();
  if (railCollapsed()) setProblemRail(false, { focusSearch: true, save: true });
  else { $('#problem-search')?.focus(); $('#problem-search')?.select(); }
});
const tokenizers = languageTokenizers;
const snippetKeys = {javascript:'javascript', ruby:'ruby', python:'python', python3:'python3', rust:'rust', c:'c',cpp:'cpp', csharp:'csharp',java:'java',crystal:'crystal',go:'go'};
const draftKey = () => draftKeyFor({slug: state.problem?.slug || '', language: languageSelect.value, variant: state.variant});

function failedCaseLines(results = []) {
  return (Array.isArray(results) ? results : [])
    .filter(row => row && (row.passed === false || row.error))
    .map((row, index) => {
      const number = Number.isInteger(row.index) ? row.index + 1 : index + 1;
      const expected = row.expected === undefined ? 'unknown' : JSON.stringify(row.expected);
      const actual = row.error ? `error: ${row.error}` : JSON.stringify(row.actual);
      return `case ${number}: input ${row.input || '(none)'} · expected ${expected} · actual ${actual}`;
    });
}

function captureAttemptEvidence(results, passed, problem = state.problem, language = languageSelect.value) {
  if (problem) state.attempts = (state.attempts || 0) + 1;
  if (!problem || !Array.isArray(results) || !results.length) return;
  const failed = failedCaseLines(results);
  let storage = null;
  try { storage = window.localStorage; } catch {}
  const captured = captureTestOutcome(storage, {
    slug: problem.slug,
    title: problem.title,
    language,
    passed: Boolean(passed),
    failed,
    detail: failed[0] || ''
  });
  if (captured?.saved) window.dispatchEvent(new Event(RECALL_UPDATED_EVENT));
}

function showSolutionCompare({passed = false} = {}) {
  const host = $('#solution-compare');
  if (!host || !state.problem) return;
  const token = ++solutionCompareToken;
  host.hidden = false;
  host.setAttribute('role', 'dialog');
  host.setAttribute('aria-label', 'Compare valid approaches');
  const closeCompare = () => {
    host.hidden = true;
    document.querySelector('.practice-output-panel .results-head .sig-compare-open')?.focus({preventScroll: true});
  };
  const ensureClose = () => {
    let close = host.querySelector('.sig-compare-close');
    if (!close) {
      close = document.createElement('button');
      close.type = 'button';
      close.className = 'sig-compare-close';
      close.textContent = '×';
      close.setAttribute('aria-label', 'Close approach comparison');
      host.append(close);
    }
    close.onclick = closeCompare;
    return close;
  };
  if (host.dataset.sigCompareKey !== 'on') {
    host.dataset.sigCompareKey = 'on';
    host.addEventListener('keydown', event => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      closeCompare();
    });
  }
  if (!solutionCompare) {
    host.replaceChildren();
    const loading = document.createElement('p');
    loading.className = 'sc-empty';
    loading.setAttribute('role', 'status');
    loading.textContent = 'Loading approach comparison…';
    host.append(loading);
  }
  ensureClose().focus({preventScroll: true});
  const loadCompare = async () => {
    if (solutionCompare) return solutionCompare;
    if (!solutionCompareLoad) {
      solutionCompareLoad = import('./solution-compare.js').catch(error => {
        solutionCompareLoad = null;
        throw error;
      });
    }
    const { mountSolutionCompare } = await solutionCompareLoad;
    if (token !== solutionCompareToken || host.hidden || !state.problem) return null;
    if (!solutionCompare) {
      solutionCompare = mountSolutionCompare(host, {
        onLoad: (code, name) => {
          if (!editor) return;
          editor.setValue(code);
          writeDraft(store, activeDraft?.key || draftKey(), {code, cursor: {start: 0, end: 0}, lastRun: null});
          saveStore();
          $('#draft-status').textContent = 'Approach loaded';
          $('#approach-name').value = String(name || 'Approach').slice(0, 80);
          queueTrace();
          toast('Approach loaded. Change an input and explain what its invariant protects.');
        }
      });
    }
    return solutionCompare;
  };
  loadCompare().then(compare => {
    if (!compare || token !== solutionCompareToken || host.hidden || !state.problem) return;
    const saved = store.solutions.filter(item =>
      item.slug === state.problem.slug && item.language === languageSelect.value && Boolean(item.variant) === Boolean(state.variant));
    compare.update({
      slug: state.problem.slug,
      language: languageSelect.value,
      currentCode: editor?.getValue() || '',
      referenceCode: solutionFor(state.problem),
      saved,
      passed
    });
    ensureClose().focus({preventScroll: true});
  }).catch(() => {
    if (token !== solutionCompareToken || host.hidden) return;
    host.replaceChildren();
    const error = document.createElement('p');
    error.className = 'sc-empty';
    error.setAttribute('role', 'status');
    error.textContent = 'Approach comparison could not load. Select Try again to retry.';
    const retry = document.createElement('button');
    retry.type = 'button';
    retry.className = 'pill-button';
    retry.textContent = 'Try again';
    retry.onclick = () => showSolutionCompare({passed});
    host.append(error, retry);
    ensureClose().focus({preventScroll: true});
  });
}
window.addEventListener('codefield:compare-approaches', () => showSolutionCompare());

function hideSolutionCompare() {
  solutionCompareToken += 1;
  solutionCompare?.destroy();
  solutionCompare = null;
  const host = $('#solution-compare');
  if (host) {
    host.hidden = true;
    host.replaceChildren();
  }
}
const workspaceProblem = () => ({
  slug: state.problem?.slug,
  title: state.problem?.title,
  number: state.problem?.number ?? state.problem?.questionFrontendId ?? null,
  difficulty: state.problem?.difficulty || '',
  variant: Boolean(state.variant)
});
let activeDraft = null;
let draftUiCleanup = null;
function draftRange() {
  if (!editor) return {start: 0, end: 0};
  const range = editor.getSelectionRange?.();
  if (range && Number.isFinite(range.start)) return {start: range.start, end: Number.isFinite(range.end) ? range.end : range.start};
  const input = document.querySelector('#practice-editor textarea');
  return input ? {start: input.selectionStart || 0, end: input.selectionEnd || 0} : {start: 0, end: 0};
}
function saveActiveDraft({mirror = false} = {}) {
  if (!activeDraft || !editor) return null;
  const code = editor.getValue();
  const saved = writeDraft(store, activeDraft.key, {code, cursor: draftRange()});
  if (mirror) mirrorDraft(activeDraft.language, code, activeDraft.problem);
  return saved;
}
function saveDraftRun(key, code, run) {
  if (!key || !state.problem) return;
  const existing = readDraft(store, key);
  if (existing && existing.code && existing.code !== code) return;
  writeDraft(store, key, {code, cursor: existing?.cursor || draftRange(), lastRun: run});
  saveStore();
}
function rememberDraftRun({key, language, code, report = {}, results = [], ok = false, status = '', passed = 0, total = 0, revision = ''}) {
  saveDraftRun(key, code, {
    at: new Date().toISOString(),
    revision: revision || sourceRevision(code),
    language,
    ok,
    status,
    passed,
    total,
    report: {
      ok,
      loadError: report.loadError || '',
      stderr: report.stderr || '',
      diagnostics: Array.isArray(report.diagnostics) ? report.diagnostics : [],
      errorInfo: report.errorInfo || null,
      language
    },
    results
  });
}
function externalAcceptanceFor(problem = state.problem) {
  if (!problem?.slug) return null;
  const recorded = problem.externalAcceptance;
  if (recorded && typeof recorded === 'object' && recorded.accepted === true && recorded.source) return recorded;
  try {
    const leetcode = JSON.parse(localStorage.getItem('codefield.leetcode.public.v1') || 'null');
    const recent = leetcode?.recent?.[problem.slug];
    if (recent && typeof recent === 'object') return {accepted: true, source: 'leetcode', title: recent.title || '', timestamp: recent.timestamp || ''};
  } catch {}
  return null;
}
function libraryCode(language, kind = 'draft') {
  try {
    const library = loadLibrary();
    const folder = findProblemFolder(library, state.problem?.slug, state.variant);
    if (!folder) return null;
    return childFile(library, folder.id, kind + '.' + extensionFor(language))?.code ?? null;
  } catch { return null; }
}
function mirrorDraft(language, code, problem = workspaceProblem()) {
  try {
    const library = loadLibrary();
    saveProblemDraft(library, problem, language, code);
    saveLibrary(library);
  } catch {}
}
function mirrorSolution(language, code, label) {
  try {
    const library = loadLibrary();
    saveProblemCode(library, workspaceProblem(), language, code, {kind:'solution', label: label || 'Practice solution', verified: state.lastVerifiedCode === code});
    saveLibrary(library);
  } catch {}
}
function recordLivePass(language,code) {
  celebration.show(state.problem.slug,language,state.variant?'variant':'original',code);
  state.lastVerifiedCode=code;
  const key=state.problem.slug+(state.variant?':harder':'');
  if(!store.attempts[key]?.passed){
    store.attempts[key]={...store.attempts[key],passed:true,at:new Date().toISOString()};
    saveStore();
  }
  creditPracticeSolve(localStorage,{slug:state.problem.slug,language,variant:state.variant,title:state.problem.title});
  renderVariantControl();
}
function renderVariantControl() {
  const next=document.querySelector('#trail-continue');
  if(next){
    const trail=new URLSearchParams(location.search).get('trail');
    next.hidden=!(trail && state.problem && store.attempts[state.problem.slug]?.passed);
    next.href='./problem-trails.html?'+new URLSearchParams({trail:trail||''})+'#programs';
  }
  const variant = state.problem && variants[state.problem.slug];
  $('#variant-start').hidden = !variant || state.variant || !store.attempts[state.problem.slug]?.passed;
  $('#variant-exit').hidden = !state.variant;
  $('#variant-description').hidden = !state.variant;
  if (state.variant) $('#variant-description').textContent = variant.title + ': ' + variant.description;
}
function switchVariant(enabled) {
  if (!state.problem || (enabled && !variants[state.problem.slug])) return;
  cancelTrace(); state.runToken++; manualAbort?.abort(); manualAbort=null; runner.cancel('Variant changed.'); manualTraceRunner?.dispose(); manualTraceRunner=null; setPracticeRunBusy(false); practiceStage?.reset('Ready'); practiceScene?.clear('Run this version to wake the scene.', editor?.getValue() || '');
  flushPracticeDraft();
  state.variant = enabled;
  $('#playground-practice').href='./index.html?problem='+encodeURIComponent(state.problem.slug)+'&language='+encodeURIComponent(languageSelect.value)+(enabled?'&variant=harder':'');
  state.plan = testsFromProblem(state.problem);
  if (enabled) state.plan.tests = variants[state.problem.slug].tests.map(test=>({...test,known:true}));
  state.lastVerifiedCode = ''; state.lastRunRevision = '';
  state.hintIndex = 0;
  clearHintPanel();
  if (state.tab === 'hints') setTab('hints');
  setPracticeResultsState({busy:false,stale:false,banner:''});
  mountEditor(); renderVariantControl(); refreshApproaches();
  if (!hasPracticeResults()) $('#results').textContent = enabled ? 'Run the harder version’s test cases.' : 'Run examples to check the original problem.';
  if (!$('#test-status').textContent) $('#test-status').textContent = enabled ? 'Harder version · separate draft and progress' : 'Original problem';
  queueTrace();
}
$('#variant-start').onclick=()=>switchVariant(true);
$('#variant-exit').onclick=()=>switchVariant(false);
function starter(problem) {
  return problemStarter(problem,state.plan,languageSelect.value);
}
function renderProgress() {
  const solutions = store.solutions;
  const counts = {};
  for (const item of solutions) counts[item.language] = (counts[item.language] || 0) + 1;
  const problems = new Set(solutions.map(item => item.slug)).size;
  $('#progress-summary').textContent = problems + ' problems · ' + solutions.length + ' saved approaches';
  const colors = ['var(--cf-8ed9b7,#8ed9b7)','var(--cf-a993ff,#a993ff)','var(--cf-f3bc76,#f3bc76)','var(--cf-78acf7,#78acf7)','var(--cf-ed91ad,#ed91ad)','var(--cf-c5d779,#c5d779)'];
  let offset = 0;
  const segments = Object.entries(counts).map(([name,count],i) => {
    const start=offset; offset+=count/solutions.length*100;
    return colors[i%colors.length]+' '+start+'% '+offset+'%';
  });
  $('#progress-chart').style.background = segments.length ? 'conic-gradient('+segments.join(',')+')' : 'var(--cf-34434a,#34434a)';
  $('#progress-legend').textContent = Object.entries(counts).map(([name,count])=>name+' '+count).join('  ·  ') || 'Save your first approach to begin.';
}
function refreshApproaches() {
  const select=$('#saved-approaches');
  select.replaceChildren(new Option('Saved solutions',''));
  for(const item of store.solutions.filter(item=>item.slug===state.problem?.slug && item.language===languageSelect.value && !!item.variant===state.variant))
    select.add(new Option(item.name + (item.verified ? ' ✓' : ''),item.id));
}


const difficultyClass = difficulty => `chip--${String(difficulty).toLowerCase()}`;
const sourceLabel = source => source === 'snapshot' ? 'bundled catalog' : source === 'seed' ? 'built-in set' : source === 'original' ? 'original set' : source === 'sdk' ? 'SDK pack' : source === 'authored' ? 'my problems' : source === 'cache' ? 'cached copy' : 'imported live';

function toast(text) {
  let node = document.querySelector('.coach-toast');
  if (!node) {
    node = document.createElement('div');
    node.className = 'coach-toast';
    node.setAttribute('role', 'status');
    document.body.append(node);
  }
  node.textContent = text;
  node.classList.add('visible');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => node.classList.remove('visible'), 3200);
}

let tagOptionsPromise = null;
async function buildTagOptions() {
  if (tagOptionsPromise) return tagOptionsPromise;
  const select = $('#problem-tag');
  select.setAttribute('aria-busy', 'true');
  tagOptionsPromise = catalogIndex().then(questions => {
    const topics = new Map(questions.flatMap(item => item.tags.map(tag => [tag.slug, tag.name])));
    for (const [slug, label] of [...topics].sort((a,b) => compareText(a[1], b[1]))) {
      const option = document.createElement('option');
      option.value = slug;
      option.textContent = label;
      select.append(option);
    }
    if (state.tag) select.value = state.tag;
    select.removeAttribute('aria-busy');
  }).catch(error => {
    tagOptionsPromise = null;
    select.removeAttribute('aria-busy');
    throw error;
  });
  return tagOptionsPromise;
}

// The full LeetCode index is ~1.2 MB. Hydrate the topic filter only when it is
// opened, so opening Practice never parses the catalog just to fill a dropdown.
function lazyTagOptions() {
  const select = $('#problem-tag');
  const hydrate = () => buildTagOptions().catch(error => toast(error.message));
  select.addEventListener('pointerdown', hydrate, { once: true });
  select.addEventListener('focus', hydrate, { once: true });
  select.addEventListener('keydown', hydrate, { once: true });
}

let bookmarkCache = { raw: null, value: new Set() };
function bookmarkSlugs() {
  try {
    const raw = localStorage.getItem('codefield.trails.bookmarks') || '[]';
    if (raw === bookmarkCache.raw) return bookmarkCache.value;
    const value = new Set((JSON.parse(raw) || []).map(String));
    bookmarkCache = { raw, value };
    return value;
  } catch { return new Set(); }
}
function draftSlugs() {
  return new Set(Object.keys(store.drafts || {}).map(key => String(key).split(':')[0]));
}
// Sorted views are cached per immutable catalog array. Filtering a pre-sorted
// list gives the same order as sorting each filtered result, because the
// comparators are stable and independent of the active filters.
const sortedItemsCache = new WeakMap();
function sortedItems(items, sort) {
  if (sort !== 'number' && sort !== 'title' && sort !== 'acceptance') return items;
  let variants = sortedItemsCache.get(items);
  if (!variants) {
    variants = new Map();
    sortedItemsCache.set(items, variants);
  }
  let sorted = variants.get(sort);
  if (!sorted) {
    sorted = items.slice();
    if (sort === 'number') sorted.sort((a, b) => (Number(a.number) || 0) - (Number(b.number) || 0));
    else if (sort === 'title') sorted.sort((a, b) => compareText(a.title || '', b.title || ''));
    else sorted.sort((a, b) => (Number(b.acceptance) || 0) - (Number(a.acceptance) || 0));
    variants.set(sort, sorted);
  }
  return sorted;
}
function trackStopsFor(trackId) {
  const track = structuredPath(trackId);
  return track ? {[trackId]: track.steps.map(step => step.slug)} : {};
}
function filteredItems() {
  const wantsProgress = state.progress;
  const drafts = wantsProgress === 'draft' ? draftSlugs() : null;
  const bookmarks = wantsProgress === 'bookmarked' ? bookmarkSlugs() : null;
  const base = sortedItems(state.items, state.sort).filter(item => {
    if (state.scope === 'mine' && item.source !== 'authored') return false;
    if (state.scope === 'catalog' && item.source === 'authored') return false;
    if (state.free && item.paidOnly) return false;
    if (!wantsProgress) return true;
    const passed = Boolean(store.attempts?.[item.slug]?.passed);
    if (wantsProgress === 'unsolved') return !passed;
    if (wantsProgress === 'solved') return passed;
    if (wantsProgress === 'draft') return drafts.has(item.slug);
    if (wantsProgress === 'bookmarked') return bookmarks.has(item.slug);
    return true;
  });
  if (!state.language && !state.track) return base;
  return filterPracticeProblems({
    items: base,
    language: state.language,
    track: state.track,
    trackStops: trackStopsFor(state.track),
    attempts: store.attempts
  }).items;
}
function visibleItems() {
  const items = filteredItems();
  return state.catalogMode ? items.slice(0, state.limit || 60) : items;
}
const clientFiltersActive = () => Boolean(state.language || state.track || state.progress || state.free || state.sort !== 'match');
function activeFilterCount() {
  return [state.query, state.difficulty, state.tag, state.language, state.track, state.progress, state.scope !== 'all', state.free, state.sort !== 'match'].filter(Boolean).length;
}
function updateSearchChrome() {
  const input = $('#problem-search');
  const hasQuery = Boolean(input?.value.trim());
  $('#problem-search-clear').hidden = !hasQuery;
  const key = document.querySelector('.problem-search-key');
  if (key) key.hidden = hasQuery;
  const active = activeFilterCount();
  $('#problem-filter-state').textContent = active ? `${active} filter${active === 1 ? '' : 's'}` : 'All problems';
  $('#problem-clear').hidden = !active;
}
function updateProblemCount() {
  const all = filteredItems();
  const visible = state.catalogMode ? all.slice(0, state.limit || 60) : all;
  if (state.catalogMode) {
    state.total = all.length;
    $('#problem-count').textContent = `${visible.length.toLocaleString()} shown · ${all.length.toLocaleString()} matching`;
  } else {
    $('#problem-count').textContent = `${state.total.toLocaleString()} ${state.total === 1 ? 'problem' : 'problems'} · ${sourceLabel(state.source)}`;
  }
  return visible;
}
function clearProblemFilters() {
  state.query = ''; state.difficulty = ''; state.tag = ''; state.language = ''; state.track = ''; state.progress = ''; state.sort = 'match'; state.scope = 'all'; state.free = false;
  $('#problem-search').value = '';
  $('#problem-tag').value = '';
  $('#problem-language').value = '';
  $('#problem-track').value = '';
  $('#problem-progress').value = '';
  $('#problem-sort').value = 'match';
  $('#problem-source').value = 'all';
  $('#problem-free').checked = false;
  for (const button of document.querySelectorAll('.difficulty-tabs button')) {
    button.setAttribute('aria-pressed', String(!button.dataset.difficulty));
  }
  updateSearchChrome();
  loadProblems();
}

async function loadCatalogProblems() {
  const token = ++listToken;
  state.loading = true;
  listController?.abort();
  listController = new AbortController();
  if (!state.items.length) {
    renderStatus($('#problem-list'), {
      state: 'loading',
      surface: 'problems-v2.html',
      surfaceName: 'Practice',
      cause: 'Checking the full catalog.',
      handlers: {wait: () => ({ok: true, keptInput: true})}
    });
  }
  $('#problem-more').disabled = true;
  try {
    const catalog = await catalogIndex();
    if (token !== listToken) return;
    const questions = state.scope === 'catalog' ? catalog : state.scope === 'mine' ? authoredQuestions() : [...authoredQuestions(), ...catalog];
    const matched = filterCatalog(questions, {
      query: state.query,
      difficulty: state.difficulty,
      tag: state.tag,
      skip: 0,
      limit: questions.length
    }).questions;
    state.items = matched;
    state.total = matched.length;
    state.loaded = matched.length;
    state.source = state.scope === 'mine' ? 'authored' : 'snapshot';
    state.catalogMode = true;
    state.limit = 60;
    state.warning = '';
    state.warningKind = '';
    renderList();
    renderBanner();
    const visible = updateProblemCount();
    $('#problem-more').hidden = state.scope === 'mine' || state.limit >= state.total;
    if (!state.selected && (window.__initialSlug || visible[0])) openProblem(window.__initialSlug || visible[0].slug);
  } catch (error) {
    if (token !== listToken || error.name === 'AbortError') return;
    renderStatus($('#problem-list'), {
      state: 'failed',
      surface: 'problems-v2.html',
      surfaceName: 'Practice',
      cause: error.message || 'Could not read the catalog.',
      nextStep: 'Try again, or clear the loaded filters to return to live search. Your filters are kept.',
      handlers: {
        retry: () => {
          loadCatalogProblems();
          return {ok: true, keptInput: true};
        }
      }
    });
    $('#problem-count').textContent = 'Catalog unavailable';
  } finally {
    if (token === listToken) {
      if (!state.selected) revealPracticeBoot();
      state.loading = false;
      $('#problem-more').disabled = false;
    }
  }
}

function renderLocalSearch(catalog, token) {
  if (token !== listToken) return false;
  const local = localProblemSearch({
    catalog,
    authored: authoredQuestions(),
    scope: state.scope,
    query: state.query,
    difficulty: state.difficulty,
    tag: state.tag
  });
  state.items = local.questions || [];
  state.total = local.total || 0;
  state.loaded = state.scope === 'mine' ? state.items.length : state.items.filter(item => item.source !== 'authored').length;
  state.source = local.source;
  state.warning = '';
  state.warningKind = '';
  state.catalogMode = true;
  state.limit = 60;
  renderList();
  renderBanner();
  updateProblemCount();
  $('#problem-more').hidden = state.scope === 'mine' || state.limit >= state.total;
  return true;
}

async function loadProblems({ append = false, refresh = false } = {}) {
  if (append && state.scope === 'mine') return;
  if (!append && clientFiltersActive()) return loadCatalogProblems();
  state.catalogMode = false;
  const token = ++listToken;
  state.loading = true;
  listController?.abort();
  listController = new AbortController();
  const params = new URLSearchParams({ limit: '60', skip: String(append ? state.loaded : 0), source: state.scope });
  if (state.query) params.set('query', state.query);
  if (state.difficulty) params.set('difficulty', state.difficulty);
  if (state.tag) params.set('tag', state.tag);
  if (refresh) params.set('refresh', '1');
  const localFirst = shouldRenderLocalSearch(state.query, append);
  let localShown = false;
  let remoteSettled = false;
  if (localFirst) {
    // Paint bundled matches while the live request is in flight. The remote
    // response replaces this list when it arrives; a failed request leaves
    // these matches in place instead of blanking the rail.
    catalogIndex().then(catalog => {
      if (remoteSettled || token !== listToken) return;
      if (renderLocalSearch(catalog, token)) localShown = true;
    }).catch(() => {});
  } else if (!append) {
    renderStatus($('#problem-list'), {
      state: 'loading',
      surface: 'problems-v2.html',
      surfaceName: 'Practice',
      cause: 'LeetCode answers may take a second.',
      handlers: {wait: () => ({ok: true, keptInput: true})}
    });
  }
  $('#problem-more').disabled = true;
  try {
    const data = await practiceData('problems', params, listController.signal);
    remoteSettled = true;
    if (token !== listToken) return;
    const items = data.questions || [];
    state.items = append ? [...state.items, ...items] : items;
    state.catalogMode = false;
    // My problems have no server page. Catalog pages count only server items so
    // the next `skip` does not jump over one problem when authored rows are first.
    const serverItems = items.filter(item => item.source !== 'authored').length;
    state.loaded = state.scope === 'mine' ? state.items.length : (append ? state.loaded + serverItems : serverItems);
    state.total = data.total || 0;
    state.source = data.source || '';
    state.warning = data.warning || '';
    state.warningKind = state.warning ? 'remote' : '';
    if (!state.warning && data.source === 'snapshot' && state.scope !== 'mine') {
      state.warning = 'The workspace server could not be reached; showing the bundled catalog.';
      state.warningKind = 'local';
    }
    renderList();
    renderBanner();
    const visible = updateProblemCount();
    $('#problem-more').hidden = state.loaded >= state.total;
    if (!state.selected && (window.__initialSlug || visible[0])) openProblem(window.__initialSlug || visible[0].slug);
  } catch (error) {
    remoteSettled = true;
    if (token !== listToken || error.name === 'AbortError') return;
    if (append) {
      toast(`Could not load more problems: ${error.message}`);
      $('#problem-more').hidden = state.loaded >= state.total;
      return;
    }
    if (localShown) {
      state.warning = 'The workspace server could not be reached; showing the bundled catalog.';
      state.warningKind = 'local';
      renderBanner();
      return;
    }
    if (localFirst) {
      try {
        const catalog = await catalogIndex();
        if (token !== listToken) return;
        if (renderLocalSearch(catalog, token)) {
          state.warning = 'The workspace server could not be reached; showing the bundled catalog.';
          state.warningKind = 'local';
          renderBanner();
          return;
        }
      } catch {}
    }
    const offline = (typeof navigator !== 'undefined' && navigator.onLine === false) || /failed to fetch|networkerror|load failed/i.test(`${error.name} ${error.message}`);
    renderStatus($('#problem-list'), {
      state: offline ? 'offline' : 'failed',
      surface: 'problems-v2.html',
      surfaceName: 'Practice',
      cause: error.message || 'Could not load problems.',
      nextStep: 'Check the connection or workspace server, then try again. Your search stays in place.',
      handlers: {
        retry: () => {
          loadProblems();
          return {ok: true, keptInput: true};
        }
      }
    });
    $('#problem-count').textContent = offline ? 'Offline' : 'Problems unavailable';
  } finally {
    if (token === listToken) {
      if (!state.selected) revealPracticeBoot();
      state.loading = false;
      $('#problem-more').disabled = false;
    }
  }
}

function escapeRegExp(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
const highlightCache = createBoundedCache(32);
function highlightedTitle(value, query) {
  const text = String(value || '');
  const clean = String(query || '').trim();
  if (!clean || /^#?\d+$/.test(clean) || /leetcode\.com/i.test(clean)) return document.createTextNode(text);
  let pattern = highlightCache.get(clean);
  if (pattern === undefined) {
    const terms = [...new Set(clean.split(/[^A-Za-z0-9#]+/).map(term => term.replace(/^#/, '')).filter(term => term.length > 1))].slice(0, 4);
    pattern = highlightCache.set(clean, terms.length ? new RegExp(`(${terms.map(escapeRegExp).join('|')})`, 'gi') : null);
  }
  if (!pattern) return document.createTextNode(text);
  const fragment = document.createDocumentFragment();
  let last = 0;
  for (const match of text.matchAll(pattern)) {
    if (match.index > last) fragment.append(text.slice(last, match.index));
    const mark = document.createElement('mark');
    mark.textContent = match[0];
    fragment.append(mark);
    last = match.index + match[0].length;
  }
  if (!last) return document.createTextNode(text);
  if (last < text.length) fragment.append(text.slice(last));
  return fragment;
}
function renderList() {
  const list = $('#problem-list');
  list.replaceChildren();
  const items = visibleItems();
  if (!items.length) {
    if (state.scope === 'mine') {
      renderStatus(list, {
        state: 'empty',
        surface: 'problems-v2.html',
        surfaceName: 'Practice',
        cause: 'No saved problems yet.',
        nextStep: 'Create a JavaScript problem in Problem Maker, then return here to practice it.',
        action: {id: 'open', label: 'Create a problem', href: './problem-maker.html'}
      });
      return;
    }
    renderStatus(list, {
      state: 'no-results',
      surface: 'problems-v2.html',
      surfaceName: 'Practice',
      cause: clientFiltersActive()
        ? 'No problem in the catalog matches these filters.'
        : 'No problem matches this search.',
      nextStep: 'Edit the search or clear a filter. Your current search stays in the field.',
      handlers: {
        'edit-query': () => {
          const input = $('#problem-search');
          input?.focus();
          input?.select?.();
          return {ok: true, keptInput: true};
        }
      }
    });
    return;
  }
  for (const item of items) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'problem-item';
    button.setAttribute('aria-current', String(item.slug === state.selected));
    const number = document.createElement('span');
    number.className = 'num';
    number.textContent = item.number ?? '·';
    const title = document.createElement('strong');
    title.append(highlightedTitle(item.title, state.query));
    const meta = document.createElement('span');
    meta.className = 'meta';
    const dot = document.createElement('i');
    dot.className = `dot ${item.difficulty}`;
    const difficulty = document.createElement('span');
    difficulty.textContent = item.difficulty;
    meta.append(dot, difficulty);
    if (item.acceptance != null) {
      const acceptance = document.createElement('span');
      acceptance.textContent = `${item.acceptance}% accepted`;
      meta.append(acceptance);
    }
    if (item.paidOnly) {
      const paid = document.createElement('span');
      paid.textContent = 'premium';
      meta.append(paid);
    }
    if (item.source === 'authored') {
      const mine = document.createElement('span');
      mine.textContent = 'my problem';
      meta.append(mine);
    }
    button.append(number, title, meta);
    button.onclick = () => { openProblem(item.slug); };
    list.append(button);
  }
}

function renderBanner() {
  const banner = $('#source-banner');
  if (state.warning) {
    banner.hidden = false;
    const prefix = state.warningKind === 'local'
      ? ''
      : state.source === 'seed'
        ? 'LeetCode could not be reached, so the built-in set is shown. '
        : state.source === 'snapshot'
          ? 'LeetCode could not be reached; showing the bundled catalog. '
          : state.source === 'cache'
            ? 'Showing a cached copy because LeetCode could not be reached. '
            : 'Showing the last available problems. ';
    renderStatus(banner, {
      state: state.warningKind === 'local' ? 'offline' : 'failed',
      surface: 'problems-v2.html',
      surfaceName: 'Practice',
      cause: `${prefix}${state.warning}`,
      nextStep: 'Use the bundled problems while offline, or retry when the connection returns. Your search stays in place.',
      action: {id: 'retry', label: 'Retry import'},
      handlers: {
        retry: () => {
          loadProblems({refresh: true});
          return {ok: true, keptInput: true};
        }
      }
    });
  } else {
    banner.hidden = true;
  }
}

let practiceBootReady = false;
function revealPracticeBoot() {
  // The shell is visible from first paint. Keep the ready signal for tests and
  // performance marks, but never gate the page on a class or a timer.
  if (practiceBootReady) return;
  practiceBootReady = true;
  window.__cfReady?.();
}

async function openProblem(slug, preloaded = null) {
  // On a phone the problem browser is a modal dialog. Choosing a problem used
  // to update the page behind it and leave the list on top, so nothing looked
  // selected. Close the modal so the chosen problem is visible.
  const browser = document.querySelector('.space-drawer[open]');
  if (browser?.dataset.modal === 'true') browser.querySelector('.space-drawer-close')?.click();
  if (!slug || (slug === state.selected && state.problem)) return;
  if(state.selected && state.selected!==slug){const url=new URL(location.href);url.searchParams.delete('variant');history.replaceState(null,'',url);}
  if (sprintDeadline && sprintSlug !== slug) { clearInterval(sprintTimer); sprintTimer=0; sprintDeadline=0; saveSprint(); $('#sprint-status').textContent='Timer stopped after changing problems.'; }
  flushPracticeDraft();
  cancelTrace();
  $('#voice-practice').href='./voice.html?problem='+encodeURIComponent(slug)+'&language='+encodeURIComponent(languageSelect.value);
  $('#playground-practice').href='./index.html?problem='+encodeURIComponent(slug)+'&language='+encodeURIComponent(languageSelect.value);
  state.variant = false;
  $('#variant-start').hidden = true; $('#variant-exit').hidden = true; $('#variant-description').hidden = true;
  try { const visited=JSON.parse(localStorage.getItem('codefield.practice.visited.v1')||'{}'); visited[slug]=new Date().toISOString(); localStorage.setItem('codefield.practice.visited.v1',JSON.stringify(visited)); } catch {}
  state.selected = slug;
  state.problem = null;
  state.plan = null;
  manualAbort?.abort(); manualAbort = null;
  runner.cancel('Problem changed.');
  manualTraceRunner?.dispose(); manualTraceRunner = null;
  state.runToken++;
  setPracticeRunBusy(false);
  $('#test-run').disabled = false;
  $('#test-status').textContent = '';
  practiceStage?.reset('Ready');
  practiceScene?.clear('Run this problem to wake the scene.', editor?.getValue() || '');
  state.lastReport = '';
  state.lastVerifiedCode = ''; state.lastRunRevision = '';
  state.hintIndex = 0;
  state.attempts = 0;
  state.tab = 'description';
  const params = new URLSearchParams(location.search);
  params.set('p', slug);
  history.replaceState(null, '', '?' + params);
  renderList();
  problemController?.abort();
  problemController = new AbortController();
  $('#practice-empty').hidden = true;
  syncPracticeStatus('loading');
  showStage('learn');
  $('#briefing-title').textContent = 'Preparing the lesson…';
  $('#briefing-idea').textContent = '';
  $('#briefing-meta').replaceChildren();
  $('#briefing-task-text').textContent = '';
  $('#briefing-example').hidden = true;
  $('#briefing-example').replaceChildren();
  $('#briefing-steps').replaceChildren();
  $('#briefing-pitfalls').replaceChildren();
  $('#briefing-walk').replaceChildren();
  $('#briefing-quiz').replaceChildren();
  $('#briefing-lesson-body').replaceChildren();
  $('#briefing-template').textContent = '';
  $('#briefing-complexity').textContent = '';
  $('#briefing-worked-prompt').textContent = '';
  $('#briefing-result').textContent = '';
  $('#problem-title').textContent = 'Loading…';
  $('#problem-meta').replaceChildren();
  $('#statement-body').innerHTML = '<p class="muted">Fetching the statement and published examples…</p>';
  $('#statement-note').textContent = '';
  const problemBanner = $('#problem-banner');
  if (problemBanner) { problemBanner.hidden = true; problemBanner.replaceChildren(); }
  setPracticeResultsState({busy:false,stale:false,banner:''});
  $('#results').innerHTML = '<div class="results-empty">Run the examples to see each case.</div>';
  clearHintPanel();
  $('#reveal-box').hidden = true;
  hideSolutionCompare();
  $('#problem-link').hidden = true;
  try {
    if (preloaded) {
      state.problem = preloaded;
      selectProblemLanguage(preloaded);
      rememberProblem();
      syncPracticeWorkspaceLocation();
      state.plan = testsFromProblem(preloaded);
      renderProblem();
      syncPracticeStatus('idle');
      mountEditor();
      renderVariantControl();
      if(new URLSearchParams(location.search).get('variant')==='harder')switchVariant(true);
      renderBriefing(preloaded);
      showStage((new URLSearchParams(location.search).get('mode') === 'problem' || (window.__resumeSlug === state.problem.slug && window.__resumeStage === 'code')) ? 'code' : 'learn');
      revealPracticeBoot();
      refreshApproaches();
      return;
    }
    const data = await practiceData('problem', {slug}, problemController.signal);
    if (state.selected !== slug) return;
    state.problem = data;
    selectProblemLanguage(data);
    rememberProblem();
    syncPracticeWorkspaceLocation();
    state.plan = testsFromProblem(data);
    renderProblem();
    syncPracticeStatus('idle');
    mountEditor();
    renderVariantControl();
    if(new URLSearchParams(location.search).get('variant')==='harder')switchVariant(true);
    renderBriefing(data);
    showStage(new URLSearchParams(location.search).get('mode') === 'problem' ? 'code' : 'learn');
    revealPracticeBoot();
    refreshApproaches();
  } catch (error) {
    if (error.name === 'AbortError') return;
    $('#briefing-title').textContent = 'Could not load this problem';
    $('#briefing-idea').textContent = error.message;
    $('#problem-title').textContent = 'Could not load this problem';
    const offline = (typeof navigator !== 'undefined' && navigator.onLine === false) || /failed to fetch|networkerror|load failed/i.test(`${error.name} ${error.message}`);
    renderStatus($('#statement-body'), {
      state: offline ? 'offline' : 'failed',
      surface: 'problems-v2.html',
      surfaceName: 'Practice',
      cause: error.message || 'Could not load this problem.',
      nextStep: 'Try again to load the problem. Your current code and drafts stay in place.',
      handlers: {
        retry: () => {
          openProblem(slug);
          return {ok: true, keptInput: true};
        }
      }
    });
    syncPracticeStatus('error');
    revealPracticeBoot();
    toast(error.message, true);
  }
}

let practiceTabPinned = false;
function setPracticeTab(tab, focus = false) {
  if (!['study', 'code'].includes(tab)) return;
  document.body.dataset.practiceTab = tab;
  for (const button of document.querySelectorAll('[data-practice-tab]')) {
    const active = button.dataset.practiceTab === tab;
    button.setAttribute('aria-selected', String(active));
    button.tabIndex = active ? 0 : -1;
  }
  if (focus && tab === 'code') setTimeout(() => editor?.focus(), 80);
}
for (const button of document.querySelectorAll('[data-practice-tab]')) {
  button.addEventListener('click', () => {
    practiceTabPinned = true;
    setPracticeTab(button.dataset.practiceTab, true);
  });
}
setPracticeTab('code');

function showStage(stage, focus = false) {
  // A Start tap can land before the problem request resolves. Without this the
  // briefing closes onto a code stage that has nothing to show.
  const learning = stage === 'learn' || !state.problem;
  if (state.problem) rememberProblem(stage);
  $('#briefing').hidden = !learning;
  $('#problem-grid').hidden = learning;
  // The wide grid can be 80px taller than its flex row. The route bundles set
  // overflow:hidden with !important, so the only reliable fix at this layer is
  // an inline important value; otherwise the last statement lines are
  // unreachable. The grid only shows a scrollbar when it actually overflows.
  $('#problem-grid').style.setProperty('overflow-y', 'auto', 'important');
  document.body.classList.toggle('practice-problem-open', !learning && Boolean(state.problem));
  const phone = window.matchMedia('(max-width: 760px), (max-width: 950px) and (max-height: 480px)').matches;
  if (learning && phone) {
    // The briefing is the Study pane. Keep the visible tab in step with it.
    setPracticeTab('study', focus);
  } else if (!learning && state.problem) {
    // On a phone the statement opens first. Once the reader chooses Code,
    // keep that choice while moving between problems instead of snapping back
    // to Study on every open. Wider layouts open on the editor.
    // A mode=problem deep link is an explicit request for the editor on every
    // screen. Other phone links still open on Study so the learner reads first.
    if (stage === 'code') setPracticeTab('code', focus);
    else if (!practiceTabPinned) setPracticeTab(phone ? 'study' : 'code', focus);
    else setPracticeTab(document.body.dataset.practiceTab || (phone ? 'study' : 'code'), focus);
  }
  $('#briefing-back').hidden = learning;
  $('#quick-code').setAttribute('aria-pressed', String(!learning));
  $('#quick-learn').setAttribute('aria-pressed', String(learning));
  if (learning) cancelTrace();
  else queueTrace();
  if (focus && learning) $('#briefing').scrollIntoView({block:'start',behavior:'smooth'});
  if (focus && !learning) {
    window.scrollTo({top: 0, behavior: 'smooth'});
    setTimeout(() => editor?.focus(), 120);
  }
}

function renderBriefing(problem) {
  const { briefing } = briefingFor(problem.tags || []);
  const lesson = lessonMeta(briefing.lessonId);
  $('#briefing-title').textContent = briefing.title;
  $('#briefing-idea').textContent = briefing.idea;
  const meta = $('#briefing-meta');
  meta.replaceChildren();
  const pattern = document.createElement('span');
  pattern.className = 'chip chip--violet';
  pattern.textContent = 'Pattern: ' + briefing.title.replace(/:.+$/, '');
  meta.append(pattern);
  const difficulty = document.createElement('span');
  difficulty.className = `chip ${difficultyClass(problem.difficulty)}`;
  difficulty.textContent = problem.difficulty;
  meta.append(difficulty);
  if (lesson) {
    const lessonChip = document.createElement('span');
    lessonChip.className = 'chip';
    lessonChip.textContent = `${lesson.title} · ${lesson.minutes} min`;
    meta.append(lessonChip);
  }

  const task = textOf(problem.content || '').slice(0, 1400);
  $('#briefing-task-text').textContent = task || 'The statement is not available for this problem.';
  const example = $('#briefing-example');
  const first = (problem.examples || [])[0];
  if (first) {
    example.hidden = false;
    example.classList.add('briefing-example--visual');
    mountProblemVisual(example, problem, { limit: 1, compact: true });
  } else {
    example.hidden = true;
    example.replaceChildren();
  }

  for (const step of briefing.steps || []) {
    const item = document.createElement('li');
    item.textContent = step;
    $('#briefing-steps').append(item);
  }
  for (const trap of briefing.pitfalls || []) {
    const item = document.createElement('li');
    item.textContent = trap;
    $('#briefing-pitfalls').append(item);
  }
  $('#briefing-complexity').textContent = briefing.complexity || '';
  $('#briefing-template').textContent = briefing.template || '';
  $('#briefing-worked-prompt').textContent = briefing.worked?.prompt || '';
  for (const step of briefing.worked?.walk || []) {
    const item = document.createElement('li');
    item.textContent = step;
    $('#briefing-walk').append(item);
  }
  $('#briefing-result').textContent = briefing.worked?.result || '';

  const quiz = briefing.quiz;
  const quizHost = $('#briefing-quiz');
  quizHost.replaceChildren();
  if (quiz) {
    const card = document.createElement('div');
    card.className = 'quiz';
    const question = document.createElement('h4');
    question.textContent = quiz.question;
    const options = document.createElement('div');
    options.className = 'quiz-options';
    const explain = document.createElement('p');
    explain.className = 'quiz-explain';
    explain.hidden = true;
    const buttons = (quiz.options || []).map((label, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'quiz-option';
      const letter = document.createElement('b');
      letter.textContent = String.fromCharCode(65 + index);
      const text = document.createElement('span');
      text.textContent = label;
      button.append(letter, text);
      button.onclick = () => {
        for (const [position, other] of buttons.entries()) {
          other.disabled = true;
          if (position === quiz.answer) other.classList.add('correct');
          else if (position === index) other.classList.add('wrong');
        }
        explain.hidden = false;
        explain.textContent = `${index === quiz.answer ? 'Correct. ' : `Not quite — the answer is ${String.fromCharCode(65 + quiz.answer)}. `}${quiz.explain || ''}`;
      };
      return button;
    });
    options.append(...buttons);
    card.append(question, options, explain);
    quizHost.append(card);
  }

  const body = $('#briefing-lesson-body');
  body.replaceChildren();
  if (lesson) {
    const objectives = document.createElement('ul');
    objectives.className = 'objectives';
    for (const objective of lesson.objectives || []) {
      const item = document.createElement('li');
      item.textContent = objective;
      objectives.append(item);
    }
    body.append(objectives);
    for (const section of lesson.sections || []) {
      if (section.type === 'prose' || section.type === 'callout') {
        const node = document.createElement('div');
        node.className = section.type === 'prose' ? 'lesson-prose' : `lesson-callout lesson-callout--${section.tone || 'tip'}`;
        node.innerHTML = sanitizeHtml(section.html);
        body.append(node);
      } else if (section.type === 'code') {
        const figure = document.createElement('figure');
        figure.className = 'snippet';
        const bar = document.createElement('div');
        bar.className = 'snippet-bar';
        const label = document.createElement('strong');
        label.textContent = 'JavaScript';
        const run = document.createElement('button');
        run.type = 'button';
        run.className = 'pill-button';
        run.textContent = 'Run';
        bar.append(label, run);
        const pre = document.createElement('pre');
        const code = document.createElement('code');
        code.textContent = section.code;
        pre.append(code);
        const caption = document.createElement('figcaption');
        caption.className = 'snippet-caption';
        caption.textContent = section.caption || '';
        if (!section.caption) caption.hidden = true;
        const output = document.createElement('div');
        output.className = 'snippet-output';
        figure.append(bar, pre, caption, output);
        run.onclick = async () => {
          run.disabled = true;
          output.textContent = 'Running…';
          output.classList.remove('error');
          const result = await runOnce(section.code);
          output.textContent = result.ok ? (result.output || '(no output)') : `${result.error || 'The example failed.'}${result.output ? `\n${result.output}` : ''}`;
          output.classList.toggle('error', !result.ok);
          run.disabled = false;
        };
        body.append(figure);
      }
    }
    $('#briefing-lesson-summary').textContent = `${lesson.title} · ${lesson.minutes} min`;
    const link = $('#briefing-link');
    link.hidden = false;
    link.href = `./learn.html?lesson=${encodeURIComponent(lesson.id)}`;
  } else {
    const note = document.createElement('p');
    note.className = 'muted';
    note.textContent = 'A full lesson for this topic is not written yet. Use the plan and template above, then ask the coach.';
    body.append(note);
    $('#briefing-lesson-summary').textContent = 'Full lesson';
    $('#briefing-link').hidden = true;
  }
}

async function openAnyProblem(query = '') {
  const input = $('#problem-search');
  const text = String(query || input?.value || '').trim();
  if (!text) return;
  clearTimeout(window.__searchTimer);
  $('#problem-count').textContent = 'Opening…';
  try {
    const data = await practiceData('resolve', {q:text});
    const stub = {
      number: data.number,
      id: data.id,
      title: data.title,
      slug: data.slug,
      difficulty: data.difficulty,
      acceptance: null,
      tags: data.tags || [],
      paidOnly: data.paidOnly,
      source: data.source,
      userAuthored: data.userAuthored,
      language: data.language
    };
    state.items = [stub, ...state.items.filter(item => item.slug !== stub.slug)];
    state.selected = '';
    renderList();
    updateProblemCount();
    problemDrawer?.close({restoreFocus: false});
    await openProblem(stub.slug, data);
  } catch (error) {
    toast(error.message, true);
    $('#problem-count').textContent = 'Could not open that problem';
  }
}

function solutionFor(problem = state.problem, language = languageSelect.value) {
  const solutions = problem?.solutions || {};
  if (Object.keys(solutions).length) return solutions[language] || '';
  return problem?.solution || '';
}

function selectProblemLanguage(problem) {
  if (problem?.userAuthored) {
    const language = problem.language && tokenizers[problem.language] ? problem.language : 'javascript';
    languageSelect.value = language;
    return;
  }
  if (new URLSearchParams(location.search).get('language')) return;
  if (problem?.language && tokenizers[problem.language]) languageSelect.value = problem.language;
}
function syncProblemLanguageOptions(problem) {
  const authored = Boolean(problem?.userAuthored);
  const allowed = authored ? (problem.language && tokenizers[problem.language] ? problem.language : 'javascript') : '';
  for (const option of languageSelect.options) option.disabled = authored && option.value !== allowed;
}

function updateSolutionControls() {
  const available = Boolean(solutionFor().trim());
  const tab = document.querySelector('[data-tab="solution"]');
  if (tab) tab.hidden = !available;
  const reveal = $('#test-reveal');
  if (reveal) reveal.hidden = !available;
}

function escapeHtml(text) {
  return String(text).replace(/[&<>"]/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[character]));
}

function renderProblemBanner(problem) {
  const banner = $('#problem-banner');
  if (!banner) return;
  const degraded = problem?.source === 'snapshot';
  if (!degraded) { banner.hidden = true; banner.replaceChildren(); return; }
  banner.hidden = false;
  banner.replaceChildren();
  const text = document.createElement('span');
  text.textContent = 'Live statement unavailable. Open on LeetCode, or retry.';
  const retry = document.createElement('button');
  retry.type = 'button';
  retry.className = 'pill-button';
  retry.textContent = 'Retry import';
  retry.onclick = () => retryProblem(problem.slug);
  banner.append(text, retry);
  if (problem.url) {
    const link = document.createElement('a');
    link.className = 'pill-button';
    link.href = problem.url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = 'Open on LeetCode ↗';
    banner.append(link);
  }
}
function flushPracticeDraft() {
  if (!state.problem || !editor) return;
  clearTimeout(mountEditor.saveTimer);
  clearTimeout(mountEditor.cursorTimer);
  saveActiveDraft({mirror: true});
  saveStore();
}
async function retryProblem(slug) {
  if (!slug) return;
  flushPracticeDraft();
  state.selected = '';
  state.problem = null;
  state.plan = null;
  await openProblem(slug);
}

function renderProblem() {
  celebration.clear();
  progressV2?.update();
  const problem = state.problem;
  renderProblemBanner(problem);
  syncProblemLanguageOptions(problem);
  $('#problem-title').textContent = `${problem.number ? `${problem.number}. ` : ''}${problem.title}`;
  const meta = $('#problem-meta');
  meta.replaceChildren();
  const difficulty = document.createElement('span');
  difficulty.className = `chip ${difficultyClass(problem.difficulty)}`;
  difficulty.textContent = problem.difficulty;
  meta.append(difficulty);
  for (const tag of (problem.tags || []).slice(0, 5)) {
    const chip = document.createElement('span');
    chip.className = 'chip';
    chip.textContent = tag.name;
    meta.append(chip);
  }
  if(new URLSearchParams(location.search).get('original')==='1'){
    const back=document.createElement('a');back.className='chip chip--violet';back.href='./original-track.html?problem='+encodeURIComponent(problem.slug);back.textContent='← Original challenge guide';meta.append(back);
  }
  const trailId=new URLSearchParams(location.search).get('trail');
  if(trailId && location.pathname.endsWith('/problems-v2.html')){
    const back=document.createElement('a');
    back.className='chip chip--violet';
    back.href='./problem-trails.html?'+new URLSearchParams({trail:trailId})+'#programs';
    back.textContent='← Return to program';
    meta.append(back);
  }
  const searchParams=new URLSearchParams(location.search);
  const fromLesson=searchParams.get('fromLesson');
  if(fromLesson){
    const back=document.createElement('a');back.className='chip chip--violet';
    back.href='./learn.html?'+new URLSearchParams({lesson:fromLesson,language:languageSelect.value});
    back.textContent='← Back to the lesson';meta.append(back);
  }
  const pathId=searchParams.get('path');
  if(pathId){
    const back=document.createElement('a');back.className='chip chip--violet';
    back.href='./learning-paths.html?'+new URLSearchParams({path:pathId,language:languageSelect.value});
    back.textContent='← Back to path';meta.append(back);
  }
  const related = relatedLessons((problem.tags || []).map(tag => tag.slug)).slice(0, 2);
  for (const id of related) {
    const lesson = lessonMeta(id);
    if (!lesson) continue;
    const link = document.createElement('a');
    link.className = 'chip chip--violet';
    link.href = `./learn.html?lesson=${encodeURIComponent(id)}`;
    link.textContent = `Learn: ${lesson.title}`;
    meta.append(link);
  }
  if (problem.paidOnly) {
    const paid = document.createElement('span');
    paid.className = 'chip chip--hard';
    paid.textContent = 'Premium · statement unavailable';
    meta.append(paid);
  }
  const link = $('#problem-link');
  link.hidden = !problem.url;
  link.href = problem.url || '#';

  updateSolutionControls();
  document.querySelector('[data-tab="solution"]')?.setAttribute('aria-selected', 'false');

  const tests = state.plan?.tests?.length || 0;
  const runnable = tests > 0;
  setPracticeRunBusy(false);
  const runButton = $('#test-run');
  runButton.disabled = !runnable;
  runButton.textContent = runnable ? '▶  Run examples' : 'No runnable examples';
  if (!runnable) $('#test-status').textContent = 'No runnable examples. Open on LeetCode or retry the import.';
  const note = $('#statement-note');
  const authoredLanguage = problem.language === 'javascript' || !problem.language ? 'JavaScript' : problem.language;
  if (problem.userAuthored) {
    note.textContent = tests
      ? `${tests} example${tests === 1 ? '' : 's'} can be run here. Created in this browser for ${authoredLanguage}.`
      : `Created in this browser for ${authoredLanguage}. No runnable examples are saved for this problem.`;
  } else if (problem.source === 'original') {
    note.textContent = tests
      ? `${tests} example${tests === 1 ? '' : 's'} can be run here. Built-in original challenge.`
      : 'Built-in original challenge. No runnable examples were saved.';
  } else if (problem.source === 'sdk') {
    note.textContent = tests
      ? `${tests} example${tests === 1 ? '' : 's'} can be run here. Authored with the Codefield Content SDK.`
      : 'No runnable examples were authored for this problem.';
  } else {
    note.textContent = tests
      ? `${tests} published example${tests === 1 ? '' : 's'} can be run here. LeetCode's hidden tests are not included.`
      : 'No runnable examples were published for this problem.';
    if (problem.source === 'seed') note.textContent += ' Built-in problem, saved with this workspace.';
    else if (problem.source === 'snapshot') note.textContent = problem.content;
    else note.textContent += ' Statement imported from LeetCode.';
  }
  if (state.plan?.note) note.textContent += ` ${state.plan.note}`;

  setTab('description');
  $('#draft-status').textContent = readDraft(store, draftKey()) ? 'Draft restored' : 'New draft';
}

function setTab(tab) {
  const problem = state.problem;
  if (!problem) return;
  state.tab = tab;
  for (const button of document.querySelectorAll('.statement-tabs button')) {
    button.setAttribute('aria-selected', String(button.dataset.tab === tab));
  }
  const body = $('#statement-body');
  body.innerHTML = '';
  if (tab === 'description') {
    const article = document.createElement('div');
    article.innerHTML = sanitizeHtml(problem.content || '<p>No statement was provided.</p>');
    body.append(article);
    const visual = document.createElement('div');
    visual.className = 'statement-visual';
    body.append(visual);
    // Every published example becomes a data view: the same care the code
    // surface gets, applied to the numbers the problem is actually about.
    if (!mountProblemVisual(visual, problem)) visual.remove();
    return;
  }
  if (tab === 'hints') {
    const stateHints = hintState(problem, state.hintIndex);
    const hints = stateHints.hints;
    if (!hints.length) {
      body.innerHTML = '<p class="muted">No hints were published for this problem. Ask the coach for a nudge that does not spoil it.</p>';
      return;
    }
    const wrap = document.createElement('div');
    wrap.className = 'hint-list';
    for (const hint of stateHints.visible) wrap.append(hintItem(hint));
    const actions = document.createElement('div');
    actions.className = 'hint-actions';
    actions.style.cssText = 'display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-top:10px';
    const reveal = document.createElement('button');
    reveal.type = 'button';
    reveal.className = 'pill-button hint-reveal';
    reveal.id = 'hint-reveal';
    if (stateHints.complete) {
      reveal.textContent = 'All hints shown';
      reveal.disabled = true;
    } else {
      reveal.textContent = `Show hint ${stateHints.nextIndex + 1} of ${hints.length}`;
      reveal.onclick = () => nextHint();
    }
    const progress = document.createElement('span');
    progress.className = 'hint-progress';
    progress.style.cssText = 'opacity:.75;font-size:12px';
    progress.textContent = `${stateHints.revealed} of ${hints.length} hints shown`;
    actions.append(reveal, progress);
    body.append(wrap, actions);
    return;
  }
  if (tab === 'solution') {
    const solution = solutionFor(problem);
    if (!solution.trim()) {
      body.innerHTML = '<p class="muted">LeetCode does not include a reference solution in its public problem data.</p>';
      return;
    }
    body.innerHTML = '<p class="muted">One reference solution. It is not the only valid one.</p>';
    const pre = document.createElement('pre');
    pre.textContent = solution;
    body.append(pre);
  }
}

function restoreDraftRun(draft) {
  const lastRun = draft?.lastRun;
  if (!lastRun || !Array.isArray(lastRun.results)) return false;
  if (!lastRun.results.length) {
    $('#results').innerHTML = '<div class="results-empty">' + escapeHtml(lastRun.ok ? 'Last run · program finished.' : 'Last run · failed.') + '</div>';
    state.lastRunRevision = lastRun.revision || sourceRevision(draft.code || editor?.getValue() || '');
    $('#test-status').textContent = lastRun.ok ? 'Last run · program finished' : 'Last run · failed';
    return true;
  }
  const currentRevision = sourceRevision(draft.code || editor?.getValue() || '');
  state.lastRunRevision = lastRun.revision || currentRevision;
  const report = {...(lastRun.report || {}), ok: lastRun.ok, language: lastRun.language || languageSelect.value};
  renderResults(report, lastRun.results);
  const stale = Boolean(lastRun.revision && lastRun.revision !== journalRevision());
  if (stale) setPracticeResultsState({busy:false,stale:true,banner:practiceStaleBanner({busy:false,hasOutput:true})});
  $('#test-status').textContent = stale ? 'Last run is stale · code changed' : (lastRun.ok ? 'Last run · all examples passed ✓' : 'Last run · review examples');
  return true;
}
function mountEditor() {
  observed.clear('Run examples to see values');
  draftUiCleanup?.();
  draftUiCleanup = null;
  clearTimeout(mountEditor.saveTimer);
  clearTimeout(mountEditor.cursorTimer);
  manualLifecycle.cancel();
  autoLifecycle.cancel();
  if (editor) editor.destroy();
  document.querySelector('.practice-exploration')?.remove();
  $('#practice-editor').replaceChildren();
  $('#practice-method-card').replaceChildren();
  const problem = state.problem;
  const draftLanguage = languageSelect.value;
  const draftProblem = workspaceProblem();
  const draftKeyValue = draftKeyFor({slug:problem.slug, language:draftLanguage, variant:Boolean(state.variant)});
  const restoredDraft = readDraft(store, draftKeyValue);
  activeDraft = {key:draftKeyValue, language:draftLanguage, problem:draftProblem};
  const bindings = Object.fromEntries((state.plan?.params || []).map(param => [param.name, typeForParam(param.type, languageSelect.value)]));
  const host = $('#practice-editor');
  const workbench = host.parentElement;
  const tools = document.createElement('details');
  tools.className = 'practice-exploration';
  tools.innerHTML = '<summary>Explore values, methods, and editor tools</summary>';
  function moveOptionalPanels() {
    const files = workbench.querySelector('.file-manager-trigger');
    if (files) solutionBar.querySelector('.actions').prepend(files);
    for (const item of host.querySelectorAll('.shared-editor-tools, .value-explorer')) tools.append(item);
    const actions = host.querySelector('.type-actions');
    if (actions) tools.append(actions);
    const insights = host.querySelector('.insights-panel');
    if (!insights) return;
    insights.id = 'practice-insights';
    if (!insights.querySelector('.collapse-insights')) {
      const close = document.createElement('button');
      close.className = 'collapse-insights';
      close.type = 'button';
      close.textContent = '−';
      close.title = 'Collapse Code insights';
      close.setAttribute('aria-label', close.title);
      close.onclick = () => { setInsights(false); insightToggle.focus({preventScroll:true}); };
      insights.querySelector('.insights-heading').append(close);
    }
    practiceBar.before(insights);
  }
  editor = createEditor('#practice-editor', {language:languageSelect.value,surface:'practice',ctrlEnter:'run',modelOpen:true,onOptionalMount:moveOptionalPanels,
    value: restoredDraft?.code ?? libraryCode(draftLanguage) ?? starter(problem),
    label: `${problem.title} solution editor`,
    tokenize: tokenizers[languageSelect.value],
    autoIndent: true,
    getBindings: () => bindings,
    onChange: value => {
      celebration.clear();
      editor?.clearErrorLine?.();
      $('#test-status').textContent=$('#trace-toggle').checked?'Checking…':'Edited';
      traceArmed=true;
      const wasBusy=$('#test-run').disabled;
      if(wasBusy){state.runToken++;manualAbort?.abort();manualAbort=null;runner.cancel('Draft changed.');manualTraceRunner?.dispose();manualTraceRunner=null;setPracticeRunBusy(false);}
      if($('#trace-toggle').checked&&!resultPanes.tests.hidden)showResultPane('output');
      if(hasPracticeResults()){
        setPracticeResultsState({busy:false,stale:true,banner:practiceStaleBanner({busy:false,hasOutput:true})});
        $('#test-status').textContent='STALE · Draft changed';
        practiceStage?.stale?.('Stale · draft changed');
      }else if(wasBusy){
        practiceStage?.stale?.('Stale · draft changed');
      }
      progressV2?.update({title:'Draft edited',next:$('#trace-toggle').checked?'Waiting for checks':'Run examples to check'});
      if (!state.problem) return;
      writeDraft(store, draftKeyValue, {code: value, cursor: draftRange()});
      queueTrace();
      clearTimeout(mountEditor.saveTimer);
      mountEditor.saveTimer = setTimeout(() => {
        if (activeDraft?.key !== draftKeyValue) return;
        saveStore();
        mirrorDraft(draftLanguage, value, draftProblem);
      }, 250);
      $('#draft-status').textContent = 'Draft saved';
    }
    });
  detachPracticeSelection();
  detachPracticeSelection = bindSelectionEvents(host, () => editor, selectionEmitter);
  selectionEmitter.reset();
  const cursorAbort = new AbortController();
  draftUiCleanup = () => cursorAbort.abort();
  const rememberCursor = () => {
    if (!state.problem || activeDraft?.key !== draftKeyValue) return;
    clearTimeout(mountEditor.cursorTimer);
    mountEditor.cursorTimer = setTimeout(() => {
      if (!editor || activeDraft?.key !== draftKeyValue) return;
      writeDraft(store, draftKeyValue, {code: editor.getValue(), cursor: draftRange()});
      saveStore();
    }, 200);
  };
  host.addEventListener('keyup', rememberCursor, {signal: cursorAbort.signal});
  host.addEventListener('mouseup', rememberCursor, {signal: cursorAbort.signal});
  host.addEventListener('focusout', rememberCursor, {signal: cursorAbort.signal});
  if (restoredDraft && (restoredDraft.cursor.start || restoredDraft.cursor.end)) {
    requestAnimationFrame(() => {
      if (editor && activeDraft?.key === draftKeyValue) editor.selectRange?.(restoredDraft.cursor.start, restoredDraft.cursor.end, {focus: false});
    });
  }
  // A short phone window can leave the editor host smaller than its own
  // chrome. Keep the overflow scrollable instead of clipping the code surface.
  document.querySelector('#practice-editor .code-editor')?.style.setProperty('overflow-y', 'auto', 'important');
  progressV2?.update();
  resultRail.querySelector(':scope > .method-peek')?.remove();
  const methods=host.querySelector('.method-peek');
  if(methods)resultRail.append(methods);
  solutionName.textContent = solutionFilename(languageSelect.value);
  // Keep the Files dialog in the workbench: moving a closed <details> ancestor
  // around a top-layer dialog makes it open with zero size.
  practiceDock.append(tools);
  $('#draft-status').textContent = restoredDraft
    ? ((restoredDraft.cursor.start || restoredDraft.cursor.end) ? 'Draft and cursor restored' : 'Draft restored')
    : 'New draft';
  if (restoreDraftRun(restoredDraft)) {
    // The restored run owns the results pane; do not overwrite it with an empty hint.
  } else {
    $('#results').innerHTML = '<div class="results-empty">Run the examples to see each case.</div>';
    setPracticeResultsState({busy:false,stale:false,banner:''});
    $('#test-status').textContent = draftLanguage === 'javascript' ? 'Run published examples' : 'Run as a program; add your own test calls';
  }
  publishBrainState({kind:'start',code:editor.getValue(),title:problem.title+' · prepare a solution',output:{statement:textOf(problem.content || '').slice(0,5000),examples:problem.examples || []},host:document.querySelector('.problem-head')});
}

function renderResults(report, results) {
  displayExampleProgress(results,report.loadError,'tests');

  const container = $('#results');
  setPracticeResultsState({busy:false,stale:false,banner:''});
  // The workspace can rebuild its hidden run stage after the result rail is
  // created. Reattach the live results node to the visible Tests pane so the
  // failure and its next move can never update off-screen.
  const testsPane = document.querySelector('.practice-output-panel');
  if (testsPane && container.parentElement !== testsPane) testsPane.append(container);
  container.replaceChildren();
  const resultLanguage = report.language || languageSelect.value;
  const failedRow = results.find(row => row.passed === false);
  const failedResult = {
    ...report,
    ok: false,
    language: resultLanguage,
    error: report.loadError || failedRow?.error || ''
  };
  const compilerFailure = compilerBaseline(failedResult, resultLanguage) !== null;
  const graded = results.filter(row => row && (row.passed === true || row.passed === false)).length;
  const selfChecks = results.filter(row => row && row.passed !== true && row.passed !== false
    && !(row.skipped === true || row.status === 'skipped')
    && !(row.error || row.exception === true || row.status === 'error' || row.status === 'exception')).length;
  const currentRevision = journalRevision();
  const score = scorePracticeRun({
    results,
    total: state.plan?.tests?.length ?? results.length,
    stale: Boolean(state.lastRunRevision && state.lastRunRevision !== currentRevision),
    sourceRevision: state.lastRunRevision,
    currentRevision
  });
  const passed = score.passed;
  const allKnownPass = !report.loadError && score.status === 'pass';
  const verdictState = practiceVerdictState(score, results, {loadError: Boolean(report.loadError)});
  const verdictLabelText = {error: 'ERROR', idle: 'NO TESTS', self: 'SELF-CHECK', pass: 'PASS', fail: 'REVIEW'}[verdictState];
  const head = document.createElement('div');
  head.className = 'results-head results-verdict';
  head.dataset.state = verdictState;
  const verdictLabel = document.createElement('span');
  verdictLabel.className = 'results-verdict-label';
  verdictLabel.textContent = verdictLabelText;
  const summary = document.createElement('strong');
  summary.textContent = score.denominator
    ? `${score.passed} / ${score.denominator} ${graded ? (state.variant ? 'variant cases pass' : 'published examples pass') : 'examples ran'}`
    : (report.loadError ? 'The run stopped before examples' : 'No examples were checked');
  head.dataset.score = score.status;
  head.dataset.nextAction = score.nextAction;
  head.append(verdictLabel, summary);
  if (selfChecks > 0) {
    const note = document.createElement('span');
    note.textContent = `${selfChecks} self-check`;
    head.append(note);
  }
  state.lastReport = JSON.stringify({error:report.loadError || '',diagnostics:Array.isArray(report.diagnostics)?report.diagnostics:[],results});
  publishBrainState({kind:report.loadError?'error':results.some(row=>row.passed===false)?'mismatch':allKnownPass?'success':'start',code:editor?.getValue() || '',output:{error:report.loadError || '',results},title:state.problem?.title || 'Practice examples',compilerFailure,host:container});
  container.append(head);
  if (!report.loadError && score.status !== 'pass' && score.nextAction) {
    const nextAction = document.createElement('p');
    nextAction.className = 'results-next-action';
    nextAction.textContent = score.nextAction;
    container.append(nextAction);
  }
  const explanation = successExplanation({
    score,
    tests: state.plan?.tests || [],
    external: externalAcceptanceFor(state.problem),
    problem: state.problem,
    variant: state.variant
  });
  if (allKnownPass) {
    const card = document.createElement('section');
    card.className = 'results-next-card';
    card.dataset.examplePass = 'true';
    card.dataset.externalAcceptance = String(explanation.externalAcceptance);
    card.setAttribute('aria-label', 'Next step after examples pass');
    const title = document.createElement('strong');
    title.textContent = explanation.externalAcceptance
      ? 'Examples passed · external acceptance recorded.'
      : state.variant ? 'Examples passed on this variant.' : 'Examples passed · external acceptance is separate.';
    const status = document.createElement('p');
    status.className = 'results-success-status';
    status.dataset.examplePass = String(explanation.examplePass);
    status.dataset.externalAcceptance = String(explanation.externalAcceptance);
    status.textContent = `Published examples: ${explanation.examplePass ? 'passed' : 'not passed'} · External acceptance: ${explanation.externalAcceptance ? `recorded (${explanation.externalSource})` : (explanation.link ? 'not recorded' : 'not available')}`;
    const note = document.createElement('p');
    note.className = 'results-success-remaining';
    note.textContent = explanation.remaining;
    const actions = document.createElement('div');
    actions.className = 'results-next-actions';
    if (explanation.link) {
      const challenge = document.createElement('a');
      challenge.className = 'pill-button results-challenge-link';
      challenge.href = explanation.link;
      challenge.textContent = explanation.linkLabel || 'Open the full challenge';
      if (/^https?:\/\//i.test(explanation.link)) {
        challenge.target = '_blank';
        challenge.rel = 'noopener noreferrer';
      }
      actions.append(challenge);
    }
    const next = document.createElement('button');
    next.type = 'button';
    next.className = 'run';
    next.dataset.nextProblem = '';
    next.textContent = 'Next unsolved problem →';
    next.title = 'Open the next unsolved problem (N)';
    next.onclick = () => openNextUnsolvedProblem();
    const back = document.createElement('button');
    back.type = 'button';
    back.className = 'pill-button';
    back.textContent = 'Back to problem list';
    back.onclick = backToProblemList;
    actions.append(next, back);
    if (variants[state.problem?.slug] && !state.variant) {
      const harder = document.createElement('button');
      harder.type = 'button';
      harder.className = 'pill-button';
      harder.textContent = 'Try a harder version';
      harder.onclick = () => $('#variant-start').click();
      actions.append(harder);
    }
    card.append(title, status, note, actions);
    container.append(card);
  }
  if (strictEnabled) renderStrictReview();
  setTimeout(() => syncPracticeStatus(), 0);
  editor?.clearErrorLine?.();
  if(failedResult.error || compilerFailure){
    showPracticeError(container,failedResult);
    showResultPane('tests');
    if(report.loadError)return;
  }
  if (!results.length) {
    container.innerHTML += '<div class="results-empty">This problem has no published examples to run.</div>';
    return;
  }
  const cases = document.createElement('details');
  cases.className = 'practice-cases';
  cases.open = !allKnownPass;
  const casesSummary = document.createElement('summary');
  casesSummary.textContent = 'Example details';
  cases.append(casesSummary);
  for (const result of [...results].sort((a,b)=>Number(a.passed!==false)-Number(b.passed!==false))) {
    const row = document.createElement('div');
    const status = result.passed === null ? 'self' : result.passed ? 'pass' : 'fail';
    row.className = `result-row ${status === 'pass' ? 'pass' : 'fail'}`;
    row.dataset.example=String((result.index??results.indexOf(result))+1);
    row.dataset.status=status;
    const badge = result.passed === true ? '✓' : result.passed === null ? '·' : '✕';
    const mismatch = result.passed === false && !result.error ? describeMismatch(result.expected, result.actual) : null;
    const expectedDisplay = mismatch && !mismatch.equal ? mismatch.expectedText : (JSON.stringify(result.expected) ?? 'undefined');
    const actualDisplay = mismatch && !mismatch.equal ? mismatch.actualText : (JSON.stringify(result.actual) ?? 'undefined');
    const lines = [
      `<div class="line"><span class="badge">${badge}</span><span class="label">case ${(result.index ?? results.indexOf(result)) + 1}</span><span class="value">${escapeHtml(result.input || '')}</span></div>`
    ];
    if (result.error && result.error!==failedResult.error) lines.push(`<div class="line"><span class="label">error</span><span class="value bad">${escapeHtml(result.error)}</span></div>`);
    if (Object.hasOwn(result, 'expected')) lines.push(`<div class="line"><span class="label">expected</span><span class="value">${escapeHtml(expectedDisplay)}</span></div>`);
    if (Object.hasOwn(result, 'actual')) lines.push(`<div class="line"><span class="label">actual</span><span class="value ${result.passed === false ? 'bad' : 'good'}">${escapeHtml(actualDisplay)}</span></div>`);
    if (mismatch && !mismatch.equal) {
      row.dataset.mismatchIndex = mismatch.index === null || mismatch.index === undefined ? '' : String(mismatch.index);
      row.dataset.mismatchPath = mismatch.path || '';
      lines.push(`<div class="line mismatch-line"><span class="label">first difference</span><span class="value bad">${escapeHtml(mismatch.message)}</span></div>`);
    }
    if (result.logs?.length) lines.push(`<div class="line"><span class="label">logs</span><span class="logs">${escapeHtml(result.logs.join('\n'))}</span></div>`);
    row.innerHTML = lines.join('');
    cases.append(row);
  }
  const footnote = document.createElement('div');
  footnote.className = 'results-empty';
  footnote.textContent = state.variant ? 'These are Codefield variant cases, not LeetCode submissions or a complexity check.' : 'These are the published examples, not LeetCode’s hidden judge. Passing here is evidence, not a verdict.';
  cases.append(footnote);
  attachCasePicker(cases);
  container.append(cases);
}

function backToProblemList() {
  if (problemDrawer) problemDrawer.open();
  else {
    browserPanel.open = true;
    setProblemRail(false, { focusSearch: true });
  }
  requestAnimationFrame(() => {
    const search = $('#problem-search');
    search?.focus();
    search?.select();
  });
}
async function findNextUnsolvedProblem() {
  const current = state.problem?.slug || state.selected;
  const params = new URLSearchParams(location.search);
  const pathId = params.get('path') || '';
  if (pathId && structuredPath(pathId)) {
    const step = nextPathStep(pathId, store.attempts);
    if (step?.slug && step.slug !== current && !store.attempts?.[step.slug]?.passed) return step.slug;
  }
  const trailId = params.get('trail') || '';
  if (trailId) {
    const program = programs.find(item => item.id === trailId);
    const stop = program?.stops.find(([slug]) => slug !== current && !store.attempts?.[slug]?.passed);
    if (stop) return stop[0];
  }
  try {
    const items = (state.items?.length ? state.items : []).map(item => ({slug: item.slug, id: item.slug, title: item.title, language: languageSelect?.value || ''}));
    const resolved = nextAction({
      state: readLearnerState(localStorage),
      surface: 'practice',
      context: {problemSlug: current, title: state.problem?.title || '', language: languageSelect?.value || ''},
      problems: items
    });
    const target = resolved.primary?.kind === 'problem' ? resolved.primary.targetId : '';
    if (target && target !== current && !store.attempts?.[target]?.passed) return target;
  } catch {}
  const fromItems = nextUnsolvedSlug({currentSlug: current, items: state.items, attempts: store.attempts});
  if (fromItems) return fromItems;
  try {
    const pool = state.scope === 'catalog' ? await catalogIndex() : state.scope === 'mine' ? authoredQuestions() : [...authoredQuestions(), ...(await catalogIndex())];
    const filtered = filterCatalog(pool, { query: state.query, difficulty: state.difficulty, tag: state.tag, skip: 0, limit: pool.length }).questions;
    return filtered.find(item => item.slug !== current && !store.attempts?.[item.slug]?.passed)?.slug ||
      pool.find(item => item.slug !== current && !store.attempts?.[item.slug]?.passed)?.slug || '';
  } catch { return ''; }
}
async function openNextUnsolvedProblem() {
  const slug = await findNextUnsolvedProblem();
  if (!slug) { toast('No unsolved problem is left in this list.'); return; }
  flushPracticeDraft();
  await openProblem(slug);
}
document.addEventListener('keydown', event => {
  const intent = keyboardCommand(event, {
    editable: Boolean(event.target.closest?.('input,textarea,select,[contenteditable="true"]')),
    resultsVisible: Boolean(document.querySelector('.results-next-card')),
    runAvailable: Boolean(state.problem && editor && $('#test-run') && !$('#test-run').disabled),
    canNext: Boolean(document.querySelector('.results-next-card [data-next-problem]'))
  });
  if (!intent) return;
  event.preventDefault();
  if (intent === 'next-problem') document.querySelector('.results-next-card [data-next-problem]')?.click();
  else if (intent === 'run-examples') $('#test-run')?.click();
});

async function runTests() {
  traceArmed=true;
  cancelTrace();
  const problem = state.problem;
  if (!problem || !editor) return;
  if (!state.plan?.tests?.length) {
    toast('This problem has no runnable examples. Open it on LeetCode or retry the import.', true);
    $('#test-status').textContent = 'No runnable examples';
    return;
  }
  const suspected = likelyLanguage(editor.getValue());
  if (suspected && suspected !== languageSelect.value) {
    progressV2?.update({state:'error',title:'Check language',next:'Select '+suspected+' above'});
    $('#test-status').textContent = 'This code looks like ' + (suspected === 'csharp' ? 'C#' : suspected) + ' · select that language above.';
    return;
  }
  if (languageSelect.value !== 'javascript') {
    const token = ++state.runToken;
    beginPracticeRun('manual');
    const language = languageSelect.value;
    const lifecycleId = manualLifecycle.start({language});
    const code = editor.getValue();
    const plan = state.plan || testsFromProblem(problem);
    const hasPrevious = hasPracticeResults();
    setPracticeResultsState({busy:true,stale:hasPrevious,banner:practiceStaleBanner({busy:true,hasOutput:hasPrevious})});
    progressV2?.update({state:'running',title:'Checking…',next:'Running examples'});
    setPracticeRunBusy(true);
    $('#test-status').textContent = 'Checking examples…';
    showResultPane('tests');
    practiceStage?.begin(practiceRunStatus({hasOutput:hasPrevious}));
    const runAbort = new AbortController(); manualAbort = runAbort;
    let checked;
    try {
      checked = await runExamples(language, code, plan, {signal: runAbort.signal});
      if (state.runToken !== token || state.problem !== problem || languageSelect.value !== language || editor.getValue() !== code) {
        if (state.runToken === token) practiceStage?.reset('Run cancelled');
        manualLifecycle.cancel(lifecycleId);
        dropPracticeRun('superseded');
        return;
      }
      if (checked) {
        state.lastRunRevision = sourceRevision(code);
        const score = scorePracticeRun({results: checked.results, total: plan.tests.length, stale: false, sourceRevision: state.lastRunRevision, currentRevision: journalRevision()});
        const passed = score.status === 'pass';
        renderLiveValues(checked.results);
        battle.report(checked.results,code);
        renderResults({ok:passed,loadError:checked.error,stderr:checked.stderr,diagnostics:checked.diagnostics,errorInfo:checked.errorInfo,officialRaw:checked.officialRaw,officialMapped:checked.officialMapped,official:checked.official,language}, checked.results);
        rememberDraftRun({key:draftKeyFor({slug:problem.slug,language,variant:Boolean(state.variant)}),language,code,report:{loadError:checked.error,stderr:checked.stderr,diagnostics:checked.diagnostics,errorInfo:checked.errorInfo},results:checked.results,ok:passed,status:score.status,passed:score.passed,total:score.denominator,revision:state.lastRunRevision});
        captureAttemptEvidence(checked.results, passed, problem, language);
        finishPracticeRun(passed?'settle':'error',passed?'All examples passed':'Review results');
        // Example verdicts stay in the output. `ok` reports execution success so
        // a wrong answer is not mistaken for a crash or compile failure.
        manualLifecycle.settle(withRunContract({ok:!checked.error,output:[...runOutputParts(checked),resultText(checked.results)].filter(Boolean).join('\n'),value:null,error:String(checked.error||'')},{language,sourceText:code}),{id:lifecycleId});
        showFullOutput('Manual run · '+language,[...runOutputParts(checked),resultText(checked.results)]);
        if (passed) { celebration.show(problem.slug,language,state.variant?'variant':'original',code); state.lastVerifiedCode = code; const key=problem.slug+(state.variant?':harder':''); store.attempts[key] = {...store.attempts[key], passed:true, at:new Date().toISOString()}; saveStore(); creditPracticeSolve(localStorage,{slug:problem.slug,language,variant:state.variant,title:problem.title}); renderVariantControl(); if(!state.variant) sprintSolved(); }
        $('#test-status').textContent = passed ? 'All examples passed ✓' : checked.error ? 'Execution failed' : score.nextAction;
        practiceStage?.settle(passed ? 'pass' : 'fail', completionAnnouncement({surface:'practice',ok:!checked.error,error:String(checked.error||''),passed:checked.results.filter(row=>row.passed===true).length,total:plan.tests.length}));
        // Keep the comparison visible after the run, or
        // a phone user sees the idle scene and never the pass or fail.
        showResultPane('tests');
      } else {
        const result = await runProgram(language, code, {signal: runAbort.signal});
        if (state.runToken !== token || state.problem !== problem || languageSelect.value !== language || editor.getValue() !== code) {
          if (state.runToken === token) practiceStage?.reset('Run cancelled');
          manualLifecycle.cancel(lifecycleId);
          return;
        }
        const container = $('#results');
        setPracticeResultsState({busy:false,stale:false,banner:''});
        container.replaceChildren();
        if(result.ok){
          container.textContent=runOutputText(result);
          editor?.clearErrorLine?.();
        }else showPracticeError(container,result);
        showResultPane('tests');
        showFullOutput('Manual run · '+language,runOutputParts(result));
        finishPracticeRun(result.ok?'settle':'error',result.error||result.output||'Program finished');
        rememberDraftRun({key:draftKeyFor({slug:problem.slug,language,variant:Boolean(state.variant)}),language,code,report:{loadError:result.ok?'':result.error||''},results:[],ok:result.ok,status:result.ok?'done':'error',passed:0,total:0,revision:sourceRevision(code)});
        manualLifecycle.settle(withRunContract(result,{language,sourceText:code}),{id:lifecycleId});
        $('#test-status').textContent = result.ok ? 'Program finished · check output against examples' : 'Execution failed';
        practiceStage?.settle(result.ok ? 'done' : 'fail', result.ok ? 'Run complete. Program finished.' : completionAnnouncement({surface:'practice',ok:false,error:String(result.error||'')}));
      }
    } catch(error) {
      if (state.runToken === token) { setPracticeResultsState({busy:false,stale:false,banner:''}); $('#results').textContent = error.message; showResultPane('tests'); displayExampleProgress([],true,'tests'); practiceStage?.fail(completionAnnouncement({surface:'practice',ok:false,error:String(error?.message||error)})); finishPracticeRun('error', error.message); manualLifecycle.settle(withRunContract({ok:false,output:'',value:null,error:String(error?.message||error)},{language,sourceText:code}),{id:lifecycleId}); }
      else { manualLifecycle.cancel(lifecycleId); dropPracticeRun('superseded'); }
    } finally {
      if (manualAbort === runAbort) manualAbort = null;
      if (state.runToken === token) { setPracticeRunBusy(false); }
    }
    return;
  }
  const plan = state.plan || testsFromProblem(problem);
  if (!plan.functionName) {
    toast('This problem does not expose a callable function.', true);
    return;
  }
  if (!plan.tests.length) {
    toast('No published examples can be run for this problem.', true);
    return;
  }
  const token = ++state.runToken;
  beginPracticeRun('manual');
  const lifecycleId = manualLifecycle.start({language: languageSelect.value});
  progressV2?.update({state:'running',title:'Checking…',next:'Running examples'});
  const hasPrevious = hasPracticeResults();
  setPracticeResultsState({busy:true,stale:hasPrevious,banner:practiceStaleBanner({busy:true,hasOutput:hasPrevious})});
  setPracticeRunBusy(true);
  $('#test-status').textContent = 'Checking examples…';
  showResultPane('tests');
  practiceStage?.begin(practiceRunStatus({hasOutput:hasPrevious}));
  const tests = plan.tests.map(test => ({ args: test.args, expected: test.known === false ? undefined : test.expected }));
  const code=editor.getValue();
  const runAbort = new AbortController(); manualAbort = runAbort;
  let outcome;
  try {
    outcome = await runner.run({
      code,
      functionName: plan.functionName,
      params: plan.params,
      returns: plan.returns,
      tests,
      unordered: plan.unordered === true,
      boundedLogs: true
    });
    if (manualAbort === runAbort) manualAbort = null;
  } catch (error) {
    if (manualAbort === runAbort) manualAbort = null;
    if (token === state.runToken) {
      setPracticeRunBusy(false);
      setPracticeResultsState({busy:false,stale:false,banner:''});
      $('#results').textContent=error.message; showResultPane('tests'); displayExampleProgress([],true,'tests');
      $('#test-status').textContent = 'Could not run. Read the error below.';
      practiceStage?.fail(completionAnnouncement({surface:'practice',ok:false,error:String(error?.message||error)}));
      finishPracticeRun('error', error.message);
      manualLifecycle.settle(withRunContract({ok:false,output:'',value:null,error:String(error?.message||error)},{language:languageSelect.value,sourceText:code}),{id:lifecycleId});
    } else { manualLifecycle.cancel(lifecycleId); dropPracticeRun('superseded'); }
    return;
  }
  const { report, results } = outcome;
  if (token !== state.runToken || state.problem !== problem || editor.getValue() !== code) {
    if (token === state.runToken) { setPracticeRunBusy(false); practiceStage?.reset('Run cancelled'); }
    manualLifecycle.cancel(lifecycleId);
    dropPracticeRun('superseded');
    return;
  }
  setPracticeRunBusy(false);
  state.lastRunRevision = sourceRevision(code);
  renderLiveValues(results);
  battle.report(results,code);
  renderResults(report, results);
  finishPracticeRun(report.ok?'settle':'error',report.loadError||'Program finished');
  manualLifecycle.settle(withRunContract({ok:!report.loadError,output:[report.loadError,resultText(results)].filter(Boolean).join('\n'),value:null,error:String(report.loadError||'')},{language:languageSelect.value,sourceText:code}),{id:lifecycleId});
  showFullOutput('Manual run · JavaScript',[report.loadError,resultText(results)]);
  if(!report.loadError)void traceManualExample(code, token, problem).catch(()=>{});
  const score = scorePracticeRun({results, total: plan.tests.length, stale: false, sourceRevision: state.lastRunRevision, currentRevision: journalRevision()});
  const passed = score.passed;
  const allPassed = report.ok && score.status === 'pass';
  rememberDraftRun({key:draftKeyFor({slug:problem.slug,language:languageSelect.value,variant:Boolean(state.variant)}),language:languageSelect.value,code,report,results,ok:allPassed,status:score.status,passed:score.passed,total:score.denominator,revision:state.lastRunRevision});
  captureAttemptEvidence(results, allPassed, problem, languageSelect.value);
  const summary = `${score.passed}/${score.denominator} pass · ${results.reduce((sum, row) => sum + (row.ms || 0), 0)} ms`;
  $('#test-status').textContent = report.loadError ? 'Could not run. Read the error below.' : (allPassed ? summary : summary + ' · ' + score.nextAction);
  practiceStage?.settle(allPassed ? 'pass' : 'fail', completionAnnouncement({surface:'practice',ok:!report.loadError,error:String(report.loadError||''),passed,total:plan.tests.length}));
  showResultPane('tests');
  state.lastReport = JSON.stringify({error:report.loadError || '',diagnostics:Array.isArray(report.diagnostics)?report.diagnostics:[],results});
  if (allPassed) {
    celebration.show(problem.slug,languageSelect.value,state.variant?'variant':'original',code);
    state.lastVerifiedCode=editor.getValue();
    $('#test-status').textContent += ' · All examples passed ✓';
    const key = problem.slug + (state.variant ? ':harder' : '');
    const attempt = store.attempts[key] || { runs: 0 };
    attempt.runs = (attempt.runs || 0) + 1;
    attempt.passed = true;
    attempt.at = new Date().toISOString();
    store.attempts[key] = attempt;
    saveStore();
    creditPracticeSolve(localStorage,{slug:problem.slug,language:languageSelect.value,variant:state.variant,title:problem.title});
    renderVariantControl();
    if(!state.variant) sprintSolved();
  }
  if (!report.ok && solutionFor(problem).trim()) $('#test-reveal').hidden = false;
}

function practiceLadder() {
  const problem = state.problem;
  if (!problem) return null;
  const solution = solutionFor(problem);
  return coachHintStep({
    prompt: problem.title || problem.statement || '',
    hints: graduatedHints(problem).map(hint => ({title: hint.title, text: hint.text})),
    evidence: {input: problem.examples?.[0]?.input || '', test: state.lastReport ? 'latest run' : '', output: state.lastReport ? state.lastReport.slice(0, 200) : ''},
    solution,
    solutionAvailable: Boolean(solution.trim()),
    given: state.hintIndex,
    attempts: state.attempts || 0,
    revealed: true
  });
}

function revealSolution() {
  const box = $('#reveal-box');
  if (!box.hidden) {
    box.hidden = true;
    return;
  }
  const {step} = practiceLadder() || {};
  if (step?.ok === false) {
    box.hidden = false;
    box.replaceChildren();
    const note = document.createElement('p');
    note.className = 'muted';
    note.textContent = step.reason;
    box.append(note);
    return;
  }
  box.hidden = false;
  box.replaceChildren();
  const note = document.createElement('p');
  note.className = 'muted';
  note.style.fontSize = '12px';
  note.textContent = 'Read it once, then close it and write your own version. Copying a solution is not practice.';
  const solution = solutionFor();
  const use = document.createElement('button');
  use.type = 'button';
  use.className = 'pill-button';
  use.textContent = 'Put it in the editor';
  use.onclick = () => {
    editor?.setValue(solution);
    toast('Reference copied. Now change one thing and explain why.');
  };
  const pre = document.createElement('pre');
  pre.textContent = solution;
  box.append(note, use, pre);
}

function hintItem(hint) {
  const item = document.createElement('div');
  item.className = 'hint-item';
  item.dataset.hintLevel = String(hint.level);
  item.textContent = `Hint ${hint.level} · ${hint.title}: ${hint.text}`;
  return item;
}

function clearHintPanel() {
  const panel = $('#practice-hints');
  if (!panel) return;
  panel.replaceChildren();
  panel.hidden = true;
}

function renderHintPanel() {
  const panel = $('#practice-hints');
  if (!panel) return;
  const current = hintState(state.problem, state.hintIndex);
  panel.replaceChildren();
  if (!current.visible.length) {
    panel.hidden = true;
    return;
  }
  panel.hidden = false;
  for (const hint of current.visible) panel.append(hintItem(hint));
}

function nextHint() {
  const hints = graduatedHints(state.problem);
  if (!hints.length) {
    setTab('hints');
    return;
  }
  if (state.hintIndex >= hints.length) {
    toast('That is every published hint. Ask the coach what to try next.');
    return;
  }
  state.hintIndex++;
  renderHintPanel();
  if (state.tab === 'hints') setTab('hints');
}

function showHints() {
  if (!graduatedHints(state.problem).length) {
    toast('No published hints were included for this problem. Use the Next Move above.');
    return;
  }
  setTab('hints');
  const brief = document.querySelector('.sig-brief-toggle');
  if (brief && !brief.hidden && brief.getClientRects().length) {
    brief.click();
    return;
  }
  const study = [...document.querySelectorAll('.practice-mobile-tabs button')]
    .find(button => /study/i.test(button.textContent) && button.getClientRects().length);
  study?.click();
}

function cancelTrace() {
  clearTimeout(traceTimer);
  traceVersion++;
  autoLifecycle.cancel();
  if(practiceAutoId!==null){try{runJournal.release(practiceAutoId,{status:'cancelled',revisionNow:journalRevision()})}catch{}practiceAutoId=null}
  traceRunner?.dispose();
  traceRunner = null;
  traceController?.abort(); traceController = null;
}
const progressV2=location.pathname.endsWith('/problems-v2.html')?checkpointProgress(document.querySelector('.trace-panel')):null;
function displayExampleProgress(results,error,pane) {
  const currentRevision=journalRevision();
  const score=scorePracticeRun({results,total:state.plan?.tests?.length,stale:Boolean(state.lastRunRevision&&state.lastRunRevision!==currentRevision),sourceRevision:state.lastRunRevision,currentRevision});
  const base=exampleProgress({results,error,total:state.plan?.tests?.length,variant:state.variant});
  const next=score.status==='stale'||score.status==='partial'||score.status==='fail'?score.nextAction:base.next;
  const verdict={...base,next,score:score.status,denominator:score.denominator};
  programLabel.textContent=verdict.state==='error'?'Run error':score.denominator?score.passed+'/'+score.denominator+' passed':'Output';
  progressV2?.update({...verdict,onReview(){
    showResultPane(pane);
    const target=resultPanes[pane];
    target.scrollTop=0;
    if(pane==='tests'){
      const cases=target.querySelector('.practice-cases');
      if(cases){
        cases.open=true;
        cases.dispatchEvent(new Event('review-first'));
        cases.closest('#results')?.scrollTo(0,0);
      }
      const miss=cases?.querySelector('.result-row.fail');
      if(miss && verdict.state!=='error')miss.scrollIntoView({block:'nearest'});
    }
    if(innerWidth<1000)resultRail.scrollIntoView({block:'start'});
  }});
}
const celebration=createCelebration(document.querySelector('.trace-panel'));
const practiceDisplay=document.createElement('div');
practiceDisplay.className='practice-display ws-pane-grid';
const resultRail=document.createElement('section');
resultRail.className='practice-result-rail ws-pane';
resultRail.setAttribute('aria-label','Example results and output');
const resultHeader=document.createElement('h2');
resultHeader.textContent='Run results';
const resultLinks=document.createElement('nav');resultLinks.className='practice-result-links';resultLinks.setAttribute('role','tablist');resultLinks.setAttribute('aria-label','Result sections');resultLinks.dataset.resultTabs='six';
// result-tabs.css is loaded at runtime so the route bundler does not fold it
// into the older Practice CSS, where its six-track rule loses by source order.
if(!document.querySelector('link[data-result-tabs]')){const tabsStyle=document.createElement('link');tabsStyle.rel='stylesheet';tabsStyle.href='./result-tabs.css';tabsStyle.dataset.resultTabs='six';document.head.append(tabsStyle)}
const statusSlot=document.createElement('div');
statusSlot.className='practice-result-status';
const atlasPane=document.createElement('section');
atlasPane.className='practice-result-pane practice-atlas-pane ws-pane ws-pane--inset';
atlasPane.setAttribute('aria-label','Live execution atlas');
atlasPane.hidden=false;
const outputPanel=document.createElement('section');
outputPanel.className='practice-output-panel';
const staleBanner=document.createElement('div');
staleBanner.className='practice-stale-banner';
staleBanner.hidden=true;
const strictPanel=document.createElement('section');
strictPanel.className='practice-strict-panel';
strictPanel.setAttribute('aria-live','off');
strictPanel.hidden=true;
const outputTitle=document.createElement('h3');
outputTitle.textContent='Run results';
const liveValues=document.createElement('section');
liveValues.className='practice-live-values';
const liveValuesTitle=document.createElement('h3');
liveValuesTitle.textContent='Live example values';
const liveValuesBody=document.createElement('div');
liveValuesBody.className='live-values-list';
liveValuesBody.setAttribute('aria-live','off');
liveValuesBody.textContent='Run or enable auto-run to see results.';
liveValues.append(liveValuesTitle,liveValuesBody);
function renderLiveValues(results){
  liveValuesBody.replaceChildren();
  if(!results?.length){liveValuesBody.textContent='No example values available yet.';return}
  results.forEach((row,index)=>{
    const card=document.createElement('div');card.className='live-value-card';
    const heading=document.createElement('strong');heading.textContent='Example '+(index+1)+' · '+(row.passed===true?'✓ Passed':row.passed===false?'Needs work':'Self-check');
    const value=document.createElement('code');value.textContent='Returned '+(row.error || (JSON.stringify(row.actual) ?? 'No value'));
    card.append(heading);
    // Show what went in, not only what came out: the example is the problem.
    const inputText=row.input===undefined||row.input===null?'':(typeof row.input==='string'?row.input:JSON.stringify(row.input));
    if(inputText){const input=document.createElement('code');input.className='live-value-input';input.textContent='Input '+inputText;card.append(input)}
    card.append(value);
    if(row.passed===false){const expected=document.createElement('code');expected.textContent='Expected '+JSON.stringify(row.expected);card.append(expected)}
    liveValuesBody.append(card);
  });
}
const fullOutput=document.createElement('section');
fullOutput.className='practice-full-output';
fullOutput.setAttribute('aria-label','Complete output');
const fullTitle=document.createElement('h3');fullTitle.textContent='Complete output';
const fullStatus=document.createElement('span');fullStatus.textContent='Run examples or enable auto-run';
const fullText=document.createElement('pre');fullText.setAttribute('role','log');fullText.setAttribute('aria-label','Complete output and observed trace');
fullText.textContent='Printed output, observed trace and example results appear here.';
const fullHead=document.createElement('div');fullHead.className='full-output-head';fullHead.append(fullTitle,fullStatus);
fullOutput.append(fullHead,fullText);
function showFullOutput(label,parts){
  fullStatus.textContent=label;
  fullText.textContent=parts.filter(part=>part!==undefined && part!==null && part!=='').join('\n\n')||'No output.';
}
function resultText(results){
  return results.map((row,index)=>{
    const mismatch=row.passed===false&&!row.error?describeMismatch(row.expected,row.actual):null;
    const lines=['Example '+(index+1)+' · '+(row.passed===true?'passed':row.passed===false?'needs work':'self-check'),'Input '+(typeof row.input==='string'?row.input:(JSON.stringify(row.input)??''))];
    if(row.logs?.length)lines.push('Printed / observed\n'+row.logs.join('\n'));
    if(row.error)lines.push('Error '+row.error);
    else lines.push('Returned '+(mismatch&&!mismatch.equal?mismatch.actualText:(JSON.stringify(row.actual)??'no value')));
    if(row.expected!==undefined)lines.push('Expected '+(mismatch&&!mismatch.equal?mismatch.expectedText:JSON.stringify(row.expected)));
    if(mismatch&&!mismatch.equal)lines.push('First difference: '+mismatch.message);
    return lines.join('\n');
  }).join('\n\n');
}
const programOutput=document.createElement('section');
programOutput.className='practice-program-output';
const programTitle=document.createElement('h3');
const programLabel=document.createElement('span');
programLabel.textContent='Live output';
programTitle.append(programLabel);
const programText=document.createElement('pre');programText.setAttribute('aria-label','Live program output');programText.textContent='Printed output appears here.';
programOutput.append(programTitle,programText);
function showPracticeError(container,result){
  const source=editor?.getValue()||'';
  const data=diagnostic(result,languageSelect.value,source);
  const card=errorCard(data,line=>{
    if(editor.getValue()!==source)return;
    editor.revealLine?.(line);
    editor.focus();
  });
  if(container===programOutput)programText.before(card);
  else container.append(card);
  const lines=errorLinesFor(result);
  if(lines.length){
    if(editor?.showErrorLines)editor.showErrorLines(lines);
    else editor?.showErrorLine?.(lines[0]);
  }else if(data.line)editor?.showErrorLine?.(data.line);
  container.scrollTop=0;
}
function showProgramOutput(lines,error,results=[],baselineResult=null){
  const text=lines.filter(line=>!/^\[(?:line|step)(?:\s|\])/.test(line) && !line.startsWith('__CODEFIELD_CASE__')).join('\n');
  const returned=results.map((row,index)=>row.error?'':('Example '+(index+1)+' ⇒ '+(JSON.stringify(row.actual) ?? 'no returned value'))).filter(Boolean).join('\n');
  const failure=error || results.find(row=>row.error)?.error;
  state.lastRunRevision=journalRevision();
  displayExampleProgress(results,failure || baselineResult?.ok===false,'output');
  const score=scorePracticeRun({results,total:state.plan?.tests?.length || results.length,stale:false,sourceRevision:state.lastRunRevision,currentRevision:journalRevision()});
  const total=score.denominator;
  const passed=score.passed;
  const all=score.status==='pass' && !failure && baselineResult?.ok!==false;
  programOutput.querySelector('.compact-error')?.remove();
  editor?.clearErrorLine?.();
  programText.textContent=[text,returned].filter(Boolean).join('\n');
  if(failure || baselineResult?.ok===false){
    programLabel.textContent='Error';
    programOutput.dataset.verdict='error';
    showPracticeError(programOutput,{...baselineResult,ok:false,error:failure || baselineResult?.error});
    $('#test-status').textContent='Execution failed';
  }else{
    if(!programText.textContent)programText.textContent='No output';
    const label=all?'✓ '+passed+'/'+total+' examples passed':results.length && results.some(row=>row.passed!==null)?passed+'/'+total+' passed':'Live output';
    programLabel.textContent=label;
    programOutput.dataset.verdict=all?'pass':'ready';
    const firstMiss=results.find(row=>row.passed===false && row.expected!==undefined);
    if(firstMiss && !all){
      const example=results.indexOf(firstMiss)+1;
      const mismatch=describeMismatch(firstMiss.expected,firstMiss.actual);
      const input=firstMiss.input===undefined?'':(typeof firstMiss.input==='string'?firstMiss.input:(JSON.stringify(firstMiss.input)??''));
      const expected=mismatch.equal?(JSON.stringify(firstMiss.expected)??'undefined'):mismatch.expectedText;
      const actual=mismatch.equal?(JSON.stringify(firstMiss.actual)??'no return'):mismatch.actualText;
      programText.textContent='Example '+example+'\nInput     '+input+'\nExpected  '+expected+'\nReceived  '+actual+'\n'+(mismatch.equal?'':mismatch.message+'\n')+'\n'+programText.textContent;
    }
    $('#test-status').textContent=all?'All examples passed ✓':label;

  }
  programOutput.dataset.stale='false';
  programOutput.dataset.score=score.status;
  programOutput.dataset.nextAction=score.nextAction;
}
const observed = createValueHistoryPanel();
const observedPanel = observed.panel;
observedPanel.classList.add('practice-values');
function showObservedValues(lines, source = '') {
  const changes = [], latest = new Map(), other = [];
  for (const line of lines) {
    if (line.startsWith('__CODEFIELD_CASE__')) break;
    const match = /^\[(?:line|step) (\d+)\] (.*)$/.exec(line);
    if (!match) {
      const scalar=/^\[step\] L(\d+) (\w+) = (.+)$/.exec(line);
      if(scalar){
        const [,number,name,value]=scalar, entry={name,value,line:Number(number)};
        if(latest.get(name)?.value!==value)changes.push(entry);
        latest.set(name,entry);
      }else if(line.startsWith('[step]'))other.push(line);
      continue;
    }
    let locals;
    try { locals = JSON.parse(match[2]); } catch { other.push(line); continue; }
    if (!locals || typeof locals !== 'object') continue;
    for (const [name, value] of Object.entries(locals)) {
      if (typeof value !== 'string' || latest.get(name)?.value === value) continue;
      const entry = {name, value, line:Number(match[1])};
      changes.push(entry);
      latest.set(name, entry);
    }
  }
  let iteration = null;
  if (source) {
    try {
      const trace = traceFromPracticeLogs(lines, languageSelect.value, source);
      iteration = latestIteration(source, trace?.steps || []);
    } catch { /* Keep the value cards available if an optional trace cannot be built. */ }
  }
  if (other.length && !changes.length) observed.show(other.map(value => ({name:'Trace', value})), false, iteration);
  else observed.show(changes, false, iteration);
  editor?.setObservedValues([...latest.values()], 'Example 1');
}
const tracePanel=document.querySelector('.trace-panel');
tracePanel.before(practiceDisplay);
statusSlot.append(document.querySelector('.practice-celebration'));
outputPanel.append(outputTitle,staleBanner,$('#results'),strictPanel);
outputPanel.querySelector('#results')?.setAttribute('aria-live','off');
followOutput(outputPanel.querySelector('#results'),outputTitle,{follow:false});
followOutput($('#trace-output'),tracePanel.querySelector('.trace-head'));
for(const [id,label] of [['atlas','Atlas'],['output','Output'],['values','Values'],['trace','Trace'],['tests','Tests'],['full','Full']]){
  const link=document.createElement('button');link.type='button';link.textContent=label;link.dataset.pane=id;
  link.setAttribute('role','tab');link.setAttribute('aria-selected',String(id==='atlas'));
  if(id==='full')link.setAttribute('aria-label','Complete output');
  link.id='practice-tab-'+id;
  link.onclick=()=>showResultPane(id);
  link.onkeydown=event=>{
    const items=[...resultLinks.children],i=items.indexOf(link);
    const cols=getComputedStyle(resultLinks).gridTemplateColumns.split(' ').length;
    const next={ArrowLeft:i-1,ArrowRight:i+1,ArrowUp:i-cols,ArrowDown:i+cols,Home:0,End:items.length-1}[event.key];
    if(next===undefined||event.altKey||event.ctrlKey||event.metaKey)return;
    event.preventDefault();
    const target=items[(next+items.length)%items.length];
    target.focus();target.click();
  };
  resultLinks.append(link);
}
const valuesPane=document.createElement('section');
valuesPane.className='practice-result-pane practice-values-pane ws-pane ws-pane--inset';
valuesPane.append(observedPanel,liveValues);
const resultPanes={atlas:atlasPane,output:programOutput,values:valuesPane,trace:tracePanel,tests:outputPanel,full:fullOutput};
for(const pane of Object.values(resultPanes))if(pane!==atlasPane){pane.classList.add('practice-result-pane','ws-pane','ws-pane--inset');pane.hidden=true}
const practiceDock=document.createElement('details');
practiceDock.className='practice-dock';
practiceDock.open=false;
practiceDock.setAttribute('aria-label','Practice dock');
const dockSummary=document.createElement('summary');
dockSummary.textContent='Tools';
const dockActions=document.createElement('div');
dockActions.className='practice-dock-actions';
function dockAction(label, onClick) {
  const button=document.createElement('button');
  button.type='button';
  button.className='practice-dock-action';
  button.textContent=label;
  button.onclick=onClick;
  return button;
}
const briefingAction=dockAction('Briefing', () => {
  setFocusCode(false);
  showStage('learn', true);
  requestAnimationFrame(() => $('#briefing')?.scrollIntoView({block:'start'}));
});
const hintsAction=dockAction('Hints', () => { showHints(); showResultPane('tests'); });
strictToggle=dockAction(strictEnabled?'Strict on':'Strict review', () => setStrictReview(!strictEnabled));
strictToggle.setAttribute('aria-pressed', String(strictEnabled));
dockActions.append(briefingAction,hintsAction,strictToggle);
practiceDock.append(dockSummary,dockActions);
resultRail.append(resultHeader,resultLinks,practiceDock,statusSlot,atlasPane,programOutput,valuesPane,tracePanel,outputPanel,fullOutput);
const autoControl=tracePanel.querySelector('#trace-toggle').closest('label');
autoControl.classList.add('practice-auto');
resultHeader.replaceChildren(programLabel,autoControl);
programTitle.prepend('Output');
// Completion is announced once by the run stage status, not by this header.
resultHeader.setAttribute('aria-live','off');
showResultPane('output');
async function renderStrictReview() {
  if (!strictEnabled) { strictPanel.hidden=true; strictPanel.replaceChildren(); return; }
  const token = ++strictReviewToken;
  let strictLanguage;
  try {
    strictLanguage = strictLanguageModule || await loadStrictLanguage();
  } catch {
    if (!strictEnabled || token !== strictReviewToken) return;
    strictPanel.replaceChildren();
    const head=document.createElement('div');
    head.className='practice-strict-head';
    const title=document.createElement('strong');
    title.textContent='Strict review';
    head.append(title);
    const note=document.createElement('p');
    note.className='practice-strict-note';
    note.textContent='Strict review could not load. Select Strict review to retry.';
    strictPanel.append(head,note);
    strictPanel.hidden=false;
    return;
  }
  if (!strictEnabled || token !== strictReviewToken) return;
  const review=strictLanguage.analyzeStrictLanguage({code:editor?.getValue?.() || '',language:languageSelect.value});
  const findings=Array.isArray(review.findings)?review.findings:[];
  strictPanel.replaceChildren();
  const head=document.createElement('div');
  head.className='practice-strict-head';
  const title=document.createElement('strong');
  title.textContent='Strict review';
  const meta=document.createElement('span');
  const counts=review.summary || {errors:0,warnings:0,notes:0};
  meta.textContent=`${languageSelect.value} · ${counts.errors || 0} error${counts.errors===1?'':'s'} · ${counts.warnings || 0} warning${counts.warnings===1?'':'s'}`;
  head.append(title,meta);
  const note=document.createElement('p');
  note.className='practice-strict-note';
  note.textContent='Optional local review. The run result is the source of truth.';
  strictPanel.append(head,note);
  if (!findings.length) {
    const clear=document.createElement('p');
    clear.className='practice-strict-clear';
    clear.textContent='No strict findings for this draft.';
    strictPanel.append(clear);
  } else {
    const list=document.createElement('div');
    list.className='practice-strict-list';
    for (const finding of findings.slice(0,8)) {
      const row=document.createElement('button');
      row.type='button';
      row.className='practice-strict-finding';
      row.dataset.severity=finding.severity || 'note';
      const code=document.createElement('span');
      code.className='practice-strict-code';
      code.textContent=finding.code || 'STRICT';
      const line=document.createElement('span');
      line.className='practice-strict-line';
      line.textContent=finding.line ? `line ${finding.line}` : 'draft';
      const text=document.createElement('span');
      text.className='practice-strict-text';
      text.textContent=finding.title || finding.message || 'Review this draft.';
      row.append(code,line,text);
      row.title=finding.help || finding.message || finding.title || '';
      row.onclick=()=>{ if(Number.isInteger(finding.line)){ editor?.revealLine?.(finding.line); editor?.focus?.(); } };
      list.append(row);
    }
    strictPanel.append(list);
  }
  strictPanel.hidden=false;
}
function setStrictReview(on) {
  strictEnabled=Boolean(on);
  try { localStorage.setItem('codefield.practice.strict.v1', strictEnabled?'1':'0'); } catch {}
  if (strictToggle) {
    strictToggle.setAttribute('aria-pressed',String(strictEnabled));
    strictToggle.textContent=strictEnabled?'Strict on':'Strict review';
  }
  if (!strictEnabled) {
    strictReviewToken += 1;
    strictPanel.hidden=true;
    strictPanel.replaceChildren();
    return;
  }
  renderStrictReview();
  showResultPane('tests');
}
const practiceFocusStyles=new Map();
function setPracticeFocusStyles(active){
  if(active){
    for(const target of ['.problem-list-panel','.statement','.practice-quick','.progress-card','#source-banner']){
      const element=document.querySelector(target);
      if(element&&!practiceFocusStyles.has(element)){
        practiceFocusStyles.set(element,{prop:'display',value:element.style.getPropertyValue('display'),priority:element.style.getPropertyPriority('display')});
        element.style.setProperty('display','none','important');
      }
    }
    for(const [target,prop,value] of [['.practice-shell','grid-template-columns','minmax(0, 1fr)'],['.problem-main','grid-column','1 / -1'],['.problem-grid','grid-template-columns','minmax(0, 1fr)'],['.practice-pad-column','min-height','22rem'],['.editor-host','min-height','22rem'],['.code-editor','min-height','22rem']]){
      const element=document.querySelector(target);
      if(element&&!practiceFocusStyles.has(element)){
        practiceFocusStyles.set(element,{prop,value:element.style.getPropertyValue(prop),priority:element.style.getPropertyPriority(prop)});
        element.style.setProperty(prop,value,'important');
      }
    }
    return;
  }
  for(const [element,saved] of practiceFocusStyles){
    if(saved.value)element.style.setProperty(saved.prop,saved.value,saved.priority);
    else element.style.removeProperty(saved.prop);
  }
  practiceFocusStyles.clear();
}
function setFocusCode(on) {
  const active=Boolean(on);
  document.body.classList.toggle('practice-code-focus',active);
  const focusButton=$('#focus-code');
  if(focusButton){focusButton.setAttribute('aria-pressed',String(active));focusButton.textContent=active?'⤢ Exit focus':'⤢ Focus code';}
  if(active){if(state.problem)showStage('code');setPracticeTab('code');setPracticeFocusStyles(true);setTimeout(()=>editor?.focus?.(),60);}
  else setPracticeFocusStyles(false);
}
function showResultPane(name='atlas'){
  const active=Object.hasOwn(resultPanes,name)?name:'atlas';
  resultRail.dataset.view=active;
  for(const [key,pane] of Object.entries(resultPanes)){
    pane.hidden=key!==active;
    pane.id||='practice-pane-'+key;
    pane.setAttribute('role','tabpanel');
    pane.setAttribute('aria-labelledby','practice-tab-'+key);
    pane.tabIndex=0;
  }
  for(const button of resultLinks.querySelectorAll('button')){
    const selected=button.dataset.pane===active;
    button.setAttribute('aria-selected',String(selected));
    button.setAttribute('aria-controls',resultPanes[button.dataset.pane].id);
    button.tabIndex=selected?0:-1;
  }
}

followOutput(programText,programTitle);
const padColumn = document.createElement('div');
padColumn.className = 'practice-pad-column ws-pane ws-pane--inset';
const solutionBar = document.querySelector('.workbench > .panel-bar');
const solutionName = document.createElement('strong');
const outputJump = document.createElement('button');
outputJump.className = 'text-button practice-output-jump';
outputJump.type = 'button';
outputJump.textContent = 'Output ↓';
outputJump.onclick = () => {
  showResultPane('output');
  programText.tabIndex = -1;
  programText.focus({preventScroll:true});
  programOutput.scrollIntoView({block:'center'});
};
solutionBar.querySelector('.actions').prepend(outputJump);
solutionBar.querySelector('.panel-title').prepend(solutionName);
padColumn.append(solutionBar, $('#practice-editor'));
practiceScene = mountExecutionScene(atlasPane, {
  className: 'practice-scene practice-atlas-scene',
  title: 'Live execution scene',
  subtitle: 'Source, values, and the run in one picture.',
  traceLabel: 'Trace this run',
  onSelect: (_, step) => { if (step?.line && !atlasPane.hidden) selectTraceLine(step.line); },
  onTrace: () => {
    traceArmed = true;
    const toggle = $('#trace-toggle');
    if (toggle && !toggle.checked) {
      toggle.checked = true;
      toggle.dispatchEvent(new Event('change'));
      return;
    }
    queueTrace(true);
  }
});
practiceDisplay.append(padColumn, resultRail);
mountPaneWidths(practiceDisplay,[padColumn,resultRail],[360,198],['Resize code and results'],'practice',1000);
followOutput(fullText,fullHead);
const traceNavigation=document.createElement('div');
traceNavigation.className='trace-navigation';traceNavigation.hidden=true;
traceNavigation.innerHTML='<button type="button" aria-label="Previous trace step">←</button><span role="status"></span><button type="button" aria-label="Next trace step">→</button>';
$('#trace-output').before(traceNavigation);
let traceSteps=[],traceIndex=0;
function selectTraceLine(line){
  if(!editor)return;
  const lines=editor.getValue().split('\n');if(!Number.isInteger(line) || line<1 || line>lines.length)return;
  const offset=lines.slice(0,line-1).reduce((n,item)=>n+item.length+1,0);
  editor.selectRange(offset,offset+lines[line-1].length,{focus:false});
}
function showTraceStep(){
  const step=traceSteps[traceIndex];if(!step || !editor)return;
  traceNavigation.querySelector('span').textContent='Observed step '+(traceIndex+1)+' / '+traceSteps.length+' · '+step.text;
  selectTraceLine(step.line);
}
const traceButtons=traceNavigation.querySelectorAll('button');
traceButtons[0].onclick=()=>{traceIndex=Math.max(0,traceIndex-1);showTraceStep();};
traceButtons[1].onclick=()=>{traceIndex=Math.min(traceSteps.length-1,traceIndex+1);showTraceStep();};
function setTraceText(text){
  $('#trace-output').textContent=text;
  traceSteps=text.split('\n').flatMap(line=>{const match=line.match(/^\[(?:line (\d+)|step (\d+)\]|step\] L(\d+))/);return match?[{line:Number(match[1] || match[2] || match[3]),text:line}]:[];});
  traceIndex=0;traceNavigation.hidden=!traceSteps.length;
  if(traceSteps.length)traceNavigation.querySelector('span').textContent=traceSteps.length+' observed steps · use arrows to inspect';
}
function setCanonicalTrace(logs, source, autoplay = false){
  const trace=traceFromPracticeLogs(logs, languageSelect.value, source);
  if(trace?.steps?.length)practiceScene?.setTrace(trace, {autoplay});
  else practiceScene?.clear('No step trace for this run yet.', source);
  if(!editor?.setTraceSteps)return;
  const steps=trace?.steps || [];
  let index=steps.length-1;
  while(index>0 && steps[index]?.event==='end')index--;
  editor.setTrace?.(trace);
  editor.setTraceSteps(steps,Math.max(0,index),next=>{
    const step=steps[next];
    if(step?.line)selectTraceLine(step.line);
  });
}
async function traceManualExample(code, token, problem) {
  const {instrumentPracticeJavaScript}=await traceTools();
  if(token!==state.runToken || problem!==state.problem || code!==editor?.getValue())return;
  const plan = state.plan;
  const test = plan?.tests?.[0];
  if (!test || !plan.functionName || !code.trim()) {
    practiceScene?.clear('Add a solution and an example to wake the scene.', code);
    return;
  }
  practiceScene?.setPending('Mapping this run…', code);
  manualTraceRunner?.dispose();
  const runTrace = createJudgeRunner({timeoutMs:2500});
  manualTraceRunner = runTrace;
  try {
    const instrumented = instrumentPracticeJavaScript(code, true);
    const {report, results} = await runTrace.run({
      code: instrumented.code, functionName: plan.functionName, params: plan.params,
      returns: plan.returns, tests: plan.tests.map(item => ({args: item.args, expected: item.known === false ? undefined : item.expected})),
      unordered: plan.unordered === true, boundedLogs: true
    });
    if (token !== state.runToken || state.problem !== problem || editor?.getValue() !== code) return;
    const logs = results?.[0]?.logs || [];
    if (logs.length) setCanonicalTrace(logs, code, true);
    else practiceScene?.clear(report.loadError || 'No step trace for this run yet.', code);
  } catch (error) {
    if (token === state.runToken) practiceScene?.clear('Could not map this run.', code);
  } finally {
    runTrace.dispose();
    if (manualTraceRunner === runTrace) manualTraceRunner = null;
  }
}

async function queueTrace(autoplay = false) {
  cancelTrace();
  observed.pending($('#trace-toggle').checked);
  programOutput.dataset.stale = 'true';
  programOutput.querySelector('.compact-error')?.remove();
  programLabel.textContent=$('#trace-toggle').checked && traceArmed?'Checking…':'Live output';
  delete programOutput.dataset.verdict;
  traceNavigation.hidden=true;
  const status = $('#trace-status'), output = $('#trace-output');
  if (!$('#trace-toggle').checked) {
    traceNavigation.hidden=true;
    programText.textContent='Enable auto-run to see live output.';
    status.textContent = 'Turn on live trace to follow the published examples.';
    practiceScene?.clear('Turn on live trace to wake the scene.', editor?.getValue() || '');
    return;
  }
  if (!state.problem || !editor || $('#problem-grid').hidden) {
    practiceScene?.clear('Open a problem and write code to wake the scene.', editor?.getValue() || '');
    return;
  }
  if (!traceArmed) {
    status.textContent = 'Run or edit to start live trace.';
    practiceScene?.clear('Run or edit to wake the scene.', editor.getValue());
    return;
  }
  const plan = state.plan, code = editor.getValue(), test = plan?.tests?.[0];
  const language = languageSelect.value;
  if(practiceAutoId!==null){try{runJournal.release(practiceAutoId,{status:'superseded',revisionNow:sourceRevision(code)})}catch{}practiceAutoId=null}
  const autoOwner=runOwner.begin({trigger:'auto',revision:sourceRevision(code)});
  if(autoOwner===null)return;
  practiceAutoOwnerId=autoOwner;
  practiceAutoId=runJournal.begin({surface:'practice',revision:sourceRevision(code),language,trigger:'auto'});
  const suspected = likelyLanguage(code);
  if (suspected && suspected !== language) {
    status.textContent = 'This code looks like ' + (suspected === 'csharp' ? 'C#' : suspected) + ' · select that language above.';
    output.hidden = false;
    output.textContent = 'Select the matching language to run these examples.';
    practiceScene?.clear('Match the editor language to light the scene.', code);
    dropPracticeAuto('skipped');
    return;
  }
  if (language !== 'javascript') {
    const remote = ['rust','c','cpp','csharp','java','crystal','go','elixir'].includes(language);
    if (remote && !traceConsent.has(language)) {
      $('#trace-toggle').checked=false; output.hidden=true;
      status.textContent='Enable Live Trace to run this example. Rust, C, C++ and Go use a local toolchain when installed; otherwise it sends code to '+(language==='rust'?'Rust Playground.':'Compiler Explorer.');
      practiceScene?.clear('Enable live trace to send this example for a run.', code);
      dropPracticeAuto('skipped');
      return;
    }
    const queuedVersion = traceVersion;
    const traceModule = await traceTools();
    if (queuedVersion !== traceVersion) { dropPracticeAuto('superseded'); return; }
    const {instrumentInterpreted}=traceModule;
    const source = test && (remote ? compiledScript(language,code,plan,true) : interpretedExample(language,code,plan,{instrument:(lang,src)=>instrumentInterpreted(lang,src,true)}));
    if (!source) {
      status.textContent = 'Line trace is not available for this language or problem shape yet.';
      output.textContent = 'Use the solution method and a problem with supported example types.';
      practiceScene?.clear('This example shape has no step trace yet.', code);
      dropPracticeAuto('skipped');
      return;
    }
    const version = traceVersion;
    status.textContent = 'Waiting for you to pause…';
    output.textContent = '';
    practiceScene?.setPending('Tracing the first example…', code);
    traceTimer = setTimeout(async () => {
      traceController = new AbortController();
      status.textContent = 'Tracing the first example…';
      const lifecycleId = autoLifecycle.start({language});
      let result;
      try {
        result = await runProgram(language, source, {signal:traceController.signal});
      } catch (error) {
        if (version !== traceVersion) { autoLifecycle.cancel(lifecycleId); dropPracticeAuto('superseded'); return; }
        traceController = null;
        const message = String(error?.message || error);
        status.textContent = 'Live trace stopped.';
        output.textContent = message;
        practiceScene?.clear(message, code);
        settlePracticeAuto('error', message);
        autoLifecycle.settle(withRunContract({ok:false, output:'', value:null, error:message},{language,sourceText:source || code}), {id:lifecycleId});
        return;
      }
      if (version !== traceVersion) { autoLifecycle.cancel(lifecycleId); dropPracticeAuto('superseded'); return; }
      traceController = null;
      const preview=describeExamplesTrace(result,plan.tests,plan.returns?.type,plan.unordered===true);
      renderLiveValues(preview.results);
      showProgramOutput((result.output||'').split(/\r?\n/),result.error,preview.results||[],result);
      showObservedValues((result.output||'').split(/\r?\n/), code);
      setTraceText(preview.text);
      setCanonicalTrace((result.output||'').split(/\r?\n/), code, autoplay);
      const liveOutput=result.output?.split(/\r?\n/).filter(line=>!line.startsWith('__CODEFIELD_CASE__')).join('\n');
      showFullOutput('Live run · '+language,[...runOutputParts({...result,output:liveOutput}),resultText(preview.results||[])]);
      settlePracticeAuto(result.ok?'settle':'error',liveOutput||result.error||'');
      autoLifecycle.settle(withRunContract({ok:Boolean(result.ok),output:liveOutput||result.error||'',value:result.value??null,error:result.ok?'':String(result.error||'')},{language,sourceText:source || code}),{id:lifecycleId});
      status.textContent=preview.verdict+' · published examples';

      if(result.ok && preview.results?.length && preview.results.length===plan.tests.length && preview.results.every(row=>row.passed===true))recordLivePass(language,code);
      else if(result.ok && preview.results?.length)celebration.progress(preview.results,plan.tests.length);
    },1500);
    return;
  }
  if (!test || !plan.functionName || !code.trim()) {
    status.textContent = 'Add a solution and select a problem with an example.';
    practiceScene?.clear('Add a solution and an example to wake the scene.', code);
    dropPracticeAuto('skipped');
    return;
  }
  const version = traceVersion;
  status.textContent = 'Waiting for you to pause…';
  output.textContent = '';
  practiceScene?.setPending('Tracing the first example…', code);
  traceTimer = setTimeout(async () => {
    if (version !== traceVersion) { dropPracticeAuto('superseded'); return; }
    const {instrumentPracticeJavaScript}=await traceTools();
    const instrumented = instrumentPracticeJavaScript(code,true);
    traceRunner = createJudgeRunner({timeoutMs:2500});
    status.textContent = 'Running the first example…';
    const lifecycleId = autoLifecycle.start({language});
    let report, results;
    try {
      ({report, results} = await traceRunner.run({
        code:instrumented.code, functionName:plan.functionName, params:plan.params,
        returns:plan.returns, tests:plan.tests.map(item=>({args:item.args, expected:item.known === false ? undefined : item.expected})),
        unordered:plan.unordered===true, boundedLogs:true
      }));
    } catch (error) {
      traceRunner?.dispose(); traceRunner = null;
      if (version !== traceVersion) { autoLifecycle.cancel(lifecycleId); dropPracticeAuto('superseded'); return; }
      const message = String(error?.message || error);
      status.textContent = 'Live trace stopped.';
      output.textContent = message;
      practiceScene?.clear(message, code);
      settlePracticeAuto('error', message);
      autoLifecycle.settle(withRunContract({ok:false, output:'', value:null, error:message},{language,sourceText:code}), {id:lifecycleId});
      return;
    }
    if (version !== traceVersion) { autoLifecycle.cancel(lifecycleId); dropPracticeAuto('superseded'); return; }
    traceRunner?.dispose(); traceRunner = null;
    renderLiveValues(results);
    showProgramOutput(results.flatMap(item=>item.logs||[]),report.loadError,results);
    showObservedValues(results[0]?.logs || [], code);
    showFullOutput('Live run · JavaScript',[report.loadError,resultText(results)]);
    settlePracticeAuto(report.loadError?'error':'settle',report.loadError||resultText(results));
    autoLifecycle.settle(withRunContract({ok:!report.loadError,output:report.loadError||resultText(results),value:null,error:String(report.loadError||'')},{language,sourceText:code}),{id:lifecycleId});
    const row = results[0];
    if (report.loadError || !row) {

      status.textContent = 'Waiting for runnable code.';
      output.textContent = report.loadError || 'No example result yet.';
      practiceScene?.clear(report.loadError || 'No example result yet.', code);
      return;
    }
    const known=results.filter(item=>item.passed!==null),passed=known.filter(item=>item.passed).length;
    const autoScore=scorePracticeRun({results,total:plan.tests.length||results.length,stale:false,sourceRevision:state.lastRunRevision,currentRevision:journalRevision()});
    rememberDraftRun({key:draftKeyFor({slug:state.problem?.slug||'',language,variant:Boolean(state.variant)}),language,code,report:{loadError:report.loadError||''},results,ok:autoScore.status==='pass',status:autoScore.status,passed:autoScore.passed,total:autoScore.denominator,revision:state.lastRunRevision});
    setTraceText(results.map((item,i)=>'Example '+(i+1)+' · '+(item.passed===null?'self-check':item.passed?'passes':'needs work')+'\nInput '+item.input+'\n'+(item.logs||[]).join('\n')+'\n'+(item.error?'Error '+item.error:'Returned '+(JSON.stringify(item.actual)??'no value')+(item.passed===null?'':'\nExpected '+JSON.stringify(item.expected))+(item.passed===false&&!item.error?'\n'+describeMismatch(item.expected,item.actual).message:''))).join('\n\n').slice(0,24000));
    setCanonicalTrace(results[0]?.logs || [], code, autoplay);
    status.textContent = passed+'/'+known.length+' known examples pass · published examples';

    if(!report.loadError && results.length===plan.tests.length && results.length && results.every(item=>item.passed===true))recordLivePass(language,code);
    else if(!report.loadError && results.length)celebration.progress(results,plan.tests.length);
  }, 1500);
}
$('#trace-toggle').onchange = () => {
  traceArmed=true;
  const lang = languageSelect.value;
  if ($('#trace-toggle').checked && ['cpp','c','rust','csharp','java','crystal','go','elixir'].includes(lang) && !traceConsent.has(lang)) {
    if(confirm('Automatically run this solution and its published examples after edits? Rust, C, C++ and Go use a local toolchain when installed; otherwise this sends code to '+(lang==='rust'?'Rust Playground':'Compiler Explorer')+'.')) traceConsent.add(lang);
    else $('#trace-toggle').checked=false;
  }
  $('#trace-output').hidden=!$('#trace-toggle').checked;
  try { localStorage.setItem('codefield.trace.enabled',$('#trace-toggle').checked?'1':'0'); } catch {}
  queueTrace();
};
try { const saved=localStorage.getItem('codefield.trace.enabled'); $('#trace-toggle').checked = saved===null ? ['ruby','python','javascript'].includes(languageSelect.value) : saved==='1'; } catch {}
$('#trace-output').hidden = !$('#trace-toggle').checked;
$('#quick-code').onclick = () => { if(state.problem) showStage('code', true); };
$('#quick-learn').onclick = () => { if(state.problem) showStage('learn', true); };
$('#playground-practice').onclick = event => {
  if(!state.problem || !editor){event.preventDefault();return;}
  writeDraft(store, activeDraft?.key || draftKey(), {code: editor.getValue(), cursor: draftRange()});
  try { localStorage.setItem(storageKey,JSON.stringify(store)); }
  catch { event.preventDefault(); toast('Could not save the draft. Copy it before leaving.',true); }
};
languageSelect.onchange = async () => {
  celebration.clear();
  if (!state.problem) return;
  flushPracticeDraft();
  const problem = state.problem;
  const language = languageSelect.value;
  $('#voice-practice').href='./voice.html?problem='+encodeURIComponent(problem.slug)+'&language='+encodeURIComponent(language);
  $('#playground-practice').href='./index.html?problem='+encodeURIComponent(problem.slug)+'&language='+encodeURIComponent(language)+(state.variant?'&variant=harder':'');
  cancelTrace();
  try { if(['ruby','python','javascript'].includes(language) && localStorage.getItem('codefield.trace.enabled')!=='0'){$('#trace-toggle').checked=true;$('#trace-output').hidden=false;} } catch {}
  if(['rust','c','cpp','csharp','java','crystal','go','elixir'].includes(language) && $('#trace-toggle').checked && !traceConsent.has(language)) {
    if(confirm('Run this solution and its published examples automatically after edits? Rust, C, C++ and Go use a local toolchain when installed; otherwise this sends code to '+(language==='rust'?'Rust Playground':'Compiler Explorer')+'.')) traceConsent.add(language);
    else {$('#trace-toggle').checked=false;$('#trace-output').hidden=true;}
  }
  rememberProblem();
  syncPracticeWorkspaceLocation();
  state.runToken++;
  manualAbort?.abort(); manualAbort = null;
  runner.cancel('Language changed.');
  manualTraceRunner?.dispose(); manualTraceRunner = null;
  setPracticeRunBusy(false);
  $('#test-run').disabled = false;
  setPracticeResultsState({busy:false,stale:false,banner:''});
  practiceStage?.reset('Ready');
  practiceScene?.clear('Run this version to wake the scene.', '');
  state.lastVerifiedCode = ''; state.lastRunRevision = '';
  mountEditor();
  renderVariantControl();
  refreshApproaches();
  updateSolutionControls();
  $('#reveal-box').hidden = true;
  hideSolutionCompare();
  if (state.tab === 'solution') setTab(Boolean(solutionFor().trim()) ? 'solution' : 'description');
  if (language !== 'javascript' && !problem.snippets?.[snippetKeys[language]] && problem.source === 'seed') {
    $('#test-status').textContent = 'Loading starter…';
    try {
      const response = await fetch('/api/leetcode/problem?live=1&slug=' + encodeURIComponent(problem.slug));
      if (response.ok && response.headers.get('content-type')?.includes('application/json')) {
        const details = await response.json();
        if (state.problem === problem) problem.snippets = {...problem.snippets, ...details.snippets};
      }
    } catch {}
    if (state.problem !== problem || languageSelect.value !== language) return;
    if (!readDraft(store, draftKey()) && !editor.getValue()) editor.setValue(starter(problem));
  }
  if (!hasPracticeResults()) $('#test-status').textContent = languageSelect.value === 'javascript' ? 'Run published examples' : 'Run as a program; add your own test calls';
  queueTrace();
};
$('#save-approach').onclick = () => {
  if(!state.problem || !editor) return;
  const name=$('#approach-name').value.trim() || 'Approach ' + (store.solutions.filter(x=>x.slug===state.problem.slug && x.language===languageSelect.value && !!x.variant===state.variant).length+1);
  const code=editor.getValue();
  const duplicate=store.solutions.find(x=>x.slug===state.problem.slug && x.language===languageSelect.value && !!x.variant===state.variant && x.code===code);
  if(duplicate){toast('This exact solution is already saved as '+duplicate.name);return}
  const item={id:newId(),slug:state.problem.slug,language:languageSelect.value,variant:state.variant,name,code,verified:!!code && state.lastVerifiedCode===code,at:new Date().toISOString()};
  store.solutions.unshift(item);
  try{localStorage.setItem(storageKey,JSON.stringify(store))}catch{store.solutions.shift();toast('Could not save. Browser storage may be full.');return}
  mirrorSolution(item.language, item.code, item.name);
  refreshApproaches();renderProgress();$('#saved-approaches').value=item.id;
  toast(item.verified ? 'Verified approach saved ✓' : 'Approach saved');
};
$('#open-approach').onclick=()=>{
  const item=store.solutions.find(x=>x.id===$('#saved-approaches').value);
  if(!item || !editor)return;
  editor.setValue(item.code);writeDraft(store, activeDraft?.key || draftKey(), {code:item.code, cursor:{start:0,end:0}, lastRun:null});mirrorDraft(item.language, item.code);saveStore();
  $('#approach-name').value=item.name;$('#draft-status').textContent='Solution opened';queueTrace();editor.focus();
};
renderProgress();
lazyTagOptions();
let recentSearches = readRecentSearches();
function readRecentSearches() {
  try {
    const saved = JSON.parse(localStorage.getItem(RECENT_SEARCH_KEY) || '[]');
    return Array.isArray(saved) ? saved.filter(value => typeof value === 'string' && value.trim()).slice(0, 5) : [];
  } catch { return []; }
}
function writeRecentSearches() {
  try { localStorage.setItem(RECENT_SEARCH_KEY, JSON.stringify(recentSearches)); } catch {}
}
function renderRecentSearches() {
  const chips = $('#problem-search-recent-chips');
  if (!chips) return;
  chips.replaceChildren();
  for (const value of recentSearches) {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'problem-search-recent-chip';
    chip.textContent = value;
    chip.title = `Search ${value}`;
    chip.onclick = () => {
      const input = $('#problem-search');
      if (!input) return;
      input.value = value;
      setSearchQuery(value);
      rememberSearch(value);
      $('#problem-search-recent').hidden = true;
      loadProblems();
      input.focus({ preventScroll: true });
    };
    chips.append(chip);
  }
}
function syncRecentSearches() {
  const host = $('#problem-search-recent');
  const input = $('#problem-search');
  if (!host || !input) return;
  renderRecentSearches();
  host.hidden = !(recentSearches.length && document.activeElement === input && !input.value.trim());
}
function rememberSearch(value) {
  const clean = String(value || '').trim();
  if (clean.length < 2) return;
  recentSearches = [clean, ...recentSearches.filter(entry => entry.toLowerCase() !== clean.toLowerCase())].slice(0, 5);
  writeRecentSearches();
  renderRecentSearches();
}
$('#problem-search-recent-clear')?.addEventListener('click', () => {
  recentSearches = [];
  writeRecentSearches();
  renderRecentSearches();
  $('#problem-search-recent').hidden = true;
  $('#problem-search')?.focus();
});
function setSearchQuery(value) {
  const raw = String(value || '').trim();
  const urlSlug = raw.match(/leetcode\.com\/problems\/([a-z0-9-]+)/i)?.[1] || '';
  state.query = (urlSlug || raw.replace(/^#/, '')).trim();
  updateSearchChrome();
}
function runSearchSoon() {
  clearTimeout(window.__searchTimer);
  window.__searchTimer = setTimeout(() => loadProblems(), 320);
}
$('#problem-search').addEventListener('focus', () => syncRecentSearches());
$('#problem-search').addEventListener('input', event => {
  setSearchQuery(event.target.value);
  syncRecentSearches();
  runSearchSoon();
});
$('#problem-search-form').addEventListener('focusout', () => {
  window.setTimeout(() => {
    if (!document.activeElement?.closest?.('#problem-search-form')) $('#problem-search-recent').hidden = true;
  }, 0);
});
$('#problem-search').addEventListener('search', event => {
  setSearchQuery(event.target.value);
  clearTimeout(window.__searchTimer);
  loadProblems();
});
function submitProblemSearch() {
  clearTimeout(window.__searchTimer);
  const raw = $('#problem-search').value.trim();
  if (!raw) return;
  rememberSearch(raw);
  const clean = raw.replace(/^#/, '');
  const exact = state.items.find(item => item.slug === clean || String(item.number) === clean);
  if (exact) { openProblem(exact.slug); return; }
  const topicLike = new Set(['hash-table', 'two-pointers', 'sliding-window', 'dynamic-programming', 'heap-priority-queue', 'linked-list', 'binary-tree', 'monotonic-stack', 'priority-queue']);
  const slugLike = /^[a-z0-9]+(?:-[a-z0-9]+)+$/i.test(clean) && !topicLike.has(clean.toLowerCase());
  if (/^\d{1,5}$/.test(clean) || /leetcode\.com\/problems\//i.test(raw) || slugLike) { openAnyProblem(raw); return; }
  loadProblems();
}
$('#problem-search').addEventListener('keydown', event => {
  if (event.key === 'ArrowDown') {
    const first = $('#problem-list .problem-item');
    if (!first) return;
    event.preventDefault();
    $('#problem-search-recent').hidden = true;
    first.focus({ preventScroll: true });
    first.scrollIntoView({ block: 'nearest' });
    return;
  }
  if (event.key !== 'Enter') return;
  event.preventDefault();
  submitProblemSearch();
});
$('#problem-search-form').addEventListener('submit', event => {
  event.preventDefault();
  submitProblemSearch();
});
$('#problem-search-clear').addEventListener('click', () => {
  $('#problem-search').value = '';
  state.query = '';
  updateSearchChrome();
  loadProblems();
  $('#problem-search').focus();
  syncRecentSearches();
});
const trackFilter = $('#problem-track');
if (trackFilter) {
  for (const path of structuredPaths) trackFilter.append(new Option(path.title, path.id));
  trackFilter.addEventListener('change', event => {
    state.track = event.target.value;
    updateSearchChrome();
    loadProblems();
  });
}
$('#problem-language').addEventListener('change', event => {
  state.language = event.target.value;
  updateSearchChrome();
  loadProblems();
});
$('#problem-tag').addEventListener('change', event => {
  state.tag = event.target.value;
  updateSearchChrome();
  loadProblems();
});
$('#problem-progress').addEventListener('change', event => {
  state.progress = event.target.value;
  updateSearchChrome();
  loadProblems();
});
$('#problem-source').addEventListener('change', event => {
  state.scope = event.target.value;
  updateSearchChrome();
  loadProblems();
});
$('#problem-sort').addEventListener('change', event => {
  state.sort = event.target.value;
  updateSearchChrome();
  loadProblems();
});
$('#problem-free').addEventListener('change', event => {
  state.free = event.target.checked;
  updateSearchChrome();
  loadProblems();
});
$('#problem-clear').addEventListener('click', clearProblemFilters);
$('#problem-list').addEventListener('click', event => {
  const start = event.target.closest('[data-start-path]');
  if (start) { openPathProblem(start.dataset.startPath); return; }
  if (event.target.closest('[data-clear-filters]')) clearProblemFilters();
});
$('#problem-list').addEventListener('keydown', event => {
  const item = event.target.closest('.problem-item');
  if (!item) return;
  if (event.key === 'Escape') {
    event.preventDefault();
    $('#problem-search')?.focus();
    return;
  }
  if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
  const items = [...$('#problem-list').querySelectorAll('.problem-item')];
  const index = items.indexOf(item);
  if (index < 0 || !items.length) return;
  event.preventDefault();
  const next = event.key === 'Home' ? 0
    : event.key === 'End' ? items.length - 1
    : event.key === 'ArrowDown' ? Math.min(items.length - 1, index + 1)
    : Math.max(0, index - 1);
  items[next].focus({ preventScroll: true });
  items[next].scrollIntoView({ block: 'nearest' });
});
for (const button of document.querySelectorAll('.difficulty-tabs button')) {
  button.addEventListener('click', () => {
    state.difficulty = button.dataset.difficulty || '';
    for (const other of document.querySelectorAll('.difficulty-tabs button')) {
      other.setAttribute('aria-pressed', String(other === button));
    }
    updateSearchChrome();
    loadProblems();
  });
}
document.addEventListener('keydown', event => {
  if (event.key !== '/' || event.ctrlKey || event.metaKey || event.altKey) return;
  const target = event.target;
  if (target instanceof Element && target.closest('input, textarea, select, [contenteditable="true"]')) return;
  if (!document.body.classList.contains('practice-page')) return;
  event.preventDefault();
  if (!problemRailWide.matches) {
    if (problemDrawer) {
      problemDrawer.open();
      requestAnimationFrame(() => {
        const input = $('#problem-search');
        input?.focus({ preventScroll: true });
        input?.select();
      });
    } else {
      $('#problems-toggle')?.click();
    }
    return;
  }
  if (railCollapsed()) {
    setProblemRail(false, { focusSearch: true, save: true });
    return;
  }
  $('#problem-search')?.focus();
  $('#problem-search')?.select();
});
$('#problem-more').addEventListener('click', () => {
  if (state.catalogMode) {
    state.limit = (state.limit || 60) + 60;
    renderList();
    updateProblemCount();
    $('#problem-more').hidden = state.limit >= state.total;
    return;
  }
  loadProblems({ append: true });
});
for (const button of document.querySelectorAll('.statement-tabs button')) {
  button.addEventListener('click', () => setTab(button.dataset.tab));
}
$('#test-run').addEventListener('click', runTests);
$('#practice-methods').addEventListener('click', () => {
  const selected = editor?.getSelection?.()?.trim();
  let name = /^[A-Za-z_$][\w$]*$/.test(selected || '') ? selected : '';
  if (!name) {
    const values = editor?.model?.observation?.values;
    name = Array.isArray(values) ? values.at(-1)?.name || '' : '';
  }
  if (!name) { toast('Select a value name, or run an example first.'); return; }
  editor.exploreValue?.(name);
  const peek = resultRail.querySelector('.method-peek');
  peek?.scrollIntoView({block:'center',behavior:'smooth'});
  peek?.querySelector('select')?.focus({preventScroll:true});
});
$('#test-hint').addEventListener('click', nextHint);
$('#test-reveal').addEventListener('click', revealSolution);
$('#briefing-start').addEventListener('click', () => showStage('code', true));
$('#briefing-skip').addEventListener('click', () => showStage('code'));
$('#briefing-back').addEventListener('click', () => showStage('learn', true));
$('#briefing-copy').addEventListener('click', async () => {
  const copied = await copyText($('#briefing-template').textContent || '');
  $('#briefing-copy').textContent = copied ? 'Copied' : 'Copy unavailable';
  setTimeout(() => { $('#briefing-copy').textContent = 'Copy template'; }, 1500);
});
$('#practice-reset').addEventListener('click', () => {
  if (!state.problem || !editor) return;
  editor.setValue(starter(state.problem));
  writeDraft(store, activeDraft?.key || draftKey(), {code: editor.getValue(), cursor: {start: 0, end: 0}, lastRun: null});
  saveStore();
  practiceScene?.clear('Run the restored starter to wake the scene.', editor.getValue());
  queueTrace();
  toast('Starter code restored. Your old draft was overwritten.');
});
document.addEventListener('keydown', event => {
  if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
    event.preventDefault();
    runTests();
  }
});

lazyCoach({
  context: () => {
    const problem = state.problem;
    const code = editor ? editor.getValue() : '';
    const packet = coachEvidencePacket({
      slug: problem?.slug || '',
      code,
      output: state.lastReport || '',
      failedTest: state.lastReport ? 'latest run' : '',
      hintsUsed: state.hintIndex
    });
    return {
      mode: 'practice',
      language: languageSelect.value,
      title: problem ? problem.title : '',
      code,
      selection: editor?.getSelection?.() || '',
      output: state.lastReport,
      ladder: problem ? {given: state.hintIndex, attempts: state.attempts || 0, revealed: true, prompt: problem.title || ''} : null,
      evidencePacket: packet,
      details: problem
        ? [
            `Difficulty: ${problem.difficulty}`,
            `Topics: ${(problem.tags || []).map(tag => tag.name).join(', ')}`,
            `Statement: ${textOf(problem.content || '').slice(0, 1800)}`,
            `Function signature: ${state.plan?.functionName || ''}(${(state.plan?.params || []).map(param => `${param.name}: ${param.type}`).join(', ')})`,
            `Published examples: ${(problem.examples || []).map(example => `${example.input} => ${example.output}`).join(' | ')}`,
            coachLadderContext({
              ladder: {given: state.hintIndex, attempts: state.attempts || 0, revealed: true, prompt: problem.title || ''},
              evidencePacket: packet
            })
          ].join('\n')
        : ''
    };
  },
  insert: text => {
    if (editor) editor.insert(text);
  }
});

const battle=battleRoom(()=>({problem:state.problem?.slug,language:languageSelect.value,source:state.problem?starter(state.problem):'',editor}));
const requested = new URLSearchParams(location.search).get('p');
const requestedLanguage = new URLSearchParams(location.search).get('language');
let last = null;
try { last = JSON.parse(localStorage.getItem(lastKey) || 'null'); } catch {}
if ((!requested || requested === last?.slug) && last?.language && tokenizers[last.language]) languageSelect.value = last.language;
if(requestedLanguage && tokenizers[requestedLanguage]) languageSelect.value=requestedLanguage;
try { if(['ruby','python','javascript'].includes(languageSelect.value) && localStorage.getItem('codefield.trace.enabled')===null){$('#trace-toggle').checked=true;$('#trace-output').hidden=false;} } catch {}
if (requested || last?.slug) window.__initialSlug = requested || last.slug;
if (last && (!requested || requested === last.slug)) { window.__resumeSlug = last.slug; window.__resumeStage = last.stage; }
if (!window.__initialSlug) {
  const starter = nextPathStep('foundations', store.attempts);
  if (starter) window.__initialSlug = starter.slug;
}
updateSearchChrome();
initLibraryLazy({ getEditor: () => editor });
addEventListener('cf:flush-drafts', flushPracticeDraft);
window.codefieldWorkspaceActions = {
  ...(window.codefieldWorkspaceActions || {}),
  run: () => {
    if (!state.problem) return false;
    showStage('code');
    const button = $('#test-run');
    if (!button || button.disabled) return false;
    button.click();
    return true;
  },
  results: () => {
    if (!state.problem) return false;
    showStage('code');
    const paneName = hasPracticeResults() ? 'tests' : 'output';
    showResultPane(paneName);
    const pane = resultPanes[paneName] || resultRail;
    const reveal = () => {
      if (!pane) return;
      pane.scrollIntoView({block: 'nearest', inline: 'nearest', behavior: 'instant'});
      if (!pane.hasAttribute('tabindex')) pane.setAttribute('tabindex', '-1');
      pane.focus?.({preventScroll: true});
    };
    reveal();
    requestAnimationFrame(reveal);
    setTimeout(reveal, 60);
    return true;
  }
};
loadProblems();


const beginnerToggle=document.querySelector('#beginner-toggle'),beginnerGuide=document.querySelector('#beginner-guide');
if(beginnerToggle&&beginnerGuide){
  function setBeginner(enabled){beginnerGuide.hidden=!enabled;beginnerToggle.setAttribute('aria-pressed',String(enabled));try{localStorage.setItem('codefield.beginner.mode',enabled?'1':'0')}catch{}}
  let enabled=false;try{enabled=localStorage.getItem('codefield.beginner.mode')==='1'}catch{}
  setBeginner(enabled);
  beginnerToggle.addEventListener('click',()=>setBeginner(beginnerToggle.getAttribute('aria-pressed')!=='true'));
  document.querySelector('#beginner-hint').addEventListener('click',()=>{nextHint();document.querySelector('#practice-hints')?.scrollIntoView({block:'nearest'})});
}
const focusButton=document.querySelector('#focus-code');
focusButton?.addEventListener('click',()=>setFocusCode(!document.body.classList.contains('practice-code-focus')));
const testStatusNode=document.querySelector('#test-status');
if(testStatusNode){
  new MutationObserver(()=>{const [runState,label]=inferRunState(testStatusNode.textContent || '');setPracticeRun(runState,label);}).observe(testStatusNode,{childList:true,characterData:true,subtree:true});
}
languageSelect.addEventListener('change',()=>{if(strictEnabled)renderStrictReview();});
syncPracticeStatus();
function clearPracticeResults() {
  state.runToken++;
  manualAbort?.abort(); manualAbort = null;
  runner.cancel('Results cleared.');
  manualTraceRunner?.dispose(); manualTraceRunner = null;
  setPracticeRunBusy(false);
  $('#test-run').disabled = false;
  dropPracticeRun('cancelled');
  manualLifecycle.cancel();
  cancelTrace();
  const results = $('#results');
  if (results) {
    results.replaceChildren();
    const empty = document.createElement('div');
    empty.className = 'results-empty';
    empty.textContent = 'Run the examples to see each case, then read the diff instead of guessing.';
    results.append(empty);
  }
  setPracticeResultsState({busy:false,stale:false,banner:''});
  $('#test-status').textContent = 'Results cleared';
  practiceStage?.reset?.('Results cleared');
  progressV2?.update();
}
practiceStage = mountPracticeStage({onClear: clearPracticeResults});
practiceStopButton = document.createElement('button');
practiceStopButton.id = 'stop-run';
practiceStopButton.type = 'button';
practiceStopButton.className = 'text-button run-stop';
practiceStopButton.textContent = 'Stop';
practiceStopButton.hidden = true;
practiceStopButton.setAttribute('aria-label', 'Stop running examples');
practiceStopButton.addEventListener('click', stopPracticeRun);
// Use the existing run action in the same header as the language and files.
const practiceActions = solutionBar.querySelector('.actions');
practiceActions.append($('#test-run'));
practiceActions.insertBefore(practiceStopButton, $('#test-run'));
outputPanel.append($('#results'));
