// Free and Pro entitlements, as data.
//
// No billing, no network, no DOM. A surface asks `can(plan, featureId)` and
// renders the gate it is told to render. The price is a hypothesis until PA02;
// nothing here charges anyone.
//
// Every Pro feature points at a card that will build it. A Pro feature cannot
// be enforced by existing code, because the paid capability does not exist yet.

export const PLANS = Object.freeze({
  free: Object.freeze({
    id: 'free',
    label: 'Free playground',
    price: 0,
    note: 'No account, no key and no network needed for the editor, run and local files.'
  }),
  pro: Object.freeze({
    id: 'pro',
    label: 'Pro paths',
    price: null,
    note: 'Price is undecided until PA02 and the five-learner study in PA03.'
  })
});

// The sub-spec names $19 per month and $149 per year. That is a hypothesis,
// not a decision. Amounts are in cents so no float rounding can creep in.
export const PRICING = Object.freeze({
  currency: 'USD',
  monthly: 1900,
  yearly: 14900,
  status: 'hypothesis',
  source: 'owner sub-spec, 14 December 2026',
  decidedBy: 'PA02 after PA01 and SEC04'
});

const RAW_FEATURES = [
  {
    id: 'playground',
    label: 'Playground editor, live values and local run',
    plan: 'free',
    enforcement: {kind: 'code', ref: 'app/app.js'},
    check: 'docs/critical-journey.md',
    note: 'The acquisition surface. Never gate it behind an account or a price.'
  },
  {
    id: 'files-library',
    label: 'Local Files library, versions and export',
    plan: 'free',
    enforcement: {kind: 'code', ref: 'app/workspace-library.js'},
    check: 'docs/concurrent-saves.md',
    note: 'Local storage only. Pro sync (PA08) is a separate feature.'
  },
  {
    id: 'practice-catalog',
    label: 'Practice catalog and published examples',
    plan: 'free',
    enforcement: {kind: 'code', ref: 'app/problems-v2.html'},
    check: 'docs/critical-journey.md',
    note: 'Remote compilers stay opt-in and labelled.'
  },
  {
    id: 'books-import',
    label: 'Book import and local study guidance',
    plan: 'free',
    enforcement: {kind: 'code', ref: 'app/book-studio.js'},
    check: 'docs/WORKSPACE-READINESS.md',
    note: 'The existing book access-code gate stays as it is.'
  },
  {
    id: 'ai-byok',
    label: 'AI Studio with your own provider key',
    plan: 'free',
    enforcement: {kind: 'code', ref: 'app/ai-client.js'},
    check: 'docs/trust-boundaries.md',
    note: 'The key stays in the browser. No hosted mentor credit is used.'
  },
  {
    id: 'account-sync-basic',
    label: 'Optional account sync for Playground drafts and versions',
    plan: 'free',
    enforcement: {kind: 'code', ref: 'app/account-sync.js'},
    check: 'docs/account-sync.md',
    note: 'Local save always lands first. Sync is opt-in.'
  },
  {
    id: 'share-snapshot',
    label: 'Share a read-only visual snapshot link',
    plan: 'free',
    enforcement: {kind: 'card', ref: 'HV02'},
    check: 'docs/share-snapshot.md',
    note: 'Growth surface. Sharing must not need an account.'
  },
  {
    id: 'track-preview',
    label: 'First two modules of every structured track',
    plan: 'free',
    enforcement: {kind: 'card', ref: 'PA04'},
    check: 'PA04 acceptance: modules run on a clean profile',
    note: 'Free preview per track, not per site.'
  },
  {
    id: 'embed-snapshot',
    label: 'Embeddable read-only snapshot for authors',
    plan: 'pro',
    enforcement: {kind: 'card', ref: 'HV03'},
    check: 'HV03 acceptance: iframe at 320 to 1024 px',
    note: 'Authors get the embed kit; readers never need an account.'
  },
  {
    id: 'track-full',
    label: 'Full structured Visual Career Track',
    plan: 'pro',
    enforcement: {kind: 'card', ref: 'PA04'},
    check: 'PA04 acceptance: 15 to 20 modules, each runs and recovers',
    note: 'The core paid promise. It depends on PA03 choosing the track.'
  },
  {
    id: 'visual-checkpoint',
    label: 'Interactive visual checkpoint with state assertions',
    plan: 'pro',
    enforcement: {kind: 'card', ref: 'PA05'},
    check: 'PA05 acceptance: a wrong mid-run value fails with the step',
    note: 'Requires VIS01 and RUN07 first.'
  },
  {
    id: 'hosted-mentor',
    label: 'Hosted Socratic mentor with no API key',
    plan: 'pro',
    enforcement: {kind: 'card', ref: 'PA06'},
    check: 'PA06 acceptance: grounded reply and a clear quota error',
    note: 'Consent, provider choice and quota come from AI01 and AI02.'
  },
  {
    id: 'certificate',
    label: 'Completion certificate for a finished track',
    plan: 'pro',
    enforcement: {kind: 'card', ref: 'PA07'},
    check: 'PA07 acceptance: verifiable by id, stable after an email change',
    note: 'Issued only after PA04 and PA02 exist.'
  },
  {
    id: 'cloud-sync',
    label: 'Cloud sync for Pro track progress',
    plan: 'pro',
    enforcement: {kind: 'card', ref: 'PA08'},
    check: 'PA08 acceptance: two devices restore one conflict path',
    note: 'Local-first copy always survives. It reuses the existing library shape.'
  }
];

export const FEATURES = Object.freeze(RAW_FEATURES.map(feature => Object.freeze({
  ...feature,
  enforcement: Object.freeze({...feature.enforcement})
})));

export function feature(id) {
  return FEATURES.find(item => item.id === id) || null;
}

export function can(plan, featureId) {
  const item = feature(featureId);
  if (!item) return false;
  if (plan === 'pro') return true;
  return plan === 'free' && item.plan === 'free';
}

export function featuresFor(plan) {
  if (plan === 'pro') return FEATURES.slice();
  if (plan !== 'free') return [];
  return FEATURES.filter(item => item.plan === 'free');
}

export function proFeatures() {
  return FEATURES.filter(item => item.plan === 'pro');
}

/**
 * Validate the whole matrix. Pass `cardIds` to also check that every card
 * reference exists in the current Kanban.
 */
export function assertMatrix({features = FEATURES, cardIds} = {}) {
  if (!Array.isArray(features) || !features.length) throw new Error('The entitlement matrix is empty.');
  const ids = new Set();
  for (const item of features) {
    if (!item || typeof item !== 'object') throw new Error('Every feature must be an object.');
    if (!/^[a-z][a-z0-9-]+$/.test(String(item.id || ''))) throw new Error('Bad feature id: ' + item.id);
    if (ids.has(item.id)) throw new Error('Duplicate feature id: ' + item.id);
    ids.add(item.id);
    if (!item.label) throw new Error(item.id + ' has no label.');
    if (!PLANS[item.plan]) throw new Error(item.id + ' has an unknown plan: ' + item.plan);
    if (!item.enforcement || !['code', 'card'].includes(item.enforcement.kind)) {
      throw new Error(item.id + ' needs an enforcement of kind code or card.');
    }
    if (!item.enforcement.ref) throw new Error(item.id + ' has no enforcement reference.');
    if (!item.check) throw new Error(item.id + ' has no check.');
    if (item.plan === 'pro' && item.enforcement.kind !== 'card') {
      throw new Error(item.id + ' is Pro but points at existing code. A paid feature needs a card.');
    }
    if (cardIds && item.enforcement.kind === 'card' && !cardIds.has(item.enforcement.ref)) {
      throw new Error(item.id + ' points at missing card ' + item.enforcement.ref + '.');
    }
  }
  if (can('free', 'playground') !== true) throw new Error('The Playground must stay free.');
  if (can('free', 'share-snapshot') !== true) throw new Error('Sharing a snapshot must stay free.');
  return true;
}
