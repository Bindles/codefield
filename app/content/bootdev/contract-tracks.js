// Boot.dev Path 2.0 lesson contracts for the six non-Python tracks (20 lessons).
// Each entry is keyed by lesson id and merged in app/content/bootdev-path.js.
// Shape per lesson:
// {
//   conceptId: string,                 // one of the learning-graph concept ids
//   prediction: {kind, prompt, options?, answer, explanation, conceptId},
//   traceFixtures: [{id, conceptId, language, code, expected: {output, minSteps, facts}}],
//   practice: [{id, kind, prompt, conceptId, language, starter, solution, hints, tests?, answer?, options?, rubric?}],
//   hints: [{level, text, evidence}],
//   misconception: string,
//   counterexample: string,
//   source: {title, url},
//   reviewed: '2026-12-20'
// }
const hint = (level, text, evidence) => ({ level, text, evidence });

export const trackContracts = {
  // Linux 1: The Shell (bd-linux), all shell-and-files
  'bd-linux-files': {
    conceptId: 'shell-and-files',
    prediction: {
      kind: 'choice',
      conceptId: 'shell-and-files',
      prompt: 'From /home/learner/books, where does cd .. put you?',
      options: ['/home/learner/books/..', '/home/learner', '/home', '/'],
      answer: 1,
      explanation: '.. is the parent directory. From /home/learner/books, crossing off the last segment leaves /home/learner.'
    },
    traceFixtures: [
      {
        id: 'bd-linux-files-trace',
        conceptId: 'shell-and-files',
        language: 'bash',
        code: [
          'pwd',
          'cd books',
          'pwd',
          'cat ../notes/plan.txt'
        ].join('\n'),
        expected: {
          output: '/home/learner\n/home/learner/books\nread 20 pages\nwrite one example',
          minSteps: 4,
          facts: [
            'pwd prints /home/learner before the move and /home/learner/books after cd books',
            'cat ../notes/plan.txt climbs from books to the sibling notes directory and prints the plan'
          ]
        }
      }
    ],
    practice: [
      {
        id: 'bd-linux-files-practice-predict',
        kind: 'predict',
        conceptId: 'shell-and-files',
        language: 'bash',
        prompt: 'From /home/learner/books, which directory does cd .. move to?',
        options: ['/home/learner/books/..', '/home/learner', '/home', '/'],
        answer: 1,
        starter: '',
        solution: '',
        hints: ['.. means the parent directory.', 'Cross off the last path segment.']
      }
    ],
    hints: [
      hint(1, 'Remember that .. means the parent directory.', 'Check which path segment you cross off.'),
      hint(2, 'Run pwd before and after cd .. and compare the two paths.', 'pwd names the working directory before and after the move.'),
      hint(3, 'Start at /home/learner/books and remove the final books segment.', 'The parent path should read /home/learner.')
    ],
    misconception: 'Assuming cd .. returns to the previous directory you visited.',
    counterexample: 'From /home/learner/books, cd .. always lands at /home/learner, even if the previous command was somewhere else.',
    source: { title: 'GNU Bash Reference Manual', url: 'https://www.gnu.org/software/bash/manual/bash.html' },
    reviewed: '2026-12-20'
  },
  'bd-linux-pipes': {
    conceptId: 'shell-and-files',
    prediction: {
      kind: 'choice',
      conceptId: 'shell-and-files',
      prompt: 'What does grep whale books.txt | wc -l print?',
      options: ['The matching lines', 'The number of matching lines', 'The file size', 'An error'],
      answer: 1,
      explanation: 'grep writes only matching lines to its output, and wc -l counts the lines it receives.'
    },
    traceFixtures: [
      {
        id: 'bd-linux-pipes-trace',
        conceptId: 'shell-and-files',
        language: 'bash',
        code: [
          'cat books.txt | grep -i whale | wc -l',
          'grep -i whale books.txt > whale-lines.txt',
          'wc -l < whale-lines.txt'
        ].join('\n'),
        expected: {
          output: '2\n2',
          minSteps: 3,
          facts: [
            'grep -i whale keeps two matching lines from books.txt, so wc -l prints 2',
            'redirecting the matches to whale-lines.txt and counting stdin also prints 2'
          ]
        }
      }
    ],
    practice: [
      {
        id: 'bd-linux-pipes-practice-trace',
        kind: 'trace',
        conceptId: 'shell-and-files',
        language: 'bash',
        prompt: 'A file has three lines: "the whale", "the sea", and "a bird". How many lines does grep -i whale keep?',
        answer: '1',
        starter: '',
        solution: '',
        hints: ['grep keeps only lines with a match.', 'Count the lines that contain whale.']
      }
    ],
    hints: [
      hint(1, 'A pipe sends the output of the left command into the input of the right command.', 'Name what grep writes and what wc -l reads.'),
      hint(2, 'Run grep alone first and count the lines it keeps.', 'Only matching lines reach wc -l.'),
      hint(3, 'grep filters the stream; wc -l counts how many lines survive the filter.', 'The final number is the count of matching lines, not the lines themselves.')
    ],
    misconception: 'Thinking that > adds to an existing file like >> does.',
    counterexample: 'command > notes.txt replaces the old file before writing; >> keeps the old contents and appends.',
    source: { title: 'GNU Bash Reference Manual: Pipelines', url: 'https://www.gnu.org/software/bash/manual/html_node/Pipelines.html' },
    reviewed: '2026-12-20'
  },
  'bd-linux-permissions': {
    conceptId: 'shell-and-files',
    prediction: {
      kind: 'choice',
      conceptId: 'shell-and-files',
      prompt: 'Which permission set lets the owner read and run a script but not change it?',
      options: ['r-x', 'rwx', 'rw-', '--x'],
      answer: 0,
      explanation: 'r-x has read and execute, and no write bit. rwx also allows writing, and rw- has no execute bit.'
    },
    traceFixtures: [
      {
        id: 'bd-linux-permissions-trace',
        conceptId: 'shell-and-files',
        language: 'bash',
        code: [
          'ls -l run.sh',
          'chmod +x run.sh',
          './run.sh'
        ].join('\n'),
        expected: {
          output: '-rwxr-xr-x 1 learner staff 84 Dec 19 10:00 run.sh\nrun.sh is executable',
          minSteps: 3,
          facts: [
            'ls -l run.sh shows rwxr-xr-x: owner rwx, group r-x, and other r--',
            'chmod +x keeps run.sh executable, so ./run.sh prints run.sh is executable'
          ]
        }
      }
    ],
    practice: [
      {
        id: 'bd-linux-permissions-practice-explain',
        kind: 'explain',
        conceptId: 'shell-and-files',
        language: 'bash',
        prompt: 'Explain why chmod 644 is a safer default for a data file than chmod 777.',
        answer: '644 gives the owner read and write, and everyone else read only. 777 gives every user write and execute access, which is more access than a shared data file needs.',
        rubric: ['Names owner, group, and other access', 'Explains why write and execute for everyone is risky'],
        starter: '',
        solution: '',
        hints: ['Read the digits as owner, group, other.', 'Ask who really needs to change the file.']
      }
    ],
    hints: [
      hint(1, 'Read the nine permission characters as three sets: owner, group, and other.', 'Each set has three positions in r, w, x order.'),
      hint(2, 'A dash means that permission bit is off; x is needed to run a script.', 'The owner set is the first three characters.'),
      hint(3, 'Choose the smallest bits that let the intended user do the job, not 777.', 'Check each of read, write, and execute separately.')
    ],
    misconception: 'Believing that 777 is a safe way to make a script or file work.',
    counterexample: 'chmod 777 lets every user change the file; a script only needs the execute bit plus the read access it already has.',
    source: { title: 'GNU Coreutils Manual', url: 'https://www.gnu.org/software/coreutils/manual/coreutils.html' },
    reviewed: '2026-12-20'
  },
  'bd-linux-find': {
    conceptId: 'shell-and-files',
    prediction: {
      kind: 'choice',
      conceptId: 'shell-and-files',
      prompt: 'What does find . -type d -name books print?',
      options: ['Files named books', 'Directories named books below the working directory', 'Every file in books', 'An error'],
      answer: 1,
      explanation: '. is the start path, -type d keeps directories only, and -name books matches the directory name.'
    },
    traceFixtures: [
      {
        id: 'bd-linux-find-trace',
        conceptId: 'shell-and-files',
        language: 'bash',
        code: [
          'find . -name "*.txt"',
          'find /home/learner -type d -name books',
          'find . -name "*.log" -maxdepth 2'
        ].join('\n'),
        expected: {
          output: './books.txt\n./books/guide.txt\n./notes/a.txt\n./notes/plan.txt\n./notes/sub/c.txt\n/home/learner/books\n./logs/app.log',
          minSteps: 3,
          facts: [
            'find . -name "*.txt" lists text files under the working directory with ./ paths',
            'the name and type tests find the books directory, and -maxdepth 2 keeps only ./logs/app.log'
          ]
        }
      }
    ],
    practice: [
      {
        id: 'bd-linux-find-practice-extend',
        kind: 'extend',
        conceptId: 'shell-and-files',
        language: 'python',
        prompt: 'Write txt_paths(paths) that returns only the paths ending in ".txt", keeping their order.',
        starter: 'def txt_paths(paths):\n    return paths\n',
        solution: 'def txt_paths(paths):\n    return [path for path in paths if path.endswith(".txt")]\n',
        hints: ['Check each path with path.endswith(".txt").', 'Keep the matching paths in a new list.'],
        tests: [
          { args: [['notes/a.txt', 'notes/b.md', 'notes/c.txt']], expected: ['notes/a.txt', 'notes/c.txt'] },
          { args: [[]], expected: [] },
          { args: [['readme.md']], expected: [] }
        ]
      }
    ],
    hints: [
      hint(1, 'The first argument of find is the path where the search starts.', 'Look at the argument before -name or -type.'),
      hint(2, 'Use -type d for directories only and -name for the name pattern.', 'The tests after the start path narrow which results print.'),
      hint(3, 'Start from . instead of / to avoid walking the whole disk.', 'Combine only the type and name tests needed for the result.')
    ],
    misconception: 'Starting every find command from / because it feels more complete.',
    counterexample: 'find / reads the whole disk and is slow; find . -name "*.txt" stays inside the working directory and finds the same local files.',
    source: { title: 'GNU Findutils Manual: Finding Files', url: 'https://www.gnu.org/software/findutils/manual/html_mono/find.html' },
    reviewed: '2026-12-20'
  },
  'bd-linux-packages': {
    conceptId: 'shell-and-files',
    prediction: {
      kind: 'choice',
      conceptId: 'shell-and-files',
      prompt: 'Two programs named git are on the PATH. Which one runs?',
      options: ['The newer one', 'The first one in PATH order', 'Both, one after the other', 'The larger one'],
      answer: 1,
      explanation: 'The shell searches PATH from left to right and runs the first file that has the requested name.'
    },
    traceFixtures: [
      {
        id: 'bd-linux-packages-trace',
        conceptId: 'shell-and-files',
        language: 'bash',
        code: [
          'echo $PATH',
          'which git',
          'echo $PATH | tr \':\' \'\\n\''
        ].join('\n'),
        expected: {
          output: '/usr/local/bin:/usr/bin:/bin\n/usr/bin/git\n/usr/local/bin\n/usr/bin\n/bin',
          minSteps: 3,
          facts: [
            'echo $PATH prints /usr/local/bin:/usr/bin:/bin and which git resolves to /usr/bin/git',
            'piping PATH through tr maps each colon to a line break and lists three directories'
          ]
        }
      }
    ],
    practice: [
      {
        id: 'bd-linux-packages-practice-debug',
        kind: 'debug',
        conceptId: 'shell-and-files',
        language: 'python',
        prompt: 'Fix first_path_dir(value) so it returns the first directory on a colon-separated PATH string.',
        starter: 'def first_path_dir(value):\n    return value.split(":")[-1]\n',
        solution: 'def first_path_dir(value):\n    return value.split(":")[0]\n',
        hints: ['The first directory is at index 0.', 'The -1 index reads the last directory instead.'],
        tests: [
          { args: ['/usr/local/bin:/usr/bin:/bin'], expected: '/usr/local/bin' },
          { args: ['/bin'], expected: '/bin' },
          { args: ['/a:/b:/c'], expected: '/a' }
        ]
      }
    ],
    hints: [
      hint(1, 'PATH is a list of directories separated by colons.', 'Split PATH on ":" to see the search order.'),
      hint(2, 'The shell checks PATH from left to right and runs the first match.', 'Compare two matches with which -a.'),
      hint(3, 'When an old version wins, an earlier PATH directory is shadowing the newer install.', 'Read the split directories in order and fix the order or install path.')
    ],
    misconception: 'Believing a package manager always makes the new command win, regardless of PATH order.',
    counterexample: 'If an old tool sits earlier on PATH, which tool shows that old path; installing the new one does not remove the earlier match.',
    source: { title: 'GNU Bash Reference Manual: Command Search and Execution', url: 'https://www.gnu.org/software/bash/manual/html_node/Command-Search-and-Execution.html' },
    reviewed: '2026-12-20'
  },

  // Git 1: Commits and Branches (bd-git), all git-commits-branches-merges
  'bd-git-commit': {
    conceptId: 'git-commits-branches-merges',
    prediction: {
      kind: 'choice',
      conceptId: 'git-commits-branches-merges',
      prompt: 'What does a branch name store?',
      options: ['A copy of the files', 'A pointer to one commit', 'A list of changed files', 'A remote address'],
      answer: 1,
      explanation: 'A branch is a movable pointer to one commit; the commits themselves hold the tree snapshots and history.'
    },
    traceFixtures: [
      {
        id: 'bd-git-commit-trace',
        conceptId: 'git-commits-branches-merges',
        language: 'git',
        code: [
          'git status',
          'git add notes.txt',
          'git commit -m "Add reading notes for week 1"',
          'git log --oneline --graph'
        ].join('\n'),
        expected: {
          output: 'On branch main\nChanges not staged for commit:\n  modified:   notes.txt\n[main 3f2a1c9] Add reading notes for week 1\n 1 file changed, 1 insertion(+)\n* 3f2a1c9 (HEAD -> main) Add reading notes for week 1\n* 9b1e4d2 Initial commit',
          minSteps: 4,
          facts: [
            'git commit creates 3f2a1c9 on main with parent 9b1e4d2',
            'git log reads newest first, so the new snapshot sits above its parent'
          ]
        }
      }
    ],
    practice: [
      {
        id: 'bd-git-commit-practice-predict',
        kind: 'predict',
        conceptId: 'git-commits-branches-merges',
        language: 'git',
        prompt: 'A branch is one of these four things in Git. Which one?',
        options: ['A copy of the files', 'A pointer to one commit', 'A list of changed files', 'A remote address'],
        answer: 1,
        starter: '',
        solution: '',
        hints: ['A commit stores the snapshot; a branch is only a name for a starting point.', 'Think one commit id, not a file copy.']
      },
      {
        id: 'bd-git-commit-practice-explain',
        kind: 'explain',
        conceptId: 'git-commits-branches-merges',
        language: 'git',
        prompt: 'Explain why a commit message should use the imperative mood, such as "Add notes" instead of "Added notes".',
        answer: 'The message describes what applying the commit does to the repository, like an instruction. "Add notes" states that action; past tense describes history instead of the change the commit makes.',
        rubric: ['Mentions the change the commit makes to the repository', 'Contrasts imperative wording with past-tense wording'],
        starter: '',
        solution: '',
        hints: ['Read the message as an order to the repository.', 'Compare "Add notes" with "Added notes".']
      }
    ],
    hints: [
      hint(1, 'A commit stores the whole tree at one moment plus its parent link.', 'Name what the commit points back to.'),
      hint(2, 'A branch is only a pointer to one commit; HEAD names the branch you are on.', 'Check git log --oneline --graph after a commit.'),
      hint(3, 'Read the commit graph from the bottom up: the oldest commit has no parent.', 'A new commit adds a new top row that points to the previous one.')
    ],
    misconception: 'Thinking a change is saved in history as soon as the file is edited.',
    counterexample: 'Editing a file changes only the working tree; git status still shows it unstaged until you add it and commit the snapshot.',
    source: { title: 'Pro Git: Git Basics', url: 'https://git-scm.com/book/en/v2/Git-Basics-Getting-a-Git-Repository' },
    reviewed: '2026-12-20'
  },
  'bd-git-branch': {
    conceptId: 'git-commits-branches-merges',
    prediction: {
      kind: 'choice',
      conceptId: 'git-commits-branches-merges',
      prompt: 'You switch to feature and make a commit. Which branch moves?',
      options: ['main', 'feature', 'Both', 'Neither'],
      answer: 1,
      explanation: 'HEAD points at feature after the switch, so the new commit moves feature forward; main stays at the old commit.'
    },
    traceFixtures: [
      {
        id: 'bd-git-branch-trace',
        conceptId: 'git-commits-branches-merges',
        language: 'git',
        code: [
          'git switch -c feature',
          'git add notes.txt',
          'git commit -m "Add feature notes"',
          'git log --oneline --graph --all'
        ].join('\n'),
        expected: {
          output: 'Switched to a new branch \'feature\'\n[feature 4a7c9e1] Add feature notes\n 1 file changed, 1 insertion(+)\n* 4a7c9e1 (HEAD -> feature) Add feature notes\n* 3f2a1c9 (main) Initial commit',
          minSteps: 4,
          facts: [
            'both branches start at 3f2a1c9; the commit on feature moves it to 4a7c9e1',
            'git log --all shows HEAD -> feature on the new commit while main stays at 3f2a1c9'
          ]
        }
      }
    ],
    practice: [
      {
        id: 'bd-git-branch-practice-trace',
        kind: 'trace',
        conceptId: 'git-commits-branches-merges',
        language: 'git',
        prompt: 'main points at 3f2a1c9. You switch to feature at the same commit, then make one commit 4a7c9e1. Which commit id does main point at now?',
        answer: '3f2a1c9',
        starter: '',
        solution: '',
        hints: ['A commit moves only the branch HEAD points at.', 'main was not checked out.']
      },
      {
        id: 'bd-git-branch-practice-debug',
        kind: 'debug',
        conceptId: 'git-commits-branches-merges',
        language: 'python',
        prompt: 'Fix current_branch(head, branches) so it returns the branch that a commit will move.',
        starter: 'def current_branch(head, branches):\n    return branches[0]\n',
        solution: 'def current_branch(head, branches):\n    return head\n',
        hints: ['HEAD names the current branch.', 'Do not just pick the first branch in the list.'],
        tests: [
          { args: ['feature', ['main', 'feature']], expected: 'feature' },
          { args: ['main', ['main', 'feature']], expected: 'main' },
          { args: ['topic', ['main', 'topic']], expected: 'topic' }
        ]
      }
    ],
    hints: [
      hint(1, 'HEAD names the branch you are on.', 'Read the first line of git status.'),
      hint(2, 'A commit moves only the branch HEAD points at.', 'Other branches keep their old commit id.'),
      hint(3, 'Draw two arrows on paper and move only the arrow of the active branch.', 'Compare with git log --oneline --graph --all.')
    ],
    misconception: 'Thinking that committing on one branch also moves every other branch.',
    counterexample: 'On feature, a new commit writes a new id into feature only; main still points at the old commit until you merge or switch and commit there.',
    source: { title: 'Pro Git: Branches in a Nutshell', url: 'https://git-scm.com/book/en/v2/Git-Branching-Branches-in-a-Nutshell' },
    reviewed: '2026-12-20'
  },
  'bd-git-merge': {
    conceptId: 'git-commits-branches-merges',
    prediction: {
      kind: 'choice',
      conceptId: 'git-commits-branches-merges',
      prompt: 'When does git merge create a merge commit?',
      options: ['Never', 'When both branches have new commits', 'Always', 'Only after a conflict'],
      answer: 1,
      explanation: 'When both branch tips moved past their common ancestor, Git does a three-way merge and records a commit with two parents.'
    },
    traceFixtures: [
      {
        id: 'bd-git-merge-trace',
        conceptId: 'git-commits-branches-merges',
        language: 'git',
        code: [
          'git switch main',
          'git merge feature',
          'git status'
        ].join('\n'),
        expected: {
          output: 'Switched to branch \'main\'\nAuto-merging notes.txt\nCONFLICT (content): Merge conflict in notes.txt\nAutomatic merge failed; fix conflicts and then commit the result.\nOn branch main\nYou have unmerged paths.\n  both modified:   notes.txt',
          minSteps: 3,
          facts: [
            'both branches changed the same price line, so git merge reports a conflict in notes.txt',
            'git status keeps notes.txt under unmerged paths until the conflict is resolved'
          ]
        }
      }
    ],
    practice: [
      {
        id: 'bd-git-merge-practice-extend',
        kind: 'extend',
        conceptId: 'git-commits-branches-merges',
        language: 'python',
        prompt: 'Write merge_price(ours, theirs) that returns the higher price; if they are equal, return ours.',
        starter: 'def merge_price(ours, theirs):\n    return ours\n',
        solution: 'def merge_price(ours, theirs):\n    return ours if ours >= theirs else theirs\n',
        hints: ['Compare the two prices.', 'Return ours when ours is greater than or equal to theirs.'],
        tests: [
          { args: [10, 12], expected: 12 },
          { args: [12, 10], expected: 12 },
          { args: [7, 7], expected: 7 }
        ]
      }
    ],
    hints: [
      hint(1, 'A fast-forward merge moves one pointer; a three-way merge creates a new commit with two parents.', 'Check whether both branches have new commits.'),
      hint(2, 'Both branch tips moved past their common ancestor is what triggers a merge commit.', 'Compare both tips with the common ancestor.'),
      hint(3, 'After resolving a conflict, stage the chosen file and commit the merge.', 'git add then git commit finishes the merge.')
    ],
    misconception: 'Thinking that deleting conflict marker lines is the same as resolving a conflict.',
    counterexample: 'Removing <<<<<<< markers while keeping both versions leaves invalid code; resolving means choosing the correct content and running the tests before git add.',
    source: { title: 'Pro Git: Basic Branching and Merging', url: 'https://git-scm.com/book/en/v2/Git-Branching-Basic-Branching-and-Merging' },
    reviewed: '2026-12-20'
  },

  // Programming Models (bd-models) and Debugging Lab (bd-debug)
  'bd-models-stack': {
    conceptId: 'memory-and-ownership',
    prediction: {
      kind: 'choice',
      conceptId: 'memory-and-ownership',
      prompt: 'When does a function frame leave the stack?',
      options: ['When the function returns', 'When the program exits', 'When the garbage collector runs', 'When a goroutine starts'],
      answer: 0,
      explanation: 'A call pushes a frame on entry and a return pops it, so the local names disappear when the function returns.'
    },
    traceFixtures: [
      {
        id: 'bd-models-stack-trace',
        conceptId: 'memory-and-ownership',
        language: 'go',
        code: [
          'package main',
          '',
          'import "fmt"',
          '',
          'func add(a, b int) int {',
          '    sum := a + b',
          '    return sum',
          '}',
          '',
          'func main() {',
          '    left := 2',
          '    right := 3',
          '    total := add(left, right)',
          '    fmt.Println(total)',
          '}'
        ].join('\n'),
        expected: {
          output: '5',
          minSteps: 6,
          facts: [
            'left is 2 and right is 3 before add runs',
            'sum becomes 5 inside add and returns to main, where total prints 5'
          ]
        }
      }
    ],
    practice: [
      {
        id: 'bd-models-stack-practice-predict',
        kind: 'predict',
        conceptId: 'memory-and-ownership',
        language: 'go',
        prompt: 'When does a function call frame leave the stack?',
        options: ['When the function returns', 'When the program exits', 'When the garbage collector runs', 'When a goroutine starts'],
        answer: 0,
        starter: '',
        solution: '',
        hints: ['A call pushes a frame; what removes it?', 'Think about the return line.']
      },
      {
        id: 'bd-models-stack-practice-debug',
        kind: 'debug',
        conceptId: 'memory-and-ownership',
        language: 'python',
        prompt: 'Fix add(a, b) so it returns the sum instead of printing it and returning None.',
        starter: 'def add(a, b):\n    print(a + b)\n',
        solution: 'def add(a, b):\n    return a + b\n',
        hints: ['Printing does not hand a value back to the caller.', 'Use return with the sum.'],
        tests: [
          { args: [2, 3], expected: 5 },
          { args: [0, 0], expected: 0 }
        ]
      },
      {
        id: 'bd-models-stack-practice-explain',
        kind: 'explain',
        conceptId: 'memory-and-ownership',
        language: 'go',
        prompt: 'Explain the rule that decides whether a Go value lives on the stack or the heap.',
        answer: 'A value starts on the stack in its function frame. It moves to the heap when it escapes, meaning something still needs it after the function returns; the compiler decides this and can report it with -gcflags=-m.',
        rubric: ['Names stack frames and their lifetime', 'Explains escape and heap placement for values that outlive a call'],
        starter: '',
        solution: '',
        hints: ['Think about whether a value must survive its function return.', 'Escape analysis moves the value when a pointer or closure outlives the frame.']
      }
    ],
    hints: [
      hint(1, 'Each function call pushes one stack frame.', 'A frame holds arguments, local names, and the return address.'),
      hint(2, 'Local names live in the frame and disappear when the call returns.', 'Watch the stack grow on a call and shrink on the return.'),
      hint(3, 'The compiler moves a value to the heap only when it escapes the call.', 'Use go build -gcflags=-m to read escape notes.')
    ],
    misconception: 'Thinking every Go value always lives on the heap or that the heap is a separate manual choice.',
    counterexample: 'A local sum stays in the add frame on the stack; only a value that escapes after the function returns is moved to the heap by the compiler.',
    source: { title: 'Go Blog: Escape analysis', url: 'https://go.dev/blog/escape-analysis' },
    reviewed: '2026-12-20'
  },
  'bd-models-references': {
    conceptId: 'aliasing-and-references',
    prediction: {
      kind: 'choice',
      conceptId: 'aliasing-and-references',
      prompt: 'After b := a on a slice, what does copying the slice copy?',
      options: ['The array of items', 'Only the header: pointer, length, capacity', 'Nothing; it is a compile error', 'A deep copy of each item'],
      answer: 1,
      explanation: 'A Go slice is a header with pointer, length, and capacity. Copying it shares the backing array until an append allocates a new one.'
    },
    traceFixtures: [
      {
        id: 'bd-models-references-trace',
        conceptId: 'aliasing-and-references',
        language: 'go',
        code: [
          'package main',
          '',
          'import "fmt"',
          '',
          'func main() {',
          '    a := []int{1, 2, 3}',
          '    b := a',
          '    first := 9',
          '    b[0] = first',
          '    fmt.Println(a, b)',
          '    b = append(b, 4)',
          '    second := 7',
          '    b[0] = second',
          '    fmt.Println(a, b, a[0])',
          '}'
        ].join('\n'),
        expected: {
          output: '[9 2 3] [9 2 3]\n[9 2 3] [7 2 3 4] 9',
          minSteps: 6,
          facts: [
            'first is 9 and b[0] = first prints [9 2 3] for both a and b',
            'second is 7 and after append it changes only b, leaving a[0] at 9'
          ]
        }
      }
    ],
    practice: [
      {
        id: 'bd-models-references-practice-trace',
        kind: 'trace',
        conceptId: 'aliasing-and-references',
        language: 'go',
        prompt: 'After a = [1, 2, 3]; b = a; b[0] = 9, what is a[0]?',
        answer: '9',
        starter: '',
        solution: '',
        hints: ['b and a point at the same list.', 'Change one name and read the other.']
      },
      {
        id: 'bd-models-references-practice-extend',
        kind: 'extend',
        conceptId: 'aliasing-and-references',
        language: 'python',
        prompt: 'Write copy_with_extra(items, extra) that returns a new list containing the items followed by extra, without changing items.',
        starter: 'def copy_with_extra(items, extra):\n    return items\n',
        solution: 'def copy_with_extra(items, extra):\n    return items + [extra]\n',
        hints: ['items + [extra] creates a new list.', 'Do not append to the original items list.'],
        tests: [
          { args: [[1, 2], 3], expected: [1, 2, 3] },
          { args: [[], 4], expected: [4] },
          { args: [[1], 2], expected: [1, 2] }
        ]
      }
    ],
    hints: [
      hint(1, 'A slice header has a pointer, a length, and a capacity.', 'A copied slice gets a copied header, not a copied array.'),
      hint(2, 'Two slice headers can share the same backing array.', 'A write through one header is visible through the other.'),
      hint(3, 'append can reuse the old array or allocate a new one; check capacity before predicting which.', 'Use make with extra capacity to test reuse.')
    ],
    misconception: 'Believing that append always copies the slice into a new separate array.',
    counterexample: 'When capacity allows, append writes into the shared backing array, so another slice header can still see the change.',
    source: { title: 'Go Blog: Go Slices, usage and internals', url: 'https://go.dev/blog/slices-intro' },
    reviewed: '2026-12-20'
  },
  'bd-debug-errors': {
    conceptId: 'tracing-state',
    prediction: {
      kind: 'choice',
      conceptId: 'tracing-state',
      prompt: 'What is the first thing to read in a traceback?',
      options: ['The first line', 'The error type and message on the last line', 'The file name only', 'The line numbers from the top'],
      answer: 1,
      explanation: 'The last line names the error type and message. Then find the failing frame and follow the call path.'
    },
    traceFixtures: [
      {
        id: 'bd-debug-errors-trace',
        conceptId: 'tracing-state',
        language: 'python',
        code: [
          'def main():',
          '    def average(total, count):',
          '        return total / count',
          '    try:',
          '        average(10, 0)',
          '    except ZeroDivisionError as error:',
          '        print(type(error).__name__, "count=0")',
          '',
          'main()'
        ].join('\n'),
        expected: {
          output: 'ZeroDivisionError count=0',
          minSteps: 6,
          facts: [
            'dividing by zero raises ZeroDivisionError',
            'the error type name is read from the exception and the count argument was 0'
          ]
        }
      }
    ],
    practice: [
      {
        id: 'bd-debug-errors-practice-predict',
        kind: 'predict',
        conceptId: 'tracing-state',
        language: 'python',
        prompt: 'What is the first thing to read in a Python traceback?',
        options: ['The first line', 'The error type and message on the last line', 'The file name only', 'The line numbers from the top'],
        answer: 1,
        starter: '',
        solution: '',
        hints: ['The answer is at the bottom of the output.', 'Look for the error name like ZeroDivisionError.']
      },
      {
        id: 'bd-debug-errors-practice-trace',
        kind: 'trace',
        conceptId: 'tracing-state',
        language: 'python',
        prompt: 'In the traceback for average(10, 0), what is the error type on the last line?',
        answer: 'ZeroDivisionError',
        starter: '',
        solution: '',
        hints: ['Look at what the division does when count is 0.', 'Python names the exception after the failure.']
      },
      {
        id: 'bd-debug-errors-practice-explain',
        kind: 'explain',
        conceptId: 'tracing-state',
        language: 'python',
        prompt: 'Explain why the failing line inside average is not always the line to change when ZeroDivisionError appears.',
        answer: 'The division failed because average received count = 0. The failing line only reports the symptom; the caller or data that supplied 0 is the cause, so fix the input or caller first.',
        rubric: ['Separates the failing line from the underlying cause', 'Names the caller or data that supplied zero'],
        starter: '',
        solution: '',
        hints: ['Ask where the value 0 came from.', 'The traceback frames show who called average.']
      }
    ],
    hints: [
      hint(1, 'Read the last line of the traceback first.', 'It names the error type and message.'),
      hint(2, 'The last line names the error; the frames above show the call path and failing line.', 'Find the deepest frame after reading the error line.'),
      hint(3, 'Find the failing frame, then check what the caller passed into it.', 'An error in average can start with the caller or the data.')
    ],
    misconception: 'Always fixing the line that raised the error without checking the caller.',
    counterexample: 'ZeroDivisionError in average(10, 0) comes from count = 0 supplied by the caller; the division line only makes the bad input visible.',
    source: { title: 'Python Tutorial: Errors and Exceptions', url: 'https://docs.python.org/3/tutorial/errors.html' },
    reviewed: '2026-12-20'
  },
  'bd-debug-reproduce': {
    conceptId: 'debugging-with-tests',
    prediction: {
      kind: 'choice',
      conceptId: 'debugging-with-tests',
      prompt: 'What is the first step after you see a wrong result?',
      options: ['Change the code', 'Write a small input that shows the bug', 'Ask for help', 'Add a print everywhere'],
      answer: 1,
      explanation: 'Reproduce first: a small, repeatable failing input points at the cause before you change code.'
    },
    traceFixtures: [
      {
        id: 'bd-debug-reproduce-trace',
        conceptId: 'debugging-with-tests',
        language: 'python',
        code: [
          'def total_price(prices, buggy=True):',
          '    total = sum(prices)',
          '    return total - 1 if buggy else total',
          'print(total_price([10]), total_price([10], False))'
        ].join('\n'),
        expected: {
          output: '9 10',
          minSteps: 4,
          facts: [
            'the buggy branch returns 9 for the single price 10',
            'removing the - 1 returns the expected 10 on the same small input'
          ]
        }
      }
    ],
    practice: [
      {
        id: 'bd-debug-reproduce-practice-debug',
        kind: 'debug',
        conceptId: 'debugging-with-tests',
        language: 'python',
        prompt: 'Fix total_price(prices) so it returns the exact sum instead of being one lower.',
        starter: 'def total_price(prices):\n    return sum(prices) - 1\n',
        solution: 'def total_price(prices):\n    return sum(prices)\n',
        hints: ['Test a one-item list to isolate the bug.', 'Remove the extra subtraction.'],
        tests: [
          { args: [[10, 20]], expected: 30 },
          { args: [[10]], expected: 10 },
          { args: [[]], expected: 0 }
        ]
      },
      {
        id: 'bd-debug-reproduce-practice-extend',
        kind: 'extend',
        conceptId: 'debugging-with-tests',
        language: 'python',
        prompt: 'Write first_mismatch(actual, expected) that returns the index of the first pair that differs, or -1 if no pair differs.',
        starter: 'def first_mismatch(actual, expected):\n    return -1\n',
        solution: 'def first_mismatch(actual, expected):\n    for index, (left, right) in enumerate(zip(actual, expected)):\n        if left != right:\n            return index\n    return -1\n',
        hints: ['Compare the lists position by position.', 'Return the index as soon as a pair differs.'],
        tests: [
          { args: [[30, 9], [30, 10]], expected: 1 },
          { args: [[30], [30]], expected: -1 },
          { args: [[9, 20], [10, 20]], expected: 0 }
        ]
      }
    ],
    hints: [
      hint(1, 'Write a small input that shows the bug before changing code.', 'A repeatable failing input is your evidence.'),
      hint(2, 'Shrink the input until only the cause remains.', 'Try a one-item list and an empty list.'),
      hint(3, 'End with a test that fails on the old code and passes on the new code.', 'The test prevents the bug from returning silently.')
    ],
    misconception: 'Changing code until the sample output looks right without a failing test first.',
    counterexample: 'A fix without a test can hide two bugs that cancel out; a regression test fails on the old code and passes only after the real cause is fixed.',
    source: { title: 'Python Documentation: unittest', url: 'https://docs.python.org/3/library/unittest.html' },
    reviewed: '2026-12-20'
  },

  // Go: Build It Properly (bd-go)
  'bd-go-basics': {
    conceptId: 'go-types-and-errors',
    prediction: {
      kind: 'choice',
      conceptId: 'go-types-and-errors',
      prompt: 'What is the zero value of a Go string?',
      options: ['nil', '"" (the empty string)', '"0"', 'A compile error'],
      answer: 1,
      explanation: 'The zero value of a string is the empty string; a pointer is nil, and a string is not a pointer.'
    },
    traceFixtures: [
      {
        id: 'bd-go-basics-trace',
        conceptId: 'go-types-and-errors',
        language: 'go',
        code: [
          'package main',
          '',
          'import "fmt"',
          '',
          'type Ledger struct {',
          '    Name string',
          '    Rows int',
          '}',
          '',
          'func main() {',
          '    var name string',
          '    count := 0',
          '    log := Ledger{}',
          '    fmt.Printf("%d %q %t %+v\\n", count, name, count > 0, log)',
          '    total := 3',
          '    total += 2',
          '    final := total',
          '    fmt.Println(final)',
          '}'
        ].join('\n'),
        expected: {
          output: '0 "" false {Name: Rows:0}\n5',
          minSteps: 6,
          facts: [
            'count starts at the zero value 0 and the empty Ledger prints {Name: Rows:0} with the empty string and false',
            'total starts at 3, adds 2 to become 5, and final copies 5 before printing it'
          ]
        }
      }
    ],
    practice: [
      {
        id: 'bd-go-basics-practice-predict',
        kind: 'predict',
        conceptId: 'go-types-and-errors',
        language: 'go',
        prompt: 'What is the zero value of a Go string?',
        options: ['nil', '"" (the empty string)', '"0"', 'A compile error'],
        answer: 1,
        starter: '',
        solution: '',
        hints: ['A string is not a pointer.', 'Think of the empty text value.']
      },
      {
        id: 'bd-go-basics-practice-explain',
        kind: 'explain',
        conceptId: 'go-types-and-errors',
        language: 'go',
        prompt: 'Explain why Go gives every type a zero value.',
        answer: 'So every declared value can be used safely without an extra uninitialised state. The zero value is predictable: 0 for numbers, "" for strings, false for bools, and nil for pointers and maps (a nil map must be created with make before writing).',
        rubric: ['Mentions removing undefined or uninitialised values', 'Names at least two zero values or the nil map write caveat'],
        starter: '',
        solution: '',
        hints: ['Think about what a declared variable contains before assignment.', 'Compare 0, "", false, and nil.']
      }
    ],
    hints: [
      hint(1, 'Every Go type has a zero value.', 'A declared value is ready to use before you assign to it.'),
      hint(2, 'The zero values are 0, "", false, and nil for pointers and maps.', 'Match each type to its zero value.'),
      hint(3, 'A nil map can be read but panics on write; create it with make first.', 'The zero value should mean something useful.')
    ],
    misconception: 'Thinking a declared Go map is ready for writes without make.',
    counterexample: 'var scores map[string]int is nil; reading returns the zero value, but scores["a"] = 1 panics until you create the map with make.',
    source: { title: 'Effective Go', url: 'https://go.dev/doc/effective_go' },
    reviewed: '2026-12-20'
  },
  'bd-go-errors': {
    conceptId: 'go-types-and-errors',
    prediction: {
      kind: 'choice',
      conceptId: 'go-types-and-errors',
      prompt: 'What does fmt.Errorf("find: %w", err) keep that %v drops?',
      options: ['The message', 'The original error value', 'The stack trace', 'The exit code'],
      answer: 1,
      explanation: '%w wraps the original error so errors.Is and errors.As can still find it; %v turns it into plain text.'
    },
    traceFixtures: [
      {
        id: 'bd-go-errors-trace',
        conceptId: 'go-types-and-errors',
        language: 'go',
        code: [
          'package main',
          '',
          'import (',
          '    "errors"',
          '    "fmt"',
          ')',
          '',
          'var ErrNotFound = errors.New("not found")',
          '',
          'func find(names []string, name string) (int, error) {',
          '    for index, item := range names {',
          '        if item == name {',
          '            return index, nil',
          '        }',
          '    }',
          '    return -1, fmt.Errorf("find %q: %w", name, ErrNotFound)',
          '}',
          '',
          'func main() {',
          '    status := 200',
          '    index, err := find([]string{"ann", "ben"}, "cat")',
          '    if err != nil {',
          '        status = 404',
          '        fmt.Println(index, err, errors.Is(err, ErrNotFound), status)',
          '        return',
          '    }',
          '    fmt.Println(index, status)',
          '}'
        ].join('\n'),
        expected: {
          output: '-1 find "cat": not found true 404',
          minSteps: 4,
          facts: [
            'status starts at 200 and changes to 404 on the error path',
            'find returns -1 and wraps ErrNotFound, so errors.Is reports true at the call site'
          ]
        }
      }
    ],
    practice: [
      {
        id: 'bd-go-errors-practice-trace',
        kind: 'trace',
        conceptId: 'go-types-and-errors',
        language: 'go',
        prompt: 'For find(["ann", "ben"], "cat"), what index and error result does the Go example return?',
        answer: 'Index -1 with a wrapped ErrNotFound error',
        starter: '',
        solution: '',
        hints: ['The loop ends without finding cat.', 'The error return wraps ErrNotFound with %w.']
      },
      {
        id: 'bd-go-errors-practice-debug',
        kind: 'debug',
        conceptId: 'go-types-and-errors',
        language: 'python',
        prompt: 'Fix parse_count(text) so it returns [0, False] for non-numeric text and [value, True] for a whole-number string, without raising.',
        starter: 'def parse_count(text):\n    return [int(text), True]\n',
        solution: 'def parse_count(text):\n    if text.isdigit():\n        return [int(text), True]\n    return [0, False]\n',
        hints: ['Check whether the text is all digits before calling int.', 'Return the error flag False instead of raising.'],
        tests: [
          { args: ['42'], expected: [42, true] },
          { args: ['x'], expected: [0, false] },
          { args: ['0'], expected: [0, true] }
        ]
      }
    ],
    hints: [
      hint(1, 'Errors are returned as values and checked by the caller.', 'Look for the second return value after the call.'),
      hint(2, 'Use %w in fmt.Errorf when the caller may need errors.Is.', 'W means wrap.'),
      hint(3, 'Return early on err != nil to keep the success path clear.', 'Name what errors.Is can check on the wrapped error.')
    ],
    misconception: 'Ignoring an error return with _ because the value looks usable anyway.',
    counterexample: 'index, _ := find(names, "cat") hides the failure and uses -1 as if it were a real index; check err != nil and handle it.',
    source: { title: 'Go Blog: Error handling and Go', url: 'https://go.dev/blog/error-handling-and-go' },
    reviewed: '2026-12-20'
  },
  'bd-go-concurrency': {
    conceptId: 'concurrency-and-races',
    prediction: {
      kind: 'choice',
      conceptId: 'concurrency-and-races',
      prompt: 'Why is wg.Add(1) called before go func?',
      options: ['It is faster', 'So the counter is incremented before Wait can see a zero count', 'To use more memory', 'It is optional'],
      answer: 1,
      explanation: 'Adding to the WaitGroup before starting the goroutine prevents Wait from returning early when the counter is still zero.'
    },
    traceFixtures: [
      {
        id: 'bd-go-concurrency-trace',
        conceptId: 'concurrency-and-races',
        language: 'go',
        code: [
          'package main',
          '',
          'import (',
          '    "fmt"',
          '    "sync"',
          ')',
          '',
          'func main() {',
          '    workers := 3',
          '    results := make([]int, workers)',
          '    var wg sync.WaitGroup',
          '    for i := 0; i < workers; i++ {',
          '        wg.Add(1)',
          '        go func(index int) {',
          '            defer wg.Done()',
          '            results[index] = index * index',
          '        }(i)',
          '    }',
          '    wg.Wait()',
          '    sum := 0',
          '    for _, value := range results {',
          '        sum += value',
          '    }',
          '    total := sum',
          '    fmt.Println(results)',
          '    fmt.Println(total)',
          '}'
        ].join('\n'),
        expected: {
          output: '[0 1 4]\n5',
          minSteps: 8,
          facts: [
            'workers starts at 3 and the loop adds the squares into sum, which ends at 5',
            'results prints [0 1 4] and total prints 5 after wg.Wait returns'
          ]
        }
      }
    ],
    practice: [
      {
        id: 'bd-go-concurrency-practice-extend',
        kind: 'extend',
        conceptId: 'concurrency-and-races',
        language: 'python',
        prompt: 'Write square_total(values) that returns the sum of the squares of the values, as the Go example computes across workers.',
        starter: 'def square_total(values):\n    return 0\n',
        solution: 'def square_total(values):\n    total = 0\n    for value in values:\n        total += value * value\n    return total\n',
        hints: ['Square each value before adding it to the total.', 'An empty list has total 0.'],
        tests: [
          { args: [[0, 1, 2]], expected: 5 },
          { args: [[]], expected: 0 },
          { args: [[3, 4]], expected: 25 }
        ]
      }
    ],
    hints: [
      hint(1, 'A goroutine starts and the caller continues immediately.', 'Someone must wait for the work to finish.'),
      hint(2, 'WaitGroup needs Add before go, Done when a worker finishes, and Wait in the owner.', 'Adding after the start can race with Wait.'),
      hint(3, 'Every goroutine needs an owner that waits and a way to exit.', 'Without Wait, main can exit before the work runs.')
    ],
    misconception: 'Thinking a goroutine runs immediately after go f() and main waits for it automatically.',
    counterexample: 'go work() returns at once; if main ends without wg.Wait(), the program exits before work finishes and its output is missing.',
    source: { title: 'Effective Go: Concurrency', url: 'https://go.dev/doc/effective_go#concurrency' },
    reviewed: '2026-12-20'
  },

  // SQL and Data Modelling (bd-sql)
  'bd-sql-relations': {
    conceptId: 'sql-tables-and-keys',
    prediction: {
      kind: 'choice',
      conceptId: 'sql-tables-and-keys',
      prompt: 'What does the foreign key on orders.user_id guarantee?',
      options: ['The order total is positive', 'The user_id matches a real row in users', 'Users and orders are in one table', 'The order id is unique'],
      answer: 1,
      explanation: 'A foreign key references another table: the database rejects a user_id that has no matching user row.'
    },
    traceFixtures: [
      {
        id: 'bd-sql-relations-trace',
        conceptId: 'sql-tables-and-keys',
        language: 'sql',
        code: [
          'CREATE TABLE users (',
          '  id INTEGER PRIMARY KEY,',
          '  email TEXT NOT NULL UNIQUE',
          ');',
          '',
          'CREATE TABLE orders (',
          '  id INTEGER PRIMARY KEY,',
          '  user_id INTEGER NOT NULL REFERENCES users(id),',
          '  total_cents INTEGER NOT NULL CHECK (total_cents >= 0)',
          ');',
          '',
          'INSERT INTO users (id, email) VALUES (1, \'ann@example.com\');',
          'INSERT INTO orders (id, user_id, total_cents) VALUES (10, 1, 2500);',
          '',
          'SELECT orders.id, users.email, orders.total_cents',
          'FROM orders',
          'JOIN users ON users.id = orders.user_id;'
        ].join('\n'),
        expected: {
          output: 'OK\nOK\nOK\nOK\n10 | ann@example.com | 2500',
          minSteps: 5,
          facts: [
            'orders.user_id is a foreign key that must match a row in users, and the CHECK keeps total_cents non-negative',
            'inserting user 1 then order 10 satisfies the link, and the join returns 10 | ann@example.com | 2500'
          ]
        }
      }
    ],
    practice: [
      {
        id: 'bd-sql-relations-practice-predict',
        kind: 'predict',
        conceptId: 'sql-tables-and-keys',
        language: 'sql',
        prompt: 'What does the foreign key on orders.user_id guarantee?',
        options: ['The order total is positive', 'The user_id matches a real row in users', 'Users and orders are in one table', 'The order id is unique'],
        answer: 1,
        starter: '',
        solution: '',
        hints: ['A foreign key points at another table.', 'The database refuses a link that has no target row.']
      }
    ],
    hints: [
      hint(1, 'Each table should describe one kind of fact.', 'Users hold user facts; orders hold order facts.'),
      hint(2, 'The primary key names a row; a foreign key points at a row in another table.', 'Draw an arrow from orders.user_id to users.id.'),
      hint(3, 'Check which table each column belongs to before adding another column.', 'Repeated facts like the user email belong in users only.')
    ],
    misconception: 'Storing the user email in every order row because it is convenient for display.',
    counterexample: 'If the email is copied into every order, changing it means updating every copy; keeping it in users gives one source of truth and a join when needed.',
    source: { title: 'SQLite: CREATE TABLE', url: 'https://www.sqlite.org/lang_createtable.html' },
    reviewed: '2026-12-20'
  },
  'bd-sql-where': {
    conceptId: 'sql-select-filter-sort',
    prediction: {
      kind: 'choice',
      conceptId: 'sql-select-filter-sort',
      prompt: 'When can an alias created in SELECT be used?',
      options: ['In WHERE', 'In ORDER BY', 'In FROM', 'Never'],
      answer: 1,
      explanation: 'WHERE runs before SELECT, so SELECT aliases are not known there. ORDER BY runs after SELECT, so it can use the alias.'
    },
    traceFixtures: [
      {
        id: 'bd-sql-where-trace',
        conceptId: 'sql-select-filter-sort',
        language: 'sql',
        code: [
          'WITH orders(id, user_id, total_cents) AS (',
          '  VALUES (10, 1, 3000), (11, 1, 2500), (12, 2, 5000), (13, 1, 100)',
          ')',
          'SELECT id, total_cents',
          'FROM orders',
          'WHERE total_cents >= 2500 AND user_id = 1',
          'ORDER BY total_cents DESC',
          'LIMIT 5;'
        ].join('\n'),
        expected: {
          output: '10 | 3000\n11 | 2500',
          minSteps: 3,
          facts: [
            'WHERE keeps only rows with total_cents at least 2500 and user_id = 1',
            'ORDER BY total_cents DESC then LIMIT 5 returns 10 | 3000 and 11 | 2500'
          ]
        }
      }
    ],
    practice: [
      {
        id: 'bd-sql-where-practice-trace',
        kind: 'trace',
        conceptId: 'sql-select-filter-sort',
        language: 'sql',
        prompt: 'Rows are [(1, 3000), (1, 2500), (2, 5000), (1, 100)]. After filtering total >= 2500 AND user_id = 1 then sorting total descending, which row list remains?',
        answer: '[(1, 3000), (1, 2500)]',
        starter: '',
        solution: '',
        hints: ['Apply WHERE before sorting.', 'Only user 1 rows with total at least 2500 survive.']
      }
    ],
    hints: [
      hint(1, 'The database runs FROM, WHERE, SELECT, ORDER BY, LIMIT in that order.', 'Filtering happens before sorting and limiting.'),
      hint(2, 'WHERE filters rows before SELECT creates aliases.', 'Use the table column name in the WHERE clause.'),
      hint(3, 'Use the table column in WHERE and the alias in ORDER BY.', 'ORDER BY runs after SELECT names the columns.')
    ],
    misconception: 'Using a SELECT alias inside WHERE because it is written earlier in the query text.',
    counterexample: 'SELECT total_cents AS big FROM orders WHERE big > 2500 fails because WHERE runs before SELECT; repeat total_cents in WHERE or sort by big in ORDER BY.',
    source: { title: 'SQLite: SELECT', url: 'https://www.sqlite.org/lang_select.html' },
    reviewed: '2026-12-20'
  },
  'bd-sql-join': {
    conceptId: 'sql-joins-and-aggregation',
    prediction: {
      kind: 'choice',
      conceptId: 'sql-joins-and-aggregation',
      prompt: 'A user has 3 orders. How many rows does an inner join of users and orders give for that user?',
      options: ['1', '3', '0', 'It depends on the column order'],
      answer: 1,
      explanation: 'An inner join emits one row for each matching pair, so one user with three orders appears three times.'
    },
    traceFixtures: [
      {
        id: 'bd-sql-join-trace',
        conceptId: 'sql-joins-and-aggregation',
        language: 'sql',
        code: [
          'WITH users(id, email) AS (',
          '  VALUES (1, \'ann@example.com\'), (2, \'ben@example.com\')',
          '), orders(id, user_id, total_cents) AS (',
          '  VALUES (10, 1, 2500), (11, 1, 500)',
          ')',
          'SELECT users.email, orders.total_cents',
          'FROM users',
          'JOIN orders ON orders.user_id = users.id',
          'ORDER BY orders.total_cents DESC;',
          '',
          'WITH users(id, email) AS (',
          '  VALUES (1, \'ann@example.com\'), (2, \'ben@example.com\')',
          '), orders(id, user_id, total_cents) AS (',
          '  VALUES (10, 1, 2500), (11, 1, 500)',
          ')',
          'SELECT users.email, orders.total_cents',
          'FROM users',
          'LEFT JOIN orders ON orders.user_id = users.id',
          'ORDER BY users.id, orders.total_cents DESC;'
        ].join('\n'),
        expected: {
          output: 'ann@example.com | 2500\nann@example.com | 500\nann@example.com | 2500\nann@example.com | 500\nben@example.com | NULL',
          minSteps: 4,
          facts: [
            'the inner join keeps two matching pairs for ann and drops ben, who has no orders',
            'the left join keeps ann\'s two orders and adds ben | NULL for the missing match'
          ]
        }
      }
    ],
    practice: [
      {
        id: 'bd-sql-join-practice-explain',
        kind: 'explain',
        conceptId: 'sql-joins-and-aggregation',
        language: 'sql',
        prompt: 'Explain what NULL in the total_cents column of a LEFT JOIN result means.',
        answer: 'It means the left row had no matching row on the right side of the join. The left row is still kept, and the missing right columns are filled with NULL.',
        rubric: ['Names an unmatched left row', 'Says the left row is kept and right columns become NULL'],
        starter: '',
        solution: '',
        hints: ['Left joins never drop left rows.', 'NULL marks a missing right-side match.']
      }
    ],
    hints: [
      hint(1, 'An inner join keeps only matching pairs.', 'Rows with no key match disappear.'),
      hint(2, 'A left join keeps every left row and fills missing right columns with NULL.', 'A user with no orders appears with NULL on the right.'),
      hint(3, 'Predict the row count before adding a join or COUNT.', 'Two orders for one user produce two rows for that user.')
    ],
    misconception: 'Thinking a join never changes the number of rows.',
    counterexample: 'Joining one user to three orders produces three rows for that user; sum over the joined rows unless you group or count distinct users carefully.',
    source: { title: 'SQLite: SELECT FROM clause and joins', url: 'https://www.sqlite.org/lang_select.html#fromclause' },
    reviewed: '2026-12-20'
  },
  'bd-sql-payments': {
    conceptId: 'sql-tables-and-keys',
    prediction: {
      kind: 'choice',
      conceptId: 'sql-tables-and-keys',
      prompt: 'Why store 12.99 as 1299 cents instead of 12.99 as a float?',
      options: ['It uses less space', 'Floating point cannot store decimal money exactly', 'SQL has no float type', 'Cents sort faster'],
      answer: 1,
      explanation: 'Floating point cannot represent many decimal fractions exactly, so money is stored as integer cents and formatted only at the edge.'
    },
    traceFixtures: [
      {
        id: 'bd-sql-payments-trace',
        conceptId: 'sql-tables-and-keys',
        language: 'sql',
        code: [
          'WITH payments(id, paid_on, amount_cents) AS (',
          '  VALUES (1, \'2026-12-18\', 129900), (2, \'2026-12-18\', 5000), (3, \'2026-12-19\', 2500)',
          ')',
          'SELECT paid_on, SUM(amount_cents) AS total_cents',
          'FROM payments',
          'GROUP BY paid_on',
          'ORDER BY paid_on;'
        ].join('\n'),
        expected: {
          output: '2026-12-18 | 134900\n2026-12-19 | 2500',
          minSteps: 3,
          facts: [
            'amount_cents is an integer count of cents, so 129900 + 5000 is exactly 134900',
            'GROUP BY paid_on sums each day separately and ORDER BY paid_on prints 2026-12-18 first'
          ]
        }
      }
    ],
    practice: [
      {
        id: 'bd-sql-payments-practice-extend',
        kind: 'extend',
        conceptId: 'sql-tables-and-keys',
        language: 'python',
        prompt: 'Write format_cents(cents) that formats an integer number of cents as a dollar string with two decimals, such as 1299 -> "$12.99".',
        starter: 'def format_cents(cents):\n    return "$0.00"\n',
        solution: 'def format_cents(cents):\n    dollars = cents // 100\n    remainder = cents % 100\n    return f"${dollars}.{remainder:02d}"\n',
        hints: ['Use // 100 for whole dollars and % 100 for cents.', 'Pad the cents with two digits using :02d.'],
        tests: [
          { args: [1299], expected: '$12.99' },
          { args: [5000], expected: '$50.00' },
          { args: [2505], expected: '$25.05' }
        ]
      }
    ],
    hints: [
      hint(1, 'Floating point cannot represent many decimal money values exactly.', 'Try 0.1 + 0.2 == 0.3 in Python.'),
      hint(2, 'Store money as integer cents and format at the edge.', 'Add and compare integer cents.'),
      hint(3, 'Compare integer cents instead of floats.', 'The ledger and report agree to the cent.')
    ],
    misconception: 'Comparing money totals as floating-point values with ==.',
    counterexample: '0.1 + 0.2 == 0.3 is false because of floating-point rounding; adding integer cents 10 + 20 == 30 is exact.',
    source: { title: 'Python Tutorial: Floating Point Arithmetic', url: 'https://docs.python.org/3/tutorial/floatingpoint.html' },
    reviewed: '2026-12-20'
  },
  'bd-sql-indexes': {
    conceptId: 'sql-null-cte-indexes',
    prediction: {
      kind: 'choice',
      conceptId: 'sql-null-cte-indexes',
      prompt: 'What does an index cost?',
      options: ['Nothing; it is only a hint', 'Slower writes and more space', 'Slower reads', 'Loss of the primary key'],
      answer: 1,
      explanation: 'Every write must update each index and the index takes storage, so indexes speed some reads at the cost of writes and space.'
    },
    traceFixtures: [
      {
        id: 'bd-sql-indexes-trace',
        conceptId: 'sql-null-cte-indexes',
        language: 'sql',
        code: [
          'CREATE TABLE orders (',
          '  id INTEGER PRIMARY KEY,',
          '  user_id INTEGER NOT NULL,',
          '  total_cents INTEGER NOT NULL',
          ');',
          '',
          'INSERT INTO orders (id, user_id, total_cents) VALUES',
          '  (10, 1, 3000),',
          '  (11, 1, 2500),',
          '  (12, 2, 5000);',
          '',
          'CREATE INDEX idx_orders_user ON orders (user_id);',
          '',
          'SELECT id, total_cents FROM orders WHERE user_id = 1 ORDER BY id;'
        ].join('\n'),
        expected: {
          output: 'OK\nOK\nOK\n10 | 3000\n11 | 2500',
          minSteps: 4,
          facts: [
            'CREATE INDEX builds a shortcut on orders.user_id without changing the stored rows',
            'filtering on the indexed user_id returns the two matching rows 10 | 3000 and 11 | 2500'
          ]
        }
      }
    ],
    practice: [
      {
        id: 'bd-sql-indexes-practice-debug',
        kind: 'debug',
        conceptId: 'sql-null-cte-indexes',
        language: 'python',
        prompt: 'Fix matching_rows(rows, wanted) so it returns every row whose user_id equals wanted, instead of stopping at the first match.',
        starter: 'def matching_rows(rows, wanted):\n    for row in rows:\n        if row["user_id"] == wanted:\n            return [row]\n    return []\n',
        solution: 'def matching_rows(rows, wanted):\n    return [row for row in rows if row["user_id"] == wanted]\n',
        hints: ['The current code returns on the first matching row.', 'Collect all matches before returning.'],
        tests: [
          {
            args: [[{ id: 10, user_id: 1 }, { id: 11, user_id: 2 }, { id: 12, user_id: 1 }], 1],
            expected: [{ id: 10, user_id: 1 }, { id: 12, user_id: 1 }]
          },
          { args: [[{ id: 3, user_id: 5 }], 5], expected: [{ id: 3, user_id: 5 }] },
          { args: [[], 1], expected: [] }
        ]
      }
    ],
    hints: [
      hint(1, 'An index is a sorted shortcut to rows on its leading column.', 'Think of a sorted lookup table plus row pointers.'),
      hint(2, 'An index speeds reads but slows writes and uses space.', 'Every INSERT or UPDATE maintains the index too.'),
      hint(3, 'Read EXPLAIN QUERY PLAN for SCAN versus SEARCH USING INDEX.', 'A function around the column hides the indexed value.')
    ],
    misconception: 'Adding an index to every column because indexes only help.',
    counterexample: 'Every extra index slows INSERT, UPDATE, and DELETE and uses space; choose indexes for frequent filters on large tables.',
    source: { title: 'SQLite: Query Planning', url: 'https://www.sqlite.org/queryplanner.html' },
    reviewed: '2026-12-20'
  }
};
