// Copy text on secure and plain-HTTP origins. The async Clipboard API is
// unavailable on insecure LAN origins and in some embedded browsers, so fall
// back to a temporary selected textarea and execCommand('copy').
export async function copyText(text, {navigatorImpl = globalThis.navigator, documentImpl = globalThis.document} = {}) {
  const value = String(text ?? '');
  try {
    if (navigatorImpl?.clipboard && typeof navigatorImpl.clipboard.writeText === 'function') {
      await navigatorImpl.clipboard.writeText(value);
      return true;
    }
  } catch {}
  return legacyCopy(value, documentImpl);
}

export function legacyCopy(value, documentImpl = globalThis.document) {
  if (!documentImpl || typeof documentImpl.createElement !== 'function' || typeof documentImpl.execCommand !== 'function') return false;
  let area = null;
  let active = null;
  try {
    active = documentImpl.activeElement;
    area = documentImpl.createElement('textarea');
    area.value = String(value ?? '');
    area.setAttribute('readonly', '');
    area.setAttribute('aria-hidden', 'true');
    area.style.position = 'fixed';
    area.style.top = '0';
    area.style.left = '-9999px';
    area.style.opacity = '0';
    documentImpl.body.append(area);
    area.focus?.({preventScroll: true});
    area.select?.();
    area.setSelectionRange?.(0, area.value.length);
    return Boolean(documentImpl.execCommand('copy'));
  } catch {
    return false;
  } finally {
    try { area?.remove?.(); } catch {}
    try { active?.focus?.({preventScroll: true}); } catch {}
  }
}
