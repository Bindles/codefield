// Independent practice challenges that bridge a Learn lesson to Practice (FLOW09).
//
// These are small, original Codefield challenges kept separate from the 27
// `originalProblems` so that catalog counts and the Original challenges page
// do not change. Each one is a normal ProblemSet entry and resolves through
// the same judge, starter, hints and draft persistence as other Practice
// problems.

import {defineProblemSet} from './problem-sdk.js';

export const independentChallenges = defineProblemSet([
  {
    id: 'cf-receipt-line',
    title: 'Receipt Line',
    statement: 'Given an item name, a unit price and a count, return one receipt line in the form "item x count = total", where total is the unit price multiplied by the count. Keep the item text and the numbers as values, not as one glued string.',
    difficulty: 'Easy',
    language: 'javascript',
    tags: ['Values', 'Strings', 'Numbers'],
    functionName: 'receiptLine',
    params: [
      {name: 'item', type: 'string'},
      {name: 'price', type: 'integer'},
      {name: 'count', type: 'integer'}
    ],
    returns: {type: 'string'},
    examples: [
      {input: "item = 'tea', price = 120, count = 3", output: "'tea x 3 = 360'"},
      {input: "item = 'pen', price = 15, count = 4", output: "'pen x 4 = 60'"}
    ],
    tests: [
      {args: ['tea', 120, 3], expected: 'tea x 3 = 360'},
      {args: ['pen', 15, 4], expected: 'pen x 4 = 60'},
      {args: ['bag', 250, 1], expected: 'bag x 1 = 250'},
      {args: ['mint', 0, 7], expected: 'mint x 7 = 0'},
      {args: ['green tea', 80, 2], expected: 'green tea x 2 = 160'}
    ],
    starter: `function receiptLine(item, price, count) {
  // Return: item x count = total
  // Use a template literal so the numbers become text inside the line.
  return '';
}`,
    hints: [
      'Return one string. The item goes first, then " x ", then the count, then " = ", then the total.',
      'The total is price * count. Do not add price and count together.',
      'Use backticks: \\`\\${item} x \\${count} = \\${price * count}\\`.',
    ],
    solution: `function receiptLine(item, price, count) {
  return \`\${item} x \${count} = \${price * count}\`;
}`
  }
]);

export function independentChallengeFor(slug = '') {
  const key = String(slug || '').trim();
  if (!key) return null;
  return independentChallenges.find(problem => problem.id === key) || null;
}

/** Catalog-list shape for the Practice browser and filters. */
export function independentQuestions() {
  return independentChallenges.map(problem => ({
    id: problem.id,
    slug: problem.id,
    title: problem.title,
    number: null,
    difficulty: problem.difficulty,
    acceptance: null,
    tags: (problem.tags || []).map(name => ({name, slug: name.toLowerCase().replace(/\s+/g, '-')})),
    paidOnly: false,
    language: problem.language || 'javascript',
    source: 'independent'
  }));
}
