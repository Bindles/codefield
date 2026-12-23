// Recall Deck UI.
//
// A compact memory bar for Learn and Learning Paths, plus a focused review
// dialog. The deck is content-derived and local-first: no account, no model,
// and no reward economy. It only asks a learner to retrieve and rate.

import {
  RECALL_RATINGS,
  RECALL_SESSION_LIMIT,
  RECALL_UPDATED_EVENT,
  buildLedgerCards,
  buildRecallCards,
  completedLessonIds,
  formatNextDue,
  formatRecallInterval,
  isOpenRecallCard,
  questionFingerprint,
  previewReviewInterval,
  loadRecallState,
  recallCardKindLabel,
  recallQueue,
  recallSummary,
  reconcileRecallCards,
  recordRecallChoice,
  recordRecallEvidence,
  reviewRecallCard,
  saveRecallState,
  setRecallNote
} from './recall-model.js';
import {readLearnerState} from './learner-state.js';

let deckSequence = 0;

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function button(text, className, action) {
  const node = element('button', className, text);
  node.type = 'button';
  node.addEventListener('click', action);
  return node;
}

function safeHref(value) {
  const href = String(value || '').trim();
  return /^(?:#|\.{0,2}\/|https?:\/\/)/i.test(href) ? href : '';
}

function plural(count, noun) {
  return `${count} ${noun}${count === 1 ? '' : 's'}`;
}

function sourceHref(card, fallbackLanguage = '') {
  if (card?.href) return safeHref(card.href) || '';
  const lesson = String(card?.lessonId || '');
  if (!lesson) return '';
  try {
    const url = new URL('./learn.html', location.href);
    url.searchParams.set('lesson', lesson);
    const language = card.language || fallbackLanguage;
    if (language) url.searchParams.set('language', language);
    return url.href;
  } catch {
    const params = new URLSearchParams({lesson});
    const language = card.language || fallbackLanguage;
    if (language) params.set('language', language);
    return `./learn.html?${params}`;
  }
}

function initHistory(label) {
  const wrap = element('div', 'recall-history');
  wrap.setAttribute('role', 'img');
  wrap.setAttribute('aria-label', `${label}: no reviews yet`);
  wrap.title = `${label}: no reviews yet`;
  return wrap;
}

function paintHistory(wrap, history, label) {
  wrap.replaceChildren();
  const max = Math.max(1, ...history.map(day => day.count));
  const total = history.reduce((sum, day) => sum + day.count, 0);
  wrap.setAttribute('aria-label', `${label}: ${plural(total, 'review')} in the last ${history.length} days`);
  wrap.title = `${label}: ${history.map(day => `${day.label} ${day.count}`).join(' · ')}`;
  for (const day of history) {
    const column = element('span', 'recall-history-day' + (day.isToday ? ' is-today' : ''));
    column.title = `${day.key}: ${plural(day.count, 'review')}`;
    const bar = element('i');
    bar.style.height = `${day.count ? Math.max(4, Math.round((day.count / max) * 16)) : 2}px`;
    const tick = element('b', undefined, day.label);
    column.append(bar, tick);
    wrap.append(column);
  }
}

function paintCounts(node, summary) {
  node.replaceChildren();
  const values = [
    ['due', summary.due],
    ['ready', summary.new],
    ['today', summary.reviewedToday]
  ];
  for (const [label, value] of values) {
    const chip = element('span', 'recall-count');
    chip.append(element('b', undefined, String(value)), element('small', undefined, label));
    node.append(chip);
  }
}

export function mountRecallDeck(host, options = {}) {
  if (!host) return null;
  deckSequence += 1;
  const deckId = `recall-deck-${deckSequence}`;
  const titleId = `${deckId}-title`;
  const contentCards = Array.isArray(options.cards)
    ? options.cards
    : buildRecallCards(options.lessons || [], options.tracks || []);
  const includeLedger = options.includeLedger !== false;
  let cards = contentCards;
  const scope = options.scope === 'all' ? 'all' : 'completed';
  const completedIds = options.completedIds instanceof Set
    ? new Set(options.completedIds)
    : completedLessonIds(options.progress || {});
  const contextLabel = String(options.contextLabel || 'this space').trim();
  const language = String(options.language || '').trim();
  const priorityLessonId = String(options.priorityLessonId || '').trim();
  const nextHref = safeHref(options.next?.href);
  const nextLabel = String(options.next?.label || 'Open the next step');
  const storage = (() => {
    try { return window.localStorage; } catch { return null; }
  })();
  let state = loadRecallState(storage);
  let session = null;
  let noteTimer = 0;

  host.replaceChildren();
  const root = element('section', 'recall-deck');
  root.id = deckId;
  root.setAttribute('aria-labelledby', titleId);
  const mark = element('span', 'recall-deck-mark', '↺');
  mark.setAttribute('aria-hidden', 'true');
  const copy = element('div', 'recall-deck-copy');
  const kicker = element('p', 'recall-deck-kicker', `MEMORY LOOP · ${scope === 'all' ? 'PATH RECALL' : 'SPACED RECALL'}`);
  const title = element('h2', 'recall-deck-title', 'Recall deck');
  title.id = titleId;
  const detail = element('p', 'recall-deck-detail');
  const counts = element('div', 'recall-deck-counts');
  copy.append(kicker, title, detail, counts);
  const history = initHistory('Reviews in the last 7 days');
  history.classList.add('recall-deck-history');
  const actions = element('div', 'recall-deck-actions');
  const startButton = button('Start recall', 'recall-start', () => startSession());
  const nextLink = element('a', 'recall-next-link');
  nextLink.href = nextHref;
  nextLink.textContent = `${nextLabel} →`;
  nextLink.hidden = !nextHref;
  actions.append(startButton, nextLink);
  root.append(mark, copy, history, actions);
  host.append(root);

  const dialog = document.createElement('dialog');
  dialog.className = 'recall-dialog';
  dialog.setAttribute('aria-labelledby', `${deckId}-dialog-title`);
  dialog.innerHTML = `
    <div class="recall-dialog-shell">
      <header class="recall-dialog-top">
        <div>
          <p class="recall-dialog-kicker">RECALL DECK</p>
          <h2 id="${deckId}-dialog-title">Memory loop</h2>
        </div>
        <button type="button" class="recall-dialog-close" aria-label="Close recall deck">×</button>
      </header>
      <div class="recall-stage"></div>
    </div>`;
  root.append(dialog);
  const stage = dialog.querySelector('.recall-stage');
  const dialogTitle = dialog.querySelector('h2');
  const closeButton = dialog.querySelector('.recall-dialog-close');

  function currentQueue() {
    return recallQueue(state, cards, {completedIds, scope, priorityLessonId, limit: RECALL_SESSION_LIMIT});
  }

  function refresh() {
    state = loadRecallState(storage);
    const learnerState = readLearnerState(storage);
    cards = includeLedger ? [...contentCards, ...buildLedgerCards(state, {learnerState})] : contentCards;
    const reconciled = reconcileRecallCards(state, cards);
    if (reconciled.migrated.length || reconciled.rejected.length) saveRecallState(storage, state);
    const summary = recallSummary(state, cards, {completedIds, scope});
    const total = summary.due + summary.new;
    paintCounts(counts, summary);
    paintHistory(history, summary.history, 'Reviews in the last 7 days');
    if (summary.due) {
      title.textContent = `${plural(summary.due, 'question')} due`;
      detail.textContent = `Retrieve before you reread. A short pass now protects what you already learned in ${contextLabel}.`;
    } else if (summary.new) {
      title.textContent = `${plural(summary.new, 'card')} ready`;
      detail.textContent = scope === 'all'
        ? `A short path warm-up. Answer a card, then rate how the recall felt to set its next return.`
        : `Answer a card, then rate how the recall felt. Codefield schedules its next return in this browser.`;
    } else if (summary.available === 0) {
      title.textContent = 'Your memory loop is waiting';
      detail.textContent = scope === 'all'
        ? `Read a tutorial in ${contextLabel} and answer its quiz to add the first recall card.`
        : `Answer a quiz in a lesson to add your first recall card.`;
    } else {
      title.textContent = 'Memory loop clear';
      detail.textContent = `You are caught up in ${contextLabel}. Next review ${formatNextDue(Date.now(), summary.nextDueAt)}.`;
    }
    startButton.disabled = total === 0;
    startButton.textContent = summary.due
      ? `Review ${Math.min(RECALL_SESSION_LIMIT, summary.due)} due`
      : summary.new
        ? `Start ${Math.min(RECALL_SESSION_LIMIT, summary.new)} card${Math.min(RECALL_SESSION_LIMIT, summary.new) === 1 ? '' : 's'}`
        : 'Nothing due yet';
    startButton.setAttribute('aria-label', total
      ? `Start a ${Math.min(RECALL_SESSION_LIMIT, total)} card recall session`
      : 'No recall cards are ready');
    nextLink.hidden = !nextHref;
  }

  function showDialog() {
    if (!dialog.open) {
      try { dialog.showModal(); } catch { dialog.setAttribute('open', ''); }
    }
  }

  function startSession() {
    const queue = currentQueue();
    if (!queue.length) {
      refresh();
      return;
    }
    session = {
      queue,
      index: 0,
      reviewed: [],
      answered: false,
      choice: -1,
      correct: false
    };
    showDialog();
    renderSession(true);
  }

  function setSessionProgress(progress, label, count = session.queue.length) {
    progress.replaceChildren();
    const top = element('div', 'recall-progress-top');
    top.append(element('span', undefined, label), element('span', undefined, `CARD ${Math.min(session.index + 1, count)} OF ${count}`));
    const bar = element('div', 'recall-progress-bar');
    const fill = element('span');
    fill.style.width = `${Math.round(((session.index + 1) / count) * 100)}%`;
    bar.append(fill);
    progress.append(top, bar);
  }

  function renderSession(focusPrimary = false) {
    if (!session) return;
    stage.replaceChildren();
    if (session.index >= session.queue.length) {
      renderRecap(focusPrimary);
      return;
    }
    const card = session.queue[session.index];
    if (!card) {
      session.index += 1;
      renderSession(focusPrimary);
      return;
    }
    const saved = state.cards?.[card.id] || {};
    const open = isOpenRecallCard(card);
    const kindLabel = recallCardKindLabel(card.kind);
    const progress = element('div', 'recall-progress');
    setSessionProgress(progress, kindLabel || (saved.reviewedAt ? 'DUE REVIEW' : 'NEW CARD'));
    const article = element('article', 'recall-card');
    const source = element('div', 'recall-source');
    const sourceLink = element('a', 'recall-source-link', `${card.trackTitle || 'Lesson'} · ${card.lessonTitle}`);
    const href = sourceHref(card, language);
    if (href) sourceLink.href = href;
    source.append(element('span', 'recall-source-dot'), sourceLink);
    const question = element('h3', 'recall-question', card.question);
    question.id = `${deckId}-question`;
    question.tabIndex = -1;
    article.setAttribute('aria-labelledby', question.id);
    const options = element('div', 'recall-options');
    if (open) {
      const panel = element('div', 'recall-open');
      const lead = element('p', 'recall-open-lead', 'Answer from memory first. Say the idea, the line, or the rule out loud before revealing the reference.');
      panel.append(lead);
      if (session.answered) {
        const reference = element('div', 'recall-open-reference');
        reference.append(element('strong', undefined, 'Reference'), element('p', undefined, card.answerText || card.explain || ''));
        if (card.href) {
          const link = element('a', 'recall-small-link', 'Open the source →');
          link.href = card.href;
          reference.append(link);
        }
        panel.append(reference);
      } else {
        panel.append(button('Reveal the reference', 'recall-primary-button', () => {
          session.answered = true;
          session.choice = -1;
          session.correct = true;
          renderSession(true);
        }));
      }
      article.append(source, question, panel);
    } else {
      card.options.forEach((option, index) => {
      const choice = button('', 'recall-option', () => answerCard(card, index));
      choice.dataset.answer = String(index);
      choice.append(element('b', undefined, String.fromCharCode(65 + index)), element('span', undefined, option));
      if (session.answered) {
        choice.disabled = true;
        if (index === card.answer) choice.classList.add('is-correct');
        if (index === session.choice && index !== card.answer) choice.classList.add('is-wrong');
        if (index === session.choice) choice.classList.add('is-chosen');
      }
        options.append(choice);
      });
      article.append(source, question, options);
    }

    if (session.answered) {
      const result = element('section', 'recall-reveal');
      const resultLine = element('p', 'recall-result ' + (session.correct ? 'is-correct' : 'is-wrong'));
      resultLine.append(
        element('span', undefined, session.correct ? '✓' : '×'),
        document.createTextNode(open
          ? ' Compared with the reference.'
          : session.correct ? ' Recalled it.' : ` Not quite — ${String.fromCharCode(65 + card.answer)} is the answer.`)
      );
      resultLine.setAttribute('role', 'status');
      result.append(resultLine);
      if (card.explain && !open) result.append(element('p', 'recall-explain', card.explain));
      const noteLabel = element('label', 'recall-note');
      noteLabel.append(element('span', undefined, 'Explain the why in one line (optional)'));
      const note = document.createElement('textarea');
      note.rows = 2;
      note.value = saved.note || '';
      note.placeholder = 'Say it back in your own words.';
      note.setAttribute('aria-label', 'Your explanation for this recall card');
      note.addEventListener('input', () => {
        setRecallNote(state, card.id, note.value);
        clearTimeout(noteTimer);
        noteTimer = setTimeout(() => saveRecallState(storage, state), 180);
      });
      noteLabel.append(note);
      const sourceActions = element('div', 'recall-source-actions');
      if (href) {
        const lesson = element('a', 'recall-small-link', 'Open the source lesson →');
        lesson.href = href;
        sourceActions.append(lesson);
      }
      result.append(noteLabel, sourceActions);

      const ratingWrap = element('section', 'recall-rating-wrap');
      ratingWrap.append(element('p', 'recall-rating-label', session.correct ? 'How did that feel?' : 'A miss brings it back soon.'));
      const ratings = element('div', 'recall-ratings');
      RECALL_RATINGS.forEach((rating, index) => {
        const ratingButton = button('', 'recall-rating', () => rateCard(card, rating));
        ratingButton.dataset.rating = rating.id;
        ratingButton.style.setProperty('--rating-index', String(index));
        const nextInterval = previewReviewInterval(state, card.id, rating.id);
        if (!session.correct) {
          ratingButton.disabled = rating.id !== 'again';
          ratingButton.title = 'A miss brings this card back soon.';
        }
        ratingButton.append(
          element('span', 'recall-rating-name', rating.label),
          element('span', 'recall-rating-interval', nextInterval ? formatRecallInterval(nextInterval) : rating.interval),
          element('small', 'recall-rating-blurb', rating.blurb)
        );
        ratings.append(ratingButton);
      });
      ratingWrap.append(ratings);
      result.append(ratingWrap);
      article.append(result);
    }

    const footer = element('div', 'recall-card-foot');
    const skip = button(session.answered ? 'Skip to next' : 'Skip this card', 'recall-quiet-button', skipCard);
    const end = button('End session', 'recall-quiet-button', () => dialog.close());
    footer.append(skip, end);
    article.append(footer);
    stage.append(progress, article);
    if (session.answered && focusPrimary) {
      requestAnimationFrame(() => stage.querySelector('.recall-rating')?.focus());
    } else if (focusPrimary) {
      requestAnimationFrame(() => question.focus({preventScroll: true}));
    }
  }

  function answerCard(card, index) {
    if (!session || session.answered || isOpenRecallCard(card)) return;
    if (!Number.isInteger(index) || index < 0 || index >= (card.options?.length || 0)) return;
    session.answered = true;
    session.choice = index;
    session.correct = index === card.answer;
    const answeredAt = Date.now();
    recordRecallChoice(state, card.id, index, session.correct, undefined, {fingerprint: questionFingerprint(card.question)});
    recordRecallEvidence(storage, card, {result: session.correct ? 'pass' : 'fail', attempt: String(answeredAt), now: answeredAt});
    saveRecallState(storage, state);
    renderSession(true);
  }

  function rateCard(card, rating) {
    if (!session?.answered) return;
    const chosen = session.correct ? rating : RECALL_RATINGS[0];
    clearTimeout(noteTimer);
    const ratedAt = Date.now();
    reviewRecallCard(state, card.id, chosen.id, undefined, {fingerprint: questionFingerprint(card.question), result: session.correct && chosen.id !== 'again' ? 'correct' : 'wrong'});
    if (isOpenRecallCard(card)) {
      recordRecallEvidence(storage, card, {result: chosen.id === 'again' ? 'fail' : 'pass', attempt: String(ratedAt), now: ratedAt});
    }
    saveRecallState(storage, state);
    session.reviewed.push({
      id: card.id,
      rating: chosen.id,
      correct: session.correct
    });
    session.index += 1;
    session.answered = false;
    session.choice = -1;
    session.correct = false;
    renderSession(true);
  }

  function skipCard() {
    if (!session) return;
    clearTimeout(noteTimer);
    saveRecallState(storage, state);
    session.index += 1;
    session.answered = false;
    session.choice = -1;
    session.correct = false;
    renderSession(true);
  }

  function renderRecap(focusPrimary = false) {
    const summary = recallSummary(state, cards, {completedIds, scope});
    const reviewed = session.reviewed.length;
    const recalled = session.reviewed.filter(item => item.correct).length;
    const again = session.reviewed.filter(item => item.rating === 'again').length;
    const shell = element('section', 'recall-recap');
    shell.append(element('span', 'recall-recap-mark', reviewed ? '✦' : '◇'));
    const kicker = element('p', 'recall-dialog-kicker', reviewed ? 'LOOP COMPLETE' : 'A CLEAN STOP');
    const heading = element('h3', undefined, reviewed ? 'You made recall visible.' : 'Nothing scheduled, nothing lost.');
    heading.id = `${deckId}-recap-title`;
    const copy = element('p', 'recall-recap-copy');
    copy.textContent = reviewed
      ? `${reviewed} card${reviewed === 1 ? '' : 's'} reviewed · ${recalled} recalled${again ? ` · ${again} bring${again === 1 ? 's' : ''} back soon` : ''}. Next review ${formatNextDue(Date.now(), summary.nextDueAt)}.`
      : 'Skip a card when you want to come back later. Nothing is marked done until you rate it.';
    shell.append(kicker, heading, copy);
    const recapHistory = initHistory('Your recall pulse');
    paintHistory(recapHistory, summary.history, 'Your recall pulse');
    const recapActions = element('div', 'recall-recap-actions');
    const back = button('Back to the page', 'recall-primary-button', () => dialog.close());
    const remaining = Math.min(RECALL_SESSION_LIMIT, summary.due + summary.new);
    const againButton = button(remaining ? `Review ${remaining} more` : 'Nothing left today', 'recall-quiet-button', () => startSession());
    againButton.disabled = remaining === 0;
    recapActions.append(back, againButton);
    if (nextHref) {
      const next = element('a', 'recall-next-link recall-next-link--recap', `${nextLabel} →`);
      next.href = nextHref;
      recapActions.append(next);
    }
    shell.append(recapHistory, recapActions);
    stage.append(shell);
    if (focusPrimary) requestAnimationFrame(() => back.focus());
  }

  function onRecallUpdated() {
    if (!host.isConnected) return;
    clearTimeout(noteTimer);
    saveRecallState(storage, state);
    state = loadRecallState(storage);
    refresh();
  }

  function close() {
    clearTimeout(noteTimer);
    saveRecallState(storage, state);
    if (dialog.open) dialog.close();
    else dialog.removeAttribute('open');
  }

  closeButton.addEventListener('click', close);
  dialog.addEventListener('click', event => {
    if (event.target === dialog) close();
  });
  dialog.addEventListener('close', () => {
    clearTimeout(noteTimer);
    saveRecallState(storage, state);
    session = null;
    refresh();
  });
  dialog.addEventListener('cancel', () => {
    clearTimeout(noteTimer);
  });
  dialog.addEventListener('keydown', event => {
    if (!session?.answered || event.target.closest?.('textarea, input, select, a')) return;
    const index = Number(event.key) - 1;
    if (Number.isInteger(index) && index >= 0 && index < RECALL_RATINGS.length) {
      event.preventDefault();
      stage.querySelectorAll('.recall-rating')[index]?.click();
    }
  });

  window.addEventListener(RECALL_UPDATED_EVENT, onRecallUpdated);
  const connectionWatcher = setInterval(() => {
    if (host.isConnected) return;
    window.removeEventListener(RECALL_UPDATED_EVENT, onRecallUpdated);
    clearInterval(connectionWatcher);
    clearTimeout(noteTimer);
  }, 1200);

  refresh();
  return {
    get state() { return state; },
    get cards() { return cards; },
    start: startSession,
    refresh,
    destroy() {
      window.removeEventListener(RECALL_UPDATED_EVENT, onRecallUpdated);
      clearInterval(connectionWatcher);
      clearTimeout(noteTimer);
      close();
      host.replaceChildren();
    }
  };
}
