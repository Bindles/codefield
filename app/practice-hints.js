// Graduated practice hints (LC05).
//
// Ten built-in field problems get three idea-first hints. Level 1 names the
// idea, level 2 names the invariant or edge case, and level 3 outlines steps
// without replacing the learner's code. Other problems fall back to their
// published hints so every problem can still reveal one hint at a time.
// Coach 2.0's four-level Hint Ladder lives in app/hint-ladder.js; `hintLadder()`
// adapts a problem's graduated hints without changing the LC05 output.

import {buildHintLadder} from './hint-ladder.js';

const FIELD_HINT_SLUGS = Object.freeze([
  'reserve-floor',
  'lost-altitude',
  'silent-circuits',
  'longest-truce',
  'radio-diversity',
  'echo-distance',
  'mirror-dust',
  'skyline-blocks',
  'twin-freight',
  'merge-kilns'
]);

const HINTS = {
  'reserve-floor': [
    {title: 'Idea', text: 'Follow the running balance from the start. One reserve must cover the deepest dip.'},
    {title: 'Invariant', text: 'Raising the starting reserve shifts every later balance by the same amount. The lowest balance decides the reserve.'},
    {title: 'Steps', text: 'Keep a running balance and the lowest balance seen. Add each change, update the lowest value, then return the amount needed to lift that low point to zero.'}
  ],
  'lost-altitude': [
    {title: 'Idea', text: 'A descent needs an earlier high point and a later low point. Remember the highest height reached so far.'},
    {title: 'Invariant', text: 'For the current height, only the highest earlier height can produce the largest drop ending here.'},
    {title: 'Steps', text: 'Update the highest height when the current height is larger. Otherwise measure the drop from that height and keep the largest drop.'}
  ],
  'silent-circuits': [
    {title: 'Idea', text: 'A stretch sums to zero when the running balance is the same at both ends.'},
    {title: 'Invariant', text: 'If a prefix balance has appeared k times before, a new equal balance completes k zero-sum stretches.'},
    {title: 'Steps', text: 'Count the starting balance once. For each change, add it to the balance, add the old count for that balance to the answer, then increase its count.'}
  ],
  'longest-truce': [
    {title: 'Idea', text: 'Replace each event with its sign: positive, negative, or neutral. Compare running scores instead of raw values.'},
    {title: 'Invariant', text: 'Equal running scores bracket a stretch with equal positives and negatives. The earliest matching index gives the longest span.'},
    {title: 'Steps', text: 'Store the first index for each running score. When a score repeats, measure the distance from its first index and keep the largest distance.'}
  ],
  'radio-diversity': [
    {title: 'Idea', text: 'Keep a moving window that never contains more than two distinct station IDs.'},
    {title: 'Invariant', text: 'When a third station enters, move the left edge until one of the older stations has no copies left in the window.'},
    {title: 'Steps', text: 'Grow the right edge and count stations. While more than two station IDs remain, decrease the leftmost station and advance the left edge. Record the widest window.'}
  ],
  'echo-distance': [
    {title: 'Idea', text: 'The shortest gap between equal samples is between neighboring positions of the same value.'},
    {title: 'Invariant', text: 'Comparing with the most recent position finds the shortest gap that ends at the current sample.'},
    {title: 'Steps', text: 'Remember the last index of each sample. When a sample repeats, measure the distance from its last index, keep the smallest gap, then replace the remembered index.'}
  ],
  'mirror-dust': [
    {title: 'Idea', text: 'Equal neighbors cancel. Keep the survivors in a stack so an older neighbor becomes reachable after a cancellation.'},
    {title: 'Invariant', text: 'After scanning a prefix, the stack holds exactly the samples that have not cancelled, in their original order.'},
    {title: 'Steps', text: 'Compare the next sample with the stack top. Pop when they are equal; otherwise push the sample. The final stack size is the answer.'}
  ],
  'skyline-blocks': [
    {title: 'Idea', text: 'Count where each new skyline level begins as the height changes.'},
    {title: 'Invariant', text: 'A lower height closes every level above it. A height equal to the current top does not start a new block.'},
    {title: 'Steps', text: 'Keep a stack of rising levels. Remove levels taller than the next height. When the next positive height differs from the new top, push it and add one.'}
  ],
  'twin-freight': [
    {title: 'Idea', text: 'Binary search the smallest load capacity that can carry every package in two trips.'},
    {title: 'Invariant', text: 'If one capacity works, every larger capacity also works. A capacity must be at least the heaviest package.'},
    {title: 'Steps', text: 'Choose a candidate capacity. Fill trips in order without exceeding it. If two trips are not enough, raise the lower bound; otherwise lower the upper bound.'}
  ],
  'merge-kilns': [
    {title: 'Idea', text: 'The last merge splits an interval into two smaller intervals. Plan that final split first.'},
    {title: 'Invariant', text: 'An interval costs its total weight plus the best cost of every way to split it. A single batch costs zero to merge.'},
    {title: 'Steps', text: 'Fill intervals from short to long. Try every split point and keep the smallest pair of subinterval costs. Add the interval total to that minimum.'}
  ]
};

export const HINTED_PROBLEMS = Object.freeze(
  Object.fromEntries(FIELD_HINT_SLUGS.map(slug => [
    slug,
    Object.freeze(HINTS[slug].map((hint, index) => Object.freeze({level: index + 1, ...hint})))
  ]))
);

function cleanSlug(problem) {
  const raw = typeof problem === 'string'
    ? problem
    : problem?.slug || problem?.id || '';
  return String(raw || '').trim().toLowerCase().replace(/^cf-/, '');
}

/**
 * Return up to three graduated hints for a problem. Covered field problems
 * always return exactly three. Other problems keep their published hints.
 */
export function graduatedHints(problem) {
  const slug = cleanSlug(problem);
  const entry = HINTED_PROBLEMS[slug];
  if (entry) {
    return entry.map((hint, index) => ({
      level: index + 1,
      title: hint.title,
      text: hint.text
    }));
  }
  const published = Array.isArray(problem?.hints)
    ? problem.hints
    : Array.isArray(problem?.guide?.hints)
      ? problem.guide.hints
      : [];
  const titles = ['Idea', 'Check', 'Next step'];
  return published
    .map(text => String(text ?? '').trim())
    .filter(Boolean)
    .slice(0, 3)
    .map((text, index) => ({level: index + 1, title: titles[index], text}));
}

/**
 * Bound the revealed hint count and return the visible hints plus the index
 * of the next hint (null when every hint is visible).
 */
export function hintState(problem, revealed = 0) {
  const hints = graduatedHints(problem);
  const numeric = Number.isFinite(Number(revealed)) ? Math.trunc(Number(revealed)) : 0;
  const count = Math.max(0, Math.min(hints.length, numeric));
  return {
    hints,
    visible: hints.slice(0, count),
    revealed: count,
    nextIndex: count < hints.length ? count : null,
    remaining: hints.length - count,
    complete: hints.length > 0 && count >= hints.length
  };
}

/**
 * Build the Coach 2.0 four-level ladder for a problem without changing the
 * LC05 `graduatedHints` / `hintState` API. The prompt, evidence pointer, and
 * solution are supplied by the caller that owns the attempt context.
 */
export function hintLadder(problem, {prompt = '', evidence = {}, solution = '', solutionAvailable = false} = {}) {
  const statement = prompt || problem?.statement || problem?.title || cleanSlug(problem) || 'Solve the problem.';
  return buildHintLadder({
    prompt: statement,
    // Drop the legacy 1..3 index so the prompt supplies Clarify and the
    // existing title/text pairs map to Point and Plan without losing hints.
    hints: graduatedHints(problem).map(hint => ({title: hint.title, text: hint.text})),
    evidence,
    solution: solution || problem?.solution || '',
    solutionAvailable: Boolean(solutionAvailable || problem?.solution)
  });
}
