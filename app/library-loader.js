// The Learning Library drawer is optional until the learner asks for it.
// Bind its trigger and shortcut here without importing the full method
// catalogue (and JavaScript inference) at page boot.
let installed = false;

export function initLibraryLazy(options = {}) {
  if (installed) return null;
  if (document.querySelector('#library')) return null;
  installed = true;

  const button = document.querySelector('#library-toggle');
  let modulePromise = null;
  let loading = null;
  let controller = null;
  let cleaned = false;
  let status = null;

  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    button?.removeEventListener('click', onClick);
    document.removeEventListener('keydown', onKeyDown);
  };

  const showError = () => {
    button?.removeAttribute('aria-busy');
    if (!button) return;
    if (!status) {
      status = document.createElement('span');
      status.className = 'library-load-status';
      status.setAttribute('role', 'status');
      status.hidden = true;
      button.insertAdjacentElement('afterend', status);
    }
    status.textContent = 'Library could not load. Select Library to retry.';
    status.hidden = false;
  };

  const clearError = () => {
    button?.removeAttribute('aria-busy');
    if (status) {
      status.hidden = true;
      status.textContent = '';
    }
  };

  const loadModule = () => {
    if (!modulePromise) {
      modulePromise = import('./library.js').catch(error => {
        modulePromise = null;
        throw error;
      });
    }
    return modulePromise;
  };

  const ensureLoaded = () => {
    if (controller) return Promise.resolve(controller);
    if (!loading) {
      button?.setAttribute('aria-busy', 'true');
      loading = loadModule().then(({ initLibrary }) => {
        const result = initLibrary(options);
        if (!result) throw new Error('Library did not initialize');
        cleanup();
        controller = result;
        clearError();
        return controller;
      }).catch(error => {
        loading = null;
        document.querySelector('#library')?.remove();
        document.querySelector('.library-backdrop')?.remove();
        showError();
        throw error;
      });
    }
    return loading;
  };

  const openFromGesture = () => {
    clearError();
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
    if (!modulePromise && !controller) loadModule().catch(() => {});
  };
  button?.addEventListener('pointerenter', warm, { once: true });
  button?.addEventListener('focus', warm, { once: true });

  return null;
}
