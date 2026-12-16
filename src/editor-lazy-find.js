if (globalThis.__cfRouteStyles?.ensureLazy) await globalThis.__cfRouteStyles.ensureLazy();
// The find and replace panel is created only when the learner opens it.
// It owns the panel DOM, matching and replacement while editor.js keeps the
// synchronous typing core and public API.
import { findMatches, matchIndexAt, nextMatch, replaceMatches } from './find-replace.js';

export function mountFindUi({ root, input, nextOccurrence, getCommandJournal, insertText, announceValueChange, scheduleHints, resetTyping }) {
  const replaceBar = document.createElement('div');
  replaceBar.className = 'code-replace-bar';
  replaceBar.hidden = true;
  replaceBar.setAttribute('role', 'dialog');
  replaceBar.setAttribute('aria-label', 'Find and replace');
  const findRow = document.createElement('div');
  findRow.className = 'code-replace-row';
  const findInput = document.createElement('input');
  findInput.className = 'code-replace-input code-replace-find';
  findInput.type = 'search';
  findInput.spellcheck = false;
  findInput.setAttribute('aria-label', 'Find text');
  findInput.placeholder = 'find…';
  const replaceCount = document.createElement('span');
  replaceCount.className = 'code-replace-count';
  replaceCount.setAttribute('aria-live', 'polite');
  const caseToggle = document.createElement('label');
  caseToggle.className = 'code-replace-toggle';
  caseToggle.title = 'Match case';
  const caseBox = document.createElement('input');
  caseBox.type = 'checkbox';
  caseBox.setAttribute('aria-label', 'Match case');
  const caseText = document.createElement('span');
  caseText.textContent = 'Aa';
  caseToggle.append(caseBox, caseText);
  const wordToggle = document.createElement('label');
  wordToggle.className = 'code-replace-toggle';
  wordToggle.title = 'Whole word';
  const wordBox = document.createElement('input');
  wordBox.type = 'checkbox';
  wordBox.setAttribute('aria-label', 'Whole word');
  const wordText = document.createElement('span');
  wordText.textContent = 'Word';
  wordToggle.append(wordBox, wordText);
  const replaceClose = document.createElement('button');
  replaceClose.type = 'button';
  replaceClose.className = 'code-replace-close';
  replaceClose.setAttribute('aria-label', 'Close find and replace');
  replaceClose.textContent = '×';
  findRow.append(findInput, replaceCount, caseToggle, wordToggle, replaceClose);
  const replaceRow = document.createElement('div');
  replaceRow.className = 'code-replace-row';
  const replaceInput = document.createElement('input');
  replaceInput.className = 'code-replace-input code-replace-value';
  replaceInput.type = 'text';
  replaceInput.spellcheck = false;
  replaceInput.setAttribute('aria-label', 'Replacement text');
  replaceInput.placeholder = 'replace with…';
  const replaceButton = document.createElement('button');
  replaceButton.type = 'button';
  replaceButton.className = 'code-replace-apply';
  replaceButton.textContent = 'Replace';
  const replaceAllButton = document.createElement('button');
  replaceAllButton.type = 'button';
  replaceAllButton.className = 'code-replace-all';
  replaceAllButton.textContent = 'Replace all';
  replaceRow.append(replaceInput, replaceButton, replaceAllButton);
  replaceBar.append(findRow, replaceRow);
  root.append(replaceBar);
  let replaceRanges = [];

  const closeReplace = ({focus = true} = {}) => {
    replaceBar.hidden = true;
    replaceRanges = [];
    replaceCount.textContent = '';
    replaceButton.disabled = true;
    replaceAllButton.disabled = true;
    if (focus) input.focus();
  };
  const refreshMatches = ({select = false, from = input.selectionStart} = {}) => {
    const query = findInput.value;
    replaceRanges = query ? findMatches(input.value, query, {matchCase: caseBox.checked, wholeWord: wordBox.checked}) : [];
    const count = replaceRanges.length;
    replaceCount.textContent = !query ? '' : count ? `${count} match${count === 1 ? '' : 'es'}` : 'No matches';
    replaceButton.disabled = !count;
    replaceAllButton.disabled = !count;
    if (select && count) {
      const picked = nextMatch(replaceRanges, from, 1);
      if (picked) input.setSelectionRange(picked.start, picked.end);
    }
    return replaceRanges;
  };
  const selectMatch = direction => {
    if (!refreshMatches().length) return false;
    const caret = direction < 0 ? input.selectionStart : input.selectionEnd;
    const picked = nextMatch(replaceRanges, caret, direction);
    if (!picked) return false;
    input.focus();
    input.setSelectionRange(picked.start, picked.end);
    findInput.focus();
    return true;
  };
  const openFindReplace = ({focusReplace = false} = {}) => {
    const wasHidden = replaceBar.hidden;
    replaceBar.hidden = false;
    if (wasHidden) {
      const selected = input.value.slice(input.selectionStart, input.selectionEnd);
      const occurrence = selected ? null : nextOccurrence(input.value, input.selectionStart);
      findInput.value = selected || (occurrence ? input.value.slice(occurrence.start, occurrence.end) : '');
      wordBox.checked = /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(findInput.value);
    }
    refreshMatches();
    if (replaceRanges.length) {
      const picked = nextMatch(replaceRanges, input.selectionStart, 1);
      if (picked) input.setSelectionRange(picked.start, picked.end);
    }
    const target = focusReplace ? replaceInput : findInput;
    target.focus();
    target.select();
    return true;
  };
  const replaceOne = () => {
    if (!refreshMatches().length) return false;
    const selected = matchIndexAt(replaceRanges, input.selectionStart, input.selectionEnd);
    const range = selected >= 0 ? replaceRanges[selected] : nextMatch(replaceRanges, input.selectionStart, 1);
    if (!range) return false;
    const before = input.value;
    input.focus();
    input.setSelectionRange(range.start, range.end);
    insertText(replaceInput.value);
    const caret = range.start + replaceInput.value.length;
    input.setSelectionRange(caret, caret);
    getCommandJournal().record(before, input.value);
    resetTyping();
    announceValueChange();
    findInput.focus();
    refreshMatches({select: true, from: caret});
    return true;
  };
  const applyReplaceAll = () => {
    if (!refreshMatches().length) return false;
    const before = input.value;
    const result = replaceMatches(before, replaceRanges, replaceInput.value);
    if (!result.changed) return false;
    input.focus();
    input.setSelectionRange(0, before.length);
    insertText(result.text);
    input.setSelectionRange(result.selectionStart, result.selectionEnd);
    getCommandJournal().record(before, input.value);
    resetTyping();
    closeReplace();
    announceValueChange();
    return true;
  };

  findInput.addEventListener('input', () => refreshMatches({select: true}));
  caseBox.addEventListener('change', () => refreshMatches({select: true}));
  wordBox.addEventListener('change', () => refreshMatches({select: true}));
  findInput.addEventListener('keydown', event => {
    if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); closeReplace(); return; }
    if (event.key === 'Enter') { event.preventDefault(); event.stopPropagation(); selectMatch(event.shiftKey ? -1 : 1); }
  });
  replaceInput.addEventListener('keydown', event => {
    if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); closeReplace(); return; }
    if (event.key === 'Enter') {
      event.preventDefault();
      event.stopPropagation();
      if (event.ctrlKey || event.metaKey) applyReplaceAll(); else replaceOne();
    }
  });
  replaceBar.addEventListener('keydown', event => {
    if ((event.ctrlKey || event.metaKey) && !event.altKey && event.key.toLowerCase() === 'f') {
      event.preventDefault(); event.stopPropagation(); findInput.focus(); findInput.select();
    }
  });
  replaceButton.addEventListener('click', replaceOne);
  replaceAllButton.addEventListener('click', applyReplaceAll);
  replaceClose.addEventListener('click', () => closeReplace());

  return {
    open: openFindReplace,
    close: closeReplace,
    isOpen: () => !replaceBar.hidden,
    refresh: refreshMatches,
    destroy() { replaceBar.remove(); }
  };
}
