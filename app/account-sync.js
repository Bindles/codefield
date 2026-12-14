import {
  SYNC_STORAGE_KEY,
  draftKey,
  draftsFromItems,
  mergeServerItems,
  pendingCount,
  pendingItems,
  readSyncState,
  reconcileServerItems,
  saveLocalItem,
  seedDraft,
  seedVersions,
  versionsFromItems,
  writeSyncState
} from './account-sync-core.js';
import {createSyncClient, SYNC_SESSION_KEY} from './account-sync-api.js';
import {SUPABASE_ANON_KEY, SUPABASE_URL} from './account-sync-config.js';

/*
 * The visible slice of account sync. The Playground owns the editor and sends
 * its per-language drafts and named versions here. Every save lands in the
 * local sync store first; the network is only asked to catch up afterwards.
 */
const client = createSyncClient({url: SUPABASE_URL, anonKey: SUPABASE_ANON_KEY});
const dialogId = 'account-sync-dialog';
let syncState = readSyncState(localStorage);
let account = client.configured ? (client.readSession()?.user || null) : null;
let syncPaused = false;
let syncing = false;
let syncAgain = false;
let syncTimer = 0;
let bridge = null;
let lastError = '';
let syncPhase = account ? (pendingCount(syncState) ? 'pending' : 'synced') : 'local';
let refs = null;
let linkSentEmail = '';
let authMessage = '';
let authTone = 'muted';
let signoutMessage = '';
let authBusy = false;

if (account && syncState.owner && syncState.owner !== account.id) {
  syncPaused = true;
  syncPhase = 'paused';
}

function persistLocal() {
  if (writeSyncState(localStorage, syncState)) return true;
  lastError = 'This browser could not save the sync queue.';
  syncPhase = 'error';
  return false;
}

function signedIn() {
  return Boolean(account);
}

function currentStatus() {
  if (!client.configured) {
    return {
      text: 'Account sync is not set up on this build. Your work stays in this browser.',
      tone: 'warn'
    };
  }
  if (!signedIn()) {
    return {
      text: 'Your work stays in this browser until you sign in.',
      tone: 'muted'
    };
  }
  if (syncPaused) {
    return {
      text: 'Sync is paused because this browser has local sync data for a different account. Use this browser for this account to start fresh, or sign out to keep that work separate.',
      tone: 'warn'
    };
  }
  if (syncPhase === 'syncing') return {text: 'Saving to your account…', tone: 'muted'};
  if (syncPhase === 'offline') return {text: 'Saved on this device. Sync will retry when you are back online.', tone: 'warn'};
  if (syncPhase === 'pending') {
    const count = pendingCount(syncState);
    return {text: `Saved on this device. ${count} change${count === 1 ? '' : 's'} waiting to sync.`, tone: 'warn'};
  }
  if (syncPhase === 'error') return {text: lastError || 'Saved on this device. Sync could not finish.', tone: 'error'};
  if (syncPhase === 'paused') {
    return {text: 'Sync is paused for this browser. Your local work is still here.', tone: 'warn'};
  }
  return {text: 'All Playground drafts and versions are saved to your account.', tone: 'ok'};
}

function setPhase(next) {
  syncPhase = next;
  render();
}

function applyLocalItems() {
  if (!bridge) return;
  bridge.apply({
    drafts: draftsFromItems(syncState.items),
    versions: versionsFromItems(syncState.items)
  });
}

// Network calls live in account-sync-api.js. This file keeps the local store,
// the merge policy, and the account sheet.

function claimOrPause(nextAccount) {
  if (syncState.owner && syncState.owner !== nextAccount.id) {
    syncPaused = true;
    syncPhase = 'paused';
    return false;
  }
  if (!syncState.owner) {
    syncState.owner = nextAccount.id;
    syncState.pendingBaseline = true;
    persistLocal();
  }
  syncPaused = false;
  return true;
}

function acceptAccount(nextAccount) {
  if (!nextAccount?.id || typeof nextAccount.email !== 'string') return;
  account = {id: nextAccount.id, email: nextAccount.email};
  signoutMessage = '';
  const canSync = claimOrPause(account);
  if (canSync) {
    syncPhase = pendingCount(syncState) ? 'pending' : 'synced';
    if (bridge) scheduleSync(0);
  } else {
    syncPhase = 'paused';
  }
  render();
}

function clearAccount(message = '') {
  account = null;
  syncPaused = false;
  syncPhase = 'local';
  lastError = '';
  if (message) {
    authMessage = message;
    authTone = 'muted';
  }
  render();
}

async function refreshSession() {
  try {
    const session = await client.validate();
    if (session?.user) {
      acceptAccount(session.user);
      return;
    }
    account = null;
    syncPaused = false;
    syncPhase = 'local';
  } catch (error) {
    if (error.status === 400 || error.status === 401) {
      client.clear();
      account = null;
      syncPaused = false;
      syncPhase = 'local';
      authMessage = 'Your sign-in ended. Your local work is still here.';
      authTone = 'muted';
    } else if (account) {
      syncPhase = 'offline';
    }
  }
  render();
}

function scheduleSync(delay = 800) {
  if (!signedIn() || syncPaused || !bridge) return;
  if (syncing) {
    syncAgain = true;
    return;
  }
  clearTimeout(syncTimer);
  syncTimer = setTimeout(() => {
    syncTimer = 0;
    void syncNow();
  }, Math.max(0, delay));
}

function accountChangedError() {
  const error = new Error('The account changed in another tab. Your local work is still here.');
  error.status = 409;
  return error;
}

async function syncNow() {
  if (!signedIn() || syncPaused || !bridge || syncing) return;
  clearTimeout(syncTimer);
  syncTimer = 0;
  syncing = true;
  syncAgain = false;
  setPhase('syncing');
  const accountId = account.id;
  const ensureSameAccount = () => {
    if (account?.id !== accountId || client.currentUser()?.id !== accountId) throw accountChangedError();
  };
  try {
    const snapshot = await client.pull();
    ensureSameAccount();
    if (snapshot.userId && snapshot.userId !== accountId) throw accountChangedError();
    const appliedPull = mergeServerItems(syncState, snapshot.items, snapshot.serverTime);
    persistLocal();
    if (appliedPull.length) applyLocalItems();
    if (syncState.pendingBaseline && pendingCount(syncState) === 0) {
      syncState.pendingBaseline = false;
      persistLocal();
    }

    const queued = pendingItems(syncState);
    if (queued.length) {
      const pushed = await client.push(queued);
      ensureSameAccount();
      if (pushed.userId && pushed.userId !== accountId) throw accountChangedError();
      const appliedPush = reconcileServerItems(syncState, pushed.items);
      persistLocal();
      if (appliedPush.length) applyLocalItems();
      if (syncState.pendingBaseline && pendingCount(syncState) === 0) {
        syncState.pendingBaseline = false;
        persistLocal();
      }
    }

    lastError = '';
    syncPhase = pendingCount(syncState) ? 'pending' : 'synced';
  } catch (error) {
    if (error.status === 401) {
      client.clear();
      clearAccount('Your sign-in ended. Your local work is still here.');
    } else if (error.status === 409) {
      // Do not merge or upload when the server account no longer matches this
      // tab. Reload the account from the cookie before trying again.
      syncPaused = true;
      syncPhase = 'paused';
      void refreshSession();
    } else {
      syncPhase = navigator.onLine === false || !error.status ? 'offline' : 'error';
      lastError = error.status === 413
        ? 'The version history is too large to sync. Delete a few old versions and try again.'
        : error.message || 'Sync could not finish.';
    }
  } finally {
    syncing = false;
    render();
    if (syncAgain && signedIn() && !syncPaused) {
      syncAgain = false;
      scheduleSync(300);
    }
  }
}

function afterLocalChange() {
  persistLocal();
  render();
  scheduleSync(700);
}

export function playgroundDraftChanged(language, value) {
  if (typeof language !== 'string' || !language || typeof value !== 'string') return;
  if (!saveLocalItem(syncState, draftKey(language), value)) return;
  syncAgain = syncing;
  afterLocalChange();
}

export function playgroundVersionsChanged(versions) {
  if (!Array.isArray(versions)) return;
  let value;
  try { value = JSON.stringify(versions); } catch { return; }
  if (!saveLocalItem(syncState, 'playground.versions', value)) return;
  syncAgain = syncing;
  afterLocalChange();
}

export function startPlaygroundSync({versions, draft, apply} = {}) {
  if (typeof apply !== 'function') return;
  bridge = {apply};
  let seeded = seedVersions(syncState, versions);
  if (draft && seedDraft(syncState, draft.language, draft.code, draft.starter)) seeded = true;
  if (seeded) persistLocal();
  if (account) {
    const canSync = claimOrPause(account);
    if (canSync) {
      syncPhase = pendingCount(syncState) ? 'pending' : 'offline';
      render();
      scheduleSync(0);
    } else {
      syncPhase = 'paused';
    }
  }
  render();
}

function statusForHeader() {
  if (!signedIn()) return 'Saves in this browser';
  if (syncPaused) return 'Local work · sync paused';
  if (syncPhase === 'syncing') return 'Syncing saved work';
  if (syncPhase === 'pending' || syncPhase === 'offline' || syncPhase === 'error') return 'Saved locally · sync pending';
  return 'Saved locally · synced';
}

function setMessage(node, message, tone = 'muted') {
  if (!node) return;
  node.textContent = message || '';
  node.dataset.tone = tone;
}

function render() {
  const header = document.querySelector('header.top');
  if (header) {
    const local = header.querySelector('.local');
    if (local) local.textContent = `●  ${statusForHeader()}`;
    const trigger = header.querySelector('.account-sync-trigger');
    if (trigger) {
      const status = currentStatus();
      trigger.dataset.phase = syncPhase;
      trigger.dataset.account = signedIn() ? 'yes' : 'no';
      trigger.setAttribute('aria-label', signedIn() ? `Account sync. ${status.text}` : 'Sign in to sync your Playground work');
      trigger.title = signedIn() ? status.text : 'Sign in to sync';
    }
  }
  if (!refs) return;
  const status = currentStatus();
  const {signedOut, signedInStage, emailText, statusText, syncButton, signOutButton, resetOwnerButton, authStatus, linkStep, linkHint, linkInput, emailInput, sendButton, closeButton, signoutStatus} = refs;
  signedOut.hidden = signedIn();
  signedInStage.hidden = !signedIn();
  if (signedIn()) {
    emailText.textContent = account.email;
    setMessage(statusText, status.text, status.tone);
    syncButton.disabled = syncing || syncPaused;
    syncButton.textContent = syncing ? 'Syncing…' : 'Sync now';
    syncButton.hidden = syncPaused;
    resetOwnerButton.hidden = !syncPaused || !syncState.owner;
    signOutButton.disabled = authBusy;
    setMessage(signoutStatus, signoutMessage, signoutMessage ? 'error' : 'muted');
  } else {
    const unavailable = !client.configured;
    linkStep.hidden = !linkSentEmail || unavailable;
    linkHint.textContent = linkSentEmail
      ? `Check ${linkSentEmail}. Open the link on this device. It can only be used once. If it opens in another browser, copy it and paste it below.`
      : '';
    emailInput.disabled = Boolean(linkSentEmail) || authBusy || unavailable;
    sendButton.hidden = Boolean(linkSentEmail) || unavailable;
    sendButton.disabled = authBusy || unavailable;
    closeButton.disabled = authBusy;
    if (unavailable) setMessage(authStatus, 'Account sync is not set up on this build.', 'error');
    else setMessage(authStatus, authMessage || status.text, authMessage ? authTone : 'muted');
  }
}

function resetAuthStep() {
  linkSentEmail = '';
  authMessage = '';
  authTone = 'muted';
  if (refs) {
    refs.linkInput.value = '';
    refs.linkStep.hidden = true;
    refs.emailInput.disabled = false;
    refs.sendButton.hidden = false;
    refs.sendButton.disabled = false;
    refs.linkInput.disabled = false;
    refs.verifyLinkButton.disabled = false;
    setMessage(refs.authStatus, '');
  }
}

function openDialog() {
  if (!refs) return;
  // A signed-out page makes no account request. The first request waits until
  // the learner actually opens the account sheet, so ordinary local use never
  // depends on the server being awake.
  if (!account) void refreshSession();
  render();
  if (!refs.dialog.open) {
    if (typeof refs.dialog.showModal === 'function') refs.dialog.showModal();
    else refs.dialog.setAttribute('open', '');
  }
  if (linkSentEmail) refs.linkInput.focus();
  else refs.emailInput.focus();
}

async function sendLink() {
  if (!refs || authBusy) return;
  if (!client.configured) {
    authMessage = 'Account sync is not set up on this build.';
    authTone = 'error';
    render();
    return;
  }
  const email = refs.emailInput.value.trim();
  if (!email) {
    authMessage = 'Enter your email address first.';
    render();
    refs.emailInput.focus();
    return;
  }
  authBusy = true;
  authMessage = '';
  authTone = 'muted';
  refs.sendButton.disabled = true;
  refs.sendButton.textContent = 'Sending…';
  render();
  try {
    const result = await client.sendLink(email, location.origin + location.pathname);
    linkSentEmail = result.email;
    refs.emailInput.value = linkSentEmail;
    refs.linkStep.hidden = false;
    refs.sendButton.hidden = true;
    refs.linkInput.value = '';
    refs.linkInput.disabled = false;
    refs.verifyLinkButton.disabled = false;
    authMessage = `Check ${linkSentEmail}. Open the link on this device. It can only be used once. If it opens in another browser, copy it and paste it below.`;
    authTone = 'ok';
    render();
    refs.linkInput.focus();
  } catch (error) {
    authMessage = error.message || 'The sign-in link could not be sent. Try again.';
    authTone = 'error';
    refs.linkStep.hidden = !linkSentEmail;
  } finally {
    authBusy = false;
    refs.sendButton.textContent = 'Email me a sign-in link';
    refs.sendButton.disabled = false;
    render();
  }
}

async function verifyLink() {
  if (!refs || authBusy || !linkSentEmail) return;
  const link = refs.linkInput.value.trim();
  if (!link) {
    authMessage = 'Paste the sign-in link from the email.';
    render();
    refs.linkInput.focus();
    return;
  }
  authBusy = true;
  authMessage = '';
  refs.verifyLinkButton.disabled = true;
  refs.verifyLinkButton.textContent = 'Signing in…';
  render();
  try {
    const user = await client.verifyLink(link);
    acceptAccount(user);
    resetAuthStep();
    refs.dialog.close();
  } catch (error) {
    authMessage = error.message || 'That link is not valid. Request a new one.';
    authTone = 'error';
  } finally {
    authBusy = false;
    refs.verifyLinkButton.disabled = false;
    refs.verifyLinkButton.textContent = 'Sign in';
    render();
  }
}

async function consumeIncomingLink() {
  if (!client.configured) return;
  try {
    const user = await client.consumeRedirect(location.href);
    if (!user) return;
    history.replaceState({}, '', location.pathname + location.search);
    acceptAccount(user);
    authMessage = 'Signed in. Your local work is syncing.';
    authTone = 'ok';
    render();
  } catch (error) {
    history.replaceState({}, '', location.pathname + location.search);
    authMessage = error.message || 'That sign-in link did not work. Request a new one.';
    authTone = 'error';
    render();
    // A failed link should explain itself, not wait for the learner to find
    // the Sync button. Success is visible through the header status.
    if (refs && !refs.dialog.open) {
      if (typeof refs.dialog.showModal === 'function') refs.dialog.showModal();
      else refs.dialog.setAttribute('open', '');
      (refs.linkStep.hidden ? refs.emailInput : refs.linkInput).focus();
    }
  }
}

async function signOut() {
  if (!refs || authBusy) return;
  authBusy = true;
  signoutMessage = '';
  render();
  try {
    const remote = await client.signOut();
    clearAccount();
    resetAuthStep();
    authMessage = remote
      ? 'Signed out. Your local work is still here.'
      : 'Signed out on this device. The online session will end on its own.';
    authTone = 'muted';
  } catch (error) {
    signoutMessage = error.message || 'Sign out could not finish. Try again.';
  } finally {
    authBusy = false;
    render();
  }
}

function installUi() {
  if (refs) return;
  const header = document.querySelector('header.top');
  if (!header) {
    window.addEventListener('load', installUi, {once: true});
    return;
  }

  const trigger = document.createElement('button');
  trigger.type = 'button';
  trigger.className = 'account-sync-trigger';
  trigger.dataset.account = signedIn() ? 'yes' : 'no';
  trigger.setAttribute('aria-haspopup', 'dialog');
  trigger.setAttribute('aria-controls', dialogId);
  trigger.innerHTML = '<span class="account-sync-trigger-glyph" aria-hidden="true">↻</span><span>Sync</span>';
  trigger.addEventListener('click', openDialog);
  const actions = header.querySelector('.unified-actions');
  if (actions) actions.prepend(trigger);
  else header.querySelector('.local')?.before(trigger) || header.append(trigger);

  const style = document.createElement('style');
  style.id = 'account-sync-style';
  style.textContent = `
.account-sync-trigger{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:32px;padding:6px 10px;border:1px solid var(--cf-303b4d,#303b4d);border-radius:7px;background:var(--cf-101925,#101925);color:var(--cf-b7c5d7,#b7c5d7);font:650 11px/1 system-ui,"Segoe UI",sans-serif;white-space:nowrap;cursor:pointer}
.account-sync-trigger:hover{border-color:var(--cf-5f8278,#5f8278);color:#f2fff9}
.account-sync-trigger:focus-visible{outline:2px solid #b8f5dc;outline-offset:2px}
.account-sync-trigger-glyph{font-size:14px;line-height:1;color:#9fe9d1}
.account-sync-trigger[data-phase="synced"]{border-color:#567b6c}
.account-sync-trigger[data-phase="synced"] .account-sync-trigger-glyph{color:#8ee0b8}
.account-sync-trigger[data-phase="syncing"]{border-color:#7f709d}
.account-sync-trigger[data-phase="pending"],.account-sync-trigger[data-phase="offline"],.account-sync-trigger[data-phase="error"]{border-color:#8b7048}
.account-sync-trigger[data-phase="pending"] .account-sync-trigger-glyph,.account-sync-trigger[data-phase="offline"] .account-sync-trigger-glyph,.account-sync-trigger[data-phase="error"] .account-sync-trigger-glyph{color:#f0c987}
.account-sync-trigger[data-phase="paused"]{border-color:#8d6249}
.account-sync-trigger[data-phase="paused"] .account-sync-trigger-glyph{color:#e8a97d}
.account-sync-dialog{width:min(438px,calc(100vw - 24px));max-height:min(86dvh,680px);margin:auto;padding:0;border:1px solid #3d3858;border-radius:16px;background:#14111f;color:#eee9ff;box-shadow:0 24px 80px #000b;overflow:auto;overscroll-behavior:contain}
.account-sync-dialog::backdrop{background:#05070bbf;backdrop-filter:blur(5px)}
.account-sync-form{display:grid;gap:14px;padding:22px}
.account-sync-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px}
.account-sync-kicker{margin:0 0 5px;color:#a896ea;font:750 9px/1.2 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;letter-spacing:.14em}
.account-sync-title{margin:0;font-size:20px;line-height:1.15;letter-spacing:-.5px}
.account-sync-close{display:grid;place-items:center;flex:none;width:40px;height:40px;margin:-5px -4px 0 0;padding:0;border:1px solid #38334f;border-radius:9px;background:#1c182b;color:#b9aed0;font-size:22px;line-height:1;cursor:pointer}
.account-sync-close:hover{color:#fff;border-color:#6c608d}
.account-sync-copy{margin:0;color:#b8b0ca;font-size:13px;line-height:1.55}
.account-sync-field{display:grid;gap:6px;color:#d8d0e8;font-size:12px;font-weight:650}
.account-sync-field input{width:100%;min-height:46px;padding:10px 12px;border:1px solid #47415f;border-radius:9px;background:#0d1019;color:#f4f1ff;font:500 16px/1.3 system-ui,sans-serif;outline:none}
.account-sync-field input:focus{border-color:#b8f5dc;box-shadow:0 0 0 3px #b8f5dc1f}
.account-sync-field input:disabled{opacity:.65}
.account-sync-actions{display:grid;gap:8px}
.account-sync-primary,.account-sync-secondary{border-radius:9px;min-height:46px;padding:10px 14px;font:700 13px/1.2 system-ui,sans-serif;cursor:pointer}
.account-sync-primary{border:1px solid #b8f5dc;background:#d8f9e9;color:#102019}
.account-sync-primary:hover{background:#e9fff5}
.account-sync-secondary{border:1px solid #45405c;background:#1a1728;color:#d8d0e8}
.account-sync-secondary:hover{border-color:#71658f;color:#fff}
.account-sync-primary:disabled,.account-sync-secondary:disabled{opacity:.55;cursor:wait}
.account-sync-link{border:0;background:transparent;color:#cbbbe6;font:600 12px/1.4 system-ui,sans-serif;text-decoration:underline;text-underline-offset:3px;cursor:pointer;justify-self:start;padding:0}
.account-sync-status{margin:0;min-height:20px;color:#aaa0bd;font-size:12px;line-height:1.5;overflow-wrap:anywhere}
.account-sync-status[data-tone="ok"]{color:#8ee0b8}
.account-sync-status[data-tone="warn"]{color:#f0c987}
.account-sync-status[data-tone="error"]{color:#ff9aa8}
.account-sync-note{margin:0;padding-top:2px;border-top:1px solid #2d2941;color:#8e86a2;font-size:11px;line-height:1.55}
.account-sync-email{margin:0;color:#f1edff;font:600 13px/1.4 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;overflow-wrap:anywhere}
.account-sync-link-step{display:grid;gap:12px;padding-top:2px}
.account-sync-link-hint{margin:0;color:#b8b0ca;font-size:12px;line-height:1.5}
@media(max-width:700px){
  .account-sync-trigger{min-height:40px;padding:0 10px;font-size:10.5px}
  .account-sync-dialog{width:calc(100vw - 16px);max-height:calc(100dvh - 20px - env(safe-area-inset-top) - env(safe-area-inset-bottom))}
  .account-sync-form{padding:18px;padding-bottom:max(18px,env(safe-area-inset-bottom))}
  .account-sync-title{font-size:19px}
}
@media(prefers-reduced-motion:reduce){.account-sync-dialog::backdrop{backdrop-filter:none}}
`;
  document.head.append(style);

  const dialog = document.createElement('dialog');
  dialog.id = dialogId;
  dialog.className = 'account-sync-dialog';
  dialog.setAttribute('aria-labelledby', 'account-sync-title');
  dialog.innerHTML = `
    <form class="account-sync-form" novalidate>
      <div class="account-sync-head">
        <div>
          <p class="account-sync-kicker">ACCOUNT SYNC</p>
          <h2 class="account-sync-title" id="account-sync-title">Keep your Playground work</h2>
        </div>
        <button class="account-sync-close" type="button" data-action="close" aria-label="Close account sync">×</button>
      </div>
      <div data-stage="signed-out">
        <p class="account-sync-copy">Sign in with a one-time email link. Drafts and named versions save here first, then sync in the background.</p>
        <div class="account-sync-actions">
          <label class="account-sync-field">Email
            <input data-email type="email" inputmode="email" autocomplete="email" spellcheck="false" placeholder="you@example.com" aria-label="Email address">
          </label>
          <button class="account-sync-primary" data-action="send" type="submit">Email me a sign-in link</button>
        </div>
        <div class="account-sync-link-step" data-link-step hidden>
          <p class="account-sync-link-hint" data-link-hint></p>
          <label class="account-sync-field">Sign-in link
            <input data-link type="url" inputmode="url" autocomplete="off" spellcheck="false" placeholder="Paste the link from the email" aria-label="Sign-in link from the email">
          </label>
          <div class="account-sync-actions">
            <button class="account-sync-primary" data-action="verify-link" type="submit">Sign in</button>
            <button class="account-sync-link" data-action="change-email" type="button">Use a different email</button>
          </div>
        </div>
        <p class="account-sync-status" data-auth-status role="status" aria-live="polite"></p>
      </div>
      <div data-stage="signed-in" hidden>
        <p class="account-sync-copy">Signed in as</p>
        <p class="account-sync-email" data-email-text></p>
        <p class="account-sync-status" data-sync-status role="status" aria-live="polite"></p>
        <div class="account-sync-actions">
          <button class="account-sync-primary" data-action="sync" type="button">Sync now</button>
          <button class="account-sync-secondary" data-action="signout" type="button">Sign out</button>
        </div>
        <button class="account-sync-link" data-action="reset-owner" type="button" hidden>Use this browser for this account</button>
        <p class="account-sync-status" data-signout-status role="status" aria-live="polite"></p>
      </div>
      <p class="account-sync-note">Drafts and named versions sync. Other local tools and browser-only preferences stay on this device. Signing out keeps its local copy here, and saves made while signed out stay on this device.</p>
    </form>`;
  document.body.append(dialog);

  const refsValue = {
    dialog,
    signedOut: dialog.querySelector('[data-stage="signed-out"]'),
    signedInStage: dialog.querySelector('[data-stage="signed-in"]'),
    emailInput: dialog.querySelector('[data-email]'),
    emailText: dialog.querySelector('[data-email-text]'),
    linkStep: dialog.querySelector('[data-link-step]'),
    linkInput: dialog.querySelector('[data-link]'),
    linkHint: dialog.querySelector('[data-link-hint]'),
    authStatus: dialog.querySelector('[data-auth-status]'),
    statusText: dialog.querySelector('[data-sync-status]'),
    signoutStatus: dialog.querySelector('[data-signout-status]'),
    sendButton: dialog.querySelector('[data-action="send"]'),
    verifyLinkButton: dialog.querySelector('[data-action="verify-link"]'),
    syncButton: dialog.querySelector('[data-action="sync"]'),
    signOutButton: dialog.querySelector('[data-action="signout"]'),
    resetOwnerButton: dialog.querySelector('[data-action="reset-owner"]'),
    closeButton: dialog.querySelector('[data-action="close"]')
  };
  refs = refsValue;

  dialog.addEventListener('submit', event => {
    event.preventDefault();
    if (signedIn()) return;
    if (linkSentEmail) void verifyLink();
    else void sendLink();
  });
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
  dialog.querySelector('[data-action="close"]').addEventListener('click', () => dialog.close());
  dialog.querySelector('[data-action="change-email"]').addEventListener('click', () => {
    if (authBusy) return;
    resetAuthStep();
    refs.emailInput.focus();
    render();
  });
  dialog.querySelector('[data-action="sync"]').addEventListener('click', () => void syncNow());
  dialog.querySelector('[data-action="signout"]').addEventListener('click', () => void signOut());
  dialog.querySelector('[data-action="reset-owner"]').addEventListener('click', () => {
    if (authBusy) return;
    const go = typeof confirm === 'function' && confirm('This browser has sync data for another account. Clear the old sync queue and use this browser for this account? Your current Playground drafts stay in the editor.');
    if (!go) return;
    try { localStorage.removeItem(SYNC_STORAGE_KEY); } catch {}
    location.reload();
  });

  render();
}

// Ensure the account button is inserted after the unified header has mounted.
// Module scripts run before DOMContentLoaded; that gives the header module a
// chance to create its action rail before this button joins it.
if (document.readyState === 'complete') {
  installUi();
} else {
  document.addEventListener('DOMContentLoaded', installUi, {once: true});
}

window.addEventListener('online', () => {
  if (signedIn() && !syncPaused) scheduleSync(0);
});
window.addEventListener('offline', () => {
  if (signedIn()) {
    syncPhase = 'offline';
    render();
  }
});
window.addEventListener('storage', event => {
  if (event.key !== SYNC_SESSION_KEY) return;
  const session = client.readSession();
  const next = session?.user || null;
  if ((next?.id || null) === (account?.id || null)) {
    if (next && !account) acceptAccount(next);
    return;
  }
  if (account) {
    // Another tab changed the shared session. Stop before a queued item can
    // travel to a different account, then adopt the real current account.
    syncPaused = true;
    syncPhase = 'paused';
    render();
  }
  if (next) acceptAccount(next);
  else {
    account = null;
    syncPaused = false;
    syncPhase = 'local';
    render();
  }
});
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && signedIn() && !syncPaused && pendingCount(syncState)) scheduleSync(0);
});

void consumeIncomingLink();
if (account && client.configured) void refreshSession();
else if (account) { syncPhase = 'local'; render(); }
