import { contentCurriculum, mergeContentPacks } from '../content-sdk.js';
import { rubyPack } from './ruby-path.js';
import { railsPack } from './rails-path.js';
import { rustPack } from './rust-path.js';
import { rustMasteryPack } from './rust-mastery-path.js';
import { rustDeepPack } from './rust-deep-path.js';
import { goPack } from './go-path.js';
import { goDeepPack } from './go-deep-path.js';
import { rubyMasteryPack } from './ruby-mastery-path.js';
import { learningToLearnPack } from './learning-to-learn-path.js';
import { forgePack } from './forge-path.js';
import { rustlingsPack } from './rustlings-path.js';
import { learningLoopV2Pack } from './learning-loop-v2-path.js';
import { bookbotPack } from './bookbot-path.js';
import { fixItPack } from './fix-it-pack-path.js';
import { bootdevTrackPacks } from './bootdev-tracks.js';
import { backendLabPack } from './backend-service-labs.js';

/** Every shipped pack. Add a new pack here and it appears in Learn and practice. */
export const contentPacks = [rubyPack, rubyMasteryPack, railsPack, rustPack, rustMasteryPack, rustDeepPack, goPack, goDeepPack, learningToLearnPack, forgePack, rustlingsPack, learningLoopV2Pack, bookbotPack, fixItPack, backendLabPack, ...['bd-python', 'bd-linux', 'bd-git', 'bd-models', 'bd-debug', 'bd-go', 'bd-sql'].map(id => bootdevTrackPacks[id])];

/** One validated pack for the app to consume. */
export const bundledContent = mergeContentPacks(contentPacks);

/** Learn tracks and lessons, in path order. */
export const bundledCurriculum = contentCurriculum(bundledContent);

/** Runnable problems authored with the SDK. */
export const bundledProblems = bundledContent.problems;
