// The Open Learning Pack v2 reference lesson, loaded as a 2.0 Learn track.
// Source: examples/learning-packs/learning-loop-2.0.learning-pack.json.
import source from '../../examples/learning-packs/learning-loop-2.0.learning-pack.json' with { type: 'json' };
import { readLearningPack, toContentPack } from '../learning-pack.js';

export const learningLoopV2Pack = toContentPack(readLearningPack(source));
