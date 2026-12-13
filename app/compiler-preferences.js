// Compiler failures show their exact diagnostic by default. Runtime failures
// stay compact until the learner opts in to the full text here.
const KEY = 'codefield.compiler.plainAll';

export function plainCompilerMessages() {
  try {
    return localStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
}

export function setPlainCompilerMessages(enabled) {
  try {
    localStorage.setItem(KEY, enabled ? '1' : '0');
  } catch {}
}

