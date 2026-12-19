// Check the C01 Learn hub contract against real files and catalogs.
//
// Run: node tools/learn-hub-check.mjs
// Evidence: .cache/qa/learn-hub.json

import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { LEARN_HUB_ROUTES, resolveLearnRoute } from '../app/learn-hub.js';
import { SURFACES } from './surface-catalog.js';
import { curriculum as coreCurriculum } from '../app/curriculum.js';
import { curriculumIndex } from '../app/content/curriculum-index.js';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const APP = join(ROOT, 'app');
const OUT = join(ROOT, '.cache/qa/learn-hub.json');

export async function checkLearnHub() {
  const errors = [];
  const warnings = [];
  const surfaceByRoute = new Map(SURFACES.map(record => [record.route, record]));
  const hubIds = new Set(LEARN_HUB_ROUTES.map(entry => entry.route));
  if (LEARN_HUB_ROUTES.filter(entry => entry.role === 'hub').length !== 1) errors.push('there must be exactly one Learn hub');
  if (!LEARN_HUB_ROUTES.some(entry => entry.role === 'hub' && entry.route === 'learn.html')) errors.push('learn.html must be the Learn hub');
  const jobIds = new Map();
  for (const entry of LEARN_HUB_ROUTES) {
    if (!existsSync(join(APP, entry.route))) errors.push(entry.route + ': page file is missing');
    const surface = surfaceByRoute.get(entry.route);
    if (!surface) errors.push(entry.route + ': not in the surface catalog');
    else {
      if (entry.role === 'alias' && (surface.state !== 'alias' || surface.canonical !== 'learn.html')) {
        errors.push(entry.route + ': alias must point to learn.html in the surface catalog');
      }
      if (entry.role !== 'alias' && surface.jobId !== entry.jobId) errors.push(entry.route + ': jobId does not match the surface catalog');
    }
    if (entry.role === 'alias') {
      if (entry.canonical !== 'learn.html') errors.push(entry.route + ': alias canonical is not learn.html');
      const html = await readFile(join(APP, entry.route), 'utf8');
      if (!html.includes("location.replace(next)")) errors.push(entry.route + ': alias has no redirect');
      if (!html.includes('next.hash') || !html.includes('.search')) errors.push(entry.route + ': alias redirect drops query or hash');
      const resolved = resolveLearnRoute('./' + entry.route + '?lesson=welcome&language=python&journey=first#code');
      if (resolved.kind !== 'alias' || !resolved.redirectHref.includes('lesson=welcome') || !resolved.redirectHref.includes('journey=first') || !resolved.redirectHref.endsWith('#code')) {
        errors.push(entry.route + ': redirect does not keep query and hash');
      }
    } else if (entry.role !== 'hub') {
      if (!entry.distinctJob) errors.push(entry.route + ': non-hub route needs a distinct job');
      if (jobIds.has(entry.jobId)) errors.push(entry.route + ': duplicate jobId ' + entry.jobId);
      jobIds.set(entry.jobId, entry.route);
      if (!entry.backFile || !entry.backNeedle) errors.push(entry.route + ': missing back-link evidence');
      else {
        const source = await readFile(join(APP, entry.backFile), 'utf8');
        if (!source.includes(entry.backNeedle)) errors.push(entry.route + ': no Learn link found in ' + entry.backFile);
      }
    }
  }
  for (const surface of SURFACES.filter(item => item.owner === 'learning' && item.route.endsWith('.html'))) {
    if (/learn|beginner|first-problem|learning-|original-track|ruby-trail|rustlings|bug-hunt/.test(surface.route) && !hubIds.has(surface.route)) {
      warnings.push(surface.route + ': learning route is not classified in the Learn hub');
    }
  }

  const lessons = [...coreCurriculum.lessons, ...curriculumIndex.lessons];
  const tracks = [...coreCurriculum.tracks, ...curriculumIndex.tracks];
  const duplicateLesson = lessons.map(lesson => lesson.id).filter((id, index, all) => all.indexOf(id) !== index);
  const duplicateTrack = tracks.map(track => track.id).filter((id, index, all) => all.indexOf(id) !== index);
  if (duplicateLesson.length) errors.push('duplicate lesson IDs: ' + [...new Set(duplicateLesson)].join(', '));
  if (duplicateTrack.length) errors.push('duplicate track IDs: ' + [...new Set(duplicateTrack)].join(', '));
  const lessonIds = new Set(lessons.map(lesson => lesson.id));
  for (const [language, id] of Object.entries((await import('../app/learn-hub.js')).LEARN_FIRST_LESSONS)) {
    if (!lessonIds.has(id)) errors.push('first lesson for ' + language + ' is missing from the catalog: ' + id);
  }

  const result = {
    generatedAt: new Date().toISOString(),
    routes: LEARN_HUB_ROUTES.length,
    hub: LEARN_HUB_ROUTES.filter(entry => entry.role === 'hub').map(entry => entry.route),
    aliases: LEARN_HUB_ROUTES.filter(entry => entry.role === 'alias').map(entry => entry.route),
    tracks: LEARN_HUB_ROUTES.filter(entry => entry.role === 'track').map(entry => entry.route),
    labs: LEARN_HUB_ROUTES.filter(entry => entry.role === 'lab').map(entry => entry.route),
    catalog: { lessons: lessons.length, tracks: tracks.length },
    errors,
    warnings
  };
  await mkdir(dirname(OUT), { recursive: true });
  await writeFile(OUT, JSON.stringify(result, null, 2) + '\n');
  return result;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const result = await checkLearnHub();
  console.log(`Learn hub: ${result.routes} routes (${result.aliases.length} aliases, ${result.tracks.length} tracks, ${result.labs.length} labs) | catalog ${result.catalog.lessons} lessons, ${result.catalog.tracks} tracks | Errors: ${result.errors.length}`);
  for (const warning of result.warnings) console.log('Warning: ' + warning);
  for (const error of result.errors) console.error('Error: ' + error);
  process.exit(result.errors.length ? 1 : 0);
}
