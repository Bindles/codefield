import test from 'node:test';
import assert from 'node:assert/strict';
import {FREE_ONLINE_MODEL, FREE_ONLINE_MODELS, FREE_ONLINE_PROVIDER, FREE_ONLINE_ROUTES} from '../app/free-ai.js';
import {DEFAULT_AI_SETTINGS, savedChoiceFallsToFree} from '../app/ai-defaults.js';
import {askConnected, discover} from '../app/connection.js';
import {askFree, resetFreeRoutes} from '../app/free-ai-rotate.js';

test('the free provider is keyless and rotates across public services', () => {
  assert.equal(FREE_ONLINE_PROVIDER.id, 'free');
  assert.equal(FREE_ONLINE_PROVIDER.baseUrl, 'https://ai-gateway.kilo.ai/api/v1');
  assert.equal(FREE_ONLINE_MODEL, 'nvidia/nemotron-3.5-super-vl:free');
  assert.ok(FREE_ONLINE_ROUTES.length >= 3, 'several keyless routes are available');
  assert.equal(FREE_ONLINE_ROUTES.length, 9);
  assert.equal(FREE_ONLINE_ROUTES.some(route => 'apiKey' in route), false);
  assert.equal(new Set(FREE_ONLINE_ROUTES.map(route => route.id)).size, FREE_ONLINE_ROUTES.length, 'route ids are distinct');
  assert.ok(FREE_ONLINE_MODELS.includes(FREE_ONLINE_MODEL));
  assert.match(FREE_ONLINE_PROVIDER.note, /rate-limited/i);
  assert.match(FREE_ONLINE_PROVIDER.note, /rotate/i);
});

test('the coach starts on the free keyless model with code sharing off', () => {
  assert.equal(DEFAULT_AI_SETTINGS.provider, 'free');
  assert.equal(DEFAULT_AI_SETTINGS.model, '', 'an empty model lets a ready server model win');
  assert.equal(DEFAULT_AI_SETTINGS.baseUrl, FREE_ONLINE_PROVIDER.baseUrl);
  assert.equal(DEFAULT_AI_SETTINGS.apiKey, '');
  assert.equal(DEFAULT_AI_SETTINGS.includeCode, false);
  assert.equal(DEFAULT_AI_SETTINGS.offlinePinned, false);
});

test('a saved server choice falls to free only while the server is gone', () => {
  assert.equal(savedChoiceFallsToFree({provider: 'ambient'}), true);
  assert.equal(savedChoiceFallsToFree({provider: 'ambient', hasKey: true}), true, 'a stale key cannot restart the server');
  assert.equal(savedChoiceFallsToFree({provider: 'ambient', serverReady: true}), false, 'a ready server keeps its choice');
});

test('the free fallback keeps keys and a pinned offline choice', () => {
  assert.equal(savedChoiceFallsToFree({provider: 'gemini', hasKey: true}), false);
  assert.equal(savedChoiceFallsToFree({provider: 'hosted', hasKey: true}), false);
  assert.equal(savedChoiceFallsToFree({provider: 'ollama'}), false);
  assert.equal(savedChoiceFallsToFree({provider: 'offline', offlinePinned: true}), false);
  assert.equal(savedChoiceFallsToFree({provider: 'offline'}), true);
  assert.equal(savedChoiceFallsToFree({provider: ''}), true);
  assert.equal(savedChoiceFallsToFree({provider: 'gemini'}), true);
  assert.equal(savedChoiceFallsToFree({provider: 'hosted'}), true);
  assert.equal(savedChoiceFallsToFree({provider: 'free'}), true);
});

test('the free provider discovers its route models without a key', async () => {
  const result = await discover({provider: 'free', baseUrl: FREE_ONLINE_PROVIDER.baseUrl, model: FREE_ONLINE_MODEL});
  assert.equal(result.ok, true);
  assert.deepEqual(result.models, FREE_ONLINE_MODELS);
});


const messages = [{role:'user',content:'Explain the sum.'}];
const catalog = {data:FREE_ONLINE_MODELS.map(id=>({id,pricing:{prompt:'0',completion:'0'}}))};
function mockKilo(t, respond, prices = catalog) {
  resetFreeRoutes();
  t.after(resetFreeRoutes);
  const calls = [];
  t.mock.method(globalThis,'fetch',async (url,init)=>{
    assert.equal(init.credentials,'omit');
    assert.equal(init.redirect,'error');
    assert.equal(new Headers(init.headers).has('authorization'),false);
    if(url.endsWith('/models')) return Response.json(prices);
    assert.equal(url,'https://ai-gateway.kilo.ai/api/v1/chat/completions');
    const body = JSON.parse(init.body);
    assert.deepEqual(body.messages,messages);
    calls.push(body.model);
    return respond(body.model,init.signal);
  });
  return calls;
}
const reply = model=>Response.json({model,choices:[{message:{content:'Try addition.'}}]});
test('anonymous Super first, busy route rotates and remembers the healthy model',async t=>{
  const calls=mockKilo(t,m=>m===FREE_ONLINE_MODEL?new Response('',{status:429}):reply(m));
  for(let i=0;i<2;i++) assert.equal(await askConnected({provider:'free',model:FREE_ONLINE_MODEL,messages}),'Try addition.');
  assert.deepEqual(calls,[FREE_ONLINE_MODEL,FREE_ONLINE_MODELS[1],FREE_ONLINE_MODELS[1]]);
});
test('a hanging model times out and another model answers',async t=>{
  mockKilo(t,(m,signal)=>m===FREE_ONLINE_MODEL?new Promise((_,reject)=>signal.addEventListener('abort',()=>reject(signal.reason))):reply(m));
  const keepAlive=setTimeout(()=>{},2000);
  try { assert.equal((await askFree(messages,{timeoutMs:100})).model,FREE_ONLINE_MODELS[1]); }
  finally {clearTimeout(keepAlive);}
});
test('unverified pricing never sends the question',async t=>{
  const calls=mockKilo(t,reply,{data:[{id:FREE_ONLINE_MODEL,pricing:{prompt:'0',completion:'0',extra:'1'}}]});
  await assert.rejects(askFree(messages),/No free AI service answered/);
  assert.deepEqual(calls,[]);
});
test('explicit model stays pinned and an unexpected model is rejected',async t=>{
  const calls=mockKilo(t,()=>reply('other'));
  await assert.rejects(askFree(messages,{model:FREE_ONLINE_MODELS[2]}),/Unexpected model/);
  assert.deepEqual(calls,[FREE_ONLINE_MODELS[2]]);
});
test('automatic fallback never sends to Horde and cancellation stops rotation',async t=>{
  const calls=mockKilo(t,()=>new Response('',{status:503}));
  await assert.rejects(askFree(messages),/No free AI service answered/);
  await assert.rejects(askFree(messages,{signal:AbortSignal.abort()}),/cancelled/);
  assert.deepEqual(calls,FREE_ONLINE_MODELS.slice(0,8));
});
test('Qwen uses the anonymous queue only by explicit selection',async t=>{
  const model=FREE_ONLINE_MODELS.at(-1);
  t.mock.method(globalThis,'fetch',async (url,init)=>{
    assert.ok(url.startsWith('https://aihorde.net/api/v2/generate/text/'));
    if(url.endsWith('async')){
      assert.equal(init.headers.apikey,'0000000000');
      assert.deepEqual(JSON.parse(init.body).models,[model]);
      return Response.json({id:'11223344-abcd-abcd-abcd-112233445566'});
    }
    return Response.json({done:true,generations:[{model,text:'A hint.'}]});
  });
  assert.equal((await askFree(messages,{model})).text,'A hint.');
});
