// A genuinely keyless online fallback. Pollinations' public text endpoint is
// rate-limited and best-effort; it is a public service, so the UI says so
// before any code is included. No credential belongs in the repository.
export const FREE_ONLINE_LIMIT = 'About one request every 45 seconds and 100 replies a day per network.';
export const FREE_ONLINE_PROVIDER = Object.freeze({
  id: 'free',
  label: 'Free public AI · no key',
  kind: 'openai',
  baseUrl: 'https://text.pollinations.ai/v1',
  model: 'openai-fast',
  public: true,
  note: `Public, rate-limited service. Do not include secrets. ${FREE_ONLINE_LIMIT}`
});

export const FREE_ONLINE_MODEL = FREE_ONLINE_PROVIDER.model;