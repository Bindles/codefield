// Single source for the shared Codefield navigation.
//
// Keep this module free of DOM access so Node tests can verify every route
// link before the route build runs.

export const PRIMARY_GROUPS = [
  { name: 'Playground', href: './index.html', pages: ['index.html'] },
  { name: 'Learn', href: './learn.html', pages: ['learn.html', 'learn-v2.html', 'first-problem.html', 'beginner.html'] },
  { name: 'Practice', href: './problems-v2.html?mode=problem', pages: ['problems-v2.html', 'practice.html'] },
  { name: 'Programs', href: './problem-trails.html', pages: ['problem-trails.html', 'learning-paths.html', 'skill-explorer.html'] },
  { name: 'Board', href: './script-board.html', pages: ['script-board.html'] },
  { name: 'Scene Lab', href: './scene-lab.html', pages: ['scene-lab.html'] }
];

export const MORE_GROUPS = [
  { name: 'Books', href: './book-studio.html', pages: ['book-studio.html'] },
  { name: 'Web Lab', href: './web-lab.html', pages: ['web-lab.html'] },
  { name: 'Program Board', href: './program-board.html', pages: ['program-board.html'] },
  { name: 'Voice', href: './voice.html', pages: ['voice.html'] }
];

export const DESTINATION_SECTIONS = [
  {
    title: 'Learn',
    links: [
      { name: 'Learning Lab', href: './learning-lab.html' },
      { name: 'Bug Hunt', href: './bug-hunt.html' },
      { name: 'Rustlings, compared', href: './rustlings.html' },
      { name: 'Ruby Trail', href: './ruby-trail.html' },
      { name: 'Original challenges', href: './original-track.html' },
      { name: 'The Forge Line', href: './learn.html?lesson=forge-line-keeper-lamp' }
    ]
  },
  {
    title: 'Practice',
    links: [
      { name: 'Files', href: './projects.html' },
      { name: 'Problem Maker', href: './problem-maker.html' },
      { name: 'Content Pack Maker', href: './content-pack-maker.html' }
    ]
  },
  {
    title: 'Build',
    links: [
      { name: 'Algorithm Studio', href: './algorithm.html' },
      { name: 'Visual Studio', href: './visualization.html' },
      { name: 'Scene project', href: './scene-project.html' }
    ]
  },
  {
    title: 'Reference',
    links: [
      { name: 'Language reference', href: './language-reference.html' },
      { name: 'How it works', href: './how.html' },
      { name: 'Languages & runtimes', href: '#runtimes' },
      { name: 'UI history', href: './ui-history.html' },
      { name: 'Delivery board', href: './delivery-board.html' },
      { name: 'Phase One demo', href: './demo.html' },
      { name: 'Offline playground', href: './offline.html' }
    ]
  }
];

export function pageOfHref(href) {
  return String(href || '').split('?')[0].split('#')[0].replace(/^\.\//, '');
}

export function isPrimaryPage(path) {
  return PRIMARY_GROUPS.some(group => group.pages.includes(path));
}

export function isMorePage(path) {
  return MORE_GROUPS.some(group => group.pages.includes(path))
    || DESTINATION_SECTIONS.some(section => section.links.some(link => pageOfHref(link.href) === path));
}
