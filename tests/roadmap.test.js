import test from 'node:test';
import assert from 'node:assert/strict';
import {change,parse} from '../tools/roadmap.mjs';
const demo=`## M1 / Jan / Test / tests
| QA01 | P0 | QA | - | Seed | Load twice |
| QA02 | P1 | QA | QA01 | Run | Test restore |
| QA03 | P1 | QA | - | Try | Test retry |`;
test('roadmap enforces dependencies, claim limits and review',()=>{
  assert.throws(()=>change(demo,'claim','QA02','Pat'),/Waiting/);
  const claim=change(demo,'claim','QA01','Pat');
  assert.throws(()=>change(claim,'claim','QA03','Pat'),/Finish/);
  assert.throws(()=>change(claim,'done','QA01','ok'),/Cannot/);
  const paused=change(claim,'block','QA01','offline');
  const resumed=change(paused,'resume','QA01');
  const review=change(resumed,'review','QA01','fixture A');
  const done=change(review,'done','QA01','reviewed by Lee');
  assert.equal(parse(done)[1].state,'Ready');
  assert.match(parse(done)[0].note,/fixture A/);
});
test('roadmap refuses cycles, duplicates and missing prerequisites',()=>{
  assert.throws(()=>parse(demo.replace('QA | -','QA | QA02')),/Cycle/);
  assert.throws(()=>parse(demo.replace('QA03','QA02')),/Duplicate/);
  assert.throws(()=>parse(demo.replace('QA01 | Run','QA09 | Run')),/Unknown/);
});
