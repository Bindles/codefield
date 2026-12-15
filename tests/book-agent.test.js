import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildAgentGuide,
  buildGuideEvidence,
  guideBatches,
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

test('a long book is built in batches and merged into one complete guide', async () => {
  const longBook = {
    ...book,
    chapters: Array.from({ length: 6 }, (_, index) => ({
      ...book.chapters[0],
      id: `chapter-${index + 1}`,
      number: index + 1,
      title: `Chapter ${index + 1}`
    }))
  };
  const batches = guideBatches(longBook, 3);
  assert.equal(batches.length, 2);
  assert.equal(batches[0].length, 3);
  const calls = [];
  const guide = await buildAgentGuide(longBook, async (messages, subBook) => {
    calls.push(subBook.chapters.map(chapter => chapter.id));
    const local = localGuideForBook(subBook);
    return {
      text: JSON.stringify({
        overview: `Overview ${calls.length}`,
        promise: 'You can finish this path.',
        goals: ['Read the code.', 'Change one value.', 'Test the result.'],
        chapters: local.chapters,
        nextSteps: ['Start with chapter 1.', 'Then try chapter 2.']
      }),
      model: 'batch-model'
    };
  }, { batchSize: 3 });
  assert.equal(calls.length, 2);
  assert.equal(guide.chapters.length, 6);
  assert.equal(guide.model, 'batch-model');
  assert.equal(guide.source, 'agent');
  assert.ok(guide.goals.length >= 3);
  assert.ok(guide.nextSteps.length >= 2);
});

test('a failed batch keeps the successful batch and fills only that batch locally', async () => {
  const longBook = {
    ...book,
    chapters: Array.from({ length: 6 }, (_, index) => ({
      ...book.chapters[0],
      id: `chapter-${index + 1}`,
      number: index + 1,
      title: `Chapter ${index + 1}`
    }))
  };
  let calls = 0;
  const guide = await buildAgentGuide(longBook, async (messages, subBook) => {
    calls += 1;
    if (calls === 2) throw new Error('batch 2 failed');
    const local = localGuideForBook(subBook);
    return {
      text: JSON.stringify({
        overview: 'The first half of the path.',
        promise: 'You can finish this path.',
        goals: ['Read the code.', 'Change one value.', 'Test the result.'],
        chapters: local.chapters,
        nextSteps: ['Start with chapter 1.', 'Then try chapter 2.']
      }),
      model: 'batch-model'
    };
  }, { batchSize: 3 });
  assert.equal(guide.source, 'agent');
  assert.equal(guide.partial, true);
  assert.equal(guide.failedBatches, 1);
  assert.equal(guide.agentChapters, 3);
  assert.equal(guide.chapters.length, 6);
  assert.equal(guide.chapters.filter(chapter => chapter.fromModel).length, 3);
});

test('an overview-only answer is labeled local, not an agent guide', () => {
  const guide = parseAgentGuide(book, JSON.stringify({
    overview: 'A guide for the book.',
    promise: 'You can finish it.',
    goals: ['Read the code.', 'Change one value.', 'Test the result.']
  }));
  assert.equal(guide.source, 'local');
  assert.equal(guide.agentChapters, 0);
  assert.equal(guide.chapters.every(chapter => chapter.fromModel === false), true);
});

test('a cut agent answer keeps its complete chapters and fills the rest locally', () => {
  const threeChapterBook = {
    ...book,
    chapters: [
      ...book.chapters,
      { id: 'chapter-3', number: 3, title: 'Loops', sections: [{ type: 'prose', title: 'note', text: 'A loop repeats work.' }] }
    ]
  };
  const full = JSON.stringify({
    overview: 'A cut guide still helps.',
    promise: 'You can finish the path.',
    goals: ['Read the code.', 'Change one value.', 'Test the result.'],
    chapters: [
      { chapterId: 'chapter-1', focus: 'Read the first output.', objectives: ['Predict 4.', 'Change 2 to 3.'], question: 'What does it print?', answer: '4' },
      { chapterId: 'chapter-2', focus: 'Print a name.', objectives: ['Use puts.', 'Change the name.'], question: 'What prints?', answer: 'Ada' },
      { chapterId: 'chapter-3', focus: 'Repeat work with a loop.', objectives: ['Run three times.', 'Change the count.'], question: 'How many lines print?', answer: 'Three lines print because the loop runs three times.' }
    ],
    nextSteps: ['Start with chapter 1.']
  });
  const cut = full.slice(0, full.indexOf('"chapterId":"chapter-3"') + 40);
  const guide = parseAgentGuide(threeChapterBook, cut, { model: 'cut-model' });
  assert.equal(guide.source, 'agent');
  assert.equal(guide.chapters.length, 3);
  assert.equal(guide.chapters[2].chapterId, 'chapter-3');
  assert.ok(guide.chapters[2].focus);
});

test('guide evidence keeps chapter ids and stays within the ambient context budget', () => {
  const evidence = buildGuideEvidence(book);
  assert.match(evidence, /chapter-1/);
  assert.match(evidence, /Listing 1.1/);
  assert.match(evidence, /Print the value of name/);
  assert.ok(evidence.length <= 18000);
});
