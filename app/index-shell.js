// Mounts the deferred Playground shell that used to sit inline in index.html.
// The build imports this module first in the index entry, with the template
// source from app/index-deferred.tpl, so the shell nodes exist before the app
// modules initialize.
export function mountShell(markup, root = document) {
  const template = root.createElement('template');
  template.innerHTML = markup;
  const main = root.querySelector('.main-column');
  const layout = root.querySelector('.layout');
  const panel = root.querySelector('.editor-panel');
  const workspace = root.querySelector('.workspace');
  const header = root.querySelector('header.top');
  const editor = root.querySelector('#editor');
  const visualizer = root.querySelector('.playground-visualizer');
  const preview = root.querySelector('.editor-area .live-preview');
  root.querySelector('[data-static-editor-bar]')?.remove();
  root.querySelector('[data-static-editor-foot]')?.remove();
  for (const node of [...template.content.children]) {
    if (node.id === 'reference') layout && layout.append(node);
    else if (node.classList.contains('panel-bar')) panel && panel.insertBefore(node, panel.firstChild);
    else if (node.classList.contains('editor-foot')) panel && panel.append(node);
    else if (node.classList.contains('editor-tools') || node.id === 'find-bar') editor && panel && panel.insertBefore(node, editor);
    else if (node.id === 'start-flow-host') {
      // The static shell may already carry the first-paint Continue host.
      if (!root.querySelector('#start-flow-host')) workspace && layout && workspace.insertBefore(node, layout);
    }
    else if (node.classList.contains('learning-shortcuts')) workspace && workspace.prepend(node);
    else if (node.id === 'problem-picker') workspace && layout && workspace.insertBefore(node, layout);
    else if (node.classList.contains('output-panel')) visualizer && visualizer.append(node);
    else if (node.classList.contains('live-note')) preview && preview.append(node);
    else if (node.tagName === 'DIALOG') (root.body || root.documentElement)?.append(node);
    else if (node.classList.contains('local') || node.classList.contains('offline-link')) header && header.append(node);
    else if (main) main.append(node);
  }
}
