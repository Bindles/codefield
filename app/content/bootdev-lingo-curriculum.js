// The Boot.dev Path: which tracks open in Learn, in which order, and the
// first lesson of each new track. The full path data (stages, chapter
// plans, projects) lives in src/bootdev-path.js.
//
// Each track listed here has at least one lesson; a test reads every lesson's
// language from the packed data so this file stays short.

export const bootdevLingoCurriculum = {
  stages: [
    {
      title: 'Stage 1 · Python foundations',
      summary: 'Build the machine model before the data structures arrive.',
      firstLessons: {
        python: 'bd-py-variables',
        bash: 'bd-linux-files',
        git: 'bd-git-commit'
      },
      tracks: [
        { id: 'bd-python', title: 'Python: Build It Twice', summary: 'Values, types, conditionals, loops, functions, lists, dictionaries, files, and classes.' },
        { id: 'bd-linux', title: 'Linux 1: The Shell', summary: 'The command line, files and paths, pipes, permissions, and packages.' },
        { id: 'bd-git', title: 'Git 1: Commits and Branches', summary: 'Commits, branches, merges, and the object model behind them.' }
      ]
    },
    {
      title: 'Stage 3 · Go and SQL',
      summary: 'Types and errors in Go, then relational modelling and queries in SQL.',
      firstLessons: {
        go: 'bd-go-basics',
        sql: 'bd-sql-relations'
      },
      tracks: [
        { id: 'bd-go', title: 'Go: Build It Properly', summary: 'Types, errors, and goroutines with an owner and an exit.' },
        { id: 'bd-sql', title: 'SQL and Data Modelling', summary: 'Tables and keys, WHERE before ORDER BY, joins, exact money, and indexes.' }
      ]
    },
    {
      title: 'Stage 2 · Read, model, debug',
      summary: 'See how the machine holds values, then find wrong values without guessing.',
      firstLessons: {
        go: 'bd-models-stack',
        python: 'bd-debug-errors'
      },
      tracks: [
        { id: 'bd-models', title: 'Programming Models', summary: 'Bits, types, references, trade-offs, and what breaks at scale.' },
        { id: 'bd-debug', title: 'Debugging Lab', summary: 'Errors, stack traces, reproduce, isolate, fix, prevent.' }
      ]
    }
  ]
};
