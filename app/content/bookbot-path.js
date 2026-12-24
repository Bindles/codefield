// The Stage 1 BookBot project pack, loaded as a Learn track.
// Source: examples/learning-packs/bookbot.learning-pack.json.
import source from '../../examples/learning-packs/bookbot.learning-pack.json' with { type: 'json' };
import { readLearningPack, toContentPack } from '../learning-pack.js';

export const bookbotPack = toContentPack(readLearningPack(source));
