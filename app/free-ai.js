// A genuinely keyless online fallback. Several public text services answer
// without a key; each is best-effort and rate-limited, so the app rotates
// through them and keeps the offline coach as the guarantee. No credential
// belongs in the repository.
export const FREE_ONLINE_LIMIT = 'The routes rotate automatically and each can be rate-limited.';

// Ordered keyless routes. Every route is OpenAI-compatible and sends no
// credential. The last route that answered is tried first for the session;
// see free-ai-rotate.js.
export const FREE_ONLINE_ROUTES = Object.freeze([
  Object.freeze({ id: 'free-ai', label: 'Free.ai', baseUrl: 'https://api.free.ai/v1', model: 'auto-coding' }),
  Object.freeze({ id: 'apiaifree', label: 'API AI Free', baseUrl: 'https://api.apiaifree.com/v1', model: 'free-ai' }),
  Object.freeze({ id: 'apillmfree', label: 'APILLMFree', baseUrl: 'https://api.apillmfree.com/v1', model: 'free-ai' }),
  Object.freeze({ id: 'pollinations', label: 'Pollinations', baseUrl: 'https://text.pollinations.ai/v1', chatUrl: 'https://text.pollinations.ai/openai', model: 'openai-fast' }),
  Object.freeze({ id: 'kilo', label: 'Kilo free', baseUrl: 'https://api.kilo.ai/api/gateway', model: 'nvidia/nemotron-3.5-lightning:free' })
]);

export const FREE_ONLINE_MODELS = Object.freeze(FREE_ONLINE_ROUTES.map(route => route.model));
const FREE_ONLINE_MODEL_SET = new Set(FREE_ONLINE_MODELS);

export function isFreeOnlineModel(model = '') {
  return FREE_ONLINE_MODEL_SET.has(model);
}

export const FREE_ONLINE_PROVIDER = Object.freeze({
  id: 'free',
  label: 'Free public AI · no key',
  kind: 'openai',
  baseUrl: FREE_ONLINE_ROUTES[0].baseUrl,
  model: FREE_ONLINE_ROUTES[0].model,
  public: true,
  note: `Public services. Do not include secrets. ${FREE_ONLINE_LIMIT}`
});

export const FREE_ONLINE_MODEL = FREE_ONLINE_PROVIDER.model;
