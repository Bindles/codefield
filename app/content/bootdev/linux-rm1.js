import { p, bash, note, quiz, retrieval, dive, step } from './shared.js';

// RM1 next-chapter lessons for "Linux 1: The Shell" (bd-linux), chapter 1.
export const linuxRm1Lessons = [
  dive({
    id: 'bd-linux-ls',
    number: 2,
    title: 'List files and read long output',
    summary: '`ls` lists the names in a directory. `ls -l` adds the type, permissions, size, and date for each entry.',
    language: 'bash',
    level: 'beginner',
    minutes: 30,
    tags: ['Linux', 'Shell', 'Files'],
    objectives: [
      'List the names in a directory without changing the working directory.',
      'Read the type character and metadata columns of `ls -l`.',
      'Tell a directory entry from a file entry in long output.'
    ],
    body: [
      p('`ls` prints the names in one directory, sorted by name. With no argument it lists the working directory; with a path it lists that directory and leaves you where you are. Use `pwd` when you need to confirm your place.'),
      bash(`pwd\nls\nls books\nls -l books/guide.txt`, '`ls` lists the home directory. `ls books` lists inside `books` without moving you. `ls -l` adds one metadata line for a single entry.'),
      p('Each long line starts with the entry type: `d` for a directory and `-` for a regular file. Then come nine permission characters, the link count, owner, group, size in bytes, date, and finally the name. Read the name at the right end and the type at the left end.'),
      note('Deep dive · names first, metadata second', 'Plain `ls` is for names and quick checks. `ls -l` answers a different question: what kind of entry is this, who may use it, and how large is it? Start with plain `ls`, then add `-l` only when you need those columns.', 'tip'),
      quiz('You run `ls books` from `/home/learner`. What is the working directory afterward?', ['`/home/learner/books`', '`/home/learner`', '`/`', '`/home`'], 1, '`ls` only reads a directory listing. It does not change the working directory; `cd` does that.'),
      retrieval('What information does `ls -l` add to a plain `ls` listing?', 'Each entry gets a line with its type (`d` or `-`), permissions, link count, owner, group, size, date, and name. Plain `ls` prints only names.', 'Look at the leftmost character and the columns before the name.')
    ],
    rule: { title: 'List one directory', text: '`ls` lists names; `ls -l` shows type and metadata for each entry. Passing a path lists that directory without moving you into it.' },
    trap: { title: 'Reading a path as a directory name', text: '`ls books` prints the names inside `books`, not `books` itself. To see `books` as an entry, list its parent with `ls -l`. Run `pwd` if you are unsure which directory a relative path starts from.' },
    see: { title: 'read a long line from both ends', text: 'Cover the middle columns. The rightmost word is the name; the first character is the type. `d` means directory and `-` means regular file.' },
    ladder: ['Run `ls` and `ls -l` in the same directory and compare the output.', 'Predict which entry starts with `d` before you run `ls -l books`.', 'Write the command that lists only the metadata for `/home/learner/run.sh` without changing directory.'],
    plan: ['Minutes 0–10: read what `ls` and `ls -l` show.', 'Minutes 10–20: predict each line of the example, then run it.', 'Minutes 20–30: quiz, retrieval, and the checkpoint.'],
    checkpoint: { prompt: 'Print the names from `names = ["run.sh", "books", "notes", "logs", "books.txt"]` sorted and separated by single spaces.', language: 'python', starter: 'names = ["run.sh", "books", "notes", "logs", "books.txt"]\n', expect: { kind: 'output', value: 'books books.txt logs notes run.sh' }, hints: ['`sorted(names)` returns a new list in alphabetical order.', 'Join the sorted names with a single space.'], solution: 'names = ["run.sh", "books", "notes", "logs", "books.txt"]\nprint(" ".join(sorted(names)))' },
    problem: 'bd-linux-list-names',
    steps: [step('read', 'Names and columns', 'What plain `ls` and `ls -l` each print.'), step('predict', 'List a directory', 'Predict whether `ls books` changes the working directory.'), step('trace', 'Read one long line', 'Follow the type, permissions, size, date, and name columns.'), step('quiz', 'Type and place', 'Pick the command that lists a directory without moving.')]
  }),
  dive({
    id: 'bd-linux-quotes',
    number: 3,
    title: 'Quotes change what one argument is',
    summary: 'The shell splits a command line into words at unquoted spaces. Quotes keep spaces inside one argument.',
    language: 'bash',
    level: 'beginner',
    minutes: 30,
    tags: ['Linux', 'Shell', 'Quoting'],
    objectives: [
      'Explain how unquoted spaces split a command line into arguments.',
      'Use quotes to pass a path or text with spaces as one argument.',
      'Predict how many arguments the command receives from a quoted line.'
    ],
    body: [
      p('Before a command runs, the shell splits the line into words at unquoted spaces. The first word is the command; the rest become its arguments. `echo hello world` passes two arguments, `hello` and `world`.'),
      bash(`echo hello world\necho "hello   world"\ncd "notes"\npwd\ncat "plan.txt"`, 'The second `echo` receives one argument that contains three spaces. Quotes let `cd` and `cat` take a single name.'),
      p('Quotes are removed before the command sees its arguments. `cd "notes"` passes `notes`; `cd "my notes"` passes one argument with a space, while `cd my notes` passes two arguments and fails. Quote any path that might contain a space.'),
      note('Deep dive · count the arguments, not the output', '`echo A B` and `echo "A B"` look similar on screen, but the first command gets two arguments and the second gets one. Read the line and bracket each argument the shell will pass before you run it.', 'tip'),
      quiz('How many arguments does `echo "red blue"` pass to `echo`?', ['Zero', 'One', 'Two', 'Three'], 1, 'The quotes keep `red blue` together, so `echo` receives one argument.'),
      retrieval('Why does `cd My Notes` fail when `cd "My Notes"` works?', 'Unquoted spaces split the line into two arguments, so `cd` receives `My` and `Notes`. Quotes keep `My Notes` as one directory name.', 'Count the words the shell passes to `cd`.')
    ],
    rule: { title: 'Quotes make one argument', text: 'Unquoted spaces split a command line into arguments. Quote text or a path with spaces so the command receives it as one argument.' },
    trap: { title: 'Putting a quote after the space', text: '`cd My "Notes"` still passes two arguments: `My` and `Notes`. The whole name with spaces must sit inside one pair of quotes.' },
    see: { title: 'bracket each argument', text: 'Rewrite `cd "my notes"` as `cd [my notes]` and `cd my notes` as `cd [my] [notes]`. Compare the two bracket groups with what `cd` expects.' },
    ladder: ['Predict how many arguments `echo one two three` passes.', 'Predict the arguments in `cat "notes/plan.txt"`.', 'Quote a path that contains a space and explain why the quotes are needed.'],
    plan: ['Minutes 0–10: read how the shell splits words.', 'Minutes 10–20: predict argument counts, then run the example.', 'Minutes 20–30: quiz, retrieval, and the checkpoint.'],
    checkpoint: { prompt: 'Print how many arguments are in `args = ["red blue", "green"]`.', language: 'python', starter: 'args = ["red blue", "green"]\n', expect: { kind: 'output', value: '2' }, hints: ['`len(args)` counts the items in the list.', '`red blue` is one item even though it contains a space.'], solution: 'args = ["red blue", "green"]\nprint(len(args))' },
    problem: 'bd-linux-quoted-args',
    steps: [step('read', 'Words and arguments', 'Where the shell splits a command line.'), step('predict', 'Count arguments', 'How many arguments does the quoted `echo` get?'), step('trace', 'Quote a path', 'Follow the words from the command line to `cd` and `cat`.'), step('quiz', 'Spaces in names', 'Pick the command that receives one argument with a space.')]
  })
];
