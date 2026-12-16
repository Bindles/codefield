import { contentPackStats, parseContentPackDraft, STARTER_CONTENT_PACK } from './content-pack-editor.js';
import { defineLearningPack, exportLearningPack, fromContentPack, readLearningPack } from './learning-pack.js';
import { sanitizeHtml } from './sanitize.js';
import { downloadBlob } from './download.js';

const $ = selector => document.querySelector(selector);
const source = $('#pack-source');
const status = $('#pack-status');
const preview = $('#pack-preview');
const stats = $('#pack-stats');
const downloadButton = $('#download');
const universalButton = $('#download-universal');
const draftKey = 'codefield.content-pack-maker.draft.v1';
let currentPack = null;
let currentUniversal = null;

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function setStatus(message, state = '') {
  status.textContent = message;
  status.dataset.state = state;
}

function saveDraft() {
  try { localStorage.setItem(draftKey, source.value); } catch {}
}

function restoreDraft() {
  try { source.value = localStorage.getItem(draftKey) || ''; } catch {}
  if (source.value.trim()) setStatus('Draft restored. Validate it to refresh the preview.', 'dirty');
}

function formatStats(pack) {
  const value = contentPackStats(pack);
  return `${value.paths} path${value.paths === 1 ? '' : 's'} · ${value.tutorials} tutorial${value.tutorials === 1 ? '' : 's'} · ${value.problems} problem${value.problems === 1 ? '' : 's'} · ${value.minutes} min`;
}

function renderProse(html, className = 'pack-prose') {
  const node = element('div', className);
  node.innerHTML = sanitizeHtml(html || '');
  return node;
}

function renderQuiz(section) {
  const card = element('section', 'pack-section pack-quiz');
  card.append(element('h4', undefined, section.question));
  const options = element('div', 'pack-quiz-options');
  const explain = element('p', 'pack-quiz-explain');
  explain.hidden = true;
  const buttons = (section.options || []).map((option, index) => {
    const button = element('button', 'pack-quiz-option');
    button.type = 'button';
    button.append(element('b', undefined, String.fromCharCode(65 + index)), element('span', undefined, option));
    button.onclick = () => {
      for (const [position, other] of buttons.entries()) {
        other.disabled = true;
        if (position === section.answer) other.classList.add('correct');
        else if (position === index) other.classList.add('wrong');
      }
      explain.hidden = false;
      explain.textContent = `${index === section.answer ? 'Correct. ' : `Not quite — the answer is ${String.fromCharCode(65 + section.answer)}. `}${section.explain || ''}`;
    };
    options.append(button);
    return button;
  });
  card.append(options, explain);
  return card;
}

function renderSection(section) {
  if (section.type === 'prose') return renderProse(section.html, 'pack-section pack-prose');
  if (section.type === 'callout') {
    const card = element('aside', `pack-section pack-callout pack-callout--${section.tone || 'tip'}`);
    if (section.title) card.append(element('strong', undefined, section.title));
    card.append(renderProse(section.html));
    return card;
  }
  if (section.type === 'code') {
    const card = element('figure', 'pack-section pack-code');
    const head = element('div', 'pack-code-head');
    head.append(element('strong', undefined, section.label || section.language || 'Code'));
    if (section.runnable === false) head.append(element('span', 'pack-readonly', 'Read only'));
    const pre = element('pre');
    pre.append(element('code', undefined, section.code));
    card.append(head, pre);
    if (section.caption) card.append(element('figcaption', undefined, section.caption));
    return card;
  }
  if (section.type === 'quiz') return renderQuiz(section);
  return null;
}

function expectationText(expect) {
  if (expect.kind === 'output') return `Output exactly: ${expect.value}`;
  if (expect.kind === 'contains') return `Output includes: ${(expect.values || []).join(' · ')}`;
  if (expect.kind === 'regex') return `Output matches /${expect.pattern}/${expect.flags || ''}`;
  return 'Self-check after running.';
}

function renderCheckpoint(checkpoint, tutorial) {
  if (!checkpoint) return null;
  const card = element('section', 'pack-section pack-checkpoint');
  card.append(element('p', 'pack-kicker', 'CHECKPOINT'), element('h4', undefined, checkpoint.prompt));
  card.append(element('p', 'pack-muted', `${tutorial.language || 'ruby'} · ${expectationText(checkpoint.expect)}`));
  const starter = element('pre');
  starter.append(element('code', undefined, checkpoint.starter || '(empty starter)'));
  card.append(starter);
  if (checkpoint.hints?.length) {
    const hints = element('div', 'pack-hints');
    hints.append(element('strong', undefined, 'Hints'));
    for (const hint of checkpoint.hints) hints.append(element('p', undefined, hint));
    card.append(hints);
  }
  if (checkpoint.solution) {
    const solution = element('details', 'pack-solution');
    solution.append(element('summary', undefined, 'Show reference solution'), element('pre', undefined, checkpoint.solution));
    card.append(solution);
  }
  return card;
}

function renderTutorial(tutorial, first) {
  const node = element('details', 'pack-tutorial');
  node.id = 'tutorial-' + tutorial.id;
  node.open = first;
  const summary = element('summary');
  summary.append(element('strong', undefined, tutorial.title), element('small', undefined, `${tutorial.language} · ${tutorial.level} · ${tutorial.minutes} min`));
  node.append(summary);
  const body = element('div', 'pack-tutorial-body');
  body.append(element('p', undefined, tutorial.summary));
  if (tutorial.tags?.length) body.append(element('p', 'pack-muted', tutorial.tags.join(' · ')));
  if (tutorial.objectives?.length) {
    const objectives = element('ul', 'pack-objectives');
    for (const objective of tutorial.objectives) objectives.append(element('li', undefined, objective));
    body.append(objectives);
  }
  for (const section of tutorial.sections) {
    const rendered = renderSection(section);
    if (rendered) body.append(rendered);
  }
  const checkpoint = renderCheckpoint(tutorial.checkpoint, tutorial);
  if (checkpoint) body.append(checkpoint);
  if (tutorial.problem) body.append(element('p', 'pack-linked', `Linked problem: ${tutorial.problem}`));
  node.append(body);
  return node;
}

function jumpToTutorial(id) {
  const node = document.getElementById('tutorial-' + id);
  if (!node) return;
  node.open = true;
  node.scrollIntoView({block: 'start', behavior: 'smooth'});
}

function renderPaths(pack, tutorialById, problemById) {
  const section = element('section', 'pack-section-group');
  section.append(element('h2', undefined, 'Paths'));
  for (const path of pack.paths) {
    const card = element('article', 'pack-path');
    const head = element('div', 'pack-path-head');
    head.append(element('h3', undefined, path.title), element('small', undefined, `${path.language} · ${path.level}`));
    card.append(head, element('p', undefined, path.summary));
    for (const stage of path.stages) {
      const block = element('div', 'pack-stage');
      block.append(element('h4', undefined, stage.title));
      if (stage.summary) block.append(element('p', 'pack-muted', stage.summary));
      if (stage.tutorials.length) {
        const links = element('div', 'pack-stage-links');
        for (const id of stage.tutorials) {
          const tutorial = tutorialById.get(id);
          const button = element('button', 'pack-tutorial-link', tutorial?.title || id);
          button.type = 'button';
          button.onclick = () => jumpToTutorial(id);
          links.append(button);
        }
        block.append(links);
      }
      if (stage.problems.length) {
        const problems = element('div', 'pack-problems');
        for (const id of stage.problems) problems.append(element('span', 'pack-problem-chip', problemById.get(id)?.title || id));
        block.append(problems);
      }
      card.append(block);
    }
    section.append(card);
  }
  return section;
}

function renderTutorials(pack) {
  const section = element('section', 'pack-section-group');
  section.append(element('h2', undefined, 'Tutorials'));
  let first = true;
  for (const tutorial of pack.tutorials) {
    section.append(renderTutorial(tutorial, first));
    first = false;
  }
  return section;
}

function renderProblems(pack) {
  const section = element('section', 'pack-section-group');
  section.append(element('h2', undefined, 'Problems'));
  for (const problem of pack.problems) {
    const node = element('details', 'pack-problem');
    node.append(element('summary', undefined, `${problem.title} · ${problem.difficulty}`));
    const body = element('div', 'pack-problem-body');
    body.append(element('p', undefined, problem.statement));
    if (problem.tags?.length) body.append(element('p', 'pack-muted', problem.tags.join(' · ')));
    if (problem.examples?.length) {
      const examples = element('div', 'pack-examples');
      for (const example of problem.examples) {
        const display = value => typeof value === 'string' ? value : JSON.stringify(value);
        examples.append(element('p', undefined, `Example: ${display(example.input)} → ${display(example.output)}`));
      }
      body.append(examples);
    }
    const tests = element('pre');
    tests.textContent = JSON.stringify(problem.tests, null, 2);
    body.append(element('p', 'pack-muted', `${problem.params.length} parameter${problem.params.length === 1 ? '' : 's'} · ${problem.tests.length} test${problem.tests.length === 1 ? '' : 's'}`), tests);
    if (problem.hints?.length) {
      const hints = element('details', 'pack-solution');
      hints.append(element('summary', undefined, 'Hints'));
      for (const hint of problem.hints) hints.append(element('p', undefined, hint));
      body.append(hints);
    }
    if (problem.solution) {
      const solution = element('details', 'pack-solution');
      solution.append(element('summary', undefined, 'Reference solution'), element('pre', undefined, problem.solution));
      body.append(solution);
    }
    node.append(body);
    section.append(node);
  }
  return section;
}

function renderPreview(pack) {
  const tutorialById = new Map(pack.tutorials.map(tutorial => [tutorial.id, tutorial]));
  const problemById = new Map(pack.problems.map(problem => [problem.id, problem]));
  const intro = element('header', 'pack-intro');
  intro.append(element('p', 'pack-kicker', 'VALIDATED PACK'), element('h2', undefined, pack.title));
  if (pack.description) intro.append(element('p', undefined, pack.description));
  intro.append(element('p', 'pack-muted', `id: ${pack.id}`));
  preview.replaceChildren(intro, renderPaths(pack, tutorialById, problemById), renderTutorials(pack), renderProblems(pack));
  preview.dataset.stale = 'false';
}

function readUniversalDraft(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  if (value.format === 'open-learning-pack') return readLearningPack(value);
  if (value.format === undefined && value.problemSets !== undefined) return defineLearningPack(value);
  return null;
}

function validatePack() {
  let pack;
  try {
    let parsed;
    try {
      parsed = JSON.parse(source.value);
    } catch (error) {
      throw new TypeError('Content pack is not valid JSON: ' + error.message);
    }
    pack = parseContentPackDraft(parsed);
    currentUniversal = readUniversalDraft(parsed);
  } catch (error) {
    currentPack = null;
    currentUniversal = null;
    downloadButton.disabled = true;
    universalButton.disabled = true;
    stats.textContent = '';
    preview.replaceChildren(element('p', 'pack-empty', 'Fix the validation error and validate again to see the preview.'));
    setStatus('Content validation failed: ' + error.message, 'error');
    return null;
  }
  currentPack = pack;
  downloadButton.disabled = false;
  universalButton.disabled = false;
  stats.textContent = formatStats(pack);
  renderPreview(pack);
  setStatus(`Validated ${pack.title}: ${stats.textContent}.`, 'ok');
  return pack;
}

function downloadPack() {
  const pack = currentPack || validatePack();
  if (!pack) return;
  downloadBlob(new Blob([JSON.stringify(pack, null, 2)], {type: 'application/json'}), `codefield-${pack.id}.json`);
  setStatus(`Downloaded normalized ${pack.title}.`, 'ok');
}

function downloadUniversal() {
  const pack = currentPack || validatePack();
  if (!pack) return;
  const universal = currentUniversal || fromContentPack(pack);
  downloadBlob(new Blob([exportLearningPack(universal)], {type: 'application/json'}), `${pack.id}.learning-pack.json`);
  setStatus(`Downloaded ${universal.title} as an Open Learning Pack.`, 'ok');
}

source.addEventListener('input', () => {
  currentPack = null;
  currentUniversal = null;
  downloadButton.disabled = true;
  universalButton.disabled = true;
  saveDraft();
  preview.dataset.stale = 'true';
  setStatus('Draft changed. Validate again to refresh the preview.', 'dirty');
});
source.addEventListener('keydown', event => {
  if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
    event.preventDefault();
    validatePack();
  }
});
$('#validate').onclick = () => validatePack();
$('#download').onclick = downloadPack;
$('#download-universal').onclick = downloadUniversal;
$('#load-starter').onclick = () => {
  source.value = JSON.stringify(STARTER_CONTENT_PACK, null, 2);
  saveDraft();
  validatePack();
};
$('#pack-file').onchange = async event => {
  const file = event.target.files?.[0];
  if (!file) return;
  try {
    source.value = await file.text();
    saveDraft();
    validatePack();
  } catch (error) {
    setStatus('Could not read that file: ' + error.message, 'error');
  } finally {
    event.target.value = '';
  }
};

restoreDraft();