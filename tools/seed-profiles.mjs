#!/usr/bin/env node
// Run the three QA01 profiles twice each and compare the outcomes.
//
//   node tools/seed-profiles.mjs
//
// Exit status 0 means all three profiles produced identical outcomes and met
// their fixture expectations. Evidence is written to .cache/qa/profiles.json.

import {formatTable, runAll} from './qa-profiles.mjs';

const started = Date.now();
let result;
try {
  result = await runAll();
} catch (error) {
  console.error('Profile run failed: ' + error.message);
  process.exit(2);
}

console.log(formatTable(result.results));
for (const profile of result.results) {
  if (!profile.identical) {
    console.log('\n' + profile.profile + ' differed between runs:');
    for (const diff of profile.diffs) {
      console.log('  ' + diff.field + ': ' + diff.first + ' != ' + diff.second);
    }
  }
  for (const check of profile.expectations.filter(item => !item.ok)) {
    console.log('\n' + profile.profile + ' invalid: ' + check.name + ' — ' + check.detail);
  }
  if (profile.runs[0]?.seeded?.quota) {
    const quota = profile.runs[0].seeded.quota;
    console.log('\n' + profile.profile + ' storage: ' + quota.bytes + ' bytes, bound=' + quota.bound + (quota.error ? ' (' + quota.error + ')' : ''));
  }
}
console.log('\nevidence: ' + result.outFile);
console.log((result.ok ? 'PASS' : 'FAIL') + ' — 3 profiles x 2 runs in ' + ((Date.now() - started) / 1000).toFixed(1) + 's');
process.exit(result.ok ? 0 : 1);
