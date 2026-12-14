// The coach starts on the keyless free provider. The model stays empty so a
// ready server model can still win; loadProviders fills the free model when no
// server model is available.
import {FREE_ONLINE_PROVIDER} from './free-ai.js';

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
