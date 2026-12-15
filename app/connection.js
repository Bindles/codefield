import {askModel, listModels, providerBases} from './ai-client.js';
import {ambientChat, ambientStatus} from './ai-ambient.js';
import {OFFLINE_PROVIDER, offlineReplyAsync, offlineTaskForLabel} from './offline-coach.js';
import {FREE_ONLINE_PROVIDER} from './free-ai.js';
import {askFree} from './free-ai-rotate.js';

export const browserProviders = [
  OFFLINE_PROVIDER,
  FREE_ONLINE_PROVIDER,
  {id:'hosted', label:'Hosted OpenAI-compatible', kind:'openai', baseUrl:''},
  {id:'gemini', label:'Google Gemini', kind:'gemini', baseUrl:providerBases.gemini}
];

function directOptions(options) {
  const {provider, baseUrl, apiKey} = options;
  const kind = provider === 'gemini' || provider === 'ollama' ? provider : 'remote';
  return {...options, provider:kind, base:baseUrl, key:apiKey};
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

export async function discover(options) {
  if (options.provider === 'offline') {
    return {ok:true, models:['offline'], suggested:'offline', label:OFFLINE_PROVIDER.label, baseUrl:''};
  }
  if (options.provider === FREE_ONLINE_PROVIDER.id) {
    return {ok:true, models:[FREE_ONLINE_PROVIDER.model], suggested:FREE_ONLINE_PROVIDER.model, label:FREE_ONLINE_PROVIDER.label, baseUrl:FREE_ONLINE_PROVIDER.baseUrl};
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
  if (options.provider === 'offline') {
    const messages = Array.isArray(options.messages) ? options.messages : [];
    const question = String([...messages].reverse().find(message => message?.role === 'user')?.content || '');
    const task = offlineTaskForLabel(options.label, question) || options.ambientTask || 'chat';
    return Response.json({text:await offlineReplyAsync({question, task, context:options.ambientContext, messages, includeCode:options.includeCode !== false})});
  }
  if (options.provider === 'ambient') return Response.json({text:await ambientChat(options)});
  if (options.provider === FREE_ONLINE_PROVIDER.id) {
    const result = await askFree(options.messages || [], {
      signal: options.signal,
      timeoutMs: 12000,
      totalMs: 50000,
      maxOutputTokens: options.maxOutputTokens
    });
    return Response.json({text: result.text, model: result.model, route: result.route?.id});
  }
  if (direct(options)) return Response.json({text:await askModel(directOptions(options))});
  return post('chat', options, options.signal);
}

export async function askConnected(options) {
  if (!options.model) throw Error('Open AI coach and choose a loaded model.');
  const response = await chatResponse({...options, stream:false});
  const data = await response.json();
  if (!data.text?.trim()) throw Error('The model returned no text.');
  return data.text;
}
