// Shared file helpers stay available to Voice and tests without pulling the
// dialog UI or file finder into callers that only save or look up a file.
export {findSavedFile, saveNamedFile} from './workspace-library.js';
