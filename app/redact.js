// Shared redaction for diagnostic text, logs and error messages (SEC04).
//
// redactSensitiveText() masks credentials, tokens, email addresses and home
// directory paths but keeps normal compiler messages, relative file names and
// line numbers readable. It is pure and works in the browser and in Node.

const SECRET_RULES = [
  [/-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z ]*PRIVATE KEY-----/g, '<private key>'],
  [/\bsk-(?:proj-|ant-|live-|test-|svcacct-)?[A-Za-z0-9_-]{16,}\b/g, '<key>'],
  [/\bAIza[0-9A-Za-z_-]{20,}\b/g, '<key>'],
  [/\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{20,}\b/g, '<key>'],
  [/\bgithub_pat_[A-Za-z0-9_]{20,}\b/g, '<key>'],
  [/\bxox[baprs]-[A-Za-z0-9-]{10,}\b/g, '<key>'],
  [/\bAKIA[0-9A-Z]{16}\b/g, '<key>'],
  [/\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{4,}\b/g, '<token>'],
  [/\b(Bearer|Basic)\s+[A-Za-z0-9._~+/=-]{8,}/gi, '$1 <token>'],
  [/\b((?:[A-Za-z0-9]+[_.-])*(?:api[_-]?key|apikey|access[_-]?token|token|secret|password|passwd|authorization|cookie))(\s*[=:]\s*)(["']?)([^\s"'&,;]{4,})\3/gi, '$1$2$3<redacted>$3'],
  [/([?&](?:key|api_key|apikey|token|access_token|secret|password|auth|code)=)[^&#\s]+/gi, '$1<redacted>']
];

const EMAIL_PATTERN = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g;

/** Replace Windows and POSIX home directory paths with <home>. */
export function redactHomePaths(value) {
  let text = String(value ?? '');
  text = text.replace(/(?:[A-Za-z]:)?[\\/]+(?:Users|Documents and Settings)[\\/]+[^\\/\s:"'<>|]+/gi, '<home>');
  text = text.replace(/(^|[^A-Za-z0-9_.-])\/home\/[^/\s:"'<>|]+/g, '$1<home>');
  return text;
}

/**
 * Mask secrets, tokens, emails and (unless `paths: false`) home paths.
 * Ordinary compiler text such as `main.rs:3:5: error:` is left unchanged.
 */
export function redactSensitiveText(value, { paths = true } = {}) {
  let text = String(value ?? '');
  for (const [pattern, replacement] of SECRET_RULES) text = text.replace(pattern, replacement);
  text = text.replace(EMAIL_PATTERN, '<email>');
  if (paths) text = redactHomePaths(text);
  return text;
}

/** Show only the first letter and the domain of an email address. */
export function maskEmail(value) {
  const email = String(value ?? '').trim();
  const at = email.lastIndexOf('@');
  if (at <= 0) return '<email>';
  return email.slice(0, 1) + '***' + email.slice(at);
}
