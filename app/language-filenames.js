// Solution filenames for the practice workbench. Kept separate from the full
// starter-content catalogue so Practice does not download every language's
// starter files just to label one tab.
const filenames = {
  c: 'main.c',
  go: 'main.go',
  elixir: 'main.exs',
  java: 'Main.java',
  crystal: 'main.cr',
  python: 'playground.py',
  csharp: 'Program.cs',
  cpp: 'playground.cpp',
  rust: 'playground.rs',
  ruby: 'playground.rb',
  javascript: 'playground.js'
};

export function solutionFilename(language) {
  return (filenames[language] || 'playground.js').replace(/^playground/, 'solution');
}
