// Load one language pack at a time so Learn does not download six courses to
// read one lesson. Each import is a separate chunk; the generated curriculum
// index supplies the sidebar and recall cards before any pack arrives.
import { contentCurriculum } from '../content-sdk.js';

const loaders = {
  ruby: () => import('./ruby-path.js').then(pack => pack.rubyPack),
  'ruby-mastery': () => import('./ruby-mastery-path.js').then(pack => pack.rubyMasteryPack),
  rails: () => import('./rails-path.js').then(pack => pack.railsPack),
  rust: () => import('./rust-path.js').then(pack => pack.rustPack),
  'rust-mastery': () => import('./rust-mastery-path.js').then(pack => pack.rustMasteryPack),
  'rust-deep': () => import('./rust-deep-path.js').then(pack => pack.rustDeepPack),
  go: () => import('./go-path.js').then(pack => pack.goPack),
  'go-deep': () => import('./go-deep-path.js').then(pack => pack.goDeepPack),
  'learning-to-learn': () => import('./learning-to-learn-path.js').then(pack => pack.learningToLearnPack),
  'forge-line': () => import('./forge-path.js').then(pack => pack.forgePack),
  'rustlings-rebuilt': () => import('./rustlings-path.js').then(pack => pack.rustlingsPack),
  'rustlings-original': () => import('./rustlings-path.js').then(pack => pack.rustlingsPack),
  'learning-loop-path': () => import('./learning-loop-v2-path.js').then(pack => pack.learningLoopV2Pack),
  'bookbot-path': () => import('./bookbot-path.js').then(pack => pack.bookbotPack),
  'fix-it-debug-path': () => import('./fix-it-pack-path.js').then(pack => pack.fixItPack),
  'backend-service-labs': () => import('./backend-service-labs.js').then(pack => pack.backendLabPack),
  'bd-python': () => import('./bootdev-tracks.js').then(pack => pack.bootdevTrackPacks['bd-python']),
  'bd-linux': () => import('./bootdev-tracks.js').then(pack => pack.bootdevTrackPacks['bd-linux']),
  'bd-git': () => import('./bootdev-tracks.js').then(pack => pack.bootdevTrackPacks['bd-git']),
  'bd-models': () => import('./bootdev-tracks.js').then(pack => pack.bootdevTrackPacks['bd-models']),
  'bd-debug': () => import('./bootdev-tracks.js').then(pack => pack.bootdevTrackPacks['bd-debug']),
  'bd-go': () => import('./bootdev-tracks.js').then(pack => pack.bootdevTrackPacks['bd-go']),
  'bd-sql': () => import('./bootdev-tracks.js').then(pack => pack.bootdevTrackPacks['bd-sql'])
};

export const contentPackTrackIds = Object.keys(loaders);

export function hasContentPack(trackId) {
  return Object.hasOwn(loaders, trackId);
}

export function loadTrackCurriculum(trackId) {
  const load = loaders[trackId];
  return load ? load().then(contentCurriculum) : Promise.resolve(null);
}
