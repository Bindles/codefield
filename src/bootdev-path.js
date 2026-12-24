// The Boot.dev Path: a sequenced backend curriculum that is similar to
// Boot.dev's Backend path (Python + Go) and deeper at every step.
// One source of truth: Learn, the flow route, the job roll-up and the
// generated content indexes all read this list.

export const BOOTDEV_PATH_ID = 'bootdev-backend';

export const BOOTDEV_STAGES = [
  {
    id: 'bd-stage-0',
    title: 'Stage 0 · Start and study',
    summary: 'Learn how to study before the first line of code: attention, memory, spacing, retrieval, and self-explanation.',
    gate: 'Plan one week of study and explain the predict-run-explain loop.',
    hours: 4
  },
  {
    id: 'bd-stage-1',
    title: 'Stage 1 · Python foundations',
    summary: 'Python from values to files, the shell, and Git. The tools every later idea stands on.',
    gate: 'Write a small Python program from a blank file, use the shell to run it, and commit it with a clear message.',
    hours: 46
  },
  {
    id: 'bd-stage-2',
    title: 'Stage 2 · Read, model, debug',
    summary: 'How the machine holds values and how to find a wrong value without guessing.',
    gate: 'Predict the output of a short program, trace it, and fix one bug with a failing test.',
    hours: 24
  },
  {
    id: 'bd-stage-3',
    title: 'Stage 3 · Design and abstraction',
    summary: 'Object-oriented and functional design, the core data structures, and the cost of each choice.',
    gate: 'Choose a data structure and a design style, explain the trade-off, and pass the tests.',
    hours: 40
  },
  {
    id: 'bd-stage-4',
    title: 'Stage 4 · Go and services',
    summary: 'Go from first program to a service: types, errors, concurrency, HTTP clients, and SQL.',
    gate: 'Build a small Go service that reads a database and answers an HTTP request.',
    hours: 40
  },
  {
    id: 'bd-stage-5',
    title: 'Stage 5 · Servers and the web',
    summary: 'HTTP servers, storage, sessions, authentication, file servers, and one guided agent project.',
    gate: 'Add one authenticated endpoint with tests and explain the request-to-database path.',
    hours: 32
  },
  {
    id: 'bd-stage-6',
    title: 'Stage 6 · Run it for real',
    summary: 'Containers, continuous integration, logs, metrics, and health checks.',
    gate: 'Run the service in a container, pass its tests in CI, and read one log line back to its request.',
    hours: 28
  },
  {
    id: 'bd-stage-7',
    title: 'Stage 7 · Security and scale',
    summary: 'Web security from authentication to incident response, then queues and pub/sub.',
    gate: 'Find one security flaw in a small diff and explain one delivery rule for a queue.',
    hours: 24
  },
  {
    id: 'bd-stage-8',
    title: 'Stage 8 · Capstone and career',
    summary: 'Use AI tools without losing the skill, present your work, and ship a capstone service.',
    gate: 'A second person can build, test, and run the capstone from its README.',
    hours: 20
  }
];

// skip: true removes the track from the visible path (kept when a later
// revision retires a track). planned is the number of lessons the full track
// will hold. chapters is the chapter plan: the first word of each chapter
// title is the planned lesson count for that chapter.
export const BOOTDEV_TRACKS = [
  {
    id: 'learning-to-learn',
    stage: 'bd-stage-0',
    kind: 'course',
    title: 'Learning to Learn',
    blurb: 'The study skills the rest of the path uses: attention, memory, retrieval, and spacing.',
    lessons: 10,
    planned: 10,
    chapters: ['10 lessons on attention, memory, retrieval, and spacing, already shipped as the Learning to Learn track.']
  },
  {
    id: 'bd-python',
    stage: 'bd-stage-1',
    kind: 'course',
    title: 'Python: Build It Twice',
    blurb: 'Python from the first print to files and errors, then the same tool in two styles.',
    lessons: 30,
    planned: 30,
    chapters: [
      '8 lessons: values, types, and expressions, then the two ways to print output.',
      '8 lessons: control flow, loops, and functions with returns and scope.',
      '7 lessons: lists, dictionaries, strings, and the cost of each lookup.',
      '7 lessons: files, errors, modules, and a first tool that reads a file and reports.'
    ]
  },
  {
    id: 'bookbot-path',
    stage: 'bd-stage-1',
    kind: 'project',
    title: 'BookBot',
    blurb: 'Read a text file, count words, report the top words, and tell the user when the file is missing.',
    lessons: 1,
    planned: 1,
    minutes: 90,
    projectId: 'bookbot',
    chapters: [
      '1 guided lesson with three milestones: parse, count, and report.'
    ]
  },
  {
    id: 'bd-linux',
    stage: 'bd-stage-1',
    kind: 'course',
    title: 'Linux 1: The Shell',
    blurb: 'The command line, files and paths, pipes and redirection, packages, and editors.',
    lessons: 28,
    planned: 28,
    chapters: [
      '7 lessons: the shell, navigation, files, and the shape of a path.',
      '7 lessons: pipes, redirection, filters, and text tools.',
      '7 lessons: users, groups, permissions, and the save-to-file habit.',
      '7 lessons: packages, the PATH, and reading manuals.'
    ]
  },
  {
    id: 'bd-linux2',
    stage: 'bd-stage-1',
    kind: 'course',
    title: 'Linux 2: Processes and Signals',
    blurb: 'Processes, the proc filesystem, signals, networking basics, and scripting the shell.',
    lessons: 26,
    planned: 26,
    chapters: [
      '7 lessons: a process, its fork, and its exit code.',
      '7 lessons: the proc filesystem, systemd, and services.',
      '6 lessons: signals, jobs, jobs control, and traps.',
      '6 lessons: ports, sockets, netstat, and IPv4 and IPv6.'
    ]
  },
  {
    id: 'bd-git',
    stage: 'bd-stage-1',
    kind: 'course',
    title: 'Git 1: Commits and Branches',
    blurb: 'Commits, branches, merges, and the object model behind them.',
    lessons: 28,
    planned: 28,
    chapters: [
      '7 lessons: init, status, diff, log, and what a commit is.',
      '7 lessons: blobs, trees, and commits, and how they form one graph.',
      '7 lessons: branches, switches, and merges.',
      '7 lessons: conflicts, resolving, and the merge commit.'
    ]
  },
  {
    id: 'bd-git2',
    stage: 'bd-stage-1',
    kind: 'course',
    title: 'Git 2: Teams and History',
    blurb: 'Rebase, remotes, worktrees, bisect, and how to work on a team.',
    lessons: 24,
    planned: 24,
    chapters: [
      '6 lessons: remotes, fetch, pull, push, and tracking branches.',
      '6 lessons: rebase, rewrite, and when to keep history.',
      '6 lessons: worktrees, bisect, blame, and the reflog.',
      '6 lessons: pull requests, review, and the team rules.'
    ]
  },
  {
    id: 'bd-models',
    stage: 'bd-stage-2',
    kind: 'course',
    title: 'Programming Models',
    blurb: 'The machine behind the language: values, memory, references, trade-offs, and growth.',
    lessons: 30,
    planned: 30,
    chapters: [
      '8 lessons: how a program stores values: bits, types, and memory.',
      '8 lessons: references, aliasing, copying, and mutation.',
      '7 lessons: trade-offs: speed, memory, and how to measure them.',
      '7 lessons: what breaks at scale: data, limits, and growth.'
    ]
  },
  {
    id: 'bd-debug',
    stage: 'bd-stage-2',
    kind: 'course',
    title: 'Debugging Lab',
    blurb: 'Reproduce, isolate, fix, prevent. Stack traces, traces, tests, and quick fixes.',
    lessons: 26,
    planned: 26,
    chapters: [
      '7 lessons: reading errors, stack traces, and logs without panic.',
      '7 lessons: reproduce, isolate, fix, and prevent.',
      '6 lessons: tests as the proof of a fix.',
      '6 lessons: bug hunts: the common bug and the subtle bug.'
    ]
  },
  {
    id: 'fix-it-debug-path',
    stage: 'bd-stage-2',
    kind: 'project',
    title: 'Fix-It Pack',
    blurb: 'Five small Python programs with real bugs: a loop, a branch, an alias, a return, and a guard.',
    lessons: 5,
    planned: 5,
    minutes: 50,
    chapters: [
      '5 guided repairs: off-by-one, wrong branch, alias, missing return, bad guard.'
    ]
  },
  {
    id: 'bd-oop',
    stage: 'bd-stage-3',
    kind: 'course',
    title: 'Object-Oriented Programming',
    blurb: 'Classes, encapsulation, composition, polymorphism, and the alternative to OOP.',
    lessons: 30,
    planned: 30,
    chapters: [
      '8 lessons: classes, objects, state, and methods.',
      '8 lessons: inheritance, polymorphism, and when to avoid it.',
      '7 lessons: protected members, composition, and abstraction.',
      '7 lessons: when not to use OOP, and the clean-code list.'
    ]
  },
  {
    id: 'bd-fp',
    stage: 'bd-stage-3',
    kind: 'course',
    title: 'Functional Programming',
    blurb: 'Pure functions, closures, recursion, decorators, and lazy pipelines.',
    lessons: 28,
    planned: 28,
    chapters: [
      '7 lessons: pure functions, first-class functions, and functions as values.',
      '7 lessons: map, filter, reduce, and closures.',
      '7 lessons: recursion, accumulators, and namespaces.',
      '7 lessons: decorators, currying, and sum types.'
    ]
  },
  {
    id: 'bd-dsa',
    stage: 'bd-stage-3',
    kind: 'course',
    title: 'Data Structures and Algorithms',
    blurb: 'Big-O, sorting, stacks, queues, linked lists, trees, tries, hash maps, graphs, and P vs NP.',
    lessons: 36,
    planned: 36,
    chapters: [
      '9 lessons: algorithms, Big-O, and the cost of a loop.',
      '9 lessons: sorting, binary search, recursion, and stacks.',
      '9 lessons: linked lists, queues, trees, tries, and hash maps.',
      '9 lessons: graphs, BFS, DFS, path search, and the limits: P vs NP.'
    ]
  },
  {
    id: 'bd-go',
    stage: 'bd-stage-4',
    kind: 'course',
    title: 'Go: Build It Properly',
    blurb: 'Types, interfaces, errors, slices, maps, pointers, generics, and concurrency.',
    lessons: 30,
    planned: 30,
    chapters: [
      '8 lessons: types, variables, functions, and control flow.',
      '8 lessons: structs, interfaces, and errors.',
      '7 lessons: slices, maps, pointers, and packages.',
      '7 lessons: concurrency, generics, and enums.'
    ]
  },
  {
    id: 'bd-http-clients',
    stage: 'bd-stage-4',
    kind: 'course',
    title: 'HTTP Clients',
    blurb: 'DNS, URIs, headers, methods, JSON, caching, and errors, in Go.',
    lessons: 22,
    planned: 22,
    chapters: [
      '6 lessons: HTTP concepts, DNS, and URIs.',
      '6 lessons: headers, methods, and paths.',
      '5 lessons: JSON, HTTPS, and errors.',
      '5 lessons: cURL, timeouts, and retries.'
    ]
  },
  {
    id: 'bd-sql',
    stage: 'bd-stage-4',
    kind: 'course',
    title: 'SQL and Data Modelling',
    blurb: 'Relational modelling first, then queries, joins, transactions, indexes, and query plans.',
    lessons: 28,
    planned: 28,
    chapters: [
      '7 lessons: tables, constraints, CRUD, and the relational model.',
      '7 lessons: SELECT, filtering, grouping, and subqueries.',
      '7 lessons: joins, normal forms, and how to model data.',
      '7 lessons: indexes, transactions, and performance.'
    ]
  },
  {
    id: 'bd-http-servers',
    stage: 'bd-stage-5',
    kind: 'course',
    title: 'HTTP Servers',
    blurb: 'Servers, routing, JSON, storage, sessions, authentication, authorization, and docs.',
    lessons: 30,
    planned: 30,
    chapters: [
      '8 lessons: servers, routing, and handlers.',
      '8 lessons: JSON, storage, and the request lifetime.',
      '7 lessons: authentication, authorization, and sessions.',
      '7 lessons: webhooks, documentation, and API design.'
    ]
  },
  {
    id: 'bd-files',
    stage: 'bd-stage-5',
    kind: 'course',
    title: 'File Servers and Caches',
    blurb: 'Static files, fetching remote files, object storage, streaming, and cache rules.',
    lessons: 22,
    planned: 22,
    chapters: [
      '6 lessons: serving files, MIME types, and path safety.',
      '6 lessons: fetching remote files and handling size limits.',
      '5 lessons: caches, TTLs, and invalidation.',
      '5 lessons: object storage, video streaming, and the CDN.'
    ]
  },
  {
    id: 'bd-docker',
    stage: 'bd-stage-6',
    kind: 'course',
    title: 'Docker',
    blurb: 'Images, layers, volumes, networks, Compose, and debugging containers.',
    lessons: 24,
    planned: 24,
    chapters: [
      '6 lessons: containers, images, and how they differ.',
      '6 lessons: storage, execution, and the filesystem.',
      '6 lessons: networking, Dockerfiles, and Compose.',
      '6 lessons: debugging containers and publishing images.'
    ]
  },
  {
    id: 'bd-cicd',
    stage: 'bd-stage-6',
    kind: 'course',
    title: 'CI/CD',
    blurb: 'Continuous integration, build artifacts, reproducible builds, and release checks.',
    lessons: 20,
    planned: 20,
    chapters: [
      '5 lessons: continuous integration, tests, and the build gate.',
      '5 lessons: continuous delivery, artifacts, and versioning.',
      '5 lessons: pipeline configuration, secrets, and caching.',
      '5 lessons: rollouts, rollbacks, and release checks.'
    ]
  },
  {
    id: 'bd-observability',
    stage: 'bd-stage-6',
    kind: 'course',
    title: 'Logging and Observability',
    blurb: 'Log levels, structured logs, metrics, health checks, and one debug trace.',
    lessons: 20,
    planned: 20,
    chapters: [
      '5 lessons: logs, levels, and structured log lines.',
      '5 lessons: metrics, counters, and health checks.',
      '5 lessons: alerting, dashboards, and traces.',
      '5 lessons: debugging a failure from the evidence.'
    ]
  },
  {
    id: 'bd-security',
    stage: 'bd-stage-7',
    kind: 'course',
    title: 'Web Security',
    blurb: 'Authentication, authorization, injection, XSS, secrets, secure transport, and incident response.',
    lessons: 26,
    planned: 26,
    chapters: [
      '7 lessons: authentication, authorization, and the OWASP list.',
      '6 lessons: injection, XSS, and input boundaries.',
      '7 lessons: secrets, secure storage, and secure transport.',
      '6 lessons: DDoS, the infrastructure, and incident response.'
    ]
  },
  {
    id: 'bd-pubsub',
    stage: 'bd-stage-7',
    kind: 'course',
    title: 'Pub/Sub Architecture',
    blurb: 'Queues, topics, delivery rules, routing, retries, and durable consumers.',
    lessons: 24,
    planned: 24,
    chapters: [
      '6 lessons: queues, topics, and the message broker.',
      '6 lessons: publishers, subscribers, and routing.',
      '6 lessons: delivery, acks, and retries.',
      '6 lessons: serialization and scaling consumers.'
    ]
  },
  {
    id: 'bd-career',
    stage: 'bd-stage-8',
    kind: 'course',
    title: 'AI Coding and Job Search',
    blurb: 'Use AI tools without losing the skill, present your projects, and apply well.',
    lessons: 18,
    planned: 18,
    chapters: [
      '6 lessons: AI coding: pipelines, tools, prompts, context, and feedback loops.',
      '6 lessons: resumes, project write-ups, and proof of work.',
      '6 lessons: interviews, portfolios, and the application plan.'
    ]
  }
];

// Guided and portfolio projects. These are listed by projects.js from the
// packs that carry them; the manifest repeats the milestone names so a test
// can check that the pack and the path agree.
export const BOOTDEV_PROJECTS = [
  { id: 'bookbot', track: 'bookbot-path', title: 'BookBot', goal: 'Read a text file, count words, report the top words, and handle a missing file.', milestones: ['bookbot-parse', 'bookbot-count', 'bookbot-report'] },
  { id: 'fix-it-pack', track: 'fix-it-debug-path', title: 'Fix-It Pack', goal: 'Repair five failing Python programs: a loop, a branch, an alias, a return, and a guard.', milestones: ['fix-off-by-one', 'fix-wrong-branch', 'fix-alias-mutation', 'fix-missing-return', 'fix-bad-boundary'] },
  { id: 'deeper-python', track: 'bd-python', title: 'Deeper Python Tool', goal: 'Write the same text-report tool twice: once with functions and once with classes.', milestones: [] },
  { id: 'asteroids', track: 'bd-oop', title: 'Asteroids', goal: 'Build a small game with a loop, a player, and moving targets.', milestones: [] },
  { id: 'pokedex', track: 'bd-http-clients', title: 'Pokedex', goal: 'Build a command-line tool that fetches data, caches it, and reports it.', milestones: [] },
  { id: 'blog-aggregator', track: 'bd-sql', title: 'Blog Aggregator', goal: 'Build a Go service with a database that reads feeds and lists posts.', milestones: [] },
  { id: 'static-site-generator', track: 'bd-http-servers', title: 'Static Site Generator', goal: 'Turn text nodes into a static site: nodes, inline, blocks, then files.', milestones: [] },
  { id: 'ai-agent', track: 'bd-http-servers', title: 'AI Agent', goal: 'An optional project: models, tools, function calling, and a loop that uses them.', milestones: [] },
  { id: 'personal-project', track: 'bd-dsa', title: 'Personal Project', goal: 'Build something of your own with the tools from Stages 1–3.', milestones: [] },
  { id: 'capstone', track: 'bd-career', title: 'Capstone Service', goal: 'A deployable service with database, auth, tests, CI, a container, and a README that runs.', milestones: [] }
];

const byId = new Map(BOOTDEV_STAGES.map(stage => [stage.id, stage]));
const titleCase = text => text.replace(/\b\w/g, letter => letter.toUpperCase());

for (const track of BOOTDEV_TRACKS) {
  if (!byId.has(track.stage)) throw new Error(`Boot.dev Path track ${track.id} uses missing stage ${track.stage}`);
  if (!Array.isArray(track.chapters) || !track.chapters.length) throw new Error(`Boot.dev Path track ${track.id} needs a chapter plan`);
  track.chapterPlan = track.chapters.map((text, index) => {
    const count = Number.parseInt(text, 10);
    if (!Number.isInteger(count) || count < 1) throw new Error(`Boot.dev Path track ${track.id} chapter ${index + 1} needs a lesson count`);
    const title = text.replace(/^\d+\s+lessons?:\s*/i, '').trim();
    return { id: `${track.id}-ch-${String(index + 1).padStart(2, '0')}`, title: titleCase(title), summary: text, plannedLessons: count };
  });
  const planned = track.chapterPlan.reduce((total, chapter) => total + chapter.plannedLessons, 0);
  if (planned !== track.planned) throw new Error(`Boot.dev Path track ${track.id} chapter plan has ${planned} lessons but planned is ${track.planned}`);
}

export const BOOTDEV_TRACK_BY_ID = new Map(BOOTDEV_TRACKS.map(track => [track.id, track]));

export const bootdevTrackIds = () => BOOTDEV_TRACKS.filter(track => !track.skip).map(track => track.id);

export const bootdevTrack = id => BOOTDEV_TRACK_BY_ID.get(id) || null;

export const bootdevStages = () => BOOTDEV_STAGES.map(stage => ({
  ...stage,
  tracks: BOOTDEV_TRACKS.filter(track => !track.skip && track.stage === stage.id).map(track => track.id),
  hours: BOOTDEV_TRACKS.filter(track => track.stage === stage.id).reduce((total, track) => total + (track.hours || 0), stage.hours)
}));

/** The flow route: stages, tracks, chapter plans, and the few-line rule for each stage. */
export const bootdevFlow = () => bootdevStages().map(stage => ({
  id: stage.id,
  title: stage.title,
  summary: stage.summary,
  gate: stage.gate,
  hours: stage.hours,
  tracks: stage.tracks.map(id => {
    const track = BOOTDEV_TRACK_BY_ID.get(id);
    return {
      id: track.id,
      title: track.title,
      blurb: track.blurb,
      kind: track.kind,
      lessonCount: track.lessons,
      planned: track.planned,
      minutes: track.minutes || 0,
      chapters: track.chapterPlan.map(chapter => ({ id: chapter.id, title: chapter.title, plannedLessons: chapter.plannedLessons }))
    };
  })
}));

/** The size summary used in docs and tests. */
export const bootdevSummary = () => ({
  stages: BOOTDEV_STAGES.length,
  tracks: BOOTDEV_TRACKS.filter(track => !track.skip).length,
  projects: BOOTDEV_PROJECTS.length,
  chapters: BOOTDEV_TRACKS.reduce((total, track) => total + track.chapterPlan.length, 0),
  plannedLessons: BOOTDEV_TRACKS.reduce((total, track) => total + track.planned, 0),
  chaptersByTrack: Object.fromEntries(BOOTDEV_TRACKS.map(track => [track.id, track.chapterPlan.length]))
});

/** Classes and functions for the rendered track page; total === 0 means there is no code in this track. */
export const bootdevCourses = () => ({
  total: BOOTDEV_TRACKS.length,
  courses: BOOTDEV_TRACKS.filter(track => track.kind === 'course').length,
  projects: BOOTDEV_TRACKS.filter(track => track.kind === 'project').length
});
