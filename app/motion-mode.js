if (globalThis.__cfRouteStyles?.ensureLazy) await globalThis.__cfRouteStyles.ensureLazy();
// Motion mode: a persistent, opt-in hand-holding layer.
//
// The guide is deliberately non-modal. It keeps one concrete next move in
// view, follows the learner across routes, and always offers a way back to the
// trail if they wander. It never locks navigation and never hides the rest of
// the workspace behind a step.

import {
  MOTION_STORAGE_KEY,
  MOTION_TRAILS,
  advanceMotionState,
  isTrailComplete,
  matchesStepRoute,
  motionPrimaryLabel,
  normalizeMotionState,
  routeFacts,
  stepIsDone,
  syncStepIndex,
  trailById
} from './motion-mode-model.js';

let controller = null;

export function mountMotionMode(button) {
  if (controller) {
    controller.attach(button);
    return controller;
  }
  controller = createController(button);
  return controller;
}

function createController(button) {
  const query = new URLSearchParams(location.search);
  let state = normalizeMotionState(readState());
  if (query.get('motion') === '1') {
    state.active = true;
    state.collapsed = false;
    writeState(state);
    query.delete('motion');
    const clean = `${location.pathname}${query.toString() ? `?${query}` : ''}${location.hash}`;
    history.replaceState(null, '', clean);
  }

  let panel = null;
  let rescueOpen = false;
  let notice = '';
  let targetTimer = 0;
  const spotlightTimers = [];
  let buttonElement = button;

  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)');
  const facts = () => routeFacts(location.href);
  const trail = () => trailById(state.trailId);
  const currentStep = () => trail().steps[state.stepIndex];

  function readState() {
    try {
      return JSON.parse(localStorage.getItem(MOTION_STORAGE_KEY) || 'null');
    } catch {
      return null;
    }
  }

  function writeState(next = state) {
    try {
      localStorage.setItem(MOTION_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Private-mode storage failures must not break navigation.
    }
  }

  function setState(next) {
    state = normalizeMotionState(next);
    writeState();
    applyButton();
    document.body.classList.toggle('motion-mode-active', state.active);
  }

  function attach(nextButton) {
    if (nextButton) buttonElement = nextButton;
    applyButton();
    if (state.active) {
      ensurePanel();
      render();
    }
  }

  function applyButton() {
    if (!buttonElement) return;
    buttonElement.classList.toggle('is-active', state.active);
    buttonElement.setAttribute('aria-pressed', String(state.active));
    buttonElement.setAttribute('aria-expanded', String(state.active && !state.collapsed));
    buttonElement.title = state.active
      ? 'Motion mode is on (Alt+M)'
      : 'Open Motion mode (Alt+M)';
    buttonElement.dataset.motionActive = state.active ? 'true' : 'false';
  }

  function ensurePanel() {
    if (panel?.isConnected) return panel;
    panel = document.createElement('aside');
    panel.id = 'motion-guide';
    panel.className = 'motion-panel';
    panel.tabIndex = -1;
    panel.setAttribute('aria-label', 'Motion mode guide');
    panel.addEventListener('keydown', event => {
      if (event.key !== 'Escape') return;
      event.stopPropagation();
      if (rescueOpen) {
        rescueOpen = false;
        render();
        return;
      }
      close();
    });
    document.body.append(panel);
    if (buttonElement) buttonElement.setAttribute('aria-controls', 'motion-guide');
    return panel;
  }

  function removePanel() {
    spotlightTimers.splice(0).forEach(timer => clearTimeout(timer));
    panel?.remove();
    panel = null;
  }

  function open({focus = true} = {}) {
    rescueOpen = false;
    notice = '';
    prepareForOpen();
    setState({...state, active: true, collapsed: false});
    ensurePanel();
    render();
    if (focus) requestAnimationFrame(() => panel?.focus({preventScroll: true}));
  }

  function prepareForOpen() {
    if (state.trailPinned || state.done.length) return;
    // A stored step is a held place, even if the learner has not marked it
    // visited yet. Do not reinterpret their position from the current route.
    if (state.stepIndex > 0) {
      state = normalizeMotionState({...state, trailPinned: true});
      writeState();
      return;
    }
    const route = facts();
    const matchingTrails = MOTION_TRAILS.filter(candidate =>
      candidate.steps.some(step => step.kind !== 'CLOSE' && matchesStepRoute(step, route))
    );
    const preferred = matchingTrails.find(candidate => candidate.language === route.params.language)
      || matchingTrails[0]
      || (route.params.language === 'rust' ? trailById('rust') : trailById('foundations'));
    const selected = preferred;
    const matching = selected.steps.findIndex(step => matchesStepRoute(step, route));
    state = normalizeMotionState({
      ...state,
      trailId: selected.id,
      stepIndex: matching >= 0 ? matching : 0,
      // The first route-aware choice becomes the held direction. Reopening a
      // page must not silently move the learner back to the map.
      trailPinned: matchingTrails.length > 0
    });
    writeState();
  }

  function close() {
    rescueOpen = false;
    notice = '';
    setState({...state, active: false});
    removePanel();
    const target = buttonElement;
    if (target) requestAnimationFrame(() => target.focus({preventScroll: true}));
  }

  function toggle() {
    if (state.active) close();
    else open();
  }

  function collapse() {
    setState({...state, collapsed: !state.collapsed});
    render();
    requestAnimationFrame(() => {
      const focusTarget = state.collapsed
        ? panel?.querySelector('.motion-expand')
        : panel?.querySelector('.motion-collapse');
      focusTarget?.focus({preventScroll: true});
    });
  }

  function syncToPage() {
    const synced = syncStepIndex(state, trail(), facts());
    if (synced !== state) setState(synced);
  }

  function render() {
    if (!state.active) {
      removePanel();
      return;
    }
    const focusWasInside = !!panel?.contains(document.activeElement);
    const element = ensurePanel();
    const selected = trail();
    const step = currentStep();
    const complete = isTrailComplete(state, selected);
    const route = facts();
    const onPage = !!step && matchesStepRoute(step, route);
    const last = selected.steps.length - 1;
    const position = Math.min(selected.steps.length, state.stepIndex + 1);
    const doneCount = selected.steps.filter(item => stepIsDone(state, item)).length;
    const offTrail = !complete && !onPage && state.stepIndex !== last;
    const started = state.done.length > 0;

    element.classList.toggle('is-collapsed', state.collapsed);
    element.setAttribute('aria-expanded', String(!state.collapsed));
    element.replaceChildren();

    const head = document.createElement('header');
    head.className = 'motion-head';
    const heading = document.createElement('div');
    heading.className = 'motion-heading';
    const kicker = document.createElement('p');
    kicker.className = 'motion-kicker';
    kicker.textContent = 'MOTION MODE';
    const title = document.createElement('h2');
    title.id = 'motion-title';
    title.textContent = complete
      ? 'You reached the end.'
      : offTrail && started
        ? 'You are exploring.'
        : 'One clear next move.';
    heading.append(kicker, title);
    const headActions = document.createElement('div');
    headActions.className = 'motion-head-actions';
    const collapseButton = document.createElement('button');
    collapseButton.type = 'button';
    collapseButton.className = state.collapsed ? 'motion-expand' : 'motion-collapse';
    collapseButton.setAttribute('aria-label', state.collapsed ? 'Open Motion guide' : 'Minimize Motion guide');
    collapseButton.setAttribute('aria-expanded', String(!state.collapsed));
    collapseButton.textContent = state.collapsed ? 'Open' : '–';
    collapseButton.addEventListener('click', collapse);
    const closeButton = document.createElement('button');
    closeButton.type = 'button';
    closeButton.className = 'motion-close';
    closeButton.setAttribute('aria-label', 'Leave Motion mode');
    closeButton.textContent = '✕';
    closeButton.addEventListener('click', close);
    headActions.append(collapseButton, closeButton);
    head.append(heading, headActions);
    element.append(head);

    if (state.collapsed) {
      const summary = document.createElement('div');
      summary.className = 'motion-collapsed-summary';
      const summaryText = document.createElement('p');
      summaryText.textContent = complete
        ? 'You reached the end. Every direction is still open.'
        : offTrail && started
          ? `Off the trail at ${pageLabel()}.`
          : `Stop ${position} of ${selected.steps.length} · ${step?.title || 'Ready'}`;
      summary.append(summaryText);
      element.append(summary);
      return;
    }

    const progress = document.createElement('div');
    progress.className = 'motion-progress';
    const progressTop = document.createElement('div');
    progressTop.className = 'motion-progress-top';
    const progressLabel = document.createElement('span');
    progressLabel.textContent = complete
      ? 'TRAIL END'
      : `STOP ${position} OF ${selected.steps.length}`;
    const progressCount = document.createElement('span');
    progressCount.textContent = `${doneCount} / ${selected.steps.length} visited`;
    progressTop.append(progressLabel, progressCount);
    const meter = document.createElement('div');
    meter.className = 'motion-meter';
    meter.setAttribute('role', 'progressbar');
    meter.setAttribute('aria-label', 'Motion trail progress');
    meter.setAttribute('aria-valuemin', '0');
    meter.setAttribute('aria-valuemax', String(selected.steps.length));
    meter.setAttribute('aria-valuenow', String(doneCount));
    const fill = document.createElement('i');
    fill.style.width = `${Math.round((doneCount / selected.steps.length) * 100)}%`;
    meter.append(fill);
    progress.append(progressTop, meter);
    element.append(progress);

    const direction = document.createElement('label');
    direction.className = 'motion-direction';
    const directionLabel = document.createElement('span');
    directionLabel.textContent = 'DIRECTION';
    const directionSelect = document.createElement('select');
    directionSelect.setAttribute('aria-label', 'Choose a Motion direction');
    for (const candidate of MOTION_TRAILS) {
      const option = document.createElement('option');
      option.value = candidate.id;
      option.textContent = candidate.short;
      option.selected = candidate.id === selected.id;
      directionSelect.append(option);
    }
    directionSelect.addEventListener('change', () => {
      const next = trailById(directionSelect.value);
      rescueOpen = false;
      notice = '';
      setState({...state, trailId: next.id, stepIndex: 0, done: [], trailPinned: true});
      render();
    });
    direction.append(directionLabel, directionSelect);
    element.append(direction);

    const trailCopy = document.createElement('p');
    trailCopy.className = 'motion-trail-copy';
    trailCopy.textContent = selected.blurb;
    element.append(trailCopy);

    if (notice) {
      const noticeNode = document.createElement('p');
      noticeNode.className = 'motion-notice';
      noticeNode.setAttribute('role', 'status');
      noticeNode.textContent = notice;
      element.append(noticeNode);
    }

    if (complete) element.append(completionCard());
    else if (step) element.append(stepCard(step, {onPage, offTrail, started}));

    if (rescueOpen) element.append(rescueCard(step, complete));

    const footer = document.createElement('footer');
    footer.className = 'motion-footer';
    const note = document.createElement('p');
    note.textContent = 'A guide, not a lock. Every page stays open.';
    const footerActions = document.createElement('div');
    footerActions.className = 'motion-footer-actions';
    const allPaths = document.createElement('a');
    allPaths.href = './learning-paths.html';
    allPaths.textContent = 'All paths';
    const leave = document.createElement('button');
    leave.type = 'button';
    leave.textContent = 'Leave Motion';
    leave.addEventListener('click', close);
    footerActions.append(allPaths, leave);
    footer.append(note, footerActions);
    element.append(footer);

    // Next/Back/direction changes rebuild the panel. If the learner was
    // keyboarding inside it, keep focus in the guide instead of dropping it
    // onto <body> and losing Escape/Tab context.
    if (focusWasInside) {
      window.setTimeout(() => {
        if (!state.active || !panel) return;
        const nextFocus = panel.querySelector('.motion-primary, .motion-expand, .motion-collapse');
        nextFocus?.focus({preventScroll: true});
      }, 0);
    }
  }

  function pageLabel() {
    const heading = document.querySelector('main h1, main h2, h1');
    const text = heading?.textContent?.trim() || document.title.split('—')[0].trim();
    return text || 'this page';
  }

  function markVisited(step) {
    if (!step || stepIsDone(state, step)) return;
    setState({...state, done: [...state.done, step.id]});
    render();
  }

  function stepCard(step, {onPage, offTrail, started}) {
    const card = document.createElement('section');
    card.className = 'motion-step';
    card.setAttribute('aria-labelledby', 'motion-step-title');
    card.setAttribute('aria-live', 'polite');

    const top = document.createElement('div');
    top.className = 'motion-step-top';
    const kind = document.createElement('span');
    kind.className = 'motion-step-kind';
    kind.textContent = step.kind;
    top.append(kind);
    if (stepIsDone(state, step)) {
      const visited = document.createElement('span');
      visited.className = 'motion-visited';
      visited.textContent = '✓ visited';
      top.append(visited);
    }
    const title = document.createElement('h3');
    title.id = 'motion-step-title';
    title.textContent = step.title;
    const body = document.createElement('p');
    body.className = 'motion-step-body';
    body.textContent = step.body;
    card.append(top, title, body);

    if (offTrail) {
      const context = document.createElement('p');
      context.className = 'motion-step-context';
      context.textContent = started
        ? `You are at ${pageLabel()}. The trail is still here, and Motion kept your place at “${step.title}”. Choose another direction above, or continue when you are ready.`
        : `You are at ${pageLabel()}. The trail is still here; start here when you are ready. Choose another direction above, or continue; nothing is locked.`;
      card.append(context);
    }

    const primary = document.createElement('button');
    primary.type = 'button';
    primary.className = 'motion-primary';
    const isFinal = state.stepIndex === trail().steps.length - 1;
    const visited = stepIsDone(state, step);
    primary.textContent = motionPrimaryLabel({step, isFinal, onPage, offTrail, started, visited});
    primary.addEventListener('click', () => {
      notice = '';
      if (isFinal) {
        advance();
      } else if (onPage) {
        // One action does the current stop, then becomes the next stop. The
        // visited mark makes the second phase explicit without a second CTA.
        if (visited) advance();
        else {
          markVisited(step);
          showStepTarget(step);
        }
      } else {
        navigateToStep(step);
      }
    });
    card.append(primary);

    if (!rescueOpen) {
      const stuck = document.createElement('button');
      stuck.type = 'button';
      stuck.className = 'motion-stuck';
      stuck.textContent = 'I’m stuck';
      stuck.setAttribute('aria-expanded', 'false');
      stuck.addEventListener('click', () => {
        rescueOpen = true;
        render();
        requestAnimationFrame(() => panel?.querySelector('.motion-rescue button')?.focus());
      });
      card.append(stuck);
    }
    return card;
  }

  function rescueCard(step, complete) {
    const card = document.createElement('section');
    card.className = 'motion-rescue';
    card.setAttribute('aria-label', 'Ways to get unstuck');
    const title = document.createElement('h3');
    title.textContent = 'Nothing is stuck. Pick a way forward.';
    const copy = document.createElement('p');
    copy.textContent = complete
      ? 'You reached the end of this trail. You can start another direction, browse the map, or leave Motion entirely.'
      : `Motion is holding “${step?.title || 'your place'}”. Every option below is a complete exit, not a dead end.`;
    const actions = document.createElement('div');
    actions.className = 'motion-rescue-actions';
    if (!complete) {
      const next = document.createElement('button');
      next.type = 'button';
      next.className = 'motion-primary';
      next.textContent = 'Take me to the next stop';
      next.addEventListener('click', () => {
        rescueOpen = false;
        advance();
      });
      actions.append(next);
    }
    const map = document.createElement('a');
    map.href = './learning-paths.html';
    map.textContent = 'Open the learning map';
    const restart = document.createElement('button');
    restart.type = 'button';
    restart.textContent = 'Start this direction over';
    restart.addEventListener('click', () => {
      rescueOpen = false;
      setState({...state, stepIndex: 0, done: []});
      render();
      navigateToStep(trail().steps[0]);
    });
    const home = document.createElement('a');
    home.href = './index.html';
    home.textContent = 'Open the workspace home';
    const exit = document.createElement('button');
    exit.type = 'button';
    exit.textContent = 'Leave Motion';
    exit.addEventListener('click', close);
    actions.append(map, restart, home, exit);
    card.append(title, copy, actions);
    return card;
  }

  function completionCard() {
    const selected = trail();
    const card = document.createElement('section');
    card.className = 'motion-complete';
    const label = document.createElement('p');
    label.className = 'motion-complete-label';
    label.textContent = 'STOP AND LOOK BACK';
    const title = document.createElement('h3');
    title.textContent = 'You reached the end of this trail.';
    const copy = document.createElement('p');
    copy.textContent = `${selected.title} has no more stops. Motion tracks the stops you visited, not your score. This is a stopping point, not a streak: keep the next step visible, choose another direction, or browse without the guide.`;
    const actions = document.createElement('div');
    actions.className = 'motion-complete-actions';
    const practice = document.createElement('button');
    practice.type = 'button';
    practice.className = 'motion-primary';
    practice.textContent = 'Practice another pattern';
    practice.addEventListener('click', () => {
      const practiceIndex = selected.steps.findIndex(step => step.id === 'practice');
      if (practiceIndex >= 0) {
        setState({...state, stepIndex: practiceIndex, done: []});
        render();
        navigateToStep(selected.steps[practiceIndex]);
      } else {
        location.assign('./problems-v2.html?mode=problem&language=javascript');
      }
    });
    const paths = document.createElement('a');
    paths.href = './learning-paths.html';
    paths.textContent = 'Browse all paths';
    const free = document.createElement('a');
    free.href = './index.html';
    free.textContent = 'Explore the workspace';
    actions.append(practice, paths, free);
    card.append(label, title, copy, actions);
    return card;
  }

  function advance() {
    rescueOpen = false;
    notice = '';
    const nextState = advanceMotionState(state, trail(), 1);
    setState(nextState);
    render();
    if (isTrailComplete(state, trail())) return;
    const nextStep = currentStep();
    // The closing reflection has a practice link, but arriving at it should
    // reveal the completion card, not immediately navigate away from it.
    if (nextStep && nextStep.kind !== 'CLOSE') showOrNavigate(nextStep);
  }

  function showOrNavigate(step) {
    if (!step?.href) return;
    if (matchesStepRoute(step, facts())) {
      showStepTarget(step);
      return;
    }
    navigateToStep(step);
  }

  function navigateToStep(step) {
    if (!step?.href) return;
    const next = new URL(step.href, location.href);
    const here = new URL(location.href);
    if (next.pathname === here.pathname && next.search === here.search) {
      showStepTarget(step);
      return;
    }
    location.assign(next.href);
  }

  function isVisible(element) {
    if (!element?.isConnected) return false;
    const style = getComputedStyle(element);
    const rect = element.getBoundingClientRect();
    return style.display !== 'none' && style.visibility !== 'hidden' && rect.width > 2 && rect.height > 2;
  }

  function revealLearnPane(target) {
    const pane = target.closest?.('.learn-workbench, .lesson-pane');
    if (!pane || isVisible(pane)) return false;
    const tabName = pane.classList.contains('learn-workbench') ? 'code' : 'lesson';
    const tab = [...document.querySelectorAll(`button[data-learn-tab="${tabName}"]`)]
      .find(button => getComputedStyle(button).display !== 'none' && button.getClientRects().length > 0);
    if (!tab || document.body.dataset.learnTab === tabName) return false;
    tab.click();
    return true;
  }

  function showStepTarget(step, attempt = 0) {
    if (attempt === 0) spotlightTimers.splice(0).forEach(timer => clearTimeout(timer));
    const target = findTarget(step);
    if (target && !isVisible(target)) {
      const details = target.closest('details');
      if (details) details.open = true;
      const revealed = revealLearnPane(target);
      if (attempt < 8) {
        spotlightTimers.push(window.setTimeout(() => {
          if (state.active) showStepTarget(step, attempt + 1);
        }, revealed ? 100 : 140));
        return;
      }
    }
    if (!target || !isVisible(target)) {
      fallbackFromMissing(step);
      return;
    }
    spotlight(target);
    // On a phone the guide is a bottom sheet. Once the learner asks to see
    // the work, get the sheet out of the way and leave the target readable.
    if (window.innerWidth <= 700 && !state.collapsed) {
      setState({...state, collapsed: true});
      render();
      window.setTimeout(() => {
        if (!state.active || !state.collapsed) return;
        panel?.querySelector('.motion-expand')?.focus({preventScroll: true});
      }, 0);
      requestAnimationFrame(() => target.scrollIntoView({
        behavior: reducedMotion?.matches ? 'auto' : 'smooth',
        block: 'center'
      }));
    }
    // The reading surface can mount its checkpoint after the first paint.
    // Re-find the target briefly so a later mount does not swallow the cue.
    for (const delay of [180, 450, 900]) {
      spotlightTimers.push(window.setTimeout(() => {
        if (!state.active || !panel) return;
        const fresh = findTarget(step);
        if (fresh && isVisible(fresh) && !fresh.classList.contains('motion-target')) spotlight(fresh);
      }, delay));
    }
    if (step.focus === 'lab') {
      // setTimeout rather than rAF: a route can open in a background tab,
      // where animation frames are paused but focus still needs to land.
      window.setTimeout(() => focusLab(step), 0);
    }
  }

  function focusLab(step, attempt = 0) {
    const target = findTarget(step);
    const lab = target?.classList?.contains('book-lab') || target?.classList?.contains('checkpoint')
      ? target
      : target?.closest('.book-lab, .checkpoint');
    if (lab) {
      const details = lab.closest('details');
      if (details) details.open = true;
      const editor = lab.querySelector('textarea');
      if (editor && isVisible(editor)) {
        editor.focus({preventScroll: true});
        if (document.activeElement === editor) return;
      }
    }
    // A deferred workbench mount can replace the editor just after the first
    // activation. Retry briefly so focus follows the mounted editor.
    if (attempt < 5) {
      spotlightTimers.push(window.setTimeout(() => {
        if (state.active) focusLab(step, attempt + 1);
      }, 130));
    }
  }

  function findTarget(step) {
    const raw = step.target || 'main';
    const selectors = raw.split(',');
    for (const selector of selectors) {
      const candidate = document.querySelector(selector.trim());
      if (!candidate) continue;
      if (step.focus === 'lab' && candidate.classList.contains('book-lab') && candidate.classList.contains('is-cleared')) continue;
      return candidate;
    }
    if (step.focus === 'lab') {
      const labs = [...document.querySelectorAll('.book-lab')];
      return labs.find(lab => !lab.classList.contains('is-cleared')) || labs[0] || null;
    }
    return null;
  }

  function fallbackFromMissing(step) {
    const selected = trail();
    const current = selected.steps.findIndex(candidate => candidate.id === step.id);
    const next = selected.steps[current + 1];
    notice = 'That stop is not mounted on this page. Opening the next useful stop.';
    if (!next) {
      render();
      return;
    }
    setState({...advanceMotionState(state, selected, 1), stepIndex: Math.max(0, current + 1)});
    render();
    if (next.href) navigateToStep(next);
  }

  function spotlight(target) {
    if (!target) return;
    document.querySelectorAll('.motion-target').forEach(element => element.classList.remove('motion-target'));
    // Keep the guide off the target when the target is in the right-hand
    // workbench. On phones the panel is a bottom sheet, so do not dock it.
    if (panel && window.innerWidth > 900) {
      const rect = target.getBoundingClientRect();
      panel.classList.toggle('is-left', rect.left + rect.width / 2 > window.innerWidth * .56);
    } else {
      panel?.classList.remove('is-left');
    }
    target.scrollIntoView({behavior: reducedMotion?.matches ? 'auto' : 'smooth', block: 'center'});
    target.classList.remove('motion-target');
    // Restart the visual cue if the same target is used twice.
    void target.offsetWidth;
    target.classList.add('motion-target');
    clearTimeout(targetTimer);
    targetTimer = window.setTimeout(() => target.classList.remove('motion-target'), 2800);
  }

  function keydown(event) {
    if (event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey && event.key.toLowerCase() === 'm') {
      event.preventDefault();
      toggle();
    }
  }

  function storage(event) {
    if (event.key !== MOTION_STORAGE_KEY) return;
    const next = normalizeMotionState(readState());
    state = next;
    applyButton();
    document.body.classList.toggle('motion-mode-active', state.active);
    if (state.active) {
      ensurePanel();
      render();
    } else {
      removePanel();
    }
  }

  document.addEventListener('keydown', keydown);
  window.addEventListener('storage', storage);
  document.body.classList.toggle('motion-mode-active', state.active);
  applyButton();
  if (state.active) {
    prepareForOpen();
    syncToPage();
    ensurePanel();
    render();
  }

  return {
    attach,
    toggle
  };
}
