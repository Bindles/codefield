import test from 'node:test';
import assert from 'node:assert/strict';
import {fitWidths} from '../app/pane-widths.js';
import {explainDifference} from '../app/example-review.js';

test('restoring pane widths redistributes spare space without crossing the minimum',()=>{
  assert.deepEqual(fitWidths([.5,.25,.25],[400,250,250],1000),[500,250,250]);
  assert.deepEqual(fitWidths([.1,.1,.8],[400,250,250],1000),[400,250,350]);
  assert.equal(fitWidths([.5,.5],[350,200],545),null);
});
test('resize sweep has no overflow or disappearing tracks',()=>{
  const limits=[425,225,255];
  for(let width=905;width<3300;width+=7){
    for(const ratios of [[.42,.29,.29],[.8,.1,.1],[.16,.63,.21]]){
      const sizes=fitWidths(ratios,limits,width);
      assert.ok(sizes.every((size,index)=>size>=limits[index]));
      assert.ok(Math.abs(sizes.reduce((a,b)=>a+b,0)-width)<.001);
    }
  }
});
test('example review distinguishes missing output, type changes and first differences',()=>{
  assert.equal(explainDifference([1,3],[]),'Empty result. Expected 2 items.');
  assert.equal(explainDifference([1,2,3],[1,4,3]),'First difference at index 1.');
  assert.equal(explainDifference('😃a','😃b'),'First difference at character 2.');
  assert.equal(explainDifference(false,null),'Expected boolean, received null.');
  assert.equal(explainDifference([1,2],[1]),'Expected 2 items, received 1.');
  assert.equal(explainDifference([1,2],undefined),'');
  assert.equal(explainDifference([{a:1}],[{a:2}]),'');
  assert.equal(explainDifference(0,0),'');
});
