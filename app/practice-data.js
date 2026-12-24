import {filterCatalog, seedDetail} from './catalog.js';
import {problems} from './problems.js';
import {defineProblem} from './problem-sdk.js';
import { originalProblems } from './original-problems.js';
import { independentChallenges, independentQuestions } from './independent-challenges.js';
import { problemIds } from './content/problem-index.js';

const authoredKey = 'codefield.authored.problems.v1';

/** Read the problems saved by Problem Maker without letting one bad record break the list. */
export function authoredProblems() {
  try {
    const stored = JSON.parse(localStorage.getItem(authoredKey) || '[]');
    return Array.isArray(stored) ? stored.filter(item => item && typeof item.id === 'string' && typeof item.title === 'string') : [];
  } catch { return []; }
}

function authoredTags(tags) {
  return (Array.isArray(tags) ? tags : []).filter(tag => typeof tag === 'string' && tag.trim()).map(name => ({ name, slug: name.toLowerCase().replace(/\s+/g, '-') }));
}

/** List shape used by the Practice browser. */
export function authoredQuestions() {
  return authoredProblems().map(problem => ({
    id: problem.id,
    slug: problem.id,
    title: problem.title,
    number: null,
    difficulty: ['Easy', 'Medium', 'Hard'].includes(problem.difficulty) ? problem.difficulty : 'Easy',
    acceptance: null,
    tags: authoredTags(problem.tags),
    paidOnly: false,
    language: problem.language || 'javascript',
    source: 'authored'
  }));
}

function authoredDetail(input) {
  const problem = defineProblem(input);
  const detail = seedDetail(problem);
  const content = '<p>' + String(problem.statement || '').replace(/[&<>\"]/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '\"': '&quot;' }[character])).replace(/\n/g, '<br>') + '</p>';
  return { ...detail, id: problem.id, slug: problem.id, source: 'authored', userAuthored: true, language: problem.language || 'javascript', content };
}

function mergeAuthored(data, query, append) {
  if ((query.get('source') || 'all') === 'catalog') return data;
  const filters = {
    query: query.get('query') || '',
    difficulty: query.get('difficulty') || '',
    tag: query.get('tag') || '',
    skip: 0,
    limit: 1000
  };
  const mine = filterCatalog(authoredQuestions(), filters).questions;
  if (query.get('source') === 'mine') return { ...data, total: mine.length, questions: mine, source: 'authored' };
  if (append) return data;
  const independent = filterCatalog(independentQuestions(), filters).questions;
  const extra = [...independent, ...mine];
  const seen = new Set(extra.map(item => item.slug));
  const base = Array.isArray(data.questions) ? data.questions : [];
  return { ...data, total: (Number(data.total) || base.length) + extra.length, questions: [...extra, ...base.filter(item => !seen.has(item.slug))], source: data.source || 'live' };
}

let index;
export async function catalogIndex() {
  if (!index) {
    index = fetch(new URL('./catalog.json', import.meta.url)).then(async response => {
      if (!response.ok) throw Error('Could not read the bundled catalog.');
      return (await response.json()).questions;
    }).catch(error => { index = null; throw error; });
  }
  return index;
}

export async function practiceData(route, parameters, signal) {
  const query = new URLSearchParams(parameters);
  if (route !== 'problems') {
    const slug = (query.get('slug') || query.get('q') || '').trim();
    const fromOriginal = originalProblems.find(p=>p.id===slug);
    const fromIndependent = independentChallenges.find(p=>p.id===slug);
    // The generated index keeps this check cheap: only a known content problem
    // pays for the curriculum import. A broken pack must not break the catalog.
    let bundledProblems = [];
    if (!fromOriginal && !fromIndependent && problemIds.has(slug)) {
      try { bundledProblems = (await import('./content/index.js')).bundledProblems; }
      catch { bundledProblems = []; }
    }
    const authored = fromOriginal || fromIndependent || bundledProblems.find(p=>p.id===slug);
    if(authored){const detail=seedDetail(authored);return {...detail,id:authored.id,slug:authored.id,source:fromOriginal?'original':fromIndependent?'independent':'sdk'};}
    const found = authoredProblems().find(p => p.id === slug);
    if (found) return authoredDetail(found);
  }
  if (route === 'resolve') {
    const text = (query.get('q') || '').trim().toLowerCase();
    const found = authoredProblems().find(problem => problem.id.toLowerCase() === text || problem.title.toLowerCase() === text);
    if (found) return authoredDetail(found);
  }
  try {
    const response = await fetch('/api/leetcode/' + route + '?' + query, {signal});
    if (response.ok && response.headers.get('content-type')?.includes('application/json')) {
      const data = await response.json();
      if (route === 'problems') return mergeAuthored(data, query, Number(query.get('skip') || 0) > 0);
      return data;
    }
  } catch (error) {
    if (signal?.aborted) throw error;
  }
  if (route === 'problems') {
    if (query.get('source') === 'mine') return { ...filterCatalog(authoredQuestions(), Object.fromEntries(query)), source: 'authored' };
    const questions = query.get('source') === 'catalog' ? await catalogIndex() : [...authoredQuestions(), ...independentQuestions(), ...(await catalogIndex())];
    return filterCatalog(questions, Object.fromEntries(query));
  }
  const questions = await catalogIndex();
  const input = (query.get('slug') || query.get('q') || '').trim().toLowerCase();
  const slug = input.match(/^https?:\/\/(?:www\.)?leetcode\.com\/problems\/([\w-]+)/)?.[1] || input;
  const item = questions.find(entry => entry.slug === slug || entry.id === slug);
  if (!item) throw Error('No matching problem. Try its number, slug or LeetCode URL.');
  const seed = problems.find(problem => problem.id === item.slug);
  if (seed) return seedDetail(seed);
  const content = item.paidOnly ? 'Open this problem on LeetCode with your Premium account.' :
    'Open on LeetCode to read the statement. Run the Codefield workspace server for live statement imports.';
  return {...item, source:'snapshot', content, url:'https://leetcode.com/problems/' + item.slug + '/'};
}
