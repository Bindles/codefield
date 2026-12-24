import {askModel} from '../app/ai-client.js';
import {hostedCoachProvider} from '../app/hosted-coach.js';
import {AiError, readChatRequest} from './ai.js';

export async function hostedBrainReply(body, signal) {
  const profile = hostedCoachProvider(body?.provider);
  if (!profile?.bridge) throw new AiError('This service is unavailable through the hosted model bridge.', 400);
  const key = typeof body.apiKey === 'string' ? body.apiKey.trim() : '';
  if (!key || key.length > 1024 || /\s/.test(key)) throw new AiError('HTTP 401: Enter a valid provider API key.', 401);
  const request = readChatRequest({...body, maxTokens: body.maxOutputTokens});
  try {
    return await askModel({provider: 'remote', profile: profile.id, base: profile.baseUrl, key,
      model: request.model, messages: request.messages, maxOutputTokens: request.maxTokens, signal, timeoutMs: 18000});
  } catch (error) {
    const status = Number(/^HTTP (\d{3})/.exec(error.message)?.[1]);
    throw new AiError(error.message, status >= 400 && status <= 599 ? status : 502);
  }
}
