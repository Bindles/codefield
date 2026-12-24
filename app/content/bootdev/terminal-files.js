import { p, py, bash, textCode, note, quiz, retrieval, drill, mission, dive, step } from './shared.js';

// Deeper lessons: "Linux 1: The Shell" (bd-linux), Stage 1.
export const terminalDeeper = [
  dive({
    id: 'bd-linux-files',
    number: 1,
    title: 'Paths are addresses',
    summary: 'An absolute path starts at the root. A relative path starts at the current directory. Know which one you are reading.',
    language: 'bash',
    level: 'beginner',
    minutes: 30,
    tags: ['Linux', 'Paths', 'Shell'],
    objectives: [
      'Tell an absolute path from a relative path.',
      'Use `.`, `..`, and `~` to move between directories.',
      'Predict where `cd ..` lands from any directory.'
    ],
    body: [
      p('Every file has one address: its absolute path, which starts at `/`. A relative path is read from the directory you are in now (the working directory). `pwd` prints the working directory; `ls` lists it.'),
      bash(`pwd
ls -la
cd /home/learner/books
cat ../notes/plan.txt`, '`..` is the parent directory. From books, `../notes/plan.txt` is a sibling directory.'),
      p('The shell does not think about "folders inside folders" like a desktop window. It walks one path segment at a time: start at the working directory, apply `..` for up, a name for down, until it reaches a file.'),
      note('Deep dive · what is the path of `.`?', '`.` is the working directory itself and `~` is your home directory. `cd` with no argument also goes home. These three are how you check or change the place a relative path starts.'),
      quiz('From `/home/learner/books`, where does `cd ..` put you?', ['/home/learner/books/..', '/home/learner', '/home', '/'], 1, '`..` is the parent of books, which is /home/learner.'),
      retrieval('How do you tell an absolute path from a relative path at a glance?', 'An absolute path starts with `/`. A relative path starts with a name, `.`, `..`, or `~` and is read from the working directory.', 'Look at the first character.')
    ],
    rule: { title: 'One address, two spellings', text: 'An absolute path starts at `/`. A relative path starts at the working directory. The same file has one absolute path and many relative ones.' },
    trap: { title: 'Assuming you are where you think', text: '`cd ..` from `/home/learner/books` goes to `/home/learner`, not back to your last command. Run `pwd` when a relative path surprises you.' },
    see: { title: 'walk the segments', text: 'Write the path on paper and cross off one segment per step: from `/home/learner/books`, `..` crosses off `books`, then `notes` adds one.' },
    ladder: ['Run `pwd` and `ls` in a scratch terminal.', 'Predict the result of `cd ..` twice from `/home/learner/books`.', 'Write the relative path from `books` to a file in the sibling `notes` directory.'],
    plan: ['Minutes 0–10: read the two path kinds.', 'Minutes 10–20: run the example and predict each line.', 'Minutes 20–30: quiz, retrieval, and the checkpoint.'],
    checkpoint: { prompt: 'Print the directory name `home` from the path `/home/learner`.', language: 'python', starter: 'path = "/home/learner"\n', expect: { kind: 'output', value: 'home' }, hints: ['Split on `/` gives ["", "home", "learner"].', 'The second piece is `home`.'], solution: 'path = "/home/learner"\nprint(path.split("/")[1])' },
    problem: 'bd-linux-path-parts',
    steps: [step('read', 'Two kinds of path', 'Where each one starts.'), step('predict', 'Where cd lands', 'From books, one step up.'), step('trace', 'Walk the path', 'Follow each component from the current directory.'), step('explain', 'Walk the path', 'Say the absolute path of ../notes.'), step('quiz', 'Relative or absolute', 'Pick the absolute path for ../notes from books.')]
  }),
  dive({
    id: 'bd-linux-pipes',
    number: 8,
    title: 'Pipes connect small tools',
    summary: 'One tool reads input, writes output. A pipe makes the output of one tool the input of the next.',
    language: 'bash',
    level: 'beginner',
    minutes: 30,
    tags: ['Linux', 'Pipes', 'Redirection'],
    objectives: [
      'Read `a | b` as "b takes the output of a".',
      'Redirect input with `<` and output with `>`.',
      'Explain why a pipeline does only as much work as the last tool needs.'
    ],
    body: [
      p('Each shell tool does one small job: `cat` shows text, `grep` keeps matching lines, `sort` orders lines, `wc -l` counts them. A pipe `|` connects them without a file in between.'),
      bash(`cat books.txt | grep -i whale | wc -l
grep -i whale books.txt > whale-lines.txt
wc -l < whale-lines.txt`, 'The first line prints a count. The second saves the matches. The third counts the saved file.'),
      p('Redirection writes to the filesystem: `>` replaces a file and `>>` adds to the end. A pipe keeps the text in memory. Use `>` when you need a record; use a pipe when the next step can consume a stream.'),
      quiz('What does `grep whale books.txt | wc -l` print?', ['The matching lines', 'The number of matching lines', 'The file size', 'An error'], 1, 'grep writes only the matching lines; wc -l counts them.'),
      retrieval('Which is faster to type, and why: writing a temporary file between two tools, or a pipe?', 'A pipe. The text goes straight from the first tool to the second without touching the disk.', 'Think about the `|` character.')
    ],
    rule: { title: 'Output becomes input', text: '`a | b` sends the output of `a` to the input of `b`. Small tools compose into one pipeline.' },
    trap: { title: '`>` replaces the file without asking', text: '`command > notes.txt` erases the old contents before it writes. Use `>>` to add, and check the path before you run it.' },
    see: { title: 'one stream at a time', text: 'Run the pipeline piece by piece: first `cat books.txt | head`, then add `| grep -i whale`, then add `| wc -l`. Each piece narrows the stream.' },
    ladder: ['Run each piece of the pipeline separately and read the output.', 'Predict how many lines `wc -l` prints before you run it.', 'Write a pipeline that counts unique lines.'],
    plan: ['Minutes 0–10: read the stream idea.', 'Minutes 10–20: run the pipeline pieces.', 'Minutes 20–30: quiz, retrieval, checkpoint.'],
    checkpoint: { prompt: 'Count how many lines contain the word `the` in the text `the cat\\nthe dog\\na bird` and print the count.', language: 'python', starter: 'lines = ["the cat", "the dog", "a bird"]\n', expect: { kind: 'output', value: '2' }, hints: ['A loop with a counter counts matches.', 'Add 1 when "the" appears in the line.'], solution: 'lines = ["the cat", "the dog", "a bird"]\ncount = 0\nfor line in lines:\n    if "the" in line:\n        count += 1\nprint(count)' },
    problem: 'bd-linux-count-lines',
    steps: [step('read', 'Small tools, one stream', 'Output of one is input of the next.'), step('predict', 'Count lines', 'What does wc -l print?'), step('trace', 'Narrow the stream', 'Watch the list get smaller at each step.'), step('debug', 'Keep the matches', 'Repair the pipeline so only matching lines reach wc -l.')]
  }),
  dive({
    id: 'bd-linux-permissions',
    number: 15,
    title: 'Permissions are three questions',
    summary: 'For any file, the system asks: who are you, what do you want to do, and does one bit allow it?',
    language: 'bash',
    level: 'beginner',
    minutes: 30,
    tags: ['Linux', 'Permissions', 'Users'],
    objectives: [
      'Read `rwxr-xr--` as owner, group, and other.',
      'Explain what `chmod +x` changes and why a script needs it.',
      'Choose the smallest permission that does the job.'
    ],
    body: [
      p('A file has three sets of permission bits: the owner, the group, and everyone else. Each set has three bits: `r` read, `w` write, `x` execute. `rwxr-xr--` is owner `rwx`, group `r-x`, other `r--`.'),
      bash(`ls -l run.sh
-rwxr-xr-x 1 learner staff 84 Dec 19 10:00 run.sh
chmod +x run.sh
./run.sh`, 'The owner can read, write, and run the script. The group can read and run it. Everyone else can read.'),
      p('Run `. /run.sh` without the `x` bit and the shell says permission denied: the file is readable text, but not a program for you. `chmod 644 file` is the usual choice for data: read and write for the owner, read only for the rest.'),
      quiz('What does `chmod +x run.sh` add?', ['Read for everyone', 'Execute for whoever had it before', 'Write for the owner', 'Ownership'], 0, 'The example adds the execute bit so the script can run.'),
      retrieval('What are the three permission questions for a file?', 'Who is asking (owner, group, other), what they want to do (read, write, execute), and whether the matching bit is set.', 'Think of three columns and three rows.')
    ],
    rule: { title: 'Three sets, three bits', text: 'Permissions are read by owner, group, and other. Each set allows read, write, and execute. Use the smallest set that works.' },
    trap: { title: '777 for everything', text: '`chmod 777` lets every user change the file. A script needs `x`, not `w` for everyone. Start from the least permission and add only what fails.' },
    see: { title: 'read the columns', text: 'Write `rwxr-xr--` in three groups on paper; under each write who it applies to. Run `ls -l` and repeat for a real file.' },
    ladder: ['Write the three groups for `r--r--r--`.', 'Predict whether `./run.sh` works before `chmod +x`.', 'Pick a permission for a private notes file and say why.'],
    plan: ['Minutes 0–10: read the three sets.', 'Minutes 10–20: run `ls -l` and read one line aloud.', 'Minutes 20–30: quiz, retrieval, checkpoint.'],
    checkpoint: { prompt: 'Print the permissions `r--` that the text `rwxr-xr--` gives to others (the last three characters).', language: 'python', starter: 'mode = "rwxr-xr--"\n', expect: { kind: 'output', value: 'r--' }, hints: ['The last three characters are the other set.', '`mode[-3:]` is the last three.'], solution: 'mode = "rwxr-xr--"\nprint(mode[-3:])' },
    problem: 'bd-linux-permission-bits',
    steps: [step('read', 'Three sets of bits', 'Owner, group, other.'), step('predict', 'Execute bit', 'Can ./run.sh run without x?'), step('trace', 'Check each bit', 'Walk owner, group, other and decide who can read, write, and execute.'), step('explain', 'Least permission', 'Why not 777?'), step('quiz', 'Least permission', 'Pick the mode that lets only the owner run the script.')]
  })
];
