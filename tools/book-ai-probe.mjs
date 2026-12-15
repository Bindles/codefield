// Live probe of the keyless free public guide model.
//
// This is not part of the default checks: it sends one real request with the
// real guide prompt and a small two-chapter book through the keyless free
// public AI rotation, then reports the route, time, size and the parsed guide.
// Run it by hand when you want fresh evidence for the free guide path.
//
// Run: node tools/book-ai-probe.mjs
// Evidence: .cache/qa/book-ai-live.json

import {mkdir, writeFile} from 'node:fs/promises';
import {buildAgentGuide, buildGuideEvidence} from '../app/book-agent.js';
import {GUIDE_SYSTEM_PROMPT} from '../app/book-guide-ai.js';
import {FREE_ONLINE_MODEL} from '../app/free-ai.js';
import {askFree, resetFreeRoutes} from '../app/free-ai-rotate.js';

const book = {
  title: 'A Small Ruby Book',
  authors: ['Codefield probe'],
  language: 'ruby',
  chapters: [
    {
      id: 'chapter-1',
      number: 1,
      title: 'First Steps',
      sections: [
        {type: 'prose', title: 'note', text: 'A program is a list of instructions. Ruby runs them from top to bottom.'},
        {type: 'code', language: 'ruby', runnable: true, caption: 'printing a sum', code: 'puts 2 + 2'}
      ]
    },
    {
      id: 'chapter-2',
      number: 2,
      title: 'Names and Values',
      sections: [
        {type: 'prose', title: 'note', text: 'A variable is a name for a value.'},
        {type: 'code', language: 'ruby', runnable: true, caption: 'using a name', code: 'name = "Ada"\nputs name'}
      ]
    }
  ]
};

const startedAt = Date.now();
let answer = '';
let usedModel = FREE_ONLINE_MODEL;
let usedRoute = '';
let batches = 0;
try {
  resetFreeRoutes();
  const guide = await buildAgentGuide(book, async messages => {
    const reply = await askFree(messages, {timeoutMs: 45000, totalMs: 95000});
    answer += (answer ? '\n\n' : '') + reply.text;
    batches += 1;
    usedModel = reply.model;
    usedRoute = `${reply.route?.label || ''} · ${reply.route?.id || ''}`.trim();
    return {text: reply.text, model: reply.model};
  }, {batchSize: 3});
  const ms = Date.now() - startedAt;
  const evidence = buildGuideEvidence(book);
  const result = {
    checkedAt: new Date().toISOString(),
    model: usedModel,
    route: usedRoute,
    ms,
    chars: answer.length,
    batches,
    evidenceChars: evidence.length,
    overview: guide.overview,
    promise: guide.promise,
    goals: guide.goals.length,
    chapters: guide.chapters.map(entry => ({
      chapterId: entry.chapterId,
      focus: entry.focus,
      question: entry.question,
      answer: entry.answer
    })),
    nextSteps: guide.nextSteps.length
  };
  await mkdir('.cache/qa', {recursive: true});
  await writeFile('.cache/qa/book-ai-live.json', JSON.stringify(result, null, 2) + '\n');
  console.log(JSON.stringify(result, null, 2));
  if (guide.chapters.length !== 2 || guide.goals.length < 1 || !result.overview) {
    throw new Error('The parsed guide is incomplete.');
  }
  console.log(`Live probe OK: ${ms} ms, ${answer.length} characters, ${guide.chapters.length} chapters.`);
  console.log('Evidence: .cache/qa/book-ai-live.json');
} catch (error) {
  const failure = {
    checkedAt: new Date().toISOString(),
    model: usedModel,
    ms: Date.now() - startedAt,
    error: error?.message || String(error),
    raw: answer.slice(0, 4000)
  };
  await mkdir('.cache/qa', {recursive: true});
  await writeFile('.cache/qa/book-ai-live.json', JSON.stringify(failure, null, 2) + '\n');
  console.error('Live probe failed:', failure.error);
  if (answer) console.error('Raw reply:', answer.slice(0, 600).replace(/\s+/g, ' '));
  console.error('The free public services are best-effort and rotate automatically. Retry later.');
  console.error('Evidence: .cache/qa/book-ai-live.json');
  process.exitCode = 1;
}
