// Shared registry for the editor that core commands and the voice bridge target.
// Kept as a leaf module so pages with no editor do not download the editor
// engine just to ask which editor is active.
const editors = new Map();
let focusedEditor = null;

export function editorFor(root) { return editors.get(root); }

export function activeEditor() {
  if (focusedEditor?.isConnected && focusedEditor.getClientRects().length && editors.has(focusedEditor)) return editors.get(focusedEditor);
  return [...editors.entries()].find(([root]) => root.isConnected && root.getClientRects().length)?.[1] || null;
}

export function registerActiveEditor(root, api) {
  editors.set(root, api);
}

export function focusActiveEditor(root) {
  focusedEditor = root;
}

export function unregisterActiveEditor(root) {
  editors.delete(root);
  if (focusedEditor === root) focusedEditor = null;
}
