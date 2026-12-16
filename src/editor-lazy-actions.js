// Formatting and whole-line editing actions load when the editor first needs
// them. Typing, highlighting, completion and selection keep their smaller core.
export { formatRange } from './format.js';
export { duplicateLines, indentLines, insertLineBelow, outdentLines } from './editing.js';
