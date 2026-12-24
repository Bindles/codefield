// Keep one entry per HTML route, in the order the page used to load its
// modules. The bundle is written beside the source modules so page-relative
// worker and document URLs keep the same meaning after bundling.
// The clean frames recorded by `npm run ui:capture`. Keep the route here so
// the visual history follows the same catalog as the bundled pages.
export const uiCaptures = [
  {
    id: 'playground',
    label: 'Playground',
    route: 'index.html',
    alt: 'The editor, live run rail, and reference shelf.'
  },
  {
    id: 'practice',
    label: 'Practice',
    route: 'problems-v2.html?mode=problem&p=running-sum-of-1d-array&language=rust',
    alt: 'A problem, examples, and the run rail.'
  },
  {
    id: 'learn',
    label: 'Learn',
    route: 'learn.html?lesson=rust-first-steps&language=rust',
    alt: 'A lesson with its workbench and study tools.'
  },
  {
    id: 'book-studio',
    label: 'Book Studio',
    route: 'book-studio.html',
    alt: 'The Book Studio shelf, with import and a private local library.'
  },
  {
    id: 'reference',
    label: 'Language Reference',
    route: 'language-reference.html?language=rust',
    alt: 'Official docs beside a runnable editor.'
  },
  {
    id: 'delivery-board',
    label: 'Delivery Board',
    route: 'delivery-board.html',
    alt: 'The weighted Delivery Pulse, category radar, critical path, and living card list.'
  },
  {
    id: 'project-map',
    label: 'Project Map',
    route: 'project-map.html',
    alt: 'The project tree, area canvas, and proof inspector built from the delivery data.'
  },
  {
    id: 'ui-history',
    label: 'UI History',
    route: 'ui-history.html',
    alt: 'The living map itself.'
  }
];

export const routes = {
  algorithm: ['unified-nav.js', 'algorithm.js', 'section-coach.js'],
  blog: ['global-entries.js'],
  'book-studio': ['unified-nav.js', 'book-studio.js'],
  'bug-hunt': ['unified-nav.js', 'bug-hunt.js'],
  'content-pack-maker': ['unified-nav.js', 'content-pack-maker.js'],
  'delivery-board': ['global-entries.js', 'delivery-board.js'],
  demo: ['global-entries.js', 'demo.js', 'brain.js'],
  'documentation-lab': ['unified-nav.js', 'documentation-lab.js'],
  floating: ['global-entries.js', 'floating.js', 'brain.js'],
  how: ['global-entries.js'],
  index: ['unified-nav.js', 'app.js', 'resume.js', 'appearance.js'],
  'language-reference': ['unified-nav.js', 'language-reference.js'],
  learn: ['unified-nav.js', 'learn.js', 'appearance.js'],
  'learning-lab': ['unified-nav.js', 'learning-lab.js'],
  'learning-paths': ['unified-nav.js', 'learning-paths.js'],
  'original-track': ['unified-nav.js', 'original-track.js'],
  'problem-maker': ['unified-nav.js', 'problem-maker.js'],
  'problem-trails': ['unified-nav.js', 'problem-trails.js'],
  'problems-v2': ['unified-nav.js', 'practice.js', 'appearance.js'],
  'program-board': ['unified-nav.js', 'program-board.js'],
  'project-map': ['global-entries.js', 'project-map.js'],
  projects: ['unified-nav.js', 'projects.js', 'section-coach.js'],
  'ruby-trail': ['unified-nav.js', 'ruby-trail.js', 'section-coach.js'],
  rustlings: ['unified-nav.js', 'rustlings.js'],
  'script-board': ['unified-nav.js', 'script-board.js'],
  'skill-explorer': ['unified-nav.js', 'skill-explorer.js'],
  'ui-history': ['unified-nav.js', 'ui-history.js'],
  visualization: ['unified-nav.js', 'visualization.js', 'section-coach.js'],
  voice: ['unified-nav.js', 'voice.js', 'section-coach.js'],
  'web-lab': ['unified-nav.js', 'web-lab.js', 'appearance.js']
};
