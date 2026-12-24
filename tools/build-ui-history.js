import {createHash} from 'node:crypto';
import {readFile, readdir, rm, stat, writeFile} from 'node:fs/promises';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {routes as buildRoutes, uiCaptures} from './route-catalog.js';

// A human-readable map of the surfaces Codefield ships. The route files are
// verified against app/ on every build; the ledger records structural changes
// over time so the history page has a real map, not a hand-written list.
const SURFACES = [
  {
    id: 'playground',
    label: 'Playground',
    kicker: 'WRITE · RUN · INSPECT',
    accent: '#8ef0c3',
    blurb: 'The main editor, run rail, live values, and reference shelf.',
    routes: [['index.html', 'Playground']]
  },
  {
    id: 'learn',
    label: 'Learn',
    kicker: 'READ · PRACTICE · RECALL',
    accent: '#c8b0ff',
    blurb: 'Lessons, learning paths, recall, Rustlings, and the learning lab.',
    routes: [
      ['learn.html', 'Learn'],
      ['learning-paths.html', 'Learning paths'],
      ['skill-explorer.html', 'Skill explorer'],
      ['original-track.html', 'Original challenges'],
      ['learning-lab.html', 'Learning Lab'],
      ['rustlings.html', 'Rustlings, compared']
    ]
  },
  {
    id: 'practice',
    label: 'Practice',
    kicker: 'SOLVE · TRACE · COMPARE',
    accent: '#ffd58b',
    blurb: 'The problem workspace, problem authoring, and broken-code hunts.',
    routes: [
      ['problems-v2.html', 'Practice'],
      ['problem-maker.html', 'Problem Maker'],
      ['bug-hunt.html', 'Bug Hunt']
    ]
  },
  {
    id: 'programs',
    label: 'Programs',
    kicker: 'FOLLOW · FINISH · ADVANCE',
    accent: '#82e9e4',
    blurb: 'Curated trails that connect lessons and problems into a route.',
    routes: [['problem-trails.html', 'Problem trails']]
  },
  {
    id: 'reference',
    label: 'Reference',
    kicker: 'READ · LOAD · RUN',
    accent: '#8fc7ff',
    blurb: 'Official documentation, field guides, and a runnable editor.',
    routes: [
      ['language-reference.html', 'Language reference'],
      ['documentation-lab.html', 'Documentation Lab']
    ]
  },
  {
    id: 'studio',
    label: 'Studios',
    kicker: 'PLAN · TRANSLATE · SEE',
    accent: '#ffb18f',
    blurb: 'Plan-first algorithms, visual execution, and the Ruby trail.',
    routes: [
      ['algorithm.html', 'Algorithm Studio'],
      ['visualization.html', 'Visual Studio'],
      ['ruby-trail.html', 'Ruby Trail']
    ]
  },
  {
    id: 'web-lab',
    label: 'Web Lab',
    kicker: 'BUILD · PREVIEW · SHIP',
    accent: '#ff9fe2',
    blurb: 'A browser workspace for the web itself.',
    routes: [['web-lab.html', 'Web Lab']]
  },
  {
    id: 'board',
    label: 'Board',
    kicker: 'COMPOSE · CONNECT · ARRANGE',
    accent: '#8ef0c3',
    blurb: 'The spatial board for scripts, scenes, and connections.',
    routes: [['script-board.html', 'Script Board'], ['program-board.html', 'Program Board'],
      ['scene-lab.html', 'Scene Lab'], ['scene-project.html', 'Scene project map']]
  },
  {
    id: 'voice',
    label: 'Voice',
    kicker: 'SPEAK · DICTATE · EDIT',
    accent: '#ff9fb7',
    blurb: 'A voice-first editing and command surface.',
    routes: [['voice.html', 'Voice']]
  },
  {
    id: 'books',
    label: 'Book Studio',
    kicker: 'IMPORT · READ · RUN',
    accent: '#a8ecd3',
    blurb: 'A local book importer and reading workbench that turns PDFs and EPUBs into editable, runnable chapters.',
    routes: [['book-studio.html', 'Book Studio']]
  },
  {
    id: 'workspace',
    label: 'Workspace',
    kicker: 'FILES · CAPTURE · DISPLAY',
    accent: '#b6a8cb',
    blurb: 'The supporting surfaces around the main learning workspaces.',
    routes: [
      ['projects.html', 'Files'],
      ['content-pack-maker.html', 'Content Pack Maker'],
      ['demo.html', 'Phase One demo'],
      ['floating.html', 'Second display'],
      ['delivery-board.html', 'Delivery board'],
      ['project-map.html', 'Project map'],
      ['ui-history.html', 'UI history'],
      ['how.html', 'How it works'],
      ['blog.html', 'Blog']
    ]
  }
];

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const appDirectory = join(root, 'app');
const ledgerPath = join(root, 'docs', 'ui-history.json');
const dataPath = join(appDirectory, 'ui-history-data.js');

function decode(value) {
  return String(value || '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

function inlineCount(tag, name) {
  const markup = String(tag || '');
  const marker = name + '="';
  const start = markup.indexOf(marker);
  if (start < 0) return 0;
  const value = markup.slice(start + marker.length).split('"')[0];
  return value ? value.split(',').filter(Boolean).length : 0;
}

async function routeDetails(file) {
  const path = join(appDirectory, file);
  const markup = await readFile(path, 'utf8');
  const title = decode(markup.match(/<title>([\s\S]*?)<\/title>/i)?.[1] || file);
  const moduleTag = markup.match(/<script\b[^>]*\btype="module"[^>]*><\/script>/i)?.[0] || '';
  const styleTag = markup.match(/<link\b[^>]*\brel="stylesheet"[^>]*>/i)?.[0] || '';
  const bytes = Buffer.byteLength(markup);
  return {
    file,
    href: './' + file,
    title,
    bytes,
    modules: inlineCount(moduleTag, 'data-modules'),
    styles: inlineCount(styleTag, 'data-sources')
  };
}

async function readLedger() {
  try {
    const ledger = JSON.parse(await readFile(ledgerPath, 'utf8'));
    if (!ledger || !Array.isArray(ledger.milestones)) throw new Error('missing milestones');
    ledger.snapshots = Array.isArray(ledger.snapshots) ? ledger.snapshots : [];
    return ledger;
  } catch (error) {
    throw new Error(`Could not read docs/ui-history.json: ${error.message}`);
  }
}

async function uiSources() {
  const appFiles = (await readdir(appDirectory))
    .filter(file => /\.(?:js|css)$/.test(file))
    .filter(file => !/^route-/.test(file))
    .filter(file => file !== 'ui-history-data.js');
  const files = appFiles.map(file => ({name: `app/${file}`, path: join(appDirectory, file)}));
  for (const extra of ['src/editor.js', 'src/editor.css']) {
    const path = join(root, extra);
    try {
      await stat(path);
      files.push({name: extra, path});
    } catch {}
  }
  files.sort((a, b) => a.name.localeCompare(b.name));
  const loaded = [];
  for (const file of files) loaded.push({name: file.name, source: await readFile(file.path, 'utf8')});
  const fingerprint = createHash('sha256');
  for (const file of loaded) fingerprint.update(file.name).update('\0').update(file.source).update('\0');
  return {
    count: loaded.length,
    bytes: loaded.reduce((total, file) => total + Buffer.byteLength(file.source), 0),
    fingerprint: fingerprint.digest('hex')
  };
}

function cleanMilestone(milestone, surfacesById) {
  return {
    id: String(milestone.id || ''),
    date: String(milestone.date || ''),
    kicker: String(milestone.kicker || 'UI MILESTONE'),
    title: String(milestone.title || 'Untitled milestone'),
    summary: String(milestone.summary || ''),
    highlights: Array.isArray(milestone.highlights) ? milestone.highlights.map(String) : [],
    surfaces: (Array.isArray(milestone.surfaces) ? milestone.surfaces : [])
      .filter(id => surfacesById.has(id))
      .map(String)
  };
}

export async function buildUiHistory() {
  const ledger = await readLedger();
  const surfaces = [];
  const routes = [];
  const missing = [];
  for (const surface of SURFACES) {
    const surfaceRoutes = [];
    for (const [file, label] of surface.routes) {
      try {
        const details = await routeDetails(file);
        const route = {...details, label, surface: surface.id};
        surfaceRoutes.push(route);
        routes.push(route);
      } catch {
        missing.push(file);
      }
    }
    surfaces.push({
      id: surface.id,
      label: surface.label,
      kicker: surface.kicker,
      accent: surface.accent,
      blurb: surface.blurb,
      routes: surfaceRoutes
    });
  }
  if (missing.length) throw new Error(`UI history references missing route(s): ${missing.join(', ')}`);
  const mapped = new Set(routes.map(route => route.file));
  const unmapped = Object.keys(buildRoutes).map(route => `${route}.html`).filter(file => !mapped.has(file));
  if (unmapped.length) throw new Error(`Routed page(s) missing from the UI history map: ${unmapped.join(', ')}`);
  const captureFiles = uiCaptures.map(capture => capture.route.split('?')[0]);
  const unknownCaptures = captureFiles.filter(file => !Object.hasOwn(buildRoutes, file.replace(/\.html$/, '')));
  if (unknownCaptures.length) throw new Error(`UI capture(s) missing from the route catalog: ${unknownCaptures.join(', ')}`);

  const sources = await uiSources();
  const capturedAt = new Date().toISOString().slice(0, 10);
  const latest = ledger.snapshots.at(-1);
  const structural = {
    id: sources.fingerprint.slice(0, 12),
    capturedAt,
    routes: routes.length,
    surfaces: surfaces.length,
    sourceFiles: sources.count,
    bytes: sources.bytes,
    fingerprint: sources.fingerprint
  };
  // A frame belongs to the exact UI fingerprint that was captured. When a
  // build changes that fingerprint, drop the old gallery rather than showing
  // yesterday's screenshot under today's snapshot.
  if (latest?.images?.length && latest.visualFingerprint !== latest.fingerprint) {
    latest.images = [];
    delete latest.visualFingerprint;
  }
  if (!latest) {
    ledger.snapshots.push(structural);
  } else if (latest.fingerprint !== sources.fingerprint) {
    // A day is the useful grain for the public ledger. Several builds in one
    // day refine today's shape instead of creating indistinguishable entries.
    if (latest.capturedAt === capturedAt) Object.assign(latest, structural);
    else ledger.snapshots.push(structural);
    ledger.snapshots = ledger.snapshots.slice(-60);
  } else {
    Object.assign(latest, structural);
  }
  await writeFile(ledgerPath, JSON.stringify(ledger, null, 2) + '\n');
  const frameRoot = join(appDirectory, 'ui-history');
  const keepDates = new Set(ledger.snapshots.map(snapshot => snapshot.capturedAt));
  try {
    for (const entry of await readdir(frameRoot, {withFileTypes: true})) {
      if (entry.isDirectory() && !keepDates.has(entry.name)) {
        await rm(join(frameRoot, entry.name), {recursive: true, force: true});
      }
    }
  } catch {}


  const surfacesById = new Map(surfaces.map(surface => [surface.id, surface]));
  const milestones = ledger.milestones.map(milestone => cleanMilestone(milestone, surfacesById));
  const payload = {
    version: 1,
    startedAt: ledger.startedAt || capturedAt,
    current: {
      routes: routes.length,
      surfaces: surfaces.length,
      sourceFiles: sources.count,
      bytes: sources.bytes,
      fingerprint: sources.fingerprint,
      capturedAt
    },
    surfaces,
    routes,
    milestones,
    snapshots: ledger.snapshots.slice(-24)
  };
  const output = `// Generated by tools/build-ui-history.js. Do not edit by hand.\n` +
    `// Run \`npm run build\` after a UI change to record its structural snapshot.\n` +
    `export const uiHistory = Object.freeze(${JSON.stringify(payload, null, 2)});\n`;
  let previous = '';
  try { previous = await readFile(dataPath, 'utf8'); } catch {}
  const changed = previous !== output;
  if (changed) await writeFile(dataPath, output);
  console.log(`UI history: ${routes.length} routes across ${surfaces.length} surfaces · ${ledger.snapshots.length} snapshot(s).`);
  return changed;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  buildUiHistory().catch(error => {
    console.error(error.message || error);
    process.exitCode = 1;
  });
}
