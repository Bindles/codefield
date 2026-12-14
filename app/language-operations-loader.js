// The Playground starts in Ruby or JavaScript. Go, Elixir and C operations
// are only needed when one of those languages is selected or a method is
// inspected. Load them on that intent, and retry a failed chunk request.
let operationsPromise = null;

export function loadLanguageOperations() {
  if (!operationsPromise) {
    operationsPromise = import('./language-operations.js').catch(error => {
      operationsPromise = null;
      throw error;
    });
  }
  return operationsPromise;
}
