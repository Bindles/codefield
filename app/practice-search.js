import {filterCatalog} from './catalog.js';

/** Local-first search applies to a fresh query request, not pagination. */
export function shouldRenderLocalSearch(query, append = false) {
  return !append && Boolean(String(query ?? '').trim());
}

/** Filter the bundled snapshot before the live request finishes. */
export function localProblemSearch({catalog = [], authored = [], scope = 'all', query = '', difficulty = '', tag = ''} = {}) {
  const questions = scope === 'catalog' ? catalog : scope === 'mine' ? authored : [...authored, ...catalog];
  const result = filterCatalog(questions, {
    query,
    difficulty,
    tag,
    skip: 0,
    limit: questions.length
  });
  return {
    ...result,
    source: scope === 'mine' ? 'authored' : 'snapshot'
  };
}
