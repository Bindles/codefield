import test from 'node:test';
import assert from 'node:assert/strict';
import { needsVoiceConfirmation, confirmVoiceCommand, transcriptFrom } from '../src/voice-core.js';

test('voice asks before replacing, deleting or writing long text', () => {
  assert.equal(needsVoiceConfirmation('insert', 'puts 1'), false);
  assert.equal(needsVoiceConfirmation('insert', 'a\nb'), true);
  assert.equal(needsVoiceConfirmation('insert', 'x'.repeat(241)), true);
  assert.equal(needsVoiceConfirmation('insert', 'x'.repeat(240)), false);
  assert.equal(needsVoiceConfirmation('replace', 'small'), true);
  assert.equal(needsVoiceConfirmation('delete', ''), true);
});

test('confirming a spoken edit applies it once through the editor', () => {
  const calls = [];
  const editor = { insert: text => calls.push(text) };
  assert.deepEqual(confirmVoiceCommand('insert', editor, 'puts 1'), { ok: true, inserted: 'puts 1' });
  assert.equal(calls.length, 1);
  assert.equal(confirmVoiceCommand('insert', editor, '').ok, false);
  assert.equal(calls.length, 1);
  assert.match(confirmVoiceCommand('insert', null, 'x').error, /Open an editor/);
});

test('confirming survives an editor that throws', () => {
  const editor = { insert: () => { throw new Error('read-only'); } };
  assert.deepEqual(confirmVoiceCommand('insert', editor, 'x'), { ok: false, error: 'read-only' });
});

test('transcript reads the newest recognizer alternative', () => {
  assert.equal(transcriptFrom([{ results: [[{ transcript: ' run code ' }]] }]), 'run code');
  assert.equal(transcriptFrom([{ transcript: 'undo' }]), 'undo');
  assert.equal(transcriptFrom([]), '');
  assert.equal(transcriptFrom([{ results: [[{ transcript: 'a' }]] }, { results: [[{ transcript: 'b' }]] }]), 'b');
});

test('a custom run handler is guarded and readiness resolves once', async () => {
  const events = [];
  const previousWindow = globalThis.window;
  const previousDocument = globalThis.document;
  const fakeWindow = {};
  globalThis.window = fakeWindow;
  globalThis.document = { dispatchEvent: event => { events.push(event); return true; } };
  try {
    const commands = await import(`../app/core-commands.js?voice-test=${Date.now()}`);
    let clicks = 0;
    const unregister = commands.registerCoreCommand('run', () => { clicks += 1; return { ok: true }; });
    assert.equal(commands.executeCoreCommand('run').ok, true);
    const duplicate = commands.executeCoreCommand('run');
    assert.equal(duplicate.ok, false);
    assert.match(duplicate.error, /just requested/);
    assert.equal(clicks, 1);
    unregister();

    const core = { version: 1, execute: commands.executeCoreCommand };
    commands.markCoreReady(core);
    assert.equal(fakeWindow.codefieldCore, core);
    await Promise.race([
      fakeWindow.codefieldCoreReady,
      new Promise((_, reject) => setTimeout(() => reject(new Error('core-ready did not resolve')), 250))
    ]);
    const readyEvents = events.filter(event => event.type === 'codefield:core-ready');
    assert.equal(readyEvents.length, 1);
    assert.equal(readyEvents[0].detail.version, 1);
    assert.equal(commands.isCoreReady(), true);
    commands.markCoreReady({ version: 1, execute: commands.executeCoreCommand });
    assert.equal(events.filter(event => event.type === 'codefield:core-ready').length, 1);
  } finally {
    if (previousWindow === undefined) delete globalThis.window;
    else globalThis.window = previousWindow;
    if (previousDocument === undefined) delete globalThis.document;
    else globalThis.document = previousDocument;
  }
});
