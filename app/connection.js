import {askModel, listModels, providerBases} from './ai-client.js';
import {ambientChat, ambientStatus} from './ai-ambient.js';
import {OFFLINE_PROVIDER, offlineReplyAsync, offlineTaskForLabel} from './offline-coach.js';
import {FREE_ONLINE_PROVIDER, FREE_ONLINE_MODELS} from './free-ai.js';
import {askFree} from './free-ai-rotate.js';
import {hostedCoachProvider, hostedCoachProviders} from './hosted-coach.js';
import {HELP_STALL_TIMEOUT_MS} from './ai-fallback.js';

export const browserProviders = [
  OFFLINE_PROVIDER,
  FREE_ONLINE_PROVIDER,
  ...hostedCoachProviders,
  {id:'hosted', label:'Hosted OpenAI-compatible', kind:'openai', baseUrl:''},
  {id:'gemini', label:'Google Gemini', kind:'gemini', baseUrl:providerBases.gemini}
];

function directOptions(options) {
  const {provider, baseUrl, apiKey} = options;
  const kind = provider === 'gemini' || provider === 'ollama' ? provider : 'remote';
  const profile = hostedCoachProvider(provider);
  return {...options, provider:kind, profile:profile?.id,
    base:profile && !profile.editableBase ? profile.baseUrl : baseUrl, key:apiKey};
}

function direct(options) {
  return !options.backend || browserProviders.some(item => item.id === options.provider);
}

async function post(path, body, signal) {
  const {backend, signal:unusedSignal, ...payload} = body;
  const response = await fetch('/api/ai/' + path, {
    method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(payload), signal
  });
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw Error(data.error || 'Model service returned HTTP ' + response.status);
  }
  return response;
}

export function helpTimeoutMs(value) {
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? number : HELP_STALL_TIMEOUT_MS;
}

// One bounded wait for a help request. A user stop stays an AbortError so the
// UI can show "Stopped."; a timeout becomes a named error that the fallback
// classifier can explain and hand to the built-in offline coach automatically.
async function bounded(task, signal, timeoutMs) {
  const timer = AbortSignal.timeout(helpTimeoutMs(timeoutMs));
  const joined = signal ? AbortSignal.any([signal, timer]) : timer;
  try {
    return await task(joined);
  } catch (error) {
    if (signal?.aborted) {
      const stopped = Error('Request was cancelled.');
      stopped.name = 'AbortError';
      throw stopped;
    }
    if (timer.aborted) throw Error('The model request timed out.');
    throw error;
  }
}

export async function discover(options) {
  if (options.provider === 'offline') {
    return {ok:true, models:['offline'], suggested:'offline', label:OFFLINE_PROVIDER.label, baseUrl:''};
  }
  if (options.provider === FREE_ONLINE_PROVIDER.id) {
    return {ok:true, models:[...FREE_ONLINE_MODELS], suggested:FREE_ONLINE_PROVIDER.model, label:FREE_ONLINE_PROVIDER.label, baseUrl:FREE_ONLINE_PROVIDER.baseUrl};
  }
  if (options.provider === 'ambient') {
    const status = await ambientStatus({ signal: options.signal });
    return {ok:Boolean(status.ready), models:status.model ? [status.model] : [], suggested:status.model || '', label:status.label || 'Server AI'};
  }
  if (direct(options)) {
    const models = await listModels(directOptions(options));
    return {ok:true, models, suggested:models[0], label:options.provider};
  }
  return (await post('models', options, options.signal)).json();
}

export async function chatResponse(options) {
  const profile = hostedCoachProvider(options.provider);
  const timeoutMs = helpTimeoutMs(options.timeoutMs);
  if (profile?.bridge) {
    if (!options.backend) throw Error('NVIDIA requires the Codefield server. Open the local Codefield app, or choose another hosted model.');
    const {provider, apiKey, model, messages, think, maxOutputTokens} = options;
    return bounded(signal => post('hosted', {provider, apiKey, model, messages, think, maxOutputTokens}, signal), options.signal, timeoutMs);
  }
  if (options.provider === 'offline') {
    const messages = Array.isArray(options.messages) ? options.messages : [];
    const question = String([...messages].reverse().find(message => message?.role === 'user')?.content || '');
    const task = offlineTaskForLabel(options.label, question) || options.ambientTask || 'chat';
    return Response.json({text:await offlineReplyAsync({question, task, context:options.ambientContext, messages, includeCode:options.includeCode !== false})});
  }
  if (options.provider === 'ambient') {
    const text = await bounded(signal => ambientChat({...options, signal}), options.signal, timeoutMs);
    return Response.json({text});
  }
  if (options.provider === FREE_ONLINE_PROVIDER.id) {
    const result = await askFree(options.messages || [], {
      signal: options.signal,
      model: options.freeModel,
      timeoutMs: options.freeModel ? 24000 : 10000,
      totalMs: options.freeModel ? 24000 : 20000,
      maxOutputTokens: options.maxOutputTokens
    });
    return Response.json({text: result.text, model: result.model, route: result.route?.id});
  }
  if (direct(options)) return Response.json({text:await askModel(directOptions({...options, timeoutMs}))});
  return bounded(signal => post('chat', options, signal), options.signal, timeoutMs);
}

export async function askConnected(options) {
  if (!options.model) throw Error('Open AI coach and choose a loaded model.');
  const response = await chatResponse({...options, stream:false});
  const data = await response.json();
  if (!data.text?.trim()) throw Error('The model returned no text.');
  return data.text;
}
