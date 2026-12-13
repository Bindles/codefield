import test from 'node:test';
import assert from 'node:assert/strict';
import {analyze,eligible,diff,impact} from '../app/scene-lab/project-model.js';
import {object,attach,scene,normalize} from '../app/scene-lab/model.js';
test('project graph follows reverse edges, handles cycles and collects landmarks',()=>{
  const files=new Map([['main.js',"import './src/a.js'"],['src/a.js',"import './b'\n// TODO: check\nfunction go(){}"],['src/b.js',"import './a'"]]);
  const index=new Map([...files].map(([p,v])=>[p,analyze(p,v,files)]));
  assert.deepEqual([...impact(index,'src/b.js')],[['src/a.js',1],['main.js',2]]);
  assert.equal(index.get('src/a.js').todos[0].line,2);
  assert.equal(index.get('src/a.js').symbols[0].label,'go');
  assert.equal(eligible('node_modules/foo/index.js'),false);
  assert.equal(eligible('.env'),false);
});
test('local Python, Rust and Ruby module edges',()=>{
  for(const [path,source,expected] of [['src/main.rs','mod util;','src/util.rs'],['src/main.rb',"require_relative 'util'",'src/util.rb'],['pkg/main.py','from .util import fn','pkg/util.py']]){
    assert.equal(analyze(path,source,new Set([expected])).links.get(expected),1);
  }
});
test('patch exports handle insertion, deletions and missing final newlines',()=>{
  assert.equal(diff('a.rb','x','x'),'');
  assert.match(diff('a.rb','','x\n'),/@@ -0,0 \+1,1 @@\n\+x/);
  assert.match(diff('a.rb','x',''),/-x\n\\ No newline/);
  assert.throws(()=>diff('../bad','','x'));
});
test('scene components attach, scale and honor overrides or disablement',()=>{
  const o=object('orbit','Orbit');attach(o,1);
  o.scripts[1].key='radius';o.scripts[1].scale=1;
  const run=s=>s.label==='Energy'?135:20;
  assert.equal(scene(normalize([o]),run)[1].values.radius,135);
  o.scripts[1].enabled=false;
  assert.equal(scene([o],run)[1].values.radius,120);
  assert.throws(()=>normalize([{...o,type:'constructor'}]));
});

test('exported patch applies with git to a scratch project including spaces and CRLF',async()=>{
  const {mkdtemp,writeFile,readFile,rm}=await import('node:fs/promises');
  const {tmpdir}=await import('node:os');
  const {join}=await import('node:path');
  const {execFileSync}=await import('node:child_process');
  const cwd=await mkdtemp(join(tmpdir(),'scene-patch-'));
  try{
    const name='service total.rb',before='def total(xs)\r\n  xs.sum\r\nend\r\n',after=before.replace('sum','length');
    await writeFile(join(cwd,name),before);
    execFileSync('git',['apply','--whitespace=nowarn','-'],{cwd,input:diff(name,before,after)});
    assert.equal(await readFile(join(cwd,name),'utf8'),after);
  }finally{await rm(cwd,{recursive:true,force:true});}
});
