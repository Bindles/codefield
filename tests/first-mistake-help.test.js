import test from 'node:test';
import assert from 'node:assert/strict';

import {chatResponse} from '../app/connection.js';
import {offlineReply, offlineReplyAsync, offlineTaskForLabel} from '../app/offline-coach.js';
import {latestRunFailure} from '../app/editor-help.js';

const BROKEN = "console.log('Ready to learn'";
const SYNTAX_ERROR = 'SyntaxError: missing ) after argument list';
const INLINE_CONTEXT = {
  language: 'javascript',
  code: BROKEN,
  selection: '',
  details: 'Editor · line 1',
  output: SYNTAX_ERROR,
  lastRun: {result: {ok: false, error: SYNTAX_ERROR}}
};

function assertFirstMistakeAnswer(text) {
  assert.match(text, /Offline coach/i);
  assert.match(text, /line 1/i);
  assert.match(text, /SyntaxError|never closed/i);
  assert.match(text, /Add the missing `\)` at the end of line 1/i);
  assert.match(text, /console\.log\('Ready to learn'\)/);
  assert.doesNotMatch(text, /No local concept note for that yet/i);
  assert.doesNotMatch(text, /Edge cases to try/i);
  assert.doesNotMatch(text, /Open Connection|Choose a model|Paste your key/i);
}

test('first-mistake labels route to diagnosis before generic explanation', () => {
  assert.equal(offlineTaskForLabel('Explain this failure'), 'diagnose');
  assert.equal(offlineTaskForLabel('', 'What is wrong with this line?'), 'diagnose');
  assert.equal(offlineTaskForLabel('', 'Why is it failing?'), 'diagnose');
  assert.equal(offlineTaskForLabel('', 'How do I debug an error in Go?'), '');
});

test('inline help offline fallback explains the first syntax error with a runnable line', async () => {
  const response = await chatResponse({
    provider: 'offline',
    label: 'Ask about code',
    ambientTask: 'diagnose',
    includeCode: true,
    ambientContext: INLINE_CONTEXT,
    messages: [{role: 'user', content: 'What is wrong with this line?'}]
  });
  assert.equal(response.ok, true);
  const {text} = await response.json();
  assertFirstMistakeAnswer(text);
});

test('a failure context overrides an older generic explanation task', async () => {
  const reply = await offlineReplyAsync({
    question: 'What is wrong with this line?',
    task: 'explain',
    includeCode: true,
    context: INLINE_CONTEXT
  });
  assertFirstMistakeAnswer(reply);
});

test('Brain failure label and object output produce the same specific answer', async () => {
  const response = await chatResponse({
    provider: 'offline',
    label: 'Explain this failure',
    ambientTask: 'diagnose',
    includeCode: true,
    ambientContext: {
      mode: 'lesson',
      language: 'javascript',
      code: BROKEN,
      output: {error: SYNTAX_ERROR},
      title: 'Welcome to the workspace checkpoint'
    },
    messages: [{
      role: 'user',
      content: 'Use the captured failure and current code to explain the root cause. Give one minimal next check.'
    }]
  });
  const {text} = await response.json();
  assertFirstMistakeAnswer(text);
});

test('hint intent on a failure still names the line and the runnable fix', async () => {
  const reply = offlineReply({
    question: 'I am working on the checkpoint. Give me one small next step, not the solution.',
    label: 'Unstick me',
    task: 'hint',
    includeCode: true,
    context: {language: 'javascript', code: BROKEN, output: SYNTAX_ERROR}
  });
  assert.match(reply, /line 1/i);
  assert.match(reply, /Add the missing `\)` at the end of line 1/i);
  assert.match(reply, /console\.log\('Ready to learn'\)/);
  assert.doesNotMatch(reply, /No local concept note for that yet/i);
});

test('a missing closing quote gets a runnable corrected line', () => {
  const reply = offlineReply({
    question: 'What is wrong?',
    task: 'diagnose',
    includeCode: true,
    context: {
      language: 'javascript',
      code: "console.log('Ready to learn);",
      output: 'SyntaxError: Invalid or unexpected token'
    }
  });
  assert.match(reply, /missing closing `'` on line 1/i);
  assert.match(reply, /console\.log\('Ready to learn'\);/);
});

test('latestRunFailure reads a visible checkpoint failure and ignores a clean page', () => {
  const failNode = {innerText: SYNTAX_ERROR, getClientRects: () => [{width: 10, height: 10}]};
  const failedDoc = {
    querySelectorAll(selector) {
      return selector === '.checkpoint-result.fail' ? [failNode] : [];
    }
  };
  assert.deepEqual(latestRunFailure(failedDoc), {
    output: SYNTAX_ERROR,
    lastRun: {result: {ok: false, error: SYNTAX_ERROR}}
  });
  assert.equal(latestRunFailure({querySelectorAll: () => []}), null);
  assert.equal(latestRunFailure(null), null);
});

test('latestRunFailure ignores hidden old failures and still reads a visible error output', () => {
  const hidden = {innerText: SYNTAX_ERROR, getClientRects: () => []};
  const visible = {innerText: 'ReferenceError: total is not defined', getClientRects: () => [{width: 10, height: 10}]};
  const doc = {
    querySelectorAll(selector) {
      if (selector === '.checkpoint-result.fail') return [hidden];
      if (selector === '#output') return [visible];
      return [];
    }
  };
  const found = latestRunFailure(doc);
  assert.match(found.output, /ReferenceError/);
  assert.equal(found.lastRun.result.ok, false);
});

test('offline diagnosis still strips code and output when sharing is off', () => {
  const reply = offlineReply({
    question: 'Why is it failing?',
    task: 'diagnose',
    includeCode: false,
    context: INLINE_CONTEXT
  });
  assert.doesNotMatch(reply, /Ready to learn/);
  assert.doesNotMatch(reply, /missing \) after argument list/);
  assert.match(reply, /Code sharing is off/i);
});
