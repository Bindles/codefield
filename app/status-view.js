// Render one R02 status message into a real page element.
//
// The data and wording stay in app/status-message.js. This module adds only
// the DOM adapter: one main action, one escape link, and optional redacted
// "Copy details". No page needs a second message shape.

import {
  createStatusMessage,
  copyDetailsText,
  performStatusAction
} from './status-message.js';

function actionNode(message, handlers, className) {
  const action = message.action;
  if (!action) return null;
  if (action.href) {
    const link = document.createElement('a');
    link.className = className;
    link.href = action.href;
    link.textContent = action.label;
    return link;
  }
  const button = document.createElement('button');
  button.type = 'button';
  button.className = className;
  button.textContent = action.label;
  button.onclick = () => performStatusAction(message, handlers);
  return button;
}

function renderStatusMessage(host, message, {
  handlers = {},
  className = '',
  copy = null,
  details = null
} = {}) {
  if (!host || typeof document === 'undefined' || !message) return null;
  const box = document.createElement('div');
  box.className = 'status-message' + (className ? ' ' + className : '');
  box.dataset.state = message.state;
  box.dataset.tone = message.tone;
  box.setAttribute('role', message.live === 'assertive' ? 'alert' : 'status');
  box.setAttribute('aria-live', message.live);

  const what = document.createElement('strong');
  what.className = 'status-message-what';
  what.textContent = message.what;
  const why = document.createElement('p');
  why.className = 'status-message-why';
  why.textContent = message.why;
  const nextStep = document.createElement('p');
  nextStep.className = 'status-message-next';
  nextStep.textContent = message.nextStep;
  box.append(what, why, nextStep);

  const actions = document.createElement('div');
  actions.className = 'status-message-actions';
  const primary = actionNode(message, handlers, 'pill-button status-message-action');
  if (primary) actions.append(primary);
  if (message.escape?.href) {
    const escape = document.createElement('a');
    escape.className = 'status-message-escape';
    escape.href = message.escape.href;
    escape.textContent = message.escape.label;
    actions.append(escape);
  }
  if (typeof copy === 'function' || details) {
    const copyButton = document.createElement('button');
    copyButton.type = 'button';
    copyButton.className = 'text-button status-message-copy';
    copyButton.textContent = 'Copy details';
    copyButton.onclick = () => {
      const text = copyDetailsText(message, details || {});
      if (typeof copy === 'function') {
        copy(text);
        return;
      }
      try { globalThis.navigator?.clipboard?.writeText?.(text); } catch {}
    };
    actions.append(copyButton);
  }
  box.append(actions);
  host.replaceChildren(box);
  return box;
}

export function renderStatus(host, options = {}) {
  const message = createStatusMessage(options);
  return renderStatusMessage(host, message, options);
}
