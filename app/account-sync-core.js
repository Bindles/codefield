/*
 * Local-first sync primitives. No DOM and no network here.
 *
 * Every saved item has its own timestamp. The queue holds the keys whose local
 * value has not reached the account yet. Signing out does not clear the local
 * items or the queue; signing in to another account does not upload them.
 */
export const SYNC_STORAGE_KEY = 'codefield.sync.v1';
export const DRAFT_PREFIX = 'playground.draft.';
export const VERSIONS_KEY = 'playground.versions';
export const SYNC_KEY_PATTERN = /^[a-z0-9][a-z0-9._:-]{0,95}$/;

export function emptySyncState() {
  return {owner: null, pendingBaseline: false, items: {}, queue: []};
}

export function draftKey(language) {
  return `${DRAFT_PREFIX}${language}`;
}

function normalizedItem(item, key = item?.key) {
  if (!item
    || typeof key !== 'string'
    || !SYNC_KEY_PATTERN.test(key)
    || item.key !== key
    || typeof item.value !== 'string'
    || !Number.isSafeInteger(item.updatedAt)
    || item.updatedAt < 1) return null;
  return {key, value: item.value, updatedAt: item.updatedAt};
}

export function normalizeSyncState(raw) {
  const state = emptySyncState();
  if (!raw || typeof raw !== 'object') return state;
  if (typeof raw.owner === 'string' && raw.owner) state.owner = raw.owner;
  state.pendingBaseline = raw.pendingBaseline === true;
  for (const item of Object.values(raw.items || {})) {
    const value = normalizedItem(item);
    if (value) state.items[value.key] = value;
  }
  const queue = Array.isArray(raw.queue) ? raw.queue : [];
  state.queue = [...new Set(queue.filter(key => typeof key === 'string' && state.items[key]))];
  return state;
}

export function readSyncState(storage = globalThis.localStorage) {
  try {
    return normalizeSyncState(JSON.parse(storage?.getItem(SYNC_STORAGE_KEY) || 'null'));
  } catch {
    return emptySyncState();
  }
}

export function writeSyncState(storage, state) {
  try {
    storage.setItem(SYNC_STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

function enqueue(state, key) {
  if (!state.queue.includes(key)) state.queue.push(key);
}

/**
 * Save one item locally and put it in the durable outbox. Timestamps are
 * monotonic per item, so a device clock that moves backwards cannot make a new
 * edit look older than the value already on this device.
 */
export function saveLocalItem(state, key, value, updatedAt = Date.now()) {
  const candidate = normalizedItem({key, value, updatedAt}, key);
  if (!candidate) return false;
  const previous = state.items[key];
  if (previous && candidate.updatedAt <= previous.updatedAt) {
    candidate.updatedAt = previous.updatedAt + 1;
  }
  state.items[key] = candidate;
  enqueue(state, key);
  return true;
}

export function pendingItems(state) {
  return state.queue
    .map(key => state.items[key])
    .filter(Boolean)
    .map(item => ({...item}));
}

export function pendingCount(state) {
  return pendingItems(state).length;
}

function serverItemMap(items) {
  const map = Object.create(null);
  for (const item of Array.isArray(items) ? items : []) {
    const value = normalizedItem(item);
    if (value) map[value.key] = value;
  }
  return map;
}

function parsedVersions(value) {
  if (typeof value !== 'string') return null;
  try {
    const list = JSON.parse(value);
    return Array.isArray(list) ? list : null;
  } catch {
    return null;
  }
}

/**
 * The version list is one sync item, but it is made of independent versions.
 * Merge by version ID only for a device's first account connection. After that,
 * ordinary item-level last-write-wins applies again, so a deletion can sync.
 */
export function mergeVersionValues(localValue, remoteValue) {
  const local = parsedVersions(localValue);
  const remote = parsedVersions(remoteValue);
  if (!local || !remote) return null;
  const byId = new Map();
  for (const list of [local, remote]) {
    for (const version of list) {
      if (!version || typeof version.id !== 'string' || !version.id || byId.has(version.id)) continue;
      byId.set(version.id, version);
    }
  }
  return JSON.stringify([...byId.values()]
    .sort((left, right) => String(right.createdAt || '').localeCompare(String(left.createdAt || '')))
    .slice(0, 50));
}

/**
 * Merge a full server snapshot into local work.
 *
 * - A newer server item replaces the local item and leaves the queue.
 * - A newer (or missing) local item stays and enters the queue.
 * - An exact timestamp tie goes to the server, matching the server rule.
 *
 * Returns the keys whose displayed value should be applied to the app.
 */
export function mergeServerItems(state, serverItems, serverTime = Date.now()) {
  const remote = serverItemMap(serverItems);
  const applied = [];
  const now = Number.isSafeInteger(serverTime) ? serverTime : Date.now();
  for (const [key, item] of Object.entries(remote)) {
    const local = state.items[key];
    if (state.pendingBaseline && key === VERSIONS_KEY && local) {
      const mergedValue = mergeVersionValues(local.value, item.value);
      if (mergedValue !== null) {
        if (mergedValue !== local.value) applied.push(key);
        state.items[key] = {
          key,
          value: mergedValue,
          updatedAt: Math.max(local.updatedAt, item.updatedAt + 1, now)
        };
        enqueue(state, key);
        continue;
      }
    }
    if (!local || item.updatedAt >= local.updatedAt) {
      if (!local || local.value !== item.value) applied.push(key);
      state.items[key] = {...item};
      state.queue = state.queue.filter(candidate => candidate !== key);
    } else {
      enqueue(state, key);
    }
  }
  for (const key of Object.keys(state.items)) {
    if (!remote[key]) enqueue(state, key);
  }
  return applied;
}

/**
 * Reconcile the server's response after a push. This also accepts new items
 * another device wrote between the pull and this push, but never lets an older
 * server value replace a newer local edit or remove that edit from the queue.
 */
export function reconcileServerItems(state, serverItems) {
  const remote = serverItemMap(serverItems);
  const applied = [];
  for (const [key, item] of Object.entries(remote)) {
    const local = state.items[key];
    if (!local || item.updatedAt >= local.updatedAt) {
      if (!local || local.value !== item.value) applied.push(key);
      state.items[key] = {...item};
      state.queue = state.queue.filter(candidate => candidate !== key);
    }
  }
  state.queue = state.queue.filter(key => {
    const local = state.items[key];
    const item = remote[key];
    return Boolean(local && (!item || item.updatedAt < local.updatedAt));
  });
  return applied;
}

export function seedVersions(state, versions) {
  if (state.items[VERSIONS_KEY] || !Array.isArray(versions) || !versions.length) return false;
  return saveLocalItem(state, VERSIONS_KEY, JSON.stringify(versions), 1);
}

/**
 * Capture the editor value before the first account pull. A starter value is
 * not local work, so it must not overwrite a real draft from another device.
 */
export function seedDraft(state, language, code, starter) {
  if (typeof language !== 'string' || !language || typeof code !== 'string' || code === starter) return false;
  const key = draftKey(language);
  const existing = state.items[key];
  if (existing && existing.value === code) return false;
  return saveLocalItem(state, key, code);
}

export function draftsFromItems(items) {
  const drafts = {};
  for (const [key, item] of Object.entries(items || {})) {
    if (!key.startsWith(DRAFT_PREFIX) || typeof item?.value !== 'string') continue;
    const language = key.slice(DRAFT_PREFIX.length);
    if (!language) continue;
    drafts[language] = item.value;
  }
  return drafts;
}

export function versionsFromItems(items) {
  const value = items?.[VERSIONS_KEY]?.value;
  if (typeof value !== 'string') return undefined;
  try {
    const versions = JSON.parse(value);
    return Array.isArray(versions) ? versions : undefined;
  } catch {
    return undefined;
  }
}
