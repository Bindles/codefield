import test from 'node:test';
import assert from 'node:assert/strict';
import {emptyLibrary,loadLibrary,saveLibrary,saveFailure,createFolder,createFile,saveVersion,trashEntry,restoreTrash,exportLibrary,LIBRARY_KEY} from '../app/workspace-library.js';
import {indexFiles,findFiles} from '../app/file-finder.js';
import {readProject,addProject} from '../app/folder-import.js';

function memory(){
  const data=new Map();
  return {getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
}
function sample(){
  const lib=emptyLibrary(),folder=createFolder(lib,{name:'Week 01'});
  const a=createFile(lib,{parentId:folder.id,name:'solve.py',code:'def run():\n    return sum(nums)'});
  const b=createFile(lib,{name:'sum.py',code:'solve.py'});
  return {lib,folder,a,b,index:indexFiles(lib.entries)};
}
test('file name beats a pinned body match, then results include the source line',()=>{
  const {index,a,b}=sample();
  const hits=findFiles(index,'SOLVE.py',{pins:[b.id]});
  assert.deepEqual(hits.map(h=>h.entry.id),[a.id,b.id]);
  assert.equal(hits[1].line,1);
  assert.equal(findFiles(index,'sum')[1].line,2);
  a.code='hello';
  assert.equal(findFiles(index,'sum').length,1);
});
test('filters combine quoted fragments, extensions, aliases and scoped metadata',()=>{
  const {index,a,b,folder}=sample();
  assert.equal(index.counts.get(folder.id),1);
  assert.equal(findFiles(index,'in:"week 01" ext:.py lang:py "return sum"')[0].entry,a);
  assert.equal(findFiles(index,'is:pinned',{pins:[b.id]})[0].entry,b);
  assert.deepEqual(findFiles(index,'',{scope:'recent',recent:[a.id,b.id]}).map(r=>r.entry),[a,b]);
  assert.equal(findFiles(index,'is:folder')[0].entry,folder);
  assert.equal(findFiles(index,'lang:rust').length,0);
});
test('restore a tree after reload without clobbering a new namesake or losing versions',()=>{
  const {lib,folder,a}=sample(),storage=memory();
  saveVersion(lib,a.id,'Baseline');
  lib.pins=[folder.id];lib.recent=[a.id];
  assert.equal(trashEntry(lib,folder.id).length,2);
  assert.deepEqual(lib.pins,[]);assert.deepEqual(lib.recent,[]);
  assert.ok(!exportLibrary(lib).includes('return sum'));
  createFolder(lib,{name:folder.name});
  assert.ok(saveLibrary(lib,storage));
  const saved=loadLibrary(storage),root=restoreTrash(saved,0);
  assert.notEqual(root.name,folder.name);
  const child=saved.entries.find(e=>e.parentId===root.id);
  assert.equal(child.code,a.code);
  assert.equal(child.versions[0].label,'Baseline');
  assert.equal(saved.trash.length,0);
});
test('stale snapshots cannot silently replace another tab',()=>{
  const storage=memory(),a=loadLibrary(storage),b=loadLibrary(storage);
  createFile(a,{name:'first.py'});assert.ok(saveLibrary(a,storage));
  createFile(b,{name:'second.py'});assert.equal(saveLibrary(b,storage),false);
  assert.match(saveFailure(b),/Another view/);
  assert.deepEqual(loadLibrary(storage).entries.map(e=>e.name),['first.py']);
});
test('invalid stored data stays recoverable',()=>{
  const storage=memory();
  for(const raw of ['{','{}','{"version":5,"entries":[]}']){
    storage.setItem(LIBRARY_KEY,raw);
    const lib=loadLibrary(storage);
    assert.equal(saveLibrary(lib,storage),false);
    assert.equal(storage.getItem(LIBRARY_KEY),raw);
  }
});
test('a transient storage failure can be retried',()=>{
  const storage=memory(),set=storage.setItem;
  storage.setItem=()=>{throw Error('quota')};
  const lib=loadLibrary(storage);
  assert.ok(saveFailure(lib));
  storage.setItem=set;
  assert.ok(saveLibrary(lib,storage));
  assert.equal(saveFailure(lib),'');
});
const file=(path,code='',size=code.length)=>({webkitRelativePath:path,name:path.split('/').at(-1),size,text:async()=>code});
test('folder import preserves paths and creates separate copies on repeat',async()=>{
  const {items,skipped}=await readProject([file('App/src/demo.mjs','1'),file('App/README.md','Read me'),
    file('App/node_modules/lib.js'),file('App/.env.js'),file('App/key.png'),file('App/../hack.txt'),
    file('App/binary.txt','\0'),file('App/large.txt','',512001)]);
  assert.equal(skipped,6);
  const lib=emptyLibrary();
  assert.equal(addProject(lib,items).name,'README.md');
  addProject(lib,items);
  const hits=findFiles(indexFiles(lib.entries),'lang:js');
  assert.equal(hits.length,2);
  assert.ok(hits.some(hit=>hit.path==='App/src/demo.mjs'));
  assert.notEqual(hits[0].path,hits[1].path);
});
test('import refuses oversize batches before mutating the library',async()=>{
  await assert.rejects(readProject(Array(501).fill(file('App/f.ts'))),/500/);
  await assert.rejects(readProject(Array(4).fill(file('App/f.ts','',510000))),/2 MB/);
});
