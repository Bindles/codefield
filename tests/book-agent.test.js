import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildGuideEvidence,
  guideForChapter,
  localGuideForBook,
  localGuideReply,
  parseAgentGuide
} from '../app/book-agent.js';

const book = {
  title: 'A Small Ruby Book',
  authors: ['Ada Reader'],
  language: 'ruby',
  chapters: [
    {
      id: 'chapter-1',
      number: 1,
      title: 'First Steps',
      summary: 'Run a program and read its output.',
      sections: [
        { id: 'chapter-1-prose', type: 'prose', title: 'Hello', text: 'A program is a list of instructions.' },
        { id: 'chapter-1-code', type: 'code', caption: 'Listing 1.1', language: 'ruby', runnable: true, code: 'puts 2 + 2' }
      ]
    },
    {
      id: 'chapter-2',
      number: 2,
      title: 'Names and Values',
      sections: [
        { id: 'chapter-2-checkpoint', type: 'checkpoint', prompt: 'Print the value of name.', hints: ['Use puts.'], language: 'ruby' }
      ]
    }
  ]
};

test('a local guide covers every chapter and stays useful without a model', () => {
  const guide = localGuideForBook(book);
  assert.equal(guide.source, 'local');
  assert.equal(guide.chapters.length, 2);
  assert.equal(guide.chapters[1].chapterId, 'chapter-2');
  assert.equal(guide.chapters[1].question, 'Print the value of name.');
  assert.match(guide.overview, /2 chapters/);
  assert.ok(guide.goals.length >= 3);
  assert.equal(guideForChapter(guide, 'chapter-1').focus, 'Run a program and read its output.');
  assert.match(localGuideReply(guide, book.chapters[1], 'quiz'), /Print the value of name/);
});

test('an agent answer is parsed from fenced JSON and fills missing chapters', () => {
  const answer = '```json\n' + JSON.stringify({
    overview: 'A short, practical path.',
    promise: 'You can run a Ruby program.',
    goals: ['Read output.', 'Change one value.'],
    chapters: [
      {
        chapterId: 'chapter-1',
        focus: 'Read the first output.',
        objectives: ['Predict 4.', 'Change 2 to 3.'],
        question: 'What does the listing print?',
        answer: '4'
      }
    ],
    nextSteps: ['Start with chapter 1.']
  }) + '\n```';
  const guide = parseAgentGuide(book, answer, { model: 'test-model' });
  assert.equal(guide.source, 'agent');
  assert.equal(guide.model, 'test-model');
  assert.equal(guide.overview, 'A short, practical path.');
  assert.equal(guide.chapters[0].answer, '4');
  assert.equal(guide.chapters[1].chapterId, 'chapter-2');
  assert.ok(guide.chapters[1].focus);
});

test('agent JSON may contain a fenced code block inside an answer', () => {
  const answer = JSON.stringify({
    overview: 'A practical path with a listing.',
    promise: 'You can edit the listing.',
    goals: ['Edit the code.'],
    chapters: [
      {
        chapterId: 'chapter-1',
        focus: 'Change the sum.',
        objectives: ['Predict 4.', 'Edit 2 to 3.'],
        question: 'Edit the code so it prints 5:\n```ruby\nputs 2 + 2\n```',
        answer: 'Change it to:\n```ruby\nputs 2 + 3\n```\nIt prints 5.'
      }
    ],
    nextSteps: ['Try chapter 2.']
  });
  const guide = parseAgentGuide(book, answer, { model: 'free-test' });
  assert.equal(guide.source, 'agent');
  assert.match(guide.chapters[0].question, /puts 2 \+ 2/);
  assert.match(guide.chapters[0].answer, /puts 2 \+ 3/);
});

test('invalid agent output is rejected instead of becoming an empty guide', () => {
  assert.throws(() => parseAgentGuide(book, 'I cannot help with that.'), /did not return JSON/);
  assert.throws(() => parseAgentGuide(book, '{"chapters": []}'), /no guide content|overview/);
});

test('guide evidence keeps chapter ids and stays within the ambient context budget', () => {
  const evidence = buildGuideEvidence(book);
  assert.match(evidence, /chapter-1/);
  assert.match(evidence, /Listing 1.1/);
  assert.match(evidence, /Print the value of name/);
  assert.ok(evidence.length <= 18000);
});
