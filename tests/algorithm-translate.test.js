import test from 'node:test';
import assert from 'node:assert/strict';
import {runInNewContext} from 'node:vm';
import {algorithmExamples, exampleById, matchExample} from '../app/algorithm-examples.js';
import {parseAlgorithm, generateAlgorithm} from '../app/pseudocode.js';
import {convertCodeToBase, translatableLanguages} from '../app/code-to-base.js';
import {translateCode, roundTrip, algorithmStats, translationSummary} from '../app/algorithm-translate.js';

function runJavaScript(plan, args) {
  const ast = parseAlgorithm(plan);
  assert.deepEqual(ast.errors, []);
  const signature = ast.rows.find(row => row.kind === 'function');
  const name = signature.a;
  const source = generateAlgorithm(ast, 'javascript').lines.join('\n') + '\n' + name + '(...' + JSON.stringify(args) + ')';
  return JSON.parse(JSON.stringify(runInNewContext(source)));
}

test('every studio example parses, runs, and matches its published result', () => {
  for (const example of algorithmExamples) {
    assert.equal(exampleById(example.id), example);
    assert.ok(example.plan.includes('FUNCTION '), example.id);
    assert.deepEqual(runJavaScript(example.plan, example.args), example.expected, example.id);
    assert.ok(example.args.length > 0, example.id);
  }
});

test('the idea matcher selects a concrete example or nothing', () => {
  assert.equal(matchExample('count every even number').id, 'count-even');
  assert.equal(matchExample('find a pair that adds to a target').id, 'two-sum');
  assert.equal(matchExample('balance positive and negative values').id, 'balance');
  assert.equal(matchExample(''), null);
  assert.equal(matchExample('draw a coastline'), null);
});

test('translates JavaScript to Python through the canonical plan', () => {
  const source = generateAlgorithm(parseAlgorithm(algorithmExamples[0].plan), 'javascript').lines.join('\n');
  const result = translateCode(source, 'javascript', 'python');
  assert.deepEqual(result.errors, []);
  assert.equal(result.ok, true);
  assert.equal(result.from, 'javascript');
  assert.equal(result.to, 'python');
  assert.match(result.base, /^FUNCTION total\(nums\)/);
  assert.match(result.code, /^def total\(nums\):/);
  assert.ok(result.stats.instructions > 0);
  assert.ok(result.stats.mappedLines > 0);
  assert.match(translationSummary(result), /JavaScript → plan → Python/);
});

test('round-trips a generated implementation in every target language', () => {
  const plan = parseAlgorithm(algorithmExamples[1].plan);
  for (const language of translatableLanguages) {
    const generated = generateAlgorithm(plan, language).lines.join('\n');
    const back = convertCodeToBase(generated, language);
    assert.deepEqual(back.errors, [], language);
    const translated = translateCode(generated, language, 'javascript');
    assert.deepEqual(translated.errors, [], language);
    assert.match(translated.code, /function two_sum/, language);
    assert.deepEqual(
      JSON.parse(JSON.stringify(runInNewContext(translated.code + '\ntwo_sum([2, 7, 4], 9)'))),
      [0, 1],
      language
    );
  }
});

test('every example survives JavaScript → target → JavaScript in every language', () => {
  for (const example of algorithmExamples) {
    const js = generateAlgorithm(parseAlgorithm(example.plan), 'javascript').lines.join('\n');
    for (const language of translatableLanguages) {
      const target = translateCode(js, 'javascript', language);
      assert.deepEqual(target.errors, [], example.id + ' → ' + language);
      const back = translateCode(target.code, language, 'javascript');
      assert.deepEqual(back.errors, [], example.id + ' back from ' + language);
      const name = parseAlgorithm(example.plan).rows.find(row => row.kind === 'function').a;
      assert.deepEqual(
        JSON.parse(JSON.stringify(runInNewContext(back.code + '\n' + name + '(...' + JSON.stringify(example.args) + ')'))),
        example.expected,
        example.id + ' via ' + language
      );
    }
  }
});

test('round-trip marks the same language and keeps the plan', () => {
  const source = generateAlgorithm(parseAlgorithm(algorithmExamples[4].plan), 'javascript').lines.join('\n');
  const result = roundTrip(source, 'javascript');
  assert.equal(result.ok, true);
  assert.equal(result.sameLanguage, true);
  assert.match(result.label, /JavaScript → plan → JavaScript/);
  assert.match(result.base, /^FUNCTION balance/);
  assert.doesNotMatch(result.code, /undefined/);
});

test('translation reports unsupported source instead of inventing output', () => {
  const result = translateCode(`function total(nums) {
  let i = 0;
  while (i < 4) {
    i = i + 1;
  }
  return i;
}`, 'javascript', 'python');
  assert.equal(result.ok, false);
  assert.ok(result.errors.length);
  assert.match(result.errors[0], /While loops are not supported/);
  assert.equal(result.code, '');
});

test('unknown source and target tags never silently select JavaScript',()=>{
  const js='function total(nums) {\n  return 0;\n}';
  assert.ok(convertCodeToBase(js,'unknown').errors.length);
  for(const pair of [['unknown','ruby'],['javascript','unknown']]){
    const result=translateCode(js,...pair);
    assert.equal(result.ok,false);
    assert.equal(result.code,'');
  }
});

test('stats count loops, conditions, and mapped lines', () => {
  const ast = parseAlgorithm(algorithmExamples[3].plan);
  const generated = generateAlgorithm(ast, 'ruby');
  const stats = algorithmStats(ast, generated);
  assert.equal(stats.instructions, ast.rows.length);
  assert.equal(stats.loops, 1);
  assert.equal(stats.conditions, 1);
  assert.equal(stats.mappedLines, generated.mapping.length);
});
