import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {
  emitFileOperation,
  fileOperationPayload,
  isFileSourceEnabled
} from '../app/ai-run-file-source.js';
import {createFile, emptyLibrary, writeFile} from '../app/workspace-library.js';

function withHook(hook, run) {
  const previous = globalThis.__codefieldAiWork;
  if (hook === undefined) delete globalThis.__codefieldAiWork;
  else globalThis.__codefieldAiWork = hook;
  try {
    return run();
  } finally {
    if (previous === undefined) delete globalThis.__codefieldAiWork;
    else globalThis.__codefieldAiWork = previous;
  }
}

test('fileOperationPayload keeps metadata and never includes file content', () => {
  const secret = 'SECRET_FILE_CONTENT_123';
  const code = `const key = '${secret}';\nconsole.log(key);`;
  const payload = fileOperationPayload({
    path: 'app\\config.js',
    action: 'write',
    code,
    language: 'javascript',
    revision: 'r7'
  });
  assert.equal(payload.path, 'app/config.js');
  assert.equal(payload.action, 'write');
  assert.equal(payload.language, 'javascript');
  assert.equal(payload.revision, 'r7');
  assert.equal(payload.sensitive, false);
  assert.equal(payload.lines, 2);
  assert.ok(payload.bytes > code.length - 1);
  assert.equal('code' in payload, false);
  assert.equal('content' in payload, false);
  assert.equal('text' in payload, false);
  assert.equal(JSON.stringify(payload).includes(secret), false);

  const env = fileOperationPayload({path: '.env', action: 'read', code: `KEY=${secret}`});
  assert.equal(env.sensitive, true);
  assert.equal(JSON.stringify(env).includes(secret), false);
  assert.equal(fileOperationPayload({path: '   '}), null);
});

test('file source is off by default and emits nothing when the flag is off', () => {
  assert.equal(isFileSourceEnabled(), false);
  let calls = 0;
  withHook(undefined, () => {
    assert.equal(emitFileOperation({path: 'app/a.js', action: 'read', code: 'x'}), null);
  });
  withHook({enabled: false, emit: () => { calls += 1; }}, () => {
    assert.equal(isFileSourceEnabled(), false);
    assert.equal(emitFileOperation({path: 'app/a.js', action: 'write', code: 'x'}), null);
  });
  assert.equal(calls, 0);
});

test('file source emits file.read and file.write metadata when the flag is on', () => {
  const events = [];
  withHook({enabled: true, emit: event => events.push(event)}, () => {
    assert.equal(isFileSourceEnabled(), true);
    const read = emitFileOperation({path: 'app/a.js', action: 'read', code: 'const a = 1;', language: 'javascript', revision: 'r1'});
    const write = emitFileOperation({path: 'app/a.js', action: 'write', code: 'const a = 2;\nconsole.log(a);', language: 'javascript', revision: 'r2'});
    assert.equal(read.kind, 'file.read');
    assert.equal(write.kind, 'file.write');
  });
  assert.equal(events.length, 2);
  assert.equal(events[0].kind, 'file.read');
  assert.equal(events[0].data.path, 'app/a.js');
  assert.equal(events[0].data.action, 'read');
  assert.equal(events[0].data.bytes, 12);
  assert.equal(events[0].data.lines, 1);
  assert.equal(events[0].data.language, 'javascript');
  assert.equal(events[0].data.revision, 'r1');
  assert.equal(events[1].kind, 'file.write');
  assert.equal(events[1].data.action, 'write');
  assert.equal(events[1].data.lines, 2);
  assert.equal('code' in events[1].data, false);
  assert.equal(JSON.stringify(events).includes('const a'), false);
});

test('workspace library create and write emit metadata only, and flag off emits nothing', () => {
  const events = [];
  const secret = 'SECRET_LIBRARY_CONTENT_456';
  withHook({enabled: true, emit: event => events.push(event)}, () => {
    const library = emptyLibrary();
    const file = createFile(library, {
      name: 'config.js',
      language: 'javascript',
      code: `const key = '${secret}';`
    });
    writeFile(library, file.id, `const key = '${secret}';\nconsole.log(key);`);
  });
  assert.equal(events.length, 2);
  assert.equal(events[0].kind, 'file.write');
  assert.equal(events[0].data.action, 'create');
  assert.equal(events[0].data.path, 'config.js');
  assert.equal(events[0].data.language, 'javascript');
  assert.ok(events[0].data.bytes > 0);
  assert.equal(events[0].data.lines, 1);
  assert.equal(events[1].kind, 'file.write');
  assert.equal(events[1].data.action, 'write');
  assert.equal(events[1].data.path, 'config.js');
  assert.equal(events[1].data.lines, 2);
  assert.equal(JSON.stringify(events).includes(secret), false);
  assert.equal(JSON.stringify(events).includes('const key'), false);

  let offCalls = 0;
  withHook({enabled: false, emit: () => { offCalls += 1; }}, () => {
    const library = emptyLibrary();
    const file = createFile(library, {name: 'off.js', language: 'javascript', code: 'const off = 1;'});
    writeFile(library, file.id, 'const off = 2;');
  });
  assert.equal(offCalls, 0);
});

test('a throwing hook does not break a file operation', () => {
  withHook({enabled: true, emit: () => { throw new Error('hook failed'); }}, () => {
    assert.equal(emitFileOperation({path: 'app/a.js', action: 'write', code: 'x'}), null);
  });
});

test('Files workspace and library source paths call the file source', () => {
  const projects = readFileSync(new URL('../app/projects.js', import.meta.url), 'utf8');
  const library = readFileSync(new URL('../app/workspace-library.js', import.meta.url), 'utf8');
  assert.ok(projects.includes("import { emitFileOperation } from './ai-run-file-source.js'"));
  assert.ok(projects.includes("action: 'read'"));
  assert.ok(projects.includes("action: 'write'"));
  assert.ok(library.includes("import { emitFileOperation } from './ai-run-file-source.js'"));
  assert.ok(library.includes("action: 'create'"));
  assert.ok(library.includes("action: 'write'"));
});
