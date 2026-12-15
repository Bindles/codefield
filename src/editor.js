import { nextLineIndent, closerLineEdit, indentUnit, indentStepFor } from './indent.js';
import { completionContext } from './completion.js';
import { functionSuggestions } from './function-calls.js';
import { matchingBrackets, nextOccurrence, wordOccurrences, replaceAllRanges } from './brackets.js';
import { findMatches, matchIndexAt, nextMatch, replaceMatches } from './find-replace.js';
import { formatRange } from './format.js';
import { duplicateLines, indentLines, insertLineBelow, outdentLines } from './editing.js';
import {createEditJournal} from './edit-journal.js';
import {onRubyInferenceReady} from './languages/ruby.js';

const pairs = { '(': ')', '[': ']', '{': '}', '"': '"', "'": "'" };
const closing = /[)\]}"']/;
const editors = new Map();
let focusedEditor = null;
export function activeEditor() {
  if (focusedEditor?.isConnected && focusedEditor.getClientRects().length && editors.has(focusedEditor)) return editors.get(focusedEditor);
  return [...editors.entries()].find(([root]) => root.isConnected && root.getClientRects().length)?.[1] || null;
}

/** A small native-input editor. Language tokenizers are supplied separately. */
export function createEditor(target, options = {}) {
  const container = typeof target === 'string' ? document.querySelector(target) : target;
  if (!(container instanceof HTMLElement)) throw new Error('Editor target not found');
  const language = options.language || '';
  const root = document.createElement('div');
  root.className = 'code-editor';
  const editorTheme = document.documentElement.dataset.editorTheme;
  if (editorTheme) root.dataset.editorTheme = editorTheme;
  // Review markers are deliberately separate from the compiler/runtime error
  // line. A strict hint can sit on a line that runs fine, and a real error
  // still needs the stronger red treatment.
  const reviewLines = document.createElement('div');
  reviewLines.className = 'code-review-lines';
  reviewLines.setAttribute('aria-hidden', 'true');
  let reviewMarkers = [];
  let reviewNodes = new Map();
  const currentLine = document.createElement('div');
  currentLine.className = 'code-current-line';
  currentLine.setAttribute('aria-hidden', 'true');
  currentLine.hidden = true;
  const errorLine = document.createElement('div');
  errorLine.className = 'code-error-line';
  errorLine.setAttribute('aria-hidden', 'true');
  errorLine.hidden = true;
  const traceLine = document.createElement('div');
  traceLine.className = 'code-trace-line';
  traceLine.setAttribute('aria-hidden', 'true');
  traceLine.hidden = true;
  const gutter = document.createElement('pre');
  gutter.className = 'code-gutter';
  gutter.setAttribute('aria-hidden', 'true');
  root.append(reviewLines, errorLine, traceLine, currentLine, gutter);
  const input = document.createElement('textarea');
  input.className = 'code-input';
  input.setAttribute('aria-label', options.label || 'Code editor');
  input.spellcheck = false;
  input.autocapitalize = 'off';
  input.autocomplete = 'off';
  input.wrap = 'off';
  input.value = options.value ?? '';
  const commandJournal=createEditJournal();
  let restoringCommand=false;
  let typingCheckpoint=null;
  let display;
  if (options.tokenize) {
    root.classList.add('code-editor--highlighted');
    display = document.createElement('pre');
    display.className = 'code-highlight';
    display.setAttribute('aria-hidden', 'true');
    root.append(display);
  }
  let cachedTokenValue = null, cachedTokens = null;
  // At phone widths the editor shares the screen with the live runner. Keep
  // only odd line numbers so the gutter needs a fraction of its usual width;
  // blank lines preserve the line height for every row.
  const compactGutter = options.playground && typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia('(max-width: 430px)')
    : null;
  const renderGutter = () => {
    const lineCount = input.value.split('\n').length;
    const hideEven = !!compactGutter?.matches;
    gutter.textContent = Array.from({ length: lineCount }, (_, index) => hideEven && (index + 1) % 2 === 0 ? '' : index + 1).join('\n');
    gutter.scrollTop = input.scrollTop;
  };
  const onGutterModeChange = () => { renderGutter(); positionOverlays(); };
  compactGutter?.addEventListener?.('change', onGutterModeChange);
  const tokensFor = value => {
    if (value !== cachedTokenValue) {
      const tokens = [...options.tokenize(value)];
      cachedTokenValue = value;
      cachedTokens = tokens;
    }
    return cachedTokens;
  };
  root.append(input);
  container.append(root);
  let completion, completionItems = [], completionIndex = 0, completionRequest = 0, completionTimer, selectionTimer;
  let autoIndent = !!options.autoIndent;
  let formatOnEnter = options.formatOnEnter ?? !!language;
  let tabEscape = false, tabEscapeTimer;
  let hintFrame, renderedValue = null, renderedCaret = -1;
  let errorLineNumber = null;
  let traceLineNumber = null;
  if (options.complete) {
    completion = document.createElement('div');
    completion.className = 'code-completions';
    completion.hidden = true;
    completion.setAttribute('role', 'listbox');
    completion.setAttribute('aria-label', 'Method suggestions');
    completion.id = `code-completions-${Math.random().toString(36).slice(2)}`;
    input.setAttribute('aria-autocomplete', 'list');
    input.setAttribute('aria-controls', completion.id);
    input.setAttribute('aria-expanded', 'false');
    if (options.completionOverlay !== false) { root.classList.add('code-editor--completion-overlay'); root.append(completion); }
    else container.append(completion);
  }
  // Find and replace is one compact panel inside the editor. Ctrl+D does not
  // open it; Ctrl+D only advances the selection, like VS Code and LeetCode.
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
  const positionCompletion = () => {
    if (options.completionOverlay === false || !completion || completion.hidden) return;
    const style = getComputedStyle(input), mirror = document.createElement('div'), marker = document.createElement('span');
    Object.assign(mirror.style, { position: 'absolute', visibility: 'hidden', pointerEvents: 'none', whiteSpace: 'pre',
      font: style.font, letterSpacing: style.letterSpacing, tabSize: style.tabSize, padding: style.padding, top: '0', left: '0' });
    mirror.textContent = input.value.slice(0, input.selectionStart);
    marker.textContent = '\u200b'; mirror.append(marker); root.append(mirror);
    const parent = root.getBoundingClientRect(), position = marker.getBoundingClientRect();
    const lineHeight = parseFloat(style.lineHeight) || 20;
    const x = position.left - parent.left - input.scrollLeft, y = position.top - parent.top - input.scrollTop;
    const width = Math.min(460, Math.max(72, root.clientWidth - 16));
    completion.style.width = width + 'px';
    completion.style.left = Math.max(8, Math.min(x, root.clientWidth - width - 8)) + 'px';
    const height = Math.min(282, Math.floor(root.clientHeight * .6), completion.scrollHeight);
    completion.style.maxHeight = height + 'px';
    const below = y + lineHeight + 4, spaceBelow = root.clientHeight - below - 4;
    completion.style.top = (spaceBelow >= height ? below : Math.max(4, y - height - 4)) + 'px';
    mirror.remove();
  };
  const measureInput = () => {
    const style = getComputedStyle(input);
    return {
      lineHeight: parseFloat(style.lineHeight) || 26,
      paddingTop: parseFloat(style.paddingTop) || 16,
      paddingLeft: parseFloat(style.paddingLeft) || 0
    };
  };
  const placeLine = (node, line, metrics, {clip = false, left = false} = {}) => {
    if (!line) { node.hidden = true; return; }
    const top = metrics.paddingTop + (line - 1) * metrics.lineHeight - input.scrollTop;
    const outside = top + metrics.lineHeight < 0 || top > input.clientHeight;
    if (clip && outside) { node.hidden = true; return; }
    node.hidden = false;
    node.style.top = top + 'px';
    node.style.height = metrics.lineHeight + 'px';
    if (left) node.style.left = metrics.paddingLeft + 'px';
  };
  const positionOverlays = (metrics = null) => {
    if (options.highlightCurrentLine === false && !errorLineNumber && !traceLineNumber && !reviewNodes.size) {
      currentLine.hidden = errorLine.hidden = traceLine.hidden = true;
      return;
    }
    metrics ||= measureInput();
    if (options.highlightCurrentLine === false) currentLine.hidden = true;
    else placeLine(currentLine, input.value.slice(0, input.selectionStart).split('\n').length, metrics, {left: true});
    placeLine(errorLine, errorLineNumber, metrics, {clip: true});
    placeLine(traceLine, traceLineNumber, metrics, {clip: true});
    for (const [line, node] of reviewNodes) placeLine(node, line, metrics, {clip: true});
  };
  // Escape followed by Tab lets keyboard users leave an editor that traps Tab.
  const allowTabOut = () => {
    tabEscape = true;
    clearTimeout(tabEscapeTimer);
    tabEscapeTimer = setTimeout(() => { tabEscape = false; }, 1500);
  };
  const closeCompletion = (accepted = false, reason = '') => {
    completionRequest++;
    clearTimeout(completionTimer);
    if (!completion) return;
    completion.hidden = true;
    input.setAttribute('aria-expanded', 'false');
    input.removeAttribute('aria-activedescendant');
    options.onCompletionClose?.({accepted, reason});
  };
  const paintCompletion = () => {
    completion.replaceChildren();
    completionItems.forEach((item, index) => {
      const row = document.createElement('div');
      row.className = 'code-completion' + (index === completionIndex ? ' selected' : '');
      row.id = `${completion.id}-${index}`;
      row.dataset.method = item.label || '';
      row.setAttribute('role', 'option');
      row.setAttribute('aria-selected', String(index === completionIndex));
      const name = document.createElement('span'); name.textContent = item.display || item.label;
      const detail = document.createElement('small');
      const summary = item.description || item.detail || item.signature || item.insert || item.label;
      const context = [item.receiverType,item.returns].filter(Boolean).join(' → ');
      detail.textContent = summary;
      name.title = item.signature || item.label;
      if(context){
        const type = document.createElement('em');
        type.textContent = context;
        name.append(type);
      }
      row.title = [item.signature || item.label, context, summary].filter(Boolean).join('\n');
      row.setAttribute('aria-label',row.title);
      row.append(name, detail);
      row.addEventListener('mouseenter', () => {
        if (index !== completionIndex) {
          completionIndex = index;
          for (const [rowIndex, element] of [...completion.children].entries()) {
            element.classList.toggle('selected', rowIndex === index);
            element.setAttribute('aria-selected', String(rowIndex === index));
          }
          input.setAttribute('aria-activedescendant', row.id);
        }
        // The first suggestion is already active when the popup opens. A
        // pointer over it must still open its preview, not only on a change.
        options.onCompletionHighlight?.(item, {hover: true});
      });
      row.addEventListener('mousedown', event => { event.preventDefault(); completionIndex = index; acceptCompletion(); });
      row.addEventListener('pointerdown', event => {
        if (event.pointerType !== 'touch' && event.pointerType !== 'pen') return;
        event.preventDefault();
        row.dataset.touchX = String(event.clientX);
        row.dataset.touchY = String(event.clientY);
      });
      row.addEventListener('pointerup', event => {
        if (event.pointerType !== 'touch' && event.pointerType !== 'pen') return;
        if (Math.hypot(event.clientX - Number(row.dataset.touchX), event.clientY - Number(row.dataset.touchY)) > 8) return;
        if (row.dataset.touchSelected === 'true') {
          completionIndex = index;
          acceptCompletion();
          return;
        }
        for (const element of completion.children) {
          element.dataset.touchSelected = 'false';
          element.classList.remove('selected');
          element.setAttribute('aria-selected', 'false');
        }
        row.dataset.touchSelected = 'true';
        row.classList.add('selected');
        row.setAttribute('aria-selected', 'true');
        completionIndex = index;
        input.setAttribute('aria-activedescendant', row.id);
        options.onCompletionHighlight?.(item, {hover: true});
      });
      completion.append(row);
    });
    input.setAttribute('aria-activedescendant', `${completion.id}-${completionIndex}`);
    const selected = completion.children[completionIndex];
    if (selected.offsetTop < completion.scrollTop) completion.scrollTop = selected.offsetTop;
    else if (selected.offsetTop + selected.offsetHeight > completion.scrollTop + completion.clientHeight) completion.scrollTop = selected.offsetTop + selected.offsetHeight - completion.clientHeight;
    // Opening or arrowing the completion list must preview the highlighted
    // method, not only recolor the row. The page decides whether the preview
    // is transient; the editor still reports that this was keyboard-driven.
    options.onCompletionHighlight?.(completionItems[completionIndex], {keyboard: true});
    positionCompletion();
  };
  const acceptCompletion = () => {
    const item = completionItems[completionIndex];
    if (!item) return;
    options.onCompletionAccept?.(item);
    input.setSelectionRange(item.from, input.selectionStart);
    const start = item.from;
    insertText(item.insert || item.label);
    if (item.cursorOffset !== undefined) input.setSelectionRange(start + item.cursorOffset, start + item.cursorOffset);
    closeCompletion(true); input.focus();
  };
  const requestCompletion = () => {
    if (!completion || input.selectionStart !== input.selectionEnd) { closeCompletion(); return; }
    const context = completionContext(input.value, input.selectionStart);
    const caret = input.selectionStart;
    const functions = functionSuggestions(options.language, input.value, caret).map(fn => {
      const described = options.describeFunction?.(fn);
      return described ? {...fn, detail: described} : fn;
    });
    if (!context && !functions.length) { closeCompletion(); return; }
    const prefix = context?.prefix ?? functions[0].prefix;
    const request = ++completionRequest;
    clearTimeout(completionTimer);
    completionTimer = setTimeout(async () => {
      try {
        const methods = context ? await options.complete(context) : [];
        const byLabel = new Map((methods || []).map(method => [method.label, method]));
        const mergedFunctions = functions.map(fn => {
          const method = byLabel.get(fn.label);
          return method ? {...method,...fn, detail: method.detail || fn.detail, preview: fn.preview || method.preview, receiverType: fn.receiverType || method.receiverType} : fn;
        });
        const items = [...mergedFunctions, ...(methods || []).filter(method => !functions.some(fn => fn.label === method.label))];
        if (request !== completionRequest || input.selectionStart !== caret || document.activeElement !== input) return;
        completionItems = (items || []).filter(item => item.label.toLowerCase().startsWith(prefix.toLowerCase())).map(item => ({ ...item, from: item.replaceReceiver ? caret - prefix.length - (input.value.slice(0, caret - prefix.length).match(/[ \t]*\.$/)?.[0].length || 1) - context.receiver.length : caret - prefix.length }));
        if (!completionItems.length) { closeCompletion(); return; }
        if(language==='ruby' && context.receiver && /^c(?:h(?:a(?:r(?:s)?)?)?)?$/.test(prefix)){
          const chars=completionItems.findIndex(item=>item.label==='chars');
          if(chars>0)completionItems.unshift(...completionItems.splice(chars,1));
        }
        completionIndex = 0; completion.hidden = false; input.setAttribute('aria-expanded', 'true'); paintCompletion();
      } catch { if (request === completionRequest) closeCompletion(); }
    }, 120);
  };
  const appendToken = (fragment, text, type, decoration) => {
    // Add structure to otherwise unclassified source while preserving every
    // character. Language tokenizers still own strings, comments and keywords.
    if (!type && !decoration) {
      // One visual map for the whole app: data types, calls, fields, constants
      // and structure each get a stable class, so the palette can colour them
      // everywhere the same way.
      const pattern = /([A-Za-z_$][\w$]*)|([+*/%=!<>|&^~?:-]+)|([(){}\[\],.;])/g;
      let cursor = 0;
      for (const match of text.matchAll(pattern)) {
        if (match.index > cursor) fragment.append(document.createTextNode(text.slice(cursor, match.index)));
        const part = match[0];
        const before = text.slice(0, match.index).match(/(\S)\s*$/)?.[1] || '';
        const after = text.slice(match.index + part.length).match(/^\s*(\S)/)?.[1] || '';
        let kind = '';
        if (/^[A-Za-z_$]/.test(part)) {
          if (part.length > 1 && /^[A-Z][A-Z0-9_]*$/.test(part)) kind = 'constant';
          else if (before === '.' && after === '(') kind = 'function';
          else if (before === '.') kind = 'property';
          else if (after === '(') kind = 'function';
          else if (/^[A-Z]/.test(part)) kind = 'type';
          else kind = 'identifier';
        } else if (/^[+*/%=!<>|&^~?:-]+$/.test(part)) kind = 'operator';
        else if (/^[(){}\[\],.;]$/.test(part)) kind = 'punctuation';
        if (!kind) fragment.append(document.createTextNode(part));
        else { const token = document.createElement('span'); token.className = 'code-token-' + kind; token.textContent = part; fragment.append(token); }
        cursor = match.index + part.length;
      }
      if (cursor < text.length) fragment.append(document.createTextNode(text.slice(cursor)));
      return;
    }
    if (!decoration && !(type && /^[a-z-]+$/.test(type))) { fragment.append(document.createTextNode(text)); return; }
    const span = document.createElement('span');
    span.className = [type && /^[a-z-]+$/.test(type) ? `code-token-${type}` : '', decoration].filter(Boolean).join(' ');
    span.textContent = text;
    fragment.append(span);
  };
  let linked=null;
  function finishLinked(){
    if(!linked)return;
    commandJournal.record(linked.source,input.value);
    linked=null;
    render();
  }
  function addOccurrence(){
    closeCompletion();
    flushTyping();
    const start=input.selectionStart,end=input.selectionEnd;
    if(start===end){finishLinked();selectNextOccurrence();return;}
    if(!linked || linked.start!==start || linked.end!==end){
      finishLinked();
      linked={source:input.value,ranges:[{start,end}],start,end,text:null};
    }
    const query=input.value.slice(start,end);
    let next=input.value.indexOf(query,end);
    if(next<0)next=input.value.indexOf(query);
    if(next<0 || linked.ranges.some(r=>next<r.end && next+query.length>r.start))return;
    linked.ranges.push({start:next,end:next+query.length});
    linked.start=next;linked.end=next+query.length;
    input.setSelectionRange(linked.start,linked.end);
    const line=input.value.slice(0,next).split('\n').length-1;
    const y=line*parseFloat(getComputedStyle(input).lineHeight);
    if(y<input.scrollTop || y>input.scrollTop+input.clientHeight-32)input.scrollTop=Math.max(0,y-input.clientHeight/2);
    render();
  }
  function linkedInput(event){
    if(!linked)return;
    const {source,ranges,start,end,text}=linked;
    const deleting=event.inputType==='deleteContentBackward'||event.inputType==='deleteContentForward';
    if(!event.cancelable || event.isComposing || input.selectionStart!==start || input.selectionEnd!==end ||
      (!deleting && (!['insertText','insertFromPaste'].includes(event.inputType)||event.data==null)) ||
      (deleting && text!==null && (!text || event.inputType==='deleteContentForward'))){
      finishLinked();return;
    }
    event.preventDefault();
    const replacement=deleting?Array.from(text||'').slice(0,-1).join(''):(text||'')+event.data;
    const result=replaceAllRanges(source,ranges,replacement);
    const last=ranges.at(-1);
    const position=last.start+replacement.length+ranges.filter(r=>r.start<last.start).length*(replacement.length-(last.end-last.start));
    linked.text=replacement;
    linked.start=linked.end=position;
    input.value=result.text;
    input.setSelectionRange(position,position);
    input.dispatchEvent(new Event('input',{bubbles:true}));
  }
  const decorations = () => {
    if(linked){
      let delta=0;
      return [...linked.ranges].sort((a,b)=>a.start-b.start).map(r=>{
        const start=r.start+delta,length=linked.text?.length??(r.end-r.start);
        delta+=length-(r.end-r.start);
        return {start,end:start+length,className:'code-linked-selection'};
      });
    }
    const ranges = [];
    if (options.matchBrackets !== false) {
      const match = matchingBrackets(input.value, input.selectionStart, language);
      if (match) for (const bracket of match) ranges.push({ start: bracket.index, end: bracket.index + 1, className: bracket.unmatched ? 'code-bracket-unmatched' : 'code-bracket-match' });
    }
    if (options.highlightOccurrences !== false) {
      for (const range of wordOccurrences(input.value, input.selectionStart, language)) ranges.push({ ...range, className: 'code-occurrence' });
    }
    return ranges;
  };
  const render = () => {
    renderGutter();
    positionOverlays();
    renderedValue = input.value;
    renderedCaret = input.selectionStart;
    if (!display) return;
    const ranges = decorations().sort((a, b) => a.start - b.start);
    const fragment = document.createDocumentFragment();
    let offset = 0;
    for (const token of tokensFor(input.value)) {
      const text = token.text;
      if (!text) continue;
      const start = offset, end = offset + text.length;
      const hits = ranges.filter(range => range.start < end && range.end > start);
      if (!hits.length) appendToken(fragment, text, token.type);
      else {
        let cursor = start;
        for (const hit of hits) {
          const from = Math.max(start, hit.start), to = Math.min(end, hit.end);
          if (from > cursor) appendToken(fragment, input.value.slice(cursor, from), token.type);
          if (to > from) appendToken(fragment, input.value.slice(from, to), token.type, hit.className);
          cursor = Math.max(cursor, to);
        }
        if (cursor < end) appendToken(fragment, input.value.slice(cursor, end), token.type);
      }
      offset = end;
    }
    // Preserve the final empty line in the visual layer.
    fragment.append(document.createTextNode('\n'));
    display.replaceChildren(fragment);
    display.scrollTop = input.scrollTop;
    display.scrollLeft = input.scrollLeft;
  };
  // insertText uses the browser's editing history when supported, preserving undo.
  const insertText = text => {
    finishLinked();
    if (!document.execCommand('insertText', false, text)) {
      input.setRangeText(text, input.selectionStart, input.selectionEnd, 'end');
      input.dispatchEvent(new Event('input', { bubbles: true }));
    }
  };
  const replaceRange = (from, to, text) => {
    input.focus();
    input.setSelectionRange(from, to);
    insertText(text);
  };
  const scheduleHints = () => {
    cancelAnimationFrame(hintFrame);
    hintFrame = requestAnimationFrame(() => {
      if (renderedValue === input.value && renderedCaret === input.selectionStart) return;
      render();
    });
  };
  const onInput = (event) => {
    // Old review marks describe the previous text. Clear them immediately;
    // the strict-review pass will add fresh ones after the learner pauses.
    clearReviewLines();
    // Typing after a command keeps the command in the journal: the first Ctrl+Z
    // then steps back over the typing and the next one undoes the AI edit,
    // instead of the browser silently discarding the whole edit.
    if(!restoringCommand && typingCheckpoint!==null){
      commandJournal.record(typingCheckpoint,input.value);
      typingCheckpoint=null;
    }
    if(!restoringCommand)commandJournal.clearRedo();
    tabEscape = false;
    if (autoIndent && input.selectionStart === input.selectionEnd) {
      const closer = closerLineEdit(input.value, input.selectionStart, language);
      if (closer) {
        input.setRangeText(closer.text, closer.from, closer.to, 'end');
        input.setSelectionRange(closer.caret, closer.caret);
      }
    }
    render(); options.onChange?.(input.value, { caret: input.selectionStart }); if(!linked)requestCompletion();
    options.onCaret?.(input.value, input.selectionStart);
  };
  const onScroll = () => { gutter.scrollTop = input.scrollTop; if (display) { display.scrollTop = input.scrollTop; display.scrollLeft = input.scrollLeft; } positionOverlays(); positionCompletion(); };
  const notifySelection = (value, start) => {
    // The learner may have replaced or moved the selection before the short
    // selection delay elapsed. Never inspect stale text after the caret moved.
    if(input.selectionStart !== start || input.selectionEnd !== start + value.length) return;
    const before = input.value.slice(0, start);
    const parent = before.endsWith('.') ? completionContext(before) : null;
    options.onSelection(value, parent);
  };
  const onSelect = () => {
    clearTimeout(selectionTimer);
    scheduleHints();
    options.onCaret?.(input.value, input.selectionStart);
    if (!options.onSelection || input.selectionStart === input.selectionEnd) return;
    const start = input.selectionStart, value = input.value.slice(start, input.selectionEnd);
    selectionTimer = setTimeout(() => notifySelection(value, start), 180);
  };
  const onClick = () => {
    closeCompletion();
    scheduleHints();
    options.onCaret?.(input.value, input.selectionStart);
    if (!options.onSelection || input.selectionStart !== input.selectionEnd) return;
    const at = input.selectionStart, source = input.value;
    let start = at, end = at;
    while (start > 0 && /[A-Za-z0-9_$]/.test(source[start - 1])) start--;
    while (end < source.length && /[A-Za-z0-9_$!?]/.test(source[end])) end++;
    if (end > start) { clearTimeout(selectionTimer); const value = source.slice(start, end); selectionTimer = setTimeout(() => notifySelection(value, start), 180); }
  };
  const indentAtCursor = () => {
    const source = input.value, caret = input.selectionStart;
    const lineStart = source.lastIndexOf('\n', Math.max(0, caret - 1)) + 1;
    const base = (source.slice(lineStart, caret).match(/^[\t ]*/) || [''])[0];
    return indentStepFor(source, base);
  };
  const duplicateSelection = () => {
    const result = duplicateLines(input.value, input.selectionStart, input.selectionEnd);
    input.focus();
    input.setSelectionRange(result.at, result.at);
    insertText(result.insertion);
    input.setSelectionRange(result.selectionStart, result.selectionEnd);
  };
  const selectNextOccurrence = () => {
    const result = nextOccurrence(input.value, input.selectionStart, input.selectionEnd);
    if (!result) return;
    input.focus();
    input.setSelectionRange(result.start, result.end);
    scheduleHints();
  };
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
  // Compatibility for callers of the old similar-word command. The panel is
  // now the one surface, and starts on the replacement field.
  const openReplaceAll = () => openFindReplace({focusReplace: true});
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
    commandJournal.record(before, input.value);
    typingCheckpoint = null;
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
    commandJournal.record(before, input.value);
    typingCheckpoint = null;
    closeReplace();
    announceValueChange();
    return true;
  };
  const insertLineBelowSelection = () => {
    const source = input.value;
    const lineEnd = source.indexOf('\n', input.selectionStart);
    const indent = nextLineIndent(source, lineEnd < 0 ? source.length : lineEnd, language);
    const result = insertLineBelow(source, input.selectionStart, indent);
    if (!result.changed) return;
    replaceRange(result.from, result.to, result.text);
    input.setSelectionRange(result.selectionStart, result.selectionEnd);
  };
  const indentSelection = () => {
    if (input.selectionStart === input.selectionEnd) { insertText(indentAtCursor()); return; }
    const result = indentLines(input.value, input.selectionStart, input.selectionEnd, indentUnit(input.value));
    if (!result.changed) return;
    replaceRange(result.from, result.to, result.text);
    input.setSelectionRange(result.selectionStart, result.selectionEnd);
  };
  const outdentSelection = () => {
    if (input.selectionStart === input.selectionEnd) {
      const start = input.selectionStart, source = input.value;
      const from = source.lastIndexOf('\n', Math.max(0, start - 1)) + 1;
      const found = source.indexOf('\n', start);
      const to = found < 0 ? source.length : found;
      if (to <= from) return;
      const result = outdentLines(source, from, to, indentUnit(source));
      if (!result.changed) return;
      const removed = to - from - result.text.length;
      replaceRange(result.from, result.to, result.text);
      const caret = Math.max(from, start - removed);
      input.setSelectionRange(caret, caret);
      return;
    }
    const result = outdentLines(input.value, input.selectionStart, input.selectionEnd, indentUnit(input.value));
    if (!result.changed) return;
    replaceRange(result.from, result.to, result.text);
    input.setSelectionRange(result.selectionStart, result.selectionEnd);
  };
  const formatSelection = () => {
    const source = input.value, start = input.selectionStart, end = input.selectionEnd;
    const result = formatRange(source, start, end, language);
    if (result.text === source.slice(result.from, result.to)) return false;
    const delta = result.text.length - (result.to - result.from);
    const caret = Math.min(result.from + result.text.length, Math.max(result.from, start + delta));
    replaceRange(result.from, result.to, result.text);
    input.setSelectionRange(caret, caret);
    return true;
  };
  // Opt in: preserve and extend indentation on Enter. Tab stays available for
  // keyboard navigation when the editor is not in an indenting mode.
  const onKeyDown = event => {
    if(linked && (event.key==='Escape'||event.key.startsWith('Arrow')||['Home','End','Enter','Tab','PageDown','PageUp'].includes(event.key)||
      ((event.ctrlKey||event.metaKey)&&!['d','v','Control','Meta'].includes(event.key))))finishLinked();
    if((event.ctrlKey || event.metaKey) && !event.altKey && (event.key.toLowerCase()==='z' || event.key.toLowerCase()==='y')) {
      const redo=event.key.toLowerCase()==='y' || event.shiftKey;
      flushTyping();
      if(restoreCommand(redo)){event.preventDefault();return;}
    }
    if (event.isComposing) return;
    if (completion && !completion.hidden) {
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault(); completionIndex = (completionIndex + (event.key === 'ArrowDown' ? 1 : -1) + completionItems.length) % completionItems.length; paintCompletion(); return;
      }
      if ((event.key === 'Enter' || event.key === 'Tab') && !event.ctrlKey && !event.metaKey) { event.preventDefault(); acceptCompletion(); return; }
      if (event.key === 'Escape') { event.preventDefault(); closeCompletion(false, 'escape'); allowTabOut(); return; }
    }
    if (event.key === 'Escape') { closeReplace({focus: false}); allowTabOut(); options.onEscape?.(); return; }
    const command = event.ctrlKey || event.metaKey;
    if (command && !event.altKey && event.key.toLowerCase() === 'h') {
      event.preventDefault(); openFindReplace(); return;
    }
    if (command && !event.altKey && event.key.toLowerCase() === 'd') {
      event.preventDefault();
      if(event.shiftKey){finishLinked();selectNextOccurrence();}
      else addOccurrence();
      return;
    }
    if (event.altKey && event.shiftKey && event.key === 'ArrowDown') {
      event.preventDefault(); duplicateSelection(); return;
    }
    if (command && event.shiftKey && !event.altKey && event.key.toLowerCase() === 'f') {
      event.preventDefault(); formatSelection(); return;
    }
    if (command && event.key === ']') {
      event.preventDefault(); insertText(indentAtCursor()); return;
    }
    // Ctrl+Enter is a line-below command by default. Editors that bind it to
    // Run pass ctrlEnter:'run' and leave the event for the page shortcut; the
    // new line still uses the same smart indentation as Enter.
    if (command && !event.altKey && !event.shiftKey && event.key === 'Enter' && options.ctrlEnter !== 'run') {
      event.preventDefault(); insertLineBelowSelection(); return;
    }
    if (!command && !event.altKey && !event.metaKey && !event.shiftKey && options.autoClose !== false) {
      if (input.selectionStart === input.selectionEnd && closing.test(event.key) && input.value[input.selectionStart] === event.key) {
        event.preventDefault(); input.setSelectionRange(input.selectionStart + 1, input.selectionStart + 1); return;
      }
      if (pairs[event.key] && input.selectionStart !== input.selectionEnd) {
        event.preventDefault(); const selected = input.value.slice(input.selectionStart, input.selectionEnd); insertText(event.key + selected + pairs[event.key]); return;
      }
      if (pairs[event.key] && input.selectionStart === input.selectionEnd) {
        event.preventDefault(); const at = input.selectionStart; insertText(event.key + pairs[event.key]); input.setSelectionRange(at + 1, at + 1); return;
      }
    }
    if (!command && !event.altKey && event.key === 'Tab' && (options.tabIndents ?? autoIndent)) {
      if (tabEscape) { tabEscape = false; return; }
      event.preventDefault();
      if (event.shiftKey) outdentSelection(); else indentSelection();
      return;
    }
    if (event.key === 'Enter' && event.shiftKey && !command && !event.altKey) {
      event.preventDefault(); insertLineBelowSelection(); return;
    }
    if (event.key !== 'Enter' || command || event.altKey || event.shiftKey) return;
    let caret = input.selectionStart;
    if (formatOnEnter && caret === input.selectionEnd) {
      const source = input.value, lineStart = source.lastIndexOf('\n', Math.max(0, caret - 1)) + 1;
      let lineEnd = source.indexOf('\n', caret);
      if (lineEnd < 0) lineEnd = source.length;
      if (caret === lineEnd) {
        const result = formatRange(source, caret, caret, language);
        const line = source.slice(result.from, result.to);
        if (result.text !== line) { replaceRange(result.from, result.to, result.text); caret = result.from + result.text.length; }
      }
    }
    if (!autoIndent) return;
    const source = input.value;
    const indent = nextLineIndent(source, caret, language);
    const unit = indentStepFor(source, indent);
    event.preventDefault();
    if ((source[caret - 1] === '{' || source[caret - 1] === '[') && source[caret] === pairs[source[caret - 1]]) {
      insertText('\n' + indent + unit + '\n' + indent);
      const position = caret + 1 + indent.length + unit.length;
      input.setSelectionRange(position, position);
      return;
    }
    insertText('\n' + indent);
  };
  const onSelectionChange = () => { if (document.activeElement === input) scheduleHints(); };
  input.addEventListener('keydown', onKeyDown);
  input.addEventListener('pointerdown',finishLinked);
  input.addEventListener('blur',finishLinked);
  input.addEventListener('beforeinput',linkedInput);
  input.addEventListener('input', onInput);
  input.addEventListener('scroll', onScroll);
  input.addEventListener('blur', closeCompletion);
  input.addEventListener('click', onClick);
  input.addEventListener('select', onSelect);
  input.addEventListener('keyup', scheduleHints);
  input.addEventListener('mouseup', scheduleHints);
  input.addEventListener('focus', scheduleHints);
  document.addEventListener('selectionchange', onSelectionChange);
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
  root.addEventListener('focusout', event => {
    if (!root.contains(event.relatedTarget)) closeReplace({focus: false});
  });
  const showErrorLine = line => {
    const number = Number(line);
    if (!Number.isInteger(number) || number < 1) { errorLineNumber = null; errorLine.hidden = true; return; }
    // Marking an error in a long file is only useful if the highlighted line is
    // actually in view. Scroll the editor text once when the mark is set; plain
    // scrolling afterwards must not snap back to the line.
    const metrics = measureInput();
    const absoluteTop = metrics.paddingTop + (number - 1) * metrics.lineHeight;
    if (absoluteTop < input.scrollTop) {
      input.scrollTop = Math.max(0, absoluteTop - metrics.lineHeight * 2);
    } else if (absoluteTop + metrics.lineHeight > input.scrollTop + input.clientHeight) {
      input.scrollTop = Math.max(0, absoluteTop - input.clientHeight + metrics.lineHeight * 2);
    }
    errorLineNumber = number;
    positionOverlays(metrics);
  };
  const clearErrorLine = () => {
    errorLineNumber = null;
    errorLine.hidden = true;
  };
  function clearTraceLine() {
    traceLineNumber = null;
    traceLine.hidden = true;
  }
  // Trace highlighting is intentionally separate from the caret and compiler
  // error line. It lets a scene point at a recorded line without moving focus
  // or claiming that the line is an error.
  function showTraceLine(number, {scroll = true} = {}) {
    const value = Number(number);
    const lines = input.value.split('\n');
    if (!Number.isInteger(value) || value < 1 || value > lines.length) {
      clearTraceLine();
      return false;
    }
    traceLineNumber = value;
    const metrics = measureInput();
    if (scroll) {
      const top = metrics.paddingTop + (value - 1) * metrics.lineHeight;
      if (top < input.scrollTop + metrics.lineHeight) input.scrollTop = Math.max(0, top - metrics.lineHeight * 2);
      else if (top + metrics.lineHeight * 2 > input.scrollTop + input.clientHeight) input.scrollTop = top - input.clientHeight + metrics.lineHeight * 3;
      if (display) display.scrollTop = input.scrollTop;
      gutter.scrollTop = input.scrollTop;
    }
    positionOverlays(metrics);
    return true;
  }
  function setReviewLines(markers = []) {
    const byLine = new Map();
    const rank = {safety: 0, strict: 1, style: 2};
    for (const marker of Array.isArray(markers) ? markers : []) {
      const line = Number(marker?.line);
      if (!Number.isInteger(line) || line < 1) continue;
      const severity = ['safety', 'strict', 'style'].includes(marker.severity) ? marker.severity : 'style';
      const previous = byLine.get(line);
      if (previous && (rank[previous.severity] ?? 9) <= (rank[severity] ?? 9)) continue;
      byLine.set(line, {line, severity, message: String(marker.message || marker.title || 'Strict review note')});
    }
    reviewMarkers = [...byLine.values()].sort((left, right) => left.line - right.line);
    reviewLines.replaceChildren();
    reviewNodes = new Map();
    for (const marker of reviewMarkers) {
      const node = document.createElement('div');
      node.className = 'code-review-line';
      node.dataset.severity = marker.severity;
      node.title = marker.message;
      reviewLines.append(node);
      reviewNodes.set(marker.line, node);
    }
    positionOverlays();
  }
  function clearReviewLines() {
    reviewMarkers = [];
    reviewNodes = new Map();
    reviewLines.replaceChildren();
  }
  render();
  if (options.tokenize) onRubyInferenceReady(() => { cachedTokenValue = null; render(); });
  const announceValueChange = () => {
    try { window.dispatchEvent(new CustomEvent('codefield:editor-value', {detail: {input}})); } catch {}
  };
  const api = {
    getValue: () => input.value,
    getSelection: () => input.value.slice(input.selectionStart, input.selectionEnd),
    getCaret: () => input.selectionStart,
    getSelectionRange: () => ({ start: input.selectionStart, end: input.selectionEnd }),
    getLanguage: () => language,
    showErrorLine,
    clearErrorLine,
    showTraceLine,
    clearTraceLine,
    setReviewLines,
    clearReviewLines,
    revealLine(line, column = 1, {markError = true} = {}) {
      const number = Number(line);
      if (!Number.isInteger(number) || number < 1) return false;
      const source = input.value;
      const lines = source.split('\n');
      const lineIndex = Math.min(number, lines.length) - 1;
      let offset = 0;
      for (let index = 0; index < lineIndex; index += 1) offset += lines[index].length + 1;
      const lineText = lines[lineIndex] || '';
      const columnIndex = Math.max(0, Math.min(lineText.length, (Number(column) || 1) - 1));
      if (markError) showErrorLine(number);
      input.focus();
      input.setSelectionRange(offset + columnIndex, offset + columnIndex);
      const style = getComputedStyle(input);
      const lineHeight = parseFloat(style.lineHeight) || 26;
      const paddingTop = parseFloat(style.paddingTop) || 16;
      const top = paddingTop + lineIndex * lineHeight;
      if (top < input.scrollTop + lineHeight) input.scrollTop = Math.max(0, top - lineHeight * 2);
      else if (top + lineHeight * 2 > input.scrollTop + input.clientHeight) input.scrollTop = top - input.clientHeight + lineHeight * 3;
      onScroll();
      scheduleHints();
      return true;
    },
    selectRange(start, end, {focus = true} = {}) { if (focus) input.focus(); input.setSelectionRange(start, end); },
    replaceRange(start, end, text) { replaceRange(start, end, text); },
    undo() { input.focus(); if(!restoreCommand(false))document.execCommand('undo'); },
    redo() { input.focus(); if(!restoreCommand(true))document.execCommand('redo'); },
    setValue(value) { linked=null; closeCompletion(); commandJournal.reset(); input.value = String(value); clearReviewLines(); clearTraceLine(); render(); options.onSetValue?.(input.value); announceValueChange(); },
    focus: () => input.focus(),
    find(text, backwards = false) {
      if (!text) return false;
      const source = input.value.toLocaleLowerCase(), query = text.toLocaleLowerCase();
      let index = backwards ? source.lastIndexOf(query, Math.max(0, input.selectionStart - 1)) : source.indexOf(query, input.selectionEnd);
      if (index < 0) index = backwards ? source.lastIndexOf(query) : source.indexOf(query);
      if (index < 0) return false;
      input.focus(); input.setSelectionRange(index, index + text.length); scheduleHints(); return true;
    },
    insert(text) { const before=input.value;input.focus();insertText(String(text));commandJournal.record(before,input.value);typingCheckpoint=null; },
    // Whole-file edit used by reviewed AI changes: one undoable command, and no
    // typing checkpoint, so the user's next Ctrl+Z does not silently reverse it.
    replaceAll(text, { start = 0, end = input.value.length } = {}) {
      const before=input.value;
      input.focus();input.setRangeText(String(text),start,end,'end');
      clearReviewLines();
      render();options.onChange?.(input.value,{caret:input.selectionStart});
      commandJournal.record(before,input.value);typingCheckpoint=null;
      announceValueChange();
    },
    duplicateLine: duplicateSelection,
    selectNextOccurrence,
    openFindReplace,
    replaceAllSimilar: openReplaceAll,
    closeReplace,
    insertLineBelow: insertLineBelowSelection,
    indentSelection,
    outdentSelection,
    format: formatSelection,
    setAutoIndent(value) { autoIndent = !!value; },
    getAutoIndent: () => autoIndent,
    setFormatOnEnter(value) { formatOnEnter = !!value; },
    getFormatOnEnter: () => formatOnEnter,
    destroy() {
      editors.delete(root);
      if (focusedEditor === root) focusedEditor = null;
      closeCompletion();
      clearTimeout(selectionTimer);
      clearTimeout(tabEscapeTimer);
      cancelAnimationFrame(hintFrame);
      input.removeEventListener('keydown', onKeyDown);
      input.removeEventListener('pointerdown',finishLinked);
      input.removeEventListener('blur',finishLinked);
      input.removeEventListener('beforeinput',linkedInput);
      input.removeEventListener('input', onInput);
      input.removeEventListener('scroll', onScroll);
      input.removeEventListener('blur', closeCompletion);
      input.removeEventListener('click', onClick);
      input.removeEventListener('select', onSelect);
      input.removeEventListener('keyup', scheduleHints);
      input.removeEventListener('mouseup', scheduleHints);
      input.removeEventListener('focus', scheduleHints);
      compactGutter?.removeEventListener?.('change', onGutterModeChange);
      document.removeEventListener('selectionchange', onSelectionChange);
      root.remove(); completion?.remove();
    }
  };
  editors.set(root, api);
  input.addEventListener('focus', () => { focusedEditor = root; });
  return api;
  function flushTyping() {
    if(typingCheckpoint===null)return;
    if(input.value!==typingCheckpoint)commandJournal.record(typingCheckpoint,input.value);
    typingCheckpoint=null;
  }
  function restoreCommand(redo) {
    const restored=redo?commandJournal.redo(input.value):commandJournal.undo(input.value);
    if(restored===null)return false;
    restoringCommand=true;
    try{input.value=restored;input.setSelectionRange(restored.length,restored.length);input.dispatchEvent(new Event('input',{bubbles:true}));typingCheckpoint=restored;}finally{restoringCommand=false;}
    return true;
  }
}
