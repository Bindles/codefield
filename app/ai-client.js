const geminiBase = 'https://generativelanguage.googleapis.com/v1beta';
// Prefer the fast, explicit model that was verified in this workspace, then
// other stable text models. Moving aliases and previews remain selectable.
export function rankGeminiModels(models) {
  const score = id => id === 'gemini-3.5-flash-lite' ? 0
    : /latest|preview|experimental|exp-/.test(id) ? 4
    : /flash-lite/.test(id) ? 1 : /flash/.test(id) ? 2 : 3;
  return [...new Set(models)].sort((a,b) => score(a)-score(b) || b.localeCompare(a,undefined,{numeric:true}));
}
export const providerBases = {
  openai: 'http://127.0.0.1:47831/v1',
  remote: '',
  ollama: 'http://127.0.0.1:11434',
  gemini: geminiBase
};

function serverBase(raw, provider) {
  if (provider === 'gemini') return geminiBase;
  if (!Object.hasOwn(providerBases, provider)) throw Error('Choose a supported provider.');
  if (!raw?.trim()) throw Error('Enter the Address for other devices shown in Strata.');
  const url = new URL(raw.trim());
  if (url.username || url.password || url.search || url.hash) throw Error('Use a base address without credentials, query or fragment.');
  const local = ['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname);
  const privateIPv4 = /^(?:10\.\d+|192\.168|172\.(?:1[6-9]|2\d|3[01]))\.\d+\.\d+$/.test(url.hostname);
  const permittedHTTP = local || (provider === 'remote' && privateIPv4);
  if (url.protocol !== 'https:' && !(url.protocol === 'http:' && permittedHTTP)) throw Error('Use HTTPS, localhost, or the private IPv4 address shown by the second PC.');
  return url.href.replace(/\/+$/, '');
}

export function aiEndpoint(raw, provider, model) {
  const base = serverBase(raw, provider);
  if (provider === 'gemini') return base + '/models/' + encodeURIComponent(model) + ':generateContent';
  return base + (provider === 'ollama' ? '/api/chat' : '/chat/completions');
}

function auth(provider, key) {
  if (provider === 'gemini') {
    if (!key?.trim()) throw Error('Enter your Gemini API key.');
    return {'x-goog-api-key': key.trim()};
  }
  return ['openai','remote'].includes(provider) && key?.trim() ? {Authorization: 'Bearer ' + key.trim()} : {};
}

async function request(url, init, timeoutMs = 60000) {
  let response;
  const timeout = AbortSignal.timeout(timeoutMs > 0 ? timeoutMs : 60000);
  const signal = init.signal ? AbortSignal.any([init.signal, timeout]) : timeout;
  try {
    response = await fetch(url, {...init, signal, redirect:'error', credentials:'omit', cache:'no-store'});
  } catch (error) {
    if (init.signal?.aborted) {
      const cancelled = Error('Request timed out or was cancelled.');
      cancelled.name = 'AbortError';
      throw cancelled;
    }
    if (timeout.aborted) throw Error('The model request timed out.');
    if (url.startsWith(geminiBase + '/')) throw Error('Could not reach Gemini from this browser. Check your internet connection, browser extensions, and network access to generativelanguage.googleapis.com.');
    if (new URL(url).protocol === 'https:') throw Error('Could not reach this hosted model from your browser. Check its address and browser access.');
    throw Error('Connection failed. Check that the server is running on this computer, allow local network access in the browser, or use the local bridge below.');
  }
  if (!response.ok) {
    const detail = await response.json().catch(() => ({}));
    let reason = String(detail.error?.message || '').slice(0, 800);
    // Provider diagnostics may echo credentials. Never display their values.
    for (const name of ['x-goog-api-key','Authorization']) {
      const secret = init.headers?.[name];
      if (secret) reason = reason.split(secret).join('[redacted]').split(secret.replace(/^Bearer /, '')).join('[redacted]');
    }
    const hint = [402, 429].includes(response.status) ? 'Usage limit reached. Check the provider quota or retry later.'
      : response.status === 404 ? 'This model is unavailable. Choose another available model.'
      : [401,403].includes(response.status) ? 'Access denied. Check the API key and allowed browser origin.'
      : 'The model service could not complete the request.';
    throw Error(`HTTP ${response.status}: ${hint}${reason ? ' ' + reason : ''}`);
  }
  return response.json();
}

export async function listModels({provider, base, key, signal}) {
  const root = serverBase(base, provider);
  const path = provider === 'ollama' ? '/api/tags' : '/models';
  const data = await request(root + path, {headers:auth(provider,key), signal});
  let ids;
  if (provider === 'gemini') {
    ids = rankGeminiModels((data.models || []).filter(m => m.supportedGenerationMethods?.includes('generateContent') && /gemini/i.test(m.name) && !/image|audio|tts|robotics|transcribe|computer-use|banana/i.test(m.name)).map(m => m.name.replace(/^models\//,'')));
  } else if (provider === 'ollama') {
    ids = (data.models || []).map(m => m.name);
  } else {
    ids = (data.data || []).map(m => m.id);
  }
  const models = [...new Set(ids.filter(id => typeof id === 'string' && id.trim() && !/embed/i.test(id)))];
  if (!models.length) throw Error('No chat models found. Load a model on your server and refresh.');
  return models;
}

export async function askModel(options) {
  const {provider, base, key, messages, signal} = options;
  const model = options.model?.trim() || (await listModels(options))[0];
  let body = {model, messages, stream:false};
  if (provider === 'ollama') body.think = false;
  if (provider === 'gemini') {
    body = {
      systemInstruction:{parts:messages.filter(m => m.role === 'system').map(m => ({text:m.content}))},
      contents:messages.filter(m => m.role !== 'system').map(m => ({role:m.role === 'assistant' ? 'model' : 'user', parts:[{text:m.content}]})),
      generationConfig:{maxOutputTokens:Number.isInteger(options.maxOutputTokens) ? Math.max(64,Math.min(8192,options.maxOutputTokens)) : 4096}
    };
    if (/^gemini-(?:3\.5-flash-lite|3\.1-flash-lite|3\.6-flash|3-flash-preview)$/.test(model)) {
      body.generationConfig.thinkingConfig = {thinkingLevel:options.think ? 'high' : 'minimal'};
    }
  }
  if (options.profile === 'luna') {
    body.max_completion_tokens = Number.isInteger(options.maxOutputTokens) ? Math.max(64, Math.min(8192, options.maxOutputTokens)) : 2048;
    body.reasoning_effort = options.think ? 'medium' : 'none';
  } else if (provider !== 'gemini' && provider !== 'ollama' && Number.isInteger(options.maxOutputTokens)) {
    body.max_tokens = Math.max(64, Math.min(8192, options.maxOutputTokens));
  }
  if (options.profile === 'qwen') body.enable_thinking = Boolean(options.think);
  const data = await request(options.chatUrl || aiEndpoint(base,provider,model), {
    method:'POST', signal, headers:{...auth(provider,key), 'Content-Type':'application/json'}, body:JSON.stringify(body)
  }, options.timeoutMs);
  const answer = provider === 'gemini' ? data.candidates?.[0]?.content?.parts?.filter(p=>!p.thought).map(p=>p.text).join('') :
    provider === 'ollama' ? data.message?.content : data.choices?.[0]?.message?.content;
  if (typeof answer !== 'string' || !answer.trim()) {
    const reason = data.promptFeedback?.blockReason || data.candidates?.[0]?.finishReason;
    throw Error(reason === 'MAX_TOKENS' ? 'The model reached its output limit before producing an answer. Try a shorter question.' : reason ? `The model returned no text (${reason}). Try rephrasing the request.` : 'The model returned no text.');
  }
  return answer.trim();
}
