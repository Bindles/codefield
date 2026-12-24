import { p, py, bash, textCode, note, quiz, retrieval, drill, mission, dive, step } from './shared.js';

// Deeper lessons: "Git 1: Commits and Branches" (bd-git), Stage 1.
export const gitDeeper = [
  dive({
    id: 'bd-git-commit',
    number: 1,
    title: 'A commit is a snapshot with a name',
    summary: 'A commit records the whole project at one moment, the parent commits, and a message. The hash is the name of that content.',
    language: 'git',
    level: 'beginner',
    minutes: 30,
    tags: ['Git', 'Commits', 'History'],
    objectives: [
      'Read the output of `git log --oneline --graph`.',
      'Explain what a branch points at.',
      'Write a commit message that says why, not just what.'
    ],
    body: [
      p('Git stores snapshots, not a list of edits. Each commit records the tree of files at that moment, the parent commit, the author, and a message. The commit id is a hash of all of that, so a different snapshot gets a different id.'),
      bash(`git init
git status
git add notes.txt
git commit -m "Add reading notes for week 1"
git log --oneline --graph`, '`git status` shows what changed. `git add` puts files in the staging area. `git commit` saves them as one snapshot.'),
      p('A branch is a pointer to a commit, nothing more. `HEAD` names the branch you are on. A new commit moves the branch forward; older commits never change. Also, a new commit creates a new parent link; the graph is a list of snapshots in order.'),
      textCode('git', `* 3f2a1c9 (HEAD -> main) Add reading notes for week 1
* 9b1e4d2 Initial commit`, 'Read from the bottom up: the oldest commit is at the bottom.', 'git log'),
      note('Deep dive · commit message: imperative, present tense', '"Add reading notes" reads like an order to the repository: apply this change to reach the new snapshot. "Added" or "adds" describes the past; "Add" says what the commit does.', 'tip'),
      quiz('What does a branch name store?', ['A copy of the files', 'A pointer to one commit', 'A list of changed files', 'A remote address'], 1, 'A branch is a movable pointer to a commit. The commits hold the content.'),
      retrieval('What are the three inputs a commit holds besides its files?', 'The parent commit (or none for the first), the author and date, and the message.`,', 'One points back in history.')
    ],
    rule: { title: 'Snapshot, parent, message', text: 'A commit records the whole tree, its parent, and the message. A branch is a pointer to one commit.' },
    trap: { title: 'Editing after a commit', text: 'A change is not in history until you stage it and commit it. `git status` is the only honest answer to "did I save that?"' },
    see: { title: 'the commit graph', text: 'Draw three boxes with arrows to their parents. `git log --graph` draws the same picture, newest at the top.' },
    ladder: ['Run `git init` in a scratch folder and make two commits.', 'Predict the output of `git log --oneline --graph`.', 'Rewrite one message in imperative mood.'],
    plan: ['Minutes 0–10: read the snapshot idea.', 'Minutes 10–20: make two commits and read the log.', 'Minutes 20–30: quiz, retrieval, checkpoint.'],
    checkpoint: { prompt: 'Print the word `commit` twice, each on its own line, to mark a saved change.', language: 'python', starter: 'print("commit")\n', expect: { kind: 'output', value: 'commit\ncommit' }, hints: ['One print per line.', 'Repeat the same print call.'], solution: 'print("commit")\nprint("commit")' },
    problem: 'bd-git-short-sha',
    steps: [step('read', 'Snapshot and parent', 'What one commit records.'), step('predict', 'Parent link', 'Predict which commit the new snapshot points to.'), step('explain', 'Why imperative', 'Say why the message uses "Add".'), step('trace', 'Follow the graph', 'Read the parent links from the bottom up.'), step('quiz', 'Snapshot or diff', 'Pick what a commit stores: a snapshot or only a diff.')]
  }),
  dive({
    id: 'bd-git-merge',
    number: 15,
    title: 'Merging joins two histories',
    summary: 'A fast-forward merge moves one pointer. A three-way merge creates a new commit with two parents, or leaves conflicts for you to resolve.',
    language: 'git',
    level: 'beginner',
    minutes: 30,
    tags: ['Git', 'Branches', 'Merge'],
    objectives: [
      'Tell a fast-forward merge from a three-way merge.',
      'Resolve a conflict by choosing both sides or one side.',
      'Explain why both parents are recorded in a merge commit.'
    ],
    body: [
      p('When one branch has moved ahead of the other, `git merge` simply moves the pointer forward. That is a fast-forward: no new commit, one straight line. When both branches have new commits, Git finds the common ancestor and compares the two sides with it: a three-way merge.'),
      bash(`git switch main
git merge feature
git log --oneline --graph --all`, 'If both sides changed the same line, Git stops and marks the file as conflicted.'),
      textCode('text', `<<<<<<< HEAD
price = 10
=======
price = 12
>>>>>>> feature`, 'Keep one side (delete the other), or write the right value, then git add the file and git commit.', 'Conflict markers'),
      py(`ours = {"price": 10}
theirs = {"price": 12}
merged = ours | theirs
print(merged["price"])`, 'The last write wins in a simple dictionary merge until you decide which side is right.'),
      quiz('When does `git merge` create a merge commit?', ['Never', 'When both branches have new commits', 'Always', 'Only after a conflict'], 1, 'A three-way merge (both sides moved) creates a commit with two parents. A fast-forward only moves the pointer.'),
      retrieval('After you resolve a conflict by editing the file, what two commands finish the merge?', 'Stage the resolved file with `git add`, then `git commit` with the merge message.', 'One adds, one saves.')
    ],
    rule: { title: 'Common ancestor, two sides', text: 'A merge compares the two branch tips against their common ancestor. A fast-forward is just a pointer move; a real merge has two parents.' },
    trap: { title: 'Deleting the markers is not resolving', text: 'Removing the `<<<<<<<` lines but keeping both versions breaks the code. Pick the correct content and run the tests.' },
    see: { title: 'one commit, two parents', text: 'Run `git log --graph --all`: a merge commit has two lines below it, one to each branch history.' },
    ladder: ['Create a feature branch and one commit on each branch.', 'Run the merge and predict fast-forward or three-way.', 'Make a conflict, resolve it, and run the tests.'],
    plan: ['Minutes 0–10: read the two kinds of merge.', 'Minutes 10–20: make both kinds in a scratch repo.', 'Minutes 20–30: quiz, retrieval, checkpoint.'],
    checkpoint: { prompt: 'Merge the two price values `10` and `12` by keeping the higher one, and print it.', language: 'python', starter: 'ours = 10\ntheirs = 12\n', expect: { kind: 'output', value: '12' }, hints: ['`max(ours, theirs)` returns the higher number.', 'Print the result.'], solution: 'ours = 10\ntheirs = 12\nprint(max(ours, theirs))' },
    problem: 'bd-git-merge-keys',
    steps: [step('read', 'Two kinds of merge', 'Pointer move or new commit.'), step('predict', 'Merge or fast-forward', 'Which one happens here?'), step('trace', 'Two histories', 'Trace the parent links back to the common ancestor.'), step('explain', 'Resolve the conflict', 'How do you know the right side?'), step('debug', 'Resolve the conflict', 'Edit the conflicted file, remove markers, and keep both intended changes.')]
  })
];
