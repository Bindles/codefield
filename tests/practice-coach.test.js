import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const source = readFileSync(new URL('../app/practice.js', import.meta.url), 'utf8');

test('Practice mounts the coach ladder and allowlisted evidence packet', () => {
  assert.match(source, /import \{coachEvidencePacket, coachHintStep, coachLadderContext\} from '\.\/coach-ladder\.js'/);
  assert.match(source, /evidencePacket: packet,/);
  assert.match(source, /coachLadderContext\(\{/);
});

test('Practice counts attempts and gates solution reveal on a failed attempt', () => {
  assert.match(source, /if \(problem\) state\.attempts = \(state\.attempts \|\| 0\) \+ 1;/);
  assert.match(source, /const \{step\} = practiceLadder\(\) \|\| \{\};/);
  assert.match(source, /if \(step\?\.ok === false\) \{/);
});
