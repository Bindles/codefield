// The coach starts on the keyless free provider. The model stays empty so a
// ready server model can still win; loadProviders fills the free model when no
// server model is available.
import {FREE_ONLINE_PROVIDER} from './free-ai.js';

// Saved coach settings. The nudge reads the same keys, so both stay in step.
export const AI_SETTINGS_KEY = 'codefield.ai.settings.v1';
export const AI_LEGACY_SETTINGS_KEY = 'codefield.ai.connection';

export const DEFAULT_AI_SETTINGS = Object.freeze({
  provider: FREE_ONLINE_PROVIDER.id,
  model: '',
  baseUrl: FREE_ONLINE_PROVIDER.baseUrl,
  apiKey: '',
  level: 'guided',
  includeCode: false,
  think: false,
  offlinePinned: false
});

// Which saved provider may move to the free public model when the model it
// expected is gone. A ready server keeps its own choice, a key keeps a keyed
// choice, and a pinned offline coach stays offline. A saved server choice falls
// to free even if a stale key is present, because that key cannot restart the
// server. This is the single rule used by both provider-loading paths.
export function savedChoiceFallsToFree({provider = '', serverReady = false, hasKey = false, offlinePinned = false} = {}) {
  if (provider === 'ambient') return !serverReady;
  if (hasKey) return false;
  return provider === FREE_ONLINE_PROVIDER.id
    || provider === 'gemini'
    || provider === 'hosted'
    || !provider
    || (provider === 'offline' && !offlinePinned);
}
