// Batch selection and moves for the Files tree.
//
// The tree owns the visible order and the DOM. This module owns the rules:
// which ids a shift-click covers, which selected folders already travel with a
// selected ancestor, which moves are impossible, and how a move is undone.
// It never touches storage, the DOM or the clipboard.

import {findEntry, isDescendant, moveEntry, pathFor, renameEntry} from './workspace-library.js';

function uniqueIds(values) {
  return [...new Set((Array.isArray(values) ? values : []).map(String).filter(Boolean))];
}

/** The inclusive slice between two ids in visible tree order. */
export function selectionRange(order, anchorId, targetId) {
  const ids = Array.isArray(order) ? order.map(String) : [];
  const target = String(targetId ?? '');
  if (!target) return [];
  const anchor = String(anchorId ?? '');
  const start = ids.indexOf(anchor);
  const end = ids.indexOf(target);
  if (start < 0 || end < 0) return [target];
  const [from, to] = start <= end ? [start, end] : [end, start];
  return uniqueIds(ids.slice(from, to + 1));
}

/**
 * The next selection after a click. `order` is the visible tree order; it is
 * needed for a shift-click. Without it, a shift-click falls back to the
 * current selection plus the target.
 */
export function nextSelection(current, targetId, {shift = false, toggle = false, order = null} = {}) {
  const target = String(targetId ?? '');
  const ids = uniqueIds(current?.ids || []);
  if (!target) return {ids, anchorId: String(current?.anchorId || '')};
  if (toggle) {
    const next = ids.includes(target) ? ids.filter(id => id !== target) : [...ids, target];
    return {ids: uniqueIds(next), anchorId: String(current?.anchorId || target)};
  }
  if (shift) {
    const anchor = String(current?.anchorId || ids[0] || target);
    const visible = Array.isArray(order) ? order : Array.isArray(current?.order) ? current.order : ids;
    const range = selectionRange(visible, anchor, target);
    return {ids: range.includes(anchor) ? range : uniqueIds([anchor, ...range]), anchorId: anchor};
  }
  return {ids: [target], anchorId: target};
}

function coveredBySelectedParent(library, entry, selected) {
  const seen = new Set();
  let parent = findEntry(library, entry.parentId);
  while (parent && !seen.has(parent.id)) {
    if (parent.type === 'folder' && selected.has(parent.id)) return true;
    seen.add(parent.id);
    parent = findEntry(library, parent.parentId);
  }
  return false;
}

/**
 * Move a mixed set into one folder. A selected folder carries its children, so
 * a child that is also selected is skipped. Every successful move is recorded
 * in the returned undo object, in move order.
 */
export function moveMany(library, ids, parentId = 'root') {
  const target = String(parentId || 'root');
  if (target !== 'root') {
    const parent = findEntry(library, target);
    if (!parent || parent.type !== 'folder') throw new Error('Choose an existing folder.');
  }
  const requested = uniqueIds(ids);
  const selected = new Set(requested);
  const moved = [];
  const skipped = [];
  const collisions = [];
  const undo = {entries: []};

  for (const id of requested) {
    const entry = findEntry(library, id);
    if (!entry) {
      skipped.push({id, reason: 'missing'});
      continue;
    }
    if (entry.parentId === target) {
      skipped.push({id, reason: 'already there'});
      continue;
    }
    if (entry.type === 'folder' && (entry.id === target || isDescendant(library, entry.id, target))) {
      skipped.push({id, reason: 'inside itself'});
      continue;
    }
    if (coveredBySelectedParent(library, entry, selected)) {
      skipped.push({id, reason: 'covered by parent'});
      continue;
    }

    const from = pathFor(library, id);
    const originalParent = entry.parentId;
    const originalName = entry.name;
    try {
      moveEntry(library, id, target);
    } catch {
      skipped.push({id, reason: 'move failed'});
      continue;
    }
    const to = pathFor(library, id);
    if (entry.name !== originalName) {
      collisions.push({id, fromName: originalName, toName: entry.name});
    }
    moved.push({id, from, to, name: entry.name});
    undo.entries.push({id, parentId: originalParent, name: originalName});
  }

  return {moved, skipped, collisions, undo};
}

/**
 * Restore a moveMany result. Missing entries are skipped. A name that another
 * entry now holds gets the library's usual numeric suffix.
 */
export function undoMove(library, undo) {
  const records = [...(undo?.entries || [])].reverse();
  const restored = [];
  const skipped = [];
  for (const record of records) {
    if (!record?.id || !findEntry(library, record.id)) {
      skipped.push({id: record?.id || '', reason: 'missing'});
      continue;
    }
    try {
      moveEntry(library, record.id, record.parentId || 'root');
      if (record.name) renameEntry(library, record.id, record.name);
      restored.push({id: record.id, path: pathFor(library, record.id)});
    } catch {
      skipped.push({id: record.id, reason: 'move failed'});
    }
  }
  return {restored, skipped};
}
