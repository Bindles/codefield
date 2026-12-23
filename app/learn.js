import { copyText } from './clipboard.js';
import { highlightCode } from './code-tokens.js';
import {mountPaneWidths} from './pane-widths.js';
import {groupStudyTools} from './core-foundation.js';
import {createRunLifecycle, createSelectionEmitter, bindSelectionEvents} from './run-lifecycle.js';
import { withRunContract } from './run-result.js';
import {concepts} from './universal-concepts.js';
import {goVisual} from './go-visual.js';
import {languages,tokenizers,runProgram} from './languages.js';
import {isNativeCodeLanguage, runNativeCode} from './bootdev-runners.js';
import {RUST_ATLAS_HREF, applyRustAtlasVisibility} from './rust-atlas-link.js';
import { curriculum as coreCurriculum, guidedRetryFor } from './curriculum.js';
import { independentChallengeFor } from './independent-challenges.js';
import { curriculumIndex } from './content/curriculum-index.js';
import { hasContentPack, loadTrackCurriculum } from './content/pack-loaders.js';
import { isLearningTrack } from './learn-navigation.js';
import { initialLessonId } from './learn-initial.js';
import { learnPracticeHref, nextLessonStep, resolveLearnContext, rememberLearnContext, recordHubLessonCompletion } from './learn-hub.js';
import { nextAction } from './next-step.js';
import { readLearnerState } from './learner-state.js';
import { learnProgressSnapshot, rustlingsLabSnapshot, saveLearnDraft, saveLearnResume, updateRustlingsLabState } from './learner-state-migrate.js';
import { mountPredictionLock, predictionForLesson } from './prediction-lock.js';
import { mountLearnToday } from './learn-today.js';
import { mountLessonLoop } from './lesson-loop.js';
import { resolveActiveProject } from './active-project.js';
import { coachEvidencePacket, coachLadderContext } from './coach-ladder.js';
import { renderStatus } from './status-view.js';
import { rememberWorkspaceLocation } from './navigation-model.js';
import { sanitizeHtml } from './sanitize.js';
import { lazyCoach } from './lazy-coach.js';
import {publishBrainState} from './brain-model.js';
import {displayErrorText} from '../src/official-error.js';
import {rustCompilerBaseline} from '../src/compiler-baseline.js';
import {applyCompilerBaseline, clearCompilerBaseline, revealCompilerNode} from './compiler-baseline-view.js';
import {errorLinesFor} from './error-lines.js';
import { createMethodCard } from './method-card.js';
import {initLibraryLazy} from './library-loader.js';
import {createLearnPathPicker} from './learn-path-picker.js';
import {rankFor} from './learn-catalog.js';
import {RECALL_UPDATED_EVENT, buildLedgerCards, captureCheckpointOutcome, captureQuizAnswer, completedLessonIds, loadRecallState, questionFingerprint, recallCardId, reconcileRecallCards, saveRecallState} from './recall-model.js';
import {walkthroughFor} from './trace-walkthrough-data.js';
import {mountConceptConstellation} from './learn-constellation.js';
import {lessonSolutions} from './lesson-solutions.js';
import {lessonLanguageNotes} from './lesson-language-notes.js';
import {cLessonSolutions} from './lesson-c-solutions.js';
import {cppLessonSolutions} from './lesson-cpp-solutions.js';
import {goLessonSolutions} from './lesson-go-solutions.js';
import {javaLessonSolutions} from './lesson-java-solutions.js';
import {rustLessonSolutions} from './lesson-rust-solutions.js';
import {csharpLessonSolutions} from './lesson-csharp-solutions.js';
import {MOMENTUM_BADGES, TRIAGE_CATEGORIES, badgeProgress, calibrationNote, claimDailyGoal, ensureMomentum, firstErrorTriage, momentumLine, momentumSignature, nextBadge, nextRepAction, recordRepair, recordScout, repairCandidates} from './rustlings-momentum.js';
import {bossEntry, bossExit, failureTransition, recordTriage, restoreInterruptedBoss, scoutAriaPressed, scoutOptionView} from './rustlings-lab-state.js';

const pathId=new URLSearchParams(location.search).get('path');
if(pathId&&pathId!=='rust-deep'){const back=document.createElement('a');back.href='./learning-paths.html?'+new URLSearchParams({path:pathId,language:new URLSearchParams(location.search).get('language')||'javascript'});back.textContent='← Back to problem path';back.className='offline-link';document.querySelector('.top-right')?.prepend(back);}
const atlasLink=document.createElement('a');
atlasLink.href=RUST_ATLAS_HREF;
atlasLink.textContent='Rust Atlas';
atlasLink.className='rust-atlas-link';
applyRustAtlasVisibility(atlasLink,null);
document.querySelector('.top-right')?.prepend(atlasLink);
const $ = selector => document.querySelector(selector);

// The editor and tracer are the largest parts of Learn. Keep them out of the
// first-load graph: on phones the workbench is display:none until the Code tab
// is opened, and lab checkpoints can wait until they approach the viewport.
let editorModulePromise;
function loadEditorModule() {
  return editorModulePromise ??= import('./workspace-editor.js');
}
const deferredMounts = new Map();
function whenVisible(element, callback, {when} = {}) {
  if (!element) return;
  let done = false;
  let observer;
  let resizeObserver;
  const attempt = () => {
    if (done) return true;
    if (!element.isConnected) {
      deferredMounts.delete(element);
      return false;
    }
    if (when && !when()) return false;
    const style = getComputedStyle(element);
    const rect = element.getBoundingClientRect();
    if (style.display === 'none' || style.visibility === 'hidden' || rect.width < 2 || rect.height < 2) return false;
    done = true;
    deferredMounts.delete(element);
    observer?.disconnect();
    resizeObserver?.disconnect();
    callback();
    return true;
  };
  if (attempt()) return;
  deferredMounts.set(element, attempt);
  ensureDeferredPolling();
  if ('IntersectionObserver' in window) {
    observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      if (attempt()) observer.disconnect();
    }, {rootMargin: '320px'});
    observer.observe(element);
  }
  if ('ResizeObserver' in window) {
    resizeObserver = new ResizeObserver(() => attempt());
    resizeObserver.observe(element);
  }
}
let deferredTimer = null;
let deferredPolls = 0;
function ensureDeferredPolling() {
  if (deferredTimer !== null) return;
  deferredPolls = 0;
  deferredTimer = setInterval(() => {
    flushDeferredMounts();
    deferredPolls += 1;
    if (!deferredMounts.size || deferredPolls >= 20) {
      clearInterval(deferredTimer);
      deferredTimer = null;
    }
  }, 400);
}
function flushDeferredMounts() {
  for (const [element, attempt] of [...deferredMounts]) {
    if (!element.isConnected) deferredMounts.delete(element);
    else attempt();
  }
}
function retryDeferredMounts() {
  flushDeferredMounts();
  requestAnimationFrame(flushDeferredMounts);
  setTimeout(flushDeferredMounts, 120);
}
// Split the workspace only when both panes have room. Keep this query in sync
// with the layout queries in learn-redesign.css.
const LEARN_SPLIT_QUERY = '(min-width: 760px) and (min-height: 520px)';
const desktopWorkbench = window.matchMedia(LEARN_SPLIT_QUERY);
function flushDesktopWorkbench() {
  if (desktopWorkbench.matches) retryDeferredMounts();
}
desktopWorkbench.addEventListener?.('change', flushDesktopWorkbench);
window.addEventListener('resize', flushDesktopWorkbench, {passive: true});
window.addEventListener('orientationchange', flushDesktopWorkbench, {passive: true});

const courseKey=new URLSearchParams(location.search).get('course');
const course='';
const curriculum={
  tracks:[...coreCurriculum.tracks, ...curriculumIndex.tracks],
  lessons:[...coreCurriculum.lessons, ...curriculumIndex.lessons]
};
const lessons = curriculum.lessons;
const byId = new Map(lessons.map(lesson => [lesson.id, lesson]));
const trackById = new Map(curriculum.tracks.map(track => [track.id, track]));
const trackProjects = new Map();
const trackMedia = new Map();
const trackReviews = new Map();
const coreTrackIds = new Set(coreCurriculum.tracks.map(track => track.id));

// A lesson has one working language. Core lessons and reflective lessons are
// authored in JavaScript; content-pack paths keep their track language. Do not
// offer a language switch when the prose, starter, and solution only exist in
// one language.
function fixedLanguageFor(lesson) {
  const track = trackById.get(lesson?.track);
  if (track?.language && Object.hasOwn(languages, track.language)) return track.language;
  if (isLearningTrack(track) || coreTrackIds.has(track?.id)) return 'javascript';
  if (Object.hasOwn(languages, lesson?.language || '')) return lesson.language;
  return 'javascript';
}
// Loaded when the memory deck approaches the viewport. The first lesson paint
// should not wait for 170 KB of prompt/answer metadata.
const recallCards = [];
const ordered = curriculum.tracks.flatMap(track => track.lessonIds.map(id => byId.get(id)).filter(Boolean));

let progress = { completed: {}, drafts: {}, retrievals: {}, labs: {}, awards: {}, xp: 0, combo: 0, bestCombo: 0, lastId: '' };
const savedLabs = rustlingsLabSnapshot(browserStorage());
const savedLearn = learnProgressSnapshot(browserStorage());
progress = { ...progress, completed: savedLearn.completed || {}, drafts: savedLearn.drafts || {}, touchedAt: savedLearn.touchedAt || {}, lastId: savedLearn.lastId || '', retrievals: savedLabs.retrievals || {}, labs: savedLabs.labs || {}, awards: savedLabs.awards || {}, momentum: savedLabs.momentum || undefined, xp: Number(savedLabs.xp) || 0, combo: Number(savedLabs.combo) || 0, bestCombo: Number(savedLabs.bestCombo) || 0 };

let activeId = '';
let activeLesson = null;
let checkpointEditor = null;
const checkpointLifecycle = createRunLifecycle({source:'manual'});
function markErrorLines(editor, result, baseline) {
  if (!editor) return;
  const lines = errorLinesFor(result, baseline);
  if (lines.length) {
    if (editor.showErrorLines) editor.showErrorLines(lines);
    else editor.showErrorLine?.(lines[0]);
  } else if (baseline?.line) editor.showErrorLine?.(baseline.line);
}
const checkpointSelection = createSelectionEmitter({language:()=>checkpointEditor?.getLanguage?.()||''});
let checkpointMountToken = 0;
let checkpointReplay = null;
let conceptConstellation = null;
let labEditors = [];
let learningLoop = null;
let learnToday = null;
let lessonLoop = null;
let predictionLock = null;
let recallDeck = null;
let traceWalkthrough = null;
let closeLessonTrace = null;
let activeCheckpointReplay = null;
let supportMountToken = 0;
let studyToolsSupportAbort = null;
let pathPicker = null;
let momentumHost = null;
let activeHintIndex = 0;
let activeRevealOpen = false;
let momentumSignatureValue = '';
const initialContext = resolveLearnContext({ href: location.href, storage: browserSessionStorage(), lessons: ordered });
const requestedLanguage = initialContext.context.language || (['python','rust','go'].includes(courseKey)?courseKey:'');
let lessonLanguage = Object.hasOwn(languages,requestedLanguage) ? requestedLanguage : 'javascript';
const draftId = id => lessonLanguage === 'javascript' ? id : id + ':' + lessonLanguage + (course ? ':course' : '');
const completionKeys = id => [
  id,
  ...Object.keys(languages).map(language => `${id}:${language}`),
  ...Object.keys(languages).map(language => `${id}:${language}:course`)
];
function isLessonComplete(id) {
  return Boolean(id) && completionKeys(id).some(key => progress.completed[key]);
}
let lastCheck = '';
let focusSnippet = null;
let notebook = null;

const save = () => {
  updateRustlingsLabState(browserStorage(), {
    momentum: progress.momentum,
    labs: progress.labs,
    retrievals: progress.retrievals,
    awards: progress.awards,
    xp: progress.xp,
    combo: progress.combo,
    bestCombo: progress.bestCombo
  });
};

function markComplete(id, silent = false) {
  if (isLessonComplete(id)) return;
  recordHubLessonCompletion(browserStorage(), {lessonId: id, language: lessonLanguage, title: byId.get(id)?.title || ''});
  progress.completed[draftId(id)] = new Date().toISOString();
  progress.touchedAt ||= {};
  progress.touchedAt[id] = progress.completed[draftId(id)];
  awardXp(50, `checkpoint:${draftId(id)}`, 'Checkpoint cleared');
  save();
  pathPicker?.refresh();
  renderProgress();
  conceptConstellation?.update();
  learningLoop?.next?.refresh();
  learningLoop?.map?.refresh();
  learnToday?.refresh?.();
  refreshLessonFooter();
  refreshLessonBridge();
  if (!silent) toast('Checkpoint passed. Lesson marked complete.');
}

function refreshLessonFooter() {
  if (!activeLesson) return;
  const foot = $('#lesson-main .lesson-foot');
  if (foot) foot.replaceWith(footerNode(activeLesson));
}

function refreshLessonBridge() {
  if (!activeLesson) return;
  const host = $('#workbench-body')?.closest('.learn-workbench')?.querySelector(':scope > .checkpoint-actions');
  if (!host) return;
  const challenge = challengeForLesson(activeLesson);
  const practiceLink = host.querySelector('[data-workbench-next-practice]');
  const completed = isLessonComplete(activeLesson.id);
  const solved = challenge ? problemPassed(challenge.slug) : false;
  if (practiceLink && challenge) {
    practiceLink.href = practiceBridgeHref(activeLesson, challenge.slug);
    practiceLink.textContent = `Practice: ${challenge.title} →`;
    practiceLink.hidden = !(completed && !solved);
  }
  let nextLink = host.querySelector('[data-workbench-next-lesson]');
  if (completed && challenge && solved) {
    const step = nextLessonStep({
      sequence: lessonSequence(activeLesson),
      currentLessonId: activeLesson.id,
      track: trackById.get(activeLesson.track),
      tracks: curriculum.tracks,
      hasLesson: lessonId => byId.has(lessonId)
    });
    if (step?.kind === 'lesson') {
      if (!nextLink) {
        nextLink = document.createElement('button');
        nextLink.type = 'button';
        nextLink.className = 'pill-button next-lesson-secondary';
        host.insertBefore(nextLink, host.querySelector('.run-hint'));
      }
      const nextTitle = byId.get(step.lessonId)?.title || '';
      nextLink.dataset.workbenchNextLesson = step.lessonId;
      nextLink.textContent = nextTitle ? `Next lesson: ${nextTitle} →` : step.label;
      nextLink.onclick = () => openLesson(step.lessonId);
      nextLink.hidden = false;
    }
  } else if (nextLink) {
    nextLink.hidden = true;
  }
}

// Lesson labs and snippets predate the Playground's diagnostic card. Give a
// failed run the same source frame and class here. Rust compiler diagnostics
// are deliberately left as the compiler's own text, with no card on top.
const failureCardTokens = new WeakMap();
function beginFailureCardRun(output) {
  if (!output) return 0;
  const token = (failureCardTokens.get(output) || 0) + 1;
  failureCardTokens.set(output, token);
  return token;
}
function appendFailureCard(output, result, code, language) {
  if (!output || !result || result.ok || !code) return;
  // The lab rendered the compiler's own message already. For Rust compiler
  // diagnostics, that is the complete error treatment; the guided card would
  // only repeat it in weaker words.
  if (rustCompilerBaseline(result, language)) return;
  const token = beginFailureCardRun(output);
  const context = {
    error: displayErrorText(result) || 'The snippet failed.',
    code,
    language: language || 'ruby',
    phase: 'run',
    diagnostics: result.diagnostics,
    errorInfo: result.errorInfo
  };
  import('./error-guidance.js').then(({ renderNextMoveCard }) => {
    if (failureCardTokens.get(output) !== token || !output.isConnected) return;
    try {
      const card = renderNextMoveCard(context, {onStrictReview: () => window.codefieldStrictReview?.open?.()});
      if (card) output.append(card);
    } catch {}
  }).catch(() => {});
}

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

function sparkFlash(text) {
  const node = document.createElement('div');
  node.className = 'spark-flash';
  node.textContent = text;
  document.body.append(node);
  setTimeout(() => node.remove(), 1900);
}


function awardXp(points, key, label = 'Spark earned') {
  if (!key || !points) return 0;
  progress.awards ||= {};
  if (progress.awards[key]) return 0;
  const before = rankFor(progress.xp);
  progress.awards[key] = new Date().toISOString();
  progress.xp = Math.max(0, Number(progress.xp) || 0) + points;
  save();
  renderProgress();
  const after = rankFor(progress.xp);
  sparkFlash(after.name !== before.name ? `RANK UP · ${after.name}` : `+${points} ✦`);
  toast(`${label}. +${points} sparks.`);
  return points;
}

function isRustlingsLesson(lesson) {
  const track = trackById.get(lesson?.track);
  return track?.id === 'rustlings-rebuilt'
    || track?.id === 'rustlings-original'
    || /^rl[mo]-/.test(lesson?.id || '');
}

function rustlingsMomentum() {
  const before = progress.momentum?.today;
  progress.momentum = ensureMomentum(progress.momentum);
  if (before && before !== progress.momentum.today) save();
  return progress.momentum;
}

function announceMomentumBadges(unlocked = []) {
  for (const badge of unlocked) {
    sparkFlash(`BADGE · ${badge.label}`);
    toast(`${badge.icon} ${badge.label}. ${badge.detail}`);
  }
}

function scrollToNextRep() {
  const cards = [...document.querySelectorAll('.book-lab')];
  const next = cards.find(card => !card.classList.contains('is-cleared'))
    || cards.find(card => card.dataset.labKey && !progress.labs?.[card.dataset.labKey]?.passed);
  if (next) {
    const details = next.closest('details');
    if (details) details.open = true;
    pendingRepFocus = next.dataset.labKey || '';
    next.scrollIntoView({behavior: 'smooth', block: 'center'});
    const textarea = next.querySelector('textarea');
    if (textarea) {
      const focus = () => {
        textarea.focus({preventScroll: true});
        if (document.activeElement === textarea) pendingRepFocus = '';
      };
      requestAnimationFrame(focus);
      setTimeout(focus, 80);
    }
    return;
  }
  const nextLesson = document.querySelector('.lesson-foot .pill-button.next');
  if (nextLesson) nextLesson.click();
  else toast('All labs in this lesson are cleared. Use the path map for the next mission.');
}

function momentumPanel() {
  const state = rustlingsMomentum();
  const shownDaily = Math.min(state.dailyReps, state.dailyGoal);
  const complete = state.dailyReps >= state.dailyGoal;
  const panel = document.createElement('section');
  panel.className = 'momentum-panel';
  panel.classList.toggle('is-complete', complete);
  panel.setAttribute('aria-labelledby', 'momentum-title');
  const head = document.createElement('div');
  head.className = 'momentum-head';
  const copy = document.createElement('div');
  copy.append(Object.assign(document.createElement('p'), {className: 'eyebrow', textContent: 'REPAIR MOMENTUM'}));
  copy.append(Object.assign(document.createElement('h2'), {id: 'momentum-title', textContent: complete ? 'Loop complete.' : 'Keep the loop small.'}));
  copy.append(Object.assign(document.createElement('p'), {className: 'momentum-copy', textContent: complete
    ? 'You finished today’s goal. Stop here and let the work settle; tomorrow starts a fresh count.'
    : `Predict, repair, calibrate, recover. ${state.dailyGoal} quality reps finish today’s loop.`}));
  if (complete) {
    head.append(copy, Object.assign(document.createElement('span'), {className: 'momentum-done', role: 'status', textContent: '✓ Done for today'}));
  } else {
    const start = Object.assign(document.createElement('button'), {type: 'button', className: 'pill-button next', textContent: 'Start next rep →'});
    start.onclick = scrollToNextRep;
    head.append(copy, start);
  }

  const stats = document.createElement('div');
  stats.className = 'momentum-stats';
  const stat = (value, label, note) => {
    const item = document.createElement('div');
    item.className = 'momentum-stat';
    item.append(Object.assign(document.createElement('strong'), {textContent: value}), Object.assign(document.createElement('span'), {textContent: label}), Object.assign(document.createElement('small'), {textContent: note}));
    return item;
  };
  stats.append(
    stat(`x${state.streak}`, 'repair streak', state.streak ? 'keep it rolling' : 'one pass starts it'),
    stat(`${shownDaily}/${state.dailyGoal}`, 'today’s loop', state.dailyReps >= state.dailyGoal ? 'goal reached' : 'small and finite'),
    stat(String(state.clean), 'clean solves', 'first try, no hint'),
    stat(`x${state.bestStreak}`, 'best streak', 'your record')
  );

  const goal = document.createElement('div');
  goal.className = 'momentum-goal';
  const goalCopy = document.createElement('div');
  goalCopy.className = 'momentum-goal-copy';
  goalCopy.append(Object.assign(document.createElement('span'), {textContent: 'TODAY’S LOOP'}), Object.assign(document.createElement('strong'), {textContent: `${shownDaily} of ${state.dailyGoal}`}));
  const meter = document.createElement('div');
  meter.className = 'momentum-meter';
  meter.setAttribute('role', 'progressbar');
  meter.setAttribute('aria-label', 'Daily repair goal');
  meter.setAttribute('aria-valuemin', '0');
  meter.setAttribute('aria-valuemax', String(state.dailyGoal));
  meter.setAttribute('aria-valuenow', String(shownDaily));
  const fill = document.createElement('i');
  fill.style.width = `${Math.min(100, Math.round((state.dailyReps / state.dailyGoal) * 100))}%`;
  meter.append(fill);
  const meterRow = document.createElement('div');
  meterRow.className = 'momentum-meter-row';
  meterRow.append(meter);
  if (state.dailyGoal <= 8) {
    const pips = document.createElement('div');
    pips.className = 'momentum-pips';
    pips.setAttribute('aria-hidden', 'true');
    for (let index = 0; index < state.dailyGoal; index += 1) {
      pips.append(Object.assign(document.createElement('i'), {className: index < shownDaily ? 'is-done' : ''}));
    }
    meterRow.append(pips);
  }
  goal.append(goalCopy, meterRow, Object.assign(document.createElement('p'), {className: 'momentum-line', textContent: momentumLine(state)}));

  const badges = document.createElement('div');
  badges.className = 'momentum-badges';
  const earned = MOMENTUM_BADGES.filter(badge => state.badges.includes(badge.id));
  for (const badge of earned) {
    const chip = document.createElement('span');
    chip.className = 'momentum-badge is-earned';
    chip.title = badge.detail;
    chip.textContent = `${badge.icon} ${badge.label}`;
    badges.append(chip);
  }
  const next = nextBadge(state);
  if (next) {
    const chip = document.createElement('span');
    chip.className = 'momentum-badge is-next';
    const progress = badgeProgress(state, next);
    chip.textContent = `Next · ${next.icon} ${next.label}${progress ? ` ${progress.text}` : ''}`;
    chip.title = `${next.detail}${progress ? ` (${progress.text})` : ''}`;
    badges.append(chip);
  } else if (earned.length) {
    badges.append(Object.assign(document.createElement('span'), {className: 'momentum-badge is-earned', textContent: '✶ All badges earned'}));
  }
  if (!earned.length) badges.prepend(Object.assign(document.createElement('span'), {className: 'momentum-badge is-muted', textContent: 'Badges unlock from evidence, not repetition.'}));

  const why = document.createElement('details');
  why.className = 'momentum-why';
  why.append(Object.assign(document.createElement('summary'), {textContent: 'Why this loop works'}));
  const list = document.createElement('ul');
  for (const text of [
    'Immediate feedback and a tiny next action keep attention on the repair, not the score.',
    'A prediction and a confidence call before checking turn recognition into retrieval.',
    `The day has a fixed ${state.dailyGoal}-rep stopping point, so progress does not become an infinite scroll.`,
    'Badges and boss rematches are earned from evidence; there are no random loot boxes.'
  ]) list.append(Object.assign(document.createElement('li'), {textContent: text}));
  why.append(list);

  const counts = document.createElement('details');
  counts.className = 'momentum-why';
  counts.append(Object.assign(document.createElement('summary'), {textContent: 'What counts as a quality rep?'}));
  const countsList = document.createElement('ul');
  for (const text of [
    'A first clear counts once, whether it is clean or a recovery.',
    'A boss rematch counts once more when it clears, and the no-hint badge is separate.',
    'Re-checking a cleared lab does not add a rep or farm the one-time bonuses.',
    'Opening a hint removes the clean bonus for that lab, but the repair still counts.'
  ]) countsList.append(Object.assign(document.createElement('li'), {textContent: text}));
  counts.append(countsList);

  panel.append(head, stats, goal, badges, why, counts);
  return panel;
}

function refreshMomentumPanel() {
  if (!momentumHost?.isConnected || !activeLesson) return;
  const state = rustlingsMomentum();
  const signature = momentumSignature(state);
  if (signature === momentumSignatureValue) return;
  momentumSignatureValue = signature;
  refreshRepButtonLabels();
  const open = [...momentumHost.querySelectorAll('details')].map(details => details.open);
  const next = momentumPanel();
  next.querySelectorAll('details').forEach((details, index) => { details.open = Boolean(open[index]); });
  momentumHost.replaceWith(next);
  momentumHost = next;
}

function refreshRepButtonLabels() {
  const state = rustlingsMomentum();
  const action = nextRepAction(state);
  for (const button of document.querySelectorAll('.book-lab-loot .pill-button.next')) {
    button.textContent = action.label;
    button.title = action.title;
  }
}

let momentumClock = 0;
let pendingRepFocus = '';
function startMomentumClock() {
  if (momentumClock) return;
  momentumClock = setInterval(() => {
    if (!momentumHost?.isConnected) return;
    const previous = progress.momentum?.today;
    const state = ensureMomentum(progress.momentum);
    if (state.today !== previous) {
      progress.momentum = state;
      save();
      refreshMomentumPanel();
    }
  }, 60000);
}

function repairScoutNode(section, key, saved, onSolved) {
  const repair = repairCandidates(section.starter, section.solution);
  if (!repair) return null;
  const wrap = document.createElement('section');
  wrap.className = 'book-lab-scout';
  wrap.setAttribute('aria-label', 'Spot the repair prediction');
  const head = document.createElement('div');
  head.className = 'book-lab-scout-head';
  head.append(
    Object.assign(document.createElement('p'), {className: 'book-lab-scout-kicker', textContent: 'SPOT THE REPAIR · PREDICTION'}),
    Object.assign(document.createElement('p'), {className: 'book-lab-scout-copy', textContent: 'Which line is the first place to change? Pick where the smallest edit starts; for an insertion, choose the line it should go before. This is a prediction, not a penalty.'})
  );
  wrap.append(head);
  const options = document.createElement('div');
  options.className = 'book-lab-scout-options';
  options.setAttribute('role', 'group');
  options.setAttribute('aria-label', 'Candidate lines');
  const feedback = document.createElement('p');
  feedback.className = 'book-lab-scout-feedback';
  feedback.setAttribute('role', 'status');
  let solved = Boolean(saved?.scout);
  const buttons = [];
  for (const option of repair.options) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'book-lab-scout-option';
    button.setAttribute('aria-pressed', 'false');
    const lineNumber = document.createElement('span');
    lineNumber.className = 'book-lab-scout-line';
    lineNumber.textContent = `L${option.index + 1}`;
    const line = document.createElement('code');
    line.textContent = option.line.trim() || '(blank line)';
    button.title = option.line.trim();
    button.dataset.optionIndex = String(option.index);
    button.append(lineNumber, line);
    const view = scoutOptionView(option.index, repair.answer, solved);
    button.setAttribute('aria-pressed', scoutAriaPressed(option.index, repair.answer, solved));
    if (view.pressed) {
      button.classList.add('is-correct');
    }
    button.disabled = view.disabled;
    button.onclick = () => {
      if (solved) return;
      if (option.index !== repair.answer) {
        button.classList.add('is-wrong');
        button.disabled = true;
        feedback.textContent = 'Not this one. The first mismatch is elsewhere; compare the shape of each line with the task.';
        return;
      }
      solved = true;
      saved.scout = true;
      save();
      button.classList.add('is-correct');
      for (const other of buttons) {
        const otherView = scoutOptionView(other.dataset.optionIndex, repair.answer, true);
        other.disabled = otherView.disabled;
        other.setAttribute('aria-pressed', scoutAriaPressed(other.dataset.optionIndex, repair.answer, true));
      }
      feedback.textContent = 'Scouted. The smallest repair starts on this line. Now make one change in the editor.';
      const result = recordScout(progress.momentum);
      progress.momentum = result.momentum;
      awardXp(8, `scout:${key}`, 'Repair spotted');
      announceMomentumBadges(result.unlocked);
      onSolved?.();
    };
    buttons.push(button);
    options.append(button);
  }
  if (solved) feedback.textContent = 'Scouted. You already found the first change; keep the repair small.';
  wrap.append(options, feedback);
  return wrap;
}

function confidenceNode(initial, onChange) {
  const row = document.createElement('div');
  row.className = 'book-lab-confidence';
  const label = document.createElement('span');
  label.textContent = 'HOW SURE ARE YOU?';
  const group = document.createElement('div');
  group.className = 'book-lab-confidence-options';
  group.setAttribute('role', 'group');
  group.setAttribute('aria-label', 'Confidence before checking');
  const choices = [
    ['guess', 'Guessing'],
    ['likely', 'Likely'],
    ['certain', 'Certain']
  ];
  const buttons = [];
  for (const [value, text] of choices) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = text;
    button.dataset.confidence = value;
    button.setAttribute('aria-pressed', String(initial === value));
    if (initial === value) button.classList.add('is-on');
    button.onclick = () => {
      for (const other of buttons) {
        const on = other.dataset.confidence === value;
        other.classList.toggle('is-on', on);
        other.setAttribute('aria-pressed', String(on));
      }
      onChange(value);
    };
    buttons.push(button);
    group.append(button);
  }
  row.append(label, group);
  return row;
}

function renderProgress() {
  const activeTrack = activeLesson ? trackById.get(activeLesson.track) : null;
  const trackLabel = activeTrack ? activeTrack.title.replace(/^The\s+/, '').replace(/\s+path$/i, '') : '';
  const trackLessons = activeTrack ? activeTrack.lessonIds.map(id => byId.get(id)).filter(Boolean) : [];
  const scopedLessons = trackLessons.length ? trackLessons : ordered;
  const done = scopedLessons.filter(lesson => isLessonComplete(lesson.id)).length;
  const total = scopedLessons.length;
  const doneGlobal = ordered.filter(lesson => isLessonComplete(lesson.id)).length;
  const percent = total ? Math.round((done / total) * 100) : 0;
  const bar = $('#learn-progress');
  const meter = $('#learn-meter');
  if (bar) bar.style.width = `${percent}%`;
  if (meter) {
    meter.setAttribute('aria-valuenow', String(percent));
    meter.setAttribute('aria-label', activeTrack ? `Progress in ${activeTrack.title}` : 'Lesson progress');
  }
  const paneLabel = $('#pane-progress-label');
  if (paneLabel) {
    paneLabel.textContent = activeTrack ? `${done} / ${total} lessons` : `${doneGlobal} / ${lessons.length} lessons`;
    paneLabel.title = `${doneGlobal} of ${lessons.length} lessons complete overall`;
  }
  pathPicker?.updateSummary();
  updatePathHead();
}

function lessonSequence(lesson) {
  const track = lesson ? trackById.get(lesson.track) : null;
  if (!track) return ordered;
  return track.lessonIds.map(id => byId.get(id)).filter(Boolean);
}

function updatePathHead() {
  const label = $('#path-open-label');
  if (!label) return;
  const track = activeLesson ? trackById.get(activeLesson.track) : null;
  const sequence = lessonSequence(activeLesson);
  label.textContent = track && activeLesson
    ? `${track.title} · ${sequence.indexOf(activeLesson) + 1} of ${sequence.length}`
    : 'Choose a lesson';
}

function retrievalNode(section, lesson, sectionIndex) {
  const card = document.createElement('section');
  card.className = 'lesson-section retrieval';

  const head = document.createElement('div');
  head.className = 'retrieval-head';
  const kicker = document.createElement('p');
  kicker.className = 'eyebrow';
  kicker.textContent = 'RETRIEVAL · CLOSE THE NOTES';
  const title = document.createElement('h4');
  title.textContent = section.title || 'Explain it before you see it';
  const prompt = document.createElement('p');
  prompt.className = 'retrieval-prompt';
  prompt.textContent = section.prompt;
  head.append(kicker, title, prompt);
  if (section.hint) {
    const hint = document.createElement('details');
    hint.className = 'retrieval-hint';
    hint.append(Object.assign(document.createElement('summary'), {textContent: 'Need a nudge?'}), Object.assign(document.createElement('p'), {textContent: section.hint}));
    head.append(hint);
  }

  const field = document.createElement('label');
  field.className = 'retrieval-field';
  field.append(Object.assign(document.createElement('span'), {textContent: 'Your answer, from memory'}));
  const answer = document.createElement('textarea');
  answer.rows = 4;
  answer.placeholder = 'Say it in your own words. A rough answer is more useful than rereading.';
  field.append(answer);
  head.append(field);
  card.append(head);

  const actions = document.createElement('div');
  actions.className = 'retrieval-actions';
  const reveal = document.createElement('button');
  reveal.type = 'button';
  reveal.className = 'pill-button';
  reveal.textContent = 'Reveal the model answer';
  const privacy = document.createElement('span');
  privacy.className = 'retrieval-privacy';
  privacy.textContent = 'Saved on this device only';
  actions.append(reveal, privacy);
  card.append(actions);

  const model = document.createElement('div');
  model.className = 'retrieval-model';
  model.hidden = true;
  model.append(Object.assign(document.createElement('strong'), {textContent: 'MODEL ANSWER'}), Object.assign(document.createElement('div'), {innerHTML: sanitizeHtml(section.answer || '')}));
  const check = document.createElement('div');
  check.className = 'retrieval-check';
  check.hidden = true;
  check.append(Object.assign(document.createElement('p'), {textContent: 'How close were you? Be honest — this is the signal that decides what to review.'}));
  const ratingRow = document.createElement('div');
  ratingRow.className = 'retrieval-ratings';
  const result = document.createElement('p');
  result.className = 'retrieval-result';
  result.setAttribute('role', 'status');
  model.append(check, result);
  card.append(model);

  const key = lesson?.id ? `${lesson.id}:${sectionIndex}` : '';
  if (key) answer.value = typeof progress.retrievals?.[key] === 'string' ? progress.retrievals[key] : '';
  let saveTimer = 0;
  answer.addEventListener('input', () => {
    if (!key) return;
    progress.retrievals[key] = answer.value;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(save, 250);
  });

  const ratings = [
    ['missed', 'Missed it', 'Good catch. Revisit this idea tomorrow and try again before rereading.'],
    ['almost', 'Almost', 'Close. Say the missing piece out loud, then write a one-line correction.'],
    ['solid', 'Got it', 'Solid. Come back tomorrow and answer it again without looking.']
  ];
  const buttons = ratings.map(([id, label, note]) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'retrieval-rating';
    button.textContent = label;
    button.onclick = () => {
      for (const other of buttons) {
        other.disabled = true;
        other.classList.toggle('selected', other === button);
      }
      if (key) progress.retrievals[key + ':grade'] = id;
      save();
      result.textContent = note;
    };
    ratingRow.append(button);
    return button;
  });
  check.append(ratingRow);

  reveal.onclick = () => {
    model.hidden = false;
    check.hidden = false;
    reveal.disabled = true;
    reveal.textContent = 'Answer revealed';
    if (key && progress.retrievals?.[key + ':grade']) {
      const previous = ratings.find(([id]) => id === progress.retrievals[key + ':grade']);
      if (previous) result.textContent = `Last self-check: ${previous[1]}.`;
    }
  };

  return card;
}

function labNode(section, lesson, sectionIndex) {
  const card = document.createElement('section');
  card.className = 'lesson-section book-lab';
  const key = lesson?.id ? `${lesson.id}:${sectionIndex}` : '';
  card.dataset.labKey = key;
  const saved = key ? (progress.labs[key] ||= {}) : null;
  const rustlings = isRustlingsLesson(lesson);
  const repairLab = rustlings && section.title !== 'Exercise · intro1';
  const interrupted = restoreInterruptedBoss(saved);
  const interruptedBoss = Boolean(interrupted);
  let interruptedHintOpen = false;
  if (interrupted) {
    Object.assign(saved, interrupted.saved);
    delete saved.bossBackup;
    interruptedHintOpen = interrupted.hintOpen;
    save();
  }
  let attempts = Number(saved?.attempts) || 0;
  let hintUsed = Boolean(saved?.hintUsed);
  let confidence = saved?.confidence || '';
  let bossMode = false;
  let bossSnapshot = null;

  const head = document.createElement('div');
  head.className = 'book-lab-head';
  const copy = document.createElement('div');
  copy.append(Object.assign(document.createElement('p'), {className: 'book-lab-kicker', textContent: rustlings ? (repairLab ? 'REPAIR MOMENTUM · RUSTLINGS LAB' : 'RUSTLINGS LAB · WELCOME') : 'BOOK LAB · EDITOR CHALLENGE'}));
  copy.append(Object.assign(document.createElement('h4'), {textContent: section.title}));
  copy.append(Object.assign(document.createElement('div'), {className: 'book-lab-task', innerHTML: sanitizeHtml(section.task)}));
  const badge = Object.assign(document.createElement('span'), {className: 'book-lab-badge', textContent: saved?.passed ? 'CLEARED' : 'RUNNABLE'});
  head.append(copy, badge);

  const editorHost = document.createElement('div');
  editorHost.className = 'book-lab-editor';
  const actions = document.createElement('div');
  actions.className = 'book-lab-actions';
  const run = Object.assign(document.createElement('button'), {type: 'button', className: 'pill-button', textContent: 'Run'});
  const check = Object.assign(document.createElement('button'), {type: 'button', className: 'pill-button check', textContent: 'Check it'});
  const reset = Object.assign(document.createElement('button'), {type: 'button', className: 'text-button', textContent: 'Reset'});
  const attemptsLabel = repairLab ? document.createElement('span') : null;
  if (attemptsLabel) attemptsLabel.className = 'book-lab-attempts';
  const updateAttempts = () => {
    if (!attemptsLabel) return;
    attemptsLabel.textContent = bossMode
      ? `BOSS · ${attempts} failed ${attempts === 1 ? 'check' : 'checks'}`
      : attempts
        ? `${attempts} failed ${attempts === 1 ? 'check' : 'checks'}`
        : 'First try';
  };
  updateAttempts();
  actions.append(run, check, reset, ...(attemptsLabel ? [attemptsLabel] : []));
  const hint = document.createElement('details');
  hint.className = 'book-lab-hint';
  hint.append(Object.assign(document.createElement('summary'), {textContent: 'Need a nudge?'}));
  const hintTexts = (section.hints || []).filter(Boolean);
  if (!hintTexts.length) hintTexts.push('Name the input, the transformation, and the output before writing code.');
  for (const text of hintTexts) hint.append(Object.assign(document.createElement('p'), {textContent: text}));
  hint.addEventListener('toggle', () => {
    if (!hint.open || !saved) return;
    hintUsed = true;
    saved.hintUsed = true;
    save();
  });
  if (interruptedHintOpen) hint.open = true;
  const scout = repairLab && key && !saved?.passed ? repairScoutNode(section, key, saved, () => refreshMomentumPanel()) : null;
  const confidenceRow = repairLab && !saved?.passed ? confidenceNode(confidence, value => {
    confidence = value;
    if (saved) saved.confidence = value;
    save();
  }) : null;
  const setConfidence = value => {
    confidence = value;
    for (const button of confidenceRow?.querySelectorAll('button') || []) {
      const on = button.dataset.confidence === value;
      button.classList.toggle('is-on', on);
      button.setAttribute('aria-pressed', String(on));
    }
  };
  const output = document.createElement('pre');
  output.className = 'book-lab-output';
  output.textContent = interruptedBoss
    ? 'Boss rematch was interrupted. Your previous solution and attempt state are back.'
    : saved?.passed ? 'Cleared. Edit the code and run it again if you want a different solution.' : 'Run the starter, then make it match the task.';
  const triageHost = repairLab && !saved?.passed ? document.createElement('section') : null;
  if (triageHost) {
    triageHost.className = 'book-lab-triage';
    triageHost.hidden = true;
    triageHost.setAttribute('aria-label', 'First error triage');
  }
  const loot = document.createElement('div');
  loot.className = 'book-lab-loot';
  loot.hidden = !saved?.passed;
  loot.innerHTML = '<strong>Loot unlocked</strong>' + sanitizeHtml(section.loot);
  let bossButton = null;
  let nextButton = null;
  if (repairLab) {
    const action = nextRepAction(progress.momentum);
    bossButton = Object.assign(document.createElement('button'), {type: 'button', className: 'pill-button boss', textContent: saved?.bossCleared ? 'Boss cleared' : 'Boss rematch'});
    bossButton.disabled = Boolean(saved?.bossCleared);
    nextButton = Object.assign(document.createElement('button'), {type: 'button', className: 'pill-button next', textContent: action.label});
    nextButton.title = action.title;
    nextButton.onclick = scrollToNextRep;
    loot.append(bossButton, nextButton);
  }
  card.append(head, ...(scout ? [scout] : []), editorHost, ...(confidenceRow ? [confidenceRow] : []), actions, hint, output, ...(triageHost ? [triageHost] : []), loot);
  if (saved?.passed) card.classList.add('is-cleared');

  let saveTimer = 0;
  let editor = null;
  run.disabled = true;
  check.disabled = true;
  reset.disabled = true;
  const clearTriage = () => {
    if (!triageHost) return;
    triageHost.hidden = true;
    triageHost.replaceChildren();
  };
  const showTriage = info => {
    if (!repairLab || !saved || !triageHost || saved.passed) return;
    triageHost.hidden = false;
    triageHost.replaceChildren();
    const triageHead = document.createElement('div');
    triageHead.className = 'book-lab-triage-head';
    triageHead.append(
      Object.assign(document.createElement('p'), {className: 'book-lab-triage-kicker', textContent: 'FIRST ERROR · READ BEFORE RETRY'}),
      Object.assign(document.createElement('code'), {className: 'book-lab-triage-line', textContent: info.line})
    );
    const question = document.createElement('p');
    question.className = 'book-lab-triage-question';
    question.textContent = info.id === 'logic'
      ? 'The code runs. Which kind of problem does the mismatch point to?'
      : `The first error${info.code ? ` is ${info.code}` : ''}. What is it asking you to fix?`;
    triageHost.append(triageHead, question);
    const revealTriage = () => requestAnimationFrame(() => {
      const box = triageHost.getBoundingClientRect();
      if (box.top < 0 || box.bottom > window.innerHeight) triageHost.scrollIntoView({block: 'nearest'});
    });
    if (info.id === 'other') {
      triageHost.append(Object.assign(document.createElement('p'), {
        className: 'book-lab-triage-feedback',
        textContent: 'This first error is not in the classifier yet. Read the line above and change one thing; an unlabelled error does not earn a triage bonus.'
      }));
      revealTriage();
      return;
    }
    const options = document.createElement('div');
    options.className = 'book-lab-triage-options';
    options.setAttribute('role', 'group');
    options.setAttribute('aria-label', 'First error cause');
    const feedback = document.createElement('p');
    feedback.className = 'book-lab-triage-feedback';
    feedback.setAttribute('role', 'status');
    const buttons = [];
    for (const category of TRIAGE_CATEGORIES) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'book-lab-triage-option';
      button.textContent = category.label;
      button.onclick = () => {
        if (category.id !== info.id) {
          button.classList.add('is-wrong');
          button.disabled = true;
          feedback.textContent = 'Not that cause. Read the words after the error code; what does the compiler say is missing, mismatched, or moved?';
          return;
        }
        for (const other of buttons) other.disabled = true;
        button.classList.add('is-correct');
        const first = info.id === 'logic' ? 'The program runs; the remaining problem is the output.' : `Correct. ${info.code ? info.code + ' is ' : ''}the first blocker.`;
        feedback.textContent = `${first} Now make the smallest change and check again.`;
        const triaged = recordTriage(saved);
        if (triaged.awarded) {
          Object.assign(saved, triaged.saved);
          save();
          awardXp(3, `triage:${key}`, 'First error triaged');
        }
      };
      buttons.push(button);
      options.append(button);
    }
    if (saved.triage) feedback.textContent = 'You already triaged this lab. Read the first error again, then change one line.';
    triageHost.append(options, feedback);
    revealTriage();
  };
  whenVisible(editorHost, async () => {
    try {
      const {createEditor} = await loadEditorModule();
      if (!editorHost.isConnected || editor) return;
      editor = createEditor(editorHost, {
        language: section.language || 'ruby',
        surface: 'learn',
        value: saved?.code ?? section.starter,
        label: `${lesson?.title || 'Book'} lab`,
        tokenize: tokenizers[section.language || 'ruby'],
        autoIndent: true,
        onChange: value => {
          if (!key || !saved) return;
          saved.code = value;
          progress.labs[key] = saved;
          clearTimeout(saveTimer);
          saveTimer = setTimeout(save, 250);
        }
      });
      labEditors.push(editor);
      run.disabled = false;
      check.disabled = false;
      reset.disabled = false;
      if (pendingRepFocus === key) {
        const focusTarget = editorHost.querySelector('textarea');
        if (focusTarget) {
          const focus = () => {
            focusTarget.focus({preventScroll: true});
            if (document.activeElement === focusTarget) pendingRepFocus = '';
          };
          requestAnimationFrame(focus);
          setTimeout(focus, 80);
        }
        else if (typeof editor.focus === 'function') editor.focus();
      }
    } catch {
      output.textContent = 'The editor could not load. Refresh and try again.';
    }
  });

  const pass = () => {
    if (!key || !saved) return;
    const wasPassed = Boolean(saved.passed);
    const boss = bossMode;
    const clean = attempts === 0 && !hintUsed;
    const recovery = attempts > 0;
    const calibrated = confidence === 'certain' && clean;
    let unlocked = [];
    saved.code = editor?.getValue() || '';
    saved.passed = true;
    saved.passedAt = new Date().toISOString();
    if (repairLab) {
      saved.attempts = attempts;
      saved.hintUsed = hintUsed;
      saved.confidence = confidence;
    }
    progress.labs[key] = saved;
    card.classList.add('is-cleared');
    badge.textContent = 'CLEARED';
    clearTriage();
    loot.hidden = false;
    output.className = 'book-lab-output is-pass';
    if (!repairLab) {
      awardXp(25, `lab:${key}`, 'Book Lab cleared');
      output.textContent = wasPassed ? 'Cleared again. Loot unlocked below.' : 'Cleared. Loot unlocked below.';
      save();
      return;
    }
    if (boss) {
      if (!saved.bossCleared) {
        saved.bossCleared = true;
        const result = recordRepair(rustlingsMomentum(), {clean, calibrated, boss: true});
        progress.momentum = result.momentum;
        unlocked = result.unlocked;
        awardXp(20, `boss:${key}`, 'Boss rematch cleared');
      }
      if (bossSnapshot) bossSnapshot.saved = {...bossSnapshot.saved, bossCleared: true};
      bossButton.disabled = false;
      bossButton.textContent = 'Leave boss rematch';
      output.textContent = clean
        ? 'Boss cleared. No hints, no scouting, first try.'
        : 'Boss cleared. No hints, no scouting, recovered under pressure.';
    } else if (!wasPassed) {
      const result = recordRepair(rustlingsMomentum(), {clean, recovery, calibrated});
      progress.momentum = result.momentum;
      unlocked = result.unlocked;
      awardXp(25, `lab:${key}`, 'Book Lab cleared');
      if (clean) awardXp(10, `clean:${key}`, 'Clean solve');
      if (recovery) awardXp(5, `recovery:${key}`, 'Recovery pass');
      if (calibrated) awardXp(5, `calibrated:${key}`, 'Calibration called');
      const summary = clean ? 'Clean pass. First try, no hint.' : recovery ? 'Recovery pass. The retry is the lesson.' : 'Cleared.';
      const calibration = calibrationNote({clean, confidence});
      output.textContent = `${summary}${calibration ? ` ${calibration}` : ''} Loot unlocked below.`;
    } else {
      output.textContent = 'Cleared again. Use Boss rematch for the no-hint version.';
    }
    const daily = claimDailyGoal(progress.momentum);
    progress.momentum = daily.momentum;
    if (daily.earned) {
      awardXp(15, `daily:${daily.momentum.today}`, 'Daily loop complete');
      sparkFlash(`DAILY LOOP · ${daily.momentum.dailyGoal}/${daily.momentum.dailyGoal}`);
    }
    save();
    announceMomentumBadges(unlocked);
    refreshMomentumPanel();
  };
  run.onclick = async () => {
    if (!editor) return;
    beginFailureCardRun(output);
    run.disabled = true;
    clearCompilerBaseline(output);
    output.className = 'book-lab-output';
    output.textContent = 'Running…';
    const language = section.language || 'ruby';
    const result = withRunContract(await runProgram(language, editor.getValue()), {language, sourceText: editor.getValue()});
    if (result.ok) {
      output.textContent = result.output || '(no output)';
      editor.clearErrorLine?.();
    } else {
      const baseline = applyCompilerBaseline(output, result, language);
      if (!baseline) output.textContent = `${displayErrorText(result) || 'The lab failed.'}${result.output ? `\n${result.output}` : ''}`;
      markErrorLines(editor, result, baseline);
      if (baseline) revealCompilerNode(output);
    }
    output.classList.add(result.ok ? 'is-pass' : 'is-fail');
    appendFailureCard(output, result, editor.getValue(), language);
    run.disabled = false;
  };
  check.onclick = async () => {
    if (!editor) return;
    beginFailureCardRun(output);
    check.disabled = true;
    clearCompilerBaseline(output);
    output.className = 'book-lab-output';
    output.textContent = 'Checking…';
    clearTriage();
    const language = section.language || 'ruby';
    const result = withRunContract(await runProgram(language, editor.getValue()), {language, sourceText: editor.getValue()});
    const failed = (failure, ranButWrong = false) => {
      if (!saved) return false;
      const transition = failureTransition({repairLab, passed: saved.passed, bossMode, attempts, momentum: progress.momentum});
      if (!transition.logged) return false;
      attempts = transition.attempts;
      saved.attempts = attempts;
      progress.momentum = transition.momentum;
      if (transition.refreshPanel) refreshMomentumPanel();
      save();
      showTriage(firstErrorTriage(failure, ranButWrong));
      updateAttempts();
      return true;
    };
    if (!result.ok) {
      const logged = failed(result);
      const baseline = applyCompilerBaseline(output, result, language);
      if (!baseline) output.textContent = `${displayErrorText(result) || 'The lab failed.'}${result.output ? `\n${result.output}` : ''}`;
      markErrorLines(editor, result, baseline);
      if (baseline) revealCompilerNode(output);
      output.classList.add('is-fail');
      appendFailureCard(output, result, editor.getValue(), language);
      toast(logged
        ? (attempts === 1 ? 'Attempt 1 logged. Read the first failing line, then make one smaller change.' : 'Still not it. Read the first failing line; keep the next change small.')
        : 'This replay did not change momentum. Fix the first failing line; your cleared record stays intact.');
    } else if (section.match === 'contains'
      ? (result.output || '').includes(section.expected)
      : (result.output || '').trim() === section.expected.trim()) {
      pass();
    } else {
      const logged = failed(result, true);
      clearCompilerBaseline(output);
      editor.clearErrorLine?.();
      output.textContent = section.match === 'contains'
        ? `One of the exercise checks did not pass.\n\nGot:\n${result.output || '(no output)'}`
        : `Expected:\n${section.expected}\n\nGot:\n${result.output || '(no output)'}`;
      output.classList.add('is-fail');
      toast(logged
        ? (attempts === 1 ? 'Attempt 1 logged. Compare the expected and actual output line by line.' : 'Close. Compare the expected and actual output line by line; change one thing.')
        : 'This replay did not change momentum. Compare the expected and actual output; your cleared record stays intact.');
    }
    check.disabled = false;
  };
  if (bossButton) bossButton.onclick = () => {
    if (!editor || !repairLab) return;
    if (bossMode) {
      bossMode = false;
      card.classList.remove('is-boss');
      if (bossSnapshot) {
        const restored = bossExit(saved, bossSnapshot);
        bossSnapshot = null;
        if (restored) {
          editor.setValue(restored.code);
          attempts = restored.attempts;
          hintUsed = restored.hintUsed;
          setConfidence(restored.confidence);
          hint.open = restored.hintOpen;
          if (saved && restored.saved) {
            Object.assign(saved, restored.saved);
            delete saved.bossBackup;
          }
          progress.labs[key] = saved;
          updateAttempts();
        }
      }
      bossButton.disabled = Boolean(saved?.bossCleared);
      bossButton.textContent = saved?.bossCleared ? 'Boss cleared' : 'Boss rematch';
      clearTriage();
      clearCompilerBaseline(output);
      editor.clearErrorLine?.();
      output.className = 'book-lab-output';
      output.textContent = 'Boss rematch left. Your previous solution and state are back.';
      save();
      return;
    }
    const currentCode = editor.getValue();
    const entry = bossEntry({code: currentCode, attempts, hintUsed, confidence, hintOpen: hint.open, saved});
    bossSnapshot = entry.snapshot;
    bossMode = true;
    attempts = entry.attempts;
    hintUsed = entry.hintUsed;
    setConfidence(entry.confidence);
    if (saved) {
      Object.assign(saved, {code: entry.snapshot.code, bossBackup: entry.backup, attempts: 0, hintUsed: false, confidence: ''});
    }
    updateAttempts();
    editor.setValue(section.starter);
    hint.open = false;
    clearTriage();
    card.classList.add('is-boss');
    bossButton.textContent = 'Boss rematch active';
    clearCompilerBaseline(output);
    editor.clearErrorLine?.();
    output.className = 'book-lab-output';
    output.textContent = 'Boss rematch: starter restored. No hints, no scouting, one clean pass.';
    save();
  };
  reset.onclick = () => {
    if (!editor) return;
    editor.setValue(section.starter);
    attempts = 0;
    hintUsed = false;
    setConfidence('');
    clearTriage();
    if (saved) {
      Object.assign(saved, {code: section.starter, ...(repairLab ? {attempts: 0, hintUsed: false, confidence: ''} : {})});
    }
    updateAttempts();
    clearCompilerBaseline(output);
    editor.clearErrorLine?.();
    output.className = 'book-lab-output';
    output.textContent = 'Starter restored. Make one change and run it.';
    save();
  };
  return card;
}

function sectionNode(section, lesson = null, sectionIndex = -1) {
  if (section.type === 'lab') return labNode(section, lesson, sectionIndex);
  if (section.type === 'retrieval') return retrievalNode(section, lesson, sectionIndex);
  if (section.type === 'prose') {
    const node = document.createElement('section');
    node.className = 'lesson-section lesson-prose';
    node.innerHTML = sanitizeHtml(section.html);
    return node;
  }
  if (section.type === 'callout') {
    const node = document.createElement('aside');
    node.className = `lesson-section lesson-callout lesson-callout--${section.tone || 'tip'}`;
    if (section.title) {
      const title = document.createElement('strong');
      title.textContent = section.title;
      node.append(title);
    }
    const body = document.createElement('div');
    body.innerHTML = sanitizeHtml(section.html);
    node.append(body);
    return node;
  }
  if (section.type === 'code') {
    const language = section.language || course || 'javascript';
    const lessonId = lesson?.id || activeLesson?.id || '';
    const editable = Object.hasOwn(languages, language);
    const figure = document.createElement('figure');
    figure.className = 'lesson-section snippet';
    const bar = document.createElement('div');
    bar.className = 'snippet-bar';
    const label = document.createElement('strong');
    label.textContent = section.label || languages[language] || 'Code';
    const run = document.createElement('button');
    run.type = 'button';
    run.className = 'pill-button';
    run.textContent = 'Run';
    const copy = document.createElement('button');
    copy.type = 'button';
    copy.className = 'text-button';
    copy.textContent = 'Copy';
    copy.onclick = async () => {
      const copied = await copyText(section.code);
      copy.textContent = copied ? 'Copied' : 'Copy unavailable';
      setTimeout(() => { copy.textContent = 'Copy'; }, 1400);
    };
    const ask = document.createElement('button');
    ask.type = 'button';
    ask.className = 'text-button';
    ask.textContent = 'Ask coach';
    ask.onclick = () => {
      focusSnippet = section.code;
      coach.open();
      coach.ask('Explain this example in plain language, then ask me one question about it.');
    };
    const openButton = document.createElement('button');
    openButton.type = 'button';
    openButton.className = 'text-button';
    openButton.textContent = 'Open in editor';
    openButton.onclick = () => {
      ensureNotebook()
        .then(instance => instance.open(section.code, `${activeLesson?.title || 'Lesson'} · ${section.caption || 'example'}`, section.language || course || 'javascript'))
        .catch(() => toast('The notebook could not load. Refresh and try again.'));
    };
    const readOnly = document.createElement('span');
    readOnly.className = 'lesson-language-note';
    readOnly.textContent = 'Read only';
    if (section.runnable === false) bar.append(label, ask, copy, readOnly);
    else bar.append(label, ...(editable ? [openButton] : []), ask, copy, run);
    const pre = document.createElement('pre');
    const code = document.createElement('code');
    code.innerHTML = highlightCode(section.code, language);
    pre.append(code);
    const caption = document.createElement('figcaption');
    caption.className = 'snippet-caption';
    caption.textContent = section.caption || '';
    if (!section.caption) caption.hidden = true;
    const output = document.createElement('div');
    output.className = 'snippet-output';
    output.setAttribute('role', 'status');
    figure.append(bar, pre, caption, output);
    if (section.runnable !== false && ['javascript', 'python', 'ruby', 'go', 'bash', 'shell', 'git', 'sql'].includes(language)) {
      const trace = document.createElement('button');
      trace.type = 'button';
      trace.className = 'text-button lesson-trace-toggle';
      trace.textContent = '◇ Trace example';
      trace.setAttribute('aria-expanded', 'false');
      const traceHost = document.createElement('div');
      traceHost.className = 'lesson-trace';
      traceHost.hidden = true;
      trace.onclick = async () => {
        const wasOpen = !traceHost.hidden;
        closeLessonTrace?.();
        if (wasOpen) return;
        const controller = new AbortController();
        let scene;
        closeLessonTrace = () => {
          closeLessonTrace = null;
          controller.abort();
          scene?.destroy();
          traceHost.hidden = true;
          traceHost.replaceChildren();
          trace.setAttribute('aria-expanded', 'false');
          trace.textContent = '◇ Trace example';
        };
        traceHost.hidden = false;
        trace.setAttribute('aria-expanded', 'true');
        trace.textContent = '◇ Close trace';
        const status = document.createElement('p');
        status.setAttribute('role', 'status');
        status.textContent = 'Recording this example…';
        traceHost.append(status);
        try {
          const [{recordExecution}, {mountExecutionScene}] = await Promise.all([
            import('./record-trace.js'), import('./execution-scene.js')
          ]);
          if (controller.signal.aborted) return;
          const result = await recordExecution(null, language, section.code, {signal: controller.signal, lessonId, fixtureId: '', sectionIndex});
          if (controller.signal.aborted) return;
          const traceData = result.trace;
          status.textContent = result.error ? `Run ended with an error. ${result.error}`
            : traceData?.truncated?.steps ? 'Showing the first recorded steps. This run hit the trace limit.' : '';
          if (!traceData?.steps.some(step => !['start', 'end'].includes(step.event))) {
            if (!status.textContent) status.textContent = 'This example did not capture any execution steps. Run it to see the output.';
            return;
          }
          scene = mountExecutionScene(traceHost, {
            title: 'Example trace', subtitle: 'Step through the code and watch what changes.', captions: true
          });
          scene.setTrace(traceData, {startAt: 0});
        } catch {
          if (!controller.signal.aborted) status.textContent = 'The trace could not load. Close it and try again, or use Run to see the output.';
        }
      };
      bar.insertBefore(trace, run);
      figure.append(traceHost);
    }
    run.onclick = async () => {
      beginFailureCardRun(output);
      run.disabled = true;
      clearCompilerBaseline(output);
      output.textContent = 'Running…';
      output.classList.remove('error');
      const snippetLanguage = section.language || course || 'javascript';
      const native = isNativeCodeLanguage(snippetLanguage);
      const raw = native
        ? await runNativeCode(snippetLanguage, section.code, {lessonId, sectionIndex})
        : await runProgram(snippetLanguage, section.code);
      const result = withRunContract(raw, {language: snippetLanguage, sourceText: section.code});
      if (result.ok) output.textContent = [result.output, result.value && result.value !== 'undefined' ? `⇒ ${result.value}` : ''].filter(Boolean).join('\n') || '(no output)';
      else if (native) {
        output.textContent = result.output || result.error || 'The snippet failed.';
      } else {
        const baseline = applyCompilerBaseline(output, result, snippetLanguage);
        if (!baseline) output.textContent = `${displayErrorText(result) || result.error || 'The snippet failed.'}${result.output ? `\n${result.output}` : ''}`;
        if (baseline) revealCompilerNode(output);
      }
      output.classList.toggle('error', !result.ok);
      if (!native) appendFailureCard(output, result, section.code, snippetLanguage);
      run.disabled = false;
    };
    return figure;
  }
  if (section.type === 'quiz') {
    const card = document.createElement('section');
    card.className = 'lesson-section quiz';
    const title = document.createElement('h4');
    title.textContent = section.question;
    const options = document.createElement('div');
    options.className = 'quiz-options';
    const explain = document.createElement('p');
    explain.className = 'quiz-explain';
    explain.hidden = true;
    explain.textContent = section.explain || '';
    const buttons = (section.options || []).map((option, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'quiz-option';
      const letter = document.createElement('b');
      letter.textContent = String.fromCharCode(65 + index);
      const text = document.createElement('span');
      text.textContent = option;
      button.append(letter, text);
      button.onclick = () => {
        for (const [position, other] of buttons.entries()) {
          other.disabled = true;
          if (position === section.answer) other.classList.add('correct');
          else if (position === index) other.classList.add('wrong');
        }
        explain.hidden = false;
        explain.textContent = `${index === section.answer ? 'Correct. ' : `Not quite — the answer is ${String.fromCharCode(65 + section.answer)}. `}${section.explain || ''}`;
        if (lesson && sectionIndex >= 0) {
          let storage = null;
          try { storage = window.localStorage; } catch {}
          const cardId = recallCardId(lesson.id, sectionIndex);
          const captured = captureQuizAnswer(storage, cardId, index, index === section.answer, undefined, {fingerprint: questionFingerprint(section.question)});
          if (index === section.answer) {
            progress.combo = Math.max(0, Number(progress.combo) || 0) + 1;
            progress.bestCombo = Math.max(Number(progress.bestCombo) || 0, progress.combo);
            awardXp(5 + Math.min(progress.combo, 5) * 2, `quiz:${cardId}`, `Combo x${progress.combo}`);
          } else {
            progress.combo = 0;
            save();
            renderProgress();
          }
          if (captured?.saved && !card.querySelector('.quiz-recall-note')) {
            card.append(Object.assign(document.createElement('p'), {className: 'quiz-recall-note', textContent: 'Saved to your recall deck.'}));
          }
          if (captured?.saved) window.dispatchEvent(new Event(RECALL_UPDATED_EVENT));
        }
      };
      return button;
    });
    options.append(...buttons);
    card.append(title, options, explain);
    return card;
  }
  return null;
}

function comparison(expect, output) {
  const text = String(output || '');
  if (expect.kind === 'output') return text.trim() === String(expect.value).trim();
  if (expect.kind === 'contains') return (expect.values || []).every(value => text.includes(value));
  if (expect.kind === 'regex') {
    try {
      return new RegExp(expect.pattern, expect.flags || '').test(text);
    } catch {
      return false;
    }
  }
  return null;
}

function expectationText(expect) {
  if (expect.kind === 'output') return `Expected output:\n${expect.value}`;
  if (expect.kind === 'contains') return `Output should include: ${(expect.values || []).join(' · ')}`;
  if (expect.kind === 'regex') return `Output should match /${expect.pattern}/${expect.flags || ''}`;
  return 'This checkpoint is reviewed by you, or by the coach.';
}

function challengeForLesson(lesson) {
  if (!lesson?.problem) return null;
  const challenge = independentChallengeFor(lesson.problem);
  return {
    slug: lesson.problem,
    title: challenge?.title || String(lesson.problem).replaceAll('-', ' '),
    difficulty: challenge?.difficulty || lesson.level || 'Easy'
  };
}

function problemPassed(slug) {
  if (!slug) return false;
  try {
    if (readLearnerState(browserStorage())?.progress?.problems?.[slug]?.passed) return true;
  } catch {}
  return Boolean(practiceAttempts()?.[slug]?.passed);
}

function practiceBridgeHref(lesson, slug) {
  return learnPracticeHref({
    lessonId: lesson.id,
    problem: slug,
    language: fixedLanguageFor(lesson) || lessonLanguage,
    fromHref: location.href,
    storage: browserSessionStorage()
  });
}

function practiceNode(lesson) {
  if (!lesson.problem) return null;
  const challenge = challengeForLesson(lesson);
  const card = document.createElement('section');
  card.className = 'lesson-section lesson-callout lesson-callout--tip';
  card.dataset.practiceBridge = challenge.slug;
  const eyebrow = document.createElement('p');
  eyebrow.className = 'eyebrow';
  eyebrow.textContent = 'APPLY IT';
  const title = document.createElement('h3');
  title.textContent = 'Take the idea for a run';
  const text = document.createElement('p');
  text.textContent = challenge.title
    ? `Solve a related challenge on your own in Practice: ${challenge.title}. The judge runs the same language as this lesson.`
    : 'Open the matching challenge in the problem workspace. The judge runs the same language as this lesson.';
  const link = document.createElement('a');
  link.className = 'pill-button';
  link.dataset.practiceBridge = challenge.slug;
  link.textContent = challenge.title ? `Open the challenge: ${challenge.title} →` : 'Open the challenge →';
  link.href = practiceBridgeHref(lesson, challenge.slug);
  card.append(eyebrow, title, text, link);
  return card;
}

function browserStorage() {
  try { return window.localStorage; } catch { return null; }
}

function browserSessionStorage() {
  try { return window.sessionStorage; } catch { return null; }
}

function practiceAttempts() {
  try {
    return JSON.parse(localStorage.getItem('codefield.practice.v1') || '{}').attempts || {};
  } catch {
    return {};
  }
}

function masteryStages() {
  const attempts = practiceAttempts();
  const cards = recallCards;
  return curriculum.tracks.flatMap(track => {
    const problemSlugs = track.lessonIds.map(id => byId.get(id)?.problem).filter(Boolean);
    const stages = Array.isArray(track.stages) && track.stages.length
      ? track.stages
      : [{ title: track.title, lessonIds: track.lessonIds, problemSlugs }];
    return stages.map((stage, index) => {
      const lessonIds = stage.lessonIds || [];
      const firstLesson = lessonIds[0];
      return {
        id: `${track.id}::${index}`,
        title: stage.title || track.title,
        lessonIds,
        problemSlugs: Array.isArray(stage.problemSlugs) && stage.problemSlugs.length
          ? stage.problemSlugs
          : lessonIds.map(id => byId.get(id)?.problem).filter(Boolean),
        href: firstLesson ? `./learn.html?${new URLSearchParams({lesson: firstLesson, language: isLearningTrack(track) ? 'javascript' : (track.language || lessonLanguage)})}` : '',
        attempts,
        cards
      };
    });
  });
}

function learnLoopOptions(lesson) {
  const storage = browserStorage();
  const recallState = loadRecallState(storage);
  if (recallCards.length) {
    const reconciled = reconcileRecallCards(recallState, recallCards);
    if (reconciled.migrated.length || reconciled.rejected.length) saveRecallState(storage, recallState);
  }
  // 2.0 evidence lives in the shared learner ledger; merge its activity and
  // progress into the loop options so Today can name real weak concepts.
  const ledger = readLearnerState(storage);
  const state = {
    ...recallState,
    // The shared ledger is version 1; recall state is version 2. Passing the
    // ledger's version keeps listLearningEvidence() able to read activity.
    version: ledger.version || 1,
    activity: ledger.activity || {},
    progress: ledger.progress || {}
  };
  const cards = [...recallCards, ...buildLedgerCards(state)];
  const completed = completedLessonIds(progress);
  const currentChallenge = challengeForLesson(lesson);
  const currentNeedsPractice = Boolean(currentChallenge && completed.has(lesson.id) && !problemPassed(currentChallenge.slug));
  const nextProblemLesson = currentNeedsPractice
    ? null
    : ordered.find(item => {
        const challenge = challengeForLesson(item);
        return Boolean(challenge && !completed.has(item.id) && !problemPassed(challenge.slug));
      });
  const nextProblem = currentNeedsPractice
    ? {
        slug: currentChallenge.slug,
        title: currentChallenge.title,
        stage: lesson.title,
        difficulty: currentChallenge.difficulty,
        lessonId: lesson.id
      }
    : nextProblemLesson
      ? (() => {
          const challenge = challengeForLesson(nextProblemLesson);
          return {
            slug: challenge.slug,
            title: challenge.title,
            stage: nextProblemLesson.title,
            difficulty: challenge.difficulty,
            lessonId: nextProblemLesson.id
          };
        })()
      : null;
  return {
    state,
    cards,
    lessons: ordered,
    completedIds: completed,
    currentLessonId: lesson.id,
    path: nextProblem ? {
      title: 'Learn',
      nextProblem
    } : null,
    attempts: practiceAttempts(),
    language: lessonLanguage,
    activeProject: resolveActiveProject({progress, now: Date.now()}),
    plan: null,
    hrefs: {recall: './learn.html?recall=1', learn: './learn.html', practice: './problems-v2.html', bug: './bug-hunt.html'}
  };
}

let deferredCssPromise = null;
function enableDeferredLink(link) {
  if (!link) return Promise.resolve(true);
  if (!link.disabled) return Promise.resolve(true);
  return new Promise(resolve => {
    const done = event => {
      link.removeEventListener('load', done);
      link.removeEventListener('error', done);
      if (event.type === 'error') {
        link.disabled = true;
        resolve(false);
        return;
      }
      resolve(true);
    };
    link.addEventListener('load', done);
    link.addEventListener('error', done);
    link.disabled = false;
  });
}

function loadDeferredLearnCss() {
  if (deferredCssPromise) return deferredCssPromise;
  const links = [...document.querySelectorAll('link[data-deferred]')];
  if (!links.length) return Promise.resolve(false);
  if (links.every(link => !link.disabled)) return Promise.resolve(true);
  deferredCssPromise = Promise.all(links.map(enableDeferredLink)).then(results => {
    const ok = results.every(Boolean);
    // A failed sheet must not mount an unstyled panel. Leave the loader
    // retryable and let the caller show its own message.
    if (!ok) deferredCssPromise = null;
    return ok;
  });
  return deferredCssPromise;
}

function prerequisiteNode(lesson) {
  const items = (Array.isArray(lesson?.prerequisites) ? lesson.prerequisites : [])
    .map(item => typeof item === 'string' ? {text: item, lessonId: null} : item)
    .filter(item => item && String(item.text || '').trim());
  if (!items.length) return null;
  const section = document.createElement('section');
  section.className = 'lesson-section lesson-callout lesson-callout--note lesson-prerequisites';
  section.dataset.lessonPrerequisites = lesson.id;
  section.setAttribute('aria-label', 'Prerequisites');
  const eyebrow = document.createElement('p');
  eyebrow.className = 'eyebrow';
  eyebrow.textContent = 'PREREQUISITES';
  section.append(eyebrow);
  for (const item of items) {
    const row = document.createElement('p');
    row.className = 'lesson-prerequisite';
    row.style.margin = '0';
    row.append(document.createTextNode(String(item.text).trim()));
    const prior = item.lessonId ? byId.get(item.lessonId) : null;
    if (prior) {
      const link = document.createElement('a');
      link.className = 'lesson-prerequisite-link';
      link.dataset.prerequisiteLink = prior.id;
      link.href = './learn.html?' + new URLSearchParams({lesson: prior.id, language: lessonLanguage});
      link.textContent = `Review: ${prior.title}`;
      link.addEventListener('click', event => {
        if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        openLesson(prior.id);
      });
      row.append(' ', link);
    }
    section.append(row);
  }
  return section;
}

function renderLesson() {
  studyToolsSupportAbort?.abort();
  studyToolsSupportAbort = null;
  const lesson = activeLesson;
  const main = $('#lesson-main');
  const workbench = $('#workbench-body');
  const workbenchHost = workbench?.closest('.learn-workbench');
  workbenchHost?.querySelector(':scope > .checkpoint-actions')?.remove();
  if (checkpointEditor) checkpointEditor.destroy();
  checkpointEditor = null;
  checkpointReplay?.destroy();
  checkpointReplay = null;
  conceptConstellation?.destroy();
  conceptConstellation = null;
  for (const editor of labEditors) editor.destroy();
  labEditors = [];
  learningLoop?.destroy();
  learningLoop = null;
  learnToday?.destroy();
  learnToday = null;
  lessonLoop?.destroy();
  lessonLoop = null;
  predictionLock?.destroy();
  predictionLock = null;
  recallDeck = null;
  traceWalkthrough?.destroy();
  traceWalkthrough = null;
  closeLessonTrace?.();
  activeCheckpointReplay?.destroy();
  activeCheckpointReplay = null;
  momentumHost = null;
  momentumSignatureValue = '';
  main.replaceChildren();
  if (workbench) workbench.replaceChildren();
  if (!lesson) return;
  document.title = `${lesson.title} — Codefield`;

  const top = document.createElement('div');
  top.className = 'lesson-top';
  const track = trackById.get(lesson.track);
  const learningPath = isLearningTrack(track);
  // The prose, examples, starter, and solution for a lesson are authored in
  // one language. Pin the editor to it so a stale language query string cannot
  // open an empty checkpoint or show JavaScript prose as Ruby.
  const fixedLanguage = fixedLanguageFor(lesson);
  if (fixedLanguage) lessonLanguage = fixedLanguage;
  const crumb = document.createElement('span');
  crumb.className = 'crumb';
  const pathSequence = lessonSequence(lesson);
  crumb.textContent = `${track?.title || 'Lesson'} / Lesson ${pathSequence.indexOf(lesson) + 1} of ${pathSequence.length}`;
  const level = document.createElement('span');
  level.className = `chip chip--${lesson.level === 'beginner' ? 'easy' : lesson.level === 'advanced' ? 'hard' : 'medium'}`;
  level.textContent = lesson.level;
  const minutes = document.createElement('span');
  minutes.className = 'chip chip--muted';
  minutes.textContent = `${lesson.minutes} min`;
  top.append(crumb, level, minutes);
  if (learningPath) {
    const lab = document.createElement('a');
    lab.className = 'chip chip--muted lesson-lab-chip';
    lab.href = './learning-lab.html';
    lab.textContent = 'Learning Lab →';
    top.append(lab);
  }
  if (isLessonComplete(lesson.id)) {
    const done = document.createElement('span');
    done.className = 'chip chip--easy';
    done.textContent = '✓ complete';
    top.append(done);
  }

  const title = document.createElement('h1');
  title.textContent = lesson.title;
  const summary = document.createElement('p');
  summary.className = 'lesson-summary';
  summary.textContent = lesson.summary;

  const objectives = document.createElement('ul');
  objectives.className = 'objectives';
  for (const objective of lesson.objectives || []) {
    const item = document.createElement('li');
    item.textContent = objective;
    objectives.append(item);
  }
  const languageBar = document.createElement('p');
  languageBar.className = 'lesson-language-note lesson-language-locked';
  languageBar.textContent = track?.language && Object.hasOwn(languages, track.language)
    ? `This path uses ${languages[fixedLanguage]}.`
    : 'Examples and checkpoint use JavaScript.';
  if (learningPath) main.append(top, title, summary, objectives);
  else main.append(top, title, summary, languageBar, objectives);
  loadDeferredLearnCss().catch(() => {});

  const prerequisites = prerequisiteNode(lesson);
  if (prerequisites) main.append(prerequisites);

  // A prediction lock is a small guess-first step. It never gates the
  // checkpoint Run button and writes one predict evidence event to the ledger.
  const prediction = predictionForLesson(lesson);
  if (prediction) {
    const predictionHost = document.createElement('div');
    predictionHost.className = 'lesson-prediction-host';
    main.append(predictionHost);
    predictionLock = mountPredictionLock(predictionHost, {
      lock: prediction,
      storage: browserStorage(),
      onEvidence: () => {
        learningLoop?.next?.refresh?.();
        learningLoop?.map?.refresh?.();
        learnToday?.refresh?.();
        try { window.dispatchEvent(new Event(RECALL_UPDATED_EVENT)); } catch {}
      }
    });
    // The card styles live in the deferred Learn sheet; fetch it on demand.
    loadDeferredLearnCss().catch(() => {});
  }

  // Learning to Learn is reading-first. Its authored notes should be the first
  // thing after the orientation, not a collapsed appendix below the practice
  // boards.
  const walkthrough=document.createElement('details');walkthrough.className='lesson-walkthrough';
  const walkthroughTitle=document.createElement('summary');
  if (learningPath) {
    walkthrough.open = true;
    walkthroughTitle.textContent = 'Lesson notes and practice';
    walkthrough.append(walkthroughTitle);
    main.append(walkthrough);
  } else {
    walkthroughTitle.textContent='Worked examples and quiz · ' + (languages[fixedLanguage] || 'Code');
    walkthrough.append(walkthroughTitle);
    // Reading-first paths show the concept, worked example, trace, quiz, and
    // recall before the practice handoff. The content pack carries the flag.
    if (track?.notesFirst || !completedLessonIds(progress).has(lesson.id)) walkthrough.open = true;
  }

  // The constellation maps programming concepts, so it would be noise on the
  // Learning to Learn path. Keep the reading surface focused there.
  if (track?.language !== 'learning') {
    const constellationHost = document.createElement('div');
    constellationHost.className = 'lesson-constellation-host';
    main.append(constellationHost);
    conceptConstellation = mountConceptConstellation(constellationHost, {
      concepts,
      lessons,
      currentLesson: lesson,
      getCompletedIds: () => completedLessonIds(progress)
    });
  }

  // The Script Board's drag-and-drop formula, applied to the lesson at hand.
  // Core lessons and SDK-authored tutorials share the board, but keep separate
  // persisted rituals so switching surfaces never overwrites a learner's plan.
  const recallHost = document.createElement('div');
  recallHost.className = 'lesson-recall-deck';
  const sequence = lessonSequence(lesson);
  const lessonIndex = sequence.indexOf(lesson);
  const nextLesson = sequence[lessonIndex + 1];
  const nextRecall = nextLesson ? {
    href: './learn.html?' + new URLSearchParams({lesson: nextLesson.id, language: lessonLanguage}),
    label: `Next: ${nextLesson.title}`
  } : null;
  recallHost.innerHTML = '<p class="recall-deck-loading" role="status">Loading your memory loop…</p>';
  main.append(recallHost);

  const supportToken = ++supportMountToken;
  learningLoop = null;
  recallDeck = null;
  const loopHost = document.createElement('div');
  loopHost.className = 'lesson-learning-loop';
  main.append(loopHost);

  const recallRequested = new URLSearchParams(location.search).get('recall') === '1';
  let recallLoadStarted = false;
  const loadRecallDeck = async () => {
    if (recallLoadStarted) return;
    recallLoadStarted = true;
    try {
      const [{ recallCards: cards }, { mountRecallDeck }] = await Promise.all([
        import('./content/recall-index.js'),
        import('./recall-deck.js')
      ]);
      const stylesReady = await loadDeferredLearnCss();
      if (!stylesReady) { recallLoadStarted = false; recallHost.textContent = 'The recall deck styles could not load. Refresh to try again.'; return; }
      if (!recallHost.isConnected) return;
      if (!recallCards.length) recallCards.push(...cards);
      recallDeck = mountRecallDeck(recallHost, {
        lessons,
        cards: recallCards,
        tracks: curriculum.tracks,
        scope: 'completed',
        completedIds: completedLessonIds(progress),
        priorityLessonId: lesson.id,
        language: lessonLanguage,
        contextLabel: 'your lessons',
        next: nextRecall
      });
      learningLoop?.next?.refresh?.();
      learningLoop?.map?.refresh?.();
      if (recallRequested) {
        const tools = recallHost.closest('.core-study-tools');
        if (tools) tools.open = true;
        recallDeck?.start();
        const url = new URL(location.href);
        url.searchParams.delete('recall');
        history.replaceState(null, '', url);
      }
    } catch {
      recallLoadStarted = false;
      recallHost.textContent = 'The recall deck could not load. Refresh to try again.';
    }
  };

  const studyHost=document.createElement('div');
  studyHost.className='lesson-study-board';
  const tutorial=Boolean(track?.language);
  main.append(studyHost);
  // The recall deck and support boards live in the collapsed Study tools
  // disclosure. Load their deferred stylesheet and modules only when a learner
  // opens it (or starts the recall flow), not on every lesson render.
  let supportLoadStarted = false;
  const mountSupportBoards = () => {
    if (supportLoadStarted) return;
    supportLoadStarted = true;
    Promise.all([
      loadDeferredLearnCss(),
      import('./learning-loop.js'),
      import('./learning-board.js')
    ]).then(([stylesReady, { mountLearningLoop }, { mountStudyBoard }]) => {
      if (!stylesReady) { supportLoadStarted = false; loopHost.textContent = 'The study tools could not load their styles. Refresh to try again.'; return; }
      if (supportToken !== supportMountToken || !loopHost.isConnected || !studyHost.isConnected) return;
      learningLoop = mountLearningLoop(loopHost, {
        next: () => learnLoopOptions(lesson),
        map: () => ({stages: masteryStages(), state: loadRecallState(browserStorage())})
      });
      mountStudyBoard(studyHost,{
        key:(tutorial?'tutorial:':'lesson:')+lesson.id+':'+lessonLanguage,
        surface:tutorial?'tutorial':'lesson',
        context:{
          title:lesson.title,
          kind:tutorial?'Tutorial':'Lesson',
          track:track?.title||'Learning path',
          language:languages[lessonLanguage]||lessonLanguage,
          objective:lesson.objectives?.[0]||lesson.summary,
          actionHref:'#checkpoint-editor',
          actionLabel:'Jump to the checkpoint'
        }
      });
    }).catch(() => {
      supportLoadStarted = false;
      loopHost.textContent = 'The study tools could not load. Refresh to try again.';
    });
  };
  const loadStudyTools = () => {
    mountSupportBoards();
    loadRecallDeck();
  };

  const concept=concepts[lesson.id];
  if(concept){
    const panel=document.createElement('section');panel.className='universal-concept';
    const heading=document.createElement('h2');heading.textContent=concept[0];
    const explanation=document.createElement('p');explanation.textContent=concept[1];
    const exercise=document.createElement('p');exercise.textContent=concept[2];
    panel.append(heading,explanation,exercise);main.append(panel);
  }
  if(isRustlingsLesson(lesson)){
    momentumHost=momentumPanel();
    momentumSignatureValue=momentumSignature(rustlingsMomentum());
    main.append(momentumHost);
    startMomentumClock();
  }
  const visual=lessonLanguage==='go' && goVisual(lesson.id);
  if(visual)main.append(visual);
  for (const [sectionIndex, section] of (lesson.sections || []).entries()) {
    const node=sectionNode(section, lesson, sectionIndex);if(node)walkthrough.append(node);
  }
  if(lessonLanguage!=='javascript'){
    const nativeSolutions={go:goLessonSolutions,c:cLessonSolutions,cpp:cppLessonSolutions,rust:rustLessonSolutions,csharp:csharpLessonSolutions,java:javaLessonSolutions};
    const code=nativeSolutions[lessonLanguage]?.[lesson.id] || lessonSolutions[lesson.id]?.[lessonLanguage];
    if(code){
      const native=document.createElement('details');native.className='lesson-walkthrough';native.open=true;
      const summary=document.createElement('summary');summary.textContent='Worked example · '+languages[lessonLanguage];
      native.append(summary,sectionNode({type:'code',language:lessonLanguage,code,caption:'Predict the output. Open the example in the editor and change one input.'}));
      main.append(native);
    }
  }
  if (!learningPath) main.append(walkthrough);

  const traceConfig = walkthroughFor(lesson);
  if (traceConfig && lessonLanguage === 'javascript') {
    const traceHost = document.createElement('div');
    main.append(traceHost);
    import('./trace-walkthrough.js').then(({mountTraceWalkthrough}) => {
      if (!traceHost.isConnected || activeLesson !== lesson) return;
      traceWalkthrough = mountTraceWalkthrough(traceHost, {lesson, config: traceConfig, language: lessonLanguage});
    }).catch(() => {});
  }

  const lessonLoopHost = document.createElement('div');
  lessonLoopHost.className = 'lesson-loop-host';
  lessonLoop = mountLessonLoop(lessonLoopHost, {
    lesson,
    projects: trackProjects.get(lesson.track) || [],
    media: trackMedia.get(lesson.track) || [],
    review: trackReviews.get(lesson.track) || [],
    storage: browserStorage(),
    onEvidence: () => {
      learningLoop?.next?.refresh?.();
      learningLoop?.map?.refresh?.();
      learnToday?.refresh?.();
      try { window.dispatchEvent(new Event(RECALL_UPDATED_EVENT)); } catch {}
    }
  });
  if (lessonLoop) main.append(lessonLoopHost);

  const practice = practiceNode(lesson);
  if (practice) main.append(practice);
  main.append(footerNode(lesson));
  // Show recommendations after the current exercise so the first action
  // belongs to the lesson the learner just chose.
  const todayHost = document.createElement('div');
  todayHost.className = 'lesson-today-host';
  main.append(todayHost);
  learnToday = mountLearnToday(todayHost, () => learnLoopOptions(lesson));
  groupStudyTools();
  studyToolsSupportAbort = new AbortController();
  main.addEventListener('toggle', event => {
    const target = event.target;
    if (target?.matches?.('.core-study-tools') && target.open) loadStudyTools();
  }, {capture: true, signal: studyToolsSupportAbort.signal});
  if (recallRequested) {
    const tools = main.querySelector('.core-study-tools');
    if (tools && !tools.open) tools.open = true;
    loadStudyTools();
  }

  // The lesson keeps the reading surface. The checkpoint lives in the code
  // workbench so the learner can read and build at the same time.
  if (workbench) {
    const intro = workbenchIntro(lesson);
    if (intro) workbench.append(intro);
    const checkpoint = checkpointNode(lesson);
    workbench.append(checkpoint.card);
    workbenchHost?.append(checkpoint.actions);
    refreshLessonBridge();
    workbench.scrollTop = 0;
  }
}

function workbenchIntro(lesson) {
  const fragment = document.createDocumentFragment();
  const track = trackById.get(lesson.track);
  const card = document.createElement('div');
  card.className = 'workbench-lesson';
  const eyebrow = document.createElement('span');
  eyebrow.textContent = track?.title || 'Learning path';
  const title = document.createElement('strong');
  title.textContent = lesson.title;
  card.append(eyebrow, title);
  fragment.append(card);

  const framework = lesson.id === 'rm-28-sinatra'
    ? 'sinatra'
    : lesson.id.startsWith('rails-') ? 'rails' : '';
  if (framework) {
    const link = document.createElement('a');
    link.className = 'weblab-callout';
    link.href = `./web-lab.html?framework=${framework}&lesson=${encodeURIComponent(lesson.id)}`;
    const icon = document.createElement('span');
    icon.setAttribute('aria-hidden', 'true');
    icon.textContent = '▶';
    const copy = document.createElement('div');
    const strong = document.createElement('strong');
    strong.textContent = framework === 'rails' ? 'Open the Rails request lab' : 'Build this in the Sinatra Web Lab';
    const small = document.createElement('small');
    small.textContent = framework === 'rails'
      ? 'Routes, a controller, ERB views, and a live browser preview.'
      : 'Edit routes and ERB, submit the form, and see the response in the editor.';
    copy.append(strong, small);
    const arrow = document.createElement('b');
    arrow.textContent = '→';
    arrow.setAttribute('aria-hidden', 'true');
    link.append(icon, copy, arrow);
    fragment.append(link);
  }
  return fragment;
}

function checkpointNode(lesson) {
  const checkpoint = lesson.checkpoint || { prompt: '', starter: '', expect: { kind: 'self' }, hints: [], solution: '' };
  const card = document.createElement('section');
  card.className = 'checkpoint';
  const head = document.createElement('div');
  head.className = 'checkpoint-head';
  const heading = document.createElement('div');
  const eyebrow = document.createElement('p');
  eyebrow.className = 'eyebrow';
  eyebrow.textContent = 'YOUR TURN';
  const title = document.createElement('h2');
  title.textContent = 'Checkpoint';
  const prompt = document.createElement('p');
  prompt.textContent = checkpoint.prompt;
  heading.append(eyebrow, title, prompt);
  const changeOne = checkpoint.changeOne && typeof checkpoint.changeOne === 'object' ? checkpoint.changeOne : null;
  if (changeOne?.text) {
    const changeHint = document.createElement('p');
    changeHint.className = 'checkpoint-change-one';
    changeHint.style.marginTop = '6px';
    changeHint.textContent = 'Change one thing after your first run: ' + changeOne.text;
    changeHint.dataset.changeOne = changeOne.text;
    changeHint.dataset.changeFind = changeOne.find || '';
    changeHint.dataset.changeReplace = changeOne.replace || '';
    changeHint.dataset.changeExpected = changeOne.expected || '';
    heading.append(changeHint);
  }
  head.append(heading);
  const body = document.createElement('div');
  body.className = 'checkpoint-body';
  const editorHost = document.createElement('div');
  editorHost.className = 'checkpoint-editor';
  editorHost.id = 'checkpoint-editor';
  const guideHost = document.createElement('div');
  guideHost.className = 'method-card-host';
  const methodCard = createMethodCard(guideHost);
  const actions = document.createElement('div');
  actions.className = 'checkpoint-actions';
  const run = document.createElement('button');
  run.type = 'button';
  run.className = 'run';
  run.textContent = 'Run & check';
  run.dataset.coreRun = '';
  run.disabled = true;
  const hint = document.createElement('button');
  hint.type = 'button';
  hint.className = 'text-button';
  hint.textContent = 'Hint';
  const reset = document.createElement('button');
  reset.type = 'button';
  reset.className = 'text-button';
  reset.textContent = 'Reset';
  const solution = document.createElement('button');
  solution.type = 'button';
  solution.className = 'text-button';
  solution.textContent = 'Show solution';
  const status = document.createElement('span');
  status.className = 'run-hint';
  status.setAttribute('role', 'status');
  actions.append(run, hint, reset, solution, status);
  const bridgeChallenge = challengeForLesson(lesson);
  if (bridgeChallenge) {
    const workbenchBridge = document.createElement('a');
    workbenchBridge.className = 'pill-button practice-next checkpoint-practice-next';
    workbenchBridge.dataset.workbenchNextPractice = bridgeChallenge.slug;
    workbenchBridge.href = practiceBridgeHref(lesson, bridgeChallenge.slug);
    workbenchBridge.textContent = `Practice: ${bridgeChallenge.title} →`;
    workbenchBridge.hidden = !(isLessonComplete(lesson.id) && !problemPassed(bridgeChallenge.slug));
    actions.insertBefore(workbenchBridge, status);
  }
  // Reading-first checkpoints use expect.kind = 'self'. Their completion action
  // must be available before a run; running is optional practice, not a gate.
  const selfCheck = (checkpoint.expect || {}).kind === 'self';
  const markButton = selfCheck ? document.createElement('button') : null;
  if (markButton) {
    markButton.type = 'button';
    markButton.className = 'outline';
    markButton.dataset.mark = '1';
    markButton.textContent = 'Mark this lesson done';
    markButton.hidden = isLessonComplete(lesson.id);
    markButton.onclick = () => {
      const wasComplete = isLessonComplete(lesson.id);
      markComplete(lesson.id);
      if (!wasComplete) {
        const captured = captureCheckpointOutcome(browserStorage(), {
          lessonId: lesson.id,
          lessonTitle: lesson.title,
          language: lessonLanguage,
          prompt: checkpoint.prompt,
          passed: true,
          detail: 'Marked done after reading.'
        });
        if (captured?.saved) window.dispatchEvent(new Event(RECALL_UPDATED_EVENT));
      }
      markButton.disabled = true;
      markButton.textContent = '✓ Marked complete';
    };
    actions.append(markButton);
  }
  const hints = document.createElement('div');
  hints.className = 'hint-list';
  const result = document.createElement('div');
  result.className = 'checkpoint-result';
  result.setAttribute('role', 'status');
  const solutionBox = document.createElement('div');
  solutionBox.className = 'solution-box';
  solutionBox.hidden = true;
  const solutionPre = document.createElement('pre');
  const languageNote = document.createElement('p');
  languageNote.className = 'lesson-language-note';
  languageNote.setAttribute('aria-live', 'polite');
  const compiledSolutions = {c:cLessonSolutions,go:goLessonSolutions, java:javaLessonSolutions, cpp:cppLessonSolutions, rust:rustLessonSolutions, csharp:csharpLessonSolutions};
  // A checkpoint without an explicit language belongs to the lesson's fixed
  // language. That keeps a content-pack starter from being discarded just
  // because it did not repeat the track language.
  const nativeCheckpoint = checkpoint.language ? checkpoint.language === lessonLanguage : true;
  const starterFor = () => {
    const starter = nativeCheckpoint ? checkpoint.starter || '' : course || lessonLanguage === 'javascript' ? checkpoint.starter || '' : '';
    if (String(starter).trim()) return starter;
    // Never mount an empty checkpoint. A language-appropriate comment is a
    // valid starting point and tells the learner the editor is ready.
    const marker = ['python', 'ruby', 'elixir', 'crystal'].includes(lessonLanguage) ? '#' : '//';
    return `${marker} Write your solution here.\n`;
  };
  const selectedSolution = () => nativeCheckpoint ? checkpoint.solution || '' : course ? checkpoint.solution : lessonLanguage === 'javascript' ? checkpoint.solution
    : compiledSolutions[lessonLanguage]?.[lesson.id] ?? lessonSolutions[lesson.id]?.[lessonLanguage];
  solutionPre.textContent = selectedSolution() || '';
  const useSolution = document.createElement('button');
  useSolution.type = 'button';
  useSolution.className = 'text-button';
  useSolution.textContent = 'Use as my draft';
  useSolution.onclick = () => {
    checkpointEditor?.setValue(selectedSolution() || '');
    saveDraft();
    toast('Reference solution copied into the editor. Read it, then change something.');
  };
  solutionBox.append(useSolution, solutionPre);
  // Guided retry: a wrong answer gets one targeted hint and a smaller worked
  // example, while the learner's draft stays untouched in the editor.
  const retryPanel = document.createElement('section');
  retryPanel.className = 'guided-retry';
  retryPanel.dataset.guidedRetry = 'true';
  retryPanel.dataset.guidedRetryState = 'hidden';
  retryPanel.hidden = true;
  retryPanel.setAttribute('aria-live', 'polite');
  retryPanel.setAttribute('aria-label', 'Guided retry');
  const retryKicker = document.createElement('p');
  retryKicker.className = 'eyebrow';
  retryKicker.textContent = 'GUIDED RETRY';
  const retryTitle = document.createElement('strong');
  retryTitle.className = 'guided-retry-title';
  retryTitle.dataset.guidedRetryTitle = 'true';
  const retryHint = document.createElement('p');
  retryHint.className = 'guided-retry-hint';
  retryHint.dataset.guidedRetryHint = 'true';
  const retryExample = document.createElement('details');
  retryExample.className = 'guided-retry-example';
  retryExample.dataset.guidedRetryExample = 'true';
  retryExample.open = true;
  const retryExampleSummary = document.createElement('summary');
  retryExampleSummary.textContent = 'Smaller worked example';
  const retryExampleTitle = document.createElement('strong');
  retryExampleTitle.className = 'guided-retry-example-title';
  retryExampleTitle.dataset.guidedExampleTitle = 'true';
  const retryExampleCode = document.createElement('pre');
  retryExampleCode.className = 'guided-retry-code';
  retryExampleCode.dataset.guidedExampleCode = 'true';
  const retryExampleOutputLabel = document.createElement('p');
  retryExampleOutputLabel.className = 'guided-retry-output-label';
  retryExampleOutputLabel.textContent = 'Prints:';
  const retryExampleOutput = document.createElement('pre');
  retryExampleOutput.className = 'guided-retry-output';
  retryExampleOutput.dataset.guidedExampleOutput = 'true';
  const retryExampleNote = document.createElement('p');
  retryExampleNote.className = 'guided-retry-note';
  retryExampleNote.dataset.guidedExampleNote = 'true';
  retryExample.append(retryExampleSummary, retryExampleTitle, retryExampleCode, retryExampleOutputLabel, retryExampleOutput, retryExampleNote);
  const retryActions = document.createElement('div');
  retryActions.className = 'guided-retry-actions';
  const retryButton = document.createElement('button');
  retryButton.type = 'button';
  retryButton.className = 'outline guided-retry-button';
  retryButton.dataset.guidedRetryAction = 'true';
  retryButton.textContent = 'Retry with my code';
  const retryKeep = document.createElement('span');
  retryKeep.className = 'guided-retry-keep';
  retryKeep.textContent = 'Your draft stays in the editor. Change one thing, then select Run & check.';
  retryButton.onclick = () => {
    const input = editorHost.querySelector('.code-input');
    editorHost.scrollIntoView?.({block: 'nearest'});
    input?.focus({preventScroll: true});
    status.textContent = 'Your draft is unchanged. Change one thing, then select Run & check.';
  };
  retryActions.append(retryButton, retryKeep);
  retryPanel.append(retryKicker, retryTitle, retryHint, retryExample, retryActions);
  const workspace=document.createElement('div');workspace.className='learning-workspace';
  const resultPanel=document.createElement('section');resultPanel.className='learning-output';
  const resultTitle=document.createElement('h3');resultTitle.textContent='Output & check';
  result.textContent='Run your code to see the result here.';
  const replayHost=document.createElement('div');replayHost.className='checkpoint-replay-host';
  const nextChange=document.createElement('p');
  nextChange.className='checkpoint-change-next';
  nextChange.hidden=true;
  nextChange.dataset.changeOneFollowup='true';
  let replayModulePromise = null;
  let replaySeq = 0;
  const loadCheckpointReplay = async () => {
    if (checkpointReplay) return checkpointReplay;
    if (!replayHost.isConnected) return null;
    try {
      if (!replayModulePromise) {
        replayModulePromise = import('./learn-checkpoint-replay.js').catch(error => {
          replayModulePromise = null;
          throw error;
        });
      }
      const { mountCheckpointReplay } = await replayModulePromise;
      if (!checkpointReplay && replayHost.isConnected) {
        checkpointReplay = mountCheckpointReplay(replayHost);
        activeCheckpointReplay = checkpointReplay;
      }
      return checkpointReplay;
    } catch {
      if (replayHost.isConnected) {
        replayHost.replaceChildren();
        const note = document.createElement('p');
        note.className = 'checkpoint-replay-error';
        note.setAttribute('role', 'status');
        note.textContent = 'Checkpoint replay could not load. Run again to retry.';
        replayHost.append(note);
      }
      return null;
    }
  };
  const showCheckpointReplay = options => {
    const seq = replaySeq;
    if (checkpointReplay) {
      checkpointReplay.show(options);
      resultPanel.classList.add('has-replay');
      return;
    }
    loadCheckpointReplay().then(replay => {
      if (!replay || seq !== replaySeq || !replayHost.isConnected) return;
      replay.show(options);
      resultPanel.classList.add('has-replay');
    });
  };
  resultPanel.append(resultTitle,result,replayHost,nextChange);
  workspace.append(editorHost,resultPanel);
  // Attach the parts that mount the editor and the replay first. Their own
  // sizes then land in the first layout instead of moving the card later.
  card.append(head, body);
  body.append(languageNote, workspace, retryPanel, guideHost, hints, solutionBox);

  async function mountCheckpoint() {
    if (!editorHost.isConnected) return;
    const token = ++checkpointMountToken;
    languageNote.textContent = nativeCheckpoint ? '' : lessonLanguageNotes[lesson.id]?.[lessonLanguage] || '';
    if(!nativeCheckpoint && lessonLanguage!=='javascript')languageNote.textContent=[languageNote.textContent, selectedSolution() ? 'Use Show solution to inspect a complete reference in this language. Write your own version in the editor.' : 'Write a solution in this language. The JavaScript walkthrough provides the input data.'].filter(Boolean).join(' ');
    languageNote.hidden = !languageNote.textContent;
    checkpointLifecycle.cancel();
    checkpointEditor?.destroy();
    methodCard.hide();
    solution.hidden = !selectedSolution();
    solutionPre.textContent=selectedSolution() || '';
    solutionBox.hidden = true;
    solution.textContent = 'Show solution';
    // The workbench is a focused, boot.dev-style code rail. A lean editor keeps
    // the lesson visible and avoids stacking the full value/insight workspace
    // inside a narrow column. The editor, completion index and tracer are
    // imported only after the workbench becomes visible.
    let createEditor, completeWithRuntime, guideFor, inferContext;
    try {
      [{createEditor}, {completeWithRuntime}, {guideFor}, {inferContext}] = await Promise.all([
        loadEditorModule(),
        import('./shared-completion.js'),
        import('./js-methods.js'),
        import('../src/inference.js')
      ]);
    } catch {
      result.textContent = 'The editor could not load. Refresh and try again.';
      return;
    }
    if (token !== checkpointMountToken || !editorHost.isConnected) return;
    checkpointEditor = createEditor(editorHost, {language:lessonLanguage,surface:'popout',
      value: progress.drafts[draftId(lesson.id)] ?? starterFor(),
      label: `${lesson.title} checkpoint editor`,
      tokenize: tokenizers[lessonLanguage],
      autoIndent: true,
      complete: context => completeWithRuntime(lessonLanguage,checkpointEditor?.getValue() || '',checkpointEditor?.getCaret() || 0,context),
      onReferenceUpdate: reference => {
        methodCard.show({
          owner: reference.type,
          name: reference.method,
          signature: reference.signature,
          description: reference.description,
          example: [reference.example, reference.preview].filter(Boolean).join('\n'),
          returns: ''
        });
      },
      onSelection: (value, parent) => {
        if (!checkpointEditor || lessonLanguage !== 'javascript') return;
        const inferred = parent
          ? inferContext(checkpointEditor.getValue(), checkpointEditor.getCaret(), 'javascript', parent.receiver, parent.chain)
          : null;
        methodCard.show(guideFor(value, inferred?.type || ''));
      },
      onChange: () => {
        methodCard.hide();
        saveDraft();
      }
    });
    run.disabled = false;
    checkpointSelection.reset();
    bindSelectionEvents(editorHost, () => checkpointEditor, checkpointSelection);
    publishBrainState({kind:'start',code:checkpointEditor?.getValue() || '',title:lesson.title+' · checkpoint',output:{prompt:checkpoint.prompt,expected:checkpoint.expect},host:resultPanel});
  }
  // On phones the workbench is hidden until the Code tab opens. Wait for it to
  // become visible instead of downloading the editor for a panel nobody sees.
  const workbench = $('#learn-workbench');
  queueMicrotask(() => whenVisible(workbench, mountCheckpoint, {
    when: () => desktopWorkbench.matches || document.body.dataset.learnTab === 'code'
  }));

  let previousAttempt = null;
  let attemptedCheckpoint = false;
  const showNextChange = () => {
    if (!changeOne?.text) return;
    nextChange.hidden = false;
    nextChange.textContent = 'Change one thing and run again: ' + changeOne.text + ' Your draft stays in the editor.';
  };
  const hideGuidedRetry = () => {
    retryPanel.hidden = true;
    retryPanel.dataset.guidedRetryState = 'hidden';
    delete retryPanel.dataset.guidedRetryId;
    delete retryPanel.dataset.mistakeId;
  };
  const showGuidedRetry = ({code, output, error = ''}) => {
    if (!(nativeCheckpoint || lessonLanguage === 'javascript')) {
      hideGuidedRetry();
      return;
    }
    const retry = guidedRetryFor(lesson, {
      code,
      output,
      error,
      expected: checkpoint.expect?.kind === 'output' ? checkpoint.expect.value : expectationText(checkpoint.expect)
    });
    if (!retry || !retry.worked) {
      hideGuidedRetry();
      return;
    }
    retryPanel.hidden = false;
    retryPanel.dataset.guidedRetryState = retry.matched ? 'mistake' : 'generic';
    retryPanel.dataset.guidedRetryId = retry.id;
    retryPanel.dataset.mistakeId = retry.mistakeId || '';
    retryTitle.textContent = retry.label;
    retryHint.textContent = retry.hint;
    retryExampleTitle.textContent = retry.worked.title || 'Smaller worked example';
    retryExampleCode.textContent = retry.worked.code || '';
    retryExampleOutput.textContent = retry.worked.output || '';
    retryExampleNote.textContent = retry.worked.note || '';
    retryExample.open = true;
    retryButton.textContent = retry.retryLabel || 'Retry with my code';
    retryButton.disabled = false;
  };

  let hintIndex = 0;
  activeHintIndex = 0;
  activeRevealOpen = false;
  hint.onclick = () => {
    if (hintIndex >= (checkpoint.hints || []).length) {
      toast('No more hints. Ask the coach for a nudge.');
      return;
    }
    const item = document.createElement('div');
    item.className = 'hint-item';
    item.textContent = nativeCheckpoint || lessonLanguage === 'javascript' ? checkpoint.hints[hintIndex] : (lessonLanguageNotes[lesson.id]?.[lessonLanguage] || 'Follow the checkpoint requirements and inspect your output.');
    hints.append(item);
    requestAnimationFrame(() => item.scrollIntoView({block: 'nearest'}));
    hintIndex++;
    activeHintIndex = hintIndex;
    hint.textContent = hintIndex >= (checkpoint.hints || []).length || !(nativeCheckpoint || lessonLanguage==='javascript') ? 'No more hints' : `Hint ${hintIndex + 1}`;
    if(!(nativeCheckpoint || lessonLanguage==='javascript'))hintIndex=(checkpoint.hints || []).length;
  };
  reset.onclick = () => {
    checkpointEditor?.setValue(starterFor());
    saveDraft();
    previousAttempt = null;
    replaySeq += 1;
    checkpointReplay?.reset();
    resultPanel.classList.remove('has-replay');
    clearCompilerBaseline(result);
    checkpointEditor?.clearErrorLine?.();
    result.className = 'checkpoint-result';
    result.textContent = '';
    nextChange.hidden = true;
    nextChange.textContent = '';
    hideGuidedRetry();
  };
  solution.onclick = () => {
    if (solutionBox.hidden && !isLessonComplete(lesson.id) && !attemptedCheckpoint) {
      toast('Try the checkpoint once before revealing the solution.');
      return;
    }
    solutionBox.hidden = !solutionBox.hidden;
    activeRevealOpen = !solutionBox.hidden;
    solution.textContent = solutionBox.hidden ? 'Show solution' : 'Hide solution';
    if (!solutionBox.hidden) requestAnimationFrame(() => solutionBox.scrollIntoView({block: 'nearest'}));
  };
  run.onclick = async () => {
    if (!checkpointEditor || run.disabled) return;
    run.disabled = true;
    replaySeq += 1;
    const lifecycleId = checkpointLifecycle.start({language: lessonLanguage});
    status.textContent = 'Running in a fresh worker…';
    clearCompilerBaseline(result);
    checkpointEditor?.clearErrorLine?.();
    result.className = 'checkpoint-result';
    result.textContent = '';
    nextChange.hidden = true;
    nextChange.textContent = '';
    hideGuidedRetry();
    checkpointReplay?.reset();
    resultPanel.classList.remove('has-replay');
    const editorForRun = checkpointEditor;
    const code = editorForRun.getValue();
    saveDraft();
    let recorded;
    try {
      const {recordExecution} = await import('./record-trace.js');
      recorded = await recordExecution(null, lessonLanguage, code);
    } catch (error) {
      recorded = {source: code, output: '', error: error?.message || String(error), trace: null};
    }
    // A run that settles after the code or lesson changed is stale. Keep it
    // out of the lifecycle and leave the newer editor alone.
    if (checkpointEditor !== editorForRun || checkpointEditor?.getValue() !== code) {
      checkpointLifecycle.cancel(lifecycleId);
      run.disabled = false;
      return;
    }
    const output = String(recorded?.output || '');
    const traceError = recorded?.trace?.error;
    const rawError = recorded?.error;
    const errorText = typeof rawError === 'string'
      ? rawError
      : rawError
        ? [rawError.type, rawError.message].filter(Boolean).join(': ')
        : traceError
          ? [traceError.type, traceError.message].filter(Boolean).join(': ')
          : '';
    lastCheck = errorText ? `${errorText}\n${output}`.trim() : output;
    if (errorText) {
      checkpointLifecycle.settle(withRunContract({ok: false, output, value: null, error: errorText}, {language: lessonLanguage, sourceText: code}), {id: lifecycleId, language: lessonLanguage});
      previousAttempt = {ok: false, code};
      attemptedCheckpoint = true;
      status.textContent = '';
      result.className = 'checkpoint-result fail';
      result.textContent = `${errorText}${output ? `\n\nOutput:\n${output}` : ''}`;
      // A compiler diagnostic is the complete explanation. Do not stack the
      // expected/actual replay panel on top of rustc's own source frame.
      if (!recorded?.compilerFailure) {
        showCheckpointReplay({
          expect: checkpoint.expect,
          output,
          trace: recorded?.trace,
          source: recorded?.source || code,
          passed: false,
          milestone: '',
          error: errorText
        });
      }
      showGuidedRetry({code, output, error: errorText});
      run.disabled = false;
      showNextChange();
      publishBrainState({kind:'error',code,output:{error:errorText,output,expected:checkpoint.expect},title:lesson.title+' checkpoint',compilerFailure:Boolean(recorded?.compilerFailure),host:resultPanel});
      return;
    }
    const passed = comparison(checkpoint.expect || { kind: 'self' }, output);
    // A wrong answer is still a completed run: the verdict stays in the UI and
    // output, while `ok` reports that the program ran without an execution error.
    checkpointLifecycle.settle(withRunContract({ok: true, output, value: null, error: ''}, {language: lessonLanguage, sourceText: code}), {id: lifecycleId, language: lessonLanguage});
    publishBrainState({kind:passed===true?'success':'mismatch',code,output:{actual:output,expected:checkpoint.expect},title:lesson.title+' checkpoint',host:resultPanel});
    const wasComplete = isLessonComplete(lesson.id);
    let milestone = '';
    if (passed === true) {
      if (previousAttempt?.ok === false && previousAttempt.code !== code) milestone = 'recovered';
      else if (!wasComplete) milestone = 'first-pass';
    }
    previousAttempt = {ok: passed !== false, code};
    attemptedCheckpoint = true;
    showCheckpointReplay({
      expect: checkpoint.expect,
      output,
      trace: recorded?.trace,
      source: recorded?.source || code,
      passed,
      milestone
    });
    if (passed === null) {
      hideGuidedRetry();
      result.className = 'checkpoint-result';
      result.textContent = `Program ran.\n\n${expectationText(checkpoint.expect)}\n\nOutput:\n${output || '(no output)'}`;
      status.textContent = 'Reviewed by you or the coach.';
      // The immediate Mark button is already in the actions row. Do not add a
      // second one after an optional run.
    } else if (passed) {
      hideGuidedRetry();
      result.className = 'checkpoint-result pass';
      result.textContent = milestone === 'first-pass'
        ? 'First pass. The expected and actual output match.'
        : milestone === 'recovered'
          ? 'Bug fixed. The expected and actual output match.'
          : 'Passed. The expected and actual output match.';
      status.textContent = 'Nice. Lesson marked complete.';
      markComplete(lesson.id);
    } else {
      result.className = 'checkpoint-result fail';
      result.textContent = 'Not yet. Compare the expected and actual output below.';
      status.textContent = 'Compare the expected and actual output closely.';
      showGuidedRetry({code, output});
    }
    showNextChange();
    if (passed !== null) {
      const detail = passed
        ? `Output matched: ${(output || '(no output)').slice(0, 180)}`
        : `Expected: ${expectationText(checkpoint.expect).replace(/\s+/g, ' ').slice(0, 220)} · Got: ${(output || '(no output)').replace(/\s+/g, ' ').slice(0, 120)}`;
      const captured = captureCheckpointOutcome(browserStorage(), {
        lessonId: lesson.id,
        lessonTitle: lesson.title,
        language: lessonLanguage,
        prompt: checkpoint.prompt,
        passed,
        detail
      });
      if (captured?.saved) window.dispatchEvent(new Event(RECALL_UPDATED_EVENT));
    }
    run.disabled = false;
  };
  // The checkpoint card scrolls inside the workbench. The run bar is a
  // workbench footer, so it stays visible at every window height.
  return { card, actions };
}

function saveDraft() {
  if (!activeLesson || !checkpointEditor) return;
  focusSnippet = null;
  progress.drafts[draftId(activeLesson.id)] = checkpointEditor.getValue();
  progress.lastId = activeLesson.id;
  progress.touchedAt ||= {};
  progress.touchedAt[activeLesson.id] = new Date().toISOString();
  clearTimeout(saveDraft.timer);
  const lessonId = activeLesson.id;
  saveDraft.timer = setTimeout(() => {
    saveLearnDraft(browserStorage(), draftId(lessonId), progress.drafts[draftId(lessonId)]);
    saveLearnResume(browserStorage(), lessonId, {language: lessonLanguage});
    save();
  }, 250);
}

function flushLearnDraft() {
  clearTimeout(saveDraft.timer);
  if (!activeLesson || !checkpointEditor) return;
  progress.drafts[draftId(activeLesson.id)] = checkpointEditor.getValue();
  progress.lastId = activeLesson.id;
  saveLearnDraft(browserStorage(), draftId(activeLesson.id), progress.drafts[draftId(activeLesson.id)]);
  saveLearnResume(browserStorage(), activeLesson.id, {language: lessonLanguage});
  save();
  rememberWorkspaceLocation(browserStorage(), location);
}
addEventListener('pagehide', flushLearnDraft);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flushLearnDraft(); });
addEventListener('cf:flush-drafts', flushLearnDraft);

function footerNode(lesson) {
  const sequence = lessonSequence(lesson);
  const index = sequence.indexOf(lesson);
  const previous = sequence[index - 1];
  const track = trackById.get(lesson.track);
  const foot = document.createElement('nav');
  foot.className = 'lesson-foot';
  if (previous) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'pill-button';
    button.textContent = `← ${previous.title}`;
    button.onclick = () => openLesson(previous.id);
    foot.append(button);
  }
  let step = nextLessonStep({
    sequence,
    currentLessonId: lesson.id,
    track,
    tracks: curriculum.tracks,
    hasLesson: lessonId => byId.has(lessonId)
  });
  const nextLesson = step?.kind === 'lesson' ? step : null;
  const challenge = challengeForLesson(lesson);
  let back = {label: 'Back to Playground', href: './index.html'};
  if (isLessonComplete(lesson.id)) {
    try {
      const resolved = nextAction({
        state: readLearnerState(browserStorage()),
        surface: 'learn',
        context: {lessonId: lesson.id, language: lessonLanguage},
        lessons: sequence.map(item => ({
          id: item.id,
          title: item.title,
          summary: item.summary,
          language: fixedLanguageFor(item),
          minutes: item.minutes,
          level: item.level
        })),
        problems: challenge ? [{slug: challenge.slug, title: challenge.title}] : []
      });
      if (resolved?.back?.href) back = resolved.back;
      const primary = resolved?.primary;
      if (primary?.kind === 'problem' && primary.targetId && challenge && primary.targetId === challenge.slug) {
        step = {
          kind: 'practice',
          slug: challenge.slug,
          label: `Practice: ${challenge.title} →`,
          href: practiceBridgeHref(lesson, challenge.slug)
        };
      } else if (primary?.kind === 'lesson' && primary.targetId && primary.targetId !== lesson.id &&
          byId.has(primary.targetId) && !isLessonComplete(primary.targetId) &&
          (!nextLesson || primary.targetId === nextLesson.lessonId)) {
        step = {kind: 'lesson', lessonId: primary.targetId, label: `Next: ${primary.title} →`};
      }
    } catch {}
  }
  if (step?.kind === 'lesson') {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'pill-button next';
    const nextTitle = byId.get(step.lessonId)?.title || '';
    button.textContent = nextTitle ? `Next: ${nextTitle} →` : step.label;
    button.onclick = () => openLesson(step.lessonId);
    foot.append(button);
  } else if (step?.kind === 'lab' || step?.kind === 'review') {
    const link = document.createElement('a');
    link.className = 'pill-button next';
    link.href = step.href;
    link.textContent = step.label;
    foot.append(link);
  } else if (step?.kind === 'practice') {
    const link = document.createElement('a');
    link.className = 'pill-button next practice-next';
    link.dataset.nextPractice = step.slug;
    link.href = step.href;
    link.textContent = step.label;
    foot.append(link);
    if (nextLesson && nextLesson.lessonId && nextLesson.lessonId !== lesson.id) {
      const secondary = document.createElement('button');
      secondary.type = 'button';
      secondary.className = 'pill-button next-lesson-secondary';
      secondary.dataset.nextLesson = nextLesson.lessonId;
      const nextTitle = byId.get(nextLesson.lessonId)?.title || '';
      secondary.textContent = nextTitle ? `Next lesson: ${nextTitle} →` : nextLesson.label.replace(/^Next:\s*/, 'Next lesson: ');
      secondary.onclick = () => openLesson(nextLesson.lessonId);
      foot.append(secondary);
    }
  }
  const backLink = document.createElement('a');
  backLink.className = 'pill-button';
  backLink.href = back.href || './index.html';
  backLink.textContent = back.label || 'Back to Playground';
  foot.append(backLink);
  return foot;
}

function setLearnTab(tab) {
  const next = tab === 'code' ? 'code' : 'lesson';
  document.body.dataset.learnTab = next;
  for (const button of document.querySelectorAll('button[data-learn-tab]')) {
    button.setAttribute('aria-selected', String(button.dataset.learnTab === next));
  }
  if (next === 'code') {
    retryDeferredMounts();
    const revealEditor = () => {
      const body = $('#workbench-body');
      const editor = body?.querySelector('.checkpoint-editor, #checkpoint-editor, .code-editor');
      if (body && editor) {
        const top = editor.getBoundingClientRect().top - body.getBoundingClientRect().top + body.scrollTop;
        body.scrollTop = Math.max(0, top - 8);
      }
    };
    requestAnimationFrame(revealEditor);
    setTimeout(revealEditor, 250);
  }
}

const trackLoads = new Map();
function hydrateTrack(trackId) {
  if (!hasContentPack(trackId)) return Promise.resolve(false);
  if (trackLoads.has(trackId)) return trackLoads.get(trackId);
  const load = loadTrackCurriculum(trackId).then(pack => {
    if (!pack) return false;
    trackProjects.set(trackId, Array.isArray(pack.projects) ? pack.projects : []);
    trackMedia.set(trackId, Array.isArray(pack.media) ? pack.media : []);
    trackReviews.set(trackId, Array.isArray(pack.review) ? pack.review : []);
    for (const lesson of pack.lessons) {
      const target = byId.get(lesson.id);
      if (target) Object.assign(target, lesson);
    }
    pathPicker?.refresh();
    renderProgress();
    const current = activeLesson && byId.get(activeLesson.id);
    if (current && !activeLesson.sections) {
      activeLesson = current;
      renderLesson();
    }
    return true;
  }).catch(error => {
    trackLoads.delete(trackId);
    throw error;
  });
  trackLoads.set(trackId, load);
  return load;
}

function showLessonLoadFailure(id, message) {
  renderStatus($('#lesson-main'), {
    state: 'failed',
    surface: 'learn.html',
    surfaceName: 'Learn',
    cause: message,
    nextStep: 'Check the connection or content pack, then try again. Your saved progress stays in place.',
    handlers: {
      retry: () => {
        openLesson(id);
        return {ok: true, keptInput: true};
      }
    },
    copy: text => copyText(text),
    details: {context: {surface: 'Learn', operation: 'load lesson'}}
  });
}

let openingLesson = 0;
async function openLesson(id) {
  const token = ++openingLesson;
  let lesson = byId.get(id);
  if (!lesson) return;
  if (!lesson.sections) {
    if (!hasContentPack(lesson.track)) {
      showLessonLoadFailure(id, 'This lesson is missing its content pack.');
      return;
    }
    try {
      const loaded = await hydrateTrack(lesson.track);
      if (!loaded) {
        showLessonLoadFailure(id, 'This lesson could not be loaded.');
        return;
      }
    } catch (error) {
      console.error('Could not load the lesson content.', error);
      showLessonLoadFailure(id, 'Could not load this lesson. Check your connection and try again.');
      return;
    }
    if (token !== openingLesson) return;
    lesson = byId.get(id);
  }
  if (!lesson?.sections) {
    showLessonLoadFailure(id, 'This lesson could not be loaded.');
    return;
  }
  if (!lesson) return;
  if (activeLesson && checkpointEditor) {
    progress.drafts[draftId(activeLesson.id)] = checkpointEditor.getValue();
  }
  const previousTrackLanguage = activeLesson ? trackById.get(activeLesson.track)?.language : '';
  const fixedLanguage = fixedLanguageFor(lesson);
  if (fixedLanguage) lessonLanguage = fixedLanguage;
  else if (previousTrackLanguage) lessonLanguage = 'javascript';
  activeId = id;
  activeLesson = lesson;
  applyRustAtlasVisibility(atlasLink, trackById.get(lesson.track));
  focusSnippet = null;
  progress.lastId = id;
  progress.touchedAt ||= {};
  progress.touchedAt[id] = new Date().toISOString();
  lastCheck = '';
  saveLearnResume(browserStorage(), id, {language: lessonLanguage});
  save();
  const lessonURL=new URL(location.href);
  lessonURL.searchParams.set('lesson',id);
  lessonURL.searchParams.set('language',lessonLanguage);
  history.replaceState(null,'',lessonURL);
  rememberLearnContext(browserSessionStorage(), {lessonId: id, language: lessonLanguage});
  rememberWorkspaceLocation(browserStorage(), location);
  pathPicker?.refresh();
  updatePathHead();
  renderProgress();
  renderLesson();
  setLearnTab('lesson');
  const main = $('#lesson-main');
  if (main) main.scrollTop = 0;
  main?.focus?.({preventScroll: true});
}

const coach = lazyCoach({
  context: () => {
    const checkpoint = activeLesson?.checkpoint;
    const inNotebook = notebook ? notebook.isOpen() : false;
    return {
      mode: 'lesson',
      language: inNotebook ? notebook.getLanguage() : lessonLanguage,
      title: activeLesson ? activeLesson.title + (inNotebook ? ' · notebook' : focusSnippet ? ' · example' : '') : '',
      code: inNotebook ? notebook.getValue() : focusSnippet || (checkpointEditor ? checkpointEditor.getValue() : ''),
      selection: checkpointEditor?.getSelection?.() || '',
      output: inNotebook || focusSnippet ? '' : lastCheck,
      ladder: activeLesson
        ? {
            given: Math.min(activeHintIndex, (checkpoint?.hints || []).length + (activeLesson.hints || []).length),
            attempts: isLessonComplete(activeLesson.id) ? 1 : 0,
            revealed: activeRevealOpen,
            prompt: checkpoint?.prompt || activeLesson.summary || activeLesson.title
          }
        : null,
      evidencePacket: coachEvidencePacket({
        lessonId: activeLesson?.id || '',
        conceptId: activeLesson?.conceptId || '',
        code: inNotebook ? notebook.getValue() : focusSnippet || (checkpointEditor ? checkpointEditor.getValue() : ''),
        output: inNotebook || focusSnippet ? '' : lastCheck,
        failedTest: lastCheck && !isLessonComplete(activeLesson?.id || '') ? 'checkpoint' : '',
        hintsUsed: activeHintIndex
      }),
      details: activeLesson
        ? [
            `Track: ${trackById.get(activeLesson.track)?.title || ''}`,
            `Lesson summary: ${activeLesson.summary}`,
            `Objectives: ${(activeLesson.objectives || []).join('; ')}`,
            inNotebook ? `The learner is editing "${notebook.getTitle()}" in the code notebook.` : '',
            focusSnippet ? 'The learner asked about the example currently shown in the coach context.' : '',
            checkpoint ? `Checkpoint: ${checkpoint.prompt}` : '',
            checkpoint ? `Expected: ${expectationText(checkpoint.expect || { kind: 'self' })}` : '',
            coachLadderContext({
              ladder: {given: activeHintIndex, attempts: isLessonComplete(activeLesson.id) ? 1 : 0, revealed: activeRevealOpen, prompt: checkpoint?.prompt || activeLesson.summary || activeLesson.title},
              evidencePacket: coachEvidencePacket({lessonId: activeLesson.id, conceptId: activeLesson.conceptId || '', hintsUsed: activeHintIndex})
            })
          ].filter(Boolean).join('\n')
        : ''
    };
  },
  insert: text => {
    if (!checkpointEditor) return;
    checkpointEditor.insert(text);
    saveDraft();
  }
});

async function ensureNotebook() {
  if (notebook) return notebook;
  const {createNotebook} = await import('./notebook.js');
  notebook = createNotebook({
    onAsk: ({ title }) => {
      coach.open();
      coach.ask(`Explain this notebook example ("${title}") in plain language, then ask me one question about it.`);
    }
  });
  return notebook;
}
initLibraryLazy({
  getEditor: () => (notebook && notebook.isOpen() ? notebook.getEditor() : checkpointEditor)
});

pathPicker = createLearnPathPicker({
  tracks: curriculum.tracks,
  lessons: ordered,
  storage: browserStorage(),
  isComplete: isLessonComplete,
  activeLessonId: () => activeId,
  getProgress: () => progress,
  renderEmpty: host => renderStatus(host, {
    state: 'no-results',
    surface: 'learn.html',
    surfaceName: 'Learn',
    cause: 'No lesson matches that search.',
    nextStep: 'Edit the search text. Your search stays in the field.',
    handlers: {
      'edit-query': () => {
        const field = $('#path-search');
        field?.focus();
        field?.select?.();
        return {ok: true, keptInput: true};
      }
    }
  }),
  onOpen: () => updatePathHead(),
  onSelect: lesson => openLesson(lesson.id)
});
pathPicker.bindTrigger($('#path-open'));
for (const button of document.querySelectorAll('button[data-learn-tab]')) {
  button.addEventListener('click', () => setLearnTab(button.dataset.learnTab));
}
window.addEventListener('hashchange', () => {
  if (location.hash === '#checkpoint-editor') {
    setLearnTab('code');
    requestAnimationFrame(() => $('#checkpoint-editor')?.scrollIntoView({block: 'start', behavior: 'smooth'}));
  }
});

renderProgress();
// The path list is 1,112 nodes. Build it after the first paint so it is ready
// for the closed dialog and for completion counts, without holding the startup
// task that the editor and lesson text need.
const settleSidebar = () => { pathPicker?.ensureRendered(); };
if ('requestIdleCallback' in window) requestIdleCallback(settleSidebar, {timeout: 300});
else setTimeout(settleSidebar, 50);

const initialParams = new URLSearchParams(location.search);
const requested = initialParams.get('lesson');
const initial = initialLessonId({
  requested: initialContext.context.lesson || requested,
  language: requestedLanguage,
  saved: progress.lastId,
  ordered,
  hasLesson: id => byId.has(id)
});
if (initialContext.needsRecovery) toast(initialContext.recovery[0]);
if (initial) openLesson(initial);

window.codefieldWorkspaceActions = {
  ...(window.codefieldWorkspaceActions || {}),
  run: async () => {
    if (!activeLesson) return false;
    const findRun = () => [...document.querySelectorAll('.checkpoint-actions [data-core-run], .checkpoint .run, [data-core-run]')].find(button => button.isConnected);
    let run = findRun();
    for (let attempt = 0; attempt < 20 && (!run || run.disabled); attempt += 1) {
      await new Promise(resolve => setTimeout(resolve, 100));
      run = findRun();
    }
    if (!run || run.disabled) return false;
    setLearnTab('code');
    run.click();
    return true;
  },
  results: () => {
    if (!activeLesson) return false;
    setLearnTab('code');
    const panel = document.querySelector('.learning-output') || document.querySelector('.checkpoint');
    if (!panel) return false;
    const target = panel.querySelector('.checkpoint-result, [data-observed-values], .checkpoint-replay-host') || panel;
    const reveal = () => {
      panel.scrollIntoView({block: 'nearest', inline: 'nearest', behavior: 'instant'});
      if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
      target.focus?.({preventScroll: true});
    };
    reveal();
    requestAnimationFrame(reveal);
    setTimeout(reveal, 60);
    return true;
  }
};

mountPaneWidths(document.querySelector('.learn-shell'),[document.querySelector('.lesson-pane'),document.querySelector('.learn-workbench')],[385,415],['Resize lesson and workbench'],'learn',760);
