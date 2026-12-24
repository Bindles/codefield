// One record for every HTML route in app/.
//
// Data only: tools/surface-map-check.mjs checks this list against app/*.html,
// app/navigation-model.js and tools/route-catalog.js, then renders
// docs/surface-map.md. Add a record here before adding a new HTML route.
//
// States:
//   canonical — one route for a core learner job.
//   alias     — old URL that redirects to the canonical route for the same job.
//   lab       — exploratory or experimental tool; not a core learner job.
//   utility   — support page opened from another surface.
//   internal  — delivery, history, demo, or launch page; not learner work.

export const SURFACE_STATES = Object.freeze([
  'canonical', 'alias', 'lab', 'utility', 'internal'
]);

export const SURFACES = Object.freeze([
  {
    route: 'algorithm.html',
    name: 'Algorithm Studio',
    state: 'lab',
    jobId: 'algorithm-studio',
    job: 'Convert a structured plan across supported languages.',
    primaryAction: 'Write or paste a plan and pick a target language.',
    owner: 'visual',
    note: 'Portable subset only; not a general translator.'
  },
  {
    route: 'beginner.html',
    name: 'Learn (old URL)',
    state: 'alias',
    jobId: 'learn',
    canonical: 'learn.html',
    job: 'Follow guided lessons with runnable examples and checkpoints.',
    primaryAction: 'Open Learn.',
    owner: 'learning'
  },
  {
    route: 'blog.html',
    name: 'Launch story',
    state: 'utility',
    jobId: 'launch-story',
    job: 'Read the public launch story.',
    primaryAction: 'Read the story.',
    owner: 'meta'
  },
  {
    route: 'book-studio.html',
    name: 'Book Studio',
    state: 'canonical',
    jobId: 'books',
    job: 'Import books and study their code labs.',
    primaryAction: 'Import or open a book.',
    owner: 'learning'
  },
  {
    route: 'bootdev-roadmap.html',
    name: 'Boot.dev Path roadmap',
    state: 'internal',
    jobId: 'bootdev-roadmap',
    job: 'Track the Boot.dev Path, its shipped lessons, and its quality gates.',
    primaryAction: 'Open the bootdev-roadmap.html file in a browser.',
    owner: 'learning',
    note: 'Offline board built by tools/bootdev-roadmap.mjs; no route entry.'
  },
  {
    route: 'bug-hunt.html',
    name: 'Bug Hunt',
    state: 'canonical',
    jobId: 'bug-hunt',
    job: 'Fix broken code and name the root cause.',
    primaryAction: 'Open a broken program and fix it.',
    owner: 'learning',
    note: 'Dedicated track; shares the Learn group (C01).'
  },
  {
    route: 'content-pack-maker.html',
    name: 'Content Pack Maker',
    state: 'canonical',
    jobId: 'content-pack-maker',
    job: 'Build and validate content packs with lessons and paths.',
    primaryAction: 'Paste or import a pack and validate it.',
    owner: 'content'
  },
  {
    route: 'delivery-board.html',
    name: 'Delivery Pulse',
    state: 'internal',
    jobId: 'delivery-board',
    job: 'Track weighted delivery status and open project cards.',
    primaryAction: 'Review the delivery board.',
    owner: 'project',
    note: 'Project status page, not learner work.'
  },
  {
    route: 'demo.html',
    name: 'Phase One demo',
    state: 'internal',
    jobId: 'phase-one-demo',
    job: 'Play the recorded Phase One walkthrough.',
    primaryAction: 'Play the demo.',
    owner: 'project',
    note: 'Walkthrough for the Phase One launch.'
  },
  {
    route: 'doc-window.html',
    name: 'Method documentation',
    state: 'utility',
    jobId: 'doc-window',
    job: 'Read method documentation in a separate window.',
    primaryAction: 'Read the page or open the original.',
    owner: 'reference',
    note: 'Opened from the editor and method explorer.'
  },
  {
    route: 'documentation-lab.html',
    name: 'Documentation lab',
    state: 'lab',
    jobId: 'documentation-lab',
    job: 'Read references and keep a personal list of useful links.',
    primaryAction: 'Open a reference and save links.',
    owner: 'reference',
    note: 'Not in main navigation; opened from language tools.'
  },
  {
    route: 'first-problem.html',
    name: 'Learn (old URL)',
    state: 'alias',
    jobId: 'learn',
    canonical: 'learn.html',
    job: 'Follow guided lessons with runnable examples and checkpoints.',
    primaryAction: 'Open Learn.',
    owner: 'learning'
  },
  {
    route: 'floating.html',
    name: 'Second display',
    state: 'utility',
    jobId: 'second-display',
    job: 'Mirror code and result on a second display.',
    primaryAction: 'Pair a second display.',
    owner: 'workspace'
  },
  {
    route: 'how.html',
    name: 'How it works',
    state: 'utility',
    jobId: 'how-it-works',
    job: 'Read how the Codefield 2.0 learning loop works.',
    primaryAction: 'Read how it works.',
    owner: 'meta'
  },
  {
    route: 'index.html',
    name: 'Playground',
    state: 'canonical',
    jobId: 'playground',
    job: 'Write and run code with live values, Atlas, and method help.',
    primaryAction: 'Edit code and run it.',
    owner: 'workspace'
  },
  {
    route: 'iron-engine/index.html',
    name: 'Iron × Codefield live compiler',
    state: 'lab',
    jobId: 'iron-demo',
    job: 'Show the Iron UP live compiler and development journal.',
    primaryAction: 'Try a live compiler example and inspect its output.',
    owner: 'visual',
    note: 'Iron experiment page; not in the shared navigation.'
  },
  {
    route: 'language-reference.html',
    name: 'Language reference',
    state: 'canonical',
    jobId: 'reference',
    job: 'Read official docs beside a runnable editor.',
    primaryAction: 'Choose a language or topic and try an example.',
    owner: 'learning'
  },
  {
    route: 'learn-v2.html',
    name: 'Learn (old URL)',
    state: 'alias',
    jobId: 'learn',
    canonical: 'learn.html',
    job: 'Follow guided lessons with runnable examples and checkpoints.',
    primaryAction: 'Open Learn.',
    owner: 'learning'
  },
  {
    route: 'learn.html',
    name: 'Learn',
    state: 'canonical',
    jobId: 'learn',
    job: 'Follow guided lessons with runnable examples and checkpoints.',
    primaryAction: 'Open a lesson and run its checkpoint.',
    owner: 'learning'
  },
  {
    route: 'learning-lab.html',
    name: 'Learning Lab',
    state: 'canonical',
    jobId: 'learning-lab',
    job: 'Study how attention, memory, and practice work.',
    primaryAction: 'Start the Learning Lab course.',
    owner: 'learning',
    note: 'Study-skills course; shares the Learn group (C01).'
  },
  {
    route: 'learning-paths.html',
    name: 'Problem paths',
    state: 'canonical',
    jobId: 'learning-paths',
    job: 'Browse skill paths and their linked lessons.',
    primaryAction: 'Choose a path.',
    owner: 'learning',
    note: 'Overlaps Skills explorer and Practice discovery (C01, C02).'
  },
  {
    route: 'offline.html',
    name: 'Offline playground',
    state: 'utility',
    jobId: 'offline-playground',
    job: 'Edit and run JavaScript without a network.',
    primaryAction: 'Open the offline editor.',
    owner: 'workspace',
    note: 'Fallback surface; linked from Playground and Reference.'
  },
  {
    route: 'original-track.html',
    name: 'Original challenges',
    state: 'canonical',
    jobId: 'original-challenges',
    job: 'Work through 27 Codefield original challenges.',
    primaryAction: 'Choose a challenge.',
    owner: 'learning',
    note: 'Original lesson bank; shares the Learn group (C01).'
  },
  {
    route: 'practice.html',
    name: 'Practice (old URL)',
    state: 'alias',
    jobId: 'practice',
    canonical: 'problems-v2.html',
    job: 'Solve practice problems and check public examples.',
    primaryAction: 'Open Practice.',
    owner: 'practice'
  },
  {
    route: 'problem-maker.html',
    name: 'Problem Maker',
    state: 'canonical',
    jobId: 'problem-maker',
    job: 'Write custom practice problems with examples.',
    primaryAction: 'Create or import a problem.',
    owner: 'practice'
  },
  {
    route: 'problem-trails.html',
    name: 'Problem trails',
    state: 'canonical',
    jobId: 'programs',
    job: 'Follow a technique trail and play short rounds.',
    primaryAction: 'Pick a trail and start a round.',
    owner: 'practice',
    note: 'Primary rail calls this Programs; overlaps Practice (C02).'
  },
  {
    route: 'problems-v2.html',
    name: 'Practice',
    state: 'canonical',
    jobId: 'practice',
    job: 'Solve practice problems and check public examples.',
    primaryAction: 'Open a problem and run examples.',
    owner: 'practice'
  },
  {
    route: 'program-board.html',
    name: 'Program Board',
    state: 'lab',
    jobId: 'program-board',
    job: 'Pipeline pure scripts into one value and copy pseudocode.',
    primaryAction: 'Attach scripts to a source value.',
    owner: 'visual',
    note: 'Overlaps the visual labs (C03).'
  },
  {
    route: 'project-map.html',
    name: 'Project Map',
    state: 'internal',
    jobId: 'delivery-map',
    job: 'Map project areas, cards, and proof from delivery data.',
    primaryAction: 'Inspect the delivery project map.',
    owner: 'project',
    note: 'Delivery map, not the code project map (scene-project.html).'
  },
  {
    route: 'projects.html',
    name: 'Files',
    state: 'canonical',
    jobId: 'files',
    job: 'Edit, search, and version local project files.',
    primaryAction: 'Open or import a file.',
    owner: 'workspace',
    note: 'File name is projects.html; the UI label is Files.'
  },
  {
    route: 'roadmap/index.html',
    name: 'Delivery Kanban',
    state: 'internal',
    jobId: 'delivery-kanban',
    job: 'Browse the generated workspace delivery Kanban.',
    primaryAction: 'Open a card or filter the board.',
    owner: 'project',
    note: 'Generated view of docs/WORKSPACE-KANBAN.md; companion to delivery-board.html.'
  },
  {
    route: 'ruby-trail.html',
    name: 'Ruby Trail',
    state: 'canonical',
    jobId: 'ruby-trail',
    job: 'Learn Ruby through guided lessons, reference, and a notebook.',
    primaryAction: 'Start a Ruby lesson.',
    owner: 'learning',
    note: 'Dedicated track; shares the Learn group (C01).'
  },
  {
    route: 'rustlings.html',
    name: 'Rustlings, rebuilt',
    state: 'canonical',
    jobId: 'rustlings',
    job: 'Learn Rust by repairing failing Rustlings exercises.',
    primaryAction: 'Run an exercise and fix it.',
    owner: 'learning',
    note: 'Dedicated track; shares the Learn group (C01).'
  },
  {
    route: 'scene-lab.html',
    name: 'Scene Lab',
    state: 'canonical',
    jobId: 'scene-lab',
    job: 'Attach scripts to scene objects and replay their state.',
    primaryAction: 'Attach a script or open the demo scene.',
    owner: 'visual',
    note: 'Primary rail entry; overlaps Script Board (C03).'
  },
  {
    route: 'scene-project.html',
    name: 'Scene Project',
    state: 'lab',
    jobId: 'scene-project',
    job: 'Map a local project, inspect callers, and write tasks.',
    primaryAction: 'Open a folder or the example project.',
    owner: 'visual',
    note: 'Build menu link; not in the main route catalog.'
  },
  {
    route: 'script-board.html',
    name: 'Script Board',
    state: 'canonical',
    jobId: 'script-board',
    job: 'Attach behaviours to scene values and watch a live board.',
    primaryAction: 'Attach a script or restore the sample.',
    owner: 'visual',
    note: 'Primary rail calls this Board; overlaps Scene Lab (C03).'
  },
  {
    route: 'skill-explorer.html',
    name: 'Skills explorer',
    state: 'canonical',
    jobId: 'skills',
    job: 'Explore techniques and see related practice progress.',
    primaryAction: 'Pick a skill and open a problem.',
    owner: 'practice',
    note: 'Linked from Programs pages; overlaps Problem paths (C02).'
  },
  {
    route: 'snapshot.html',
    name: 'Codefield snapshot',
    state: 'utility',
    jobId: 'snapshot',
    job: 'View a read-only shared snapshot or embed.',
    primaryAction: 'Open the copy in Playground.',
    owner: 'workspace'
  },
  {
    route: 'ui-history.html',
    name: 'UI history',
    state: 'internal',
    jobId: 'ui-history',
    job: 'Browse captures of the changing workspace UI.',
    primaryAction: 'Browse the UI history.',
    owner: 'project'
  },
  {
    route: 'visualization.html',
    name: 'Visual Studio',
    state: 'lab',
    jobId: 'visual-studio',
    job: 'Connect blocks and watch generated code.',
    primaryAction: 'Build a block program or open an example.',
    owner: 'visual',
    note: 'Overlaps Algorithm Studio and the visual labs (C03).'
  },
  {
    route: 'voice-guide.html',
    name: 'Voice integration',
    state: 'utility',
    jobId: 'voice-guide',
    job: 'Read how external voice clients use the core command interface.',
    primaryAction: 'Read the integration guide.',
    owner: 'assistant',
    note: 'Opened from the Voice workspace.'
  },
  {
    route: 'voice.html',
    name: 'Voice workspace',
    state: 'canonical',
    jobId: 'voice',
    job: 'Edit and run code with spoken or typed commands.',
    primaryAction: 'Speak or type a command.',
    owner: 'assistant'
  },
  {
    route: 'web-lab.html',
    name: 'Web Lab',
    state: 'lab',
    jobId: 'web-lab',
    job: 'Build and preview a Rails or Sinatra app in the browser.',
    primaryAction: 'Edit an app file and run Preview.',
    owner: 'visual',
    note: 'Overlaps the visual labs (C03).'
  }
]);
