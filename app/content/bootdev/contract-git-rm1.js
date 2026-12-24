// RM1 2.0 lesson contracts for "Git 1: Commits and Branches" (bd-git), chapter 1.
const hint = (level, text, evidence) => ({ level, text, evidence });
const reviewed = '2026-12-21';

export const gitRm1Contracts = {
  'bd-git-init': {
    conceptId: 'git-commits-branches-merges',
    prediction: {
      kind: 'choice',
      conceptId: 'git-commits-branches-merges',
      prompt: 'What does `git init` do in a new project folder?',
      options: [
        'Creates the repository metadata without committing any files',
        'Commits every file in the folder automatically',
        'Pushes the folder to a remote repository',
        'Deletes the existing `.git` history'
      ],
      answer: 0,
      explanation: '`git init` creates the `.git` directory that holds repository data. It does not stage or commit files; you still use `git add` and `git commit`.'
    },
    traceFixtures: [{
      id: 'bd-git-init-trace',
      conceptId: 'git-commits-branches-merges',
      language: 'git',
      code: [
        'git init',
        'git status',
        'git log --oneline'
      ].join('\n'),
      expected: {
        output: 'Reinitialized existing Git repository in /home/learner/notes/.git/\nOn branch main\nChanges not staged for commit:\n  modified:   notes.txt\n* 9b1e4d2 (HEAD -> main) Initial commit',
        minSteps: 3,
        facts: [
          'git init reports the repository at /home/learner/notes/.git/, and git status shows branch main with notes.txt not staged',
          'git log --oneline shows the existing commit 9b1e4d2 (HEAD -> main) Initial commit'
        ]
      }
    }],
    practice: [{
      id: 'bd-git-init-practice-predict',
      kind: 'predict',
      conceptId: 'git-commits-branches-merges',
      language: 'git',
      prompt: 'After `git init` in a brand-new folder, with no `git add` or `git commit`, how many commits are in the repository?',
      options: ['Zero', 'One', 'Two', 'It depends on the number of files'],
      answer: 0,
      starter: '',
      solution: '',
      hints: ['`git init` only creates the repository metadata.', 'A commit exists only after `git add` and `git commit`.']
    }, {
      id: 'bd-git-init-practice-explain',
      kind: 'explain',
      conceptId: 'git-commits-branches-merges',
      language: 'git',
      prompt: 'Explain what `git status` reports that `git log` does not.',
      answer: '`git status` reports the current branch plus changes in the working tree and staging area that are not committed yet, and whether the tree is clean. `git log` lists the commits that are already in history.',
      starter: '',
      solution: '',
      hints: ['One command compares uncommitted states; the other reads saved commits.', 'Look at the headings in a status output.'],
      rubric: ['Names the current branch and uncommitted or staged changes', 'Contrasts that with committed history in git log']
    }],
    hints: [
      hint(1, 'Ask whether `git init` creates a commit or only the place where commits live.', 'Match `git init` with `.git` metadata, not with `git add` or `git commit`.'),
      hint(2, '`git status` compares the working tree, staging area, and latest commit; `git log` reads saved commits.', 'A status line starts with `On branch` and names modified files.'),
      hint(3, 'Read the example: `git init`, then `git status`, then `git log --oneline`.', 'The status shows `modified: notes.txt`; the log shows `9b1e4d2 Initial commit`.')
    ],
    misconception: '`git init` saves the files in the folder as the first commit.',
    counterexample: 'A new repository after `git init` has no commits; `git status` shows untracked files until you stage and commit them.',
    source: { title: 'Git reference: git init', url: 'https://git-scm.com/docs/git-init' },
    reviewed
  },
  'bd-git-stage': {
    conceptId: 'git-commits-branches-merges',
    prediction: {
      kind: 'choice',
      conceptId: 'git-commits-branches-merges',
      prompt: 'What does `git add notes.txt` put into the next commit?',
      options: [
        'Only the change to `notes.txt` in the staging area',
        'Every file in the working tree',
        'A new commit in history',
        'A copy of the repository on a remote server'
      ],
      answer: 0,
      explanation: '`git add notes.txt` records the current change to that file in the staging area. `git commit` later saves whatever is staged as a new commit.'
    },
    traceFixtures: [{
      id: 'bd-git-stage-trace',
      conceptId: 'git-commits-branches-merges',
      language: 'git',
      code: [
        'git status',
        'git add notes.txt',
        'git commit -m "Add reading notes for week 1"',
        'git log --oneline'
      ].join('\n'),
      expected: {
        output: 'On branch main\nChanges not staged for commit:\n  modified:   notes.txt\n[main 3f2a1c9] Add reading notes for week 1\n 1 file changed, 1 insertion(+)\n* 3f2a1c9 (HEAD -> main) Add reading notes for week 1\n* 9b1e4d2 Initial commit',
        minSteps: 4,
        facts: [
          'before staging, git status lists notes.txt under Changes not staged for commit',
          'git add notes.txt then git commit saves 3f2a1c9, and git log lists it above the parent 9b1e4d2'
        ]
      }
    }],
    practice: [{
      id: 'bd-git-stage-practice-predict',
      kind: 'predict',
      conceptId: 'git-commits-branches-merges',
      language: 'git',
      prompt: 'What three things does `git commit` save into a new commit?',
      options: [
        'The staged snapshot, the parent commit, and the message',
        'Every file on disk, the remote URL, and the author',
        'Only the unstaged changes in the working tree',
        'The branch names and the staging area path'
      ],
      answer: 0,
      starter: '',
      solution: '',
      hints: ['The snapshot comes from the staging area.', 'A commit points to its parent and carries the message from `-m`.']
    }, {
      id: 'bd-git-stage-practice-explain',
      kind: 'explain',
      conceptId: 'git-commits-branches-merges',
      language: 'git',
      prompt: 'Explain the difference between the working tree, the staging area, and the repository.',
      answer: 'The working tree holds your editable files. The staging area (index) holds the snapshot you are preparing for the next commit. The repository holds the commits already saved in history; `git commit` moves the staged snapshot into it.',
      starter: '',
      solution: '',
      hints: ['One is the files you edit, one is the next snapshot, one is saved history.', '`git add` moves a change into the middle place; `git commit` saves it.'],
      rubric: ['Names the working tree, staging area, and repository', 'Explains that add stages and commit saves the staged snapshot into history']
    }],
    hints: [
      hint(1, 'Check what `git add` changes: the staging area or the commit history?', '`git add` never creates a commit by itself.'),
      hint(2, 'A commit takes the staged snapshot, the parent commit, and the message.', 'The output `[main 3f2a1c9] Add reading notes for week 1` names the branch, id, and message.'),
      hint(3, 'Follow the example: status shows notes.txt not staged, then add, then commit, then log.', 'After the commit, `git log --oneline` shows `3f2a1c9` above `9b1e4d2`.')
    ],
    misconception: '`git add` saves the change in history, so a commit is optional.',
    counterexample: 'After `git add notes.txt` alone, `git log` is unchanged; only `git commit` creates the new commit for the staged file.',
    source: { title: 'Git reference: git add', url: 'https://git-scm.com/docs/git-add' },
    reviewed
  },
  'bd-git-message': {
    conceptId: 'git-commits-branches-merges',
    prediction: {
      kind: 'choice',
      conceptId: 'git-commits-branches-merges',
      prompt: 'Which subject line is the clearest commit message for a commit that adds week 1 reading notes?',
      options: [
        'stuff',
        'Added some notes to the file',
        'Add reading notes for week 1',
        'Update notes.txt'
      ],
      answer: 2,
      explanation: '`Add reading notes for week 1` is short, uses the imperative mood, and names the change specifically. `Update notes.txt` only repeats the file name.'
    },
    traceFixtures: [{
      id: 'bd-git-message-trace',
      conceptId: 'git-commits-branches-merges',
      language: 'git',
      code: [
        'git add notes.txt',
        'git commit -m "Add reading notes for week 1"',
        'git log --oneline --graph'
      ].join('\n'),
      expected: {
        output: '[main 3f2a1c9] Add reading notes for week 1\n 1 file changed, 1 insertion(+)\n* 3f2a1c9 (HEAD -> main) Add reading notes for week 1\n* 9b1e4d2 Initial commit',
        minSteps: 3,
        facts: [
          'git commit -m stores the subject Add reading notes for week 1 in the new commit 3f2a1c9',
          'git log --oneline --graph shows the same subject beside 3f2a1c9 and HEAD -> main above the initial commit'
        ]
      }
    }],
    practice: [{
      id: 'bd-git-message-practice-predict',
      kind: 'predict',
      conceptId: 'git-commits-branches-merges',
      language: 'git',
      prompt: 'What belongs in the body of a commit message?',
      options: [
        'A second copy of the diff',
        'Why the change is needed and context the diff cannot show',
        'A list of every file path in the repository',
        'The commit id assigned by Git'
      ],
      answer: 1,
      starter: '',
      solution: '',
      hints: ['The diff already shows what changed.', 'Use the body for the reason or rule behind the change.']
    }, {
      id: 'bd-git-message-practice-explain',
      kind: 'explain',
      conceptId: 'git-commits-branches-merges',
      language: 'git',
      prompt: 'Explain why `Update notes.txt` is a weaker commit subject than `Add reading notes for week 1`.',
      answer: '`Update notes.txt` only repeats the file name and says nothing specific about the change. `Add reading notes for week 1` is imperative, specific, and tells a reader what the commit does without opening the diff.',
      starter: '',
      solution: '',
      hints: ['Compare what each subject tells a reader before they open the diff.', 'A strong subject says what changes; the body says why.'],
      rubric: ['Points out that the weaker subject only names the file or is vague', 'Explains that the stronger subject is imperative and specific']
    }],
    hints: [
      hint(1, 'Read each candidate as an order to the repository.', 'A good subject starts with a verb such as `Add` and names the change.'),
      hint(2, 'The subject says what changes in about 50 characters; the body says why.', 'The commit output repeats the subject after the commit id.'),
      hint(3, 'Run the example and read the line after `[main 3f2a1c9]`.', 'The subject in the log is `Add reading notes for week 1`.')
    ],
    misconception: 'The diff already explains why a change was made, so the commit message only needs to list what files changed.',
    counterexample: 'A diff shows that a line appeared in `notes.txt`; only a message such as `Add reading notes for week 1` explains the purpose.',
    source: { title: 'Git reference: git commit', url: 'https://git-scm.com/docs/git-commit' },
    reviewed
  },
  'bd-git-history': {
    conceptId: 'git-commits-branches-merges',
    prediction: {
      kind: 'choice',
      conceptId: 'git-commits-branches-merges',
      prompt: 'Where does `git log --oneline` print the newest commit?',
      options: ['On the first line', 'On the last line', 'Sorted by commit message', 'Only when `--all` is passed'],
      answer: 0,
      explanation: '`git log` starts at the commit named by HEAD and follows parent links backward, so the newest commit is printed first.'
    },
    traceFixtures: [{
      id: 'bd-git-history-trace',
      conceptId: 'git-commits-branches-merges',
      language: 'git',
      code: [
        'git add notes.txt',
        'git commit -m "Add reading notes for week 1"',
        'git log --oneline --graph --all'
      ].join('\n'),
      expected: {
        output: '[main 3f2a1c9] Add reading notes for week 1\n 1 file changed, 1 insertion(+)\n* 3f2a1c9 (HEAD -> main) Add reading notes for week 1\n* 9b1e4d2 Initial commit',
        minSteps: 3,
        facts: [
          'git log --oneline --graph --all lists 3f2a1c9 newest first with HEAD -> main',
          'the parent commit 9b1e4d2 Initial commit is printed below 3f2a1c9, and the new commit came from git add then git commit'
        ]
      }
    }],
    practice: [{
      id: 'bd-git-history-practice-predict',
      kind: 'predict',
      conceptId: 'git-commits-branches-merges',
      language: 'git',
      prompt: 'In a log line `* 3f2a1c9 (HEAD -> main) Add reading notes for week 1`, what does `HEAD -> main` mean?',
      options: [
        'The commit exists only on a remote server',
        'HEAD points to the branch `main`, and `main` points to this commit',
        'The commit has a merge conflict',
        'A file named `main` was changed'
      ],
      answer: 1,
      starter: '',
      solution: '',
      hints: ['HEAD names the branch you are on.', 'A branch is a pointer to one commit.'],
    }, {
      id: 'bd-git-history-practice-explain',
      kind: 'explain',
      conceptId: 'git-commits-branches-merges',
      language: 'git',
      prompt: 'Explain in what order `git log` lists commits and which pointer it starts from.',
      answer: '`git log` starts at HEAD, follows each commit to its parent, and prints the newest commit first. The oldest reachable commit is on the last line.',
      starter: '',
      solution: '',
      hints: ['Start at HEAD and walk backward through parent links.', 'The top line is the branch tip; the bottom line is the first commit.'],
      rubric: ['Starts at HEAD and follows parent links', 'States that commits print newest first']
    }],
    hints: [
      hint(1, 'Ask where the log starts: at the newest commit or the first commit?', '`git log` starts at `HEAD`.'),
      hint(2, 'Each commit points to its parent, and the log follows those links backward.', 'The newest commit carries `HEAD -> main`; the parent is one line below.'),
      hint(3, 'Read the example log from top to bottom.', '`3f2a1c9` is on top and `9b1e4d2 Initial commit` is below it.')
    ],
    misconception: '`git log` lists history oldest first, like a timeline read from the start.',
    counterexample: 'In the log output, `3f2a1c9 (HEAD -> main) Add reading notes for week 1` is the first line and its parent `9b1e4d2 Initial commit` is the second.',
    source: { title: 'Git reference: git log', url: 'https://git-scm.com/docs/git-log' },
    reviewed
  }
};
