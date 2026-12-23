// R04 — language and content truth audit.
//
// Derive coverage from the real content modules, capability registry, starter
// generators, and JavaScript harness. Run:
//   node tools/language-content-check.mjs
// Update the generated section of docs/language-parity.md:
//   node tools/language-content-check.mjs --write
// Evidence: .cache/qa/language-content.json
//
// JavaScript examples, checkpoints, and the JavaScript problem bank run in
// Node. Other languages are checked for real starter generation, solution
// presence, C entry points, and U02 status agreement. This tool does not claim
// to compile or run non-JavaScript examples unless their own tests do so.

import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {dirname, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {curriculum} from '../app/curriculum.js';
import {lessonSolutions} from '../app/lesson-solutions.js';
import {cLessonSolutions} from '../app/lesson-c-solutions.js';
import {cppLessonSolutions} from '../app/lesson-cpp-solutions.js';
import {csharpLessonSolutions} from '../app/lesson-csharp-solutions.js';
import {goLessonSolutions} from '../app/lesson-go-solutions.js';
import {javaLessonSolutions} from '../app/lesson-java-solutions.js';
import {rustLessonSolutions} from '../app/lesson-rust-solutions.js';
import {bundledContent} from '../app/content/index.js';
import {problems as javascriptProblems} from '../app/problems.js';
import {problemStarter} from '../app/problem-starter.js';
import {compareValues} from '../app/judge.js';
import {
  CAPABILITY_LANGUAGES,
  capabilityFor
} from '../app/capability-registry.js';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = '.cache/qa/language-content.json';
const DOC = 'docs/language-parity.md';
const START = '<!-- language-content:start -->';
const END = '<!-- language-content:end -->';
const CORE_TOPICS_EXPECTED = 17;

const TRANSLATED_SOLUTIONS = {
  ruby: Object.fromEntries(
    Object.entries(lessonSolutions).map(([topic, set]) => [topic, set?.ruby || ''])
  ),
  python: Object.fromEntries(
    Object.entries(lessonSolutions).map(([topic, set]) => [topic, set?.python || ''])
  ),
  c: cLessonSolutions,
  cpp: cppLessonSolutions,
  csharp: csharpLessonSolutions,
  go: goLessonSolutions,
  java: javaLessonSolutions,
  rust: rustLessonSolutions
};

const STARTER_PLANS = Object.freeze({
  primitive: {
    functionName: 'doubleIt',
    params: [{name: 'n', type: 'integer'}],
    returns: {type: 'integer'}
  },
  text: {
    functionName: 'greet',
    params: [{name: 'name', type: 'string'}],
    returns: {type: 'string'}
  },
  array: {
    functionName: 'runningSum',
    params: [{name: 'nums', type: 'integer[]'}],
    returns: {type: 'integer[]'}
  },
  boolean: {
    functionName: 'isEven',
    params: [{name: 'n', type: 'integer'}],
    returns: {type: 'boolean'}
  }
});

function nonEmpty(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function planFor(problem) {
  return {
    functionName: problem.functionName,
    params: problem.params || [],
    returns: problem.returns || {type: ''},
    tests: problem.tests || []
  };
}

export function runJavaScript(code) {
  const output = [];
  const original = console.log;
  console.log = (...args) => output.push(args.map(value =>
    typeof value === 'string' ? value : JSON.stringify(value)
  ).join(' '));
  try {
    new Function(String(code))();
    return {ok: true, output: output.join('\n')};
  } catch (error) {
    return {ok: false, output: output.join('\n'), error: String(error?.message || error)};
  } finally {
    console.log = original;
  }
}

function matchesExpect(expect, output) {
  if (!expect) return false;
  if (expect.kind === 'output') return String(output).trim() === String(expect.value ?? '').trim();
  if (expect.kind === 'contains') return (expect.values || []).every(value => String(output).includes(value));
  if (expect.kind === 'regex') return new RegExp(expect.pattern, expect.flags || '').test(output);
  return true;
}

function executeCoreJavascript(lessons) {
  const checkpointResults = [];
  const codeResults = [];
  for (const lesson of lessons) {
    const solution = lesson.checkpoint?.solution;
    if (nonEmpty(solution)) {
      const result = runJavaScript(solution);
      const passed = result.ok && matchesExpect(lesson.checkpoint.expect, result.output);
      checkpointResults.push({
        id: lesson.id,
        ok: passed,
        ...(passed ? {} : {error: result.error || `expected ${JSON.stringify(lesson.checkpoint.expect)}, got ${JSON.stringify(result.output)}`})
      });
    }
    for (const [index, section] of (lesson.sections || []).entries()) {
      if (section.type !== 'code') continue;
      const result = runJavaScript(section.code);
      codeResults.push({
        id: lesson.id,
        section: index,
        ok: result.ok,
        ...(result.ok ? {} : {error: result.error})
      });
    }
  }
  return {
    checkpoints: {
      total: lessons.filter(lesson => nonEmpty(lesson.checkpoint?.solution)).length,
      passed: checkpointResults.filter(item => item.ok).length,
      failures: checkpointResults.filter(item => !item.ok)
    },
    codeExamples: {
      total: codeResults.length,
      passed: codeResults.filter(item => item.ok).length,
      failures: codeResults.filter(item => !item.ok)
    }
  };
}

function executeJavascriptProblemBank(problems) {
  const failures = [];
  let cases = 0;
  let passedCases = 0;
  for (const problem of problems) {
    let callable;
    try {
      callable = new Function(
        `${problem.solution}\n; return typeof ${problem.functionName} === 'function' ? ${problem.functionName} : undefined;`
      )();
      if (typeof callable !== 'function') throw new Error('solution did not define ' + problem.functionName);
    } catch (error) {
      failures.push({id: problem.id, error: error.message});
      continue;
    }
    for (const [index, test] of (problem.tests || []).entries()) {
      cases += 1;
      try {
        const actual = callable(...structuredClone(test.args || []));
        if (compareValues(actual, test.expected, problem.returns?.type)) passedCases += 1;
        else failures.push({id: problem.id, case: index + 1, expected: test.expected, actual});
      } catch (error) {
        failures.push({id: problem.id, case: index + 1, error: error.message});
      }
    }
  }
  return {
    total: problems.length,
    cases,
    passedCases,
    failures
  };
}

function countByLanguage(items, languageOf) {
  const counts = {};
  for (const item of items) {
    const language = languageOf(item);
    counts[language] = (counts[language] || 0) + 1;
  }
  return counts;
}

function sortObject(object) {
  return Object.fromEntries(Object.entries(object).sort(([a], [b]) => a.localeCompare(b)));
}

function tutorialLanguage(tutorial) {
  return tutorial.checkpoint?.language || tutorial.language || '';
}

export async function loadFacts(root = ROOT) {
  const lessons = curriculum.lessons || [];
  const coreTopics = lessons.map(lesson => lesson.id).sort();
  const offered = CAPABILITY_LANGUAGES.map(({id, label}) => ({id, label}));
  const offeredIds = offered.map(item => item.id);

  const solutionTopics = {};
  const missingSolutions = {};
  const extraSolutions = {};
  for (const [language, set] of Object.entries(TRANSLATED_SOLUTIONS)) {
    const topics = Object.keys(set || {}).filter(topic => nonEmpty(set[topic])).sort();
    solutionTopics[language] = topics;
    missingSolutions[language] = coreTopics.filter(topic => !topics.includes(topic));
    extraSolutions[language] = topics.filter(topic => !coreTopics.includes(topic));
  }
  const allSolutionTopics = {
    javascript: lessons.filter(lesson => nonEmpty(lesson.checkpoint?.solution)).map(lesson => lesson.id).sort(),
    ...solutionTopics
  };
  for (const language of offeredIds) {
    if (!Object.hasOwn(allSolutionTopics, language)) allSolutionTopics[language] = [];
  }
  const cEntryPoints = {
    total: coreTopics.length,
    withMain: coreTopics.filter(topic => /int\s+main\s*\(/.test(cLessonSolutions[topic] || '')).length,
    missing: coreTopics.filter(topic => !/int\s+main\s*\(/.test(cLessonSolutions[topic] || ''))
  };

  const tutorials = bundledContent.tutorials || [];
  const tutorialCode = [];
  const tutorialCheckpoints = [];
  const checkpointGaps = [];
  for (const tutorial of tutorials) {
    for (const section of tutorial.sections || []) {
      if (section.type !== 'code') continue;
      tutorialCode.push({
        language: section.language || tutorial.language || '',
        runnable: section.runnable !== false,
        empty: !nonEmpty(section.code)
      });
    }
    if (tutorial.checkpoint) {
      tutorialCheckpoints.push(tutorial);
      if (!nonEmpty(tutorial.checkpoint.solution)
        || !tutorial.checkpoint.expect
        || !nonEmpty(tutorial.checkpoint.starter)) {
        checkpointGaps.push(tutorial.id);
      }
    }
  }
  const tutorialByLanguage = {};
  for (const item of tutorialCode) {
    const language = item.language || '(none)';
    tutorialByLanguage[language] ||= {total: 0, runnable: 0, readOnly: 0};
    tutorialByLanguage[language].total += 1;
    if (item.runnable) tutorialByLanguage[language].runnable += 1;
    else tutorialByLanguage[language].readOnly += 1;
  }

  const paths = bundledContent.paths || [];
  const problemPathLanguage = new Map();
  const pathLanguageConflicts = [];
  for (const path of paths) {
    if (!path.language || path.language === 'learning') continue;
    for (const id of path.problemIds || []) {
      if (problemPathLanguage.has(id) && problemPathLanguage.get(id) !== path.language) {
        pathLanguageConflicts.push({id, first: problemPathLanguage.get(id), second: path.language});
      } else if (!problemPathLanguage.has(id)) {
        problemPathLanguage.set(id, path.language);
      }
    }
  }
  const bundledProblems = bundledContent.problems || [];
  const problemMissing = [];
  const bundledByLanguage = {};
  for (const problem of bundledProblems) {
    const language = problem.language || problemPathLanguage.get(problem.id) || '';
    bundledByLanguage[language || '(none)'] ||= {count: 0, solutions: 0, starters: 0, tests: 0};
    const bucket = bundledByLanguage[language || '(none)'];
    bucket.count += 1;
    if (nonEmpty(problem.solution)) bucket.solutions += 1;
    if (Array.isArray(problem.tests) && problem.tests.length) bucket.tests += 1;
    if (!language) {
      problemMissing.push({id: problem.id, reason: 'no language'});
      continue;
    }
    const starter = problemStarter(problem, planFor(problem), language);
    const starterOk = nonEmpty(starter);
    if (starterOk) bucket.starters += 1;
    if (!starterOk || !nonEmpty(problem.solution) || !problem.tests?.length) {
      problemMissing.push({
        id: problem.id,
        language,
        starter: starterOk,
        solution: nonEmpty(problem.solution),
        tests: Boolean(problem.tests?.length)
      });
    }
  }
  for (const problem of javascriptProblems) {
    bundledByLanguage.javascript ||= {count: 0, solutions: 0, starters: 0, tests: 0};
    const bucket = bundledByLanguage.javascript;
    bucket.count += 1;
    if (nonEmpty(problem.solution)) bucket.solutions += 1;
    if (Array.isArray(problem.tests) && problem.tests.length) bucket.tests += 1;
    const starterOk = nonEmpty(problemStarter(problem, planFor(problem), 'javascript'));
    if (starterOk) bucket.starters += 1;
    if (!starterOk || !nonEmpty(problem.solution) || !problem.tests?.length) {
      problemMissing.push({
        id: problem.id,
        language: 'javascript',
        starter: starterOk,
        solution: nonEmpty(problem.solution),
        tests: Boolean(problem.tests?.length)
      });
    }
  }

  const starterMatrix = {};
  for (const language of offeredIds) {
    const results = Object.entries(STARTER_PLANS).map(([name, plan]) => ({
      plan: name,
      ok: nonEmpty(problemStarter({}, plan, language))
    }));
    starterMatrix[language] = {
      covered: results.filter(item => item.ok).length,
      total: results.length,
      missing: results.filter(item => !item.ok).map(item => item.plan)
    };
  }

  const capability = {};
  for (const {id, label} of offered) {
    const run = capabilityFor(id, 'run');
    const practice = capabilityFor(id, 'practice');
    const lessonExamples = capabilityFor(id, 'lessonExamples');
    capability[id] = {
      label,
      run: run?.status || '',
      practice: practice?.status || '',
      lessonExamples: lessonExamples?.status || '',
      lessonReason: lessonExamples?.reason || ''
    };
  }

  const safeRead = async file => {
    try { return await readFile(resolve(root, file), 'utf8'); }
    catch { return ''; }
  };
  const learnSource = await safeRead('app/learn.js');
  const languagePathSource = await safeRead('app/language-path.js');
  const readOnlyLabel = /Read only/.test(learnSource) && /runnable\s*===\s*false/.test(learnSource);

  const warnings = [];
  const lessonGapLanguages = offeredIds.filter(id =>
    !allSolutionTopics[id]?.length
  );
  if (lessonGapLanguages.length && /languageOptions\s*\(/.test(languagePathSource)
      && !/capabilityFor|capabilityReady|capabilityWorks/.test(languagePathSource)) {
    warnings.push({
      code: 'language-path-options',
      message: `app/language-path.js lists all languages from the shared picker. ${lessonGapLanguages.join(' and ')} have no translated lesson examples; U02 marks lessonExamples unavailable for them. Guard or label those options when the page adopts U02.`
    });
  }

  return {
    version: 1,
    languages: offered,
    capability,
    lessons: {
      coreTopics,
      allSolutionTopics,
      missingSolutions,
      extraSolutions,
      translatedLanguages: Object.keys(TRANSLATED_SOLUTIONS),
      cEntryPoints,
      executed: executeCoreJavascript(lessons)
    },
    tutorials: {
      total: tutorials.length,
      codeSections: tutorialCode.length,
      runnable: tutorialCode.filter(item => item.runnable).length,
      readOnly: tutorialCode.filter(item => !item.runnable).length,
      emptyCodeSections: tutorialCode.filter(item => item.empty).length,
      byLanguage: sortObject(tutorialByLanguage),
      checkpointTotal: tutorialCheckpoints.length,
      checkpointsByLanguage: sortObject(countByLanguage(tutorialCheckpoints, tutorialLanguage)),
      checkpointGaps,
      readOnlyLabel
    },
    problems: {
      bundledTotal: bundledProblems.length,
      bundledByLanguage: sortObject(bundledByLanguage),
      pathLanguageConflicts,
      missing: problemMissing,
      javascriptBank: executeJavascriptProblemBank(javascriptProblems),
      starterMatrix
    },
    warnings
  };
}

export function checkFacts(facts) {
  const errors = [];
  const offered = facts.languages.map(item => item.id);
  const coreTopics = facts.lessons?.coreTopics || [];

  if (coreTopics.length !== CORE_TOPICS_EXPECTED) {
    errors.push(`lessons: expected ${CORE_TOPICS_EXPECTED} core topics, found ${coreTopics.length}`);
  }
  const executed = facts.lessons?.executed || {};
  if ((executed.checkpoints?.total || 0) !== coreTopics.length) {
    errors.push(`lessons: JavaScript checkpoint solution count ${executed.checkpoints?.total || 0} does not match ${coreTopics.length} topics`);
  }
  for (const failure of executed.checkpoints?.failures || []) {
    errors.push(`lessons: JavaScript checkpoint ${failure.id} failed: ${failure.error || 'wrong output'}`);
  }
  for (const failure of executed.codeExamples?.failures || []) {
    errors.push(`lessons: JavaScript code example ${failure.id}#${failure.section} failed: ${failure.error}`);
  }

  for (const [language, topics] of Object.entries(facts.lessons?.allSolutionTopics || {})) {
    if (language === 'javascript') continue;
    if (topics.length !== 0 && topics.length !== coreTopics.length) {
      errors.push(`lessons: ${language} has a partial solution set (${topics.length}/${coreTopics.length})`);
    }
    for (const topic of facts.lessons?.missingSolutions?.[language] || []) {
      if (topics.length) errors.push(`lessons: ${language} is missing solution for ${topic}`);
    }
    for (const topic of facts.lessons?.extraSolutions?.[language] || []) {
      errors.push(`lessons: ${language} has a solution for unknown topic ${topic}`);
    }
  }

  const cEntry = facts.lessons?.cEntryPoints || {};
  for (const topic of cEntry.missing || []) {
    errors.push(`lessons: C solution for ${topic} has no int main entry point`);
  }
  if ((cEntry.total || 0) !== coreTopics.length || (cEntry.withMain || 0) !== coreTopics.length) {
    errors.push(`lessons: C entry points ${cEntry.withMain || 0}/${cEntry.total || 0}, expected ${coreTopics.length}`);
  }

  const tutorials = facts.tutorials || {};
  if (!tutorials.readOnlyLabel) {
    errors.push('tutorials: app/learn.js does not label non-runnable code sections as Read only');
  }
  if ((tutorials.emptyCodeSections || 0) > 0) {
    errors.push(`tutorials: ${tutorials.emptyCodeSections} code sections are empty`);
  }
  for (const id of tutorials.checkpointGaps || []) {
    errors.push(`tutorials: checkpoint ${id} is missing a starter, solution, or expectation`);
  }
  if ((tutorials.codeSections || 0) !== (tutorials.runnable || 0) + (tutorials.readOnly || 0)) {
    errors.push('tutorials: runnable and read-only counts do not add up');
  }

  const problems = facts.problems || {};
  for (const conflict of problems.pathLanguageConflicts || []) {
    errors.push(`problems: ${conflict.id} appears in both ${conflict.first} and ${conflict.second} paths`);
  }
  for (const gap of problems.missing || []) {
    if (gap.reason) errors.push(`problems: ${gap.id} has ${gap.reason}`);
    else errors.push(`problems: ${gap.id} (${gap.language}) starter=${gap.starter} solution=${gap.solution} tests=${gap.tests}`);
  }
  for (const failure of problems.javascriptBank?.failures || []) {
    errors.push(`problems: JavaScript bank ${failure.id} case ${failure.case || '?'} failed: ${failure.error || 'wrong result'}`);
  }
  if ((problems.javascriptBank?.passedCases || 0) !== (problems.javascriptBank?.cases || 0)) {
    errors.push(`problems: JavaScript bank passed ${problems.javascriptBank?.passedCases || 0}/${problems.javascriptBank?.cases || 0} cases`);
  }
  for (const language of offered) {
    const matrix = problems.starterMatrix?.[language];
    if (!matrix || matrix.covered !== matrix.total) {
      errors.push(`problems: ${language} starter generation covers ${matrix?.covered || 0}/${matrix?.total || 0} common plans (${(matrix?.missing || []).join(', ')})`);
    }
  }

  for (const language of offered) {
    const capability = facts.capability?.[language];
    if (!capability) {
      errors.push(`capability: missing U02 row for ${language}`);
      continue;
    }
    const solutionCount = facts.lessons?.allSolutionTopics?.[language]?.length || 0;
    const expectedLesson = language === 'javascript'
      ? 'ready'
      : solutionCount === coreTopics.length ? 'limited' : 'unavailable';
    if (capability.lessonExamples !== expectedLesson) {
      errors.push(`capability: ${language} lessonExamples is ${capability.lessonExamples || '(missing)'}, expected ${expectedLesson} from the solution sets`);
    }
  }
  return errors;
}

export function renderCoverage(facts) {
  const lines = [
    '## Coverage table (generated)',
    '',
    'Generated from `app/capability-registry.js`, `app/curriculum.js`, the lesson solution modules, `app/content/index.js`, `app/problems.js`, and `app/problem-starter.js`. Do not edit this section by hand.',
    ''
  ];
  const tutorial = facts.tutorials?.byLanguage || {};
  const tutorialCell = language => {
    const row = tutorial[language];
    return row ? `${row.runnable}/${row.readOnly}` : '0/0';
  };
  const checkpointByLanguage = facts.tutorials?.checkpointsByLanguage || {};
  const bundledProblems = facts.problems?.bundledByLanguage || {};
  lines.push(
    '| Language | Run (U02) | Practice (U02) | Lesson solutions (U02) | Core checkpoint solutions | Starter plans | Tutorial code runnable/read-only | Tutorial checkpoints | Problems (bundled + JS bank) |',
    '| --- | --- | --- | --- | --- | --- | --- | --- | --- |'
  );
  for (const {id, label} of facts.languages) {
    const cap = facts.capability[id] || {};
    const solutions = facts.lessons?.allSolutionTopics?.[id]?.length || 0;
    const starter = facts.problems?.starterMatrix?.[id];
    const starterCell = starter ? `${starter.covered}/${starter.total}` : '0/0';
    const problemCount = bundledProblems[id]?.count ?? (id === 'javascript' ? bundledProblems.javascript?.count || 0 : 0);
    lines.push(`| ${label} | ${cap.run || '—'} | ${cap.practice || '—'} | ${cap.lessonExamples || '—'} | ${solutions}/${facts.lessons.coreTopics.length} | ${starterCell} | ${tutorialCell(id)} | ${checkpointByLanguage[id] || 0} | ${problemCount || 0} |`);
  }
  lines.push('');
  const executed = facts.lessons?.executed || {};
  const bank = facts.problems?.javascriptBank || {};
  const cEntry = facts.lessons?.cEntryPoints || {};
  lines.push('### What is verified', '');
  lines.push(`- Core Learn curriculum: ${executed.checkpoints?.passed || 0}/${executed.checkpoints?.total || 0} JavaScript checkpoint solutions pass their own expected output in Node. ${executed.codeExamples?.passed || 0}/${executed.codeExamples?.total || 0} JavaScript worked examples run without error.`);
  lines.push(`- JavaScript problem bank: ${bank.total || 0} solutions pass ${bank.passedCases || 0}/${bank.cases || 0} example cases through the shared comparison rule.`);
  lines.push(`- Translated lesson solutions: ${Object.entries(facts.lessons?.allSolutionTopics || {}).filter(([id, topics]) => id !== 'javascript' && topics.length === facts.lessons.coreTopics.length).length} languages have all ${facts.lessons.coreTopics.length} topics; Crystal and Elixir have no translated lesson examples, matching U02.`);
  lines.push(`- C lesson solutions: ${cEntry.withMain || 0}/${cEntry.total || 0} include the \`int main(void)\` entry point.`);
  lines.push(`- Tutorials: ${facts.tutorials?.total || 0} tutorials, ${facts.tutorials?.codeSections || 0} code sections (${facts.tutorials?.runnable || 0} runnable, ${facts.tutorials?.readOnly || 0} read-only) and ${facts.tutorials?.checkpointTotal || 0} checkpoints. Learn labels read-only sections "Read only".`);
  lines.push(`- Problem starters: all ${facts.problems?.bundledTotal || 0} bundled problems and ${javascriptProblems.length} JavaScript bank problems generate a starter in their own language. All offered languages cover the four common starter plans.`);
  lines.push('');
  lines.push('### What this check does not prove', '');
  lines.push('- It does not compile or run Ruby, Python, C, C++, C#, Go, Java, Crystal, or Elixir lesson examples and solutions. Existing language-specific tests cover some of those paths; this check proves presence, starter generation, C entry points, and U02 agreement for them.');
  lines.push(`- It does not execute the ${facts.problems?.bundledTotal || 0} bundled tutorial problems outside the JavaScript bank.`);
  lines.push(`- It does not prove that every page hides an unavailable language option. Source-offer warnings recorded in this run: ${facts.warnings?.length || 0}.`);
  if (facts.warnings?.length) {
    lines.push('', '### Open gaps', '');
    for (const warning of facts.warnings) lines.push('- ' + warning.message);
  }
  lines.push('');
  return lines.join('\n');
}

export function updateDoc(markdown, section) {
  const block = `${START}\n${section.trim()}\n${END}`;
  const text = String(markdown ?? '');
  if (text.includes(START) && text.includes(END)) {
    return text.slice(0, text.indexOf(START)) + block + text.slice(text.indexOf(END) + END.length);
  }
  return `${text.trimEnd()}\n\n${block}\n`;
}

export function docSection(markdown) {
  const text = String(markdown ?? '');
  const start = text.indexOf(START);
  const end = text.indexOf(END);
  if (start < 0 || end < start) return '';
  return text.slice(start + START.length, end).trim();
}

export async function run({write = false, root = ROOT} = {}) {
  const facts = await loadFacts(root);
  const errors = checkFacts(facts);
  const report = {
    tool: 'language-content-check',
    version: facts.version,
    summary: {
      languages: facts.languages.length,
      coreTopics: facts.lessons.coreTopics.length,
      translatedSolutionLanguages: facts.lessons.translatedLanguages.length,
      tutorials: facts.tutorials.total,
      bundledProblems: facts.problems.bundledTotal,
      javascriptProblems: facts.problems.javascriptBank.total,
      errors: errors.length,
      warnings: facts.warnings.length
    },
    errors,
    facts
  };
  await mkdir(resolve(root, dirname(OUT)), {recursive: true});
  await writeFile(resolve(root, OUT), JSON.stringify(report, null, 2) + '\n');
  const section = renderCoverage(facts);
  if (write) {
    const docPath = resolve(root, DOC);
    const doc = existsSync(docPath) ? await readFile(docPath, 'utf8') : '';
    await writeFile(docPath, updateDoc(doc, section));
  }
  return {facts, errors, section, report};
}

async function main() {
  const write = process.argv.includes('--write');
  const {facts, errors, section} = await run({write});
  console.log('Language content: ' + facts.languages.length + ' languages | ' + facts.lessons.coreTopics.length + ' core topics | ' + facts.tutorials.total + ' tutorials | ' + facts.problems.bundledTotal + ' bundled problems | JS bank ' + facts.problems.javascriptBank.passedCases + '/' + facts.problems.javascriptBank.cases + ' cases');
  console.log('Core JS checkpoints: ' + facts.lessons.executed.checkpoints.passed + '/' + facts.lessons.executed.checkpoints.total + ' | code examples: ' + facts.lessons.executed.codeExamples.passed + '/' + facts.lessons.executed.codeExamples.total);
  console.log('Warnings: ' + facts.warnings.length + ' | Errors: ' + errors.length);
  for (const warning of facts.warnings) console.log('WARN ' + warning.message);
  for (const error of errors) console.log('ERROR ' + error);
  if (!write) {
    const docPath = resolve(ROOT, DOC);
    const doc = existsSync(docPath) ? await readFile(docPath, 'utf8') : '';
    if (docSection(doc) !== section.trim()) {
      console.log('Note: docs/language-parity.md generated section is out of date. Run with --write.');
    }
  }
  if (errors.length) process.exitCode = 1;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await main();
}
