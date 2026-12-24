// Learning loop model.
//
// One memory ledger feeds three views:
//   - stage readiness (quizzes, reviews, checkpoints, problem attempts)
//   - the next best action, with a reason a learner can inspect
//   - the recall deck itself
//
// Everything is derived from local state. No score is invented when no
// evidence exists; an empty stage says "Not started" rather than 0% ready.

import {
  buildLedgerCards,
  dueRecallCards,
  formatNextDue,
  newRecallCards
} from './recall-model.js';
import {listLearningEvidence, evidenceByConcept} from './learning-evidence.js';
import {CONCEPT_LEVELS, getConcept} from './learning-graph.js';

export const MASTERY_BANDS = Object.freeze([
  {id: 'empty', label: 'Not started', min: 0},
  {id: 'fragile', label: 'Fragile', min: 0.2},
  {id: 'building', label: 'Building', min: 0.4},
  {id: 'steady', label: 'Steady', min: 0.65},
  {id: 'ready', label: 'Ready', min: 0.85}
]);

function cleanText(value, limit = 200) {
  return String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, limit);
}

function unique(values) {
  return [...new Set((Array.isArray(values) ? values : []).filter(Boolean).map(value => String(value)))];
}

function ratio(numerator, denominator) {
  if (!denominator) return 0;
  return Math.min(1, Math.max(0, numerator / denominator));
}

function bandFor(score, available) {
  if (!available) return MASTERY_BANDS[0];
  let band = MASTERY_BANDS[1];
  for (const item of MASTERY_BANDS.slice(1)) {
    if (score >= item.min) band = item;
  }
  return band;
}

function cardState(state, id) {
  return state?.cards?.[id] || null;
}

/** Quiz cards plus checkpoint, bug-hunt and failed-test cards. */
export function loopCards(contentCards = [], state = {}) {
  return [...(Array.isArray(contentCards) ? contentCards : []), ...buildLedgerCards(state)];
}

function checkpointEvidence(state) {
  const latest = new Map();
  for (const item of Array.isArray(state?.evidence) ? state.evidence : []) {
    if (item.kind !== 'checkpoint') continue;
    const current = latest.get(item.sourceId);
    if (!current || item.at >= current.at) latest.set(item.sourceId, item);
  }
  return latest;
}

/**
 * Readiness for one stage. Each signal is optional: a stage with no problems
 * does not get a free problem score, and a stage with no quiz does not get a
 * quiz score. The score is the weighted average of the signals that exist.
 */
export function computeStageReadiness(stage = {}, state = {}) {
  const lessonIds = unique(stage.lessonIds);
  const problemSlugs = unique(stage.problemSlugs);
  const cards = Array.isArray(stage.cards) ? stage.cards : [];
  const quizCards = cards.filter(card => card.kind === 'quiz' && lessonIds.includes(card.lessonId));
  let quizAttempts = 0;
  let quizCorrect = 0;
  let quizSeen = 0;
  let reviewed = 0;
  for (const card of quizCards) {
    const saved = cardState(state, card.id);
    if (!saved) continue;
    if (saved.attempts > 0) quizSeen += 1;
    quizAttempts += saved.attempts || 0;
    quizCorrect += saved.correct || 0;
    if (saved.reviewedAt > 0) reviewed += 1;
  }
  const quizScore = quizSeen
    ? 0.55 * ratio(quizCorrect, quizAttempts) + 0.45 * ratio(quizSeen, quizCards.length)
    : 0;

  const checkpointRows = [...checkpointEvidence(state).values()]
    .filter(item => lessonIds.some(id => item.sourceId.startsWith(`checkpoint::${id}::`)));
  const checkpointPassed = checkpointRows.filter(item => item.result === 'pass').length;
  const checkpointScore = checkpointRows.length ? ratio(checkpointPassed, checkpointRows.length) : 0;

  const attempts = stage.attempts && typeof stage.attempts === 'object' ? stage.attempts : {};
  const solved = problemSlugs.filter(slug => attempts[slug]?.passed || attempts[`${slug}:harder`]?.passed).length;
  const problemTouched = problemSlugs.some(slug => attempts[slug] || attempts[`${slug}:harder`]);
  const problemScore = problemSlugs.length ? ratio(solved, problemSlugs.length) : 0;

  const reviewScore = quizSeen ? ratio(reviewed, quizSeen) : 0;

  const signals = [
    {key: 'quiz', label: 'Quiz recall', weight: 0.3, available: quizSeen > 0, score: quizScore, detail: quizCards.length ? `${quizCorrect}/${quizAttempts} correct · ${quizSeen}/${quizCards.length} tried` : 'No quiz cards in this stage'},
    {key: 'review', label: 'Spaced review', weight: 0.15, available: quizSeen > 0, score: reviewScore, detail: quizSeen ? `${reviewed}/${quizSeen} cards reviewed` : 'No reviews yet'},
    {key: 'checkpoint', label: 'Checkpoints', weight: 0.3, available: checkpointRows.length > 0, score: checkpointScore, detail: checkpointRows.length ? `${checkpointPassed}/${checkpointRows.length} passed` : 'No checkpoint evidence'},
    {key: 'problems', label: 'Problem attempts', weight: 0.25, available: problemTouched, score: problemScore, detail: problemSlugs.length ? `${solved}/${problemSlugs.length} examples passed` : 'No problems in this stage'}
  ];
  const available = signals.filter(signal => signal.available);
  const weight = available.reduce((sum, signal) => sum + signal.weight, 0);
  const score = weight ? available.reduce((sum, signal) => sum + signal.score * signal.weight, 0) / weight : 0;
  const band = bandFor(score, available.length > 0);
  return {
    id: cleanText(stage.id, 80) || `stage-${stage.index ?? 0}`,
    title: cleanText(stage.title, 160) || 'Stage',
    index: Number.isInteger(stage.index) ? stage.index : 0,
    score: Math.round(score * 100),
    band: band.id,
    bandLabel: band.label,
    signals,
    evidenceCount: quizSeen + checkpointRows.length + solved,
    href: cleanText(stage.href, 300)
  };
}

export function computeMasteryMap({stages = [], state = {}} = {}) {
  const rows = (Array.isArray(stages) ? stages : []).map((stage, index) =>
    computeStageReadiness({...stage, index}, state));
  const evidence = rows.filter(row => row.evidenceCount > 0);
  return {
    stages: rows,
    started: evidence.length,
    total: rows.length,
    score: rows.length ? Math.round(rows.reduce((sum, row) => sum + row.score, 0) / rows.length) : 0
  };
}

function learnHref(base, lessonId, language) {
  const url = new URL(base, 'http://codefield.local/');
  url.searchParams.set('lesson', lessonId);
  if (language) url.searchParams.set('language', language);
  return url.pathname.replace(/^\//, './') + url.search;
}

function problemHref(base, slug, language) {
  const url = new URL(base, 'http://codefield.local/');
  url.searchParams.set('p', slug);
  url.searchParams.set('mode', 'problem');
  if (language) url.searchParams.set('language', language);
  return url.pathname.replace(/^\//, './') + url.search;
}

function bugHref(base, packId) {
  const url = new URL(base, 'http://codefield.local/');
  url.searchParams.set('pack', packId);
  return url.pathname.replace(/^\//, './') + url.search;
}

function latestEvidence(state, kind) {
  const items = (Array.isArray(state?.evidence) ? state.evidence : []).filter(item => item.kind === kind);
  return items.sort((a, b) => b.at - a.at)[0] || null;
}

function hasLaterPass(state, sourceId, at) {
  return (Array.isArray(state?.evidence) ? state.evidence : []).some(item =>
    item.sourceId === sourceId && item.result === 'pass' && item.at >= at);
}

const LEVEL_RANK = new Map(CONCEPT_LEVELS.map(level => [level.id, level.rank]));
const LEVEL_BY_RANK = [...CONCEPT_LEVELS].sort((a, b) => a.rank - b.rank);

function parsedTime(value) {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  const text = typeof value === 'string' && value.trim() ? value : '';
  const parsed = text ? Date.parse(text) : NaN;
  return Number.isFinite(parsed) ? parsed : 0;
}

function levelRank(level) {
  return LEVEL_RANK.get(level) || 0;
}

function evidencePhrase(item) {
  const source = cleanText(item.source, 30) || 'practice';
  const detail = cleanText(item.detail, 160);
  const base = `Your last ${item.level} check ${item.result === 'fail' ? 'failed' : 'was only partly complete'} (${source}).`;
  return detail ? `${base} ${detail}` : base;
}

/**
 * Find the highest-value concept that needs evidence. A failed or partial
 * check stays weak until a later pass at the same or a higher level. A concept
 * with passes only is weak until its next evidence level exists. No evidence
 * means no weak concept: the model never invents one.
 */
function findWeakConcept(state = {}) {
  const evidence = listLearningEvidence(state);
  if (!evidence.length) return null;
  const summary = evidenceByConcept(state);
  const byConcept = new Map();
  for (const item of evidence) {
    if (!byConcept.has(item.conceptId)) byConcept.set(item.conceptId, []);
    byConcept.get(item.conceptId).push(item);
  }
  const candidates = [];
  for (const [conceptId, records] of byConcept) {
    const ordered = [...records].sort((a, b) => parsedTime(a.at) - parsedTime(b.at) || a.id.localeCompare(b.id));
    const info = summary[conceptId] || {};
    let unresolved = null;
    for (let index = 0; index < ordered.length; index += 1) {
      const item = ordered[index];
      if (item.result !== 'fail' && item.result !== 'partial') continue;
      const resolved = ordered.slice(index + 1).some(later =>
        later.result === 'pass' && levelRank(later.level) >= levelRank(item.level));
      if (!resolved) unresolved = item;
    }
    const highestLevel = info.highestLevel || '';
    const highestRank = info.highestRank || levelRank(highestLevel);
    const concept = getConcept(conceptId);
    let priority = 0;
    let nextLevel = '';
    let why = '';
    if (unresolved) {
      nextLevel = unresolved.level;
      why = `${evidencePhrase(unresolved)} Retry one short ${nextLevel} step.`;
    } else {
      if (highestRank >= 7) continue;
      nextLevel = LEVEL_BY_RANK.find(level => level.rank > highestRank)?.id || '';
      if (!nextLevel) continue;
      priority = 1;
      why = `You passed ${highestLevel || 'the first check'}, but there is no ${nextLevel} evidence yet.`;
    }
    candidates.push({
      priority,
      conceptId,
      title: concept?.title || conceptId,
      nextLevel,
      highestLevel,
      highestRank,
      passedLevels: [...(info.passedLevels || [])],
      attempts: info.attempts || ordered.length,
      why,
      lessonId: concept?.lessonIds?.[0] || '',
      stage: concept?.stage ?? 99
    });
  }
  candidates.sort((a, b) =>
    a.priority - b.priority || a.highestRank - b.highestRank || a.stage - b.stage || a.conceptId.localeCompare(b.conceptId));
  return candidates[0] || null;
}

function safeProjectHref(value) {
  const href = cleanText(value, 300);
  return /^(?:#|\.{0,2}\/|\/(?!\/)|https?:\/\/)/i.test(href) ? href : '';
}

function normalizeActiveProject(value) {
  if (!value || typeof value !== 'object') return null;
  const title = cleanText(value.title, 160);
  if (!title) return null;
  const milestone = cleanText(value.milestone, 160);
  const nextTest = cleanText(value.nextTest, 160);
  const nextStep = cleanText(value.nextStep, 160);
  if (!milestone && !nextTest && !nextStep) return null;
  const edited = parsedTime(value.lastEditedAt);
  return {
    id: cleanText(value.id, 120),
    title,
    milestone,
    nextTest,
    nextStep,
    href: safeProjectHref(value.href) || './projects.html',
    lastEditedAt: edited ? new Date(edited).toISOString() : ''
  };
}

function timeAgo(now, at) {
  if (!at) return '';
  const minutes = Math.floor(Math.max(0, now - at) / 60000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes} minute${minutes === 1 ? '' : 's'} ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? '' : 's'} ago`;
  const days = Math.floor(hours / 24);
  if (days === 1) return '1 day ago';
  if (days < 30) return `${days} days ago`;
  const months = Math.floor(days / 30);
  return `${months} month${months === 1 ? '' : 's'} ago`;
}

function projectWhy(project, now) {
  const parts = [];
  if (project.milestone) parts.push(`Current milestone: ${project.milestone}.`);
  else if (project.nextStep) parts.push(`Next step: ${project.nextStep}.`);
  if (project.nextTest) parts.push(`Next test: ${project.nextTest}.`);
  const edited = parsedTime(project.lastEditedAt);
  if (edited) parts.push(`Last edited ${timeAgo(now, edited)}.`);
  return parts.join(' ');
}

function normalizePlan(plan) {
  const source = plan && typeof plan === 'object' ? plan : {};
  const minutes = Number(source.minutes);
  return {
    ...source,
    weeklyIntent: cleanText(source.weeklyIntent, 200),
    minutes: Number.isFinite(minutes) && minutes > 0 ? Math.floor(minutes) : 0
  };
}

function recentTraceInsight(state = {}) {
  const evidence = listLearningEvidence(state);
  for (let index = evidence.length - 1; index >= 0; index -= 1) {
    const item = evidence[index];
    const detail = cleanText(item.detail, 240);
    if (item.level === 'trace' && item.result === 'pass' && detail) return detail;
  }
  return '';
}

/**
 * Rank the next moves. The first item is a recommendation, not a score. Every
 * candidate carries the evidence that produced it so the learner can disagree.
 */
export function nextBestAction({
  state = {},
  cards = [],
  lessons = [],
  completedIds = new Set(),
  currentLessonId = '',
  path = null,
  attempts = {},
  language = 'javascript',
  hrefs = {},
  activeProject = null,
  plan = null,
  now = Date.now()
} = {}) {
  const base = {
    recall: './learn.html?recall=1',
    learn: './learn.html',
    practice: './problems-v2.html',
    bug: './bug-hunt.html',
    ...(hrefs || {})
  };
  const languageId = cleanText(language, 30) || 'javascript';
  const completed = completedIds instanceof Set ? completedIds : new Set(completedIds || []);
  const actions = [];

  const due = dueRecallCards(state, cards, now);
  if (due.length) {
    const oldest = due[0];
    const saved = state.cards?.[oldest.id];
    actions.push({
      id: 'due-review',
      kind: 'review',
      title: due.length === 1 ? 'Review one due card' : `Review ${due.length} due cards`,
      why: `The oldest review was scheduled for ${formatNextDue(now, saved?.dueAt)}. Retrieval now protects what is starting to fade.`,
      href: base.recall,
      label: 'Start recall',
      evidence: `${due.length} due · ${due.filter(card => card.kind !== 'quiz').length} from checkpoints or practice`
    });
  }

  const checkpoint = latestEvidence(state, 'checkpoint');
  if (checkpoint && checkpoint.result === 'fail' && !hasLaterPass(state, checkpoint.sourceId, checkpoint.at)) {
    const [, lessonId = '', lessonLanguage = languageId] = checkpoint.sourceId.split('::');
    actions.push({
      id: 'checkpoint-retry',
      kind: 'checkpoint',
      title: `Finish the checkpoint for ${checkpoint.title}`,
      why: `The last run did not pass. One small change is usually closer than a reread.${checkpoint.detail ? ` Last result: ${checkpoint.detail}` : ''}`,
      href: learnHref(base.learn, lessonId, lessonLanguage) + '#checkpoint-editor',
      label: 'Retry the checkpoint',
      evidence: `Failed ${new Date(checkpoint.at).toLocaleDateString()}`
    });
  }

  const bug = latestEvidence(state, 'bug');
  if (bug && bug.result !== 'pass') {
    const packId = bug.sourceId.replace(/^bug::/, '');
    actions.push({
      id: 'bug-retry',
      kind: 'bug',
      title: `Revisit “${bug.title}”`,
      why: `A bug hunt is still marked ${bug.result === 'partial' ? 'partly solved' : 'unfinished'}. Name the root cause, not just the passing output.`,
      href: bugHref(base.bug, packId),
      label: 'Open the bug hunt',
      evidence: bug.detail || 'Latest bug-hunt attempt'
    });
  }

  const quizCards = cards.filter(card => card.kind === 'quiz');
  const weak = quizCards
    .map(card => {
      const saved = cardState(state, card.id);
      if (!saved || !saved.attempts) return null;
      const accuracy = ratio(saved.correct, saved.attempts);
      const recentMiss = saved.lastResult === 'wrong' && !saved.reviewedAt;
      if (accuracy >= 0.6 && !recentMiss) return null;
      return {card, saved, accuracy};
    })
    .filter(Boolean)
    .sort((a, b) => a.accuracy - b.accuracy || b.saved.attempts - a.saved.attempts)[0];
  if (weak) {
    const lesson = lessons.find(item => item.id === weak.card.lessonId);
    actions.push({
      id: 'weak-quiz',
      kind: 'quiz',
      title: `Revisit “${weak.card.lessonTitle}”`,
      why: `You answered ${weak.saved.correct} of ${weak.saved.attempts} attempts correctly. The question “${weak.card.question}” is the weak spot to reread and explain.`,
      href: learnHref(base.learn, weak.card.lessonId, weak.card.language || languageId),
      label: 'Open the lesson',
      evidence: `${weak.saved.correct}/${weak.saved.attempts} correct${lesson ? ` · ${lesson.minutes} min lesson` : ''}`
    });
  }

  const weakConcept = findWeakConcept(state);
  if (weakConcept) {
    actions.push({
      id: 'weak-concept',
      kind: 'concept',
      title: `Practice ${weakConcept.title}: next ${weakConcept.nextLevel} step`,
      why: weakConcept.why,
      href: weakConcept.lessonId ? learnHref(base.learn, weakConcept.lessonId, languageId) : base.learn,
      label: 'Practice this concept',
      evidence: `${weakConcept.highestLevel || 'No pass yet'} · ${weakConcept.attempts} check${weakConcept.attempts === 1 ? '' : 's'}`,
      conceptId: weakConcept.conceptId,
      nextLevel: weakConcept.nextLevel
    });
  }

  const project = normalizeActiveProject(activeProject);
  if (project) {
    const detail = [
      project.milestone ? `Milestone: ${project.milestone}` : '',
      project.nextTest ? `Next test: ${project.nextTest}` : ''
    ].filter(Boolean).join(' · ');
    actions.push({
      id: 'active-project',
      kind: 'project',
      title: `Continue “${project.title}”`,
      why: projectWhy(project, now),
      href: project.href,
      label: 'Open project',
      evidence: detail || 'Active project',
      projectId: project.id || undefined
    });
  }

  const ordered = (Array.isArray(lessons) ? lessons : []).filter(lesson => lesson?.id);
  const currentIndex = currentLessonId ? ordered.findIndex(lesson => lesson.id === currentLessonId) : -1;
  const nextLesson = ordered.slice(Math.max(0, currentIndex + 1)).find(lesson => !completed.has(lesson.id))
    || ordered.find(lesson => !completed.has(lesson.id));
  const problem = path?.nextProblem?.slug ? path.nextProblem : null;
  // A challenge tied to the lesson just finished comes before the next lesson:
  // the learner applies the idea on their own while it is fresh.
  const problemIsCurrent = Boolean(problem && problem.lessonId && problem.lessonId === currentLessonId);
  const pushNextProblem = () => {
    if (!problem) return;
    actions.push({
      id: 'next-problem',
      kind: 'problem',
      title: `Solve “${problem.title || problem.slug}”`,
      why: problemIsCurrent
        ? 'It is the independent practice challenge for this lesson. Apply the idea on your own while it is fresh, then compare approaches.'
        : `It is the next unsolved problem in ${path.title || 'this path'}. Apply the idea while it is fresh, then compare approaches.`,
      href: problemHref(base.practice, problem.slug, languageId),
      label: 'Open the problem',
      evidence: `${problem.stage ? problem.stage + ' · ' : ''}${problem.difficulty || 'practice'}`
    });
  };
  if (problemIsCurrent) pushNextProblem();
  if (nextLesson && nextLesson.id !== currentLessonId) {
    actions.push({
      id: 'next-tutorial',
      kind: 'learn',
      title: `Start “${nextLesson.title}”`,
      why: `It is the next unfinished tutorial${currentIndex >= 0 ? ' after this lesson' : ''}. ${nextLesson.summary || ''}`.trim(),
      href: learnHref(base.learn, nextLesson.id, nextLesson.language || languageId),
      label: 'Open the tutorial',
      evidence: `${nextLesson.minutes || 10} min · ${nextLesson.level || 'beginner'}`
    });
  }
  if (!problemIsCurrent) pushNextProblem();

  const fresh = newRecallCards(state, cards, {completedIds: completed, scope: 'completed'});
  if (!due.length && fresh.length) {
    actions.push({
      id: 'new-recall',
      kind: 'review',
      title: `Try ${Math.min(3, fresh.length)} new recall card${Math.min(3, fresh.length) === 1 ? '' : 's'}`,
      why: 'A short retrieval pass is more useful than rereading the next section. New cards keep the loop alive without waiting for a lapse.',
      href: base.recall,
      label: 'Open the deck',
      evidence: `${fresh.length} ready`
    });
  }

  if (!actions.length) {
    actions.push({
      id: 'open-practice',
      kind: 'practice',
      title: 'Choose a problem and make a first attempt',
      why: 'No reviews are due and no weak evidence is waiting. A fresh attempt is the best way to create the next useful signal.',
      href: base.practice,
      label: 'Browse practice',
      evidence: 'Nothing due'
    });
  }

  return {
    primary: actions[0],
    alternatives: actions.slice(1, 5),
    actions
  };
}

/**
 * Today command-center model. One next action plus due counts, one weak
 * concept, active project, plan defaults, and the latest useful trace insight.
 * Read-only: no storage, no DOM, no score.
 */
export function buildTodayModel({
  state = {},
  cards = [],
  lessons = [],
  completedIds = new Set(),
  currentLessonId = '',
  path = null,
  attempts = {},
  language = 'javascript',
  hrefs = {},
  activeProject = null,
  plan = null,
  now = Date.now()
} = {}) {
  const actions = nextBestAction({
    state, cards, lessons, completedIds, currentLessonId, path, attempts, language, hrefs, activeProject, plan, now
  });
  const due = dueRecallCards(state, cards, now);
  const dueCount = due.length;
  return {
    continueAction: actions.primary,
    alternatives: actions.alternatives,
    dueCount,
    dueMinutes: dueCount ? Math.max(1, Math.ceil(dueCount / 5) * 2) : 0,
    weakConcept: findWeakConcept(state),
    activeProject: normalizeActiveProject(activeProject),
    plan: normalizePlan(plan),
    recentTraceInsight: recentTraceInsight(state)
  };
}
