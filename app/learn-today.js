// Learn Today command center.
//
// One calm view over buildTodayModel: the next step with its reason, due
// reviews, one weak spot, an optional active project, and an optional plan.
// Local evidence only. No new storage keys, no streaks, no opaque score.

import {RECALL_UPDATED_EVENT} from './recall-model.js';
import {buildTodayModel} from './learning-loop-model.js';

export const TODAY_UPDATED_EVENT = 'codefield:today-updated';
export const LEARN_LOOP_UPDATED_EVENT = 'codefield:loop-updated';
export const TODAY_NOTE = 'Local evidence only. Your progress stays in this browser.';

function safeHref(value) {
  const href = String(value || '').trim();
  return /^(?:#|\.{0,2}\/|\/(?!\/)|https?:\/\/)/i.test(href) ? href : '';
}

function cleanText(value, limit = 400) {
  return String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, limit);
}

function normalizeNow(value) {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (value instanceof Date && Number.isFinite(value.getTime())) return value.getTime();
  if (typeof value === 'string' && value.trim()) {
    const parsed = Date.parse(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return Date.now();
}

function timeAgo(now, iso) {
  const at = Date.parse(iso || '');
  if (!Number.isFinite(at)) return '';
  const minutes = Math.floor(Math.max(0, now - at) / 60000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes} minute${minutes === 1 ? '' : 's'} ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? '' : 's'} ago`;
  const days = Math.floor(hours / 24);
  if (days === 1) return '1 day ago';
  if (days < 30) return `${days} days ago`;
  const months = Math.floor(days / 30);
  return `${months} month${months === 1 ? '' : 's'} ago`;
}

function learnLessonHref(lessonId, language) {
  if (!lessonId) return './learn.html';
  const query = new URLSearchParams({lesson: lessonId});
  if (language) query.set('language', language);
  return `./learn.html?${query.toString()}`;
}

/**
 * Pure view model for Today. Wraps buildTodayModel and makes links safe.
 * Optional rows are null when the underlying data is absent; nothing is
 * invented from missing evidence.
 */
export function todayViewModel(options = {}) {
  const source = options && typeof options === 'object' ? options : {};
  const now = normalizeNow(source.now);
  const model = buildTodayModel({...source, now});
  const primary = model.continueAction || {};
  const continueAction = cleanText(primary.title)
    ? {
        id: cleanText(primary.id, 80),
        kind: cleanText(primary.kind, 40),
        title: cleanText(primary.title, 240),
        why: cleanText(primary.why, 500),
        label: cleanText(primary.label, 80) || 'Open',
        href: safeHref(primary.href),
        evidence: cleanText(primary.evidence, 160)
      }
    : null;

  const dueCount = Math.max(0, Math.floor(Number(model.dueCount) || 0));
  const dueMinutes = dueCount > 0 ? Math.max(1, Math.floor(Number(model.dueMinutes) || 0)) : 0;
  const dueHref = safeHref(source.hrefs?.recall) || './learn.html?recall=1';
  const due = {
    count: dueCount,
    minutes: dueMinutes,
    href: dueHref,
    showLink: dueCount > 0
  };

  const actions = [model.continueAction, ...(Array.isArray(model.alternatives) ? model.alternatives : [])].filter(Boolean);
  const weakAction = actions.find(action => action.id === 'weak-concept');
  const weak = model.weakConcept;
  const weakHref = safeHref(weakAction?.href)
    || learnLessonHref(cleanText(weak?.lessonId, 160), cleanText(source.language, 30));
  const weakConcept = weak
    ? {
        conceptId: cleanText(weak.conceptId, 80),
        title: cleanText(weak.title, 200) || cleanText(weak.conceptId, 80),
        nextLevel: cleanText(weak.nextLevel, 40),
        why: cleanText(weak.why, 500),
        href: weakHref || './learn.html'
      }
    : null;

  const project = model.activeProject;
  let activeProject = null;
  if (project) {
    const detail = [
      project.milestone ? `Milestone: ${cleanText(project.milestone, 160)}` : '',
      project.nextTest ? `Next test: ${cleanText(project.nextTest, 160)}` : ''
    ].filter(Boolean).join(' · ');
    activeProject = {
      id: cleanText(project.id, 120),
      title: cleanText(project.title, 200),
      milestone: cleanText(project.milestone, 160),
      nextTest: cleanText(project.nextTest, 160),
      detail,
      lastEditedText: timeAgo(now, project.lastEditedAt),
      href: safeHref(project.href) || './projects.html'
    };
  }

  const weeklyIntent = cleanText(model.plan?.weeklyIntent, 240);
  const planMinutes = Math.max(0, Math.floor(Number(model.plan?.minutes) || 0));
  const planParts = [];
  if (weeklyIntent) planParts.push(weeklyIntent);
  if (planMinutes > 0) planParts.push(`${planMinutes} min this week`);
  const plan = planParts.length ? {
    weeklyIntent,
    minutes: planMinutes,
    text: planParts.join(' · ')
  } : null;

  return {
    continueAction,
    due,
    weakConcept,
    activeProject,
    plan,
    recentTraceInsight: cleanText(model.recentTraceInsight, 300),
    note: TODAY_NOTE
  };
}

function node(tag, className, text) {
  const item = document.createElement(tag);
  if (className) item.className = className;
  if (text !== undefined) item.textContent = text;
  return item;
}

function appendLink(parent, href, text, className = 'learn-today-link') {
  const safe = safeHref(href);
  if (!safe) return null;
  const link = node('a', className, text);
  link.href = safe;
  parent.append(link);
  return link;
}

function renderRow(list, kind, title, text) {
  const row = node('li', `learn-today-row learn-today-row--${kind}`);
  row.setAttribute('data-kind', kind);
  row.append(node('strong', 'learn-today-row-label', title));
  if (text) row.append(node('span', 'learn-today-row-text', text));
  list.append(row);
  return row;
}

/**
 * Mount the Today command center. getOptions returns the same options passed
 * to buildTodayModel (state, cards, lessons, completedIds, activeProject,
 * plan, hrefs, now, ...). It refreshes when recall or loop evidence changes.
 */
export function mountLearnToday(host, getOptions) {
  if (!host) return null;
  host.replaceChildren();
  const section = node('section', 'learn-today');
  section.setAttribute('aria-labelledby', 'learn-today-title');
  host.append(section);
  let model = null;

  function refresh() {
    if (host.isConnected === false) return;
    let options;
    try { options = getOptions?.(); } catch { return; }
    if (options === undefined || options === null) return;
    model = todayViewModel(options);
    section.replaceChildren();

    const head = node('header', 'learn-today-head');
    const copy = node('div', 'learn-today-heading');
    const kicker = node('p', 'learn-today-kicker', 'TODAY');
    const heading = node('h2', 'learn-today-title', 'What to do next');
    heading.id = 'learn-today-title';
    copy.append(kicker, heading);
    head.append(copy);
    section.append(head);

    if (model.continueAction) {
      const primary = node('div', 'learn-today-primary');
      primary.append(
        node('h3', 'learn-today-action-title', model.continueAction.title),
        node('p', 'learn-today-why', model.continueAction.why)
      );
      if (model.continueAction.evidence) {
        primary.append(node('p', 'learn-today-meta', model.continueAction.evidence));
      }
      appendLink(primary, model.continueAction.href, `${model.continueAction.label} →`, 'learn-today-primary-link');
      section.append(primary);
    }

    const list = node('ul', 'learn-today-rows');
    const due = renderRow(
      list,
      'due',
      'Review due',
      model.due.count
        ? `${model.due.count} due · ${model.due.minutes} min mixed drill`
        : 'No reviews due right now.'
    );
    if (model.due.showLink) {
      appendLink(due, model.due.href, model.due.count === 1 ? 'Start the review →' : `Start the ${model.due.minutes}-minute drill →`);
    }

    if (model.weakConcept) {
      const row = renderRow(
        list,
        'weak',
        'One weak spot',
        `${model.weakConcept.title}${model.weakConcept.nextLevel ? ` · next ${model.weakConcept.nextLevel}` : ''}`
      );
      if (model.weakConcept.why) row.append(node('p', 'learn-today-row-why', model.weakConcept.why));
      appendLink(row, model.weakConcept.href, 'Practice this concept →');
    }

    if (model.activeProject) {
      const row = renderRow(list, 'project', 'Active project', model.activeProject.title);
      if (model.activeProject.detail) row.append(node('p', 'learn-today-row-why', model.activeProject.detail));
      if (model.activeProject.lastEditedText) {
        row.append(node('p', 'learn-today-row-meta', `Last edited ${model.activeProject.lastEditedText}.`));
      }
      appendLink(row, model.activeProject.href, 'Open project →');
    }

    if (model.plan) {
      renderRow(list, 'plan', "This week's plan", model.plan.text);
    }

    if (model.recentTraceInsight) {
      renderRow(list, 'trace', 'Recent trace insight', model.recentTraceInsight);
    }

    section.append(list, node('p', 'learn-today-note', model.note));

    try {
      if (typeof CustomEvent === 'function') {
        host.dispatchEvent(new CustomEvent(TODAY_UPDATED_EVENT, {bubbles: true, detail: model}));
      }
    } catch {}
  }

  refresh();
  const target = typeof window !== 'undefined' ? window : null;
  const events = [RECALL_UPDATED_EVENT, LEARN_LOOP_UPDATED_EVENT, 'storage', 'focus'];
  for (const name of events) target?.addEventListener?.(name, refresh);
  return {
    refresh,
    get model() { return model; },
    destroy() {
      for (const name of events) target?.removeEventListener?.(name, refresh);
      host.replaceChildren();
    }
  };
}
