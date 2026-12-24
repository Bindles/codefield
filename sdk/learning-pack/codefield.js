/**
 * Codefield adapters for the Open Learning Pack SDK.
 *
 * The core SDK stays dependency-free. This factory receives the host's
 * content/problem validators, so the same adapter can be wired into Codefield,
 * the command-line tool, or another platform with the same pack shape.
 */

import {
  LearningPackError,
  defineLearningPack,
  readLearningPack,
  toSlug
} from './index.js';

const CONTENT_PACK_FORMAT = 'codefield-content-pack';
const PROBLEM_PACK_FORMAT = 'codefield-problem-pack';
const V2_TUTORIAL_FIELDS = ['conceptIds', 'prerequisites', 'steps', 'traceFixtures', 'practice', 'hints', 'variants'];
const V2_PACK_FIELDS = ['concepts', 'projects', 'media', 'review'];

function nonEmptyList(value) {
  return Array.isArray(value) && value.length > 0 ? value : undefined;
}

function requireFunction(value, name) {
  if (typeof value !== 'function') throw new TypeError(name + ' must be a function');
  return value;
}

function uniqueId(base, used) {
  const candidate = toSlug(base, 'set');
  if (!used.has(candidate)) {
    used.add(candidate);
    return candidate;
  }
  let counter = 2;
  let next = '';
  do {
    const suffix = `-${counter}`;
    next = `${candidate.slice(0, 80 - suffix.length)}${suffix}`;
    counter += 1;
  } while (used.has(next));
  used.add(next);
  return next;
}

function clip(value, length) {
  return String(value ?? '').slice(0, length);
}

function conversionError(kind, error) {
  if (!(error instanceof LearningPackError)) return error;
  return new LearningPackError(
    error.issues,
    `${kind} cannot be represented as an Open Learning Pack. Shorten ids to 80 characters and titles to 200, then try again. ${error.message}`
  );
}

function common(values, fallback) {
  const counts = new Map();
  for (const value of values) {
    if (!value) continue;
    counts.set(value, (counts.get(value) || 0) + 1);
  }
  let best = fallback;
  let bestCount = 0;
  for (const [value, count] of counts) {
    if (count > bestCount) {
      best = value;
      bestCount = count;
    }
  }
  return best;
}

export function createCodefieldAdapter(dependencies) {
  if (!dependencies || typeof dependencies !== 'object') {
    throw new TypeError('createCodefieldAdapter needs host validators');
  }
  const defineContentPack = requireFunction(dependencies.defineContentPack, 'defineContentPack');
  const readContentPack = requireFunction(dependencies.readContentPack, 'readContentPack');
  const makeProblemPack = requireFunction(dependencies.makeProblemPack, 'makeProblemPack');
  const readProblemPack = requireFunction(dependencies.readProblemPack, 'readProblemPack');
  const contentPackFormat = dependencies.contentPackFormat || CONTENT_PACK_FORMAT;
  const problemPackFormat = dependencies.problemPackFormat || PROBLEM_PACK_FORMAT;

  /** Import the native Codefield content pack into the universal shape. */
  function fromContentPack(value) {
    const source = value && value.format === contentPackFormat
      ? readContentPack(value)
      : defineContentPack(value);
    const used = new Set([
      ...source.problems.map(problem => problem.id),
      ...source.tutorials.map(tutorial => tutorial.id),
      ...source.paths.map(path => path.id)
    ]);
    const problemSets = [];
    const paths = source.paths.map(path => ({
      id: path.id,
      title: path.title,
      summary: path.summary,
      language: path.language,
      level: path.level,
      tags: [],
      stages: path.stages.map((stage, index) => {
        let problemSetIds = [];
        if (stage.problems.length) {
          const setId = uniqueId(`${path.id}-stage-${index + 1}`, used);
          problemSets.push({
            id: setId,
            title: clip(stage.title, 200),
            description: clip(`Practice for ${stage.title}.`, 2000),
            level: path.level,
            tags: [],
            problemIds: [...new Set(stage.problems)],
            order: 'fixed',
            metadata: { importedFrom: contentPackFormat, path: path.id }
          });
          problemSetIds = [setId];
        }
        return {
          id: `stage-${index + 1}`,
          title: stage.title,
          summary: stage.summary,
          tutorials: [...stage.tutorials],
          problems: [],
          problemSets: problemSetIds
        };
      })
    }));

    const draft = {
      id: source.id,
      title: source.title,
      description: source.description,
      language: common(source.paths.map(path => path.language), 'ruby'),
      level: common(source.paths.map(path => path.level), 'beginner'),
      tags: [],
      authors: [],
      metadata: { importedFrom: contentPackFormat, sourceId: source.id },
      tutorials: source.tutorials.map(tutorial => {
        const draftTutorial = {
          id: tutorial.id,
          title: tutorial.title,
          summary: tutorial.summary,
          language: tutorial.language,
          level: tutorial.level,
          minutes: tutorial.minutes,
          tags: [...tutorial.tags],
          objectives: [...tutorial.objectives],
          prerequisites: [],
          sections: tutorial.sections.map(section => ({ ...section })),
          checkpoint: tutorial.checkpoint ? {
            ...tutorial.checkpoint,
            expect: { ...tutorial.checkpoint.expect },
            hints: [...tutorial.checkpoint.hints]
          } : null,
          problem: tutorial.problem || null,
          problems: tutorial.problem ? [tutorial.problem] : [],
          references: [],
          metadata: {}
        };
        for (const key of V2_TUTORIAL_FIELDS) {
          if (nonEmptyList(tutorial[key])) draftTutorial[key] = tutorial[key];
        }
        return draftTutorial;
      }),
      problems: source.problems.map(problem => ({
        ...problem,
        constraints: problem.constraints || [],
        followUps: problem.followUps || [],
        references: problem.references || [],
        metadata: problem.metadata || {}
      })),
      problemSets,
      paths,
      glossary: []
    };
    for (const key of V2_PACK_FIELDS) {
      if (nonEmptyList(source[key])) draft[key] = source[key];
    }
    try {
      return defineLearningPack(draft);
    } catch (error) {
      throw conversionError('The native content pack', error);
    }
  }

  /** Export the universal shape as a native Codefield content pack. */
  function toContentPack(value) {
    const pack = defineLearningPack(value);
    if (!pack.tutorials.length) {
      throw new LearningPackError([{
        path: 'tutorials',
        message: 'a Codefield content pack needs at least one tutorial; use Problem Maker or toProblemPack for a practice-only pack'
      }]);
    }
    const problemById = new Map(pack.problems.map(problem => [problem.id, problem]));
    const setById = new Map(pack.problemSets.map(set => [set.id, set]));
    const used = new Set([
      ...pack.tutorials.map(tutorial => tutorial.id),
      ...pack.problems.map(problem => problem.id),
      ...pack.paths.map(path => path.id)
    ]);

    const expandStageProblems = stage => {
      const ids = new Set(stage.problems);
      for (const setId of stage.problemSets) {
        const problemSet = setById.get(setId);
        if (problemSet) for (const problemId of problemSet.problemIds) ids.add(problemId);
      }
      return [...ids].filter(problemId => problemById.has(problemId));
    };

    let paths;
    if (pack.paths.length) {
      // Native Codefield paths are tutorial sequences. Practice-only paths are
      // not representable there, but their problems stay in the pack.
      const tutorialPaths = pack.paths.filter(path => path.tutorialIds.length > 0);
      paths = tutorialPaths.map(path => ({
        id: path.id,
        title: path.title,
        summary: path.summary || path.title,
        language: path.language,
        level: path.level,
        stages: path.stages.map(stage => ({
          title: stage.title,
          summary: stage.summary,
          tutorials: [...stage.tutorials],
          problems: expandStageProblems(stage)
        }))
      }));
    } else {
      paths = [{
        id: uniqueId(`${pack.id}-path`, used),
        title: pack.title,
        summary: pack.description || pack.title,
        language: pack.language,
        level: pack.level,
        stages: [{
          title: 'Start here',
          summary: pack.description,
          tutorials: pack.tutorials.map(tutorial => tutorial.id),
          problems: pack.problems.map(problem => problem.id)
        }]
      }];
    }

    const native = {
      id: pack.id,
      title: pack.title,
      description: pack.description,
      problems: pack.problems.map(problem => {
        const output = { ...problem };
        if (!output.language) delete output.language;
        return output;
      }),
      tutorials: pack.tutorials.map(tutorial => {
        const checkpoint = tutorial.checkpoint ? {
          ...tutorial.checkpoint,
          expect: { ...tutorial.checkpoint.expect },
          hints: [...tutorial.checkpoint.hints]
        } : null;
        const output = {
          id: tutorial.id,
          title: tutorial.title,
          summary: tutorial.summary,
          language: tutorial.language,
          level: tutorial.level,
          minutes: tutorial.minutes,
          tags: [...tutorial.tags],
          objectives: [...tutorial.objectives],
          sections: tutorial.sections.map(section => ({ ...section })),
          checkpoint,
          problem: tutorial.problems[0] || null
        };
        for (const key of V2_TUTORIAL_FIELDS) {
          if (nonEmptyList(tutorial[key])) output[key] = tutorial[key];
        }
        return output;
      }),
      paths
    };
    for (const key of V2_PACK_FIELDS) {
      if (nonEmptyList(pack[key])) native[key] = pack[key];
    }
    return defineContentPack(native);
  }

  /** Export only the problem shape, for the existing Practice importer. */
  function toProblemPack(value) {
    const pack = defineLearningPack(value);
    if (!pack.problems.length) {
      throw new LearningPackError([{ path: 'problems', message: 'the pack has no problems to export' }]);
    }
    return makeProblemPack(pack.problems.map(problem => {
      const output = { ...problem };
      if (!output.language) delete output.language;
      return output;
    }), {
      title: pack.title,
      description: pack.description,
      id: pack.id,
      language: pack.language
    });
  }

  /** Import a native Codefield problem pack as a one-set universal pack. */
  function fromProblemPack(value) {
    const source = Array.isArray(value)
      ? makeProblemPack(value, {})
      : value && value.format === problemPackFormat
        ? readProblemPack(value)
        : makeProblemPack(value?.problems, value || {});
    const title = clip(source.title || 'Problem pack', 200);
    const used = new Set(source.problems.map(problem => problem.id));
    const candidate = source.id && source.id.length <= 80 && /^[a-z][a-z0-9-]*$/.test(source.id)
      ? source.id
      : toSlug(title, 'problem-pack');
    const id = used.has(candidate) ? uniqueId(candidate, used) : (used.add(candidate), candidate);
    const setId = uniqueId(`${id}-set`, used);
    const draft = {
      id,
      title,
      description: source.description || '',
      language: common(source.problems.map(problem => problem.language), 'ruby'),
      level: 'beginner',
      tags: [],
      authors: [],
      metadata: { importedFrom: problemPackFormat },
      tutorials: [],
      problems: source.problems,
      problemSets: [{
        id: setId,
        title: clip(`${title} practice`, 200),
        description: clip(source.description || `Practice set for ${title}.`, 2000),
        level: 'beginner',
        tags: [],
        problemIds: source.problems.map(problem => problem.id),
        order: 'fixed',
        metadata: { importedFrom: problemPackFormat }
      }],
      paths: [],
      glossary: []
    };
    try {
      return defineLearningPack(draft);
    } catch (error) {
      throw conversionError('The native problem pack', error);
    }
  }

  /** Import any supported pack shape. Universal is the canonical export. */
  function readAnyLearningPack(value) {
    let object = value;
    if (typeof value === 'string') {
      try {
        object = JSON.parse(value);
      } catch (error) {
        throw new LearningPackError([{ path: '', message: 'Learning pack is not valid JSON: ' + error.message }]);
      }
    }
    if (!object || typeof object !== 'object' || Array.isArray(object)) {
      throw new LearningPackError([{ path: '', message: 'Learning pack must be a JSON object' }]);
    }
    if (object.format === 'open-learning-pack') return readLearningPack(object);
    if (object.format === contentPackFormat) return fromContentPack(object);
    if (object.format === problemPackFormat) return fromProblemPack(object);
    if (object.format !== undefined) {
      throw new LearningPackError([{
        path: 'format',
        message: `unsupported pack format "${object.format}"; expected ${contentPackFormat}, ${problemPackFormat}, or open-learning-pack`
      }]);
    }
    return defineLearningPack(object);
  }

  return {
    contentPackFormat,
    problemPackFormat,
    fromContentPack,
    toContentPack,
    fromProblemPack,
    toProblemPack,
    readAnyLearningPack,
    importAnyLearningPack: readAnyLearningPack
  };
}

export { CONTENT_PACK_FORMAT, PROBLEM_PACK_FORMAT };
