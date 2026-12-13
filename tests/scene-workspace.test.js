import test from 'node:test';
import assert from 'node:assert/strict';
import {reconcile,restore,snapshot} from '../app/scene-lab/workspace.js';
test('disjoint edits survive, concurrent replacements and ambiguous moves stay unresolved',()=>{
  assert.equal(reconcile('a\nb','x\nb','a\ny'),'x\ny');
  assert.equal(reconcile('a\nb','x\nb','z\nb'),null);
  const base='a\nfunction test(){}\nb\n',source=base.replace('a\n','changed\n');
  const bundle=snapshot('project',new Map([['a.js',{base,source}]]),[{file:'a.js',label:'Review',line:2,status:'Doing'}]);
  const current='a\nfunction test(){}\nlast\n';
  const files=new Map([['b.js',{base:current,source:current}]]);
  const result=restore(bundle,'project',files,[]);
  assert.equal(result.updates.get('b.js'),'changed\nfunction test(){}\nlast\n');
  assert.equal(result.tasks[0].file,'b.js');
  assert.equal(files.get('b.js').source,current);
  files.set('c.js',files.get('b.js'));
  assert.throws(()=>restore(bundle,'project',files,[]),/uniquely/);
  assert.throws(()=>restore(bundle,'wrong',files,[]),/folder/);
});
test('review import keeps a conflicting local draft, including an empty draft',()=>{
  const bundle=snapshot('project',new Map([['x.rb',{base:'x',source:'y'}]]),[]);
  const files=new Map([['x.rb',{source:'',base:'x'}]]);
  assert.throws(()=>restore(bundle,'project',files,[]),/Conflicting/);
  assert.equal(files.get('x.rb').source,'');
});
