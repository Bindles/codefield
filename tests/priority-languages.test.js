import test from 'node:test';
import assert from 'node:assert/strict';
import {sharedCompletion} from '../app/shared-completion.js';
import {visibleBindings,previewKnownValue} from '../src/method-preview.js';
import {inferExpression} from '../src/inference.js';
import {cExamples,cStarter} from '../app/c-practice.js';
import {voiceCode} from '../src/voice-code.js';
import {curriculum} from '../app/curriculum.js';
import {cLessonSolutions} from '../app/lesson-c-solutions.js';

test('each priority language discovers length using its native spelling',()=>{
  for(const [lang,decl,method] of [
    ['c','char word[] = "hello";','strlen'],['rust','let word = "hello";','len'],
    ['go','word := "hello"','len'],['python','word = "hello"','len'],
    ['ruby','word = "hello"','length'],['javascript','const word = "hello";','length']
  ]){
    const source=decl+'\nword.';
    const items=sharedCompletion(lang,source,source.length,{receiver:'word',chain:[],prefix:method[0]});
    const item=items.find(i=>i.label===method);
    assert.ok(item,lang);
    if(['c','go','python'].includes(lang))assert.equal(item.insert,method+'(word)');
  }
});
test('C and Rust previews reflect byte counts and Rust iterator chains',()=>{
  const word=visibleBindings('char word[] = "é";','c').get('word');
  assert.equal(previewKnownValue(word.value,'strlen','c').after,2);
  assert.equal(previewKnownValue('a\0b','strlen','c').after,1);
  assert.equal(previewKnownValue('é','len','rust').after,2);
  assert.equal(inferExpression('word.chars().count()',new Map([['word','&str']]),'rust').type,'usize');
});
test('C supplies writable array arguments and output size for a practice solution',()=>{
  const plan={functionName:'runningSum',params:[{name:'nums',type:'integer[]'}],returns:{type:'integer[]'},tests:[{args:[[1,2,3]]},{args:[[]]}]};
  assert.match(cStarter(plan),/int \* runningSum\(int \* nums, int numsSize, int \*returnSize\)/);
  assert.match(cExamples(cStarter(plan),plan,true),/runningSum\(arg0,3,&size\)/);
  assert.equal(cExamples(cStarter(plan),{...plan,returns:{type:'TreeNode'}},true),null);
});
test('all core checkpoints have native C examples and voice code covers compiled priorities',()=>{
  for(const lesson of curriculum.lessons)assert.ok(cLessonSolutions[lesson.id],lesson.id);
  for(const lang of ['rust','go','c'])assert.ok(voiceCode('define function solve with parameter count',lang)?.code.includes('count'));
});
