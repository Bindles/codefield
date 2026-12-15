// Book Studio guide score.
//
// Measures the three guide builders on the same six-chapter book:
//   1. no agent (local guide)
//   2. fallback Codefield agent (keyless free rotation, live)
//   3. Gemini key (live when GEMINI_API_KEY is set, otherwise a stubbed reply)
//
// The score is 100 points: overview 10, promise 10, goals 10, chapter coverage
// 20, focus 10, objectives 10, question 10, answer 10, next steps 10.
// It is a completeness gate (structure and coverage), not a prose quality
// review. The evidence records `agentChapters`: how many chapters the model
// supplied rather than the local fallback.
// The tool fails below 95 on any measured path.
//
// Run: node tools/book-guide-score.mjs
// Optional: GEMINI_API_KEY=... GEMINI_MODEL=... node tools/book-guide-score.mjs
// Evidence: .cache/qa/book-guide-score.json

import {mkdir, writeFile} from 'node:fs/promises';
import {buildAgentGuide, localGuideForBook} from '../app/book-agent.js';
import {askFree, resetFreeRoutes} from '../app/free-ai-rotate.js';

const book = {
  title: 'A Six Chapter Ruby Book',
  authors: ['Codefield score'],
  language: 'ruby',
  chapters: Array.from({length: 6}, (_, index) => ({
    id: `chapter-${index + 1}`,
    number: index + 1,
    title: `Chapter ${index + 1}: ${['Values', 'Names', 'Branches', 'Loops', 'Methods', 'Collections'][index]}`,
    sections: [
      {
        type: 'prose',
        title: 'note',
        text: `Chapter ${index + 1} explains ${['values and types', 'variables and assignment', 'conditions and branching', 'loops and repetition', 'methods and reuse', 'arrays and hashes'][index]} with a short example.`
      },
      {
        type: 'code',
        language: 'ruby',
        runnable: true,
        caption: `example ${index + 1}`,
        code: [
          'puts 1 + 1',
          'name = "Ada"\nputs name',
          'if 2 > 1\n  puts "yes"\nend',
          '3.times { puts "hi" }',
          'def add(a, b)\n  a + b\nend\nputs add(2, 3)',
          'words = ["a", "b"]\nputs words.length'
        ][index]
      }
    ]
  }))
};

function scoreGuide(guide) {
  const chapters = book.chapters;
  const entries = new Map((guide?.chapters || []).map(entry => [entry.chapterId, entry]));
  const present = chapters.filter(chapter => entries.has(chapter.id));
  const fraction = values => chapters.length ? values.filter(Boolean).length / chapters.length : 0;
  const parts = {
    overview: guide?.overview && guide.overview.length >= 40 ? 10 : 0,
    promise: guide?.promise && guide.promise.length >= 30 ? 10 : 0,
    goals: (guide?.goals || []).length >= 3 ? 10 : 0,
    coverage: Math.round(20 * (chapters.length ? present.length / chapters.length : 0)),
    focus: Math.round(10 * fraction(present.map(chapter => (entries.get(chapter.id)?.focus || '').length >= 20))),
    objectives: Math.round(10 * fraction(present.map(chapter => (entries.get(chapter.id)?.objectives || []).length >= 2))),
    question: Math.round(10 * fraction(present.map(chapter => (entries.get(chapter.id)?.question || '').length >= 20))),
    answer: Math.round(10 * fraction(present.map(chapter => (entries.get(chapter.id)?.answer || '').length >= 40))),
    nextSteps: (guide?.nextSteps || []).length >= 2 ? 10 : 0
  };
  return {total: Object.values(parts).reduce((sum, value) => sum + value, 0), parts};
}

const results = [];

function record(path, guide, detail) {
  const scored = scoreGuide(guide);
  results.push({
    path,
    score: scored.total,
    parts: scored.parts,
    agentChapters: Number(guide?.agentChapters) || 0,
    detail
  });
}

// 1. No agent: the deterministic local guide.
record('no agent (local)', localGuideForBook(book), 'deterministic local guide');

// 2. Fallback Codefield agent: the keyless free rotation, live.
resetFreeRoutes();
try {
  const started = Date.now();
  const guide = await buildAgentGuide(book, async messages => {
    const result = await askFree(messages, {timeoutMs: 25000, totalMs: 90000});
    return {text: result.text, model: result.model};
  }, {batchSize: 3});
  record(
    'fallback Codefield agent (free rotation)',
    guide,
    `${guide.model || 'free'} · ${Math.ceil(book.chapters.length / 3)} batches · ${Number(guide.agentChapters) || 0}/${book.chapters.length} model chapters · ${Date.now() - started} ms`
  );
} catch (error) {
  results.push({
    path: 'fallback Codefield agent (free rotation)',
    score: 0,
    detail: error?.message || String(error)
  });
}

// 3. Gemini key: live when a key is present, otherwise a stubbed reply that
// exercises the same parser and merge path. The stub is labeled.
const geminiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '';
if (geminiKey) {
  try {
    const {askModel} = await import('../app/ai-client.js');
    const started = Date.now();
    const guide = await buildAgentGuide(book, async messages => {
      const answer = await askModel({
        provider: 'gemini',
        key: geminiKey,
        model: process.env.GEMINI_MODEL || '',
        signal: AbortSignal.timeout(60000),
        maxOutputTokens: 8192,
        messages
      });
      return {text: answer, model: 'Gemini'};
    }, {batchSize: 3, model: 'Gemini'});
    record(
      'Gemini key (live)',
      guide,
      `Gemini · ${Math.ceil(book.chapters.length / 3)} batches · ${Number(guide.agentChapters) || 0}/${book.chapters.length} model chapters · ${Date.now() - started} ms`
    );
  } catch (error) {
    results.push({
      path: 'Gemini key (live)',
      score: 0,
      detail: error?.message || String(error)
    });
  }
} else {
  results.push({
    path: 'Gemini key',
    score: null,
    agentChapters: 0,
    detail: 'not measured: set GEMINI_API_KEY or GOOGLE_API_KEY for a live call'
  });
}

const failed = results.filter(result => typeof result.score === 'number' && result.score < 95);
const unmeasured = results.filter(result => result.score === null);
const evidence = {
  checkedAt: new Date().toISOString(),
  book: {title: book.title, chapters: book.chapters.length},
  threshold: 95,
  results,
  failed: failed.length,
  unmeasured: unmeasured.length
};
await mkdir('.cache/qa', {recursive: true});
await writeFile('.cache/qa/book-guide-score.json', JSON.stringify(evidence, null, 2) + '\n');

console.log('Score: guide completeness (structure and coverage), not prose quality.');
for (const result of results) {
  const score = typeof result.score === 'number' ? `${String(result.score).padStart(3)}/100` : '  N/A  ';
  console.log(`${score}  ${result.path}  · ${result.detail}`);
}
const summary = failed.length
  ? `${failed.length} path(s) below the threshold.`
  : 'Measured paths pass.';
const missing = unmeasured.length
  ? ` Not measured: ${unmeasured.map(result => result.path).join(', ')} (no key).`
  : '';
console.log(`Threshold: 95/100. ${summary}${missing}`);
console.log('Evidence: .cache/qa/book-guide-score.json');
if (failed.length) process.exitCode = 1;
