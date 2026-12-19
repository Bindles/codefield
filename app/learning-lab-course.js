import { $, $$, node } from './learning-lab-dom.js';
import { LESSONS, SOURCES, STAGES, LAB_FACTS, courseMetaLabel, courseStart } from './learning-lab-data.js';
import { LEARN_HUB_STORAGE_KEYS, readHubLessonCompletions } from './learn-hub.js';

function lessonHref(id) {
  return `./learn.html?lesson=${encodeURIComponent(id)}&language=javascript`;
}

export function mountCourse() {
  const grid = $('#course-grid');
  const sources = $('#source-grid');

  function render() {
    const completed = readHubLessonCompletions();
    const startState = courseStart(completed);
    const meta = $('#course-meta');
    if (meta) meta.textContent = courseMetaLabel(startState.doneCount);
    const start = $('#course-start');
    if (start) {
      start.href = lessonHref(startState.lessonId);
      start.textContent = startState.label;
    }

    if (!grid) return;
    grid.replaceChildren();
    for (const stage of STAGES) {
      const group = node('div', 'course-stage');
      group.append(
        node('p', 'course-stage-label', `Stage ${stage.number} · ${stage.title}`),
        node('p', 'course-stage-note', stage.summary)
      );
      const row = node('div', 'course-row');
      for (const lesson of LESSONS.filter(item => item.stage === stage.title)) {
        const card = node('a', 'course-card');
        const done = Boolean(completed[lesson.id]);
        card.href = lessonHref(lesson.id);
        card.classList.toggle('is-done', done);
        card.setAttribute('aria-label', `${lesson.title}, ${lesson.minutes} minutes${done ? ', complete' : ''}`);
        card.append(node('span', 'course-number', lesson.n));
        const copy = node('span', 'course-copy');
        copy.append(node('strong', '', lesson.title), node('small', '', lesson.blurb));
        card.append(copy);
        card.append(node('span', `course-minutes${done ? ' is-done' : ''}`, done ? `✓ ${lesson.minutes} min` : `${lesson.minutes} min`));
        row.append(card);
      }
      group.append(row);
      grid.append(group);
    }
  }

  if (sources && !sources.dataset.ready) {
    sources.dataset.ready = 'true';
    for (const [label, url] of SOURCES) {
      const link = node('a', 'source-card');
      link.href = url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      let host = 'source';
      try { host = new URL(url).hostname.replace(/^www\./, ''); } catch {}
      link.append(node('strong', '', label), node('span', '', `${host} · open ↗`));
      sources.append(link);
    }
  }

  render();
  window.addEventListener('storage', event => {
    if (event.key === null || LEARN_HUB_STORAGE_KEYS.includes(event.key)) render();
  });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) render();
  });
}

export function mountFacts() {
  const eyebrow = $('#lab-eyebrow');
  if (eyebrow) eyebrow.textContent = `LEARNING LAB · ${LAB_FACTS.lessons} LESSONS + ${LAB_FACTS.experiments} EXPERIMENTS`;
  const lessons = $('#lab-fact-lessons');
  const experiments = $('#lab-fact-experiments');
  const hours = $('#lab-fact-hours');
  if (lessons) lessons.textContent = String(LAB_FACTS.lessons);
  if (experiments) experiments.textContent = String(LAB_FACTS.experiments);
  if (hours) hours.textContent = LAB_FACTS.hours;
}

export function mountJumpNav() {
  const nav = $('.lab-jump');
  if (!nav) return;
  const links = $$('a[href^="#"]', nav);
  const sections = links
    .map(link => document.getElementById(link.getAttribute('href').slice(1)))
    .filter(Boolean);
  if (!links.length || !sections.length) return;

  function activate(id) {
    for (const link of links) {
      const active = link.getAttribute('href') === `#${id}`;
      if (active) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
  }

  for (const link of links) {
    link.addEventListener('click', () => activate(link.getAttribute('href').slice(1)));
  }

  let queued = false;
  function update() {
    queued = false;
    const line = Math.min(180, window.innerHeight * 0.25);
    let current = sections[0];
    for (const section of sections) {
      if (section.getBoundingClientRect().top <= line) current = section;
    }
    activate(current.id);
  }
  function requestUpdate() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(update);
  }
  window.addEventListener('scroll', requestUpdate, { passive: true });
  window.addEventListener('resize', requestUpdate);
  update();
}
