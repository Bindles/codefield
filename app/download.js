// Download a Blob in a way that works in browsers that require the link to be
// attached to the document before click().
export function downloadBlob(blob, filename) {
  if (typeof document === 'undefined' || typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') return false;
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename || 'download';
  link.rel = 'noopener';
  link.style.display = 'none';
  document.body.append(link);
  try { link.click(); } finally { link.remove(); }
  setTimeout(() => { try { URL.revokeObjectURL(url); } catch {} }, 1500);
  return true;
}

export function downloadText(text, filename, type = 'text/plain;charset=utf-8') {
  return downloadBlob(new Blob([String(text ?? '')], {type}), filename);
}
