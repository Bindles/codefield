// The reference reader is optional and only opens on intent. One loader keeps
// both Playground mounts from fetching or retrying it separately.
let docReaderPromise = null;

export function loadDocReader() {
  if (!docReaderPromise) {
    docReaderPromise = import('./doc-reader.js').catch(error => {
      docReaderPromise = null;
      throw error;
    });
  }
  return docReaderPromise;
}

export function openDocReader(options) {
  loadDocReader()
    .then(module => module.openDocReader(options))
    .catch(() => {});
}
