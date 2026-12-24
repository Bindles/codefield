import {roster} from './buffdeck-models.js';

export const FREE_ONLINE_LIMIT = 'Free models rotate automatically and can be rate-limited.';
// Super and Ultra tied on BuffDeck's checks. Super answered the live tutor probe.
// Horde is a separate volunteer network, so Qwen requires an explicit selection.
export const FREE_ONLINE_ROUTES = Object.freeze([1,0,2,3,5,6,7,8,4].map(index => {
  const [id,label,model] = roster[index];
  return Object.freeze({id,index,label,model,baseUrl:index===4?'https://aihorde.net/api/v2':'https://ai-gateway.kilo.ai/api/v1'});
}));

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
