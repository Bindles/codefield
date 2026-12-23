import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { LESSONS, SOURCES, STAGES, COURSE_META, LAB_FACTS, courseStart, courseMetaLabel } from '../app/learning-lab-data.js';
import { readLearningLabState, writeLearningLabState } from '../app/learning-lab-state.js';
import { learningToLearnPack } from '../app/content/learning-to-learn-path.js';
import { sanitizeHtml } from '../app/sanitize.js';
import {
  localDate,
  isoDate,
  daysUntil,
  scheduleOffsets,
  reviewDays,
  retentionSeries,
  calibrationReading,
  formatClock
} from '../app/learning-lab-model.js';

test('date-only values stay on their local calendar day', () => {
  const date = new Date(2026, 11, 26, 12);
  assert.equal(isoDate(date), '2026-12-26');
  assert.equal(localDate('2026-12-26'), localDate(date));
  assert.equal(localDate(isoDate(date)), localDate(date));
  assert.equal(localDate('not a date'), '');
});

test('calendar-day deadlines are rejected on the day and accepted tomorrow', () => {
  const now = new Date(2026, 11, 5, 18, 30);
  assert.equal(daysUntil('2026-12-05', now), 0, 'today has no runway');
  assert.equal(daysUntil('2026-12-06', now), 1, 'tomorrow has one day');
  assert.equal(daysUntil('2026-12-04', now), -1, 'yesterday is in the past');
  assert.ok(Number.isNaN(daysUntil('not a date', now)));
});

test('spacing offsets stay inside the available days and remain unique and ordered', () => {
  assert.deepEqual(scheduleOffsets(31, 4), [6, 12, 18, 24]);
  for (const days of [2, 5, 30, 120]) {
    for (const count of [3, 4, 5, 6]) {
      const offsets = scheduleOffsets(days, count);
      assert.ok(offsets.length > 0, `${count} returns over ${days} days has a plan`);
      assert.equal(new Set(offsets).size, offsets.length, 'offsets do not duplicate');
      assert.deepEqual(offsets, [...offsets].sort((a, b) => a - b), 'offsets are ordered');
      assert.ok(offsets.every(offset => offset >= 1 && offset <= Math.max(1, days - 1)), 'offsets stay before the deadline');
    }
  }
});

test('review days are spread across the horizon instead of compressed at the start', () => {
  assert.deepEqual(reviewDays(0, 30), []);
  const days = reviewDays(3, 30);
  assert.equal(days.length, 3);
  assert.ok(days[0] > 5, 'the first review is not crammed into the first days');
  assert.ok(days[2] > 20, 'the last review is near the end of the horizon');
});

test('spaced reviews flatten the retention model and improve the final estimate', () => {
  const none = retentionSeries(30, 0);
  const spaced = retentionSeries(30, 3);
  assert.equal(none.spaced.length, 31);
  assert.ok(spaced.final > none.final, 'spacing improves final recall');
  assert.ok(spaced.final > 20 && spaced.final < 100, 'the illustrative model stays bounded');
  assert.equal(spaced.reviews.length, 3);
  assert.ok(spaced.spaced.every(point => point.value >= 0 && point.value <= 100));
});

test('calibration names the prediction and confidence signals separately', () => {
  const split = calibrationReading({
    predictedScore: 0,
    score: 5,
    confidences: [100, 100, 100, 100, 100]
  });
  assert.notEqual(split.direction, 'well calibrated');
  assert.match(split.advice, /underpredicted/);
  assert.match(split.advice, /average confidence was close to performance/i);

  const bothHigh = calibrationReading({
    predictedScore: 5,
    score: 0,
    confidences: [100, 100, 100, 100, 100]
  });
  assert.equal(bothHigh.direction, 'overpredicted');
  assert.match(bothHigh.advice, /both signals ran high/i);

  const mixed = calibrationReading({
    predictedScore: 5,
    score: 2,
    confidences: [0, 0, 0, 0, 0]
  });
  assert.equal(mixed.direction, 'split signal');
  assert.match(mixed.advice, /two signals disagree/i);

  const calibrated = calibrationReading({
    predictedScore: 3,
    score: 3,
    confidences: [60, 60, 60, 60, 60]
  });
  assert.equal(calibrated.direction, 'well calibrated');
  assert.match(calibrated.advice, /lined up/i);
});

test('the lab course map stays in sync with the Learn path', () => {
  assert.equal(LESSONS.length, learningToLearnPack.tutorials.length);
  assert.equal(STAGES.length, learningToLearnPack.paths[0].stages.length);
  assert.match(COURSE_META, /4 stages · 10 lessons · 6 experiments · about 7 hours/);
  for (const lesson of LESSONS) {
    const tutorial = learningToLearnPack.tutorials.find(item => item.id === lesson.id);
    assert.ok(tutorial, `${lesson.id} still exists in the course`);
    assert.equal(tutorial.title.replace(/^\d+ · /, ''), lesson.title, `${lesson.id} title matches`);
    assert.equal(lesson.blurb, tutorial.summary.match(/^.*?[.!?](?:\s|$)/)?.[0].trim() || tutorial.summary, `${lesson.id} blurb matches`);
    assert.equal(lesson.minutes, tutorial.minutes, `${lesson.id} duration matches`);
    const stage = learningToLearnPack.paths[0].stages.find(item => item.tutorials.includes(lesson.id));
    assert.ok(stage, `${lesson.id} is still in a stage`);
    assert.equal(stage.title.replace(/^Stage \d+ · /, ''), lesson.stage, `${lesson.id} stage matches`);
    assert.equal(stage.summary, STAGES.find(item => item.title === lesson.stage)?.summary, `${lesson.id} stage summary matches`);
  }
});

test('the lab source list stays within the course evidence base', () => {
  const courseSources = new Map();
  for (const tutorial of learningToLearnPack.tutorials) {
    for (const section of tutorial.sections) {
      for (const match of (section.html || '').matchAll(/<a href="(https:[^"]+)">([^<]+)<\/a>/g)) {
        if (!courseSources.has(match[1])) courseSources.set(match[1], new Set());
        courseSources.get(match[1]).add(match[2]);
      }
    }
  }
  assert.ok(SOURCES.length >= 8);
  for (const [label, url] of SOURCES) assert.ok(courseSources.get(url)?.has(label), `${label} is also cited with the same label in the course`);
});

test('lab completion facts derive from the course and handle the finished state', () => {
  assert.deepEqual(LAB_FACTS, { lessons: 10, experiments: 6, hours: '~7 hrs' });
  assert.equal(courseMetaLabel(0), COURSE_META);
  assert.match(courseMetaLabel(2), /2 of 10 complete/);
  assert.equal(courseStart({}).label, 'Start lesson 01');
  const some = courseStart({ [LESSONS[0].id]: 'done', [LESSONS[1].id]: 'done' });
  assert.equal(some.label, 'Continue lesson 03');
  assert.equal(some.lessonId, LESSONS[2].id);
  const all = courseStart(Object.fromEntries(LESSONS.map(lesson => [lesson.id, 'done'])));
  assert.equal(all.label, 'Review the capstone');
  assert.equal(all.lessonId, LESSONS[LESSONS.length - 1].id);
});

test('the course can link to the local Learning Lab after sanitizing', () => {
  const practice = learningToLearnPack.tutorials[0].sections.find(section => section.title === 'Practice wing');
  assert.ok(practice, 'lesson 01 keeps its practice-wing callout');
  const rendered = sanitizeHtml(practice.html);
  assert.match(rendered, /href="\.\/learning-lab\.html"/);
  assert.match(rendered, />Learning Lab<\/a>/);
  assert.match(sanitizeHtml('<a href="#checkpoint">Checkpoint</a>'), /href="#checkpoint"/);
  assert.doesNotMatch(sanitizeHtml('<a href="javascript:alert(1)">bad</a>'), /href=/);
  assert.doesNotMatch(sanitizeHtml('<a href="//example.com">bad</a>'), /href=/);
});

test('the capstone applies the full loop and closes the path in the lab', () => {
  const capstone = learningToLearnPack.tutorials.find(tutorial => tutorial.id === 'ltl-10-system');
  assert.ok(capstone);
  const text = capstone.sections.map(section => `${section.title || ''} ${section.html || ''} ${section.answer || ''} ${section.prompt || ''}`).join(' ');
  assert.match(text, /Capstone studio/);
  assert.match(text, /Maya/);
  assert.match(text, /Teach it back in 90 seconds/);
  assert.match(text, /The next rep/);
  assert.match(text, /learning-lab\.html#planner-lab/);
  assert.match(text, /learning-lab\.html#focus-lab/);
});

test('practice prompts do not claim the lesson is over before the practice ladder', () => {
  const earlyCloses = learningToLearnPack.tutorials.flatMap(tutorial =>
    tutorial.sections
      .filter(section => section.type === 'retrieval' && /close the lesson/i.test(section.prompt || ''))
      .map(section => section.prompt)
  );
  assert.deepEqual(earlyCloses, []);
  const lessonOne = learningToLearnPack.tutorials.find(tutorial => tutorial.id === 'ltl-01-loop');
  const retrieval = lessonOne.sections.find(section => section.type === 'retrieval');
  assert.match(retrieval.prompt, /^Set the lesson aside/);
});

test('clock formatting stays readable at and beyond zero', () => {
  assert.equal(formatClock(1500), '25:00');
  assert.equal(formatClock(0), '00:00');
  assert.equal(formatClock(-5), '00:00');
});

class MemoryStorage {
  constructor(entries = {}) { this.data = new Map(Object.entries(entries)); }
  get length() { return this.data.size; }
  key(index) { return [...this.data.keys()][index] ?? null; }
  getItem(key) { return this.data.has(key) ? this.data.get(key) : null; }
  setItem(key, value) { this.data.set(key, String(value)); }
}

test('Learning Lab state migrates old values once and writes only the shared ledger', () => {
  const legacy = JSON.stringify({
    myth: { 0: 1 },
    interleave: { 1: 2 },
    planner: { topic: 'hash maps', date: '2026-12-23', sessions: 2, minutes: 25 }
  });
  const storage = new MemoryStorage({ 'codefield.learninglab.v1': legacy });

  const loaded = readLearningLabState(storage);
  assert.deepEqual(loaded, JSON.parse(legacy));
  assert.deepEqual(JSON.parse(storage.getItem('codefield.learner.v1')).progress.learningLab, JSON.parse(legacy));
  assert.equal(storage.getItem('codefield.learninglab.v1'), legacy, 'old key stays untouched');

  assert.equal(writeLearningLabState({ ...loaded, myth: { 0: 0, 2: 1 } }, storage), true);
  assert.deepEqual(readLearningLabState(storage).myth, { 0: 0, 2: 1 });
  assert.equal(storage.getItem('codefield.learninglab.v1'), legacy, 'writing never touches the old key');
  const saved = JSON.parse(storage.getItem('codefield.learner.v1'));
  assert.deepEqual(saved.progress.learningLab.myth, { 0: 0, 2: 1 });
  assert.equal(saved.progress.learningLab.planner.topic, 'hash maps');
});

test('Learning Lab reads the ledger value when both old and new stores exist', () => {
  const old = JSON.stringify({ myth: { 0: 0 }, interleave: {}, planner: { topic: 'old' } });
  const ledger = JSON.stringify({ version: 1, progress: { learningLab: { myth: { 0: 1 }, interleave: { 2: 1 }, planner: { topic: 'new' } } } });
  const storage = new MemoryStorage({
    'codefield.learninglab.v1': old,
    'codefield.learner.v1': ledger
  });

  const loaded = readLearningLabState(storage);
  assert.equal(loaded.planner.topic, 'new');
  assert.deepEqual(loaded.myth, { 0: 1 });
  assert.equal(storage.getItem('codefield.learninglab.v1'), old);
});

test('Learning Lab state source uses the shared learner ledger', async () => {
  const source = await readFile(new URL('../app/learning-lab-state.js', import.meta.url), 'utf8');
  assert.match(source, /from '\.\/learner-state\.js'/);
  assert.match(source, /from '\.\/learner-state-migrate\.js'/);
  assert.match(source, /migrateLearnerState\(/);
  assert.match(source, /readLearnerState\(/);
  assert.match(source, /writeLearnerState\(/);
  assert.doesNotMatch(source, /codefield\.learninglab\.v1/);
  assert.doesNotMatch(source, /setItem\(/);
});
