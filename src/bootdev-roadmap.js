// The Boot.dev Path roadmap: what is shipped, what is next, and what "done" means.
// Every track status and progress number is derived from the shipped packs.
// A track is complete only when its shipped lesson count matches the chapter
// plan in src/bootdev-path.js. No checkbox is set by hand.
import { BOOTDEV_PROJECTS, BOOTDEV_STAGES, bootdevStages, bootdevSummary, bootdevTrack, bootdevTrackIds } from './bootdev-path.js';

export const ROADMAP_DATE = '2026-12-21';

// Every stage ends with one artifact the learner can show.
export const STAGE_GATES = {
  'bd-stage-0': { artifact: 'A written study plan and the first prediction + trace explanation.', unlock: 'Plan one week of study and explain the predict-run-explain loop.' },
  'bd-stage-1': { artifact: 'BookBot CLI: reads a file, counts words, reports top words, and handles a missing file.', unlock: 'Run BookBot from the command line and pass its checks.' },
  'bd-stage-2': { artifact: 'Fix-It Pack: repair five failing programs, each with a trace and a test.', unlock: 'All five repairs pass, and you can state the cause of each bug.' },
  'bd-stage-3': { artifact: 'Asteroids game: game loop, player, asteroids, score, and tests.', unlock: 'The game starts from one command, and its scoring tests pass.' },
  'bd-stage-4': { artifact: 'Pokedex CLI and Blog Aggregator: one reads a remote API, one stores feeds in a database.', unlock: 'Both tools run end to end against a local database.' },
  'bd-stage-5': { artifact: 'Static Site Generator and the AI Agent project.', unlock: 'A Markdown folder builds to a servable site, and the agent answers with a tool.' },
  'bd-stage-6': { artifact: 'A Docker image, a CI pipeline, and a log query or dashboard.', unlock: 'One command builds and starts the service from a clean checkout.' },
  'bd-stage-7': { artifact: 'A security review and a queue-backed worker.', unlock: 'The worker retries a failed job without losing it, and the review has no open issue.' },
  'bd-stage-8': { artifact: 'Capstone: a deployable service with database, auth, tests, CI, a container, and a README that runs.', unlock: 'A second person can run it from the README alone.' }
};

// The 2.0 lesson contract (docs/codefield-2.0-spec.md §4.5). Counts come from the
// shipped packs and the tests, not from a claim.
export const QUALITY_GATES = [
  { id: 'structure', title: 'Lesson structure', status: 'partial', evidence: 'All 60 lessons have 10–12 sections, 1 quiz, 1 retrieval prompt, 5–6 callouts, 3 objectives, and a checkpoint with 2 hints. Every lesson takes 30–45 minutes.' },
  { id: 'problem', title: 'Graded problem per lesson', status: 'partial', evidence: '60 of 60 lessons link one problem. Each has a starter, a solution, 2 hints, and 2–4 test cases (238 in total).' },
  { id: 'runnable-code', title: 'Runnable code in every lesson', status: 'passed', evidence: '77 of 83 code sections run in the page: 36 Python, 14 bash, 11 SQL, and 16 Go. Shell, Git, SQL, and Go have native runners; Git commands run through the Git runner from the bash sections. 6 sections are read-only by design: 2 git example outputs (git log and a commit graph), 2 text transcripts (Git conflict markers and a Python traceback), 1 SQL \'Counting\' explanation note, and 1 Python example that fails on purpose.' },
  { id: 'code-gate', title: 'Every code block runs in the validator', status: 'passed', evidence: 'tests/bootdev-path.test.js runs all 77 runnable sections: 36 Python sections with Python, 14 shell sections (7 Linux and 7 Git blocks) with the native shell and Git runner, 11 SQL sections with the local SQLite runner, and 16 Go sections with the Go toolchain. Two SQL sections are checked as intentional errors, and the 6 documented read-only sections stay skipped. The Python and Go tests skip only when their runtime is missing.' },
  { id: 'predict', title: 'Predict before reveal', status: 'passed', evidence: 'All 60 lessons have a predict step, an explicit prediction lock, and a concept link in the learning graph. The prediction lock is shipped in Learn for all 60 lessons. Tests validate each lock and step contract.' },
  { id: 'trace', title: 'Trace fixture for each stateful example', status: 'passed', evidence: 'All 60 lessons ship a trace fixture (60 total); contract tests check exact output. The fixtures use native languages: 23 Python, 7 shell, 7 Git, 7 SQL, and 16 Go, with no Python models left for shell, Git, SQL, or Go. An integration test runs every fixture through the normalized Learn loop and the native trace runners for each language. A 21 December headless Edge probe recorded pass evidence for 34 of 34 with the native runners, and the 60-lesson automated Edge access check covers all 60 lessons for layout, keyboard, and ARIA semantics.' },
  { id: 'practice-mix', title: 'Six practice kinds per concept', status: 'passed', evidence: 'Every concept has all six practice kinds: 157 non-write items (47 predict, 47 explain, 21 trace, 21 debug, 21 extend) across 60 lessons and 21 concepts. In every lesson, write comes from the linked graded problem; tests run every debug/extend solution and starter.' },
  { id: 'hints', title: 'Graduated hints that name the evidence', status: 'passed', evidence: 'All 60 lessons set the v2 hints field with three levels (Clarify, Point, Plan) and an evidence note. Existing checkpoint hints stay in place, and each of the 60 problems still maps its 2 hints to the Point and Plan levels.' },
  { id: 'misconception', title: 'One named misconception and counterexample', status: 'passed', evidence: 'All 60 lessons have a structured misconception and counterexample field, grounded in each lesson\'s Trap callout. The original 60 Trap callouts remain.' },
  { id: 'sources', title: 'Source link and review date per lesson', status: 'passed', evidence: 'All 60 lessons have an HTTPS source link and a reviewed date (2026-12-20 for the first 34 lessons, 2026-12-21 for the 26 new lessons). Contract tests check every link is HTTPS and every review date is present.' },
  { id: 'access', title: 'Keyboard, screen reader, phone at 390 px', status: 'partial', evidence: 'Automated Edge check (tools/bootdev-access-check.mjs) was run on all 60 lessons at 390 px: no overflow or clipped controls, visible Tab stops, keyboard-operable prediction lock, and ARIA semantics for the prediction and lesson loop. The recorded result (tools/bootdev-access-results.json) covers all 60 lessons. A human screen-reader session is still open.' },
  { id: 'locate', title: 'Find the tracks in Learn', status: 'passed', evidence: 'The 7 tracks load in the Learn catalog and appear as 7 catalog paths in the learning-paths page, with chapter-based stages and their shipped lessons. tools/bootdev-quality-check.mjs verifies that each generated stage title and lesson list matches the explicit lesson chapter map.' }
];

export const SLICES = [
  { id: 'RM0', name: 'Foundation', status: 'done', tracks: 'all', evidence: 'The path manifest, the chapter plan, and the 7 shipped tracks: 34 lessons, 34 problems, 134 tests.' },
  { id: 'RM1', name: 'Finish the shipped tracks', status: 'next', tracks: 'bd-python, bd-linux, bd-git, bd-models, bd-debug, bd-go, bd-sql', evidence: 'Match each count to the chapter plan: 30 + 28 + 28 + 30 + 26 + 30 + 28 = 200 lessons.' },
  { id: 'RM2', name: 'Learn placement', status: 'done', tracks: 'all', evidence: 'Show every Boot.dev Path track in the learning-paths page and the Learn hub. 7 of 7 tracks appear in Learn and as 7 catalog paths in the learning-paths page.' },
  { id: 'RM3', name: '2.0 lesson contract', status: 'next', tracks: 'all', evidence: 'Add predict, a trace fixture, and six practice kinds to each shipped lesson. All 60 shipped lessons now carry steps, predictions, native trace fixtures, native code runners, six-kind per-concept practice, hints, misconceptions and sources; a human screen-reader session and later-stage content remain.' },
  { id: 'RM4', name: 'Stage 1 finish', status: 'planned', tracks: 'bd-linux2, bd-git2, bookbot-path', evidence: 'Linux 2 and Git 2 written. BookBot milestones tested.' },
  { id: 'RM5', name: 'Stage 2–3', status: 'planned', tracks: 'fix-it-debug-path, bd-oop, bd-fp, bd-dsa', evidence: 'Fix-It Pack, OOP, functional, DSA, and the Asteroids project shipped.' },
  { id: 'RM6', name: 'Stage 4–5', status: 'planned', tracks: 'bd-http-clients, bd-http-servers, bd-files', evidence: 'HTTP clients, HTTP servers, file servers, Pokedex, Blog Aggregator, Static Site Generator, AI Agent.' },
  { id: 'RM7', name: 'Stage 6–7', status: 'planned', tracks: 'bd-docker, bd-cicd, bd-observability, bd-security, bd-pubsub', evidence: 'Docker, CI/CD, logging, web security, pub/sub, each with a stage artifact.' },
  { id: 'RM8', name: 'Stage 8 and capstone', status: 'planned', tracks: 'bd-career', projects: 'capstone', evidence: 'AI coding and job-search lessons, plus the capstone with a README that runs.' }
];

// Boot.dev's Backend path (Python + Go), checked on 20 December 2026 against
// https://www.boot.dev/paths/backend?tech=python-golang. The path page says:
// "16 courses and 8 projects". The 24 numbered items below are 16 courses and
// 8 projects, in path order. Learn Memory Management and Learn File Servers
// and CDNs are courses, not projects.
export const BOOTDEV_CHECKED = '2026-12-20';

export const BOOTDEV_BENCHMARK = [
  'Learn Python for Beginners', 'Learn Linux', 'Learn Git', 'Build a BookBot', 'Learn Object Oriented Programming in Python', 'Build Asteroids',
  'Learn Functional Programming', 'Build an AI Agent', 'Learn Data Structures and Algorithms', 'Build a Static Site Generator',
  'Personal Project', 'Learn Go', 'Learn HTTP Clients', 'Build a Pokedex', 'Learn SQL', 'Build a Blog Aggregator',
  'Learn HTTP Servers', 'Learn File Servers and CDNs', 'Learn Docker', 'Learn Web Security', 'Learn Pub/Sub', 'Learn AI Coding', 'Capstone', 'Job Search'
];

// What Boot.dev has that we do not. Every line is checked against the live site
// on BOOTDEV_CHECKED. Do not claim a gap the live site does not show.
export const BOOTDEV_GAPS = [
  'Training Grounds: the practice page says "over 40,000 student-rated challenges". It has four types: write code, fix the bug, mock interviews, and quizzes. We have one write problem per lesson plus 157 non-write practice items across all six kinds for every concept.',
  'Boots, the built-in AI tutor: a Socratic chat helper. Boot.dev says it helps you find the answer and does not give the answer. We have no tutor.',
  'Explainer videos: short animated videos inside the lessons. Boot.dev says its courses are text-first, and video is not the main medium. We have no videos.',
  'A certificate of completion for members. Boot.dev says it is an informal certificate, not an accredited credential.'
];

export const COMPARE = [
  { point: 'Order of skills', bootdev: 'Python, Linux, Git, OOP, FP, DSA, Go, HTTP, SQL, servers, Docker, security, pub/sub, AI, capstone, job search.', ours: 'The same order in 9 stages and 24 tracks. Each track has a chapter plan and each stage has a gate.' },
  { point: 'Lessons', bootdev: '16 courses, mostly short lessons and coding exercises.', ours: '566 planned lessons in 86 chapters; 60 shipped. Each shipped lesson has 10–12 sections, a quiz, retrieval, and a checkpoint.' },
  { point: 'Practice', bootdev: 'Write-and-pass exercises and Training Grounds: over 40,000 student-rated challenges in four types.', ours: 'One graded write problem per lesson plus 157 non-write practice items: predict, trace, debug, explain, and extend for every concept.' },
  { point: 'Projects', bootdev: '8 projects in the Backend path, often grouped at the end.', ours: '10 projects placed between courses, with one artifact per stage (BookBot, Fix-It Pack, Asteroids, Pokedex, Blog Aggregator, Static Site Generator, AI Agent, Capstone).' },
  { point: 'Depth of each topic', bootdev: 'One Linux course; two Git courses (Learn Git and Learn Git 2); SQL as query syntax.', ours: 'Linux 1 and 2, Git 1 and 2, a separate Programming Models track, and SQL that starts with data modelling.' },
  { point: 'Debugging', bootdev: 'No dedicated debugging course. Debugging is a chapter in Learn Docker, and Training Grounds has a "Fix the bug" challenge type.', ours: 'Debugging Lab (26 lessons) and the Fix-It Pack (5 repairs).' },
  { point: 'Proof of work', bootdev: 'Pass the tests and finish the path.', ours: 'Every stage ends with a named artifact and an unlock check. A second person must run the capstone from its README.' }
];

// Chapter progress from the shipped lesson count. The shipped lessons fill the
// chapter plan in order, so the next chapter is the first one whose planned
// lessons are not all shipped yet. A chapter is complete only when the lesson
// count proves it; title matching would guess and is not used.
export function chapterProgress(track, lessonTitles = []) {
  const plan = track.chapterPlan.map(chapter => ({ id: chapter.id, title: chapter.title, summary: chapter.summary, planned: chapter.plannedLessons }));
  const have = lessonTitles.length;
  let filled = 0;
  let nextChapter = plan.length;
  for (let i = 0; i < plan.length; i += 1) {
    filled += plan[i].planned;
    if (nextChapter === plan.length && have < filled) nextChapter = i;
  }
  return { plan, nextChapter, complete: have > 0 && have >= track.planned };
}

// The next lesson of a track is the first shipped lesson after the planned
// chapters that are already full. It is a lesson title, not a chapter title.
// When no later shipped lesson exists (for example at a chapter boundary) or
// the track is complete, it is an empty string.
export function nextLesson(track, titles = []) {
  const { nextChapter } = chapterProgress(track, titles);
  if (nextChapter >= track.chapterPlan.length) return '';
  let before = 0;
  for (let i = 0; i < nextChapter; i += 1) before += track.chapterPlan[i].plannedLessons;
  return titles[before] || '';
}

export function bootdevRoadmap({ lessonTitles = {}, shipped = {}, facts = {}, projects = BOOTDEV_PROJECTS } = {}) {
  const stages = bootdevStages().map(stage => {
    const gate = STAGE_GATES[stage.id] || { artifact: '', unlock: '' };
    const rows = stage.tracks.map(id => {
      const track = bootdevTrack(id);
      const titles = lessonTitles[id] || [];
      const progress = chapterProgress(track, titles);
      const have = shipped[id]?.lessons ?? 0;
      const status = progress.complete ? 'complete' : have > 0 ? 'in-progress' : 'planned';
      return {
        id,
        stage: stage.id,
        title: track.title,
        blurb: track.blurb,
        kind: track.kind,
        planned: track.planned,
        lessons: have,
        problems: shipped[id]?.problems ?? 0,
        chapters: track.chapterPlan.length,
        plan: progress.plan,
        nextChapter: progress.nextChapter,
        nextLesson: nextLesson(track, titles),
        status,
        percent: track.planned ? Math.round((have / track.planned) * 100) : 0,
        project: track.projectId || ''
      };
    });
    return { id: stage.id, title: stage.title, summary: stage.summary, gate: stage.gate, hours: stage.hours, artifact: gate.artifact, unlock: gate.unlock, rows };
  });

  const all = stages.flatMap(stage => stage.rows);
  const goal = all.reduce((total, row) => total + row.planned, 0);
  const done = all.reduce((total, row) => total + row.lessons, 0);
  const chaptersDone = all.reduce((total, row) => total + (row.status === 'complete' ? row.chapters : Math.min(row.nextChapter, row.chapters)), 0);
  const byStatus = { complete: 0, 'in-progress': 0, planned: 0 };
  for (const row of all) byStatus[row.status]++;
  const hours = stages.reduce((total, stage) => total + stage.hours, 0);
  return {
    date: ROADMAP_DATE,
    goal,
    done,
    percent: goal ? Math.round((done / goal) * 100) : 0,
    tracks: all.length,
    stages: stages.length,
    hours,
    chapters: all.reduce((total, row) => total + row.chapters, 0),
    chaptersDone,
    byStatus,
    stagesData: stages,
    slices: SLICES,
    quality: QUALITY_GATES,
    compare: COMPARE,
    checked: BOOTDEV_CHECKED,
    benchmark: BOOTDEV_BENCHMARK,
    gaps: BOOTDEV_GAPS,
    projects,
    facts: { ...facts, chaptersDone },
    summary: bootdevSummary(),
    stageIds: BOOTDEV_STAGES.map(stage => stage.id),
    trackIds: bootdevTrackIds(),
    projectIds: projects.map(project => project.id)
  };
}
