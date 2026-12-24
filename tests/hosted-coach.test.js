import test from 'node:test';
import assert from 'node:assert/strict';
import {chatResponse} from '../app/connection.js';
import {hostedCoachProvider} from '../app/hosted-coach.js';
import {hostedBrainReply} from '../server/hosted-brain.js';
import {shouldFallbackToOffline} from '../app/ai-fallback.js';

for (const profileId of ['luna', 'qwen']) {
  test(`${profileId} uses its hosted API and model-specific request`, async t => {
    const profile = hostedCoachProvider(profileId);
    t.mock.method(globalThis, 'fetch', async (url, options) => {
      assert.equal(url, profile.baseUrl + '/chat/completions');
      assert.equal(options.headers.Authorization, 'Bearer fake-key');
      const body = JSON.parse(options.body);
      assert.equal(body.model, profile.model);
      if (profileId === 'luna') {
        assert.equal(body.max_completion_tokens, 256);
        assert.equal(body.reasoning_effort, 'none');
        assert.equal(body.max_tokens, undefined);
      } else {
        assert.equal(body.max_tokens, 256);
        assert.equal(body.enable_thinking, false);
      }
      return Response.json({choices:[{message:{content:'Ready'}}]});
    });
    const reply = await chatResponse({provider: profileId, apiKey: 'fake-key', baseUrl: profile.baseUrl,
      model: profile.model, messages: [{role:'user', content:'Hello'}], maxOutputTokens: 256});
    assert.equal((await reply.json()).text, 'Ready');
  });
}

test('the NVIDIA bridge only contacts the pinned NVIDIA endpoint', async t => {
  const profile = hostedCoachProvider('nemotron');
  const messages = [{role:'user', content:'Hello'}];
  const body = {provider:'nemotron', apiKey:'fake-key', baseUrl:'https://different.test/v1', model:profile.model, messages};
  const fetch = t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url, profile.baseUrl + '/chat/completions');
    assert.equal(options.redirect, 'error');
    return Response.json({choices:[{message:{content:'Ready'}}]});
  });
  assert.equal(await hostedBrainReply(body), 'Ready');
  await assert.rejects(hostedBrainReply({...body, provider:'qwen'}), /unavailable through/);
  await assert.rejects(hostedBrainReply({...body, apiKey:''}), /valid provider API key/);
  assert.equal(fetch.mock.callCount(), 1);
});

test('NVIDIA uses the same-origin bridge without forwarding the supplied address', async t => {
  const profile = hostedCoachProvider('nemotron');
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url, '/api/ai/hosted');
    assert.equal(JSON.parse(options.body).baseUrl, undefined);
    return Response.json({text:'Ready'});
  });
  const reply = await chatResponse({backend:true, provider:'nemotron', baseUrl:'https://different.test/v1', model:profile.model});
  assert.equal((await reply.json()).text, 'Ready');
  await assert.rejects(chatResponse({backend:false, provider:'nemotron'}), /requires the Codefield server/);
  assert.equal(shouldFallbackToOffline({provider:'nemotron',error:'HTTP 429'}), true);
  assert.equal(shouldFallbackToOffline({provider:'luna',error:'HTTP 401'}), false);
});
