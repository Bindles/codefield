/**
 * Codefield ProblemSet SDK
 *
 * One declarative shape for a runnable problem set. The same validator is used
 * by the browser, the local API, the Problem Maker, and the content paths.
 */

export const PROBLEM_PACK_FORMAT = 'codefield-problem-pack';
export const PROBLEM_PACK_VERSION = 1;

const slugPattern = /^[a-z][a-z0-9-]*$/;
const identifierPattern = /^[A-Za-z_][A-Za-z0-9_]*$/;
const typePattern = /^[A-Za-z][A-Za-z0-9_]*(?:\[\])*$/;

function fail(errors) {
  throw new TypeError(Array.isArray(errors) ? errors.join('; ') : errors);
}

function clone(value) {
  if (Array.isArray(value)) return value.map(clone);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, clone(item)]));
  }
  return value;
}

function optionalString(value, name) {
  if (value === undefined || value === null) return undefined;
  if (typeof value !== 'string') fail(name + ' must be a string');
  return value;
}

function codeMap(value, name) {
  if (value === undefined || value === null) return undefined;
  if (typeof value !== 'object' || Array.isArray(value)) fail(name + ' must be an object keyed by language');
  const result = {};
  for (const [language, source] of Object.entries(value)) {
    if (!slugPattern.test(language)) fail(name + ' key "' + language + '" must be a language slug');
    if (typeof source !== 'string') fail(name + '.' + language + ' must be source code');
    result[language] = source;
  }
  return result;
}

function examples(value) {
  if (value === undefined || value === null) return undefined;
  if (!Array.isArray(value)) fail('examples must be an array');
  return value.map((example, index) => {
    if (!example || typeof example !== 'object' || Array.isArray(example)) {
      fail('example ' + (index + 1) + ' must be an object');
    }
    if (!Object.hasOwn(example, 'input') || !Object.hasOwn(example, 'output')) {
      fail('example ' + (index + 1) + ' needs input and output');
    }
    return clone(example);
  });
}

function stringList(value, name) {
  if (value === undefined || value === null) return undefined;
  if (!Array.isArray(value)) fail(name + ' must be an array');
  return value.map((item, index) => {
    if (typeof item !== 'string' || !item.trim()) fail(name + '[' + index + '] must be a non-empty string');
    return item.trim();
  });
}

/** Validate and normalize one portable problem definition. */
export function defineProblem(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new TypeError('Problem must be an object.');
  const errors = [];
  const required = ['id', 'title', 'statement', 'functionName', 'difficulty'];
  for (const key of required) if (typeof input[key] !== 'string' || !input[key].trim()) errors.push(key + ' is required');
  if (typeof input.id === 'string' && !slugPattern.test(input.id)) errors.push('id must be a lowercase slug');
  if (typeof input.functionName === 'string' && !identifierPattern.test(input.functionName)) errors.push('functionName must be an identifier');
  if (!['Easy', 'Medium', 'Hard'].includes(input.difficulty)) errors.push('difficulty must be Easy, Medium, or Hard');
  if (!Array.isArray(input.params)) errors.push('params must be an array');
  else {
    const names = new Set();
    for (const [index, param] of input.params.entries()) {
      if (!param || typeof param !== 'object' || Array.isArray(param)) {
        errors.push('parameter ' + (index + 1) + ' must be an object');
        continue;
      }
      if (typeof param.name !== 'string' || !identifierPattern.test(param.name)) {
        errors.push('parameter ' + (index + 1) + ' needs a valid name');
      } else if (names.has(param.name)) {
        errors.push('parameter "' + param.name + '" is duplicated');
      } else {
        names.add(param.name);
      }
      if (typeof param.type !== 'string' || !typePattern.test(param.type)) {
        errors.push('parameter ' + (index + 1) + ' needs a type such as integer or string[]');
      }
    }
  }
  if (!input.returns || typeof input.returns !== 'object' || Array.isArray(input.returns) || typeof input.returns.type !== 'string' || !typePattern.test(input.returns.type)) {
    errors.push('return type is required');
  }
  if (!Array.isArray(input.tags) || input.tags.some(tag => typeof tag !== 'string' || !tag.trim())) {
    errors.push('tags must be an array of names');
  }
  if (!Array.isArray(input.tests) || input.tests.length === 0) {
    errors.push('at least one test is required');
  } else {
    for (const [index, test] of input.tests.entries()) {
      if (!test || typeof test !== 'object' || Array.isArray(test) || !Array.isArray(test.args) || test.args.length !== input.params?.length || !Object.hasOwn(test, 'expected')) {
        errors.push('test ' + (index + 1) + ' needs one argument per parameter and an expected value');
      }
    }
  }
  if (input.language !== undefined && (typeof input.language !== 'string' || !slugPattern.test(input.language))) {
    errors.push('language must be a lowercase slug');
  }
  if (errors.length) fail(errors);

  const snippets = codeMap(input.snippets, 'snippets');
  const solutions = codeMap(input.solutions, 'solutions');
  const normalized = {
    ...input,
    id: input.id.trim(),
    title: input.title.trim(),
    functionName: input.functionName.trim(),
    tags: input.tags.map(tag => tag.trim()),
    params: input.params.map(param => ({ ...param, name: param.name.trim(), type: param.type.trim() })),
    returns: { ...input.returns, type: input.returns.type.trim() },
    tests: input.tests.map(test => ({ ...clone(test), args: clone(test.args) }))
  };
  const hints = stringList(input.hints, 'hints');
  const normalizedExamples = examples(input.examples);
  const starter = optionalString(input.starter, 'starter');
  const solution = optionalString(input.solution, 'solution');
  if (hints !== undefined) normalized.hints = hints;
  if (normalizedExamples !== undefined) normalized.examples = normalizedExamples;
  if (snippets !== undefined) normalized.snippets = snippets;
  if (solutions !== undefined) normalized.solutions = solutions;
  if (starter !== undefined) normalized.starter = starter;
  if (solution !== undefined) normalized.solution = solution;
  return normalized;
}

export function defineProblemSet(items) {
  if (!Array.isArray(items)) throw new TypeError('Problem set must be an array.');
  const problems = items.map(defineProblem);
  const ids = new Set();
  for (const problem of problems) {
    if (ids.has(problem.id)) throw new TypeError('Duplicate problem id: ' + problem.id);
    ids.add(problem.id);
  }
  return problems;
}

/** A portable pack with optional title/description metadata. */
export function makeProblemPack(problems, metadata = {}) {
  if (!metadata || typeof metadata !== 'object' || Array.isArray(metadata)) {
    throw new TypeError('Pack metadata must be an object.');
  }
  const { format, version, problems: ignored, ...extra } = metadata;
  return { format: PROBLEM_PACK_FORMAT, version: PROBLEM_PACK_VERSION, ...extra, problems: defineProblemSet(problems) };
}

/** Read an object or JSON string, preserving optional pack metadata. */
export function readProblemPack(pack) {
  let value = pack;
  if (typeof pack === 'string') {
    try { value = JSON.parse(pack); } catch (error) { throw new TypeError('Problem pack is not valid JSON: ' + error.message); }
  }
  if (!value || value.format !== PROBLEM_PACK_FORMAT || value.version !== PROBLEM_PACK_VERSION) {
    throw new TypeError('Expected a Codefield problem pack, version 1.');
  }
  const { format, version, problems, ...metadata } = value;
  return makeProblemPack(problems, metadata);
}

/** Combine packs while checking duplicate problem ids across the result. */
export function mergeProblemPacks(packs) {
  if (!Array.isArray(packs) || packs.length === 0) throw new TypeError('At least one problem pack is required.');
  return makeProblemPack(packs.flatMap(pack => readProblemPack(pack).problems));
}

