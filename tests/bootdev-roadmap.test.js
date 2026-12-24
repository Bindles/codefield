import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BOOTDEV_STAGES, BOOTDEV_TRACKS, bootdevStages, bootdevTrack } from '../src/bootdev-path.js';
import { chapterProgress, bootdevRoadmap, QUALITY_GATES, SLICES, ROADMAP_DATE, BOOTDEV_BENCHMARK, BOOTDEV_GAPS, BOOTDEV_CHECKED } from '../src/bootdev-roadmap.js';
import { bootdevRoadmapLive, shippedFacts } from '../src/bootdev-roadmap-live.js';
import { bootdevTrackPacks } from '../app/content/bootdev-tracks.js';
import { boardData, inject } from '../tools/bootdev-roadmap.mjs';

const root = new URL('..', import.meta.url);
const doc = readFileSync(new URL('docs/bootdev-roadmap.md', root), 'utf8');
const live = bootdevRoadmapLive();
const rows = live.stagesData.flatMap(stage => stage.rows);

test('the live roadmap counts match the shipped packs', () => {
  const { facts } = shippedFacts(bootdevTrackPacks);
  assert.equal(live.stages, 9);
  assert.equal(live.tracks, 24);
  assert.equal(live.goal, 566);
  assert.equal(live.done, facts.lessons);
  assert.equal(live.done, 60);
  assert.equal(live.percent, 11);
  assert.equal(live.hours, 258);
  assert.equal(live.byStatus.complete, 0);
  assert.equal(live.byStatus['in-progress'], 7);
  assert.equal(live.byStatus.planned, 17);
  assert.equal(facts.problems, 60);
  assert.equal(facts.tests, 238);
  assert.equal(facts.hints, 120);
  assert.equal(facts.checkpoints, 60);
  assert.equal(facts.runnableCode, 77);
  assert.equal(facts.textCode, 6);
  assert.equal(facts.minutes, 1895);
  assert.equal(live.projects.length, 10);
  assert.equal(live.chapters, 86);
  assert.equal(live.chaptersDone, 8, 'Python chapters 1-2 and chapter 1 of the other six tracks are full');
  assert.equal(live.facts.chaptersDone, live.chaptersDone, 'board facts agree with the top-level full-chapter count');
  assert.ok(ROADMAP_DATE);
  assert.equal(BOOTDEV_CHECKED, '2026-12-20', 'Boot.dev facts were checked on this date');
  assert.equal(BOOTDEV_BENCHMARK.length, 24, 'the Backend path lists 24 numbered items: 16 courses and 8 projects');
  assert.equal(BOOTDEV_BENCHMARK.filter(item => item.startsWith('Build ') || item === 'Personal Project' || item === 'Capstone').length, 8, '8 of the 24 items are projects');
  assert.equal(BOOTDEV_GAPS.length, 4);
  assert.ok(!BOOTDEV_GAPS.join(' ').includes('job guarantee and a ring of employers'), 'the false job-guarantee gap is removed');
});

test('every stage and track row has a status, a chapter plan, and a next chapter', () => {
  assert.equal(rows.length, 24);
  for (const row of rows) {
    assert.ok(['complete', 'in-progress', 'planned'].includes(row.status), `${row.id} status`);
    assert.equal(row.status, row.lessons > 0 ? 'in-progress' : 'planned', `${row.id} status follows shipped count`);
    assert.ok(row.plan.length >= 1, `${row.id} has a chapter plan`);
    assert.equal(row.plan.reduce((total, chapter) => total + chapter.planned, 0), row.planned, `${row.id} plan sums to planned`);
    assert.ok(row.nextChapter >= 0 && row.nextChapter <= row.plan.length, `${row.id} nextChapter in range`);
    if (row.lessons === 0) assert.equal(row.nextChapter, 0, `${row.id} starts at chapter 1`);
  }
  const byId = Object.fromEntries(rows.map(row => [row.id, row]));
  assert.equal(byId['bd-python'].lessons, 16);
  assert.equal(byId['bd-python'].nextChapter, 2, 'Python has chapters 1-2 filled (16 lessons) and is in chapter 3');
  assert.equal(byId['bd-python'].percent, 53);
  assert.equal(byId['bd-python'].nextLesson, '', 'at the chapter boundary Python has no later shipped lesson yet');
  const expectedNext = {
    'bd-linux': 7,
    'bd-git': 7,
    'bd-models': 8,
    'bd-debug': 7,
    'bd-go': 8,
    'bd-sql': 7
  };
  for (const [id, lessonCount] of Object.entries(expectedNext)) {
    assert.equal(byId[id].lessons, lessonCount, `${id} has shipped lessons`);
    assert.equal(byId[id].nextChapter, 1, `${id} has chapter 1 filled and is in chapter 2`);
    assert.equal(byId[id].nextLesson, '', `${id} has no later shipped lesson at the chapter boundary yet`);
  }
});

test('chapter progress follows the lesson count, not the title text', () => {
  const track = bootdevTrack('bd-python');
  assert.equal(chapterProgress(track, []).nextChapter, 0);
  assert.equal(chapterProgress(track, []).complete, false);
  assert.equal(chapterProgress(track, Array(7).fill('x')).nextChapter, 0);
  assert.equal(chapterProgress(track, Array(8).fill('x')).nextChapter, 1);
  assert.equal(chapterProgress(track, Array(16).fill('x')).nextChapter, 2);
  assert.equal(chapterProgress(track, Array(23).fill('x')).nextChapter, 3);
  const full = chapterProgress(track, Array(30).fill('x'));
  assert.equal(full.complete, true);
  assert.equal(full.nextChapter, full.plan.length);
  const nearly = chapterProgress(track, Array(29).fill('x'));
  assert.equal(nearly.complete, false, '29 of 30 lessons is not complete');
});

test('nextLesson names a later shipped lesson only when one exists', () => {
  for (const row of rows.filter(item => item.lessons > 0)) {
    assert.equal(row.nextLesson, '', `${row.id} has no later shipped lesson yet`);
  }
  for (const row of rows.filter(item => item.lessons === 0)) {
    assert.equal(row.nextLesson, '', `${row.id} has no next lesson yet`);
  }
  const boundary = bootdevRoadmap({ lessonTitles: { 'bd-linux': Array(7).fill('only shipped title') }, shipped: { 'bd-linux': { lessons: 7, problems: 7 } } }).stagesData.flatMap(stage => stage.rows).find(row => row.id === 'bd-linux');
  assert.equal(boundary.nextLesson, '', 'a track that stops at a chapter boundary has no next shipped lesson');
  const partial = bootdevRoadmap({ lessonTitles: { 'bd-python': Array(10).fill('later shipped title') }, shipped: { 'bd-python': { lessons: 10, problems: 10 } } }).stagesData.flatMap(stage => stage.rows).find(row => row.id === 'bd-python');
  assert.equal(partial.nextLesson, 'later shipped title', 'a later shipped lesson past the chapter boundary is named');
  const lessonTitles = { 'bd-git': Array(28).fill('git title') };
  const shipped = { 'bd-git': { lessons: 28, problems: 28 } };
  const full = bootdevRoadmap({ lessonTitles, shipped }).stagesData.flatMap(stage => stage.rows).find(row => row.id === 'bd-git');
  assert.equal(full.nextLesson, '', 'a full track has no next lesson');
});

test('stage gates and slices point at real tracks and stages', () => {
  const trackIds = new Set(BOOTDEV_TRACKS.map(track => track.id));
  const stageIds = new Set(BOOTDEV_STAGES.map(stage => stage.id));
  for (const stage of live.stagesData) {
    assert.ok(stageIds.has(stage.id));
    assert.ok(stage.artifact.length > 10, `${stage.id} has an artifact`);
    assert.ok(stage.unlock.length > 10, `${stage.id} has an unlock check`);
    assert.ok(stage.hours > 0, `${stage.id} has hours`);
  }
  assert.deepEqual(SLICES.map(slice => slice.id), ['RM0', 'RM1', 'RM2', 'RM3', 'RM4', 'RM5', 'RM6', 'RM7', 'RM8']);
  const projectIds = new Set(live.projectIds);
  for (const slice of SLICES) {
    assert.ok(['done', 'next', 'planned'].includes(slice.status), `${slice.id} status`);
    assert.ok(slice.evidence.length > 10, `${slice.id} has an exit check`);
    if (slice.tracks !== 'all') {
      for (const id of slice.tracks.split(',').map(text => text.trim())) {
        assert.ok(trackIds.has(id), `${slice.id} names real track ${id}`);
      }
    }
    if (slice.projects) {
      for (const id of slice.projects.split(',').map(text => text.trim())) {
        assert.ok(projectIds.has(id), `${slice.id} names real project ${id}`);
      }
    }
  }
});

test('quality gates have evidence and a valid status', () => {
  assert.ok(QUALITY_GATES.length >= 12);
  for (const gate of QUALITY_GATES) {
    assert.ok(['passed', 'partial', 'open'].includes(gate.status), `${gate.id} status`);
    assert.ok(gate.title && gate.evidence.length > 10, `${gate.id} has a title and evidence`);
  }
  const statuses = QUALITY_GATES.map(gate => gate.status);
  assert.equal(statuses.filter(status => status === 'partial').length, 3);
  assert.equal(statuses.filter(status => status === 'open').length, 0);
  assert.equal(statuses.filter(status => status === 'passed').length, 9);
  for (const id of ['runnable-code', 'code-gate', 'trace']) {
    assert.equal(QUALITY_GATES.find(gate => gate.id === id).status, 'passed', `${id} gate status`);
  }
});

test('the roadmap doc names every stage, track, project, slice, and gate', () => {
  for (const stage of bootdevStages()) {
    assert.ok(doc.includes(stage.id), `doc names ${stage.id}`);
    assert.ok(doc.includes(stage.title), `doc names ${stage.title}`);
  }
  for (const track of BOOTDEV_TRACKS) {
    assert.ok(doc.includes(track.id), `doc names track ${track.id}`);
    assert.ok(doc.includes(track.title.split(':')[0]), `doc names track title ${track.title}`);
  }
  for (const project of live.projects) assert.ok(doc.includes(project.title), `doc names project ${project.title}`);
  for (const slice of SLICES) assert.ok(doc.includes(slice.id), `doc names ${slice.id}`);
  for (const gate of QUALITY_GATES) assert.ok(doc.includes(gate.title), `doc names gate ${gate.title}`);
  for (const row of live.compare) assert.ok(doc.includes(row.point), `doc names comparison ${row.point}`);
  assert.ok(doc.includes('Boot.dev facts checked:** 20 December 2026'), 'doc shows the Boot.dev checked date');
  for (const item of BOOTDEV_BENCHMARK) {
    const name = item === 'Personal Project' ? 'First Personal Project' : item.replace(/^Build (an? )?/, '');
    assert.ok(doc.includes(name), `doc names Boot.dev item ${item}`);
  }
  assert.ok(doc.includes('over 40,000 student-rated challenges'), 'doc matches the live Training Grounds count');
  assert.ok(doc.includes('does not offer a job guarantee'), 'doc says Boot.dev has no job guarantee');
  assert.ok(doc.includes('Chapter 7 is "Debug"'), 'doc notes the Docker debug chapter');
});

test('the roadmap doc numbers match the live roadmap', () => {
  assert.ok(doc.includes(`| Planned lessons | ${live.goal} |`), 'doc shows planned lessons');
  assert.ok(doc.includes(`| Shipped lessons | ${live.done} |`), 'doc shows shipped lessons');
  assert.ok(doc.includes(`| Progress | ${live.percent}% |`), 'doc shows progress');
  assert.ok(doc.includes(`| Tracks in progress | ${live.byStatus['in-progress']} |`), 'doc shows in-progress tracks');
  assert.ok(doc.includes(`| Tracks complete | ${live.byStatus.complete} |`), 'doc shows complete tracks');
  assert.ok(doc.includes(`| Tracks planned | ${live.byStatus.planned} |`), 'doc shows planned tracks');
  assert.ok(doc.includes(`| Guided hours | ${live.hours} |`), 'doc shows hours');
  assert.ok(doc.includes('| Chapters full | 8 |'), 'doc shows full chapters');
  assert.ok(doc.includes('| Shipped lesson minutes | 1,895 (31.6 h) |'), 'doc shows lesson minutes');
  for (const stage of live.stagesData) {
    const planned = stage.rows.reduce((total, row) => total + row.planned, 0);
    const have = stage.rows.reduce((total, row) => total + row.lessons, 0);
    const line = `| ${stage.id} | ${stage.title} | ${stage.hours} | ${stage.rows.length} |`;
    assert.ok(doc.includes(line), `doc stage row for ${stage.id}`);
    const cells = doc.split('\n').find(text => text.startsWith(`| ${stage.id} | `)).split('|').map(cell => cell.trim());
    assert.equal(cells[6], String(planned), `${stage.id} planned`);
    assert.equal(cells[7], String(have), `${stage.id} shipped`);
  }
  for (const row of rows) {
    const line = doc.split('\n').find(text => text.startsWith(`| ${row.id} | `));
    assert.ok(line, `doc has a row for ${row.id}`);
    const cells = line.split('|').map(cell => cell.trim());
    assert.equal(cells[5], String(row.chapters), `${row.id} chapters`);
    assert.equal(cells[6], String(row.planned), `${row.id} planned`);
    assert.equal(cells[7], String(row.lessons), `${row.id} shipped`);
    assert.equal(cells[10], row.nextLesson || '—', `${row.id} next lesson`);
  }
});

test('the offline board is built, current, and uses safe escaping', () => {
  const template = readFileSync(new URL('tools/bootdev-roadmap.template.html', root), 'utf8');
  const board = readFileSync(new URL('app/bootdev-roadmap.html', root), 'utf8');
  assert.ok(template.includes('/*DATA*/'), 'template has the data marker');
  assert.ok(!board.includes('/*DATA*/'), 'the built board has data, not the marker');
  assert.equal(board, inject(template, boardData()), 'the board matches the template and the live packs');
  const escaped = inject('const data=/*DATA*/;', { text: '</script><script>alert(1)</script>' });
  assert.ok(!escaped.includes('</script>'), 'a closing script tag in data is escaped');
  assert.ok(escaped.includes('\\u003c/script>'), 'the escaped text is still readable data');
});

test('a synthetic roadmap with a full pack reports the track complete', () => {
  const lessonTitles = { 'bd-git': Array(28).fill('git title') };
  const shipped = { 'bd-git': { lessons: 28, problems: 28 } };
  const roadmap = bootdevRoadmap({ lessonTitles, shipped });
  const git = roadmap.stagesData.flatMap(stage => stage.rows).find(row => row.id === 'bd-git');
  assert.equal(git.status, 'complete');
  assert.equal(git.percent, 100);
  assert.equal(roadmap.byStatus.complete, 1);
  assert.equal(roadmap.done, 28);
});
