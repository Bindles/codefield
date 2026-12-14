// Line diff for the version history panel.
//
// Data only: no DOM, no storage, no imports. The panel asks for the lines that
// changed between the current file and one saved version. Line numbers are
// 1-based and read top to bottom, so the result can be painted in order.

export const MAX_DIFF_CELLS = 1_000_000;

/** Split text into lines. CRLF becomes LF; a trailing newline keeps its line. */
export function splitLines(text) {
  return String(text ?? '').replace(/\r\n/g, '\n').split('\n');
}

function same(text, beforeLine, afterLine) {
  return {type: 'same', text, beforeLine, afterLine};
}

/** Longest common subsequence line diff with a bounded matrix. */
export function diffLines(before, after) {
  const a = splitLines(before);
  const b = splitLines(after);
  const output = [];
  let beforeNo = 1;
  let afterNo = 1;

  let start = 0;
  while (start < a.length && start < b.length && a[start] === b[start]) {
    output.push(same(a[start], beforeNo, afterNo));
    beforeNo += 1;
    afterNo += 1;
    start += 1;
  }

  let endA = a.length;
  let endB = b.length;
  while (endA > start && endB > start && a[endA - 1] === b[endB - 1]) {
    endA -= 1;
    endB -= 1;
  }

  const middleA = a.slice(start, endA);
  const middleB = b.slice(start, endB);
  const n = middleA.length;
  const m = middleB.length;

  if (n * m > MAX_DIFF_CELLS) {
    // A huge rewrite is cheaper to show as one removed block and one added
    // block. The lines stay in source order inside each block.
    for (const text of middleA) {
      output.push({type: 'remove', text, beforeLine: beforeNo, afterLine: 0});
      beforeNo += 1;
    }
    for (const text of middleB) {
      output.push({type: 'add', text, beforeLine: 0, afterLine: afterNo});
      afterNo += 1;
    }
  } else if (n || m) {
    const width = m + 1;
    const table = new Uint32Array((n + 1) * width);
    for (let i = n - 1; i >= 0; i -= 1) {
      for (let j = m - 1; j >= 0; j -= 1) {
        table[i * width + j] = middleA[i] === middleB[j]
          ? table[(i + 1) * width + j + 1] + 1
          : Math.max(table[(i + 1) * width + j], table[i * width + j + 1]);
      }
    }
    let i = 0;
    let j = 0;
    while (i < n && j < m) {
      if (middleA[i] === middleB[j]) {
        output.push(same(middleA[i], beforeNo, afterNo));
        beforeNo += 1;
        afterNo += 1;
        i += 1;
        j += 1;
      } else if (table[(i + 1) * width + j] >= table[i * width + j + 1]) {
        output.push({type: 'remove', text: middleA[i], beforeLine: beforeNo, afterLine: 0});
        beforeNo += 1;
        i += 1;
      } else {
        output.push({type: 'add', text: middleB[j], beforeLine: 0, afterLine: afterNo});
        afterNo += 1;
        j += 1;
      }
    }
    while (i < n) {
      output.push({type: 'remove', text: middleA[i], beforeLine: beforeNo, afterLine: 0});
      beforeNo += 1;
      i += 1;
    }
    while (j < m) {
      output.push({type: 'add', text: middleB[j], beforeLine: 0, afterLine: afterNo});
      afterNo += 1;
      j += 1;
    }
  }

  for (let index = endA; index < a.length; index += 1) {
    output.push(same(a[index], beforeNo, afterNo));
    beforeNo += 1;
    afterNo += 1;
  }
  return output;
}

/** Counts for the summary line. */
export function diffStats(before, after) {
  const stats = {added: 0, removed: 0, same: 0, changed: 0};
  for (const line of diffLines(before, after)) {
    if (line.type === 'add') stats.added += 1;
    else if (line.type === 'remove') stats.removed += 1;
    else stats.same += 1;
  }
  stats.changed = stats.added + stats.removed;
  return stats;
}

/**
 * A plain-text rename note. Names compare after NFC normalization, so the same
 * name in composed and decomposed form is not reported as a rename. The old
 * name is returned as it was stored.
 */
export function renameNote(currentName, version) {
  const oldName = typeof version?.name === 'string' ? version.name : '';
  const nextName = typeof currentName === 'string' ? currentName : '';
  if (!oldName || !nextName) return '';
  return oldName.normalize('NFC') === nextName.normalize('NFC')
    ? ''
    : 'Renamed from “' + oldName + '”';
}

/** The label above a diff. Plain text only. */
export function versionTitle(version) {
  return typeof version?.label === 'string' && version.label ? version.label : 'Version';
}
