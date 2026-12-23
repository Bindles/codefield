/**
 * Codefield Content SDK
 *
 * One small, declarative format for three kinds of learning material:
 *   - problems   (runnable coding challenges)
 *   - tutorials  (prose, examples, quizzes, one checkpoint)
 *   - paths      (an ordered set of tutorials and optional extra problems)
 *
 * The SDK validates eagerly and returns plain data. It has no browser
 * dependencies, so the same module runs in the app, in tests, and in Node
 * authoring tools.
 */
import { defineProblem, defineProblemSet } from './problem-sdk.js';

export const CONTENT_PACK_FORMAT = 'codefield-content-pack';
export const CONTENT_PACK_VERSION = 1;
export { defineProblem, defineProblemSet };

const slugPattern = /^[a-z][a-z0-9-]*$/;
const languagePattern = /^[a-z][a-z0-9-]*$/;
const levels = new Set(['beginner', 'intermediate', 'advanced']);
// Optional Open Learning Pack v2 fields. They stay plain JSON data on the
// native pack so the adapter can export and re-import a v2 pack without
// dropping its steps, trace fixtures, practice, hints, variants or concepts.
const tutorialV2Fields = ['conceptIds', 'prerequisites', 'steps', 'traceFixtures', 'practice', 'hints', 'variants'];
const tutorialJsonFields = ['conceptId', 'prediction', 'misconception', 'counterexample', 'source', 'reviewed'];
const packV2Fields = ['concepts', 'projects', 'media', 'review'];

function fail(message) {
  throw new TypeError(message);
}

function text(value, name, required = true) {
  if (value === undefined || value === null || value === '') {
    if (required) fail(name + ' is required');
    return '';
  }
  if (typeof value !== 'string') fail(name + ' must be a string');
  const trimmed = value.trim();
  if (required && !trimmed) fail(name + ' is required');
  return trimmed;
}

function list(value, name) {
  if (value === undefined || value === null) return [];
  if (!Array.isArray(value)) fail(name + ' must be an array');
  return value;
}

function optionalJsonList(value, name) {
  if (value === undefined || value === null) return undefined;
  if (!Array.isArray(value)) fail(name + ' must be an array');
  return JSON.parse(JSON.stringify(value));
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"]/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'
  }[character]));
}

/** Tiny, safe markup for prose: blank lines become paragraphs, `code` becomes <code>. */
export function toHtml(value) {
  const source = text(value, 'text').replace(/\r\n?/g, '\n');
  return source.split(/\n{2,}/).map(paragraph =>
    '<p>' + escapeHtml(paragraph.trim()).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\n/g, '<br>') + '</p>'
  ).join('');
}

function body(section, name) {
  if (section.html !== undefined) return text(section.html, name + '.html');
  return toHtml(text(section.text, name + '.text'));
}

/** Preserve HTML that has already been normalized by a pack merge. */
function richText(value, name, required = true) {
  const raw = text(value, name, required);
  return /^\s*</.test(raw) ? raw : toHtml(raw);
}

function sectionType(section) {
  if (typeof section === 'string') return 'prose';
  if (!section || typeof section !== 'object' || Array.isArray(section)) fail('Each tutorial section must be a string or an object');
  if (section.type) return section.type;
  if (section.question) return 'quiz';
  if (section.prompt) return 'retrieval';
  if (section.code) return 'code';
  if (section.task && section.starter) return 'lab';
  if (section.html !== undefined || section.text !== undefined) return 'prose';
  fail('A tutorial section needs a type (prose, code, callout, quiz, retrieval, or lab)');
}

function normalizeSection(section, tutorial) {
  if (typeof section === 'string') return { type: 'prose', html: toHtml(section) };
  const type = sectionType(section);
  if (!['prose', 'code', 'callout', 'quiz', 'retrieval', 'lab'].includes(type)) {
    fail('Unknown section type "' + type + '". Use prose, code, callout, quiz, retrieval, or lab');
  }
  if (type === 'prose') return { type, html: body(section, 'prose') };
  if (type === 'callout') {
    return {
      type,
      tone: section.tone || 'tip',
      title: text(section.title, 'callout.title', false),
      html: body(section, 'callout')
    };
  }
  if (type === 'code') {
    return {
      type,
      code: text(section.code, 'code.code'),
      language: text(section.language, 'code.language', false) || tutorial.language,
      label: text(section.label, 'code.label', false),
      caption: text(section.caption, 'code.caption', false),
      runnable: section.runnable !== false
    };
  }
  if (type === 'retrieval') {
    return {
      type,
      title: text(section.title, 'retrieval.title', false),
      prompt: text(section.prompt, 'retrieval.prompt'),
      hint: text(section.hint, 'retrieval.hint', false),
      answer: richText(section.answer, 'retrieval.answer')
    };
  }
  if (type === 'lab') {
    const expected = section.expected ?? section.expect;
    return {
      type,
      language: text(section.language, 'lab.language', false) || tutorial.language,
      title: text(section.title, 'lab.title'),
      task: richText(section.task, 'lab.task'),
      starter: text(section.starter, 'lab.starter', false),
      expected: text(expected, 'lab.expected'),
      match: section.match === 'contains' ? 'contains' : 'exact',
      hints: list(section.hints, 'lab.hints').map((hint, index) => text(hint, 'lab hint ' + (index + 1))),
      solution: text(section.solution, 'lab.solution', false),
      loot: richText(text(section.loot, 'lab.loot', false) || 'You cleared it. Explain the key line before moving on.', 'lab.loot', false)
    };
  }
  const options = list(section.options, 'quiz.options').map((option, index) => text(option, 'quiz option ' + (index + 1)));
  if (options.length < 2) fail('A quiz needs at least two options');
  let answer = section.answer;
  if (typeof answer === 'string' && /^[A-Za-z]$/.test(answer)) answer = answer.toUpperCase().charCodeAt(0) - 65;
  if (!Number.isInteger(answer) || answer < 0 || answer >= options.length) {
    fail('quiz.answer must be the zero-based index of a correct option');
  }
  return {
    type,
    question: text(section.question, 'quiz.question'),
    options,
    answer,
    explain: text(section.explain, 'quiz.explain', false)
  };
}

function normalizeCheckpoint(checkpoint, tutorial) {
  if (checkpoint === false || checkpoint === null) return null;
  if (!checkpoint || typeof checkpoint !== 'object' || Array.isArray(checkpoint)) {
    fail('checkpoint must be an object or false');
  }
  let expect = checkpoint.expect;
  if (typeof expect === 'string') expect = { kind: 'output', value: expect };
  if (!expect || typeof expect !== 'object') expect = { kind: 'self' };
  const kind = expect.kind || (expect.value !== undefined ? 'output' : 'self');
  if (!['output', 'contains', 'regex', 'self'].includes(kind)) {
    fail('checkpoint.expect.kind must be output, contains, regex, or self');
  }
  if (kind === 'output') expect = { kind, value: text(expect.value, 'checkpoint.expect.value') };
  if (kind === 'contains') {
    const values = list(expect.values, 'checkpoint.expect.values').map((value, index) => text(value, 'expected value ' + (index + 1)));
    if (!values.length) fail('checkpoint.expect.values needs at least one value');
    expect = { kind, values };
  }
  if (kind === 'regex') {
    const pattern = text(expect.pattern, 'checkpoint.expect.pattern');
    try { new RegExp(pattern, expect.flags || ''); } catch (error) { fail('checkpoint regex is invalid: ' + error.message); }
    expect = { kind, pattern, flags: text(expect.flags, 'checkpoint.flags', false) };
  }
  if (kind === 'self') expect = { kind };
  return {
    prompt: text(checkpoint.prompt, 'checkpoint.prompt'),
    starter: text(checkpoint.starter, 'checkpoint.starter', false),
    expect,
    hints: list(checkpoint.hints, 'checkpoint.hints').map((hint, index) => text(hint, 'hint ' + (index + 1))),
    solution: text(checkpoint.solution, 'checkpoint.solution', false),
    language: text(checkpoint.language, 'checkpoint.language', false) || tutorial.language
  };
}

/** Validate one tutorial and fill in the small conveniences authors expect. */
export function defineTutorial(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) fail('Tutorial must be an object');
  const id = text(input.id, 'tutorial.id');
  if (!slugPattern.test(id)) fail('tutorial.id must be a lowercase slug');
  const language = text(input.language, 'tutorial.language', false) || 'ruby';
  if (!languagePattern.test(language)) fail('tutorial.language must be a lowercase language id');
  const draft = { id, language };
  const sections = list(input.sections, 'tutorial.sections');
  if (!sections.length) fail('tutorial ' + id + ' needs at least one section');
  const objectives = list(input.objectives, 'tutorial.objectives').map((objective, index) => text(objective, 'objective ' + (index + 1)));
  if (!objectives.length) fail('tutorial ' + id + ' needs at least one objective');
  const tutorial = {
    id,
    title: text(input.title, 'tutorial.title'),
    summary: text(input.summary, 'tutorial.summary'),
    language,
    level: input.level || 'beginner',
    minutes: input.minutes === undefined ? 8 : Number(input.minutes),
    tags: list(input.tags, 'tutorial.tags').map((tag, index) => text(tag, 'tag ' + (index + 1))),
    objectives,
    sections: sections.map(section => normalizeSection(section, draft)),
    checkpoint: normalizeCheckpoint(input.checkpoint, draft),
    problem: text(input.problem, 'tutorial.problem', false) || null
  };
  if (!levels.has(tutorial.level)) fail('tutorial.level must be beginner, intermediate, or advanced');
  if (!Number.isInteger(tutorial.minutes) || tutorial.minutes < 1) fail('tutorial.minutes must be a positive integer');
  if (tutorial.problem && !slugPattern.test(tutorial.problem)) fail('tutorial.problem must be a problem id');
  for (const key of tutorialV2Fields) {
    const value = optionalJsonList(input[key], 'tutorial.' + key);
    if (value !== undefined) tutorial[key] = value;
  }
  for (const key of tutorialJsonFields) {
    if (input[key] === undefined || input[key] === null) continue;
    tutorial[key] = JSON.parse(JSON.stringify(input[key]));
  }
  return tutorial;
}

function ids(value, name) {
  return list(value, name).map((item, index) => {
    const id = typeof item === 'string' ? item : item?.id;
    return text(id, name + '[' + index + ']');
  });
}

/** Validate a path: stages in reading order, each with tutorials and optional problems. */
export function definePath(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) fail('Path must be an object');
  const id = text(input.id, 'path.id');
  if (!slugPattern.test(id)) fail('path.id must be a lowercase slug');
  const rawStages = list(input.stages, 'path.stages');
  const stages = (rawStages.length ? rawStages : [{ title: 'Lessons', tutorials: input.tutorials, problems: input.problems }]).map((stage, index) => {
    if (!stage || typeof stage !== 'object') fail('path stage ' + (index + 1) + ' must be an object');
    return {
      title: text(stage.title, 'path stage title') || 'Stage ' + (index + 1),
      summary: text(stage.summary, 'path stage summary', false),
      goal: text(stage.goal, 'path stage goal', false),
      tutorials: ids(stage.tutorials || stage.lessons, 'stage tutorials'),
      problems: ids(stage.problems, 'stage problems')
    };
  });
  const tutorialIds = stages.flatMap(stage => stage.tutorials);
  if (!tutorialIds.length) fail('path ' + id + ' needs at least one tutorial');
  const duplicate = tutorialIds.find((tutorialId, index) => tutorialIds.indexOf(tutorialId) !== index);
  if (duplicate) fail('path ' + id + ' lists tutorial "' + duplicate + '" more than once');
  const level = input.level || 'beginner';
  if (!levels.has(level)) fail('path.level must be beginner, intermediate, or advanced');
  const language = text(input.language, 'path.language', false) || 'ruby';
  if (!languagePattern.test(language)) fail('path.language must be a lowercase language id');
  return {
    id,
    title: text(input.title, 'path.title'),
    summary: text(input.summary, 'path.summary'),
    language,
    level,
    // Presentation hints for Learn and the skill-path browser. They default to
    // false so existing packs keep their current behavior.
    notesFirst: input.notesFirst === true,
    catalog: input.catalog === true,
    capstone: text(input.capstone, 'path.capstone', false),
    stages,
    tutorialIds,
    problemIds: [...new Set(stages.flatMap(stage => stage.problems))]
  };
}

/** Validate a complete pack and every cross-reference inside it. */
export function defineContentPack(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) fail('Content pack must be an object');
  const id = text(input.id, 'pack.id');
  if (!slugPattern.test(id)) fail('pack.id must be a lowercase slug');
  const problems = defineProblemSet(list(input.problems, 'pack.problems'));
  const tutorials = list(input.tutorials, 'pack.tutorials').map(defineTutorial);
  const paths = list(input.paths, 'pack.paths').map(definePath);
  if (!paths.length) fail('pack ' + id + ' needs at least one path');

  const seen = new Map();
  for (const item of [...problems, ...tutorials, ...paths]) {
    if (seen.has(item.id)) fail('Duplicate content id: ' + item.id);
    seen.set(item.id, item);
  }
  const problemIds = new Set(problems.map(problem => problem.id));
  const tutorialIds = new Set(tutorials.map(tutorial => tutorial.id));
  const owners = new Map();
  for (const path of paths) {
    for (const tutorialId of path.tutorialIds) {
      if (!tutorialIds.has(tutorialId)) fail('Path "' + path.id + '" references missing tutorial "' + tutorialId + '"');
      if (owners.has(tutorialId)) fail('Tutorial "' + tutorialId + '" belongs to more than one path');
      owners.set(tutorialId, path.id);
    }
    for (const problemId of path.problemIds) {
      if (!problemIds.has(problemId)) fail('Path "' + path.id + '" references missing problem "' + problemId + '"');
    }
  }
  for (const tutorial of tutorials) {
    if (tutorial.problem && !problemIds.has(tutorial.problem)) {
      fail('Tutorial "' + tutorial.id + '" references missing problem "' + tutorial.problem + '"');
    }
  }
  const pack = {
    format: CONTENT_PACK_FORMAT,
    version: CONTENT_PACK_VERSION,
    id,
    title: text(input.title, 'pack.title'),
    description: text(input.description, 'pack.description', false),
    problems,
    tutorials,
    paths
  };
  for (const key of packV2Fields) {
    const value = optionalJsonList(input[key], 'pack.' + key);
    if (value !== undefined) pack[key] = value;
  }
  return pack;
}

/** Alias with the friendlier authoring name. */

/** Read a pack object or a JSON string, with one clear error for each failure. */
export function readContentPack(pack) {
  let value = pack;
  if (typeof pack === 'string') {
    try { value = JSON.parse(pack); } catch (error) { fail('Content pack is not valid JSON: ' + error.message); }
  }
  if (!value || value.format !== CONTENT_PACK_FORMAT || value.version !== CONTENT_PACK_VERSION) {
    fail('Expected a Codefield content pack, version 1');
  }
  return defineContentPack(value);
}

/** Merge packs for the app. Cross-references are checked again after merging. */
export function mergeContentPacks(packs) {
  const items = list(packs, 'packs');
  if (!items.length) fail('At least one content pack is required');
  const merged = {
    id: items[0].id === items[1]?.id ? items[0].id : 'content',
    title: 'Codefield content',
    problems: items.flatMap(pack => pack.problems || []),
    tutorials: items.flatMap(pack => pack.tutorials || []),
    paths: items.flatMap(pack => pack.paths || [])
  };
  for (const key of packV2Fields) {
    const lists = items.map(pack => pack[key]).filter(Array.isArray);
    if (!lists.length) continue;
    // Merged packs can share a v2 id (for example the BookBot project in two
    // packs). Keep the first definition so the merged catalog has one entry
    // per id; the later packs still keep their tutorials and paths.
    const seen = new Set();
    const entries = [];
    for (const list of lists) {
      for (const entry of list) {
        const id = entry && typeof entry === 'object' ? entry.id : undefined;
        if (typeof id === 'string' && id) {
          if (seen.has(id)) continue;
          seen.add(id);
        }
        entries.push(entry);
      }
    }
    merged[key] = entries;
  }
  return defineContentPack(merged);
}

/** Turn a tutorial into the lesson shape used by Learn. */
export function tutorialAsLesson(tutorial, path) {
  const lesson = {
    id: tutorial.id,
    track: path.id,
    title: tutorial.title,
    summary: tutorial.summary,
    level: tutorial.level,
    minutes: tutorial.minutes,
    language: tutorial.language,
    tags: [...tutorial.tags],
    objectives: [...tutorial.objectives],
    sections: tutorial.sections.map(section => ({ ...section })),
    checkpoint: tutorial.checkpoint ? {
      ...tutorial.checkpoint,
      expect: { ...tutorial.checkpoint.expect },
      hints: [...tutorial.checkpoint.hints]
    } : null,
    problem: tutorial.problem
  };
  for (const key of [...tutorialV2Fields, ...tutorialJsonFields]) {
    if (tutorial[key] !== undefined) lesson[key] = JSON.parse(JSON.stringify(tutorial[key]));
  }
  return lesson;
}

/** Build the Learn tracks and lessons for every path in a pack. */
export function contentCurriculum(pack) {
  const tutorialById = new Map(pack.tutorials.map(tutorial => [tutorial.id, tutorial]));
  const tracks = pack.paths.map(path => ({
    id: path.id,
    title: path.title,
    blurb: path.summary,
    language: path.language,
    notesFirst: Boolean(path.notesFirst),
    catalog: Boolean(path.catalog),
    capstone: path.capstone,
    lessonIds: [...path.tutorialIds],
    stages: path.stages.map(stage => ({
      title: stage.title,
      summary: stage.summary,
      goal: stage.goal,
      lessonIds: [...stage.tutorials],
      problemSlugs: [...stage.problems]
    }))
  }));
  const lessons = pack.paths.flatMap(path => path.tutorialIds.map(id => tutorialAsLesson(tutorialById.get(id), path)));
  return {
    tracks,
    lessons,
    projects: Array.isArray(pack.projects) ? pack.projects : [],
    media: Array.isArray(pack.media) ? pack.media : [],
    review: Array.isArray(pack.review) ? pack.review : []
  };
}
