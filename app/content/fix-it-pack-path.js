// The Stage 2 Fix-It Pack, loaded as a Learn track.
// Source: examples/learning-packs/fix-it-pack.learning-pack.json.
import source from '../../examples/learning-packs/fix-it-pack.learning-pack.json' with { type: 'json' };
import { readLearningPack, toContentPack } from '../learning-pack.js';

export const fixItPack = toContentPack(readLearningPack(source));
