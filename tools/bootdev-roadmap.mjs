// Build and check the offline Boot.dev Path roadmap board.
// Source of truth: src/bootdev-roadmap.js + src/bootdev-roadmap-live.js.
// Output: app/bootdev-roadmap.html (one self-contained file, no route entry).
// Usage: node tools/bootdev-roadmap.mjs build | check
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { bootdevRoadmapLive } from '../src/bootdev-roadmap-live.js';

const path = name => fileURLToPath(new URL('../' + name, import.meta.url));
const template = path('tools/bootdev-roadmap.template.html');
const output = path('app/bootdev-roadmap.html');
const MARKER = '/*DATA*/';

// One plain object with everything the page draws. Keep it JSON-safe.
export function boardData(roadmap = bootdevRoadmapLive()) {
  return {
    date: roadmap.date,
    checked: roadmap.checked,
    gaps: roadmap.gaps,
    goal: roadmap.goal,
    done: roadmap.done,
    percent: roadmap.percent,
    hours: roadmap.hours,
    chapters: roadmap.chapters,
    chaptersDone: roadmap.chaptersDone,
    byStatus: roadmap.byStatus,
    facts: roadmap.facts,
    stages: roadmap.stagesData.map(stage => ({
      id: stage.id,
      title: stage.title,
      summary: stage.summary,
      hours: stage.hours,
      artifact: stage.artifact,
      unlock: stage.unlock,
      rows: stage.rows.map(row => ({
        id: row.id,
        title: row.title,
        blurb: row.blurb,
        kind: row.kind,
        planned: row.planned,
        lessons: row.lessons,
        problems: row.problems,
        chapters: row.chapters,
        status: row.status,
        percent: row.percent,
        nextChapter: row.nextChapter,
        nextChapterTitle: row.plan[row.nextChapter]?.title || '',
        nextLesson: row.nextLesson,
        project: row.project
      }))
    })),
    slices: roadmap.slices,
    quality: roadmap.quality,
    compare: roadmap.compare,
    projects: roadmap.projects.map(project => ({ id: project.id, title: project.title, track: project.track, goal: project.goal, milestones: project.milestones || [] }))
  };
}

// Escape the few characters that must not appear inside a script element.
export function inject(source, data) {
  const json = JSON.stringify(data).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
  return source.replace(MARKER, () => json);
}

function build() {
  const source = fs.readFileSync(template, 'utf8');
  if (!source.includes(MARKER)) throw Error('Template has no data marker: ' + template);
  const html = inject(source, boardData());
  fs.mkdirSync(resolve(output, '..'), { recursive: true });
  fs.writeFileSync(output, html);
  console.log('Built ' + output + ' (' + html.length + ' bytes)');
}

function check() {
  if (!fs.existsSync(output)) throw Error('Board is missing. Run: node tools/bootdev-roadmap.mjs build');
  const html = fs.readFileSync(output, 'utf8');
  const expected = inject(fs.readFileSync(template, 'utf8'), boardData());
  if (html !== expected) throw Error('Board is stale against the template or the packs. Run: node tools/bootdev-roadmap.mjs build');
  if (html.includes(MARKER)) throw Error('Board still contains the data marker');
  console.log('Board is current (' + html.length + ' bytes)');
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const action = process.argv[2] || 'check';
  if (action === 'build') build();
  else if (action === 'check') check();
  else throw Error('Unknown action: ' + action + '. Use build or check.');
}
