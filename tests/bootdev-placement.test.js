import test from 'node:test';
import assert from 'node:assert/strict';
import { bootdevTrackPacks, bootdevTrackList, bootdevLessonChapters } from '../app/content/bootdev-tracks.js';
import { bootdevTrackLessonIds, bootdevPack } from '../app/content/bootdev-path.js';
import { bootdevTrack } from '../src/bootdev-path.js';

const EXPECTED_TRACKS = ['bd-python', 'bd-linux', 'bd-git', 'bd-go', 'bd-sql', 'bd-models', 'bd-debug'];
const stripStage = title => String(title || '').replace(/^Stage\s+\d+\s*·\s*/, '').trim();

test('all seven Boot.dev tracks have catalog paths with chapter-based stages', () => {
  assert.deepEqual([...bootdevTrackList].sort(), [...EXPECTED_TRACKS].sort());
  assert.deepEqual(Object.keys(bootdevTrackPacks).sort(), [...EXPECTED_TRACKS].sort());

  const tutorialById = new Map(bootdevPack.tutorials.map(tutorial => [tutorial.id, tutorial]));
  for (const trackId of EXPECTED_TRACKS) {
    const pack = bootdevTrackPacks[trackId];
    const path = pack.paths[0];
    const meta = bootdevTrack(trackId);
    const ids = bootdevTrackLessonIds(trackId);
    assert.ok(meta, `${trackId} has roadmap metadata`);
    assert.ok(path, `${trackId} has a path`);
    assert.equal(pack.paths.length, 1, `${trackId} exposes one Learning Paths path`);
    assert.equal(path.id, trackId, `${trackId} path id matches the track`);
    assert.equal(path.catalog, true, `${trackId} opts into Learning Paths`);
    assert.equal(path.title, pack.title, `${trackId} keeps its title`);
    assert.equal(path.summary, pack.description, `${trackId} keeps its summary`);
    assert.ok(path.title && path.summary, `${trackId} has title and summary`);

    const chapterFor = bootdevLessonChapters[trackId];
    assert.ok(chapterFor, `${trackId} has an explicit lesson chapter map`);
    assert.deepEqual(Object.keys(chapterFor).sort(), [...ids].sort(), `${trackId} maps every shipped lesson to a chapter`);
    const expectedStages = meta.chapterPlan
      .map((chapter, chapterIndex) => ({ chapter, chapterIndex, slice: ids.filter(id => chapterFor[id] === chapterIndex) }))
      .filter(item => item.slice.length);
    assert.equal(path.stages.length, expectedStages.length, `${trackId} stage count follows non-empty chapters`);
    for (const [index, stage] of path.stages.entries()) {
      const expected = expectedStages[index];
      assert.equal(stage.title, stripStage(expected.chapter.title), `${trackId} stage ${index + 1} uses the chapter title`);
      assert.doesNotMatch(stage.title, /^Stage\s+\d+\s*·/, `${trackId} stage ${index + 1} has no redundant stage prefix`);
      assert.equal(stage.summary, expected.chapter.summary, `${trackId} stage ${index + 1} uses the chapter summary`);
      assert.ok(stage.tutorials.length > 0, `${trackId} stage ${index + 1} is non-empty`);
      assert.ok(stage.problems.length > 0, `${trackId} stage ${index + 1} has problems`);
      for (const lessonId of stage.tutorials) {
        assert.equal(chapterFor[lessonId], expected.chapterIndex, `${trackId} ${lessonId} comes from chapter ${expected.chapterIndex + 1}`);
      }
      assert.deepEqual(stage.tutorials, expected.slice, `${trackId} stage ${index + 1} keeps lesson order`);
      const expectedProblems = [...new Set(expected.slice.map(id => tutorialById.get(id)?.problem).filter(Boolean))];
      assert.deepEqual(stage.problems, expectedProblems, `${trackId} stage ${index + 1} keeps matching problems`);
    }

    const allTutorials = path.stages.flatMap(stage => stage.tutorials);
    assert.deepEqual([...allTutorials].sort(), [...ids].sort(), `${trackId} carries every lesson exactly once`);
    assert.equal(new Set(allTutorials).size, allTutorials.length, `${trackId} has no duplicate lessons`);
    const expectedProblems = allTutorials.map(id => tutorialById.get(id)?.problem).filter(Boolean);
    assert.deepEqual(path.stages.flatMap(stage => stage.problems), expectedProblems, `${trackId} carries every linked problem exactly once in stage order`);
    assert.equal(new Set(path.problemIds).size, path.problemIds.length, `${trackId} has no duplicate path problems`);
    assert.equal(path.problemIds.length, expectedProblems.length, `${trackId} exposes all linked problems`);
    assert.equal(pack.tutorials.length, ids.length, `${trackId} pack keeps every tutorial`);
    assert.equal(pack.problems.length, expectedProblems.length, `${trackId} pack keeps every problem`);
  }
});

test('stage headings match the actual shipped lessons in each chapter', () => {
  const python = bootdevTrackPacks['bd-python'].paths[0];
  assert.deepEqual(python.stages.map(stage => stage.tutorials.length), [2, 7, 3, 4], 'bd-python spans four chapters with the shipped lessons');
  assert.deepEqual(python.stages.map(stage => stage.title), [
    'Values, Types, And Expressions, Then The Two Ways To Print Output.',
    'Control Flow, Loops, And Functions With Returns And Scope.',
    'Lists, Dictionaries, Strings, And The Cost Of Each Lookup.',
    'Files, Errors, Modules, And A First Tool That Reads A File And Reports.'
  ]);
  assert.deepEqual(python.stages[1].tutorials, ['bd-py-conditionals', 'bd-py-while-until', 'bd-py-loops', 'bd-py-functions', 'bd-py-bug-hunt-branch', 'bd-py-scope', 'bd-py-early-return']);
  assert.deepEqual(python.stages[2].tutorials, ['bd-py-strings', 'bd-py-lists', 'bd-py-dicts']);
  assert.deepEqual(python.stages[3].tutorials, ['bd-py-files', 'bd-py-files-missing', 'bd-py-oop-intro', 'bd-py-classes']);

  const git = bootdevTrackPacks['bd-git'].paths[0];
  assert.deepEqual(git.stages.map(stage => stage.title), ['Init, Status, Diff, Log, And What A Commit Is.', 'Branches, Switches, And Merges.']);
  assert.deepEqual(git.stages[0].tutorials, ['bd-git-commit', 'bd-git-init', 'bd-git-stage', 'bd-git-message', 'bd-git-history']);
  assert.deepEqual(git.stages[1].tutorials, ['bd-git-branch', 'bd-git-merge']);

  const linux = bootdevTrackPacks['bd-linux'].paths[0];
  assert.deepEqual(linux.stages.map(stage => stage.tutorials.length), [4, 1, 1, 1]);
  assert.deepEqual(linux.stages[0].tutorials, ['bd-linux-files', 'bd-linux-find', 'bd-linux-ls', 'bd-linux-quotes']);

  const models = bootdevTrackPacks['bd-models'].paths[0];
  assert.deepEqual(models.stages.map(stage => stage.tutorials.length), [7, 1]);
  assert.deepEqual(models.stages[0].tutorials, ['bd-models-stack', 'bd-models-bits', 'bd-models-integers', 'bd-models-floats', 'bd-models-text', 'bd-models-values', 'bd-models-memory']);

  const debug = bootdevTrackPacks['bd-debug'].paths[0];
  assert.deepEqual(debug.stages.map(stage => stage.tutorials.length), [6, 1]);
  assert.deepEqual(debug.stages[0].tutorials, ['bd-debug-errors', 'bd-debug-error-types', 'bd-debug-frames', 'bd-debug-logs', 'bd-debug-structured-logs', 'bd-debug-assertions']);

  const go = bootdevTrackPacks['bd-go'].paths[0];
  assert.deepEqual(go.stages.map(stage => stage.tutorials.flat()), [['bd-go-basics', 'bd-go-variables', 'bd-go-functions', 'bd-go-if', 'bd-go-for', 'bd-go-switch'], ['bd-go-errors'], ['bd-go-concurrency']]);
  assert.equal(go.stages[2].title, 'Concurrency, Generics, And Enums.');

  const sql = bootdevTrackPacks['bd-sql'].paths[0];
  assert.deepEqual(sql.stages.map(stage => stage.tutorials.length), [3, 1, 1, 2]);
  assert.deepEqual(sql.stages[0].tutorials, ['bd-sql-relations', 'bd-sql-constraints', 'bd-sql-crud']);
  for (const pack of Object.values(bootdevTrackPacks)) {
    for (const stage of pack.paths[0].stages) {
      assert.ok(stage.tutorials.length > 0);
      assert.ok(stage.problems.length > 0);
    }
  }
});
