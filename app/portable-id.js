// Stable IDs that also work on plain-HTTP LAN origins. crypto.randomUUID is
// limited to secure contexts, so fall back to getRandomValues or Math.random.
export function newId(prefix = '', cryptoImpl = globalThis.crypto) {
  let id = '';
  try {
    if (cryptoImpl && typeof cryptoImpl.randomUUID === 'function') id = cryptoImpl.randomUUID();
  } catch {}
  if (!id) {
    try {
      const bytes = new Uint8Array(16);
      if (cryptoImpl && typeof cryptoImpl.getRandomValues === 'function') cryptoImpl.getRandomValues(bytes);
      else for (let index = 0; index < bytes.length; index += 1) bytes[index] = Math.floor(Math.random() * 256);
      bytes[6] = (bytes[6] & 0x0f) | 0x40;
      bytes[8] = (bytes[8] & 0x3f) | 0x80;
      const hex = Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
      id = `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
    } catch {
      id = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
    }
  }
  return prefix ? prefix + id : id;
}
