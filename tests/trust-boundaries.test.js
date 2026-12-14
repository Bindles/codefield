import test from 'node:test';
import assert from 'node:assert/strict';
import {
  baseOrigins,
  classifyHost,
  checkManifest,
  fetchTargets,
  htmlSinks,
  scanBrowserEnv,
  scanSecrets
} from '../tools/trust-boundaries.mjs';

const base64url = value => Buffer.from(JSON.stringify(value)).toString('base64url');
const jwt = payload => base64url({alg: 'HS256', typ: 'JWT'}) + '.' + base64url(payload) + '.signature';

test('flags a secret-shaped OpenAI key and never returns the value', () => {
  const key = 'sk-' + 'a1B2'.repeat(10);
  const findings = scanSecrets('const key = "' + key + '";', 'app/demo.js');
  assert.deepEqual(findings, [{rule: 'openai-key', file: 'app/demo.js', line: 1}]);
  assert.equal(JSON.stringify(findings).includes(key), false);
});

test('flags Google, GitHub, AWS and Stripe shapes', () => {
  const google = 'AIza' + 'A'.repeat(35);
  const github = 'ghp_' + 'b'.repeat(36);
  const aws = 'AKIA' + 'C'.repeat(16);
  const stripe = 'sk_live_' + 'd'.repeat(24);
  const text = [google, github, aws, stripe].join('\n');
  const rules = scanSecrets(text).map(item => item.rule);
  assert.deepEqual(rules.sort(), ['aws-access-key', 'github-token', 'google-api-key', 'stripe-live-key']);
});

test('flags a service-role JWT but not an anon JWT', () => {
  const service = jwt({role: 'service_role'});
  const anon = jwt({role: 'anon'});
  assert.deepEqual(scanSecrets(service).map(item => item.rule), ['service-role-jwt']);
  assert.deepEqual(scanSecrets(anon), []);
});

test('a prose mention of service_role is not a secret', () => {
  const text = '// Never put a service_role key or a secret in this file.';
  assert.deepEqual(scanSecrets(text), []);
});

test('does not flag the publishable Supabase key', () => {
  const text = "export const SUPABASE_ANON_KEY = 'sb_publishable_abcdefghijklmnopqrstuvwxyz';";
  assert.deepEqual(scanSecrets(text), []);
});

test('a private key block is a hard finding', () => {
  const text = '-----BEGIN RSA PRIVATE KEY-----\nMIIE\n-----END RSA PRIVATE KEY-----';
  assert.deepEqual(scanSecrets(text).map(item => item.rule), ['private-key-block']);
});

test('browser code must not read a service-role environment value', () => {
  assert.deepEqual(
    scanBrowserEnv('const k = process.env.SUPABASE_SERVICE_ROLE_KEY;').map(item => item.rule),
    ['service-role-env']
  );
  assert.deepEqual(scanBrowserEnv('const port = process.env.CODEFIELD_PORT;'), []);
});

test('fetch targets keep the literal prefix and drop dynamic parts', () => {
  const text = [
    "fetch('https://godbolt.org/api/compiler/g132/compile')",
    'fetch(`https://play.rust-lang.org/execute`)',
    'fetch(`https://example.com/${id}`)',
    'fetch(url)'
  ].join('\n');
  const targets = fetchTargets(text);
  assert.deepEqual(targets.map(item => item.host), ['godbolt.org', 'play.rust-lang.org', 'example.com']);
  assert.deepEqual(targets.map(item => item.line), [1, 2, 3]);
});

test('base constants count as reachable origins', () => {
  const text = [
    "baseUrl: 'https://text.pollinations.ai/v1',",
    "export const SUPABASE_URL = 'https://demo.supabase.co';",
    "const label = 'Read the docs at https://example.com/docs';",
    'const other = 1;'
  ].join('\n');
  assert.deepEqual(baseOrigins(text).map(item => item.host), ['text.pollinations.ai', 'demo.supabase.co']);
  assert.deepEqual(baseOrigins(text).map(item => item.line), [1, 2]);
});

test('known, account, local and unknown hosts are separated', () => {
  assert.equal(classifyHost('godbolt.org').kind, 'egress');
  assert.equal(classifyHost('abcd.supabase.co').kind, 'account');
  assert.equal(classifyHost('127.0.0.1').kind, 'local');
  assert.equal(classifyHost('unknown.example').kind, 'unknown');
});

test('classifies innerHTML as static, guarded or unproven', () => {
  const text = [
    "node.innerHTML = '<b>Ready</b>';",
    'node.innerHTML = `<span>${name}</span>`;',
    "node.innerHTML = sanitizeHtml(markup);",
    "node.innerHTML = '';"
  ].join('\n');
  assert.deepEqual(htmlSinks(text).map(item => item.verdict), ['static', 'unproven', 'guarded', 'static']);
});

test('a tight extension manifest passes and a wildcard fails', () => {
  const good = {
    host_permissions: ['https://leetcode.com/*'],
    optional_host_permissions: ['https://play.rust-lang.org/*', 'https://godbolt.org/*'],
    content_scripts: [{matches: ['https://leetcode.com/*']}],
    content_security_policy: {sandbox: "sandbox allow-scripts; default-src 'none'; connect-src 'none';"}
  };
  assert.deepEqual(checkManifest(good), {hard: [], review: []});

  const wildcard = {...good, host_permissions: ['<all_urls>']};
  assert.equal(checkManifest(wildcard).hard[0].rule, 'extension-wildcard-host');

  const openNetwork = {...good, content_security_policy: {sandbox: "default-src 'none';"}};
  assert.equal(checkManifest(openNetwork).hard[0].rule, 'sandbox-can-call-network');

  const wideScript = {...good, content_scripts: [{matches: ['https://example.com/*']}]};
  assert.equal(checkManifest(wideScript).review[0].rule, 'content-script-scope');
});
