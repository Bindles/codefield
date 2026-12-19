/**
 * Open Learning Pack SDK
 *
 * One portable, declarative format for tutorials, problem sets, and paths.
 * The module has no browser or Node dependencies, so the same validator runs
 * in the app, in tests, in a command-line tool, or in another project.
 *
 * Format: https://codefield.dev/schemas/learning-pack.schema.json
 */

export const LEARNING_PACK_FORMAT = 'open-learning-pack';
export const LEARNING_PACK_VERSION = 2;
export const LEARNING_PACK_LEGACY_VERSIONS = Object.freeze([1]);
export const LEARNING_PACK_EXTENSION = '.learning-pack.json';

export const LEVELS = Object.freeze(['beginner', 'intermediate', 'advanced']);
export const DIFFICULTIES = Object.freeze(['Easy', 'Medium', 'Hard']);
export const SECTION_TYPES = Object.freeze(['prose', 'code', 'callout', 'quiz', 'retrieval', 'lab']);
export const TONES = Object.freeze(['tip', 'warn', 'note']);
export const STEP_TYPES = Object.freeze(['read', 'predict', 'trace', 'debug', 'explain', 'build', 'quiz']);
export const PRACTICE_KINDS = Object.freeze(['predict', 'trace', 'write', 'debug', 'explain', 'extend']);
export const MEDIA_TYPES = Object.freeze(['diagram', 'narration', 'image', 'chart']);
export const REVIEW_KINDS = Object.freeze(['quiz', 'predict', 'next-step', 'spot-bug', 'write', 'explain']);

const SLUG_PATTERN = /^[a-z][a-z0-9-]*$/;
const IDENTIFIER_PATTERN = /^[A-Za-z_][A-Za-z0-9_]*$/;
const TYPE_PATTERN = /^[A-Za-z][A-Za-z0-9_]*(?:\[\])*$/;
const LOCALE_PATTERN = /^[A-Za-z]{2,3}(?:-[A-Za-z0-9]{2,8})*$/;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

const MAX_ID_LENGTH = 80;
const MAX_TITLE_LENGTH = 200;
const MAX_SUMMARY_LENGTH = 2000;
const MAX_TEXT_LENGTH = 200000;
const MAX_CODE_LENGTH = 200000;
const MAX_ITEMS = 20000;
const MAX_JSON_DEPTH = 20;
const MAX_JSON_NODES = 100000;
const MAX_ISSUES = 100;

const LEVEL_SET = new Set(LEVELS);
const DIFFICULTY_BY_KEY = new Map(DIFFICULTIES.map(value => [value.toLowerCase(), value]));
const TONE_SET = new Set(TONES);
const STEP_TYPE_SET = new Set(STEP_TYPES);
const PRACTICE_KIND_SET = new Set(PRACTICE_KINDS);
const MEDIA_TYPE_SET = new Set(MEDIA_TYPES);
const REVIEW_KIND_SET = new Set(REVIEW_KINDS);
const PRACTICE_TEST_KINDS = new Set(['write', 'debug', 'extend']);
const PRACTICE_ANSWER_KINDS = new Set(['predict', 'trace', 'explain']);

export class LearningPackError extends TypeError {
  constructor(issues, message) {
    const list = Array.isArray(issues) && issues.length ? issues : [{ path: '', message: 'Learning pack is invalid' }];
    const first = list.slice(0, 3).map(issue => issue.path ? `${issue.path}: ${issue.message}` : issue.message);
    const summary = message || `${first.join('; ')}${list.length > 3 ? ` (+${list.length - 3} more)` : ''}`;
    super(summary);
    this.name = 'LearningPackError';
    this.issues = list;
  }
}

function plainObject(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function at(path, key) {
  return path ? `${path}.${key}` : key;
}

function itemPath(path, index) {
  return `${path}[${index}]`;
}

function createContext() {
  const issues = [];
  const context = {
    issues,
    add(path, message) {
      if (issues.length < MAX_ISSUES) issues.push({ path, message });
    },
    object(value, path) {
      if (!plainObject(value)) {
        this.add(path, 'must be an object');
        return null;
      }
      return value;
    },
    list(value, path, { required = false, max = MAX_ITEMS } = {}) {
      if (value === undefined || value === null) {
        if (required) this.add(path, 'is required');
        return [];
      }
      if (!Array.isArray(value)) {
        this.add(path, 'must be an array');
        return [];
      }
      if (value.length > max) {
        this.add(path, `must contain at most ${max} items`);
        return value.slice(0, max);
      }
      return value;
    },
    text(value, path, { required = true, fallback = '', max = MAX_TEXT_LENGTH, pattern = null, patternMessage = '' } = {}) {
      if (value === undefined || value === null || value === '') {
        if (required) this.add(path, 'is required');
        return fallback;
      }
      if (typeof value !== 'string') {
        this.add(path, 'must be a string');
        return fallback;
      }
      const trimmed = value.trim();
      if (!trimmed) {
        if (required) this.add(path, 'is required');
        return fallback;
      }
      if (trimmed.length > max) {
        this.add(path, `must be at most ${max} characters`);
      }
      if (pattern && !pattern.test(trimmed)) {
        this.add(path, patternMessage || `must match ${pattern}`);
      }
      return trimmed.length > max ? trimmed.slice(0, max) : trimmed;
    },
    raw(value, path, { required = true, fallback = '', max = MAX_CODE_LENGTH } = {}) {
      if (value === undefined || value === null || value === '') {
        if (required) this.add(path, 'is required');
        return fallback;
      }
      if (typeof value !== 'string') {
        this.add(path, 'must be a string');
        return fallback;
      }
      if (!value.trim()) {
        if (required) this.add(path, 'is required');
        return fallback;
      }
      if (value.length > max) {
        this.add(path, `must be at most ${max} characters`);
        return value.slice(0, max);
      }
      return value;
    },
    slug(value, path, { required = true, fallback = '' } = {}) {
      return this.text(value, path, {
        required,
        fallback,
        max: MAX_ID_LENGTH,
        pattern: SLUG_PATTERN,
        patternMessage: 'must be a lowercase slug such as "arrays-101"'
      });
    },
    integer(value, path, { required = false, min = null, max = null, fallback = null } = {}) {
      if (value === undefined || value === null || value === '') {
        if (required) this.add(path, 'is required');
        return fallback;
      }
      const number = typeof value === 'number' ? value : Number(value);
      if (!Number.isInteger(number)) {
        this.add(path, 'must be an integer');
        return fallback;
      }
      if (min !== null && number < min) this.add(path, `must be at least ${min}`);
      if (max !== null && number > max) this.add(path, `must be at most ${max}`);
      return number;
    },
    number(value, path, { required = false, min = null, max = null, fallback = null } = {}) {
      if (value === undefined || value === null || value === '') {
        if (required) this.add(path, 'is required');
        return fallback;
      }
      const number = typeof value === 'number' ? value : Number(value);
      if (!Number.isFinite(number)) {
        this.add(path, 'must be a number');
        return fallback;
      }
      if (min !== null && number < min) this.add(path, `must be at least ${min}`);
      if (max !== null && number > max) this.add(path, `must be at most ${max}`);
      return number;
    },
    boolean(value, path, fallback = false) {
      if (value === undefined || value === null) return fallback;
      if (typeof value !== 'boolean') {
        this.add(path, 'must be true or false');
        return fallback;
      }
      return value;
    },
    json(value, path) {
      const seen = new Set();
      let nodes = 0;
      let stopped = false;
      const walk = (item, currentPath, depth) => {
        nodes += 1;
        if (nodes > MAX_JSON_NODES) {
          if (!stopped) {
            this.add(currentPath, `must contain at most ${MAX_JSON_NODES} values`);
            stopped = true;
          }
          return null;
        }
        if (depth > MAX_JSON_DEPTH) {
          this.add(currentPath, 'is nested too deeply');
          return null;
        }
        if (item === null) return null;
        const type = typeof item;
        if (type === 'string') {
          if (item.length > MAX_TEXT_LENGTH) {
            this.add(currentPath, `must be at most ${MAX_TEXT_LENGTH} characters`);
            return item.slice(0, MAX_TEXT_LENGTH);
          }
          return item;
        }
        if (type === 'number') {
          if (!Number.isFinite(item)) {
            this.add(currentPath, 'must be a finite number');
            return null;
          }
          return item;
        }
        if (type === 'boolean') return item;
        if (type === 'undefined') {
          this.add(currentPath, 'must be JSON-serializable');
          return undefined;
        }
        if (type === 'bigint' || type === 'function' || type === 'symbol') {
          this.add(currentPath, 'must be JSON-serializable');
          return null;
        }
        if (Array.isArray(item)) {
          if (seen.has(item)) {
            this.add(currentPath, 'must not contain a cycle');
            return null;
          }
          seen.add(item);
          const result = item.map((entry, index) => walk(entry, itemPath(currentPath, index), depth + 1));
          seen.delete(item);
          return result;
        }
        if (type === 'object') {
          if (!plainObject(item)) {
            this.add(currentPath, 'must be a plain JSON object');
            return {};
          }
          if (seen.has(item)) {
            this.add(currentPath, 'must not contain a cycle');
            return null;
          }
          seen.add(item);
          const entries = [];
          for (const [key, entry] of Object.entries(item)) {
            if (key === '__proto__' || key === 'constructor' || key === 'prototype') {
              this.add(at(currentPath, key), 'is not an allowed JSON key');
              continue;
            }
            const next = walk(entry, at(currentPath, key), depth + 1);
            if (next !== undefined) entries.push([key, next]);
          }
          seen.delete(item);
          return Object.fromEntries(entries);
        }
        this.add(currentPath, 'must be JSON-serializable');
        return null;
      };
      return walk(value, path, 0);
    }
  };
  return context;
}

function uniqueStrings(values) {
  const seen = new Set();
  const result = [];
  for (const value of values) {
    const key = value.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(value);
  }
  return result;
}

function stringList(context, value, path, { required = false, max = 200, unique = false } = {}) {
  const items = context.list(value, path, { required });
  const result = [];
  for (const [index, item] of items.entries()) {
    const text = context.text(item, itemPath(path, index), { max });
    if (text) result.push(text);
  }
  return unique ? uniqueStrings(result) : result;
}

function languageValue(context, value, path, fallback = '') {
  return context.text(value, path, {
    required: false,
    fallback,
    max: 40,
    pattern: SLUG_PATTERN,
    patternMessage: 'must be a lowercase language id'
  });
}

function normalizeUrl(context, value, path, { required = true } = {}) {
  const text = context.text(value, path, { required, max: 2000 });
  if (!text) return '';
  try {
    const parsed = new URL(text);
    if (parsed.protocol !== 'https:') {
      context.add(path, 'must use https://');
      return text;
    }
    if (parsed.username || parsed.password) {
      context.add(path, 'must not contain credentials');
    }
  } catch {
    context.add(path, 'must be a valid https URL');
  }
  return text;
}

function normalizeAuthors(context, value, path) {
  const items = context.list(value, path);
  const authors = [];
  for (const [index, item] of items.entries()) {
    const current = itemPath(path, index);
    if (typeof item === 'string') {
      const name = context.text(item, current, { max: MAX_TITLE_LENGTH });
      if (name) authors.push({ name });
      continue;
    }
    const object = context.object(item, current);
    if (!object) continue;
    const name = context.text(object.name, at(current, 'name'), { max: MAX_TITLE_LENGTH });
    const url = object.url === undefined || object.url === null
      ? ''
      : normalizeUrl(context, object.url, at(current, 'url'), { required: false });
    if (name) authors.push(url ? { name, url } : { name });
  }
  const seen = new Set();
  return authors.filter(author => {
    const key = author.name.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function normalizeReferences(context, value, path) {
  const items = context.list(value, path);
  const references = [];
  for (const [index, item] of items.entries()) {
    const current = itemPath(path, index);
    const object = context.object(item, current);
    if (!object) continue;
    const title = context.text(object.title, at(current, 'title'), { max: MAX_TITLE_LENGTH });
    const url = normalizeUrl(context, object.url, at(current, 'url'));
    const note = context.text(object.note, at(current, 'note'), { required: false, max: MAX_SUMMARY_LENGTH });
    if (title && url) references.push(note ? { title, url, note } : { title, url });
  }
  return references;
}

function normalizeMetadata(context, value, path) {
  if (value === undefined || value === null) return {};
  if (!plainObject(value)) {
    context.add(path, 'must be an object');
    return {};
  }
  return context.json(value, path);
}

function normalizeProse(context, section, path, type) {
  const hasText = section.text !== undefined && section.text !== null;
  const hasHtml = section.html !== undefined && section.html !== null;
  if (hasText && hasHtml) {
    context.add(path, 'must use either text or html, not both');
  }
  if (hasText) {
    return { type, text: context.text(section.text, at(path, 'text'), { max: MAX_TEXT_LENGTH }) };
  }
  if (hasHtml) {
    return { type, html: context.text(section.html, at(path, 'html'), { max: MAX_TEXT_LENGTH }) };
  }
  context.add(path, 'needs text or html');
  return { type, text: '' };
}

function inferSectionType(section) {
  if (typeof section === 'string') return 'prose';
  if (!plainObject(section)) return null;
  if (section.type) return section.type;
  if (section.question) return 'quiz';
  if (section.prompt) return 'retrieval';
  if (section.code) return 'code';
  if (section.task !== undefined && section.expected !== undefined) return 'lab';
  if (section.text !== undefined || section.html !== undefined) return 'prose';
  return null;
}

function normalizeSection(context, section, path, tutorialLanguage) {
  if (typeof section === 'string') {
    const text = context.text(section, path, { max: MAX_TEXT_LENGTH });
    return text ? { type: 'prose', text } : null;
  }
  const object = context.object(section, path);
  if (!object) return null;
  const type = inferSectionType(object);
  if (!type) {
    context.add(path, `needs a type (${SECTION_TYPES.join(', ')})`);
    return null;
  }
  if (!SECTION_TYPES.includes(type)) {
    context.add(at(path, 'type'), `unknown section type "${type}"`);
    return null;
  }

  if (type === 'prose') return normalizeProse(context, object, path, 'prose');

  if (type === 'callout') {
    const tone = context.text(object.tone, at(path, 'tone'), { required: false, fallback: 'tip', max: 20 });
    if (tone && !TONE_SET.has(tone)) context.add(at(path, 'tone'), 'must be tip, warn, or note');
    return {
      type,
      tone: TONE_SET.has(tone) ? tone : 'tip',
      title: context.text(object.title, at(path, 'title'), { required: false, max: MAX_TITLE_LENGTH }),
      ...normalizeProse(context, object, path, type)
    };
  }

  if (type === 'code') {
    const language = object.language === undefined
      ? tutorialLanguage
      : languageValue(context, object.language, at(path, 'language'), tutorialLanguage);
    return {
      type,
      code: context.raw(object.code, at(path, 'code'), { max: MAX_CODE_LENGTH }),
      language,
      label: context.text(object.label, at(path, 'label'), { required: false, max: MAX_TITLE_LENGTH }),
      caption: context.text(object.caption, at(path, 'caption'), { required: false, max: MAX_SUMMARY_LENGTH }),
      runnable: context.boolean(object.runnable, at(path, 'runnable'), true)
    };
  }

  if (type === 'retrieval') {
    return {
      type,
      title: context.text(object.title, at(path, 'title'), { required: false, max: MAX_TITLE_LENGTH }),
      prompt: context.text(object.prompt, at(path, 'prompt'), { max: MAX_TEXT_LENGTH }),
      hint: context.text(object.hint, at(path, 'hint'), { required: false, max: MAX_SUMMARY_LENGTH }),
      answer: context.text(object.answer, at(path, 'answer'), { max: MAX_TEXT_LENGTH })
    };
  }

  if (type === 'lab') {
    const expected = object.expected ?? object.expect;
    const language = object.language === undefined
      ? tutorialLanguage
      : languageValue(context, object.language, at(path, 'language'), tutorialLanguage);
    return {
      type,
      language,
      title: context.text(object.title, at(path, 'title'), { max: MAX_TITLE_LENGTH }),
      task: context.text(object.task, at(path, 'task'), { max: MAX_TEXT_LENGTH }),
      starter: context.raw(object.starter, at(path, 'starter'), { required: false }),
      expected: context.raw(expected, at(path, 'expected')),
      hints: stringList(context, object.hints, at(path, 'hints')),
      solution: context.raw(object.solution, at(path, 'solution'), { required: false }),
      loot: context.text(
        object.loot === undefined || object.loot === null || object.loot === ''
          ? 'You cleared it. Explain the key line before moving on.'
          : object.loot,
        at(path, 'loot'),
        { max: MAX_TEXT_LENGTH }
      )
    };
  }

  const options = stringList(context, object.options, at(path, 'options'));
  if (options.length < 2) context.add(at(path, 'options'), 'needs at least two options');
  const duplicateOption = options.find((option, index) => options.indexOf(option) !== index);
  if (duplicateOption) context.add(at(path, 'options'), `duplicates option "${duplicateOption}"`);
  let answer = object.answer;
  if (typeof answer === 'string' && /^[A-Za-z]$/.test(answer)) {
    answer = answer.toUpperCase().charCodeAt(0) - 65;
  }
  if (!Number.isInteger(answer) || answer < 0 || answer >= options.length) {
    context.add(at(path, 'answer'), 'must be the zero-based index of a correct option');
    answer = 0;
  }
  return {
    type,
    question: context.text(object.question, at(path, 'question'), { max: MAX_TEXT_LENGTH }),
    options,
    answer,
    explain: context.text(object.explain, at(path, 'explain'), { required: false, max: MAX_TEXT_LENGTH }),
    hint: context.text(object.hint, at(path, 'hint'), { required: false, max: MAX_SUMMARY_LENGTH })
  };
}

function normalizeCheckpoint(context, value, path, tutorialLanguage) {
  if (value === undefined || value === null || value === false) return null;
  const object = context.object(value, path);
  if (!object) return null;
  const prompt = context.text(object.prompt, at(path, 'prompt'), { max: MAX_TEXT_LENGTH });
  const starter = context.raw(object.starter, at(path, 'starter'), { required: false });
  const hints = stringList(context, object.hints, at(path, 'hints'));
  const solution = context.raw(object.solution, at(path, 'solution'), { required: false });
  const language = object.language === undefined
    ? tutorialLanguage
    : languageValue(context, object.language, at(path, 'language'), tutorialLanguage);

  let expect = object.expect;
  if (expect === undefined || expect === null) expect = { kind: 'self' };
  if (typeof expect === 'string') expect = { kind: 'output', value: expect };
  if (!plainObject(expect)) {
    context.add(at(path, 'expect'), 'must be an object, an output string, or false');
    expect = { kind: 'self' };
  }
  const kind = expect.kind || (expect.value !== undefined ? 'output' : 'self');
  if (!['output', 'contains', 'regex', 'self'].includes(kind)) {
    context.add(at(path, 'expect.kind'), 'must be output, contains, regex, or self');
    expect = { kind: 'self' };
  }
  if (kind === 'output') {
    expect = { kind, value: context.raw(expect.value, at(path, 'expect.value')) };
  } else if (kind === 'contains') {
    const values = stringList(context, expect.values, at(path, 'expect.values'), { required: true });
    if (!values.length) context.add(at(path, 'expect.values'), 'needs at least one value');
    expect = { kind, values };
  } else if (kind === 'regex') {
    const pattern = context.text(expect.pattern, at(path, 'expect.pattern'), { max: 10000 });
    const flags = context.text(expect.flags, at(path, 'expect.flags'), { required: false, max: 10 });
    if (pattern) {
      try { new RegExp(pattern, flags); } catch (error) {
        context.add(at(path, 'expect.pattern'), 'is not a valid regular expression: ' + error.message);
      }
    }
    expect = { kind, pattern, flags };
  } else {
    expect = { kind: 'self' };
  }
  return { prompt, starter, expect, hints, solution, language };
}

function httpsList(context, value, path) {
  const items = context.list(value, path);
  const urls = [];
  for (const [index, item] of items.entries()) {
    const url = normalizeUrl(context, item, itemPath(path, index));
    if (url) urls.push(url);
  }
  return urls;
}

function optionalSlug(context, value, path) {
  if (value === undefined || value === null || value === '') return '';
  return context.slug(value, path);
}

function normalizeConcept(context, value, path) {
  const object = context.object(value, path);
  if (!object) return null;
  const stage = context.integer(object.stage, at(path, 'stage'), { required: true, min: 0, max: 8 });
  return {
    id: context.slug(object.id, at(path, 'id')),
    title: context.text(object.title, at(path, 'title'), { max: MAX_TITLE_LENGTH }),
    summary: context.text(object.summary, at(path, 'summary'), { max: MAX_SUMMARY_LENGTH }),
    stage: Number.isInteger(stage) && stage >= 0 && stage <= 8 ? stage : 0,
    prerequisites: context.list(object.prerequisites, at(path, 'prerequisites'))
      .map((item, index) => context.slug(item, itemPath(at(path, 'prerequisites'), index)))
      .filter(Boolean),
    languageNeutral: context.boolean(object.languageNeutral, at(path, 'languageNeutral'), true),
    misconceptions: stringList(context, object.misconceptions, at(path, 'misconceptions')),
    resourceRefs: httpsList(context, object.resourceRefs, at(path, 'resourceRefs'))
  };
}

function normalizeStep(context, value, path) {
  const object = context.object(value, path);
  if (!object) return null;
  const type = context.text(object.type, at(path, 'type'), { required: true, max: 30 });
  if (type && !STEP_TYPE_SET.has(type)) context.add(at(path, 'type'), `must be one of ${STEP_TYPES.join(', ')}`);
  const promptRequired = type !== 'read';
  return {
    id: context.slug(object.id, at(path, 'id')),
    type: STEP_TYPE_SET.has(type) ? type : 'read',
    title: context.text(object.title, at(path, 'title'), { required: false, max: MAX_TITLE_LENGTH }),
    prompt: context.text(object.prompt, at(path, 'prompt'), { required: promptRequired, max: MAX_TEXT_LENGTH }),
    conceptId: optionalSlug(context, object.conceptId, at(path, 'conceptId')),
    required: context.boolean(object.required, at(path, 'required'), true)
  };
}

function normalizeTraceFixture(context, value, path, tutorialLanguage) {
  const object = context.object(value, path);
  if (!object) return null;
  if (object.language === undefined || object.language === null || object.language === '') {
    context.add(at(path, 'language'), 'is required');
  }
  const language = object.language === undefined || object.language === null || object.language === ''
    ? tutorialLanguage
    : languageValue(context, object.language, at(path, 'language'), tutorialLanguage);
  const expectedPath = at(path, 'expected');
  const expectedObject = object.expected === undefined || object.expected === null
    ? (context.add(expectedPath, 'is required'), {})
    : (context.object(object.expected, expectedPath) || {});
  if (Object.hasOwn(expectedObject, 'steps') || Object.hasOwn(expectedObject, 'trace')) {
    context.add(expectedPath, 'must not contain hand-written steps or trace; use output or minSteps and facts from a real run');
  }
  let output;
  if (Object.hasOwn(expectedObject, 'output')) {
    if (typeof expectedObject.output !== 'string') context.add(at(expectedPath, 'output'), 'must be a string');
    else output = expectedObject.output;
  }
  let minSteps = null;
  if (expectedObject.minSteps !== undefined && expectedObject.minSteps !== null) {
    minSteps = context.integer(expectedObject.minSteps, at(expectedPath, 'minSteps'), { min: 1, max: 100000 });
  }
  if (output === undefined && minSteps === null) {
    context.add(expectedPath, 'needs expected.output or expected.minSteps');
  }
  const facts = stringList(context, expectedObject.facts, at(expectedPath, 'facts'), { required: true });
  if (facts.length < 2) context.add(at(expectedPath, 'facts'), 'needs at least two facts');
  const expected = { facts };
  if (output !== undefined) expected.output = output;
  if (minSteps !== null) expected.minSteps = minSteps;
  return {
    id: context.slug(object.id, at(path, 'id')),
    conceptId: optionalSlug(context, object.conceptId, at(path, 'conceptId')),
    language,
    code: context.raw(object.code, at(path, 'code'), { required: true, max: MAX_CODE_LENGTH }),
    expected
  };
}

function normalizePractice(context, value, path, tutorialLanguage) {
  const object = context.object(value, path);
  if (!object) return null;
  const kind = context.text(object.kind, at(path, 'kind'), { required: true, max: 30 });
  if (kind && !PRACTICE_KIND_SET.has(kind)) context.add(at(path, 'kind'), `must be one of ${PRACTICE_KINDS.join(', ')}`);
  const normalizedKind = PRACTICE_KIND_SET.has(kind) ? kind : 'predict';
  const language = object.language === undefined || object.language === null || object.language === ''
    ? tutorialLanguage
    : languageValue(context, object.language, at(path, 'language'), tutorialLanguage);
  let answer = '';
  if (typeof object.answer === 'number' && Number.isFinite(object.answer)) answer = String(object.answer);
  else if (object.answer !== undefined && object.answer !== null) {
    answer = context.text(object.answer, at(path, 'answer'), { required: false, max: MAX_TEXT_LENGTH });
  }
  const options = stringList(context, object.options, at(path, 'options'));
  const hints = stringList(context, object.hints, at(path, 'hints'));
  const rubric = stringList(context, object.rubric, at(path, 'rubric'));
  const tests = [];
  const testsPath = at(path, 'tests');
  for (const [index, item] of context.list(object.tests, testsPath).entries()) {
    const testPath = itemPath(testsPath, index);
    const test = context.object(item, testPath);
    if (!test) continue;
    const argsPath = at(testPath, 'args');
    const rawArgs = context.list(test.args, argsPath, { required: true });
    const args = rawArgs.map((arg, argIndex) => context.json(arg, itemPath(argsPath, argIndex)));
    let expected = null;
    if (!Object.hasOwn(test, 'expected')) context.add(at(testPath, 'expected'), 'is required');
    else expected = context.json(test.expected, at(testPath, 'expected'));
    tests.push({ args, expected });
  }
  if (PRACTICE_TEST_KINDS.has(normalizedKind) && !tests.length) {
    context.add(testsPath, 'needs at least one test with args and expected for write, debug, or extend practice');
  }
  if (PRACTICE_ANSWER_KINDS.has(normalizedKind) && !answer && options.length < 2) {
    context.add(at(path, 'answer'), 'needs answer text or at least two options');
  }
  return {
    id: context.slug(object.id, at(path, 'id')),
    kind: normalizedKind,
    prompt: context.text(object.prompt, at(path, 'prompt'), { max: MAX_TEXT_LENGTH }),
    conceptId: optionalSlug(context, object.conceptId, at(path, 'conceptId')),
    language,
    starter: context.raw(object.starter, at(path, 'starter'), { required: false }),
    solution: context.raw(object.solution, at(path, 'solution'), { required: false }),
    hints,
    tests,
    answer,
    options,
    rubric
  };
}

function normalizeHint(context, value, path) {
  const object = context.object(value, path);
  if (!object) return null;
  const level = context.integer(object.level, at(path, 'level'), { required: true, min: 1, max: 4 });
  return {
    level: Number.isInteger(level) && level >= 1 && level <= 4 ? level : 1,
    text: context.text(object.text, at(path, 'text'), { max: MAX_TEXT_LENGTH }),
    evidence: context.text(object.evidence, at(path, 'evidence'), { required: false, max: MAX_SUMMARY_LENGTH })
  };
}

function normalizeVariants(context, value, path, packLanguage) {
  const variants = [];
  const seen = new Set();
  for (const [index, item] of context.list(value, path).entries()) {
    const current = itemPath(path, index);
    const object = context.object(item, current);
    if (!object) continue;
    const language = object.language === undefined || object.language === null || object.language === ''
      ? (context.add(at(current, 'language'), 'is required'), packLanguage)
      : languageValue(context, object.language, at(current, 'language'), packLanguage);
    if (seen.has(language)) context.add(at(current, 'language'), `duplicates variant language "${language}"`);
    seen.add(language);
    const variant = { language };
    if (object.title !== undefined) variant.title = context.text(object.title, at(current, 'title'), { max: MAX_TITLE_LENGTH });
    if (object.summary !== undefined) variant.summary = context.text(object.summary, at(current, 'summary'), { max: MAX_SUMMARY_LENGTH });
    if (object.sections !== undefined) {
      variant.sections = [];
      for (const [sectionIndex, section] of context.list(object.sections, at(current, 'sections'), { required: true }).entries()) {
        const normalized = normalizeSection(context, section, itemPath(at(current, 'sections'), sectionIndex), language);
        if (normalized) variant.sections.push(normalized);
      }
    }
    if (object.checkpoint !== undefined) {
      variant.checkpoint = normalizeCheckpoint(context, object.checkpoint, at(current, 'checkpoint'), language);
    }
    variants.push(variant);
  }
  return variants;
}

function normalizeTutorial(context, value, path, packLanguage, packLevel) {
  const object = context.object(value, path);
  if (!object) return null;
  const id = context.slug(object.id, at(path, 'id'));
  const language = object.language === undefined
    ? packLanguage
    : languageValue(context, object.language, at(path, 'language'), packLanguage);
  const level = context.text(object.level, at(path, 'level'), { required: false, fallback: packLevel, max: 20 });
  if (level && !LEVEL_SET.has(level)) context.add(at(path, 'level'), 'must be beginner, intermediate, or advanced');
  const minutes = context.integer(object.minutes, at(path, 'minutes'), { min: 1, max: 10000, fallback: 8 });
  const objectives = stringList(context, object.objectives, at(path, 'objectives'), { required: true, unique: true });
  if (!objectives.length) context.add(at(path, 'objectives'), 'needs at least one objective');

  const sections = [];
  for (const [index, section] of context.list(object.sections, at(path, 'sections'), { required: true }).entries()) {
    const normalized = normalizeSection(context, section, itemPath(at(path, 'sections'), index), language);
    if (normalized) sections.push(normalized);
  }
  if (!sections.length) context.add(at(path, 'sections'), 'needs at least one section');

  const checkpoint = normalizeCheckpoint(context, object.checkpoint, at(path, 'checkpoint'), language);
  const linked = [];
  let primaryProblem = '';
  if (object.problem !== undefined && object.problem !== null && object.problem !== '') {
    primaryProblem = context.slug(object.problem, at(path, 'problem'));
    linked.push(primaryProblem);
  }
  for (const [index, problem] of context.list(object.problems, at(path, 'problems')).entries()) {
    const problemId = context.slug(problem, itemPath(at(path, 'problems'), index));
    if (problemId) linked.push(problemId);
  }
  const problems = uniqueStrings(linked.filter(Boolean));
  if (primaryProblem && problems[0] !== primaryProblem) problems.unshift(primaryProblem);

  const prerequisites = context.list(object.prerequisites, at(path, 'prerequisites'))
    .map((item, index) => context.slug(item, itemPath(at(path, 'prerequisites'), index)))
    .filter(Boolean);
  const uniquePrerequisites = [...new Set(prerequisites)];
  if (uniquePrerequisites.includes(id)) context.add(at(path, 'prerequisites'), 'cannot include the tutorial itself');

  const conceptIdsPath = at(path, 'conceptIds');
  const conceptIds = context.list(object.conceptIds, conceptIdsPath)
    .map((item, index) => context.slug(item, itemPath(conceptIdsPath, index)))
    .filter(Boolean);
  const uniqueConceptIds = [...new Set(conceptIds)];

  const rawSteps = context.list(object.steps, at(path, 'steps'));
  const steps = [];
  const stepIds = new Set();
  for (const [index, item] of rawSteps.entries()) {
    const current = itemPath(at(path, 'steps'), index);
    const step = normalizeStep(context, item, current);
    if (!step) continue;
    if (stepIds.has(step.id)) context.add(at(current, 'id'), `duplicates step id "${step.id}"`);
    stepIds.add(step.id);
    steps.push(step);
  }
  if (rawSteps.length) {
    const types = new Set(steps.map(step => step.type));
    if (!types.has('predict')) context.add(at(path, 'steps'), 'needs at least one predict step');
    if (!types.has('trace')) context.add(at(path, 'steps'), 'needs at least one trace step');
    if (!types.has('debug') && !types.has('build') && !types.has('quiz')) {
      context.add(at(path, 'steps'), 'needs at least one debug, build, or quiz step');
    }
  }

  const traceFixtures = [];
  const fixtureIds = new Set();
  for (const [index, item] of context.list(object.traceFixtures, at(path, 'traceFixtures')).entries()) {
    const current = itemPath(at(path, 'traceFixtures'), index);
    const fixture = normalizeTraceFixture(context, item, current, language);
    if (!fixture) continue;
    if (fixtureIds.has(fixture.id)) context.add(at(current, 'id'), `duplicates trace fixture id "${fixture.id}"`);
    fixtureIds.add(fixture.id);
    traceFixtures.push(fixture);
  }

  const practice = [];
  const practiceIds = new Set();
  for (const [index, item] of context.list(object.practice, at(path, 'practice')).entries()) {
    const current = itemPath(at(path, 'practice'), index);
    const itemPractice = normalizePractice(context, item, current, language);
    if (!itemPractice) continue;
    if (practiceIds.has(itemPractice.id)) context.add(at(current, 'id'), `duplicates practice id "${itemPractice.id}"`);
    practiceIds.add(itemPractice.id);
    practice.push(itemPractice);
  }

  const hints = [];
  const hintsPath = at(path, 'hints');
  for (const [index, item] of context.list(object.hints, hintsPath).entries()) {
    const hint = normalizeHint(context, item, itemPath(hintsPath, index));
    if (hint) hints.push(hint);
  }
  if (rawSteps.length || practice.length) {
    const levels = new Set(hints.map(hint => hint.level));
    if (levels.size < 2) context.add(hintsPath, 'needs at least two hints with distinct levels when the tutorial has steps or practice');
    if (hints.length && hints.every(hint => hint.level === 4)) {
      context.add(hintsPath, 'needs a hint below level 4 before reveal');
    }
  }

  const variants = normalizeVariants(context, object.variants, at(path, 'variants'), language);

  return {
    id,
    title: context.text(object.title, at(path, 'title'), { max: MAX_TITLE_LENGTH }),
    summary: context.text(object.summary, at(path, 'summary'), { max: MAX_SUMMARY_LENGTH }),
    language,
    level: LEVEL_SET.has(level) ? level : packLevel,
    minutes: Number.isInteger(minutes) && minutes > 0 ? minutes : 8,
    tags: stringList(context, object.tags, at(path, 'tags'), { unique: true }),
    objectives,
    prerequisites: uniquePrerequisites,
    sections,
    checkpoint,
    problem: problems[0] || null,
    problems,
    references: normalizeReferences(context, object.references, at(path, 'references')),
    metadata: normalizeMetadata(context, object.metadata, at(path, 'metadata')),
    conceptIds: uniqueConceptIds,
    steps,
    traceFixtures,
    practice,
    hints,
    variants
  };
}

function normalizeCodeMap(context, value, path) {
  if (value === undefined || value === null) return undefined;
  const object = context.object(value, path);
  if (!object) return undefined;
  const result = {};
  for (const [language, source] of Object.entries(object)) {
    if (!SLUG_PATTERN.test(language)) {
      context.add(at(path, language), 'key must be a lowercase language id');
      continue;
    }
    result[language] = context.raw(source, at(path, language));
  }
  return result;
}

function normalizeExamples(context, value, path) {
  const items = context.list(value, path);
  const examples = [];
  for (const [index, item] of items.entries()) {
    const current = itemPath(path, index);
    const object = context.object(item, current);
    if (!object) continue;
    if (!Object.hasOwn(object, 'input') || !Object.hasOwn(object, 'output')) {
      context.add(current, 'needs input and output');
      continue;
    }
    const explanation = context.text(object.explanation, at(current, 'explanation'), { required: false, max: MAX_TEXT_LENGTH });
    const example = {
      input: context.json(object.input, at(current, 'input')),
      output: context.json(object.output, at(current, 'output'))
    };
    if (explanation) example.explanation = explanation;
    examples.push(example);
  }
  return examples;
}

function normalizeProblem(context, value, path, packLanguage) {
  const object = context.object(value, path);
  if (!object) return null;
  const id = context.slug(object.id, at(path, 'id'));
  const difficultyText = context.text(object.difficulty, at(path, 'difficulty'), { max: 20 });
  const difficulty = DIFFICULTY_BY_KEY.get(difficultyText.toLowerCase());
  if (!difficulty) context.add(at(path, 'difficulty'), 'must be Easy, Medium, or Hard');

  const params = [];
  for (const [index, param] of context.list(object.params, at(path, 'params'), { required: true }).entries()) {
    const current = itemPath(at(path, 'params'), index);
    const paramObject = context.object(param, current);
    if (!paramObject) continue;
    const name = context.text(paramObject.name, at(current, 'name'), {
      pattern: IDENTIFIER_PATTERN,
      patternMessage: 'must be a valid identifier'
    });
    const type = context.text(paramObject.type, at(current, 'type'), {
      pattern: TYPE_PATTERN,
      patternMessage: 'must be a type such as integer or string[]'
    });
    const description = context.text(paramObject.description, at(current, 'description'), { required: false, max: MAX_SUMMARY_LENGTH });
    if (name && type) params.push(description ? { name, type, description } : { name, type });
  }
  const names = new Set();
  for (const [index, param] of params.entries()) {
    if (names.has(param.name)) context.add(at(itemPath(at(path, 'params'), index), 'name'), `duplicates parameter "${param.name}"`);
    names.add(param.name);
  }

  const returnsObject = context.object(object.returns, at(path, 'returns'));
  const returnType = returnsObject
    ? context.text(returnsObject.type, at(path, 'returns.type'), {
      pattern: TYPE_PATTERN,
      patternMessage: 'must be a type such as integer or string[]'
    })
    : '';
  const returnDescription = returnsObject
    ? context.text(returnsObject.description, at(path, 'returns.description'), { required: false, max: MAX_SUMMARY_LENGTH })
    : '';

  const tests = [];
  for (const [index, test] of context.list(object.tests, at(path, 'tests'), { required: true }).entries()) {
    const current = itemPath(at(path, 'tests'), index);
    const testObject = context.object(test, current);
    if (!testObject) continue;
    if (!Array.isArray(testObject.args)) {
      context.add(at(current, 'args'), 'must be an array');
      continue;
    }
    if (testObject.args.length !== params.length) {
      context.add(at(current, 'args'), `needs exactly ${params.length} argument${params.length === 1 ? '' : 's'}`);
    }
    if (!Object.hasOwn(testObject, 'expected')) {
      context.add(current, 'needs an expected value');
      continue;
    }
    const normalized = {
      args: context.json(testObject.args, at(current, 'args')),
      expected: context.json(testObject.expected, at(current, 'expected'))
    };
    const name = context.text(testObject.name, at(current, 'name'), { required: false, max: MAX_TITLE_LENGTH });
    if (name) normalized.name = name;
    if (testObject.hidden !== undefined) normalized.hidden = context.boolean(testObject.hidden, at(current, 'hidden'), false);
    tests.push(normalized);
  }
  if (!tests.length) context.add(at(path, 'tests'), 'needs at least one test');

  const snippets = normalizeCodeMap(context, object.snippets, at(path, 'snippets'));
  const solutions = normalizeCodeMap(context, object.solutions, at(path, 'solutions'));

  const problem = {
    id,
    title: context.text(object.title, at(path, 'title'), { max: MAX_TITLE_LENGTH }),
    statement: context.text(object.statement, at(path, 'statement'), { max: MAX_TEXT_LENGTH }),
    difficulty: difficulty || 'Easy',
    functionName: context.text(object.functionName, at(path, 'functionName'), {
      pattern: IDENTIFIER_PATTERN,
      patternMessage: 'must be an identifier'
    }),
    params,
    returns: returnDescription ? { type: returnType, description: returnDescription } : { type: returnType },
    tags: stringList(context, object.tags, at(path, 'tags'), { unique: true }),
    language: object.language === undefined || object.language === ''
      ? ''
      : languageValue(context, object.language, at(path, 'language'), packLanguage),
    examples: normalizeExamples(context, object.examples, at(path, 'examples')),
    constraints: stringList(context, object.constraints, at(path, 'constraints')),
    hints: stringList(context, object.hints, at(path, 'hints')),
    followUps: stringList(context, object.followUps, at(path, 'followUps')),
    explanation: context.text(object.explanation, at(path, 'explanation'), { required: false, max: MAX_TEXT_LENGTH }),
    tests,
    references: normalizeReferences(context, object.references, at(path, 'references')),
    metadata: normalizeMetadata(context, object.metadata, at(path, 'metadata'))
  };
  if (object.timeLimitMs !== undefined) {
    problem.timeLimitMs = context.integer(object.timeLimitMs, at(path, 'timeLimitMs'), { min: 1 });
  }
  if (object.memoryLimitMb !== undefined) {
    problem.memoryLimitMb = context.integer(object.memoryLimitMb, at(path, 'memoryLimitMb'), { min: 1 });
  }
  if (object.starter !== undefined) problem.starter = context.raw(object.starter, at(path, 'starter'), { required: false });
  if (object.solution !== undefined) problem.solution = context.raw(object.solution, at(path, 'solution'), { required: false });
  if (snippets !== undefined) problem.snippets = snippets;
  if (solutions !== undefined) problem.solutions = solutions;
  return problem;
}

function normalizeProblemSet(context, value, path, packLevel) {
  const object = context.object(value, path);
  if (!object) return null;
  const id = context.slug(object.id, at(path, 'id'));
  const rawProblems = object.problemIds !== undefined ? object.problemIds : object.problems;
  const problemIds = context.list(rawProblems, at(path, 'problemIds'), { required: true })
    .map((item, index) => context.slug(item, itemPath(at(path, 'problemIds'), index)))
    .filter(Boolean);
  const uniqueProblems = [...new Set(problemIds)];
  if (!uniqueProblems.length) context.add(at(path, 'problemIds'), 'needs at least one problem');
  if (uniqueProblems.length !== problemIds.length) context.add(at(path, 'problemIds'), 'must not contain duplicates');
  const level = context.text(object.level, at(path, 'level'), { required: false, fallback: packLevel, max: 20 });
  if (level && !LEVEL_SET.has(level)) context.add(at(path, 'level'), 'must be beginner, intermediate, or advanced');
  const order = context.text(object.order, at(path, 'order'), { required: false, fallback: 'fixed', max: 20 }).toLowerCase();
  if (order && !['fixed', 'random'].includes(order)) context.add(at(path, 'order'), 'must be fixed or random');
  const problemSet = {
    id,
    title: context.text(object.title, at(path, 'title'), { max: MAX_TITLE_LENGTH }),
    description: context.text(object.description, at(path, 'description'), { required: false, max: MAX_SUMMARY_LENGTH }),
    level: LEVEL_SET.has(level) ? level : packLevel,
    tags: stringList(context, object.tags, at(path, 'tags'), { unique: true }),
    problemIds: uniqueProblems,
    order: ['fixed', 'random'].includes(order) ? order : 'fixed',
    metadata: normalizeMetadata(context, object.metadata, at(path, 'metadata'))
  };
  if (object.timeLimitMinutes !== undefined) {
    problemSet.timeLimitMinutes = context.integer(object.timeLimitMinutes, at(path, 'timeLimitMinutes'), { min: 1, max: 10000 });
  }
  if (object.passingScore !== undefined) {
    problemSet.passingScore = context.number(object.passingScore, at(path, 'passingScore'), { min: 0, max: 100 });
  }
  return problemSet;
}

function normalizeStage(context, value, path, index) {
  const object = context.object(value, path);
  if (!object) return null;
  const id = object.id === undefined
    ? `stage-${index + 1}`
    : context.slug(object.id, at(path, 'id'));
  const tutorialItems = object.tutorials ?? object.lessons;
  return {
    id,
    title: context.text(object.title, at(path, 'title'), { required: false, fallback: `Stage ${index + 1}`, max: MAX_TITLE_LENGTH }),
    summary: context.text(object.summary, at(path, 'summary'), { required: false, max: MAX_SUMMARY_LENGTH }),
    tutorials: context.list(tutorialItems, at(path, 'tutorials'))
      .map((item, itemIndex) => context.slug(item, itemPath(at(path, 'tutorials'), itemIndex)))
      .filter(Boolean),
    problems: context.list(object.problems, at(path, 'problems'))
      .map((item, itemIndex) => context.slug(item, itemPath(at(path, 'problems'), itemIndex)))
      .filter(Boolean),
    problemSets: context.list(object.problemSets ?? object.sets, at(path, 'problemSets'))
      .map((item, itemIndex) => context.slug(item, itemPath(at(path, 'problemSets'), itemIndex)))
      .filter(Boolean)
  };
}

function normalizePath(context, value, path, packLanguage, packLevel) {
  const object = context.object(value, path);
  if (!object) return null;
  const id = context.slug(object.id, at(path, 'id'));
  const level = context.text(object.level, at(path, 'level'), { required: false, fallback: packLevel, max: 20 });
  if (level && !LEVEL_SET.has(level)) context.add(at(path, 'level'), 'must be beginner, intermediate, or advanced');
  const rawStages = object.stages === undefined
    ? [{ title: 'Start here', tutorials: object.tutorials, problems: object.problems, problemSets: object.problemSets }]
    : context.list(object.stages, at(path, 'stages'), { required: true });
  if (!rawStages.length) context.add(at(path, 'stages'), 'needs at least one stage');
  const stages = [];
  const stageIds = new Set();
  for (const [index, stage] of rawStages.entries()) {
    const normalized = normalizeStage(context, stage, itemPath(at(path, 'stages'), index), index);
    if (!normalized) continue;
    if (stageIds.has(normalized.id)) {
      context.add(at(itemPath(at(path, 'stages'), index), 'id'), `duplicates stage id "${normalized.id}"`);
    }
    stageIds.add(normalized.id);
    stages.push(normalized);
  }

  const tutorialIds = [];
  const seenTutorials = new Set();
  for (const stage of stages) {
    for (const tutorialId of stage.tutorials) {
      if (seenTutorials.has(tutorialId)) {
        context.add(at(path, 'stages'), `lists tutorial "${tutorialId}" more than once`);
        continue;
      }
      seenTutorials.add(tutorialId);
      tutorialIds.push(tutorialId);
    }
  }
  const explicitProblemIds = [...new Set(stages.flatMap(stage => stage.problems))];
  const problemSetIds = [...new Set(stages.flatMap(stage => stage.problemSets))];
  if (!tutorialIds.length && !explicitProblemIds.length && !problemSetIds.length) {
    context.add(path, 'needs at least one tutorial, problem, or problem set');
  }
  return {
    id,
    title: context.text(object.title, at(path, 'title'), { max: MAX_TITLE_LENGTH }),
    summary: context.text(object.summary, at(path, 'summary'), { required: false, max: MAX_SUMMARY_LENGTH }),
    language: object.language === undefined
      ? packLanguage
      : languageValue(context, object.language, at(path, 'language'), packLanguage),
    level: LEVEL_SET.has(level) ? level : packLevel,
    tags: stringList(context, object.tags, at(path, 'tags'), { unique: true }),
    stages,
    tutorialIds,
    problemIds: explicitProblemIds,
    problemSetIds
  };
}

function normalizeGlossary(context, value, path) {
  const items = context.list(value, path);
  const glossary = [];
  const terms = new Set();
  for (const [index, item] of items.entries()) {
    const current = itemPath(path, index);
    const object = context.object(item, current);
    if (!object) continue;
    const term = context.text(object.term, at(current, 'term'), { max: 100 });
    const definition = context.text(object.definition, at(current, 'definition'), { max: MAX_SUMMARY_LENGTH });
    const aliases = stringList(context, object.aliases, at(current, 'aliases'), { unique: true });
    const seeAlso = stringList(context, object.seeAlso, at(current, 'seeAlso'), { unique: true });
    if (!term || !definition) continue;
    const key = term.toLowerCase();
    if (terms.has(key)) context.add(at(current, 'term'), `duplicates glossary term "${term}"`);
    terms.add(key);
    glossary.push({ term, definition, aliases, seeAlso });
  }
  const known = new Set(glossary.map(item => item.term.toLowerCase()));
  for (const [index, item] of glossary.entries()) {
    for (const [seeIndex, see] of item.seeAlso.entries()) {
      if (!known.has(see.toLowerCase())) {
        context.add(itemPath(at(itemPath(path, index), 'seeAlso'), seeIndex), `references missing glossary term "${see}"`);
      }
    }
  }
  return glossary;
}

function normalizeCommandTest(context, value, path, { withHidden = false } = {}) {
  const object = context.object(value, path);
  if (!object) return null;
  const test = {
    name: context.text(object.name, at(path, 'name'), { max: MAX_TITLE_LENGTH }),
    command: context.text(object.command, at(path, 'command'), { max: MAX_SUMMARY_LENGTH })
  };
  if (withHidden) test.hidden = context.boolean(object.hidden, at(path, 'hidden'), false);
  return test;
}

function normalizeProject(context, value, path, packLanguage) {
  const object = context.object(value, path);
  if (!object) return null;
  const language = object.language === undefined || object.language === null || object.language === ''
    ? packLanguage
    : languageValue(context, object.language, at(path, 'language'), packLanguage);
  const milestonesPath = at(path, 'milestones');
  const milestones = [];
  const milestoneIds = new Set();
  for (const [index, item] of context.list(object.milestones, milestonesPath, { required: true }).entries()) {
    const current = itemPath(milestonesPath, index);
    const milestoneObject = context.object(item, current);
    if (!milestoneObject) continue;
    const id = context.slug(milestoneObject.id, at(current, 'id'));
    if (id && milestoneIds.has(id)) context.add(at(current, 'id'), `duplicates milestone id "${id}"`);
    milestoneIds.add(id);
    const milestoneTestsPath = at(current, 'tests');
    const tests = [];
    for (const [testIndex, testItem] of context.list(milestoneObject.tests, milestoneTestsPath).entries()) {
      const test = normalizeCommandTest(context, testItem, itemPath(milestoneTestsPath, testIndex));
      if (test) tests.push(test);
    }
    milestones.push({
      id,
      title: context.text(milestoneObject.title, at(current, 'title'), { max: MAX_TITLE_LENGTH }),
      doneWhen: context.text(milestoneObject.doneWhen, at(current, 'doneWhen'), { max: MAX_SUMMARY_LENGTH }),
      tests,
      reflectionPrompt: context.text(milestoneObject.reflectionPrompt, at(current, 'reflectionPrompt'), { required: false, max: MAX_SUMMARY_LENGTH })
    });
  }
  if (!milestones.length) context.add(milestonesPath, 'needs at least one milestone');
  const testsPath = at(path, 'tests');
  const tests = [];
  for (const [index, item] of context.list(object.tests, testsPath).entries()) {
    const test = normalizeCommandTest(context, item, itemPath(testsPath, index), { withHidden: true });
    if (test) tests.push(test);
  }
  const rubric = stringList(context, object.rubric, at(path, 'rubric'));
  if (!rubric.length) context.add(at(path, 'rubric'), 'needs at least one rubric item');
  const artifactPath = at(path, 'artifact');
  const artifact = context.object(object.artifact, artifactPath) || {};
  const project = {
    id: context.slug(object.id, at(path, 'id')),
    title: context.text(object.title, at(path, 'title'), { max: MAX_TITLE_LENGTH }),
    goal: context.text(object.goal, at(path, 'goal'), { max: MAX_TEXT_LENGTH }),
    language,
    conceptIds: context.list(object.conceptIds, at(path, 'conceptIds'))
      .map((item, index) => context.slug(item, itemPath(at(path, 'conceptIds'), index)))
      .filter(Boolean),
    milestones,
    tests,
    rubric,
    artifact: {
      type: context.text(artifact.type, at(artifactPath, 'type'), { required: false, fallback: 'artifact', max: 40 }) || 'artifact',
      description: context.text(artifact.description, at(artifactPath, 'description'), { max: MAX_SUMMARY_LENGTH })
    },
    tools: stringList(context, object.tools, at(path, 'tools'))
  };
  if (object.estimateMinutes !== undefined && object.estimateMinutes !== null) {
    project.estimateMinutes = context.integer(object.estimateMinutes, at(path, 'estimateMinutes'), { min: 1, max: 100000 });
  }
  return project;
}

function normalizeMedia(context, value, path) {
  const object = context.object(value, path);
  if (!object) return null;
  const type = context.text(object.type, at(path, 'type'), { required: true, max: 30 });
  if (type && !MEDIA_TYPE_SET.has(type)) context.add(at(path, 'type'), `must be one of ${MEDIA_TYPES.join(', ')}`);
  const normalizedType = MEDIA_TYPE_SET.has(type) ? type : 'diagram';
  const narration = normalizedType === 'narration';
  return {
    id: context.slug(object.id, at(path, 'id')),
    type: normalizedType,
    alt: context.text(object.alt, at(path, 'alt'), { required: !narration, max: MAX_SUMMARY_LENGTH }),
    caption: context.text(object.caption, at(path, 'caption'), { required: false, max: MAX_SUMMARY_LENGTH }),
    transcript: context.text(object.transcript, at(path, 'transcript'), { required: narration, max: MAX_TEXT_LENGTH }),
    captions: context.text(object.captions, at(path, 'captions'), { required: false, max: MAX_TEXT_LENGTH }),
    src: context.text(object.src, at(path, 'src'), { required: false, max: 2000 }),
    tutorialId: optionalSlug(context, object.tutorialId, at(path, 'tutorialId'))
  };
}

function normalizeReview(context, value, path) {
  const object = context.object(value, path);
  if (!object) return null;
  const kind = context.text(object.kind, at(path, 'kind'), { required: true, max: 30 });
  if (kind && !REVIEW_KIND_SET.has(kind)) context.add(at(path, 'kind'), `must be one of ${REVIEW_KINDS.join(', ')}`);
  const normalizedKind = REVIEW_KIND_SET.has(kind) ? kind : 'explain';
  const options = stringList(context, object.options, at(path, 'options'));
  let answer;
  if (normalizedKind === 'quiz') {
    if (options.length < 2) context.add(at(path, 'options'), 'needs at least two options for a quiz review');
    let rawAnswer = object.answer;
    if (typeof rawAnswer === 'string' && /^[A-Za-z]$/.test(rawAnswer)) {
      rawAnswer = rawAnswer.toUpperCase().charCodeAt(0) - 65;
    }
    if (!Number.isInteger(rawAnswer) || rawAnswer < 0 || rawAnswer >= options.length) {
      context.add(at(path, 'answer'), 'must be the zero-based index of a correct option');
      answer = 0;
    } else answer = rawAnswer;
  } else {
    answer = context.text(object.answer, at(path, 'answer'), { max: MAX_TEXT_LENGTH });
  }
  const review = {
    id: context.slug(object.id, at(path, 'id')),
    tutorialId: optionalSlug(context, object.tutorialId, at(path, 'tutorialId')),
    conceptId: optionalSlug(context, object.conceptId, at(path, 'conceptId')),
    kind: normalizedKind,
    prompt: context.text(object.prompt, at(path, 'prompt'), { max: MAX_TEXT_LENGTH }),
    answer,
    options
  };
  if (object.intervalDays !== undefined && object.intervalDays !== null) {
    review.intervalDays = context.integer(object.intervalDays, at(path, 'intervalDays'), { min: 1, max: 3650 });
  }
  return review;
}

function validateReferences(context, pack) {
  const tutorialById = new Map();
  const problemById = new Map();
  const setById = new Map();
  const conceptById = new Map();
  const projectById = new Map();
  const allIds = new Map();

  const collect = (items, kind, basePath, map) => {
    for (const [index, item] of items.entries()) {
      const current = itemPath(basePath, index);
      if (!item || !item.id) continue;
      if (allIds.has(item.id)) {
        context.add(at(current, 'id'), `duplicates ${kind} id "${item.id}" already used by ${allIds.get(item.id)}`);
        continue;
      }
      allIds.set(item.id, kind);
      if (map) map.set(item.id, item);
    }
  };
  collect(pack.concepts, 'concept', 'concepts', conceptById);
  collect(pack.tutorials, 'tutorial', 'tutorials', tutorialById);
  collect(pack.problems, 'problem', 'problems', problemById);
  collect(pack.problemSets, 'problem set', 'problemSets', setById);
  collect(pack.paths, 'path', 'paths', null);
  collect(pack.projects, 'project', 'projects', projectById);
  collect(pack.media, 'media', 'media', null);
  collect(pack.review, 'review', 'review', null);

  const checkConceptRef = (value, path) => {
    if (value && !conceptById.has(value)) context.add(path, `references missing concept "${value}"`);
  };

  for (const [index, concept] of pack.concepts.entries()) {
    const current = itemPath('concepts', index);
    for (const [prereqIndex, prereq] of concept.prerequisites.entries()) {
      if (prereq === concept.id) {
        context.add(itemPath(at(current, 'prerequisites'), prereqIndex), 'cannot list itself');
      } else if (!conceptById.has(prereq)) {
        context.add(itemPath(at(current, 'prerequisites'), prereqIndex), `references missing concept "${prereq}"`);
      }
    }
  }
  const conceptState = new Map();
  const conceptStack = [];
  const visitConcept = (id, path) => {
    const status = conceptState.get(id);
    if (status === 2) return;
    if (status === 1) {
      const start = conceptStack.indexOf(id);
      const cycle = [...conceptStack.slice(start < 0 ? 0 : start), id];
      context.add(at(path, 'prerequisites'), `creates a cycle: ${cycle.join(' -> ')}`);
      return;
    }
    conceptState.set(id, 1);
    conceptStack.push(id);
    const concept = conceptById.get(id);
    for (const prereq of concept ? concept.prerequisites : []) {
      if (conceptById.has(prereq) && prereq !== id) visitConcept(prereq, path);
    }
    conceptStack.pop();
    conceptState.set(id, 2);
  };
  for (const [index, concept] of pack.concepts.entries()) visitConcept(concept.id, itemPath('concepts', index));

  for (const [index, tutorial] of pack.tutorials.entries()) {
    const current = itemPath('tutorials', index);
    for (const [problemIndex, problemId] of tutorial.problems.entries()) {
      if (!problemById.has(problemId)) {
        context.add(itemPath(at(current, 'problems'), problemIndex), `references missing problem "${problemId}"`);
      }
    }
    for (const [prereqIndex, prereq] of tutorial.prerequisites.entries()) {
      if (!tutorialById.has(prereq)) {
        context.add(itemPath(at(current, 'prerequisites'), prereqIndex), `references missing tutorial "${prereq}"`);
      }
    }
    for (const [conceptIndex, conceptId] of tutorial.conceptIds.entries()) {
      checkConceptRef(conceptId, itemPath(at(current, 'conceptIds'), conceptIndex));
    }
    for (const [stepIndex, step] of tutorial.steps.entries()) {
      if (step.conceptId) checkConceptRef(step.conceptId, at(itemPath(at(current, 'steps'), stepIndex), 'conceptId'));
    }
    for (const [fixtureIndex, fixture] of tutorial.traceFixtures.entries()) {
      if (fixture.conceptId) checkConceptRef(fixture.conceptId, at(itemPath(at(current, 'traceFixtures'), fixtureIndex), 'conceptId'));
    }
    for (const [practiceIndex, item] of tutorial.practice.entries()) {
      if (item.conceptId) checkConceptRef(item.conceptId, at(itemPath(at(current, 'practice'), practiceIndex), 'conceptId'));
    }
  }

  for (const [index, project] of pack.projects.entries()) {
    const current = itemPath('projects', index);
    for (const [conceptIndex, conceptId] of project.conceptIds.entries()) {
      checkConceptRef(conceptId, itemPath(at(current, 'conceptIds'), conceptIndex));
    }
  }

  for (const [index, media] of pack.media.entries()) {
    const current = itemPath('media', index);
    if (media.tutorialId && !tutorialById.has(media.tutorialId)) {
      context.add(at(current, 'tutorialId'), `references missing tutorial "${media.tutorialId}"`);
    }
  }

  for (const [index, review] of pack.review.entries()) {
    const current = itemPath('review', index);
    if (review.tutorialId && !tutorialById.has(review.tutorialId)) {
      context.add(at(current, 'tutorialId'), `references missing tutorial "${review.tutorialId}"`);
    }
    if (review.conceptId) checkConceptRef(review.conceptId, at(current, 'conceptId'));
  }

  const state = new Map();
  const stack = [];
  const visit = (tutorial, path) => {
    if (state.get(tutorial.id) === 2) return;
    if (state.get(tutorial.id) === 1) {
      const start = stack.indexOf(tutorial.id);
      const cycle = [...stack.slice(start < 0 ? 0 : start), tutorial.id];
      context.add(at(path, 'prerequisites'), `creates a cycle: ${cycle.join(' -> ')}`);
      return;
    }
    state.set(tutorial.id, 1);
    stack.push(tutorial.id);
    for (const prereq of tutorial.prerequisites) {
      const target = tutorialById.get(prereq);
      if (target && target.id !== tutorial.id) visit(target, path);
    }
    stack.pop();
    state.set(tutorial.id, 2);
  };
  for (const [index, tutorial] of pack.tutorials.entries()) {
    visit(tutorial, itemPath('tutorials', index));
  }

  for (const [index, problemSet] of pack.problemSets.entries()) {
    for (const [problemIndex, problemId] of problemSet.problemIds.entries()) {
      if (!problemById.has(problemId)) {
        context.add(itemPath(at(itemPath('problemSets', index), 'problemIds'), problemIndex), `references missing problem "${problemId}"`);
      }
    }
  }

  const tutorialOwner = new Map();
  for (const [index, path] of pack.paths.entries()) {
    for (const tutorialId of path.tutorialIds) {
      if (!tutorialById.has(tutorialId)) {
        context.add(at(itemPath('paths', index), 'stages'), `references missing tutorial "${tutorialId}"`);
        continue;
      }
      if (tutorialOwner.has(tutorialId)) {
        context.add(at(itemPath('paths', index), 'stages'), `puts tutorial "${tutorialId}" in more than one path (already in "${tutorialOwner.get(tutorialId)}")`);
      } else {
        tutorialOwner.set(tutorialId, path.id);
      }
    }
    for (const problemId of path.problemIds) {
      if (!problemById.has(problemId)) {
        context.add(at(itemPath('paths', index), 'stages'), `references missing problem "${problemId}"`);
      }
    }
    for (const setId of path.problemSetIds) {
      if (!setById.has(setId)) {
        context.add(at(itemPath('paths', index), 'stages'), `references missing problem set "${setId}"`);
      }
    }
    const expanded = new Set(path.problemIds);
    for (const tutorialId of path.tutorialIds) {
      const tutorial = tutorialById.get(tutorialId);
      if (tutorial) for (const problemId of tutorial.problems) expanded.add(problemId);
    }
    for (const setId of path.problemSetIds) {
      const problemSet = setById.get(setId);
      if (problemSet) for (const problemId of problemSet.problemIds) expanded.add(problemId);
    }
    path.problemIds = [...expanded];
  }

  if (pack.paths.length && pack.tutorials.length) {
    for (const [index, tutorial] of pack.tutorials.entries()) {
      if (!tutorialOwner.has(tutorial.id)) {
        context.add(at(itemPath('tutorials', index), 'id'), 'is not in any path; add it to a path or remove it');
      }
    }
  }
}

function assertContext(context) {
  if (context.issues.length) throw new LearningPackError(context.issues);
}

/** Validate a normalized or draft pack and return plain data. */
export function defineLearningPack(input) {
  if (!plainObject(input)) throw new LearningPackError([{ path: '', message: 'Learning pack must be a JSON object' }]);
  const context = createContext();
  if (input.format !== undefined && input.format !== LEARNING_PACK_FORMAT) {
    context.add('format', `must be "${LEARNING_PACK_FORMAT}"`);
  }
  const version = input.version === undefined || input.version === null ? LEARNING_PACK_VERSION : input.version;
  if (version !== 1 && version !== 2) {
    context.add('version', 'must be 1 or 2');
  }

  const id = context.slug(input.id, 'id');
  const title = context.text(input.title, 'title', { max: MAX_TITLE_LENGTH });
  const description = context.text(input.description, 'description', { required: false, max: MAX_SUMMARY_LENGTH });
  const language = input.language === undefined ? 'ruby' : languageValue(context, input.language, 'language', 'ruby');
  const levelText = context.text(input.level, 'level', { required: false, fallback: 'beginner', max: 20 });
  if (levelText && !LEVEL_SET.has(levelText)) context.add('level', 'must be beginner, intermediate, or advanced');
  const level = LEVEL_SET.has(levelText) ? levelText : 'beginner';
  const revision = context.integer(input.revision, 'revision', { min: 1, fallback: 1 });
  const createdAt = context.text(input.createdAt, 'createdAt', { required: false, max: 10 });
  const updatedAt = context.text(input.updatedAt, 'updatedAt', { required: false, max: 10 });
  for (const [name, value] of [['createdAt', createdAt], ['updatedAt', updatedAt]]) {
    if (!value) continue;
    const date = new Date(value + 'T00:00:00Z');
    if (!DATE_PATTERN.test(value) || Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
      context.add(name, 'must be a real date in YYYY-MM-DD form');
    }
  }
  if (createdAt && updatedAt && createdAt > updatedAt) context.add('updatedAt', 'must not be earlier than createdAt');

  const tutorials = [];
  for (const [index, item] of context.list(input.tutorials, 'tutorials').entries()) {
    const tutorial = normalizeTutorial(context, item, itemPath('tutorials', index), language, level);
    if (tutorial) tutorials.push(tutorial);
  }
  const problems = [];
  for (const [index, item] of context.list(input.problems, 'problems').entries()) {
    const problem = normalizeProblem(context, item, itemPath('problems', index), language);
    if (problem) problems.push(problem);
  }
  const problemSets = [];
  for (const [index, item] of context.list(input.problemSets, 'problemSets').entries()) {
    const problemSet = normalizeProblemSet(context, item, itemPath('problemSets', index), level);
    if (problemSet) problemSets.push(problemSet);
  }
  const paths = [];
  for (const [index, item] of context.list(input.paths, 'paths').entries()) {
    const path = normalizePath(context, item, itemPath('paths', index), language, level);
    if (path) paths.push(path);
  }
  const glossary = normalizeGlossary(context, input.glossary, 'glossary');
  const concepts = [];
  for (const [index, item] of context.list(input.concepts, 'concepts').entries()) {
    const concept = normalizeConcept(context, item, itemPath('concepts', index));
    if (concept) concepts.push(concept);
  }
  const projects = [];
  for (const [index, item] of context.list(input.projects, 'projects').entries()) {
    const project = normalizeProject(context, item, itemPath('projects', index), language);
    if (project) projects.push(project);
  }
  const media = [];
  for (const [index, item] of context.list(input.media, 'media').entries()) {
    const mediaItem = normalizeMedia(context, item, itemPath('media', index));
    if (mediaItem) media.push(mediaItem);
  }
  const review = [];
  for (const [index, item] of context.list(input.review, 'review').entries()) {
    const reviewItem = normalizeReview(context, item, itemPath('review', index));
    if (reviewItem) review.push(reviewItem);
  }
  if (!tutorials.length && !problems.length && !problemSets.length) {
    context.add('', 'needs at least one tutorial, problem, or problem set');
  }

  const pack = {
    format: LEARNING_PACK_FORMAT,
    version: version === 1 ? 1 : LEARNING_PACK_VERSION,
    id,
    title,
    description,
    language,
    level,
    tags: stringList(context, input.tags, 'tags', { unique: true }),
    authors: normalizeAuthors(context, input.authors, 'authors'),
    license: context.text(input.license, 'license', { required: false, max: MAX_TITLE_LENGTH }),
    homepage: input.homepage === undefined || input.homepage === null ? '' : normalizeUrl(context, input.homepage, 'homepage', { required: false }),
    locale: context.text(input.locale, 'locale', {
      required: false,
      max: 35,
      pattern: LOCALE_PATTERN,
      patternMessage: 'must be a locale such as en or en-US'
    }),
    revision: Number.isInteger(revision) ? revision : 1,
    createdAt: createdAt || '',
    updatedAt: updatedAt || '',
    metadata: normalizeMetadata(context, input.metadata, 'metadata'),
    glossary,
    tutorials,
    problems,
    problemSets,
    paths,
    concepts,
    projects,
    media,
    review
  };
  validateReferences(context, pack);
  assertContext(context);
  return pack;
}

/** Non-throwing validation, useful for editors and command-line output. */
export function validateLearningPack(input) {
  try {
    return { ok: true, pack: defineLearningPack(input), issues: [] };
  } catch (error) {
    const issues = error instanceof LearningPackError
      ? error.issues
      : [{ path: '', message: error instanceof Error ? error.message : String(error) }];
    return { ok: false, pack: null, issues };
  }
}

/** Parse a standard pack object or JSON string. */
export function readLearningPack(value) {
  let object = value;
  if (typeof value === 'string') {
    try {
      object = JSON.parse(value);
    } catch (error) {
      throw new LearningPackError([{ path: '', message: 'Learning pack is not valid JSON: ' + error.message }]);
    }
  }
  if (!plainObject(object)) throw new LearningPackError([{ path: '', message: 'Learning pack must be a JSON object' }]);
  if (object.format !== LEARNING_PACK_FORMAT) {
    throw new LearningPackError([{
      path: 'format',
      message: `expected "${LEARNING_PACK_FORMAT}"; legacy Codefield packs can be imported with readAnyLearningPack`
    }]);
  }
  if (object.version !== 1 && object.version !== 2) {
    throw new LearningPackError([{ path: 'version', message: 'must be 1 or 2' }]);
  }
  return defineLearningPack(object);
}

/** True for a standard pack object, without validating its contents. */
export function isLearningPack(value) {
  return plainObject(value) && value.format === LEARNING_PACK_FORMAT && (value.version === 1 || value.version === 2);
}

/** Serialize a normalized pack. Stable key order makes diffs reviewable. */
export function exportLearningPack(pack, { space = 2 } = {}) {
  const normalized = defineLearningPack(pack);
  return JSON.stringify(normalized, null, space);
}

/** Counts used by authoring tools and the CLI. */
export function learningPackStats(pack) {
  const normalized = defineLearningPack(pack);
  const languages = new Set([
    ...normalized.tutorials.map(item => item.language),
    ...normalized.problems.map(item => item.language).filter(Boolean),
    ...normalized.paths.map(item => item.language)
  ]);
  const difficulty = { Easy: 0, Medium: 0, Hard: 0 };
  for (const problem of normalized.problems) difficulty[problem.difficulty] += 1;
  return {
    id: normalized.id,
    title: normalized.title,
    paths: normalized.paths.length,
    stages: normalized.paths.reduce((total, path) => total + path.stages.length, 0),
    tutorials: normalized.tutorials.length,
    problems: normalized.problems.length,
    problemSets: normalized.problemSets.length,
    glossary: normalized.glossary.length,
    concepts: normalized.concepts.length,
    projects: normalized.projects.length,
    traceFixtures: normalized.tutorials.reduce((total, tutorial) => total + tutorial.traceFixtures.length, 0),
    practice: normalized.tutorials.reduce((total, tutorial) => total + tutorial.practice.length, 0),
    reviews: normalized.review.length,
    minutes: normalized.tutorials.reduce((total, tutorial) => total + tutorial.minutes, 0),
    practiceMinutes: normalized.problemSets.reduce((total, set) => total + (set.timeLimitMinutes || 0), 0),
    tests: normalized.problems.reduce((total, problem) => total + problem.tests.length, 0),
    languages: [...languages].sort(),
    difficulty
  };
}

/** A compact tree for a README, a review, or the CLI. */
export function learningPackOutline(pack) {
  const normalized = defineLearningPack(pack);
  const tutorialById = new Map(normalized.tutorials.map(item => [item.id, item]));
  const problemById = new Map(normalized.problems.map(item => [item.id, item]));
  const setById = new Map(normalized.problemSets.map(item => [item.id, item]));
  const listed = new Set(normalized.paths.flatMap(path => path.tutorialIds));
  return {
    id: normalized.id,
    title: normalized.title,
    paths: normalized.paths.map(path => ({
      id: path.id,
      title: path.title,
      stages: path.stages.map(stage => ({
        id: stage.id,
        title: stage.title,
        tutorials: stage.tutorials.map(id => {
          const tutorial = tutorialById.get(id);
          return { id, title: tutorial?.title || '', minutes: tutorial?.minutes || 0 };
        }),
        problems: stage.problems.map(id => {
          const problem = problemById.get(id);
          return { id, title: problem?.title || '', difficulty: problem?.difficulty || '' };
        }),
        problemSets: stage.problemSets.map(id => {
          const set = setById.get(id);
          return { id, title: set?.title || '', problems: set?.problemIds.length || 0 };
        })
      }))
    })),
    problemSets: normalized.problemSets.map(set => ({
      id: set.id,
      title: set.title,
      problems: set.problemIds.length,
      minutes: set.timeLimitMinutes || null
    })),
    unassignedTutorials: normalized.tutorials
      .filter(tutorial => !listed.has(tutorial.id))
      .map(tutorial => ({ id: tutorial.id, title: tutorial.title })),
    glossary: normalized.glossary.map(item => item.term),
    concepts: normalized.concepts.map(item => ({ id: item.id, title: item.title, stage: item.stage })),
    projects: normalized.projects.map(item => ({ id: item.id, title: item.title, milestones: item.milestones.length }))
  };
}

/** Merge packs while keeping every id globally unique. */
export function mergeLearningPacks(packs, metadata = {}) {
  if (!Array.isArray(packs) || packs.length === 0) {
    throw new LearningPackError([{ path: 'packs', message: 'at least one learning pack is required' }]);
  }
  if (!plainObject(metadata)) {
    throw new LearningPackError([{ path: 'metadata', message: 'must be an object' }]);
  }
  const items = packs.map(readLearningPack);
  const merged = defineLearningPack({
    version: Math.max(...items.map(pack => pack.version || 1)),
    id: metadata.id || 'merged-learning-pack',
    title: metadata.title || 'Merged learning pack',
    description: metadata.description || '',
    language: metadata.language || items[0].language,
    level: metadata.level || items[0].level,
    tags: metadata.tags || [...new Set(items.flatMap(pack => pack.tags))],
    authors: metadata.authors || [],
    license: metadata.license,
    homepage: metadata.homepage,
    locale: metadata.locale,
    revision: metadata.revision || 1,
    metadata: metadata.metadata || {},
    glossary: items.flatMap(pack => pack.glossary),
    tutorials: items.flatMap(pack => pack.tutorials),
    problems: items.flatMap(pack => pack.problems),
    problemSets: items.flatMap(pack => pack.problemSets),
    paths: items.flatMap(pack => pack.paths),
    concepts: items.flatMap(pack => pack.concepts || []),
    projects: items.flatMap(pack => pack.projects || []),
    media: items.flatMap(pack => pack.media || []),
    review: items.flatMap(pack => pack.review || [])
  });
  return merged;
}

function slugPart(value) {
  return String(value ?? '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, MAX_ID_LENGTH);
}

/** Turn arbitrary text into a valid, readable slug. */
export function toSlug(value, fallback = 'item') {
  const slug = slugPart(value);
  if (/^[a-z]/.test(slug)) return slug;
  const tail = slug || slugPart(fallback).replace(/^item-/, '') || 'item';
  const prefixed = `item-${tail}`.replace(/-+$/g, '').slice(0, MAX_ID_LENGTH);
  return SLUG_PATTERN.test(prefixed) ? prefixed : 'item';
}

/** An empty, unvalidated authoring draft. Add content, then call defineLearningPack. */
export function createLearningPackDraft({ id, title, language = 'ruby', level = 'beginner' } = {}) {
  const packId = id || toSlug(title || 'learning-pack');
  if (!SLUG_PATTERN.test(packId)) throw new TypeError('id must be a lowercase slug');
  if (typeof title !== 'string' || !title.trim()) throw new TypeError('title is required');
  if (typeof language !== 'string' || !SLUG_PATTERN.test(language)) throw new TypeError('language must be a lowercase language id');
  if (!LEVEL_SET.has(level)) throw new TypeError('level must be beginner, intermediate, or advanced');
  return {
    format: LEARNING_PACK_FORMAT,
    version: LEARNING_PACK_VERSION,
    id: packId,
    title: title.trim(),
    description: '',
    language,
    level,
    tags: [],
    authors: [],
    glossary: [],
    tutorials: [],
    problems: [],
    problemSets: [],
    paths: [],
    concepts: [],
    projects: [],
    media: [],
    review: []
  };
}

export const makeLearningPack = defineLearningPack;
export const importLearningPack = readLearningPack;
export const writeLearningPack = exportLearningPack;
