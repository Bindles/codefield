import { p, py, bash, go, sql, textCode, note, quiz, retrieval, drill, mission, dive, step } from './shared.js';

// More "Python: Build It Twice" lessons (bd-python) and the Linux/Git
// additions that complete the Stage 1 slice.
export const pythonIntermediate = [
  dive({
    id: 'bd-py-while-until',
    number: 5,
    title: 'While loops: stop when a condition fails',
    summary: 'A `while` loop runs until its condition turns false. The loop is only safe when the condition can change inside the body.',
    tags: ['Python', 'Loops', 'While'],
    minutes: 30,
    objectives: [
      'Name the condition that stops a `while` loop.',
      'Find the assignment that makes the condition false.',
      'Recognise the bug when nothing in the body changes the condition.'
    ],
    body: [
      p('A `for` loop knows its set in advance; a `while` loop repeats while a condition is true. The count is not known at the start, so the program must change the condition in the body. If no line can turn the condition false, the loop never ends.'),
      py(`n = 5
count = 0
while n > 0:
    count += 1
    n -= 1
print(count)`, 'Five passes: n goes 5, 4, 3, 2, 1. The line `n -= 1` makes the condition false after the last pass.'),
      p('Keep the state the condition reads in one place. The invariant for this loop: "count + n is always 5". It tells you `count` starts at 0 and `n` decreases by 1 each pass.'),
      py(`steps = 0
x = 10
while x > 1:
    x //= 2
    steps += 1
print(x, steps)`, 'x halves until it reaches 1: 10, 5, 2, 1. Three passes.'),
      quiz('What stops the first `while` loop?', ['The list ends', '`n` reaches 0 so `n > 0` is false', '`count` reaches 5', 'The loop never stops'], 1, 'The condition `n > 0` turns false after n decreases to 0.'),
      retrieval('A `while` loop never ends. What single line are you looking for?', 'The line in the body that changes the value the condition reads. If nothing changes that value, the condition stays true forever.', 'Read the condition, then look for who changes it.')
    ],
    rule: { title: 'The body must move the condition', text: 'A `while` loop is safe when some line in the body can turn its condition false.' },
    trap: { title: 'A loop that never ends', text: 'A `while` whose condition never changes runs forever and the page freezes. Prove that the loop ends by naming the line that moves toward false.' },
    see: { title: 'the condition each pass', text: 'In the trace, add a watch on `n`. Watch it drop by one each pass until `n > 0` is false and the loop exits.' },
    ladder: ['Predict the `count` value for the first example.', 'Change `n` to 3 and predict again.', 'Name the line that stops the second loop.'],
    plan: ['Minutes 0–10: read the condition idea.', 'Minutes 10–20: predict and run both examples.', 'Minutes 20–30: quiz, retrieval, checkpoint.'],
    checkpoint: { prompt: 'Print the number of halving steps it takes for 10 to reach 1: the result is `3`.', starter: 'x = 10\nsteps = 0\n', expect: { kind: 'output', value: '3' }, hints: ['Use `while x > 1:` and `x //= 2`.', 'Add 1 to `steps` each pass.'], solution: 'x = 10\nsteps = 0\nwhile x > 1:\n    x //= 2\n    steps += 1\nprint(steps)' },
    problem: 'bd-py-halving-steps',
    steps: [step('read', 'What stops a while loop', 'Find the condition and who changes it.'), step('predict', 'Count the passes', 'Predict the number of steps.'), step('trace', 'The condition each pass', 'Watch n drop to zero.'), step('debug', 'Change the stop condition', 'Fix the loop so it stops at zero instead of running forever.')]
  }),
  dive({
    id: 'bd-py-strings',
    number: 9,
    title: 'Strings are sequences of characters',
    summary: 'Index, slice, and split a string. Remember that a string is immutable: every change makes a new string.',
    tags: ['Python', 'Strings', 'Immutability'],
    minutes: 30,
    objectives: [
      'Index and slice a string the same way as a list.',
      'Explain why `s[0] = "A"` fails.',
      'Use `split`, `join`, and `strip` to change text.'
    ],
    body: [
      p('A string is an ordered sequence of characters. It supports indexing and slicing, and `len(s)` is the number of characters. But a string is immutable: no method changes it in place; each returns a new string.'),
      py(`s = 'book'
print(s[0], s[-1], s[1:3], len(s))
print(s.upper(), s)
words = 'the whale and the sea'.split()
print(words, ' '.join(words))`, 's itself never changes. `split` makes a list; `join` makes a string.'),
      p('`strip()` removes spaces from both ends; `find()` returns the index or -1; `in` tests for a substring. Together with `split` and `join` they change text without a loop.'),
      quiz('What does `s = "book"; t = s.upper()` leave in `s`?', ['"BOOK"', '"book"', '""', 'error'], 1, 'Strings are immutable: `upper` returns a new string; `s` is unchanged.'),
      retrieval('Why does `s[0] = "B"` raise an error while `items[0] = 1` works on a list?', 'A string is immutable, so its characters cannot be changed in place. A list is mutable; its items can be replaced.', 'One is a sequence of characters, the other a sequence you can change.')
    ],
    rule: { title: 'Immutable strings, new values', text: 'Index and slice strings like lists. Every method returns a new string; the original never changes.' },
    trap: { title: 'Expecting a method to change the string', text: '`s.upper()` used as a statement does nothing to `s`. Assign the result: `s = s.upper()`, or use it right away.' },
    see: { title: 'the character indexes', text: 'In the trace, a string is one heap value with numbered character positions. Compare with a list: the list can change in place, the string cannot.' },
    ladder: ['Predict the first print line.', 'Write `words` back to one string with a comma.', 'Name a string method that returns the original string unchanged.'],
    plan: ['Minutes 0–10: read the immutable idea.', 'Minutes 10–20: run the example and check both strings.', 'Minutes 20–30: quiz, retrieval, checkpoint.'],
    checkpoint: { prompt: 'Print the first and last characters of the word `book` on one line, separated by a space: `b k`.', starter: 's = "book"\n', expect: { kind: 'output', value: 'b k' }, hints: ['`s[0]` is the first character.', '`s[-1]` is the last character.'], solution: 's = "book"\nprint(s[0], s[-1])' },
    problem: 'bd-py-first-last',
    steps: [step('read', 'Strings are immutable', 'Index and slice; methods return new strings.'), step('predict', 'Does s change?', 'What is in s after upper?'), step('trace', 'Characters in the heap', 'See the string as one value.'), step('quiz', 'Immutable string', 'Pick whether s changes after s.upper().')]
  }),
  dive({
    id: 'bd-py-files-missing',
    number: 25,
    title: 'Missing files are a normal case',
    summary: 'The user can type any path. A wrong path becomes a clear message, not a traceback.',
    tags: ['Python', 'Files', 'Errors'],
    minutes: 30,
    objectives: [
      'Catch `FileNotFoundError` at the open call only.',
      'Return an empty result and a clear message when the file is missing.',
      'Keep the message useful: include the path that was asked for.'
    ],
    body: [
      p('A file open is a point where input is outside your control. A missing file is not a bug in your program: it is data the program must answer for. Wrap the open call in `try`/`except` and turn the error into a message the user can act on.'),
      py(`def load(path):
    try:
        with open(path, encoding='utf-8') as handle:
            return handle.read()
    except FileNotFoundError:
        return None

text = load('book.txt')
if text is None:
    print('Book not found: book.txt')
    print('words: 0')
else:
    print('words:', len(text.split()))`, 'The missing path ends with a message, not a crash.'),
      p('Catch the narrow error. `except FileNotFoundError` catches only a missing file. `except Exception` would also hide real bugs such as a NameError inside the `with` block. The `try` block covers the open call, so the rest of the work runs outside it.'),
      quiz('What should `load` return when the file is missing?', ['Raise the error again', 'None, so the caller can print a message', 'An empty file', 'The path'], 1, '`None` marks "nothing loaded". The caller turns it into a clear message with the path.'),
      retrieval('Why catch `FileNotFoundError` instead of `Exception` at the open call?', 'The narrow error catches the one expected case (the file is missing) and lets real bugs surface. `Exception` would hide a NameError or a TypeError inside the block.', 'Catch what you expect.')
    ],
    rule: { title: 'Catch the narrow error', text: 'Catch only the error you expect and can handle. Replace it with a message that tells the user what happened.' },
    trap: { title: 'A bare except', text: '`except:` or `except Exception:` also hides real bugs, so the program keeps running with wrong data. Name the error you plan to handle.' },
    see: { title: 'the except path', text: 'Step the fixture: the open call raises, the cursor jumps to the `except` line, and the code after the `try` runs with `None`.' },
    ladder: ['Predict the two printed lines.', 'Return the text `""` instead of None and adjust the caller.', 'Name one error this code must not hide.'],
    plan: ['Minutes 0–10: read the boundary idea.', 'Minutes 10–20: step the missing-file path.', 'Minutes 20–30: quiz, retrieval, checkpoint.'],
    checkpoint: { prompt: 'Print `words: 0` when the text is empty.', starter: 'text = ""\n', expect: { kind: 'output', value: 'words: 0' }, hints: ['Count the words with `len(text.split())`.', 'Print the label and the count.'], solution: 'text = ""\nprint("words:", len(text.split()))' },
    problem: 'bd-py-count-lines-or-zero',
    steps: [step('read', 'Input from outside', 'A file path is data; a missing file is not a bug.'), step('predict', 'Missing or empty', 'Predict what load returns when the file does not exist.'), step('trace', 'Missing-file path', 'Follow the jump to except.'), step('debug', 'Catch only the miss', 'Change except Exception to catch only FileNotFoundError.'), step('explain', 'Narrow errors', 'Why not catch everything?')]
  }),
  dive({
    id: 'bd-py-classes',
    number: 30,
    title: 'Capstone: BookBot as a class',
    summary: 'Put the BookBot ideas into one class: a book knows how to load itself, count its words, and report the top words.',
    tags: ['Python', 'Classes', 'BookBot'],
    minutes: 45,
    objectives: [
      'Give a class one responsibility and keep its state in `__init__`.',
      'Write a method that uses `self` to read the stored state.',
      'Build the same report with functions and with a class, and say the trade-off.'
    ],
    body: [
      py(`class BookBot:
    def __init__(self, title, text):
        self.title = title
        self.text = text
        self.words = text.split()

    def count(self):
        counts = {}
        for word in self.words:
            counts[word] = counts.get(word, 0) + 1
        return counts

    def top(self, limit=2):
        counts = self.count()
        ordered = sorted(counts.items(), key=lambda item: (-item[1], item[0]))
        return [f'{count} {word}' for word, count in ordered[:limit]]

bot = BookBot('Sea', 'the whale and the the sea')
print(bot.title, len(bot.words))
print(bot.top())`, 'The class keeps state once and gives functions the state through self.'),
      p('The function version took the text as a parameter every time: `count_words(text)`, `top_words(text, 2)`. The class stores the text once and the methods read it through `self`. The class pays off when several functions share the same data and the data changes; otherwise single functions are simpler.'),
      note('Deep dive · same job, two shapes', 'A "build it twice" tool is two versions of one job: functions with explicit data flow, then a class with state and methods. You can now pick the smaller shape on purpose.'),
      quiz('What is the main trade-off of the class version?', ['It is always faster', 'It hides shared state behind `self` instead of passing it as a parameter', 'It removes the need to sort', 'It cannot count words'], 1, 'The class stores the data once and names it through self; single functions show the data flow more clearly.'),
      retrieval('When does a class beat a set of plain functions?', 'When several functions work on the same state over time, or when an object with its own identity is the natural model. With one value used once, a function is simpler.', 'Think about shared, changing state.')
    ],
    rule: { title: 'State in, behaviour out', text: 'A class keeps the data in `__init__` and gives functions the tools to work on it through `self`.' },
    trap: { title: 'A class with one method and no state', text: 'If every method only needs its parameters, the class adds nothing. Start with a function. Add the class when the data must persist between calls.' },
    see: { title: 'one object, many methods', text: 'In the heap view, `bot` is one BookBot object with `title`, `text`, and `words`. `count()` reads it, `top()` reads it again through `self`.' },
    ladder: ['Predict `bot.top()` before you run it.', 'Add a `words_of_length(n)` method and explain why it reads `self.words`.', 'Write the same report as three plain functions.'],
    plan: ['Minutes 0–10: read the class and the function form.', 'Minutes 10–25: predict and run both.', 'Minutes 25–35: quiz, retrieval.', 'Minutes 35–45: checkpoint and the problem.'],
    checkpoint: { prompt: 'Print `the: 2` for the text `the whale and the sea`, counting the word `the`.', starter: 'texts = "the whale and the sea".split()\n', expect: { kind: 'output', value: 'the: 2' }, hints: ['`texts.count("the")` counts the word.', 'Print the word, a colon, and the count.'], solution: 'texts = "the whale and the sea".split()\nprint("the:", texts.count("the"))' },
    problem: 'bd-py-bookbot-class',
    steps: [step('read', 'State and methods', 'What the class keeps between calls.'), step('predict', 'Top two words', 'Predict the top list for the sea text.'), step('trace', 'State through methods', 'Watch the counts dictionary change between calls.'), step('explain', 'Class or function', 'Say when you would choose the class.'), step('debug', 'Tie order', 'Fix the report so equal word counts sort A to Z.')]
  }),
  // Linux, Stage 1
  dive({
    id: 'bd-linux-find',
    number: 15,
    title: 'Find files by name, not by memory',
    summary: '`find` walks a directory tree and tests each path. Use it to look up a file name, not to guess the folder.',
    language: 'bash',
    level: 'beginner',
    minutes: 30,
    tags: ['Linux', 'Files', 'Search'],
    objectives: [
      'Use `find` to list files by name and by type.',
      'Explain why the starting path is part of the answer.',
      'Combine `find` with `-name` and a pattern.'
    ],
    body: [
      bash(`find . -name "*.txt"
find /home/learner -type d -name books
find . -name "*.log" -maxdepth 2`, 'From `.` (the working directory), list files that end in .txt; list directories named books; look two levels deep only.'),
      p('The first argument is the start path: `find .` searches below the current directory, `find /` searches the whole disk. The tests after it narrow the result: `-type f` files only, `-type d` directories only, `-name "*.txt"` name pattern.'),
      p('When the result is large, pipe it into `head` first: `find . -name "*.txt" | head` shows a few lines and stops the search. That is a small pipeline with the same rule as the section before.'),
      quiz('What does `find . -type d -name books` print?', ['Files named books', 'Directories named books below the working directory', 'Every file in books', 'An error'], 1, '`-type d` keeps directories; `-name books` matches the name; `.` is the start path.'),
      retrieval('What does the first argument of `find` control, and what do the following options add?', 'The first argument is where the search starts. The options filter each found path by type, name, or depth.', 'Start, then filters.')
    ],
    rule: { title: 'Start path, then tests', text: '`find path tests` walks `path` and prints each path that passes every test. The first argument decides what can be found.' },
    trap: { title: 'Searching from / every time', text: '`find /` reads the whole disk and is slow. Start from the narrowest folder you know, usually `.`.' },
    see: { title: 'one path at a time', text: 'Run `find . -type f | head -5` and read the five paths: each starts with `.` because that is the start path.' },
    ladder: ['Write a `find` for all `.py` files below the current directory.', 'Predict what `-type d` adds to the result.', 'Pipe the result into `head` and run it.'],
    plan: ['Minutes 0–10: read the start-path idea.', 'Minutes 10–20: run both examples.', 'Minutes 20–30: quiz, retrieval, checkpoint.'],
    checkpoint: { prompt: 'A path ends with `.txt` when the last three characters are `txt`. Print `yes` for `notes/book.txt`, else `no`.', language: 'python', starter: 'path = "notes/book.txt"\n', expect: { kind: 'output', value: 'yes' }, hints: ['`path.endswith("txt")` checks the ending.', 'Print `yes` when it is true, else `no`.'], solution: 'path = "notes/book.txt"\nprint("yes" if path.endswith("txt") else "no")' },
    problem: 'bd-linux-txt-files',
    steps: [step('read', 'Start path and tests', 'What find searches and keeps.'), step('predict', 'Directories only', 'What does -type d keep?'), step('trace', 'One path at a time', 'Read five paths from the output.'), step('quiz', 'Name or type', 'Pick the find test that keeps only directories.')]
  }),
  dive({
    id: 'bd-linux-packages',
    number: 22,
    title: 'Packages and PATH: where a command comes from',
    summary: 'A command is a file found by name on the PATH. `which` says which file will run.',
    language: 'bash',
    level: 'beginner',
    minutes: 30,
    tags: ['Linux', 'Packages', 'PATH'],
    objectives: [
      'Explain what the PATH is.',
      'Read `which git` and `echo $PATH`.',
      'Install a package and name the command it adds.'
    ],
    body: [
      bash(`echo $PATH
which git
echo $PATH | tr ':' '\\n'`, 'PATH is a list of directories. The shell looks in each one in order and runs the first file with the name you typed.'),
      p('A package manager installs files into one of those directories so the shell can find them. `apt install git` on Debian or Ubuntu, `brew install git` on macOS. The order of directories on PATH matters: an old copy earlier on PATH wins.'),
      p('When a command exists for one user and not another, check the PATH: the shell of the other user may not include the same directory. `which -a git` lists every match.'),
      quiz('The shell finds two programs named `git` on the PATH. Which one runs?', ['The newer one', 'The first one in PATH order', 'Both, one after the other', 'The larger one'], 1, 'The shell searches PATH from left to right and runs the first match.'),
      retrieval('What does `which -a git` tell you that `which git` does not?', 'It lists every match on the PATH, so you can see a shadowed copy and which one comes first.', 'All of them, not just the winner.')
    ],
    rule: { title: 'A command is a file on PATH', text: 'The shell runs the first file named like your command on the directories in PATH, in order.' },
    trap: { title: 'The old version is first', text: 'If you install a new tool but `which tool` shows an old path, an earlier PATH directory wins. Fix the order or the install, not the command name.' },
    see: { title: 'split the PATH', text: 'Run `echo $PATH | tr ":" "\\n"` to print the directories one per line, then run `which -a` to see multiple matches in order.' },
    ladder: ['Write the PATH expression that prints directories one per line.', 'Predict which `git` wins when two are on PATH.', 'Explain what a package manager adds after installing.'],
    plan: ['Minutes 0–10: read the PATH idea.', 'Minutes 10–20: run `echo $PATH` and `which`.', 'Minutes 20–30: quiz, retrieval, checkpoint.'],
    checkpoint: { prompt: 'The PATH is `"/usr/local/bin:/usr/bin"`. Print its first directory.', language: 'python', starter: 'path = "/usr/local/bin:/usr/bin"\n', expect: { kind: 'output', value: '/usr/local/bin' }, hints: ['Split on the colon.', 'The first item is index 0.'], solution: 'path = "/usr/local/bin:/usr/bin"\nprint(path.split(":")[0])' },
    problem: 'bd-linux-first-on-path',
    steps: [step('read', 'PATH is a list', 'The shell looks in order.'), step('predict', 'Two matches', 'Which git runs?'), step('trace', 'Split the PATH', 'Read the directories one per line.'), step('debug', 'PATH order', 'Move the local bin ahead of /usr/bin so git resolves to the first match.')]
  }),
  // Git, Stage 1
  dive({
    id: 'bd-git-branch',
    number: 8,
    title: 'Branches are pointers you can move',
    summary: 'Create a branch, switch to it, and commit. The old branch stays where it was; the new one moves with every commit.',
    language: 'git',
    level: 'beginner',
    minutes: 30,
    tags: ['Git', 'Branches', 'Switch'],
    objectives: [
      'Create and switch to a branch with `git switch -c`.',
      'Predict which branch moves when you commit.',
      'Explain what `HEAD` points at.'
    ],
    body: [
      bash(`git switch -c feature
git status
# edit notes.txt
git add notes.txt
git commit -m "Add feature notes"
git log --oneline --graph --all`, 'The new branch starts at the same commit as main. The commit moves `feature` forward; `main` stays put.'),
      p('A branch name is a file with one commit id in it. `HEAD` says which branch you are on. A commit writes a new id into the branch HEAD points at. That is the whole mechanism: a branch "contains" commits only because it points at the last one.'),
      textCode('git', `        feature -> 4a7c9e1 Add feature notes
main -> 3f2a1c9 Initial commit`, 'After one commit on feature, the two branches point at different commits.', 'Commit graph'),
      quiz('You switch to `feature` and make a commit. Which branch moves?', ['main', 'feature', 'Both', 'Neither'], 1, 'HEAD points at feature, so the commit moves feature forward. main stays on the old commit.'),
      retrieval('What does a branch name contain?', 'One commit id: the tip of that branch. A new commit on the branch replaces the id with the new commit, whose parent is the old one.', 'It is a pointer, not a copy.')
    ],
    rule: { title: 'Commit moves your branch', text: 'A commit moves the branch HEAD points at. Other branches stay where they are.' },
    trap: { title: 'Committing on main by mistake', text: 'Check `git status` before you commit; the first line names the branch. `git switch main` and `git switch -c` while you are on the wrong branch are one swap and no commits lost.' },
    see: { title: 'the branch arrows', text: 'Draw two arrows, main and feature, on paper. Move only the arrow of the branch you are on after each commit; `git log --graph --all` shows the same.' },
    ladder: ['Predict which branch moves after the commit.', 'Make one more commit on feature and redraw the arrows.', 'Switch back to main and say what the files show.'],
    plan: ['Minutes 0–10: read the pointer idea.', 'Minutes 10–20: create a branch and commit.', 'Minutes 20–30: quiz, retrieval, checkpoint.'],
    checkpoint: { prompt: 'Print the name of the branch `feature` from the list `["main", "feature"]`: the last one.', language: 'python', starter: 'branches = ["main", "feature"]\n', expect: { kind: 'output', value: 'feature' }, hints: ['The last item is at index -1.', 'Print `branches[-1]`.'], solution: 'branches = ["main", "feature"]\nprint(branches[-1])' },
    problem: 'bd-git-touches',
    steps: [step('read', 'Branches are pointers', 'What moves when you commit.'), step('predict', 'Which branch moves', 'main or feature?'), step('trace', 'Two arrows', 'Move only the arrow you are on.'), step('debug', 'Move the right arrow', 'Commit on feature without moving main, then check both pointers.')]
  }),
  // Programming Models, Go and SQL slices
  dive({
    id: 'bd-go-concurrency',
    number: 19,
    title: 'Goroutines need an owner and an exit',
    summary: 'A goroutine starts and returns at once. Someone must wait for it, and it must be able to finish.',
    language: 'go',
    level: 'intermediate',
    minutes: 35,
    tags: ['Go', 'Goroutines', 'Concurrency'],
    objectives: [
      'Start a goroutine and wait for it with a `sync.WaitGroup`.',
      'Name why a goroutine that blocks forever is a leak.',
      'Pass a loop variable to a goroutine as a parameter.'
    ],
    body: [
      go(`package main

import (
    "fmt"
    "sync"
)

func main() {
    results := make([]int, 3)
    var wg sync.WaitGroup
    for i := 0; i < 3; i++ {
        wg.Add(1)
        go func(index int) {
            defer wg.Done()
            results[index] = index * index
        }(i)
    }
    wg.Wait()
    fmt.Println(results)
}`, 'Prints [0 1 4]. Each goroutine writes its own index; wg.Wait keeps main alive until all three finish.', { label: 'Go' }),
      p('`go f()` starts f and returns immediately. `main` can exit before f runs, and then the program ends: a goroutine that nobody waits for is lost. A `sync.WaitGroup` counts running goroutines: `Add(1)` before the start, `Done()` when one ends, and `Wait()` to block until the count is zero.'),
      p('A goroutine that waits forever on a channel nobody reads stays in memory and holds everything it points at: a leak. Every goroutine needs an owner (who waits) and an exit (how it ends).'),
      quiz('Why is `wg.Add(1)` called before `go func`?', ['It is faster', 'So the counter is incremented before `Wait` can see a zero count', 'To use more memory', 'It is optional'], 1, 'Adding before the start keeps the counter correct even if the goroutine finishes immediately.'),
      retrieval('What two things does every goroutine need?', 'An owner that waits for it, and an exit path so it can finish. Without both it is lost or leaked.', 'Who waits, and how it ends.')
    ],
    rule: { title: 'Start, wait, finish', text: 'Every goroutine needs an owner that waits and a path that ends. `WaitGroup` gives the wait; its work gives the end.' },
    trap: { title: 'No wait at all', text: '`go work()` followed by the end of `main` exits before work runs. The output is missing and the bug looks random. Wait for every goroutine you start.' },
    see: { title: 'goroutine timeline', text: 'The three goroutines start in order, run at the same time (their finish order is not fixed), and `Wait` returns only when the last one is done.' },
    ladder: ['Predict the printed slice.', 'Change the workers to 5 and predict the result.', 'Write a goroutine that sends its result on a channel, and close the channel.'],
    plan: ['Minutes 0–10: read the owner-and-exit rule.', 'Minutes 10–20: trace the WaitGroup sequence.', 'Minutes 20–30: quiz, retrieval, checkpoint.'],
    checkpoint: { prompt: 'Print the sum of the squares 0*0 + 1*1 + 2*2.', language: 'python', starter: 'total = 0\nfor i in range(3):\n    total += i * i\n', expect: { kind: 'output', value: '5' }, hints: ['The loop already adds the squares.', 'Print `total` after the loop.'], solution: 'total = 0\nfor i in range(3):\n    total += i * i\nprint(total)' },
    problem: 'bd-go-parallel-squares',
    steps: [step('read', 'Owner and exit', 'Who waits and how it ends.'), step('predict', 'The result', 'Predict the printed slice.'), step('trace', 'Owner waits', 'Follow the goroutines until wg.Wait returns.'), step('explain', 'Why wait', 'What happens without wg.Wait?'), step('debug', 'Add the exit', 'Add wg.Add and wg.Wait so every result is collected before printing.')]
  }),
  dive({
    id: 'bd-sql-where',
    number: 8,
    title: 'WHERE filters rows; ORDER BY sorts them',
    summary: 'Filter first, then sort, then limit. Read a query in the order the database runs it.',
    language: 'sql',
    level: 'intermediate',
    minutes: 30,
    tags: ['SQL', 'Query', 'ORDER BY'],
    objectives: [
      'Write a WHERE clause with `AND` and a range.',
      'Say the order a database runs FROM, WHERE, SELECT, ORDER BY, LIMIT.',
      'Explain why an alias from SELECT cannot be used in WHERE.'
    ],
    body: [
      sql(`SELECT id, total_cents
FROM orders
WHERE total_cents >= 2500 AND user_id = 1
ORDER BY total_cents DESC
LIMIT 5;`, 'Only matching rows remain after WHERE; ORDER BY sorts them; LIMIT keeps the first five of the sorted list.', 'Query'),
      p('The database runs a query in a fixed order: FROM finds the table, WHERE keeps rows, SELECT chooses and names columns, ORDER BY sorts the result, LIMIT cuts it. That order explains a rule people trip over: an alias made in SELECT (for example `AS big`) is not known when WHERE runs.'),
      sql(`-- Wrong: SELECT runs after WHERE
SELECT user_id, SUM(total_cents) AS total FROM orders WHERE total > 2500 GROUP BY user_id;

-- Right: filter the column, then sort by the aggregate alias
SELECT user_id, SUM(total_cents) AS total FROM orders WHERE total_cents > 2500 GROUP BY user_id ORDER BY total;`, 'WHERE cannot read the aggregate alias `total`; ORDER BY runs after SELECT, so the alias works there.', 'Alias rules'),
      py(`rows = [(1, 3000), (1, 2500), (2, 5000), (1, 100)]
filtered = [r for r in rows if r[1] >= 2500 and r[0] == 1]
ordered = sorted(filtered, key=lambda r: -r[1])[:5]
print(ordered)`, 'The list version runs the same steps: filter, sort, then cut.'),
      quiz('When can an alias created in SELECT be used?', ['In WHERE', 'In ORDER BY', 'In FROM', 'Never'], 1, 'SELECT runs after WHERE and before ORDER BY, so the alias is known for ORDER BY and later.'),
      retrieval('In which order does a database run FROM, WHERE, SELECT, ORDER BY, and LIMIT?', 'FROM, WHERE, SELECT, ORDER BY, LIMIT. Filter rows first, choose columns, then sort and cut.', 'It starts at the table and ends at the limit.')
    ],
    rule: { title: 'Filter, select, sort, limit', text: 'Read a query in the order it runs: FROM, WHERE, SELECT, ORDER BY, LIMIT. WHERE can only use table columns.' },
    trap: { title: 'Sorting before filtering', text: 'ORDER BY then LIMIT without WHERE keeps the first rows in sorted order, not the best matches. Filter first, then sort the matches.' },
    see: { title: 'one step at a time', text: 'Run the Python list version and print after each line: the row count only drops at the filter and the limit.' },
    ladder: ['Predict the Python result.', 'Change the filter to `user_id == 2` and predict.', 'Rewrite the query with LIMIT removed and say what changes.'],
    plan: ['Minutes 0–10: read the execution order.', 'Minutes 10–20: run the SQL and the Python version.', 'Minutes 20–30: quiz, retrieval, checkpoint.'],
    checkpoint: { prompt: 'Print the names whose count is 2 or more: `[("a", 3), ("b", 1)]` gives `a`.', language: 'python', starter: 'rows = [("a", 3), ("b", 1)]\n', expect: { kind: 'output', value: 'a' }, hints: ['Filter the rows where count >= 2.', 'Print the name of the remaining row.'], solution: 'rows = [("a", 3), ("b", 1)]\nfor name, count in rows:\n    if count >= 2:\n        print(name)' },
    problem: 'bd-sql-filter-then-sort',
    steps: [step('read', 'Order of execution', 'FROM, WHERE, SELECT, ORDER BY, LIMIT.'), step('predict', 'Filter where', 'Can WHERE use the SELECT alias?'), step('trace', 'Filter then sort', 'Watch the row count change.'), step('quiz', 'Clause order', 'Pick which clause runs first: WHERE or ORDER BY.')]
  })
];
