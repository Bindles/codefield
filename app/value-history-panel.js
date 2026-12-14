let iterationCardPromise = null;
function loadIterationCard() {
  if (!iterationCardPromise) {
    iterationCardPromise = import('./iteration-card.js').then(module => module.iterationCard).catch(error => {
      iterationCardPromise = null;
      throw error;
    });
  }
  return iterationCardPromise;
}

export function createValueHistoryPanel() {
  let renderVersion = 0;
  const panel = document.createElement('section');
  panel.className = 'value-history-panel';
  panel.setAttribute('aria-label', 'Values during execution');
  const heading = document.createElement('strong');
  heading.textContent = 'Values during execution';
  const status = document.createElement('small');
  const focus = document.createElement('section');
  focus.className = 'cf-focus-card';
  focus.hidden = true;
  focus.setAttribute('aria-live', 'polite');
  const focusValues = {};
  for (const [key, label] of [['collection', 'collection'], ['iterator', 'iterator'], ['calc', 'calc'], ['result', 'result']]) {
    const row = document.createElement('div');
    row.className = 'cf-focus-row cf-focus-' + key;
    const caption = document.createElement('span');
    caption.className = 'cf-focus-label';
    caption.textContent = label;
    const value = document.createElement('code');
    value.className = 'cf-focus-value';
    row.append(caption, value);
    focus.append(row);
    focusValues[key] = value;
  }
  const list = document.createElement('div');
  list.className = 'value-history-list';
  list.tabIndex = 0;
  list.setAttribute('aria-label', 'Variable changes in execution order');
  panel.append(heading, status, focus, list);

  function setFocus(iteration) {
    const parent = iteration?.parent;
    const item = iteration?.item;
    const expression = iteration?.expression;
    const result = iteration?.result;
    const visible = Boolean(parent?.name && item && expression && result !== undefined && result !== null && result !== '');
    focus.hidden = !visible;
    if (!visible) {
      delete focus.dataset.result;
      return;
    }
    focusValues.collection.textContent = parent.name;
    focusValues.collection.title = parent.display || parent.name;
    focusValues.iterator.textContent = item.display;
    focusValues.iterator.title = item.name + ' = ' + item.display;
    focusValues.calc.textContent = expression;
    focusValues.calc.title = expression;
    focusValues.result.textContent = result;
    focus.dataset.result = result === 'true' || result === 'false' ? result : 'value';
    focus.setAttribute('aria-label', `Collection ${parent.name}; current ${item.name} ${item.display}; ${expression} returns ${result}`);
  }

  function clear(message) {
    renderVersion++;
    list.replaceChildren();
    setFocus(null);
    status.textContent = message;
  }
  function pending(autoRun) {
    if (list.childElementCount) {
      status.textContent = autoRun ? 'Previous run · updating…' : 'Previous run · auto-run paused';
    } else {
      status.textContent = autoRun ? 'Waiting for this run…' : 'Run code to see values';
    }
  }

  function show(entries, limited, iteration = undefined) {
    const version = ++renderVersion;
    const rows = new Map();
    for (const entry of entries) {
      let row = rows.get(entry.name);
      if (!row) {
        row = document.createElement('div');
        const name = document.createElement('b');
        name.textContent = entry.name;
        row.append(name);
        rows.set(entry.name, row);
      } else {
        row.append(' → ');
      }
      const value = document.createElement('code');
      value.textContent = entry.value;
      value.title = entry.line ? 'Observed at line ' + entry.line : 'At end of run';
      row.append(value);
    }
    if (iteration !== undefined) setFocus(iteration);
    list.replaceChildren(...rows.values());
    if (iteration) {
      void loadIterationCard().then(iterationCard => {
        if (version !== renderVersion) return;
        const block = iterationCard(iteration);
        if (block) list.prepend(block);
      }).catch(() => {});
    }
    status.textContent = limited ? 'Trace limit reached' : rows.size ? 'In order of change' : iteration ? 'Current iteration' : 'No values observed';
  }
  return {panel, show, setFocus, clear, pending};
}
