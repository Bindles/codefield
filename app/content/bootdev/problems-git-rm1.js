import { authoredProblem } from '../building-blocks.js';

// RM1 graded problems for "Git 1: Commits and Branches" (bd-git).
export const gitRm1Problems = [
  authoredProblem({
    language: 'python',
    id: 'bd-git-status-lines',
    title: 'List modified files from status',
    statement: 'Each line is one line of `git status` output. Return the sorted unique file names that appear after `modified:` on any line.',
    difficulty: 'Easy',
    functionName: 'changedFiles',
    params: [{ name: 'lines', type: 'string[]' }],
    returns: { type: 'string[]' },
    tags: ['Git', 'Status', 'Strings'],
    examples: [
      { input: 'lines = ["On branch main", "Changes not staged for commit:", "  modified:   notes.txt"]', output: '["notes.txt"]' },
      { input: 'lines = ["On branch main", "nothing to commit, working tree clean"]', output: '[]' }
    ],
    constraints: ['0 <= lines.length <= 10000', 'Modified lines contain `modified:` once'],
    hints: ['Check whether `modified:` appears in each line.', 'Split on `modified:` once and strip the file name.'],
    explanation: '`git status` indents each changed file under a heading such as `Changes to be committed:` or `Changes not staged for commit:`. The text after `modified:` on each entry is the path; a set removes repeats and sorting makes the answer stable.',
    starter: 'def changedFiles(lines):\n    return []\n',
    solution: 'def changedFiles(lines):\n    names = set()\n    for line in lines:\n        if "modified:" in line:\n            names.add(line.split("modified:", 1)[1].strip())\n    return sorted(names)\n',
    tests: [
      { args: [['On branch main', 'Changes not staged for commit:', '  modified:   notes.txt']], expected: ['notes.txt'] },
      { args: [['On branch main', 'Changes to be committed:', '  modified:   notes.txt', '  modified:   app.py']], expected: ['app.py', 'notes.txt'] },
      { args: [['  modified:   notes.txt', '  modified:   notes.txt']], expected: ['notes.txt'], hidden: true },
      { args: [['On branch main', 'nothing to commit, working tree clean']], expected: [], hidden: true }
    ]
  }),
  authoredProblem({
    language: 'python',
    id: 'bd-git-staged-names',
    title: 'List files in the staging area',
    statement: 'Each line is one line of `git status` output. Return the file names listed under the `Changes to be committed:` heading, in order, stopping at the next section heading or branch line.',
    difficulty: 'Medium',
    functionName: 'stagedNames',
    params: [{ name: 'lines', type: 'string[]' }],
    returns: { type: 'string[]' },
    tags: ['Git', 'Staging', 'Parsing'],
    examples: [
      { input: 'lines = ["On branch main", "Changes to be committed:", "  modified:   notes.txt", "Changes not staged for commit:", "  modified:   app.py"]', output: '["notes.txt"]' },
      { input: 'lines = ["On branch main", "Changes not staged for commit:", "  modified:   notes.txt"]', output: '[]' }
    ],
    constraints: ['0 <= lines.length <= 10000', 'Only the staged section may contribute names'],
    hints: ['Set a flag when you see `Changes to be committed:` and clear it at the next heading.', 'Add the text after `modified:` only while the flag is set.'],
    explanation: 'The staging area is the list between `Changes to be committed:` and the next heading. A boolean flag tracks whether the parser is inside that section, and entries are read only while it is true.',
    starter: 'def stagedNames(lines):\n    return []\n',
    solution: 'def stagedNames(lines):\n    names = []\n    inStaged = False\n    for line in lines:\n        stripped = line.strip()\n        if stripped == "Changes to be committed:":\n            inStaged = True\n            continue\n        if stripped.startswith("On branch ") or stripped in ("Changes not staged for commit:", "Untracked files:"):\n            inStaged = False\n            continue\n        if inStaged and "modified:" in line:\n            names.append(line.split("modified:", 1)[1].strip())\n    return names\n',
    tests: [
      { args: [['On branch main', 'Changes to be committed:', '  modified:   notes.txt', 'Changes not staged for commit:', '  modified:   app.py']], expected: ['notes.txt'] },
      { args: [['On branch main', 'Changes to be committed:', '  modified:   notes.txt', '  modified:   plan.txt', 'Changes not staged for commit:', '  modified:   app.py']], expected: ['notes.txt', 'plan.txt'] },
      { args: [['On branch main', 'Changes to be committed:']], expected: [], hidden: true },
      { args: [['On branch main', 'Changes not staged for commit:', '  modified:   notes.txt']], expected: [], hidden: true }
    ]
  }),
  authoredProblem({
    language: 'python',
    id: 'bd-git-commit-subject',
    title: 'Extract the commit subject',
    statement: 'Return the first non-empty line of a commit message, with leading and trailing spaces removed. Return an empty string when the message has no non-empty line.',
    difficulty: 'Easy',
    functionName: 'commitSubject',
    params: [{ name: 'message', type: 'string' }],
    returns: { type: 'string' },
    tags: ['Git', 'Commits', 'Strings'],
    examples: [
      { input: 'message = "Add reading notes\\n\\nKeep week 1 links in one place."', output: '"Add reading notes"' },
      { input: 'message = "   \\n"', output: '""' }
    ],
    constraints: ['0 <= message.length <= 10000'],
    hints: ['`splitlines()` gives each line without its newline.', 'Skip lines that are empty after `strip()`.'],
    explanation: 'A commit message starts with a subject line, then an optional blank line and body. Walking the lines and returning the first one that is not blank finds the subject even when the message begins with blank lines.',
    starter: 'def commitSubject(message):\n    return message.strip()\n',
    solution: 'def commitSubject(message):\n    for line in message.splitlines():\n        subject = line.strip()\n        if subject:\n            return subject\n    return ""\n',
    tests: [
      { args: ['Add reading notes'], expected: 'Add reading notes' },
      { args: ['Add reading notes\n\nKeep week 1 links in one place.'], expected: 'Add reading notes' },
      { args: ['\n\n  Fix boundary  \nBody'], expected: 'Fix boundary', hidden: true },
      { args: ['   \n'], expected: '', hidden: true }
    ]
  }),
  authoredProblem({
    language: 'python',
    id: 'bd-git-history-messages',
    title: 'Read subjects from a log',
    statement: 'Each line is one line of `git log --oneline --graph`. For each line shaped like `* <7-character id> <message>` or `* <7-character id> (<labels>) <message>`, return the message. Skip connector lines that do not name a commit.',
    difficulty: 'Medium',
    functionName: 'historyMessages',
    params: [{ name: 'lines', type: 'string[]' }],
    returns: { type: 'string[]' },
    tags: ['Git', 'Log', 'Parsing'],
    examples: [
      { input: 'lines = ["* 3f2a1c9 (HEAD -> main) Add reading notes for week 1", "* 9b1e4d2 Initial commit"]', output: '["Add reading notes for week 1", "Initial commit"]' },
      { input: 'lines = ["|/", "* abc1234 Fix boundary"]', output: '["Fix boundary"]' }
    ],
    constraints: ['0 <= lines.length <= 10000', 'Commit ids are seven lowercase hex characters'],
    hints: ['Match the `* id ` prefix first, then skip an optional `(...)` label group.', 'Ignore lines that do not start with `* ` followed by a seven-character id.'],
    explanation: 'A log line starts with graph punctuation and a commit id. Branch labels in parentheses are optional; the subject is everything after them. A regular expression can capture the optional label group and leave the message.',
    starter: 'def historyMessages(lines):\n    return []\n',
    solution: 'import re\n\ndef historyMessages(lines):\n    messages = []\n    pattern = re.compile(r"^\\*\\s+[0-9a-f]{7}\\s+(?:\\([^)]*\\)\\s+)?(.*)$")\n    for line in lines:\n        match = pattern.match(line.strip())\n        if match:\n            messages.append(match.group(1).strip())\n    return messages\n',
    tests: [
      { args: [['* 3f2a1c9 (HEAD -> main) Add reading notes for week 1', '* 9b1e4d2 Initial commit']], expected: ['Add reading notes for week 1', 'Initial commit'] },
      { args: [['* abc1234 Fix boundary']], expected: ['Fix boundary'] },
      { args: [['* 3f2a1c9 (HEAD -> main) Add note', '|/', '* 9b1e4d2 Initial commit']], expected: ['Add note', 'Initial commit'], hidden: true },
      { args: [[]], expected: [], hidden: true }
    ]
  })
];
