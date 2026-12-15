import test from 'node:test';
import assert from 'node:assert/strict';
import {methodPreview,previewKnownValue,previewText} from '../src/method-preview.js';
import {buildMethodPreview} from '../src/method-preview-state.js';

const result=(source,language,receiver,method,chain=[])=>methodPreview({source,language,receiver,chain,method});

test('Ruby String#count uses the index-0 character as its example argument',()=>{
  const source='word = "hello"\nword.count';
  const preview=result(source,'ruby','word','count');
  assert.equal(preview.available,true);
  assert.equal(preview.before,'hello');
  assert.equal(preview.after,1);
  assert.equal(preview.argument,'h');
  assert.equal(preview.argumentExample,true);
  assert.match(previewText(preview),/Example argument \(index 0\): "h"/);
  const state=buildMethodPreview({source,language:'ruby',receiver:'word',method:'count'});
  assert.equal(state.badge,'"hello" → 1');
  assert.equal(state.loop.available,false);
});

test('typed literal arguments override the index-0 example',()=>{
  for(const source of ['word = "hello"\nword.count("l")',"word = 'hello'\nword.count('l')"]){
    const preview=result(source,'ruby','word','count');
    assert.equal(preview.available,true,source);
    assert.equal(preview.after,2,source);
    assert.equal(preview.argument,'l',source);
    assert.equal(preview.argumentExample,false,source);
  }
  assert.equal(result('word = "hello"\nword.count("z")','ruby','word','count').after,0);
  assert.equal(result('word = "hello"\nword.count()','ruby','word','count').argumentExample,true);
});

test('the index-0 rule covers Ruby search, prefix, suffix, array and alias methods',()=>{
  assert.equal(result('word = "hello"\nword.include?','ruby','word','include?').after,true);
  assert.equal(result('word = "hello"\nword.index','ruby','word','index').after,0);
  assert.equal(result('word = "hello"\nword.rindex','ruby','word','rindex').after,0);
  assert.equal(result('word = "hello"\nword.start_with?','ruby','word','start_with?').after,true);
  assert.equal(result('word = "hello"\nword.end_with?','ruby','word','end_with?').after,false);
  assert.equal(result('word = "hello"\nword.delete_prefix','ruby','word','delete_prefix').after,'ello');
  assert.equal(result('word = "hello"\nword.delete_suffix','ruby','word','delete_suffix').after,'hello');
  assert.equal(result('word = "hello"\nword.partition','ruby','word','partition').after.join('|'),'|h|ello');
  assert.equal(result('word = "hello"\nword.rpartition("l")','ruby','word','rpartition').after.join('|'),'hel|l|o');
  assert.equal(result('word = "hello"\nword.chars.include?','ruby','word','include?',['chars']).after,true);

  const base='nums = [1, 2, 1]\n';
  const count=result(base+'nums.count','ruby','nums','count');
  assert.equal(count.after,3,'Ruby Array#count without an argument is its length');
  assert.equal(count.argument,undefined);
  assert.equal(result(base+'nums.count(1)','ruby','nums','count').after,2);
  assert.equal(result(base+'nums.index("x")','ruby','nums','index').after,null);
  assert.equal(result(base+'nums.index','ruby','nums','index').after,0);
  assert.equal(result(base+'nums.rindex','ruby','nums','rindex').after,2);
  assert.equal(result(base+'nums.find_index','ruby','nums','find_index').after,0);
  assert.equal(result(base+'nums.include?','ruby','nums','include?').after,true);
  assert.equal(result(base+'nums.member?','ruby','nums','member?').after,true);
});

test('Python and JavaScript one-argument methods use the same index-0 example',()=>{
  assert.equal(result('word = "hello"\nword.count','python','word','count').after,1);
  assert.equal(result('word = "hello"\nword.count("l")','python','word','count').after,2);
  assert.equal(result('word = "hello"\nword.find','python','word','find').after,0);
  assert.equal(result('word = "hello"\nword.rfind','python','word','rfind').after,0);
  assert.equal(result('word = "hello"\nword.index','python','word','index').after,0);
  assert.equal(result('word = "hello"\nword.rindex','python','word','rindex').after,0);
  assert.equal(result('word = "hello"\nword.startswith','python','word','startswith').after,true);
  assert.equal(result('word = "hello"\nword.endswith','python','word','endswith').after,false);
  assert.equal(result('word = "hello"\nword.removeprefix','python','word','removeprefix').after,'ello');
  assert.equal(result('word = "hello"\nword.partition','python','word','partition').after.join('|'),'|h|ello');
  assert.equal(result('word = "hello"\nword.rpartition("l")','python','word','rpartition').after.join('|'),'hel|l|o');
  assert.equal(result('parts = ["a", "b", "a"]\nparts.count','python','parts','count').after,2);
  assert.equal(result('nums = [1, 2, 1]\nnums.count(True)','python','nums','count').after,2);

  assert.equal(result('word = "hello"\nword.includes','javascript','word','includes').after,true);
  assert.equal(result('word = "hello"\nword.indexOf','javascript','word','indexOf').after,0);
  assert.equal(result('word = "hello"\nword.lastIndexOf','javascript','word','lastIndexOf').after,0);
  assert.equal(result('word = "hello"\nword.startsWith','javascript','word','startsWith').after,true);
  assert.equal(result('word = "hello"\nword.endsWith','javascript','word','endsWith').after,false);
  assert.equal(result('nums = [1, 2, 1]\nnums.lastIndexOf','javascript','nums','lastIndexOf').after,2);
  assert.equal(result('nums = [1, 2, 1]\nnums.indexOf(2)','javascript','nums','indexOf').after,1);
});

test('Rust, C++, Java, C# and Crystal argument methods use the index-0 rule',()=>{
  for(const [language,method,source] of [
    ['rust','starts_with','let word = "hello";\nword.starts_with'],
    ['cpp','starts_with','string word = "hello";\nword.starts_with'],
    ['java','startsWith','String word = "hello";\nword.startsWith'],
    ['csharp','StartsWith','string word = "hello";\nword.StartsWith'],
    ['crystal','starts_with?','word = "hello"\nword.starts_with?']
  ])assert.equal(result(source,language,'word',method).after,true,language+' '+method);
  assert.equal(result('string word = "hello";\nword.find','cpp','word','find').after,0);
  assert.equal(result('string word = "hello";\nword.find_first_of("lo")','cpp','word','find_first_of').after,2);
  assert.equal(result('string word = "hello";\nword.find_last_of("lo")','cpp','word','find_last_of').after,4);
  assert.equal(result('let word = "hello";\nword.contains','rust','word','contains').after,true);
  assert.equal(result('let word = "hello";\nword.strip_prefix','rust','word','strip_prefix').after,'ello');
  assert.equal(result('let word = "hello";\nword.strip_suffix','rust','word','strip_suffix').after,null);
  assert.equal(result('nums = [1, 2, 3]\nnums.contains(2)','rust','nums','contains').after,true);
  assert.equal(result('String word = "hello";\nword.indexOf','java','word','indexOf').after,0);
  assert.equal(result('string word = "hello";\nword.IndexOf','csharp','word','IndexOf').after,0);
  assert.equal(result('nums = [1, 2, 1]\nnums.Contains(1)','csharp','nums','Contains').after,true);
});

test('empty receivers, unknown expressions, and unsupported arguments stay honestly unavailable',()=>{
  assert.equal(result('word = ""\nword.count','ruby','word','count').available,false);
  assert.equal(result('nums = []\nnums.include?','ruby','nums','include?').available,false);
  assert.equal(result('word = "hello"\nword.count("l", "o")','ruby','word','count').available,false);
  assert.equal(result('word = "hello"\nword.count(1)','ruby','word','count').available,false);
  for(const source of [
    'word = "hello"\nword.count(letter)',
    'word = "hello"\nword.count("l" + "o")',
    'word = "hello"\nword.count(:l)',
    'word = "hello"\nword.count("#{letter}")'
  ])assert.equal(result(source,'ruby','word','count').available,false,source);
  assert.equal(result('word = "hello"\nword.count(name)','python','word','count').available,false);
  assert.equal(result('nums = [1, 2, 3]\nnums.find','rust','nums','find').available,false);
  assert.equal(previewKnownValue('hello','count','javascript').available,false);
  assert.equal(previewKnownValue([1,2,1],'count','ruby').after,3);
  assert.equal(previewKnownValue('hello','startsWith','java').after,true);
});
