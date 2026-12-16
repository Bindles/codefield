import test from 'node:test';
import assert from 'node:assert/strict';
import {functionSuggestions} from '../src/function-calls.js';
import {completionContext} from '../src/completion.js';
import {inferExpression} from '../src/inference.js';
import {blockLibrary,instantiate,compileBlocks} from '../app/block-language.js';

test('complete qualified and unqualified calls without doubling parentheses',()=>{
  assert.equal(functionSuggestions('python','le(items)',2)[0].insert,'len');
  assert.equal(functionSuggestions('go','strings.Sp',10)[0].insert,'Split()');
  assert.equal(functionSuggestions('python','items.le',8).length,0);
  const receiver=completionContext('str(len(items)).up').receiver;
  assert.equal(inferExpression(receiver,new Map(),'python').type,'String');
});
test('function suggestions keep omitted and unusual caret semantics',()=>{
  assert.equal(functionSuggestions('python','le')[0].insert,'len()');
  assert.equal(functionSuggestions('python','(le')[0].insert,'len');
  assert.equal(functionSuggestions('python','le',-1)[0].insert,'len()');
  assert.equal(functionSuggestions('python','le',99)[0].insert,'len()');
});
test('argument blocks compose using the native call syntax',()=>{
  const library=blockLibrary('go');
  const get=name=>instantiate(library.find(b=>b.group==='Functions' && b.name===name));
  const split=get('strings.Split');split.slots=['"a,b"','","'];
  const length=get('len');length.slots=[split];
  assert.match(compileBlocks([length],'go'),/len\(strings\.Split\("a,b", ","\)\)/);
});
