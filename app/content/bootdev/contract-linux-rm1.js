// RM1 2.0 lesson contracts for "Linux 1: The Shell" (bd-linux), chapter 1.
const hint = (level, text, evidence) => ({ level, text, evidence });
const reviewed = '2026-12-21';

export const linuxRm1Contracts = {
  'bd-linux-ls': {
    conceptId: 'shell-and-files',
    prediction: {
      kind: 'choice',
      conceptId: 'shell-and-files',
      prompt: 'From `/home/learner`, what does `ls books` print?',
      options: [
        'The contents of `/home/learner`',
        'The names inside `/home/learner/books`',
        'Only the word `books`',
        'An error because `books` is not a file'
      ],
      answer: 1,
      explanation: '`ls` lists the directory given by its path argument. It prints the names inside `books` and leaves the shell in `/home/learner`.'
    },
    traceFixtures: [{
      id: 'bd-linux-ls-trace',
      conceptId: 'shell-and-files',
      language: 'bash',
      code: [
        'pwd',
        'ls books',
        'ls -l books/guide.txt',
        'ls notes'
      ].join('\n'),
      expected: {
        output: '/home/learner\nguide.txt\n-rw-r--r-- 1 learner staff 20 Dec 19 10:00 guide.txt\na.txt b.md plan.txt sub',
        minSteps: 4,
        facts: [
          'pwd prints /home/learner and ls books prints guide.txt without moving the shell',
          'ls -l prints the -rw-r--r-- type and permissions for guide.txt, and ls notes lists a.txt b.md plan.txt sub'
        ]
      }
    }],
    practice: [{
      id: 'bd-linux-ls-practice-predict',
      kind: 'predict',
      conceptId: 'shell-and-files',
      language: 'bash',
      prompt: 'You are in `/home/learner` and run `ls books`. What is printed?',
      options: [
        'The contents of `/home/learner`',
        'The names inside `/home/learner/books`',
        'Only the word `books`',
        'An error because `books` is not a file'
      ],
      answer: 1,
      starter: '',
      solution: '',
      hints: ['`ls` reads the directory path you pass it.', 'Reading a directory listing does not change the working directory.']
    }, {
      id: 'bd-linux-ls-practice-explain',
      kind: 'explain',
      conceptId: 'shell-and-files',
      language: 'bash',
      prompt: 'Explain what the first character and the last column of an `ls -l` line tell you.',
      answer: 'The first character is the entry type: `d` for a directory and `-` for a regular file. The last column is the entry name.',
      starter: '',
      solution: '',
      hints: ['Read the leftmost character first.', 'The name is the final whitespace-separated column.'],
      rubric: ['Names the type character (`d` or `-`)', 'Names the entry name as the last column']
    }],
    hints: [
      hint(1, 'Decide whether `ls` changes the working directory or only reads one.', 'Compare `ls` with `cd` in the rule.'),
      hint(2, 'Plain `ls` prints names. Read the leftmost character of an `ls -l` line for the type and the rightmost word for the name.', 'The first character is `d` for a directory and `-` for a file.'),
      hint(3, 'Run `ls books` for the names, then `ls -l books/guide.txt` for one long line and read its columns.', 'The long line starts with `-rw-r--r--` and ends with `guide.txt`.')
    ],
    misconception: 'Thinking that `ls books` changes the working directory to `books`.',
    counterexample: 'From `/home/learner`, `ls books` prints `guide.txt` and `pwd` still prints `/home/learner`; only `cd books` moves you.',
    source: { title: 'GNU Coreutils Manual: ls invocation', url: 'https://www.gnu.org/software/coreutils/manual/html_node/ls-invocation.html' },
    reviewed
  },
  'bd-linux-quotes': {
    conceptId: 'shell-and-files',
    prediction: {
      kind: 'choice',
      conceptId: 'shell-and-files',
      prompt: 'How many arguments does `echo` receive from `echo "red blue"`?',
      options: ['Zero', 'One', 'Two', 'Three'],
      answer: 1,
      explanation: 'The quotes keep `red blue` together as one argument. Without quotes, `echo` would receive two arguments.'
    },
    traceFixtures: [{
      id: 'bd-linux-quotes-trace',
      conceptId: 'shell-and-files',
      language: 'bash',
      code: [
        'echo one two',
        'echo "one   two"',
        'cd "notes"',
        'pwd'
      ].join('\n'),
      expected: {
        output: 'one two\none   two\n/home/learner/notes',
        minSteps: 4,
        facts: [
          'the first echo receives two arguments and joins them with one space, while echo "one   two" receives one argument with three spaces',
          'cd "notes" receives the single argument notes and moves the shell to /home/learner/notes, which pwd prints'
        ]
      }
    }],
    practice: [{
      id: 'bd-linux-quotes-practice-predict',
      kind: 'predict',
      conceptId: 'shell-and-files',
      language: 'bash',
      prompt: 'What does the shell pass to `cd` in `cd "my notes"`?',
      options: ['Two arguments: `my` and `notes`', 'One argument: `my notes`', 'No arguments', 'An error before `cd` runs'],
      answer: 1,
      starter: '',
      solution: '',
      hints: ['Quotes bracket one argument even when it contains spaces.', 'The quote characters are removed before `cd` sees the argument.']
    }, {
      id: 'bd-linux-quotes-practice-explain',
      kind: 'explain',
      conceptId: 'shell-and-files',
      language: 'bash',
      prompt: 'Explain why `cd My Notes` fails but `cd "My Notes"` works.',
      answer: 'Unquoted spaces split the line into two arguments, so `cd` receives `My` and `Notes`. Quotes keep `My Notes` as one directory name, so `cd` receives the path it needs.',
      starter: '',
      solution: '',
      hints: ['Count arguments, not visible words after echo prints.', 'The shell splits on whitespace only when no quote is open.'],
      rubric: ['Explains that unquoted spaces split into two arguments', 'Explains that quotes keep one argument with a space']
    }],
    hints: [
      hint(1, 'Count the arguments the shell passes, not the spaces you see in the output.', 'Bracket each argument in `echo one two` and `echo "one   two"`.'),
      hint(2, 'Unquoted whitespace ends an argument; quotes keep whitespace inside one argument.', '`cd "notes"` passes `notes`, and `cd "my notes"` passes one path with a space.'),
      hint(3, 'For `cd "notes"`, write the quoted section as one argument and read `pwd` after it runs.', 'The pwd line prints `/home/learner/notes`.')
    ],
    misconception: 'The quote characters are part of the argument sent to the command.',
    counterexample: '`cd "notes"` succeeds and moves to `/home/learner/notes`; the quotes control splitting and are removed before `cd` runs.',
    source: { title: 'GNU Bash Manual: Quoting', url: 'https://www.gnu.org/software/bash/manual/html_node/Quoting.html' },
    reviewed
  }
};
