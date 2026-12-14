import test from 'node:test';
import assert from 'node:assert/strict';
import {providerNote, runtimeLine} from '../app/runtime-picker.js';
import {RUNTIMES} from '../app/runtime-registry.js';

const byId = id => RUNTIMES.find(record => record.id === id);

test('every registry record gets a picker line', () => {
  for (const record of RUNTIMES) {
    const line = runtimeLine(record, []);
    assert.ok(line.length > 10, record.id);
    assert.doesNotMatch(line, /undefined|null/, record.id);
  }
});

test('the line says where the code runs and whether it leaves the machine', () => {
  assert.match(runtimeLine(byId('ruby')), /this browser/);
  assert.match(runtimeLine(byId('ruby')), /stays here/);
  assert.match(runtimeLine(byId('csharp')), /^Remote/);
  assert.match(runtimeLine(byId('csharp')), /leaves this machine/);
  assert.match(runtimeLine(byId('elixir')), /^Export only/);
  assert.match(runtimeLine(byId('elixir')), /No runner/);
});

test('local rows wait for the probe, then name the local compiler or the fallback', () => {
  assert.match(runtimeLine(byId('rust'), null), /Checking local compiler/);
  assert.match(runtimeLine(byId('rust'), [{language: 'rust'}]), /^Local compiler · fallback Rust Playground$/);
  assert.match(runtimeLine(byId('rust'), []), /^Remote · Rust Playground · code leaves this machine$/);
  assert.match(runtimeLine(byId('c'), []), /^Remote · Compiler Explorer · code leaves this machine$/);
});

test('the hover note carries the registry reason and recovery', () => {
  for (const record of RUNTIMES) {
    const note = providerNote(record);
    assert.ok(note.includes(record.availabilityReason), record.id);
    assert.ok(note.includes(record.recovery), record.id);
  }
});
