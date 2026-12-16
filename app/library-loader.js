// The Learning Library drawer is optional until the learner asks for it.
// Bind its trigger and shortcut here without importing the full method
// catalogue (and JavaScript inference) at page boot.
let installed = false;

export function initLibraryLazy(options = {}) {
  if (installed) return null;
  if (document.querySelector('#library')) return null;
  installed = true;

  const button = document.querySelector('#library-toggle');
  let loading = null;
  let controller = null;
  let cleaned = false;

  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    button?.removeEventListener('click', onClick);
    document.removeEventListener('keydown', onKeyDown);
  };

  const ensureLoaded = () => {
    if (controller) return Promise.resolve(controller);
    if (!loading) {
      loading = import('./library.js').then(({ initLibrary }) => {
        cleanup();
        controller = initLibrary(options);
        return controller;
      }).catch(error => {
        loading = null;
        throw error;
      });
    }
    return loading;
  };

  const openFromGesture = () => {
    ensureLoaded().then(result => {
      if (result && !result.isOpen()) result.open();
    }).catch(() => {});
  };

  function onClick() {
    openFromGesture();
  }

  function onKeyDown(event) {
    if ((event.ctrlKey || event.metaKey) && event.shiftKey && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      openFromGesture();
    }
  }

  button?.addEventListener('click', onClick);
  document.addEventListener('keydown', onKeyDown);

  // Warm the chunk when the trigger is about to be used, not on every page load.
  const warm = () => {
    if (!loading && !controller) import('./library.js').catch(() => {});
  };
  button?.addEventListener('pointerenter', warm, { once: true });
  button?.addEventListener('focus', warm, { once: true });

  return null;
}
