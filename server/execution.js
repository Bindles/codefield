// Local compiled-language execution.
//
// This is a convenience runner for the machine that is already serving
// Codefield. It is not a sandbox: code runs with the user's OS permissions.
// The API layer restricts it to loopback requests. When a toolchain is not
// installed, the browser falls back to the existing remote providers.
//
// Compiling is the slow part of a run, so successful builds are kept in a
// content-addressed cache: the key covers the language, the compiler identity,
// the flags and the source. A repeated program therefore skips the compiler
// entirely and only pays process startup. The cache lives on disk so it
// survives a server restart, and its size is bounded by an oldest-first prune.
//
// Keeping this contract server-side means the browser can stay static. The
// later Rust runner host can implement the same request/result and diagnostic
// shapes without changing the editor.

import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { mkdir, mkdtemp, readdir, rename, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { redactSensitiveText } from '../app/redact.js';

const PROJECT_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const CACHE_ROOT = process.env.CODEFIELD_EXECUTION_CACHE
  ? resolve(process.env.CODEFIELD_EXECUTION_CACHE)
  : join(PROJECT_ROOT, '.cache', 'execution');
const CACHE_MAX_BYTES = 256 * 1024 * 1024;
const CACHE_MAX_ENTRIES = 400;
const CACHE_PRUNE_INTERVAL = 60_000;
const STAGING_PREFIX = 'build-';

const EXE = process.platform === 'win32' ? '.exe' : '';
const OUTPUT_NAME = 'program' + EXE;
const MAX_SOURCE = 200_000;
const MAX_OUTPUT = 200_000;
const COMPILE_TIMEOUT = 20_000;
const RUN_TIMEOUT = 10_000;
const DIAGNOSTIC_LIMIT = 50;
const CAPABILITY_TTL = 60_000;
const VERSION_TTL = 60_000;

export const LOCAL_LANGUAGES = Object.freeze(['rust', 'c', 'cpp', 'go']);

const PROVIDERS = Object.freeze({
  rust: {
    label: 'Rust',
    tool: 'rustc',
    versionArgs: ['--version'],
    source: 'main.rs',
    compile: (source, output) => ['--edition=2021', '--color=never', '-o', output, source]
  },
  c: {
    label: 'C',
    tool: 'gcc',
    versionArgs: ['--version'],
    source: 'main.c',
    compile: (source, output) => ['-std=c17', '-fdiagnostics-color=never', '-o', output, source]
  },
  cpp: {
    label: 'C++',
    tool: 'g++',
    versionArgs: ['--version'],
    source: 'main.cpp',
    compile: (source, output) => ['-std=c++20', '-fdiagnostics-color=never', '-o', output, source]
  },
  go: {
    label: 'Go',
    tool: 'go',
    versionArgs: ['version'],
    source: 'main.go',
    compile: (source, output) => ['build', '-o', output, source]
  }
});

// Programs used only by `warmExecution`. They are compiled through the normal
// cache path so the first real run of a program does not pay toolchain warm-up.
const WARM_SOURCES = Object.freeze({
  rust: 'fn main() {\n    println!("Codefield local compiler ready.");\n}\n',
  c: '#include <stdio.h>\nint main(void) {\n    puts("Codefield local compiler ready.");\n    return 0;\n}\n',
  cpp: '#include <iostream>\nint main() {\n    std::cout << "Codefield local compiler ready.\\n";\n    return 0;\n}\n',
  go: 'package main\n\nimport "fmt"\n\nfunc main() {\n\tfmt.Println("Codefield local compiler ready.")\n}\n'
});

const versionCache = new Map();
const versionBuilds = new Map();
const builds = new Map();
let capabilitiesCache = null;
let lastPrune = 0;

function requestError(message, status = 400) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function escapeRegExp(text) {
  return String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function rootPattern(root) {
  return String(root).split(/[\\/]+/).filter(Boolean).map(escapeRegExp).join('[\\\\/]+');
}

/**
 * Remove local filesystem paths from compiler or program output before it
 * leaves the server. Cache and temp directories become <local> / <work> /
 * <tmp>; home directories, emails and credentials are masked by the shared
 * redactor. Relative names such as `main.rs:3:5` stay readable.
 */
export function scrubExecutionText(value) {
  let text = String(value ?? '');
  if (!text) return text;
  for (const [root, label] of [[CACHE_ROOT, '<local>'], [tmpdir(), '<tmp>']]) {
    if (!root) continue;
    const pattern = rootPattern(root);
    if (!pattern) continue;
    text = text.replace(new RegExp(pattern + '[\\\\/]+build-[A-Za-z0-9_-]+', 'gi'), '<work>');
    text = text.replace(new RegExp(pattern + '[\\\\/]+codefield-exec-[A-Za-z0-9_-]+', 'gi'), '<tmp>');
    text = text.replace(new RegExp(pattern, 'gi'), label);
  }
  return redactSensitiveText(text);
}

function compilerEnv() {
  const env = {};
  const path = process.env.PATH || process.env.Path;
  if (path) env.PATH = path;
  // On Windows, another application's DLL directory can precede MinGW.
  // gcc itself starts, but cc1plus or the resulting program can exit silently
  // after loading an incompatible DLL. Put the installed runtime beside its
  // compiler first for both compilation and execution.
  if (process.platform === 'win32' && path) {
    const mingw = path.split(';').find(directory => existsSync(join(directory, 'g++.exe')) && existsSync(join(directory, 'libstdc++-6.dll')));
    if (mingw) env.PATH = mingw + ';' + path;
  }
  for (const key of [
    'SystemRoot', 'SYSTEMROOT', 'windir', 'TEMP', 'TMP', 'TMPDIR',
    'HOME', 'USERPROFILE', 'LOCALAPPDATA', 'APPDATA',
    'GOCACHE', 'GOMODCACHE', 'GOROOT', 'GOPATH',
    'RUSTUP_HOME', 'CARGO_HOME', 'LANG', 'LC_ALL', 'TZ'
  ]) {
    if (process.env[key]) env[key] = process.env[key];
  }
  return env;
}

function trimOutput(current, text, limitedKey, state) {
  if (current.length + text.length <= MAX_OUTPUT) return current + text;
  state[limitedKey] = true;
  return current + text.slice(0, Math.max(0, MAX_OUTPUT - current.length));
}

/**
 * Run one compiler or program. stdout/stderr are bounded; a timeout kills the
 * child and resolves with a normal result instead of throwing.
 */
function runProcess(command, args, { cwd, timeout = 10_000, stdin = '' } = {}) {
  return new Promise(resolve => {
    const state = {
      stdout: '',
      stderr: '',
      outputLimited: false,
      errorLimited: false,
      timedOut: false,
      spawnError: null,
      settled: false
    };
    let child;
    let timer = 0;
    let forceTimer = 0;

    const finish = (code, signal) => {
      if (state.settled) return;
      state.settled = true;
      clearTimeout(timer);
      clearTimeout(forceTimer);
      const error = state.spawnError?.message
        || (state.timedOut ? `Timed out after ${(timeout / 1000).toFixed(timeout % 1000 ? 1 : 0)}s.` : '');
      resolve({
        ok: !state.timedOut && !state.spawnError && code === 0,
        code,
        signal,
        errorCode: state.spawnError?.code || '',
        stdout: state.stdout,
        stderr: state.stderr,
        outputLimited: state.outputLimited,
        errorLimited: state.errorLimited,
        timedOut: state.timedOut,
        error
      });
    };

    try {
      child = spawn(command, args, {
        cwd,
        env: compilerEnv(),
        windowsHide: true,
        stdio: ['pipe', 'pipe', 'pipe']
      });
    } catch (error) {
      state.spawnError = error;
      finish(null, null);
      return;
    }

    const collect = (key, limitedKey, chunk) => {
      if (state.settled) return;
      state[key] = trimOutput(state[key], chunk.toString('utf8'), limitedKey, state);
      if (state[limitedKey]) {
        state.timedOut = false;
        child.kill('SIGKILL');
      }
    };

    child.stdout.on('data', chunk => collect('stdout', 'outputLimited', chunk));
    child.stderr.on('data', chunk => collect('stderr', 'errorLimited', chunk));
    child.on('error', error => {
      state.spawnError = error;
      finish(null, null);
    });
    child.on('close', (code, signal) => finish(code, signal));
    child.stdin.on('error', () => {});
    child.stdin.end(String(stdin ?? ''));

    timer = setTimeout(() => {
      state.timedOut = true;
      child.kill('SIGKILL');
      forceTimer = setTimeout(() => finish(null, 'SIGKILL'), 1000);
    }, timeout);
  });
}

function firstLine(value) {
  return String(value || '').split(/\r?\n/).find(Boolean)?.trim() || '';
}

/**
 * Run a compiled program and emit each complete stdout/stderr line as it
 * arrives. The parent process still enforces the same output and time limits
 * as runProcess; a client abort kills the child and resolves with a normal
 * result so the caller can close the stream cleanly.
 */
function runProcessStream(command, args, { cwd, timeout = 10_000, stdin = '', signal, onLine } = {}) {
  return new Promise(resolve => {
    const state = {
      stdout: '',
      stderr: '',
      outputLimited: false,
      errorLimited: false,
      timedOut: false,
      aborted: false,
      spawnError: null,
      settled: false
    };
    const buffers = {stdout: '', stderr: ''};
    const lineCounts = {stdout: 0, stderr: 0};
    let child;
    let timer = 0;
    let forceTimer = 0;

    const emitLine = (stream, line) => {
      if (typeof onLine !== 'function') return;
      lineCounts[stream] += 1;
      try {
        onLine({stream, line: lineCounts[stream], text: scrubExecutionText(line)});
      } catch {}
    };

    const flush = stream => {
      const rest = buffers[stream];
      buffers[stream] = '';
      if (rest) emitLine(stream, rest.replace(/\r$/, ''));
    };

    const finish = (code, signalName) => {
      if (state.settled) return;
      state.settled = true;
      clearTimeout(timer);
      clearTimeout(forceTimer);
      signal?.removeEventListener?.('abort', onAbort);
      flush('stdout');
      flush('stderr');
      const error = state.spawnError?.message
        || (state.aborted ? 'Cancelled.' : '')
        || (state.timedOut ? `Timed out after ${(timeout / 1000).toFixed(timeout % 1000 ? 1 : 0)}s.` : '');
      resolve({
        ok: !state.timedOut && !state.aborted && !state.spawnError && code === 0,
        code,
        signal: signalName,
        errorCode: state.spawnError?.code || '',
        stdout: state.stdout,
        stderr: state.stderr,
        outputLimited: state.outputLimited,
        errorLimited: state.errorLimited,
        timedOut: state.timedOut,
        aborted: state.aborted,
        error
      });
    };

    function onAbort() {
      if (state.settled) return;
      state.aborted = true;
      try { child?.kill('SIGKILL'); } catch {}
      forceTimer = setTimeout(() => finish(null, 'SIGKILL'), 1000);
    }

    try {
      child = spawn(command, args, {
        cwd,
        env: compilerEnv(),
        windowsHide: true,
        stdio: ['pipe', 'pipe', 'pipe']
      });
    } catch (error) {
      state.spawnError = error;
      finish(null, null);
      return;
    }

    const collect = (stream, limitedKey, chunk) => {
      if (state.settled) return;
      const text = chunk.toString('utf8');
      state[stream] = trimOutput(state[stream], text, limitedKey, state);
      buffers[stream] += text;
      let newline = buffers[stream].indexOf('\n');
      while (newline >= 0) {
        const line = buffers[stream].slice(0, newline).replace(/\r$/, '');
        buffers[stream] = buffers[stream].slice(newline + 1);
        emitLine(stream, line);
        newline = buffers[stream].indexOf('\n');
      }
      if (state[limitedKey]) {
        state.timedOut = false;
        try { child.kill('SIGKILL'); } catch {}
      }
    };

    child.stdout.on('data', chunk => collect('stdout', 'outputLimited', chunk));
    child.stderr.on('data', chunk => collect('stderr', 'errorLimited', chunk));
    child.on('error', error => {
      state.spawnError = error;
      finish(null, null);
    });
    child.on('close', (code, signalName) => finish(code, signalName));
    child.stdin.on('error', () => {});
    child.stdin.end(String(stdin ?? ''));

    if (signal?.aborted) {
      onAbort();
      return;
    }
    signal?.addEventListener?.('abort', onAbort, {once: true});
    timer = setTimeout(() => {
      state.timedOut = true;
      try { child.kill('SIGKILL'); } catch {}
      forceTimer = setTimeout(() => finish(null, 'SIGKILL'), 1000);
    }, timeout);
  });
}

function failedCompile(message) {
  return {
    ok: false,
    code: null,
    signal: null,
    errorCode: '',
    stdout: '',
    stderr: String(message || 'Compilation could not start.'),
    outputLimited: false,
    errorLimited: false,
    timedOut: false,
    error: String(message || 'Compilation could not start.')
  };
}

function diagnostic(severity, message, file = '', line = null, column = null, help = '') {
  return {
    severity: severity === 'fatal error' ? 'error' : severity,
    message: String(message || '').trim(),
    file: file ? String(file).trim() : '',
    line: Number.isInteger(line) ? line : null,
    column: Number.isInteger(column) ? column : null,
    help: String(help || '').trim()
  };
}

/**
 * Normalise the human-readable compiler text into a small structured list.
 * The original stderr is always returned too, so a suggestion is never lost
 * because this parser did not understand a diagnostic.
 */
export function parseDiagnostics(language, stderr = '') {
  const lines = String(stderr || '').split(/\r?\n/);
  const found = [];
  if (language === 'rust') {
    for (let index = 0; index < lines.length && found.length < DIAGNOSTIC_LIMIT; index += 1) {
      const header = lines[index].match(/^(error|warning)(?:\[[^\]]+\])?:\s*(.+)$/);
      if (!header || /^aborting due to/i.test(header[2])) continue;
      let file = '';
      let line = null;
      let column = null;
      let help = '';
      for (let look = index + 1; look < Math.min(index + 12, lines.length); look += 1) {
        const location = lines[look].match(/^\s*-->\s+(.+?):(\d+):(\d+)\s*$/);
        if (location) {
          file = location[1];
          line = Number(location[2]);
          column = Number(location[3]);
          continue;
        }
        const hint = lines[look].match(/^\s*(?:= )?(?:help|note):\s*(.+)$/);
        if (hint) help = [help, hint[1]].filter(Boolean).join(' ');
        if (/^\s*$/.test(lines[look]) && (file || help)) break;
      }
      found.push(diagnostic(header[1], header[2], file, line, column, help));
    }
    return found;
  }

  if (language === 'c' || language === 'cpp') {
    const pattern = /^(.*?):(\d+):(\d+):\s*(fatal error|error|warning|note):\s*(.+)$/;
    for (const text of lines) {
      const match = text.match(pattern);
      if (!match) continue;
      found.push(diagnostic(match[4], match[5], match[1], Number(match[2]), Number(match[3])));
      if (found.length >= DIAGNOSTIC_LIMIT) break;
    }
    return found;
  }

  if (language === 'go') {
    const pattern = /^(.*?\.go):(\d+):(\d+):\s*(.+)$/;
    for (const text of lines) {
      const match = text.match(pattern);
      if (!match) continue;
      found.push(diagnostic('error', match[4], match[1], Number(match[2]), Number(match[3])));
      if (found.length >= DIAGNOSTIC_LIMIT) break;
    }
    return found;
  }

  return found;
}

function response({ language, provider, phase, compile, run, started, cached = false, compileMs = 0 }) {
  const stdout = scrubExecutionText(phase === 'compile' ? compile.stdout : run.stdout);
  const stderr = scrubExecutionText(phase === 'compile' ? compile.stderr : run.stderr);
  const limitedOutput = phase === 'compile' ? compile.outputLimited : run.outputLimited;
  const limitedError = phase === 'compile' ? compile.errorLimited : run.errorLimited;
  return {
    ok: phase === 'run' && run.ok,
    provider: 'local',
    language,
    tool: provider.tool,
    phase,
    exitCode: phase === 'run' ? run.code : null,
    output: stdout,
    stderr,
    error: phase === 'compile'
      ? (compile.timedOut ? 'Compilation timed out.' : 'Compilation failed.')
      : run.ok ? '' : (run.timedOut ? 'Execution timed out.' : `Program exited with code ${run.code ?? 'unknown'}.`),
    diagnostics: parseDiagnostics(language, stderr).map(item => ({
      ...item,
      message: scrubExecutionText(item.message),
      file: scrubExecutionText(item.file),
      help: scrubExecutionText(item.help)
    })),
    outputLimited: Boolean(limitedOutput),
    errorLimited: Boolean(limitedError),
    cached: Boolean(cached),
    compileMs: Number.isFinite(compileMs) ? compileMs : 0,
    durationMs: Date.now() - started
  };
}

function unavailable({ language, provider, started }) {
  return {
    ok: false,
    unavailable: true,
    provider: 'local',
    language,
    tool: provider.tool,
    phase: 'compile',
    error: `${provider.tool} is not installed on this computer.`,
    output: '',
    stderr: '',
    diagnostics: [],
    outputLimited: false,
    errorLimited: false,
    cached: false,
    compileMs: 0,
    durationMs: Date.now() - started
  };
}

/**
 * The compiler identity is part of the cache key, so upgrading a toolchain
 * cannot serve a stale binary. The probe is cached briefly and shared with the
 * capabilities route, which already runs the same command.
 */
async function toolVersion(language, provider) {
  const cached = versionCache.get(language);
  if (cached && Date.now() - cached.at < VERSION_TTL) return cached.value;
  const pending = versionBuilds.get(language);
  if (pending) return pending;
  const promise = (async () => {
    const probed = await runProcess(provider.tool, provider.versionArgs, { timeout: 2500 });
    const value = probed.errorCode === 'ENOENT' || probed.timedOut
      ? ''
      : (firstLine(probed.stdout || probed.stderr) || 'available');
    versionCache.set(language, { value, at: Date.now() });
    return value;
  })().finally(() => versionBuilds.delete(language));
  versionBuilds.set(language, promise);
  return promise;
}

function cacheKey(language, provider, version, code) {
  return createHash('sha256')
    .update(language).update('\0')
    .update(version || 'unknown').update('\0')
    .update(process.platform).update('\0')
    .update(provider.compile(provider.source, OUTPUT_NAME).join('\0')).update('\0')
    .update(code)
    .digest('hex')
    .slice(0, 40);
}

async function cacheFiles() {
  let names = [];
  try {
    names = await readdir(CACHE_ROOT);
  } catch {
    return [];
  }
  const files = [];
  for (const name of names) {
    if (name.startsWith(STAGING_PREFIX)) continue;
    const filePath = join(CACHE_ROOT, name);
    const info = await stat(filePath).catch(() => null);
    if (!info?.isFile() || info.size <= 0) continue;
    files.push({ path: filePath, size: info.size, mtimeMs: info.mtimeMs });
  }
  return files;
}

export async function executionCacheStats() {
  const files = await cacheFiles();
  return {
    entries: files.length,
    bytes: files.reduce((sum, file) => sum + file.size, 0),
    path: CACHE_ROOT,
    limitBytes: CACHE_MAX_BYTES,
    limitEntries: CACHE_MAX_ENTRIES
  };
}

/**
 * Oldest-first trim so the cache cannot grow without bound. `all` empties it;
 * the test hook lowers the limits without writing hundreds of megabytes.
 */
export async function pruneExecutionCache({ all = false, maxBytes = CACHE_MAX_BYTES, maxEntries = CACHE_MAX_ENTRIES } = {}) {
  const files = await cacheFiles();
  let bytes = files.reduce((sum, file) => sum + file.size, 0);
  if (!all && bytes <= maxBytes && files.length <= maxEntries) {
    return { removed: 0, bytes, entries: files.length };
  }
  const targetBytes = all ? 0 : maxBytes;
  const targetEntries = all ? 0 : maxEntries;
  files.sort((left, right) => left.mtimeMs - right.mtimeMs);
  let removed = 0;
  while (files.length && (bytes > targetBytes || files.length > targetEntries)) {
    const oldest = files.shift();
    await rm(oldest.path, { force: true }).catch(() => {});
    bytes -= oldest.size;
    removed += 1;
  }
  if (all) {
    let names = [];
    try { names = await readdir(CACHE_ROOT); } catch { names = []; }
    for (const name of names) {
      if (!name.startsWith(STAGING_PREFIX)) continue;
      await rm(join(CACHE_ROOT, name), { recursive: true, force: true }).catch(() => {});
    }
  }
  return { removed, bytes, entries: files.length };
}

function schedulePrune() {
  if (Date.now() - lastPrune < CACHE_PRUNE_INTERVAL) return;
  lastPrune = Date.now();
  pruneExecutionCache().catch(() => {});
}

/**
 * Compile once per source, then reuse the executable. Concurrent requests for
 * the same key share one compiler run instead of racing.
 */
async function buildCached(language, provider, key, code, compileTimeout = COMPILE_TIMEOUT) {
  const target = join(CACHE_ROOT, `${language}-${key}${EXE}`);
  try {
    const existing = await stat(target);
    if (existing.isFile() && existing.size > 0) {
      return { path: target, cached: true, compileMs: 0, compile: null };
    }
  } catch {}
  const inFlight = builds.get(target);
  if (inFlight) return inFlight;

  const pending = (async () => {
    await mkdir(CACHE_ROOT, { recursive: true, mode: 0o700 });
    const staging = await mkdtemp(join(CACHE_ROOT, STAGING_PREFIX));
    const started = Date.now();
    let compile;
    try {
      await writeFile(join(staging, provider.source), code, 'utf8');
      compile = await runProcess(provider.tool, provider.compile(provider.source, OUTPUT_NAME), {
        cwd: staging,
        timeout: compileTimeout
      });
    } catch (error) {
      compile = failedCompile(error?.message);
    }
    const compileMs = Date.now() - started;
    const cleanup = () => rm(staging, { recursive: true, force: true, maxRetries: 3, retryDelay: 50 }).catch(() => {});
    if (!compile.ok) {
      await cleanup();
      return { path: '', cached: false, compileMs, compile };
    }
    try {
      await rename(join(staging, OUTPUT_NAME), target);
      await cleanup();
      schedulePrune();
      return { path: target, cached: false, compileMs, compile };
    } catch {
      // Another server may hold the cache entry. Run this build from its
      // staging directory and let runLocal remove it afterwards.
      return { path: join(staging, OUTPUT_NAME), cached: false, compileMs, compile, staging };
    }
  })();

  builds.set(target, pending);
  try {
    return await pending;
  } finally {
    builds.delete(target);
  }
}

export async function executionCapabilities() {
  if (capabilitiesCache && Date.now() - capabilitiesCache.at < CAPABILITY_TTL) {
    return capabilitiesCache.value;
  }
  const providers = await Promise.all(Object.entries(PROVIDERS).map(async ([language, provider]) => {
    const probed = await runProcess(provider.tool, provider.versionArgs, { timeout: 2500 });
    if (probed.errorCode === 'ENOENT' || probed.timedOut) return null;
    const version = firstLine(probed.stdout || probed.stderr) || 'available';
    versionCache.set(language, { value: version, at: Date.now() });
    return {
      language,
      label: provider.label,
      tool: provider.tool,
      version
    };
  }));
  const value = {
    providers: providers.filter(Boolean),
    provider: 'local',
    sandbox: false
  };
  capabilitiesCache = { at: Date.now(), value };
  return value;
}

export async function runLocal({ language, code } = {}) {
  const provider = PROVIDERS[language];
  if (!provider) throw requestError(`Local execution is not available for ${String(language || 'this language')}.`, 400);
  if (typeof code !== 'string' || !code.trim()) throw requestError('The program is empty.', 400);
  if (Buffer.byteLength(code, 'utf8') > MAX_SOURCE) throw requestError(`Programs are limited to ${MAX_SOURCE.toLocaleString('en-US')} bytes.`, 413);
  if (code.includes('\0')) throw requestError('The program contains a null byte.', 400);

  const started = Date.now();
  const version = await toolVersion(language, provider);
  const key = cacheKey(language, provider, version, code);
  let built = await buildCached(language, provider, key, code);
  if (built.compile?.errorCode === 'ENOENT') return unavailable({ language, provider, started });
  if (!built.path) {
    return response({ language, provider, phase: 'compile', compile: built.compile, run: null, started, cached: false, compileMs: built.compileMs });
  }

  const directory = await mkdtemp(join(tmpdir(), 'codefield-exec-'));
  try {
    let run = await runProcess(built.path, [], { cwd: directory, timeout: RUN_TIMEOUT });
    if (run.errorCode === 'ENOENT' && built.cached) {
      // The cached executable disappeared between the cache check and the run.
      await rm(built.path, { force: true }).catch(() => {});
      built = await buildCached(language, provider, key, code);
      if (!built.path) {
        return response({ language, provider, phase: 'compile', compile: built.compile, run: null, started, cached: false, compileMs: built.compileMs });
      }
      run = await runProcess(built.path, [], { cwd: directory, timeout: RUN_TIMEOUT });
    }
    return response({
      language,
      provider,
      phase: 'run',
      compile: null,
      run,
      started,
      cached: built.cached,
      compileMs: built.compileMs
    });
  } finally {
    if (built.staging) await rm(built.staging, { recursive: true, force: true }).catch(() => {});
    await rm(directory, { recursive: true, force: true, maxRetries: 3, retryDelay: 50 }).catch(() => {});
  }
}

/**
 * Build the warm entries for every installed toolchain, one at a time so a
 * server start never competes with itself for CPU. This does not compile the
 * user's programs: it loads the compiler, fills the cache with a known program
 * and leaves the OS file cache warm. Set CODEFIELD_WARM_EXECUTION=0 to skip it.
 */
/**
 * Stream a local compile and run as Server-Sent Event objects. Go and Rust
 * callers get compile.started, compile.finished, trace.diff lines while the
 * program runs, run.finished and done. The returned summary mirrors the
 * non-streaming run shape so callers can log or test the same fields.
 */
export async function runLocalStream({
  language,
  code,
  onEvent,
  signal,
  compileTimeout = COMPILE_TIMEOUT,
  runTimeout = RUN_TIMEOUT
} = {}) {
  const provider = PROVIDERS[language];
  if (!provider) throw requestError(`Local execution is not available for ${String(language || 'this language')}.`, 400);
  if (typeof code !== 'string' || !code.trim()) throw requestError('The program is empty.', 400);
  if (Buffer.byteLength(code, 'utf8') > MAX_SOURCE) throw requestError(`Programs are limited to ${MAX_SOURCE.toLocaleString('en-US')} bytes.`, 413);
  if (code.includes('\0')) throw requestError('The program contains a null byte.', 400);

  const emit = event => {
    if (typeof onEvent !== 'function') return;
    try { onEvent(event); } catch {}
  };
  const started = Date.now();
  const summary = {
    ok: false,
    language,
    compileMs: 0,
    cached: false,
    runMs: 0,
    exitCode: null,
    outputLimited: false,
    timedOut: false,
    aborted: false
  };
  const diagnosticsFor = stderr => parseDiagnostics(language, scrubExecutionText(stderr)).map(item => ({
    ...item,
    message: scrubExecutionText(item.message),
    file: scrubExecutionText(item.file),
    help: scrubExecutionText(item.help)
  }));
  const failCompile = (error, diagnostics = []) => {
    summary.compileMs = Date.now() - started;
    emit({
      type: 'compile.finished',
      language,
      ok: false,
      compileMs: summary.compileMs,
      cached: false,
      diagnostics,
      error: error || 'Compilation failed.',
      at: Date.now()
    });
    emit({type: 'done', ok: false, at: Date.now()});
    return summary;
  };

  emit({type: 'compile.started', language, at: Date.now()});
  if (signal?.aborted) {
    summary.aborted = true;
    return failCompile('Cancelled.');
  }

  const version = await toolVersion(language, provider);
  if (!version) {
    return failCompile(`${provider.tool} is not installed on this computer.`);
  }

  const key = cacheKey(language, provider, version, code);
  let built = await buildCached(language, provider, key, code, compileTimeout);
  if (built.compile?.errorCode === 'ENOENT') {
    return failCompile(`${provider.tool} is not installed on this computer.`);
  }
  if (!built.path) {
    const raw = built.compile?.stderr || built.compile?.error || '';
    const error = built.compile?.timedOut ? 'Compilation timed out.' : 'Compilation failed.';
    summary.compileMs = built.compileMs;
    emit({
      type: 'compile.finished',
      language,
      ok: false,
      compileMs: built.compileMs,
      cached: false,
      diagnostics: diagnosticsFor(raw),
      error,
      at: Date.now()
    });
    emit({type: 'done', ok: false, at: Date.now()});
    return summary;
  }

  summary.compileMs = built.compileMs;
  summary.cached = Boolean(built.cached);
  emit({
    type: 'compile.finished',
    language,
    ok: true,
    compileMs: built.compileMs,
    cached: Boolean(built.cached),
    diagnostics: [],
    at: Date.now()
  });

  const directory = await mkdtemp(join(tmpdir(), 'codefield-exec-'));
  try {
    const runStarted = Date.now();
    const runOnce = () => runProcessStream(built.path, [], {
      cwd: directory,
      timeout: runTimeout,
      signal,
      onLine: ({stream, line, text}) => emit({
        type: 'trace.diff',
        language,
        stream,
        line,
        text,
        at: Date.now()
      })
    });
    let run = await runOnce();
    if (run.errorCode === 'ENOENT' && built.cached) {
      await rm(built.path, {force: true}).catch(() => {});
      built = await buildCached(language, provider, key, code, compileTimeout);
      if (!built.path) {
        const raw = built.compile?.stderr || built.compile?.error || '';
        const error = built.compile?.timedOut ? 'Compilation timed out.' : 'Compilation failed.';
        emit({
          type: 'compile.finished',
          language,
          ok: false,
          compileMs: built.compileMs,
          cached: false,
          diagnostics: diagnosticsFor(raw),
          error,
          at: Date.now()
        });
        emit({type: 'done', ok: false, at: Date.now()});
        return summary;
      }
      run = await runOnce();
    }
    summary.ok = run.ok;
    summary.exitCode = run.code ?? null;
    summary.timedOut = run.timedOut;
    summary.aborted = run.aborted;
    summary.outputLimited = run.outputLimited;
    summary.runMs = Date.now() - runStarted;
    emit({
      type: 'run.finished',
      language,
      ok: run.ok,
      exitCode: run.code ?? null,
      timedOut: run.timedOut,
      aborted: run.aborted,
      durationMs: summary.runMs,
      outputLimited: run.outputLimited,
      error: run.error || '',
      at: Date.now()
    });
    emit({type: 'done', ok: run.ok, aborted: run.aborted, at: Date.now()});
    return summary;
  } finally {
    if (built.staging) await rm(built.staging, {recursive: true, force: true}).catch(() => {});
    await rm(directory, {recursive: true, force: true, maxRetries: 3, retryDelay: 50}).catch(() => {});
  }
}

export async function warmExecution() {
  const skipped = { skipped: true, providers: 0, warmed: [], durationMs: 0 };
  if (process.env.CODEFIELD_WARM_EXECUTION === '0') return skipped;
  const started = Date.now();
  const capabilities = await executionCapabilities();
  const warmed = [];
  for (const entry of capabilities.providers) {
    const language = entry.language;
    const provider = PROVIDERS[language];
    const code = WARM_SOURCES[language];
    if (!provider || !code) continue;
    const version = await toolVersion(language, provider);
    const key = cacheKey(language, provider, version, code);
    const built = await buildCached(language, provider, key, code);
    if (built.staging) await rm(built.staging, { recursive: true, force: true }).catch(() => {});
    warmed.push({
      language,
      ok: Boolean(built.path),
      cached: Boolean(built.cached),
      compileMs: built.compileMs,
      error: built.path ? '' : scrubExecutionText(String(built.compile?.error || built.compile?.stderr || '')).slice(0, 200)
    });
  }
  return { skipped: false, providers: warmed.length, warmed, durationMs: Date.now() - started };
}
