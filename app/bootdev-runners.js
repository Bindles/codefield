// Native local runners for the Boot.dev shell, Git, SQL, and Go sections.
// Shell, Git, and SQL run without a server; Go uses the existing local/server
// Go runner. No host filesystem, host Git repository, or network is touched.

import { runProgram } from './languages.js';
import { runSqlScript } from './sql-cell.js';
import {
  splitSqlStatements, executeSqlStatements, summarizeSqlOutcomes, sqlTraceSteps
} from './sql-script.js';
import {
  HOME, SHELL_PATH, createShellFiles, sqlSetupFor, gitScenarioFor
} from './bootdev-native-scenarios.js';

export const NATIVE_CODE_LANGUAGES = Object.freeze(['bash', 'git', 'sql', 'go']);

export function isNativeCodeLanguage(language) {
  return NATIVE_CODE_LANGUAGES.includes(language === 'shell' ? 'bash' : language);
}

const clip = (value, limit = 160) => {
  const text = String(value ?? '');
  return text.length > limit ? `${text.slice(0, limit - 3)}...` : text;
};

function normalizePath(cwd, input = '') {
  let raw = String(input || '').trim();
  if (!raw) raw = HOME;
  if (raw === '~') raw = HOME;
  if (raw.startsWith('~/')) raw = HOME + raw.slice(1);
  const parts = raw.startsWith('/') ? raw.split('/') : `${cwd}/${raw}`.split('/');
  const output = [];
  for (const part of parts) {
    if (!part || part === '.') continue;
    if (part === '..') output.pop();
    else output.push(part);
  }
  return `/${output.join('/')}`;
}

function expandWord(word) {
  return String(word)
    .replace(/\$PATH\b/g, SHELL_PATH)
    .replace(/\$HOME\b/g, HOME);
}

function tokenizeShell(line) {
  const tokens = [];
  let current = '';
  let quote = '';
  let started = false;
  const push = () => {
    if (started) tokens.push(current);
    current = '';
    started = false;
  };
  for (let index = 0; index < line.length; index += 1) {
    const character = line[index];
    const next = line[index + 1];
    if (quote) {
      if (character === quote) { quote = ''; continue; }
      if (quote === '"' && character === '\\' && next && '"\\$`'.includes(next)) {
        current += next;
        index += 1;
        continue;
      }
      current += character;
      continue;
    }
    if (character === "'" || character === '"') { quote = character; started = true; continue; }
    if (character === '\\' && next !== undefined) { current += next; started = true; index += 1; continue; }
    if (/\s/.test(character)) { push(); continue; }
    if (character === '|' || character === '<') {
      push();
      tokens.push(character);
      continue;
    }
    if (character === '>') {
      push();
      if (next === '>') { tokens.push('>>'); index += 1; } else tokens.push('>');
      continue;
    }
    current += character;
    started = true;
  }
  push();
  return tokens;
}

function parsePipeline(line) {
  const tokens = tokenizeShell(line);
  const stages = [];
  let current = { words: [], redirectIn: '', redirectOut: '', append: false };
  const flush = () => {
    stages.push(current);
    current = { words: [], redirectIn: '', redirectOut: '', append: false };
  };
  for (let index = 0; index < tokens.length; index += 1) {
    const token = tokens[index];
    if (token === '|') { flush(); continue; }
    if (token === '>' || token === '>>' || token === '<') {
      const target = tokens[index + 1] || '';
      index += 1;
      if (token === '<') current.redirectIn = target;
      else { current.redirectOut = target; current.append = token === '>>'; }
      continue;
    }
    current.words.push(expandWord(token));
  }
  if (current.words.length || current.redirectIn || current.redirectOut) stages.push(current);
  return stages;
}

function permissionString(mode) {
  return String(mode || 'rw-r--r--').padEnd(9, '-').slice(0, 9);
}

function lsLine(node, name) {
  const type = node.type === 'dir' ? 'd' : '-';
  const links = node.type === 'dir' ? 2 : 1;
  return `${type}${permissionString(node.mode)} ${links} ${node.owner || 'learner'} ${node.group || 'staff'} ${node.size ?? 0} ${node.date || 'Dec 19 10:00'} ${name}`;
}

function globToRegex(pattern) {
  const escaped = String(pattern).replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.');
  return new RegExp(`^${escaped}$`);
}

function countLines(text) {
  const value = String(text ?? '');
  if (!value) return 0;
  return value.replace(/\n$/, '').split('\n').length;
}

function trimTrailingNewline(text) {
  return String(text ?? '').replace(/\r?\n$/, '');
}

function decodeTrArg(value) {
  return String(value ?? '').replace(/\\+n/g, '\n').replace(/\\+t/g, '\t');
}

function createGitMachine({ lessonId = '', fixtureId = '' } = {}) {
  const state = gitScenarioFor({ lessonId, fixtureId });
  const shortHash = (seed) => {
    let hash = 2166136261;
    for (const character of seed) hash = Math.imul(hash ^ character.charCodeAt(0), 16777619);
    return (hash >>> 0).toString(16).padStart(8, '0').slice(0, 7);
  };
  const commitIdFor = (message, parent) => {
    if (state.kind === 'commit' && message === 'Add reading notes for week 1' && state.notesCommitId) return state.notesCommitId;
    if (state.kind === 'branch' && message === 'Add feature notes' && state.notesCommitId) return state.notesCommitId;
    return shortHash(`${parent || 'root'}:${message}:${state.commits.size}`);
  };
  const headId = () => state.branches.get(state.head);
  const branchLabels = (id) => {
    const names = [...state.branches.entries()].filter(([, tip]) => tip === id).map(([name]) => name);
    if (!names.length) return '';
    return `(${names.map(name => (name === state.head ? `HEAD -> ${name}` : name)).join(', ')})`;
  };
  const logLines = (all) => {
    if (state.kind === 'merge') {
      const mainLabel = state.head === 'main' ? '(HEAD -> main)' : '(main)';
      const featureLabel = state.head === 'feature' ? '(HEAD -> feature)' : '(feature)';
      return [
        `* ${state.branches.get('feature')} ${featureLabel} ${state.commits.get(state.branches.get('feature')).message}`,
        `| * ${state.branches.get('main')} ${mainLabel} ${state.commits.get(state.branches.get('main')).message}`,
        '|/',
        `* ${[...state.commits.values()].find(commit => commit.parents.length === 0).id} Base price`
      ].join('\n');
    }
    const seen = new Set();
    const ordered = [];
    const visit = (id) => {
      if (!id || seen.has(id) || !state.commits.has(id)) return;
      seen.add(id);
      ordered.push(state.commits.get(id));
      for (const parent of state.commits.get(id).parents) visit(parent);
    };
    visit(headId());
    if (all) {
      for (const tip of state.branches.values()) visit(tip);
    }
    return ordered.map(commit => {
      const labels = branchLabels(commit.id);
      return `* ${commit.id}${labels ? ` ${labels}` : ''} ${commit.message}`;
    }).join('\n');
  };
  const statusText = () => {
    if (state.conflicted) {
      return `On branch ${state.head}\nYou have unmerged paths.\n  both modified:   notes.txt`;
    }
    const dirty = [...state.worktree.keys()].filter(name => state.worktree.get(name) !== state.baseFiles.get(name)).sort();
    const staged = [...state.staged].sort();
    const lines = [`On branch ${state.head}`];
    if (staged.length) {
      lines.push('Changes to be committed:');
      for (const name of staged) lines.push(`  modified:   ${name}`);
    }
    if (dirty.length) {
      lines.push('Changes not staged for commit:');
      for (const name of dirty) lines.push(`  modified:   ${name}`);
    }
    if (!staged.length && !dirty.length) lines.push('nothing to commit, working tree clean');
    return lines.join('\n');
  };
  const switchBranch = (name, create) => {
    if (create) {
      state.branches.set(name, headId());
      state.head = name;
      return { ok: true, output: `Switched to a new branch '${name}'`, error: '' };
    }
    if (!state.branches.has(name)) return { ok: false, output: '', error: `fatal: invalid reference: ${name}` };
    state.head = name;
    if (state.kind === 'merge') {
      const tip = state.branches.get(name);
      if (tip === state.branches.get('main')) state.worktree = new Map(state.mainFiles);
      else if (tip === state.branches.get('feature')) state.worktree = new Map(state.featureFiles);
    }
    return { ok: true, output: `Switched to branch '${name}'`, error: '' };
  };
  const execute = (tokens) => {
    const [command, ...args] = tokens;
    if (!command) return { ok: false, output: '', error: 'git: missing command' };
    if (command === 'init') {
      return { ok: true, output: `Reinitialized existing Git repository in ${state.repo}/.git/`, error: '' };
    }
    if (command === 'status') return { ok: true, output: statusText(), error: '' };
    if (command === 'add') {
      const names = args.length ? args : [];
      const targets = names.includes('.') ? [...state.worktree.keys()] : names;
      for (const name of targets) {
        if (state.worktree.has(name)) state.staged.add(name);
      }
      return { ok: true, output: '', error: '' };
    }
    if (command === 'commit') {
      const flag = args.indexOf('-m');
      const message = flag >= 0 ? args[flag + 1] || '' : '';
      if (!message) return { ok: false, output: '', error: 'error: switch `m` requires a value' };
      if (state.conflicted && state.staged.size) {
        const parents = [state.branches.get('main'), state.branches.get('feature')].filter(Boolean);
        const id = shortHash(`${parents.join(':')}:${message}`);
        state.commits.set(id, { id, message, parents });
        state.branches.set(state.head, id);
        state.conflicted = false;
        state.staged.clear();
        state.baseFiles = new Map(state.worktree);
        return { ok: true, output: `[${state.head} ${id}] ${message}`, error: '' };
      }
      if (!state.staged.size) {
        return { ok: false, output: '', error: 'nothing to commit, working tree clean' };
      }
      const parent = headId();
      const id = commitIdFor(message, parent);
      state.commits.set(id, { id, message, parents: parent ? [parent] : [] });
      state.branches.set(state.head, id);
      state.staged.clear();
      state.baseFiles = new Map(state.worktree);
      return { ok: true, output: `[${state.head} ${id}] ${message}\n 1 file changed, 1 insertion(+)`, error: '' };
    }
    if (command === 'log') {
      return { ok: true, output: logLines(args.includes('--all')), error: '' };
    }
    if (command === 'switch' || command === 'checkout') {
      if (args[0] === '-c' || args[0] === '-b') return switchBranch(args[1], true);
      return switchBranch(args[0], false);
    }
    if (command === 'merge') {
      const target = args[0];
      if (!target || !state.branches.has(target)) {
        return { ok: false, output: '', error: `merge: ${target || ''} - not something we can merge` };
      }
      if (state.kind === 'merge' && state.head === 'main' && target === 'feature') {
        state.conflicted = true;
        state.worktree.set('notes.txt', [
          'week 1 notes',
          '<<<<<<< HEAD',
          'price = 10',
          '=======',
          'price = 12',
          '>>>>>>> feature'
        ].join('\n'));
        return {
          ok: true,
          output: 'Auto-merging notes.txt\nCONFLICT (content): Merge conflict in notes.txt\nAutomatic merge failed; fix conflicts and then commit the result.',
          error: ''
        };
      }
      return { ok: true, output: 'Already up to date.', error: '' };
    }
    if (command === 'branch') {
      const lines = [...state.branches.keys()].map(name => `${name === state.head ? '*' : ' '} ${name}`);
      return { ok: true, output: lines.join('\n'), error: '' };
    }
    return { ok: false, output: '', error: `git: '${command}' is not supported by the lesson runner.` };
  };
  return { execute, state, get branch() { return state.head; } };
}

function runShellCommand(words, stdin, context) {
  const { state, depth } = context;
  const command = words[0];
  const args = words.slice(1);
  if (!command) return { ok: true, output: '' };
  if (command === 'pwd') return { ok: true, output: state.cwd };
  if (command === 'echo') return { ok: true, output: args.join(' ') };
  if (command === 'cd') {
    const target = normalizePath(state.cwd, args[0] || '~');
    const node = state.files.get(target);
    if (!node || node.type !== 'dir') return { ok: false, error: `bash: cd: ${args[0] || target}: No such file or directory` };
    state.cwd = target;
    return { ok: true, output: '' };
  }
  if (command === 'cat') {
    if (!args.length) return { ok: true, output: trimTrailingNewline(stdin) };
    const parts = [];
    for (const arg of args) {
      const path = normalizePath(state.cwd, arg);
      const node = state.files.get(path);
      if (!node || node.type !== 'file') return { ok: false, error: `cat: ${arg}: No such file or directory` };
      parts.push(trimTrailingNewline(node.content));
    }
    return { ok: true, output: parts.join('\n') };
  }
  if (command === 'grep') {
    let insensitive = false;
    const rest = [];
    for (const arg of args) {
      if (arg === '-i') insensitive = true;
      else if (arg.startsWith('-') && arg.length > 1 && !rest.length) {
        if (arg.includes('i')) insensitive = true;
      } else rest.push(arg);
    }
    const pattern = rest.shift() || '';
    let regex;
    try { regex = new RegExp(pattern, insensitive ? 'i' : ''); }
    catch { regex = new RegExp(pattern.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), insensitive ? 'i' : ''); }
    const sources = [];
    if (rest.length) {
      for (const file of rest) {
        const node = state.files.get(normalizePath(state.cwd, file));
        if (!node || node.type !== 'file') return { ok: false, error: `grep: ${file}: No such file or directory` };
        sources.push(node.content);
      }
    } else sources.push(stdin);
    const lines = sources.flatMap(text => String(text ?? '').replace(/\n$/, '').split('\n'));
    const matched = lines.filter(line => regex.test(line));
    return { ok: true, output: matched.join('\n') };
  }
  if (command === 'wc') {
    const flag = args.find(arg => arg.startsWith('-')) || '';
    const files = args.filter(arg => !arg.startsWith('-'));
    const count = flag.includes('l') || !flag;
    const values = [];
    if (files.length) {
      for (const file of files) {
        const node = state.files.get(normalizePath(state.cwd, file));
        if (!node || node.type !== 'file') return { ok: false, error: `wc: ${file}: No such file or directory` };
        values.push(count ? countLines(node.content) : node.content.length);
      }
    } else {
      values.push(count ? countLines(stdin) : stdin.length);
    }
    return { ok: true, output: values.join('\n') };
  }
  if (command === 'head') {
    let count = 10;
    const files = [];
    for (let index = 0; index < args.length; index += 1) {
      const arg = args[index];
      if (arg === '-n') count = Number(args[++index]) || 10;
      else if (/^-\d+$/.test(arg)) count = Number(arg.slice(1));
      else if (!arg.startsWith('-')) files.push(arg);
    }
    let text = stdin;
    if (files.length) {
      const node = state.files.get(normalizePath(state.cwd, files[0]));
      if (!node || node.type !== 'file') return { ok: false, error: `head: ${files[0]}: No such file or directory` };
      text = node.content;
    }
    return { ok: true, output: String(text ?? '').replace(/\n$/, '').split('\n').slice(0, count).join('\n') };
  }
  if (command === 'tr') {
    const set1 = decodeTrArg(args[0] || '');
    const set2 = decodeTrArg(args[1] || '');
    let output = '';
    for (const character of stdin) {
      const index = set1.indexOf(character);
      if (index === -1) output += character;
      else if (index < set2.length) output += set2[index];
      else if (set2.length) output += set2[set2.length - 1];
    }
    return { ok: true, output };
  }
  if (command === 'ls') {
    let long = false;
    let all = false;
    let target = '';
    for (const arg of args) {
      if (arg.startsWith('-') && arg.length > 1) {
        if (arg.includes('l')) long = true;
        if (arg.includes('a')) all = true;
      } else target = arg;
    }
    const path = normalizePath(state.cwd, target || '.');
    const node = state.files.get(path);
    if (!node) return { ok: false, error: `ls: cannot access '${target || '.'}': No such file or directory` };
    if (node.type === 'file') {
      const name = path.split('/').pop();
      return { ok: true, output: long ? lsLine(node, name) : name };
    }
    const names = new Set();
    const prefix = path === '/' ? '/' : `${path}/`;
    for (const candidate of state.files.keys()) {
      if (!candidate.startsWith(prefix) || candidate === path) continue;
      const remainder = candidate.slice(prefix.length);
      if (!remainder || remainder.includes('/')) continue;
      if (!all && remainder.startsWith('.')) continue;
      names.add(remainder);
    }
    const entries = [...names].sort();
    if (!long) return { ok: true, output: entries.join(' ') };
    const lines = [`total ${Math.max(4, entries.length * 4)}`];
    if (all) {
      lines.push(lsLine(node, '.'));
      const parentPath = normalizePath(path, '..');
      lines.push(lsLine(state.files.get(parentPath) || node, '..'));
    }
    for (const name of entries) lines.push(lsLine(state.files.get(prefix + name), name));
    return { ok: true, output: lines.join('\n') };
  }
  if (command === 'find') {
    let start = '.';
    let namePattern = '';
    let type = '';
    let maxDepth = Infinity;
    let index = 0;
    if (args[0] && !args[0].startsWith('-')) { start = args[0]; index = 1; }
    for (; index < args.length; index += 1) {
      const arg = args[index];
      if (arg === '-name') namePattern = args[++index] || '';
      else if (arg === '-type') type = args[++index] || '';
      else if (arg === '-maxdepth') maxDepth = Number(args[++index]);
    }
    const base = normalizePath(state.cwd, start);
    if (!state.files.has(base)) return { ok: false, error: `find: '${start}': No such file or directory` };
    const matcher = namePattern ? globToRegex(namePattern) : null;
    const results = [];
    for (const [path, node] of state.files) {
      if (path !== base && !path.startsWith(base === '/' ? '/' : `${base}/`)) continue;
      const relative = path === base ? '' : path.slice(base === '/' ? 1 : base.length + 1);
      const depth = relative ? relative.split('/').length : 0;
      if (depth > maxDepth) continue;
      const name = path.split('/').pop() || '';
      if (type && node.type !== (type === 'd' ? 'dir' : 'file')) continue;
      if (matcher && !matcher.test(name)) continue;
      let display;
      if (start === '.') display = path === base ? '.' : `./${relative}`;
      else if (start === './') display = path === base ? '.' : `./${relative}`;
      else if (start.startsWith('/')) display = path;
      else display = path === base ? start : `${start.replace(/\/$/, '')}/${relative}`;
      results.push(display);
    }
    results.sort();
    return { ok: true, output: results.join('\n') };
  }
  if (command === 'which') {
    const names = args.filter(arg => !arg.startsWith('-'));
    const found = [];
    for (const name of names) {
      if (name === 'git') found.push('/usr/bin/git');
    }
    return { ok: true, output: found.join('\n') };
  }
  if (command === 'chmod') {
    const mode = args.find(arg => !arg.startsWith('-'));
    const files = args.filter(arg => arg !== mode);
    if (!mode || !files.length) return { ok: false, error: 'chmod: missing operand' };
    const numeric = { '644': 'rw-r--r--', '755': 'rwxr-xr-x', '600': 'rw-------', '777': 'rwxrwxrwx' };
    for (const file of files) {
      const node = state.files.get(normalizePath(state.cwd, file));
      if (!node) return { ok: false, error: `chmod: cannot access '${file}': No such file or directory` };
      if (mode === '+x') node.mode = `${node.mode.slice(0, 2)}x${node.mode.slice(3, 5)}x${node.mode.slice(6, 8)}x`;
      else if (mode.startsWith('+')) {
        for (const bit of mode.slice(1)) {
          if (bit === 'r') node.mode = `${node.mode[0]}r${node.mode[2]}${node.mode[3]}r${node.mode[5]}${node.mode[6]}r${node.mode[8]}`;
          if (bit === 'w') node.mode = `${node.mode[0]}${node.mode[1]}w${node.mode[3]}${node.mode[4]}w${node.mode[6]}${node.mode[7]}w`;
          if (bit === 'x') node.mode = `${node.mode[0]}${node.mode[1]}x${node.mode[3]}${node.mode[4]}x${node.mode[6]}${node.mode[7]}x`;
        }
      } else if (numeric[mode]) node.mode = numeric[mode];
      else {
        for (const [number, text] of Object.entries(numeric)) if (mode === number) node.mode = text;
      }
    }
    return { ok: true, output: '' };
  }
  if (command === 'git') {
    return state.git.execute(args);
  }
  if (command.startsWith('./') || command.startsWith('/')) {
    const path = normalizePath(state.cwd, command);
    const node = state.files.get(path);
    if (!node || node.type !== 'file') return { ok: false, error: `bash: ${command}: No such file or directory` };
    if (String(node.mode)[2] !== 'x') return { ok: false, error: `bash: ${command}: Permission denied` };
    if (depth > 4) return { ok: false, error: 'bash: script nesting is too deep' };
    const nested = runShellScript(node.content, { depth: depth + 1, state });
    return nested.ok ? { ok: true, output: nested.output } : { ok: false, error: nested.error };
  }
  return { ok: false, error: `${command}: command not found` };
}

function runShellScript(source, options = {}) {
  const state = options.state || {
    cwd: HOME,
    files: createShellFiles(),
    git: createGitMachine({ lessonId: options.lessonId, fixtureId: options.fixtureId })
  };
  const depth = options.depth || 0;
  const lines = String(source ?? '').split(/\r?\n/);
  const steps = [];
  const outputParts = [];
  let firstError = '';
  for (let index = 0; index < lines.length; index += 1) {
    const lineNumber = index + 1;
    const rawLine = lines[index];
    const trimmed = rawLine.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    // A pasted `ls -l` transcript line is output, not a command. Keep it once
    // in the output so the permissions lesson renders cleanly.
    if (/^-[rwx-]{9}\s/.test(trimmed)) {
      if (!outputParts.some(part => part.split('\n').includes(trimmed))) outputParts.push(trimmed);
      continue;
    }
    const stages = parsePipeline(trimmed);
    let stdin = '';
    let lineOk = true;
    let lineError = '';
    let finalOutput = '';
    for (const stage of stages) {
      let stageInput = stdin;
      if (stage.redirectIn) {
        const node = state.files.get(normalizePath(state.cwd, stage.redirectIn));
        if (!node || node.type !== 'file') {
          lineOk = false;
          lineError = `bash: ${stage.redirectIn}: No such file or directory`;
          break;
        }
        stageInput = node.content;
      }
      const result = runShellCommand(stage.words, stageInput, { state, depth });
      if (!result.ok) {
        lineOk = false;
        lineError = result.error || 'The shell command failed.';
        break;
      }
      let stageOutput = result.output || '';
      if (stage.redirectOut) {
        const target = normalizePath(state.cwd, stage.redirectOut);
        const existing = stage.append ? (state.files.get(target)?.content || '') : '';
        const content = `${existing}${stageOutput}${stageOutput.endsWith('\n') ? '' : '\n'}`;
        const old = state.files.get(target);
        state.files.set(target, {
          type: 'file', content, mode: old?.mode || 'rw-r--r--', owner: old?.owner || 'learner',
          group: old?.group || 'staff', size: content.length, date: old?.date || 'Dec 19 10:00'
        });
        stageOutput = '';
      }
      stdin = stageOutput;
      finalOutput = stageOutput;
    }
    if (!lineOk) {
      if (!firstError) firstError = lineError;
      outputParts.push(lineError);
    } else {
      const combined = finalOutput;
      if (combined) outputParts.push(combined);
      steps.push({
        line: lineNumber,
        event: 'line',
        variables: [
          { name: 'Command', value: clip(trimmed) },
          { name: 'Output', value: clip(combined || '(no output)', 240) },
          { name: 'Directory', value: state.cwd }
        ]
      });
    }
  }
  return { ok: !firstError, error: firstError, output: outputParts.join('\n'), steps };
}

function runGitScript(source, options = {}) {
  const machine = createGitMachine({ lessonId: options.lessonId, fixtureId: options.fixtureId });
  const lines = String(source ?? '').split(/\r?\n/);
  const steps = [];
  const outputParts = [];
  let firstError = '';
  for (let index = 0; index < lines.length; index += 1) {
    const lineNumber = index + 1;
    const trimmed = lines[index].trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const tokens = tokenizeShell(trimmed).map(expandWord);
    const args = tokens[0] === 'git' ? tokens.slice(1) : tokens;
    const result = machine.execute(args);
    const output = result.output || '';
    if (!result.ok) {
      if (!firstError) firstError = result.error || 'The Git command failed.';
      outputParts.push(`Error: ${firstError}`);
      continue;
    }
    if (output) outputParts.push(output);
    steps.push({
      line: lineNumber,
      event: 'line',
      variables: [
        { name: 'Command', value: clip(trimmed) },
        { name: 'Output', value: clip(output || '(no output)', 240) },
        { name: 'Branch', value: machine.branch }
      ]
    });
  }
  return { ok: !firstError, error: firstError, output: outputParts.join('\n'), steps };
}

async function runSqlCode(source, options = {}) {
  const statements = splitSqlStatements(source);
  const setup = sqlSetupFor({
    lessonId: options.lessonId, fixtureId: options.fixtureId, code: source, sectionIndex: options.sectionIndex
  });
  let outcomes;
  if (typeof options.sqlFactory === 'function') {
    let engine = null;
    try {
      engine = await options.sqlFactory();
      outcomes = executeSqlStatements(engine.exec.bind(engine), setup, statements);
    } catch (error) {
      const message = String(error?.message || error || 'The SQL runtime could not start.');
      return { ok: false, error: message, output: `Error: ${message}`, steps: [], provider: 'native-sql' };
    } finally {
      try { engine?.close?.(); } catch {}
    }
  } else {
    const result = await runSqlScript(source, { setup, timeoutMs: options.sqlTimeoutMs || 5000 });
    if (!result.ok) {
      const error = result.error || 'The SQL script failed.';
      return { ok: false, error, output: `Error: ${error}`, steps: [], provider: 'native-sql' };
    }
    outcomes = result.outcomes.map((outcome, index) => ({
      ...outcome,
      statement: statements[index]?.sql || '',
      line: statements[index]?.line || 1
    }));
  }
  const summary = summarizeSqlOutcomes(outcomes, statements);
  const steps = sqlTraceSteps(summary);
  return { ok: summary.ok, error: summary.error, output: summary.output, steps, results: summary.results, provider: 'native-sql' };
}

async function runGoCode(source, options = {}) {
  const runner = typeof options.goRunner === 'function' ? options.goRunner : runProgram;
  const result = await runner('go', source, { signal: options.signal });
  const ok = result?.ok !== false;
  return {
    ok,
    output: String(result?.output ?? ''),
    error: ok ? '' : String(result?.error || result?.stderr || 'The Go program failed.'),
    stderr: String(result?.stderr || ''),
    diagnostics: result?.diagnostics,
    provider: result?.provider || 'go',
    steps: []
  };
}

/**
 * Run one Boot.dev code section natively.
 * @returns {Promise<{ok:boolean, output:string, error:string, provider:string, steps:object[]}>}
 */
export async function runNativeCode(language, source, options = {}) {
  const lang = language === 'shell' ? 'bash' : String(language || '');
  const code = String(source ?? '');
  if (lang === 'bash') {
    const result = runShellScript(code, options);
    return { ...result, provider: 'native-shell' };
  }
  if (lang === 'git') {
    const result = runGitScript(code, options);
    return { ...result, provider: 'native-git' };
  }
  if (lang === 'sql') return runSqlCode(code, options);
  if (lang === 'go') return runGoCode(code, options);
  return { ok: false, output: '', error: `No native runner for ${language}.`, provider: 'none', steps: [] };
}
