// Authoring helpers for The Boot.dev Path lesson tracks.
// Each lesson is one "deep dive": a rule, a runnable example, a trap, a
// quiz, one retrieval prompt, a graded problem, and a tested checkpoint.
// The Content SDK owns validation; these helpers only keep the files short.

export const p = text => ({ type: 'prose', text });

export const py = (source, caption = '', options = {}) => ({
  type: 'code',
  language: 'python',
  code: source,
  caption,
  ...options
});

export const bash = (source, caption = '', label = 'Shell') => ({
  type: 'code',
  language: 'bash',
  code: source,
  caption,
  label,
  runnable: true
});

// Read-only code: sample output, conflict markers, a traceback, or a note.
export const textCode = (language, source, caption = '', label = '') => ({
  type: 'code',
  language,
  code: source,
  caption,
  runnable: false,
  ...(label ? { label } : {})
});

export const go = (source, caption = '', options = {}) => ({
  type: 'code',
  language: 'go',
  code: source,
  caption,
  runnable: true,
  ...options
});

export const sql = (source, caption = '', label = 'SQL', options = {}) => ({
  type: 'code',
  language: 'sql',
  code: source,
  caption,
  ...(label ? { label } : {}),
  runnable: true,
  ...options
});

export const note = (title, text, tone = 'tip', options = {}) => ({ type: 'callout', title, text, tone, ...options });

export const deepDive = {
  rule: (title, text) => note(`Rule · ${title}`, text, 'tip'),
  trap: (title, text) => note(`Trap · ${title}`, text, 'warn'),
  see: (title, text) => note(`How to see it · ${title}`, text, 'note')
};

const quizHash = text => {
  let hash = 2166136261;
  for (let index = 0; index < text.length; index += 1) {
    hash = Math.imul(hash ^ text.charCodeAt(index), 16777619);
  }
  return hash >>> 0;
};

/**
 * Rotate the authored options so the correct answer is not always first.
 * The explanation and option text stay intact.
 */
export const quiz = (question, options, answer, explain) => {
  const shift = options.length ? quizHash(question + '|' + options.join('|')) % options.length : 0;
  const rotated = options.map((_, index) => options[(index + shift) % options.length]);
  return {
    type: 'quiz',
    question,
    options: rotated,
    answer: (answer - shift + options.length) % options.length,
    explain
  };
};

export const retrieval = (prompt, answer, hint = 'Say the rule in one sentence, then trace one tiny example by hand before you reveal the answer.') => ({
  type: 'retrieval',
  prompt,
  answer,
  hint
});

export const drill = (steps, title = 'Practice ladder') => ({
  type: 'callout',
  tone: 'note',
  title,
  html: '<ol>' + steps.map(step => `<li>${String(step).replace(/[&<>]/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[character]).replace(/`([^`]+)`/g, '<code>$1</code>')}</li>`).join('') + '</ol>'
});

export const mission = (steps, title = 'Study plan') => ({
  type: 'callout',
  tone: 'note',
  title,
  html: '<ol>' + steps.map(step => `<li>${String(step).replace(/[&<>]/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[character])}</li>`).join('') + '</ol>'
});

/** A step in the 2.0 lesson loop: read, predict, trace, debug, explain, build, quiz. */
export const step = (type, title, prompt, id = '') => ({ id: id || type, type, title, prompt, required: true });

/**
 * Assemble one deep-dive lesson. `body` carries the lesson-specific
 * explanation and code; the closing apparatus makes every lesson practise in
 * the same order: rule, trap, how to see it, retrieval, ladder, plan.
 */
export function dive({
  id,
  number,
  title,
  summary,
  language = 'python',
  level = 'beginner',
  minutes = 30,
  tags = [],
  objectives,
  body,
  rule,
  trap,
  see,
  recall,
  ladder,
  plan,
  steps = [],
  checkpoint: finalCheckpoint,
  problem
}) {
  const label = number === undefined ? title : `Lesson ${String(number).padStart(2, '0')} · ${title}`;
  return {
    id,
    title: label,
    summary,
    level,
    minutes,
    language,
    tags,
    objectives,
    sections: [
      ...body,
      deepDive.rule(rule.title, rule.text),
      deepDive.trap(trap.title, trap.text),
      deepDive.see(see.title, see.text),
      ...(recall || []).map(item => retrieval(item.prompt, item.answer, item.hint)),
      drill(ladder),
      mission(plan)
    ],
    checkpoint: finalCheckpoint,
    problem,
    steps
  };
}
