import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import {
  BOOTDEV_PATH_ID,
  BOOTDEV_STAGES,
  BOOTDEV_TRACKS,
  BOOTDEV_PROJECTS,
  bootdevFlow,
  bootdevStages,
  bootdevSummary,
  bootdevTrack,
  bootdevTrackIds,
  bootdevCourses
} from '../src/bootdev-path.js';
import { bootdevLingoCurriculum } from '../app/content/bootdev-lingo-curriculum.js';
import { bootdevPack, bootdevTrackLessonIds } from '../app/content/bootdev-path.js';
import { bootdevTrackPacks, bootdevTrackList } from '../app/content/bootdev-tracks.js';
import { bundledContent, bundledCurriculum } from '../app/content/index.js';
import { curriculumIndex } from '../app/content/curriculum-index.js';
import { hasContentPack, loadTrackCurriculum } from '../app/content/pack-loaders.js';
import { readLearningPack } from '../sdk/learning-pack/index.js';
import { runNativeCode } from '../app/bootdev-runners.js';
import { goCommand, pythonCommand, runGoCli, sqlFactory } from './helpers/bootdev-native.js';
import { spawnSync } from 'node:child_process';

const root = new URL('..', import.meta.url);
const trackIds = bootdevTrackIds();
const python = pythonCommand();
const go = goCommand();

test('the path data has nine stages and a chapter plan for every track', () => {
  assert.equal(BOOTDEV_PATH_ID, 'bootdev-backend');
  assert.equal(BOOTDEV_STAGES.length, 9);
  assert.equal(BOOTDEV_TRACKS.length, 24);
  const stages = bootdevStages();
  assert.equal(stages.length, 9);
  for (const stage of stages) assert.ok(stage.tracks.length >= 1, `${stage.id} has tracks`);
  const ids = BOOTDEV_TRACKS.map(track => track.id);
  assert.equal(new Set(ids).size, ids.length, 'track ids are unique');
  for (const track of BOOTDEV_TRACKS) {
    assert.ok(track.chapterPlan.length >= 1, `${track.id} has a chapter plan`);
    const planned = track.chapterPlan.reduce((total, chapter) => total + chapter.plannedLessons, 0);
    assert.equal(planned, track.planned, `${track.id} chapter plan matches planned lessons`);
    assert.ok(['course', 'project'].includes(track.kind), `${track.id} has a kind`);
  }
  const summary = bootdevSummary();
  assert.equal(summary.stages, 9);
  assert.equal(summary.tracks, 24);
  assert.equal(summary.plannedLessons, BOOTDEV_TRACKS.reduce((total, track) => total + track.planned, 0));
  assert.equal(summary.chapters, BOOTDEV_TRACKS.reduce((total, track) => total + track.chapterPlan.length, 0));
  assert.ok(summary.plannedLessons >= 400, 'the path plans more than 400 lessons');
  assert.equal(bootdevCourses().projects, BOOTDEV_TRACKS.filter(track => track.kind === 'project').length);
  assert.equal(bootdevTrack('bd-python').title, 'Python: Build It Twice');
  assert.equal(bootdevTrack('missing'), null);
});

test('the flow route lists every stage with its tracks and chapter plans', () => {
  const flow = bootdevFlow();
  assert.equal(flow.length, 9);
  for (const stage of flow) {
    assert.ok(stage.gate.length > 10, `${stage.id} has a gate`);
    assert.ok(stage.tracks.length >= 1);
    for (const track of stage.tracks) {
      assert.ok(track.chapters.length >= 1);
      assert.ok(track.chapters.every(chapter => chapter.title && chapter.plannedLessons >= 1));
    }
  }
  const flat = flow.flatMap(stage => stage.tracks.map(track => track.id));
  assert.equal(flat.length, 24);
});

test('Boot.dev projects point at real packs or path tracks', () => {
  assert.ok(BOOTDEV_PROJECTS.length >= 10);
  const packIds = new Set(bundledContent.paths.map(path => path.id));
  for (const project of BOOTDEV_PROJECTS) {
    assert.ok(project.title && project.goal, `${project.id} has a title and a goal`);
    assert.ok(packIds.has(project.track) || bootdevTrack(project.track), `${project.id} track ${project.track} exists`);
  }
  const bookbot = BOOTDEV_PROJECTS.find(project => project.id === 'bookbot');
  const pack = bundledContent.projects.find(project => project.id === 'bookbot');
  assert.deepEqual(pack.milestones.map(milestone => milestone.id), bookbot.milestones);
});

test('each new track has a Learn pack, a first lesson, and a unique lesson set', () => {
  const listed = bootdevLingoCurriculum.stages.flatMap(stage => stage.tracks.map(track => track.id));
  assert.equal(listed.length, 7);
  assert.deepEqual(bootdevTrackList.slice().sort(), listed.slice().sort());
  const seen = new Set();
  for (const trackId of listed) {
    assert.ok(hasContentPack(trackId), `${trackId} loads in Learn`);
    assert.ok(bootdevTrackPacks[trackId], `${trackId} has a pack`);
    const lessons = bootdevTrackLessonIds(trackId);
    assert.ok(lessons.length >= 2, `${trackId} has lessons`);
    for (const id of lessons) {
      assert.ok(!seen.has(id), `${id} belongs to one track`);
      seen.add(id);
    }
    const lang = bootdevPack.tutorials.find(tutorial => tutorial.id === lessons[0]).language;
    const stage = bootdevLingoCurriculum.stages.find(item => item.tracks.some(track => track.id === trackId));
    assert.equal(stage.firstLessons[lang], lessons[0], `${trackId} first ${lang} lesson is listed as its first lesson`);
  }
  for (const trackId of listed) {
    const track = bundledCurriculum.tracks.find(item => item.id === trackId);
    assert.ok(track, `${trackId} is in the Learn catalog`);
    assert.equal(track.lessonIds.length, bootdevTrackLessonIds(trackId).length, `${trackId} keeps every lesson in the catalog`);
    assert.ok(curriculumIndex.tracks.some(item => item.id === trackId), `${trackId} is in the sidebar index`);
  }
  for (const tutorial of bootdevPack.tutorials) {
    assert.ok(tutorial.problem, `${tutorial.id} has a graded problem`);
    assert.ok(bundledContent.problems.some(problem => problem.id === tutorial.problem), `${tutorial.id} problem ${tutorial.problem} ships`);
  }
});

test('every lesson follows the deep-dive order', () => {
  for (const tutorial of bootdevPack.tutorials) {
    const types = tutorial.sections.map(section => section.type);
    assert.equal(types.filter(type => type === 'quiz').length, 1, `${tutorial.id} has one quiz`);
    assert.equal(types.filter(type => type === 'retrieval').length, 1, `${tutorial.id} has one retrieval section`);
    const titles = tutorial.sections.filter(section => section.type === 'callout').map(section => section.title);
    const names = titles.filter(title => title.includes(' · ')).map(title => title.split(' · ')[0]).filter(name => name !== 'Deep dive');
    assert.deepEqual(names, ['Rule', 'Trap', 'How to see it'], `${tutorial.id} calls are rule, trap, how to see it`);
    assert.ok(types.includes('callout'), `${tutorial.id} has the deep-dive callouts`);
    assert.ok(tutorial.sections.some(section => section.type === 'code'), `${tutorial.id} has a code example`);
    assert.ok(tutorial.objectives.length >= 3, `${tutorial.id} has at least three objectives`);
    assert.ok(tutorial.checkpoint && tutorial.checkpoint.solution, `${tutorial.id} has a checkpoint solution`);
    assert.ok(tutorial.checkpoint.hints.length >= 2, `${tutorial.id} has hints`);
    assert.ok(tutorial.problem, `${tutorial.id} links one problem`);
  }
});

test('the merged pack exports as a valid Open Learning Pack v2', () => {
  const roundTrip = readLearningPack(JSON.parse(JSON.stringify(toUniversal())));
  assert.equal(roundTrip.id, 'bootdev-path');
  assert.equal(roundTrip.tutorials.length, bootdevPack.tutorials.length);
  assert.equal(roundTrip.problems.length, bootdevPack.problems.length);
  assert.equal(roundTrip.paths.length, 1);
});

function toUniversal() {
  return {
    format: 'open-learning-pack',
    version: 2,
    id: 'bootdev-path',
    title: 'The Boot.dev Path',
    language: 'python',
    level: 'beginner',
    concepts: bootdevPack.concepts,
    tutorials: bootdevPack.tutorials.map(tutorial => ({ ...tutorial, summary: tutorial.summary || tutorial.title, objectives: tutorial.objectives, sections: tutorial.sections.map(section => ({ ...section })) })),
    problems: bootdevPack.problems,
    problemSets: [],
    paths: bootdevPack.paths.map(path => ({ ...path }))
  };
}

test('the learning pack module loads on its own for the merged pack', async () => {
  const { bundledContent: content } = await import('../app/content/index.js');
  const count = content.tutorials.filter(tutorial => bootdevPack.tutorials.some(item => item.id === tutorial.id)).length;
  assert.equal(count, bootdevPack.tutorials.length, 'every new lesson is in the merged catalog');
});

test('the curriculum doc exists and names every track', () => {
  const doc = readFileSync(new URL('docs/bootdev-path-curriculum.md', root), 'utf8');
  assert.match(doc, /The Boot.dev Path/);
  for (const track of BOOTDEV_TRACKS) {
    if (track.kind === 'square') continue;
    const title = track.title.split(':')[0];
    assert.ok(doc.includes(title), `doc mentions ${title}`);
  }
  assert.ok(BOOTDEV_STAGES.every(stage => doc.includes(stage.title)), 'doc lists every stage');
});

test('shipped Python lessons run: code sections, checkpoints, and problem solutions', { skip: python ? false : 'no Python runtime found' }, () => {
  const run = (code, input) => spawnSync(python, ['-c', code], { encoding: 'utf8', timeout: 15000, input });
  let runnableSections = 0;
  for (const tutorial of bootdevPack.tutorials) {
    for (const section of tutorial.sections) {
      if (section.type !== 'code' || section.runnable !== true || section.language !== 'python') continue;
      runnableSections += 1;
      const result = run(section.code);
      assert.equal(result.status, 0, `${tutorial.id} code section fails: ${result.stderr.slice(0, 200)}`);
    }
  }
  assert.equal(runnableSections, 36, 'all 36 runnable Python sections are executed, including those in non-Python tracks');
  let checkpointsChecked = 0;
  for (const tutorial of bootdevPack.tutorials) {
    if (tutorial.checkpoint?.language === 'python' && tutorial.checkpoint.expect?.kind === 'output') {
      checkpointsChecked += 1;
      const result = run(tutorial.checkpoint.solution);
      assert.equal(result.status, 0, `${tutorial.id} checkpoint solution fails`);
      assert.equal(result.stdout.replace(/\r\n/g, '\n').trimEnd(), String(tutorial.checkpoint.expect.value).trimEnd(), `${tutorial.id} checkpoint output`);
    }
  }
  assert.equal(checkpointsChecked, 60, 'all 60 Python checkpoints are executed, including those in non-Python tracks');
  let problemsChecked = 0;
  for (const problem of bootdevPack.problems) {
    if (problem.language !== 'python') continue;
    problemsChecked += 1;
    const script = `${problem.solution}\nimport json, sys\ncases = json.load(sys.stdin)\nprint(json.dumps([${problem.functionName}(*case) for case in cases]))\n`;
    const result = run(script, JSON.stringify(problem.tests.map(item => item.args)));
    assert.equal(result.status, 0, `${problem.id} solution fails: ${result.stderr.slice(0, 200)}`);
    assert.deepEqual(JSON.parse(result.stdout.trim()), problem.tests.map(item => item.expected), `${problem.id} returns the expected values`);
    const starter = `${problem.starter}\nimport json, sys\ncases = json.load(sys.stdin)\ntry:\n    print(json.dumps([${problem.functionName}(*case) for case in cases]))\nexcept Exception:\n    print("error")\n`;
    const first = spawnSync(python, ['-c', starter], { encoding: 'utf8', input: JSON.stringify(problem.tests.map(item => item.args)) });
    let starterPasses = false;
    try {
      starterPasses = JSON.stringify(JSON.parse(first.stdout.trim())) === JSON.stringify(problem.tests.map(item => item.expected));
    } catch {
      starterPasses = false;
    }
    assert.equal(starterPasses, false, `${problem.id} starter does not pass the tests yet`);
  }
  assert.equal(problemsChecked, 60, 'all 60 Python graded problems are executed, including those in non-Python tracks');
});

test('runnable code sections cover Python, shell, SQL, and Go, and only six sections stay read-only', () => {
  const codeSections = bootdevPack.tutorials.flatMap(tutorial => tutorial.sections.filter(section => section.type === 'code'));
  const runnable = codeSections.filter(section => section.runnable === true);
  const readOnly = codeSections.filter(section => section.runnable !== true);
  assert.equal(codeSections.length, 83, 'the Boot.dev Path has 83 code sections');
  assert.equal(runnable.length, 77, '77 code sections are runnable');
  const byLanguage = {};
  for (const section of runnable) byLanguage[section.language] = (byLanguage[section.language] || 0) + 1;
  assert.deepEqual(byLanguage, { bash: 14, go: 16, python: 36, sql: 11 }, 'runnable sections split across all four languages');
  assert.equal(readOnly.length, 6, 'six sections stay read-only');
  assert.deepEqual(
    readOnly.map(section => `${section.language}:${section.label || ''}`).sort(),
    ['git:Commit graph', 'git:git log', 'python:Input that fails', 'sql:Counting', 'text:Conflict markers', 'text:Traceback'],
    'only the documented output, note, and intentional-error sections stay read-only'
  );
  assert.equal(readOnly.every(section => section.type === 'code'), true, 'read-only entries are still code sections');
});

test('shell, Git, and SQL runnable sections run with their native local runners', async () => {
  let bashChecked = 0;
  let sqlChecked = 0;
  let sqlExpectedErrors = 0;
  for (const tutorial of bootdevPack.tutorials) {
    for (const [sectionIndex, section] of tutorial.sections.entries()) {
      if (section.type !== 'code' || section.runnable !== true) continue;
      if (section.language !== 'bash' && section.language !== 'sql') continue;
      const result = await runNativeCode(section.language, section.code, {
        lessonId: tutorial.id, sectionIndex, sqlFactory
      });
      assert.ok(Array.isArray(result.steps) && result.steps.length > 0, `${tutorial.id} ${section.language} section ${sectionIndex} records steps`);
      if (section.language === 'bash') {
        bashChecked += 1;
        assert.equal(result.ok, true, `${tutorial.id} bash section failed: ${result.error}`);
        if (tutorial.id === 'bd-linux-files') {
          assert.ok(result.output.includes('/home/learner'), 'pwd prints the home directory');
          assert.ok(result.output.includes('read 20 pages'), 'cat reads the relative plan file');
        } else if (tutorial.id === 'bd-linux-pipes') {
          assert.equal(result.output, '2\n2', 'both pipelines count two whale lines');
        } else if (tutorial.id === 'bd-linux-permissions') {
          assert.ok(result.output.includes('run.sh is executable'), 'the executable script runs');
          assert.equal(result.output.split('\n').filter(line => line.startsWith('-rwxr-xr-x')).length, 1, 'the ls -l line appears once');
        } else if (tutorial.id === 'bd-linux-find') {
          assert.ok(result.output.includes('./notes/a.txt'), 'find prints the .txt paths');
          assert.ok(result.output.includes('/home/learner/books'), 'find prints the books directory');
        } else if (tutorial.id === 'bd-linux-packages') {
          assert.ok(result.output.includes('/usr/bin/git'), 'which git finds the git binary');
          assert.ok(result.output.includes('/usr/local/bin'), 'the PATH split lists the first directory');
        } else if (tutorial.id === 'bd-git-commit') {
          assert.ok(result.output.includes('3f2a1c9 (HEAD -> main) Add reading notes for week 1'), 'commit log shows the new commit');
          assert.ok(result.output.includes('9b1e4d2 Initial commit'), 'commit log keeps the parent commit');
        } else if (tutorial.id === 'bd-git-branch') {
          assert.ok(result.output.includes('4a7c9e1 (HEAD -> feature) Add feature notes'), 'branch log moves feature forward');
          assert.ok(result.output.includes('3f2a1c9 (main) Initial commit'), 'main stays on the old commit');
        } else if (tutorial.id === 'bd-git-merge') {
          assert.ok(result.output.includes('CONFLICT (content): Merge conflict in notes.txt'), 'merge reports the conflict');
        }
        continue;
      }
      sqlChecked += 1;
      const isRelationsRun = tutorial.id === 'bd-sql-relations' && !/CREATE\s+TABLE/i.test(section.code);
      const isAliasError = tutorial.id === 'bd-sql-where' && /SUM\(total_cents\) AS total/i.test(section.code);
      if (isRelationsRun) {
        sqlExpectedErrors += 1;
        assert.equal(result.ok, false, 'the bad foreign key is rejected');
        assert.match(result.error, /FOREIGN KEY constraint failed/, 'SQLite explains the foreign key error');
        assert.ok(result.output.includes('Error: FOREIGN KEY constraint failed'), 'the trace output includes the error line');
      } else if (isAliasError) {
        sqlExpectedErrors += 1;
        assert.equal(result.ok, false, 'WHERE cannot read the aggregate alias');
        assert.match(result.error, /misuse of aggregate/, 'SQLite explains the aggregate alias error');
        assert.ok(result.output.includes('1 | 3000') && result.output.includes('2 | 5000'), 'the corrected query still returns both totals');
      } else {
        assert.equal(result.ok, true, `${tutorial.id} SQL section failed: ${result.error}`);
        if (tutorial.id === 'bd-sql-where') {
          assert.ok(result.output.includes('10 | 3000') && result.output.includes('11 | 2500'), 'WHERE and ORDER BY return the filtered rows');
        } else if (tutorial.id === 'bd-sql-join') {
          if (section.label === 'Left join') assert.ok(result.output.includes('ben@example.com | NULL'), 'LEFT JOIN keeps ben with NULL');
          else assert.ok(result.output.includes('ann@example.com | 2500'), 'inner join keeps ann orders');
        } else if (tutorial.id === 'bd-sql-payments') {
          assert.ok(result.output.includes('134900') && result.output.includes('2500'), 'GROUP BY sums integer cents by day');
        } else if (tutorial.id === 'bd-sql-indexes') {
          if (section.label === 'Query plan') assert.ok(result.output.includes('USING INDEX idx_orders_user'), 'the plan uses the index');
          else assert.ok(result.output.includes('10 | 1 | 3000'), 'the indexed queries return rows');
        }
      }
    }
  }
  assert.equal(bashChecked, 14, 'all 14 runnable shell sections execute');
  assert.equal(sqlChecked, 11, 'all 11 runnable SQL sections execute');
  assert.equal(sqlExpectedErrors, 2, 'the two intentional SQL error sections are checked');
});

test('Go runnable sections run with the Go toolchain', { skip: go ? false : 'no Go runtime found' }, async () => {
  const expected = {
    'bd-go-basics': '0 "" false {Name: Rows:0}\n5',
    'bd-go-errors': '-1 find "cat": not found true',
    'bd-go-concurrency': '[0 1 4]',
    'bd-models-stack': '',
    'bd-models-references': '[9 2 3] [9 2 3]\n[9 2 3] [7 2 3 4] 9',
    'bd-models-bits': '5 in binary is 101\n1 << 3 = 8\n1 2',
    'bd-models-integers': '127\n-128',
    'bd-models-floats': '0.30000000000000004\nfalse',
    'bd-models-text': '5\n4',
    'bd-models-values': '4\n8\n1',
    'bd-models-memory': '12\n4 1 4',
    'bd-go-variables': '3 ledger true',
    'bd-go-functions': '7',
    'bd-go-if': 'retry',
    'bd-go-for': '6',
    'bd-go-switch': 'weekend'
  };
  let checked = 0;
  for (const tutorial of bootdevPack.tutorials) {
    for (const [sectionIndex, section] of tutorial.sections.entries()) {
      if (section.type !== 'code' || section.runnable !== true || section.language !== 'go') continue;
      checked += 1;
      const result = await runNativeCode('go', section.code, {
        lessonId: tutorial.id, sectionIndex, goRunner: (_language, code) => runGoCli(code, go)
      });
      assert.equal(result.ok, true, `${tutorial.id} Go section failed: ${result.error}`);
      assert.equal(result.output.replace(/\r\n/g, '\n').trimEnd(), expected[tutorial.id], `${tutorial.id} Go output`);
    }
  }
  assert.equal(checked, 16, 'all 16 runnable Go sections execute');
});

test('the read-only Input that fails section really raises ZeroDivisionError', { skip: python ? false : 'no Python runtime found' }, () => {
  const failing = bootdevPack.tutorials
    .flatMap(tutorial => tutorial.sections)
    .find(section => section.type === 'code' && section.label === 'Input that fails');
  assert.ok(failing, 'Input that fails section exists');
  assert.notEqual(failing.runnable, true, 'Input that fails stays marked read-only');
  const result = spawnSync(python, ['-c', failing.code], { encoding: 'utf8', timeout: 15000 });
  assert.notEqual(result.status, 0, 'the section fails at runtime');
  assert.match(result.stderr, /ZeroDivisionError/, 'Python reports ZeroDivisionError');
});

test('the separate track loader and the merged pack coexist', () => {
  assert.equal(existsSync(new URL('app/content/bootdev-path.js', root)), true);
  assert.equal(typeof loadTrackCurriculum, 'function');
});
