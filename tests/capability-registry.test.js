import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {
  CAPABILITIES,
  CAPABILITY_FEATURES,
  CAPABILITY_LANGUAGES,
  CAPABILITY_STATUS,
  capabilitiesFor,
  capabilityFor,
  capabilityNotice,
  capabilityReady,
  capabilityWorks
} from '../app/capability-registry.js';
import {
  checkAgreement,
  checkEvidenceFiles,
  checkOffered,
  loadFacts,
  parseMethodInventory,
  probeTraceLanguages,
  renderMarkdown,
  validateRecords
} from '../tools/capability-check.mjs';
import {parseOffered} from '../tools/runtime-registry-check.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const copy = () => CAPABILITIES.map(record => ({...record, evidence: [...record.evidence]}));

test('the registry has one cell for every language and feature', () => {
  assert.equal(CAPABILITY_LANGUAGES.length, 11);
  assert.equal(CAPABILITY_FEATURES.length, 8);
  assert.equal(CAPABILITIES.length, 88);
  assert.deepEqual(validateRecords(CAPABILITIES), []);
  assert.ok(CAPABILITY_STATUS.includes('ready'));
});

test('every cell agrees with the source modules and evidence files exist', async () => {
  const facts = await loadFacts(root);
  assert.deepEqual(validateRecords(CAPABILITIES), []);
  assert.deepEqual(checkAgreement(CAPABILITIES, facts), []);
  assert.deepEqual(await checkEvidenceFiles(CAPABILITIES, root), []);
  assert.equal(parseMethodInventory(facts.methodInventory).Ruby, 994);
});

test('lookup helpers separate a working path from a ready surface gate', () => {
  assert.equal(capabilityFor('javascript', 'trace').status, 'limited');
  assert.equal(capabilityFor('elixir', 'run').status, 'unavailable');
  assert.ok(capabilityFor('elixir', 'run').reason.length > 0);
  assert.equal(capabilityFor('ruby', 'missing'), null);
  assert.equal(capabilityWorks('javascript', 'trace'), true, 'a recorded trace path exists in Playground and Practice');
  assert.equal(capabilityReady('javascript', 'trace'), false, 'the Trace picker must stay gated');
  assert.equal(capabilityReady('javascript', 'lessonExamples'), true);
  assert.equal(capabilityWorks('elixir', 'run'), false);
  assert.equal(capabilityReady('elixir', 'run'), false);
  assert.equal(capabilitiesFor('ruby').length, 8);
  assert.match(capabilityNotice('elixir', 'practice').nextStep, /Export/);
});

test('trace support follows the real instrumentation probes', () => {
  const trace = probeTraceLanguages();
  for (const language of ['javascript', 'python', 'ruby', 'c', 'cpp', 'rust', 'go', 'csharp', 'java']) {
    assert.ok(trace.includes(language), language + ' has a trace probe');
  }
  assert.ok(!trace.includes('crystal'), 'Crystal has no line or scalar probe');
  assert.ok(!trace.includes('elixir'), 'Elixir has no probe');
  assert.equal(capabilityFor('crystal', 'trace').status, 'unavailable');
});

test('the matrix page matches the registry', async () => {
  const doc = await readFile(join(root, 'docs/capability-matrix.md'), 'utf8');
  assert.equal(doc.replace(/\r\n/g, '\n'), renderMarkdown(CAPABILITIES));
});

test('the Playground picker offers exactly the registered languages', async () => {
  const [html, deferred] = await Promise.all([
    readFile(join(root, 'app/index.html'), 'utf8'),
    readFile(join(root, 'app/index-deferred.tpl'), 'utf8')
  ]);
  const offered = parseOffered(html + deferred);
  assert.deepEqual(checkOffered(CAPABILITIES, offered), []);
  const missingRuby = checkOffered(CAPABILITIES, offered.filter(item => item.id !== 'ruby'));
  assert.ok(missingRuby.some(error => error.includes('picker is missing ruby')));
});

test('agreement rejects a wrong run, preview, translation or lesson status', async () => {
  const facts = await loadFacts(root);
  const flip = (language, feature, patch) => copy().map(record =>
    record.language === language && record.feature === feature ? {...record, ...patch} : record
  );
  assert.ok(checkAgreement(flip('elixir', 'run', {status: 'ready'}), facts).some(error => error.includes('elixir / run')));
  assert.ok(checkAgreement(flip('ruby', 'livePreview', {status: 'limited'}), facts).some(error => error.includes('ruby / livePreview')));
  assert.ok(checkAgreement(flip('go', 'translation', {status: 'limited'}), facts).some(error => error.includes('go / translation')));
  assert.ok(checkAgreement(flip('crystal', 'lessonExamples', {status: 'limited'}), facts).some(error => error.includes('crystal / lessonExamples')));
  assert.ok(checkAgreement(flip('elixir', 'practice', {status: 'limited'}), facts).some(error => error.includes('elixir / practice')));
  assert.ok(checkAgreement(flip('ruby', 'trace', {status: 'ready'}), facts).some(error => error.includes('ruby / trace')));
  assert.ok(checkAgreement(flip('crystal', 'trace', {status: 'limited'}), facts).some(error => error.includes('crystal / trace')));
});

test('validation rejects a missing cell, duplicate cell, bad status and bad evidence', () => {
  assert.ok(validateRecords(CAPABILITIES.slice(1)).some(error => error.includes('missing')));
  const duplicate = [...copy(), {...copy()[0]}];
  assert.ok(validateRecords(duplicate).some(error => error.includes('duplicate cell')));
  const badStatus = copy();
  badStatus[0].status = 'magic';
  assert.ok(validateRecords(badStatus).some(error => error.includes('unknown status')));
  const badEvidence = copy();
  badEvidence[0].evidence = ['../outside.js'];
  assert.ok(validateRecords(badEvidence).some(error => error.includes('bad evidence path')));
  const noNext = copy();
  noNext[0].nextStep = '';
  assert.ok(validateRecords(noNext).some(error => error.includes('missing nextStep')));
});

test('method inventory drift and missing evidence files are reported', async () => {
  const facts = await loadFacts(root);
  const changed = {
    ...facts,
    methodInventory: facts.methodInventory.replace(
      /\| Ruby \| `app\/ruby-official-docs.json` \| 994 \|/,
      '| Ruby | `app/ruby-official-docs.json` | 993 |'
    )
  };
  assert.ok(checkAgreement(CAPABILITIES, changed).some(error => error.includes('ruby / methods')));
  const missing = copy();
  missing[0].evidence = ['docs/does-not-exist.md'];
  assert.ok((await checkEvidenceFiles(missing, root)).some(error => error.includes('docs/does-not-exist.md')));
});
