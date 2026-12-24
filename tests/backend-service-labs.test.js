import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {backendLabPack} from '../app/content/backend-service-labs.js';
import {curriculumIndex} from '../app/content/curriculum-index.js';
import {contentPaths} from '../app/content/path-index.js';
import {loadTrackCurriculum} from '../app/content/pack-loaders.js';

const python = ['python3', 'python', 'py'].find(command => spawnSync(command, ['--version']).status === 0);

test('the backend labs are discoverable in Learn and the path catalog', async () => {
  const trackId = 'backend-service-labs';
  const loaded = await loadTrackCurriculum(trackId);
  const ids = backendLabPack.tutorials.map(lesson => lesson.id);
  assert.deepEqual(loaded.lessons.map(lesson => lesson.id), ids);
  assert.deepEqual(curriculumIndex.tracks.find(track => track.id === trackId).lessonIds, ids);
  assert.ok(contentPaths.some(path => path.id === trackId));
  assert.equal(backendLabPack.paths[0].stages.length, 4);
});

test('each backend lesson example, checkpoint, and graded case runs', {skip: !python && 'Python is required'}, () => {
  const run = (source, input) => {
    const result = spawnSync(python, ['-c', source], {input, encoding:'utf8', timeout:10000});
    assert.equal(result.status, 0, result.stderr);
    return result.stdout.replace(/\r\n/g, '\n').trimEnd();
  };
  for (const lesson of backendLabPack.tutorials) {
    const example = lesson.sections.find(section => section.type === 'code' && section.runnable);
    const prediction = lesson.sections.find(section => section.type === 'quiz');
    assert.equal(run(example.code), prediction.options[prediction.answer], `${lesson.id} prediction`);
    assert.equal(run(lesson.checkpoint.solution), lesson.checkpoint.expect.value, `${lesson.id} checkpoint`);
    const problem = backendLabPack.problems.find(item => item.id === lesson.problem);
    const script = `${problem.solution}\nimport json, sys\ncases = json.load(sys.stdin)\nprint(json.dumps([${problem.functionName}(*case) for case in cases]))`;
    assert.deepEqual(JSON.parse(run(script, JSON.stringify(problem.tests.map(item => item.args)))),
      problem.tests.map(item => item.expected), problem.id);
  }
});
