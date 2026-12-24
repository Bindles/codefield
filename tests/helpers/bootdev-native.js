import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import initSqlJs from 'sql.js';

const SQL = await initSqlJs();

export function pythonCommand() {
  const candidates = process.platform === 'win32' ? ['python', 'py', 'python3'] : ['python3', 'python'];
  for (const candidate of candidates) {
    const probe = spawnSync(candidate, ['--version'], { encoding: 'utf8' });
    if (!probe.error && probe.status === 0) return candidate;
  }
  return '';
}

export function goCommand() {
  const probe = spawnSync('go', ['version'], { encoding: 'utf8' });
  return !probe.error && probe.status === 0 ? 'go' : '';
}

export function sqlFactory() {
  const db = new SQL.Database();
  return {
    exec: sql => db.exec(sql),
    close: () => db.close()
  };
}

export function runPythonCli(code, python = pythonCommand()) {
  if (!python) return { ok: false, output: '', error: 'no Python runtime found', stderr: '', provider: 'python-cli' };
  const result = spawnSync(python, ['-'], {
    input: String(code ?? ''),
    encoding: 'utf8',
    timeout: 30000,
    env: { ...process.env, PYTHONIOENCODING: 'utf-8' }
  });
  const stderr = result.stderr || '';
  return {
    ok: result.status === 0,
    output: result.stdout || '',
    error: result.status === 0 ? '' : (stderr || result.error?.message || 'The Python program failed.'),
    stderr,
    provider: 'python-cli'
  };
}

export function runGoCli(code, go = goCommand()) {
  if (!go) return { ok: false, output: '', error: 'no Go runtime found', stderr: '', provider: 'go-cli' };
  const dir = mkdtempSync(join(tmpdir(), 'cf-go-test-'));
  try {
    const file = join(dir, 'main.go');
    writeFileSync(file, String(code ?? ''));
    const result = spawnSync(go, ['run', file], { encoding: 'utf8', timeout: 60000 });
    const stderr = result.stderr || '';
    return {
      ok: result.status === 0,
      output: result.stdout || '',
      error: result.status === 0 ? '' : (stderr || result.error?.message || 'The Go program failed.'),
      stderr,
      provider: 'go-cli'
    };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

export function createExecute({ python = pythonCommand(), go = goCommand() } = {}) {
  return async (language, code) => {
    if (language === 'python') return runPythonCli(code, python);
    if (language === 'go') return runGoCli(code, go);
    throw new Error(`No injected test runtime for ${language}.`);
  };
}
