import { p, bash, note, quiz, retrieval, dive, step } from './shared.js';

// RM1 next-chapter lessons for "Git 1: Commits and Branches" (bd-git), chapter 1.
export const gitRm1Lessons = [
  dive({
    id: 'bd-git-init',
    number: 2,
    title: 'Start a repository and read status',
    summary: '`git init` prepares the repository metadata. `git status` reports the current branch and any changes that are not committed yet.',
    language: 'git',
    level: 'beginner',
    minutes: 30,
    tags: ['Git', 'Init', 'Status'],
    objectives: [
      'Explain what `git init` creates in a project folder.',
      'Read the branch name and the changed files in `git status`.',
      'Tell a clean working tree from one with uncommitted changes.'
    ],
    body: [
      p('A Git repository is a project folder plus a hidden `.git` directory. `git init` creates that metadata; running it again on an existing repository reinitializes it safely and does not erase history.'),
      bash(`git init\ngit status\ngit log --oneline`, '`git init` prepares `.git`. `git status` names the branch and the modified file. `git log` shows the commit that already exists in this sample repository.', 'Git'),
      p('`git status` compares three places: the working tree (your files), the staging area (what the next commit will contain), and the repository (the last commit). It prints the branch name first, then each changed file under a heading that says whether it is staged.'),
      note('Deep dive · init does not make a commit', '`git init` only creates the repository structure. A brand-new repository has no commits until you stage and commit a file. In this lesson the sample repository already has one commit, so `git log` has a line to show.', 'tip'),
      quiz('What does `git status` print when the working tree matches the last commit and nothing is staged?', ['`On branch main` only', '`nothing to commit, working tree clean`', 'The last commit message', '`fatal: not a git repository`'], 1, 'A clean status ends with `nothing to commit, working tree clean`.'),
      retrieval('Which command shows the current branch and the uncommitted files, and what are the three places it compares?', '`git status` shows the branch and changes. It compares the working tree, the staging area, and the repository.', 'Two of the places are on disk; the third stores commits.')
    ],
    rule: { title: 'A repository starts with .git', text: '`git init` creates the repository metadata. `git status` reads the working tree, staging area, and latest commit to report the branch and changed files.' },
    trap: { title: 'Expecting init to save your files', text: '`git init` does not commit anything. A new repository still has no history until you run `git add` and `git commit`. Check with `git status` before you assume a change is saved.' },
    see: { title: 'read status from the top', text: 'Read the branch line first, then each section heading. A file listed under `Changes not staged for commit` is not in the next commit yet; `Changes to be committed` is staged.' },
    ladder: ['Run `git status` in a repository and name its branch.', 'Predict which heading lists a modified file before you run `git add`.', 'Explain the difference between a clean and a dirty working tree in one sentence.'],
    plan: ['Minutes 0–10: read what `git init` and `git status` do.', 'Minutes 10–20: predict the example output, then run it.', 'Minutes 20–30: quiz, retrieval, and the checkpoint.'],
    checkpoint: { prompt: 'Print the branch name from the status line `line = "On branch main"`.', language: 'python', starter: 'line = "On branch main"\n', expect: { kind: 'output', value: 'main' }, hints: ['Split the line on spaces and read the last word.', '`line.split()[-1]` is the branch name.'], solution: 'line = "On branch main"\nprint(line.split()[-1])' },
    problem: 'bd-git-status-lines',
    steps: [step('read', 'What init creates', 'Repository metadata and the working tree.'), step('predict', 'Read status headings', 'Which heading lists a file that is not staged?'), step('trace', 'Read the example', 'Follow the branch line, the status section, and the log line.'), step('quiz', 'Clean or dirty', 'Pick the status output for a clean tree.')]
  }),
  dive({
    id: 'bd-git-stage',
    number: 3,
    title: 'The staging area is the next commit',
    summary: '`git add` marks changes for the next commit. `git commit` saves only what is staged and moves the branch forward.',
    language: 'git',
    level: 'beginner',
    minutes: 30,
    tags: ['Git', 'Staging', 'Commits'],
    objectives: [
      'Stage one file with `git add` before committing.',
      'Read the two status sections for staged and unstaged changes.',
      'Explain what `git commit` saves from the staging area.'
    ],
    body: [
      p('The staging area (also called the index) is a snapshot that you build for the next commit. Edit a file and it is only in the working tree. Run `git add` and that change moves into the staging area. Run `git commit` and the staged snapshot becomes a new commit.'),
      bash(`git status\ngit add notes.txt\ngit commit -m "Add reading notes for week 1"\ngit status\ngit log --oneline`, '`git add` stages `notes.txt`. The commit saves the staged snapshot, the second status is clean, and `git log` shows the new commit above the initial one.', 'Git'),
      p('`git status` separates changes for a reason. `Changes to be committed` lists what the next commit will save; `Changes not staged for commit` lists edits that are still only in the working tree. If you forget to stage a file, it stays out of the commit.'),
      note('Deep dive · stage a file, not a feeling', '`git add notes.txt` stages exactly that path. `git add .` stages every change under the current directory. Run `git status` before you commit so the staged list matches the change you mean to save.', 'tip'),
      quiz('What does `git add notes.txt` do?', ['Creates a new commit', 'Puts the change to `notes.txt` into the staging area', 'Deletes `notes.txt` from the working tree', 'Pushes `notes.txt` to a remote'], 1, '`git add` only stages the change. The commit is created later by `git commit`.'),
      retrieval('What three things does `git commit` combine into a new commit?', 'The staged snapshot, the parent commit, and the commit message.', 'Two come from the repository and the staging area; one comes from `-m`.')
    ],
    rule: { title: 'Stage, then commit', text: '`git add` chooses what goes into the next commit. `git commit` turns the staged snapshot into a commit and moves the current branch to it.' },
    trap: { title: 'Staging is not saving history', text: 'A staged file is still not in the log. Closing the terminal or switching away before `git commit` leaves the change out of history; check `git status` and commit the staged snapshot.' },
    see: { title: 'status between add and commit', text: 'Run `git status` after `git add`: the file moves from `Changes not staged for commit` to `Changes to be committed`. After `git commit`, the status says the tree is clean.' },
    ladder: ['Run `git status` before and after `git add` on one file.', 'Predict which file is in the next commit when only one of two is staged.', 'Commit the staged file and read `git log --oneline`.'],
    plan: ['Minutes 0–10: read the three places Git compares.', 'Minutes 10–20: predict and run the add, commit, and status steps.', 'Minutes 20–30: quiz, retrieval, and the checkpoint.'],
    checkpoint: { prompt: 'Print the first staged file from `staged = ["notes.txt", "plan.txt"]`.', language: 'python', starter: 'staged = ["notes.txt", "plan.txt"]\n', expect: { kind: 'output', value: 'notes.txt' }, hints: ['Lists are ordered, and the first item is at index 0.', 'Print `staged[0]`.'], solution: 'staged = ["notes.txt", "plan.txt"]\nprint(staged[0])' },
    problem: 'bd-git-staged-names',
    steps: [step('read', 'Working tree, index, commit', 'What each place holds.'), step('predict', 'What the commit saves', 'Will an unstaged file enter the commit?'), step('trace', 'Follow the staged file', 'Watch `notes.txt` move from unstaged to committed.'), step('quiz', 'Staging action', 'Pick what `git add` changes.')]
  }),
  dive({
    id: 'bd-git-message',
    number: 4,
    title: 'Commit messages explain why',
    summary: 'A commit message is part of history. Start with a short imperative subject, then explain why in the body.',
    language: 'git',
    level: 'beginner',
    minutes: 30,
    tags: ['Git', 'Commits', 'Messages'],
    objectives: [
      'Write a short subject line in the imperative mood.',
      'Explain the difference between what a change does and why it is needed.',
      'Read a commit subject next to its id in `git log`.'
    ],
    body: [
      p('The message is stored inside the commit next to its parent and snapshot. A reader of `git log` sees the subject line first. Write it as an order to the repository: `Add reading notes for week 1`, not `Added notes` or `stuff`.'),
      bash(`git status\ngit add notes.txt\ngit commit -m "Add reading notes for week 1"\ngit log --oneline --graph`, '`-m` gives the commit its subject. The commit output names the new id and subject; `git log` shows the same subject beside the commit.', 'Git'),
      p('A useful message has two parts. The subject says what the commit changes, in about 50 characters, with a blank line after it. The body says why: the problem solved, the rule followed, or the bug avoided. The diff already shows the what; the message should explain the reason.'),
      note('Deep dive · what the diff cannot tell you', 'A diff shows that `notes.txt` gained a line. It cannot say whether the line fixes a typo or records a new rule. A body such as `Keep week 1 links in one place` tells the next reader why this snapshot exists.', 'tip'),
      quiz('Which subject line is the strongest commit message?', ['stuff', 'Added some things to the notes file', 'Add reading notes for week 1', 'Changed code'], 2, '`Add reading notes for week 1` is short, imperative, and specific about the change.'),
      retrieval('What belongs in the subject line of a commit message, and what belongs in the body?', 'The subject states the change briefly in the imperative mood. The body explains why the change is needed and any context the diff cannot show.', 'One line answers what; the paragraph answers why.')
    ],
    rule: { title: 'Subject says what, body says why', text: 'Write the subject in the imperative mood and keep it short. Use the body to explain the reason for the change.' },
    trap: { title: 'A message that repeats the diff', text: '`Update notes.txt` says no more than the diff already shows. Say what changed and why: `Add reading notes for week 1` and a body such as `Keep week 1 links in one place`.' },
    see: { title: 'read the subject in the log', text: 'Run `git log --oneline`: each line ends with the subject. If it is hard to tell why the commit exists from the subject and body, rewrite it before you share the branch.' },
    ladder: ['Rewrite `stuff` as an imperative subject.', 'Add one body line that says why the change is needed.', 'Run `git log --oneline` and read the subject beside the id.'],
    plan: ['Minutes 0–10: read the subject and body roles.', 'Minutes 10–20: predict the example output, then run it.', 'Minutes 20–30: quiz, retrieval, and the checkpoint.'],
    checkpoint: { prompt: 'Print the first line (the subject) of `message = "Add reading notes\\n\\nKeep week 1 links in one place."`.', language: 'python', starter: 'message = "Add reading notes\\n\\nKeep week 1 links in one place."\n', expect: { kind: 'output', value: 'Add reading notes' }, hints: ['`message.splitlines()` returns each line as an item.', 'The subject is the first item.'], solution: 'message = "Add reading notes\\n\\nKeep week 1 links in one place."\nprint(message.splitlines()[0])' },
    problem: 'bd-git-commit-subject',
    steps: [step('read', 'Subject and body', 'What each part of a commit message explains.'), step('predict', 'Read the commit output', 'Which words show the commit message?'), step('trace', 'Follow the message', 'Watch the message enter the commit and appear in the log.'), step('quiz', 'Pick the subject', 'Choose the clearest imperative subject.')]
  }),
  dive({
    id: 'bd-git-history',
    number: 5,
    title: 'Read history with git log',
    summary: '`git log` walks from HEAD back through parent commits, newest first. Each line gives a commit id and its subject.',
    language: 'git',
    level: 'beginner',
    minutes: 30,
    tags: ['Git', 'History', 'Log'],
    objectives: [
      'Read `git log --oneline` from the newest commit to the oldest.',
      'Explain what `HEAD -> main` means in a log line.',
      'Use `git log` to confirm a commit joined the history.'
    ],
    body: [
      p('A commit points to its parent, and a branch points to one commit. `git log` starts at the branch tip named by `HEAD` and follows parent links backward. The newest commit is printed first; the first commit is printed last.'),
      bash(`git add notes.txt\ngit commit -m "Add reading notes for week 1"\ngit branch\ngit log --oneline --graph --all`, 'After the commit, `git branch` shows `* main`. The log lists the new commit above the initial commit, with `HEAD -> main` on the newest line.', 'Git'),
      p('`--oneline` prints one short line per commit. `--graph` adds the commit graph punctuation and branch labels, and `--all` includes every branch. Read the log as a list of snapshots: each line is a commit whose parent is the line below it.'),
      note('Deep dive · HEAD names the branch you are on', '`HEAD` is a pointer to the current branch, and the branch points to a commit. In `* 3f2a1c9 (HEAD -> main) Add reading notes for week 1`, the newest commit is both the `main` tip and where `HEAD` points.', 'tip'),
      quiz('Where does `git log --oneline` show the newest commit?', ['On the first line', 'On the last line', 'Alphabetically by message', 'Only with `--all`'], 0, '`git log` starts at the current commit and walks to parents, so the newest commit is printed first.'),
      retrieval('In what order does `git log` list commits, and what link does it follow between them?', 'It lists commits newest first, following each commit\'s parent link backward from HEAD.', 'Start at the branch tip and walk toward the first commit.')
    ],
    rule: { title: 'Newest first along parent links', text: '`git log` starts at HEAD and follows parents. The top line is the newest commit; the bottom line is the oldest commit reachable from that branch.' },
    trap: { title: 'Reading the log as a list of files', text: 'A log line is a whole snapshot, not a changed file. To see what one commit changed, inspect that commit; `git log --oneline` only gives the id and subject.' },
    see: { title: 'read the log bottom up', text: 'Start at the bottom line (the first commit) and climb one line at a time. Each line adds a parent link, and the top line is where `HEAD` points now.' },
    ladder: ['Run `git log --oneline` and name the newest commit id.', 'Predict how many log lines exist after one new commit.', 'Explain what `HEAD -> main` says about the top log line.'],
    plan: ['Minutes 0–10: read how the log follows parents.', 'Minutes 10–20: predict the log after the commit, then run it.', 'Minutes 20–30: quiz, retrieval, and the checkpoint.'],
    checkpoint: { prompt: 'Print the oldest commit id from `history = ["3f2a1c9 Add reading notes", "9b1e4d2 Initial commit"]`.', language: 'python', starter: 'history = ["3f2a1c9 Add reading notes", "9b1e4d2 Initial commit"]\n', expect: { kind: 'output', value: '9b1e4d2' }, hints: ['The oldest commit is the last item in newest-first history.', 'Take `history[-1]` and split off the first word.'], solution: 'history = ["3f2a1c9 Add reading notes", "9b1e4d2 Initial commit"]\nprint(history[-1].split()[0])' },
    problem: 'bd-git-history-messages',
    steps: [step('read', 'History and parents', 'How the log walks backward from HEAD.'), step('predict', 'Newest and oldest', 'Which line holds the newest commit?'), step('trace', 'Read the graph', 'Follow the new commit back to the initial commit.'), step('quiz', 'Log order', 'Pick where the newest commit appears.')]
  })
];
