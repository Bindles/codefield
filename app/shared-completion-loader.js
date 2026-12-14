// Completion catalogues are only needed after the learner asks for methods.
// Keep the 85 KiB catalogue graph out of the editor's first paint.
let completionPromise = null;

export function loadCompletion() {
  if (!completionPromise) {
    completionPromise = import('./shared-completion.js').catch(error => {
      completionPromise = null;
      throw error;
    });
  }
  return completionPromise;
}

export async function completeWithRuntimeLazy(...args) {
  const module = await loadCompletion();
  return module.completeWithRuntime(...args);
}
