import {makeProblemPack, readProblemPack} from '../app/problem-sdk.js';
import {redactSensitiveText} from '../app/redact.js';
import {roomAction} from './rooms.js';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {brotliCompress, constants, gzip} from 'node:zlib';
const compressGzip=promisify(gzip);
const compressBrotli=promisify(brotliCompress);
const BROTLI_OPTIONS={params:{[constants.BROTLI_PARAM_QUALITY]:5}};
import {fileURLToPath} from 'node:url';
import {readFileSync} from 'node:fs';
import { AiError, listModels, readChatRequest, streamChat } from './ai.js';
import { ambientStatus, assist } from './ai-orchestrator.js';
import { LeetCodeError, getProblem, resolveProblem, searchProblems, getPublicProgress } from './leetcode.js';
import { publicProviders } from './providers.js';
import { docsErrorPage, isAllowedDocsUrl, readDocsPage } from './docs.js';
import {
  AccountError,
  accountForRequest,
  clearedSessionCookie,
  pullSync,
  pushSync,
  signOut,
  startSignIn,
  verifySignIn
} from './account.js';
import { executionCapabilities, runLocal, runLocalStream } from './execution.js';
import {
  bootstrapDisplaySession,
  closeDisplaySession,
  connectDisplaySession,
  createDisplaySession,
  findDisplaySession,
  joinDisplaySession,
  sendDisplayMessage
} from './display-sessions.js';

const runFile = promisify(execFile);
const floatingHelper = fileURLToPath(new URL('./floating-window.ps1', import.meta.url));
const packageInfo = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));

const MAX_BODY = 1024 * 1024;

function isLoopbackRequest(req) {
  const address = req.socket?.remoteAddress || '';
  return address === '127.0.0.1' || address === '::1' || address === '::ffff:127.0.0.1';
}

function json(res, status, value, {cache = 'no-store'} = {}) {
  const body = JSON.stringify(value);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': cache,
    'X-Content-Type-Options': 'nosniff'
  });
  res.end(body);
}

async function sendHtml(req, res, status, html, {cache = 'no-store'} = {}) {
  const accepts = req.headers['accept-encoding'] || '';
  const takes = name => new RegExp('\\b' + name + '\\b(?![^,;]*;\\s*q=0(?:\\.0*)?(?:,|$))', 'i').test(accepts);
  let data = Buffer.from(String(html), 'utf8');
  let encoding = '';
  if (data.length >= 1024 && (takes('br') || takes('gzip'))) {
    encoding = takes('br') ? 'br' : 'gzip';
    data = encoding === 'br' ? await compressBrotli(data, BROTLI_OPTIONS) : await compressGzip(data, {level: 4});
  }
  const headers = {
    'Content-Type': 'text/html; charset=utf-8',
    'Cache-Control': cache,
    'Content-Length': data.length,
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
    Vary: 'Accept-Encoding'
  };
  if (encoding) headers['Content-Encoding'] = encoding;
  res.writeHead(status, headers);
  res.end(req.method === 'HEAD' ? undefined : data);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', chunk => {
      size += chunk.length;
      if (size > MAX_BODY) {
        reject(new AiError('Request body is too large.', 413));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (!chunks.length) return resolve({});
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch {
        reject(new AiError('Expected a JSON body.', 400));
      }
    });
    req.on('error', reject);
  });
}

function sse(res, event) {
  res.write(`data: ${JSON.stringify(event)}\n\n`);
}

async function chat(req, res) {
  const body = await readBody(req);
  const request = readChatRequest(body);
  if (!request.stream) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 180000);
    res.on('close', () => controller.abort());
    let text = '';
    try {
      for await (const chunk of streamChat(request, controller.signal)) text += chunk;
      json(res, 200, { ok: true, text });
    } finally {
      clearTimeout(timer);
    }
    return;
  }
  res.writeHead(200, {
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no'
  });
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 180000);
  let closed = false;
  res.on('close', () => {
    closed = true;
    controller.abort();
  });
  try {
    for await (const chunk of streamChat(request, controller.signal)) {
      if (closed) break;
      sse(res, { delta: chunk });
    }
    if (!closed) sse(res, { done: true });
  } catch (error) {
    if (!closed) sse(res, { error: redactSensitiveText(error.message || 'The model stream failed.') });
  } finally {
    clearTimeout(timer);
    if (!closed) res.end();
  }
}

export async function handleApi(req, res, url) {
  const path = url.pathname;
  try {
    if (path === '/api/account/code' && req.method === 'POST') {
      const body = await readBody(req);
      const result = await startSignIn(body.email, {
        isLoopback: isLoopbackRequest(req),
        ip: req.socket?.remoteAddress || ''
      });
      return json(res, 200, result);
    }
    if (path === '/api/account/session' && req.method === 'POST') {
      const body = await readBody(req);
      const result = verifySignIn(body.email, body.code, req);
      res.setHeader('Set-Cookie', result.cookie);
      return json(res, 200, {ok: true, account: result.account});
    }
    if (path === '/api/account/session' && req.method === 'DELETE') {
      signOut(req);
      res.setHeader('Set-Cookie', clearedSessionCookie(req));
      return json(res, 200, {ok: true});
    }
    if (path === '/api/account' && req.method === 'GET') {
      return json(res, 200, {account: accountForRequest(req)});
    }
    if (path === '/api/sync' && req.method === 'GET') {
      return json(res, 200, pullSync(req, url.searchParams.get('accountId')));
    }
    if (path === '/api/sync' && req.method === 'POST') {
      const body = await readBody(req);
      return json(res, 200, pushSync(req, body.items, body.accountId));
    }
    if(path==='/api/rooms' && req.method==='POST')return json(res,200,roomAction(await readBody(req)));
    if (path === '/api/display-sessions' && req.method === 'POST') {
      const result = await createDisplaySession(req, await readBody(req));
      return json(res, result.ok ? 200 : result.status || 500, result);
    }
    if (path === '/api/display-sessions/join' && req.method === 'POST') {
      const result = joinDisplaySession(req, await readBody(req));
      return json(res, result.ok ? 200 : result.status || 400, result);
    }
    const displaySessionRoute = path.match(/^\/api\/display-sessions\/([a-f0-9]{12,64})\/(events|bootstrap|message|close)$/);
    if (displaySessionRoute) {
      const session = findDisplaySession(displaySessionRoute[1]);
      if (!session) return json(res, 404, {error: 'That display session has ended.'});
      if (displaySessionRoute[2] === 'events' && req.method === 'GET') {
        connectDisplaySession(req, res, session, url.searchParams.get('token'));
        return;
      }
      if (displaySessionRoute[2] === 'bootstrap' && req.method === 'GET') {
        const result = bootstrapDisplaySession(session, url.searchParams.get('token'));
        return json(res, result.ok ? 200 : result.status || 403, result);
      }
      if (displaySessionRoute[2] === 'message' && req.method === 'POST') {
        const body = await readBody(req);
        const result = sendDisplayMessage(session, body.token, body.message);
        return json(res, result.ok ? 200 : result.status || 403, result);
      }
      if (displaySessionRoute[2] === 'close' && req.method === 'POST') {
        const body = await readBody(req);
        if (body.token !== session.hostToken) return json(res, 403, {error: 'Only the workspace can end this pairing.'});
        return json(res, 200, closeDisplaySession(session));
      }
      return json(res, 405, {error: 'Unsupported display-session request.'});
    }
    if (path === '/api/floating-window' && req.method === 'POST') {
      if (process.platform !== 'win32') return json(res, 501, {error:'Window placement is available on Windows with the local server.'});
      const body = await readBody(req);
      const action = body.action;
      if (!/^[0-9a-f-]{36}$/.test(body.token || '') || !['move','place'].includes(action))
        return json(res, 400, {error:'Invalid window request.'});
      const args = ['-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-File',floatingHelper,'-Token',body.token,'-Action',action];
      if (action === 'place') {
        const x = Number(body.x), y = Number(body.y), width = Number(body.width), height = Number(body.height);
        if (![x,y].every(value => Number.isInteger(value) && Math.abs(value) <= 32000))
          return json(res, 400, {error:'Invalid window position.'});
        if (!Number.isInteger(width) || !Number.isInteger(height) || width < 320 || width > 8000 || height < 240 || height > 8000)
          return json(res, 400, {error:'Invalid window size.'});
        args.push('-X',String(x),'-Y',String(y),'-Width',String(width),'-Height',String(height));
        if (body.borderless === true) args.push('-Borderless');
        if (body.topmost === true) args.push('-Topmost');
      } else {
        const dx = Number(body.dx || 0), dy = Number(body.dy || 0);
        if (![dx,dy].every(value => Number.isInteger(value) && Math.abs(value) <= 10000))
          return json(res, 400, {error:'Invalid window position.'});
        args.push('-Dx',String(dx),'-Dy',String(dy));
      }
      try {
        await runFile('powershell.exe', args, {windowsHide:true, timeout:18000});
        return json(res, 200, {ok:true});
      } catch {
        return json(res, 503, {error:'Could not position the second display window.'});
      }
    }
    if (path === '/api/problem-packs/validate' && req.method === 'POST') {
      const body = await readBody(req);
      try { return json(res, 200, readProblemPack(body)); } catch (error) { return json(res, 400, {error:redactSensitiveText(error.message)}); }
    }
    if (path === '/api/problem-packs/create' && req.method === 'POST') {
      const body = await readBody(req);
      try { return json(res, 200, makeProblemPack(body.problems)); } catch (error) { return json(res, 400, {error:redactSensitiveText(error.message)}); }
    }
    if (path === '/api/docs' && (req.method === 'GET' || req.method === 'HEAD')) {
      const target = url.searchParams.get('url') || '';
      if (!isAllowedDocsUrl(target)) {
        await sendHtml(req, res, 400, docsErrorPage(target, 'Only official documentation pages from the reference list can be opened in this reader.'));
        return;
      }
      if (req.method === 'HEAD') {
        await sendHtml(req, res, 200, '', {cache: 'no-store'});
        return;
      }
      try {
        const page = await readDocsPage(target);
        await sendHtml(req, res, 200, page.html, {cache: 'public, max-age=300'});
      } catch (error) {
        await sendHtml(req, res, 502, docsErrorPage(target, redactSensitiveText(error.message || 'The documentation site did not answer.')));
      }
      return;
    }
    if (path === '/api/health' && req.method === 'GET') {
      return json(res, 200, { ok: true, name: 'codefield', version: packageInfo.version, providers: publicProviders().map(item => item.id) });
    }
    if (path === '/api/execution/capabilities' && req.method === 'GET') {
      if (!isLoopbackRequest(req)) return json(res, 403, { error: 'Local execution is available only on this computer.' });
      return json(res, 200, await executionCapabilities());
    }
    if (path === '/api/execution/run' && req.method === 'POST') {
      if (!isLoopbackRequest(req)) return json(res, 403, { error: 'Local execution is available only on this computer.' });
      const body = await readBody(req);
      try {
        return json(res, 200, await runLocal(body));
      } catch (error) {
        return json(res, Number.isInteger(error.status) ? error.status : 500, { error: redactSensitiveText(error.message || 'Local execution failed.') });
      }
    }
    if (path === '/api/execution/stream' && req.method === 'POST') {
      if (!isLoopbackRequest(req)) return json(res, 403, { error: 'Local execution is available only on this computer.' });
      const body = await readBody(req);
      res.writeHead(200, {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        Connection: 'keep-alive',
        'X-Accel-Buffering': 'no',
        'X-Content-Type-Options': 'nosniff'
      });
      res.flushHeaders?.();
      const controller = new AbortController();
      let closed = false;
      const onClose = () => {
        closed = true;
        controller.abort();
      };
      res.on('close', onClose);
      try {
        await runLocalStream({
          language: body.language,
          code: body.code,
          signal: controller.signal,
          onEvent: event => {
            if (closed || res.destroyed || res.writableEnded) return;
            sse(res, event);
          }
        });
      } catch (error) {
        if (!closed && !res.destroyed && !res.writableEnded) {
          sse(res, {type: 'error', error: redactSensitiveText(error.message || 'Local execution stream failed.')});
        }
      } finally {
        res.off('close', onClose);
        if (!closed && !res.destroyed && !res.writableEnded) res.end();
      }
      return;
    }
    if (path === '/api/ai/providers' && req.method === 'GET') {
      return json(res, 200, { providers: publicProviders() });
    }
    if (path === '/api/ai/status' && req.method === 'GET') {
      return json(res, 200, await ambientStatus({ refresh: url.searchParams.get('refresh') === '1' }));
    }
    if (path === '/api/ai/assist' && req.method === 'POST') {
      const body = await readBody(req);
      if (res.destroyed || res.writableEnded) return;
      const controller = new AbortController();
      const onClose = () => controller.abort();
      res.on('close', onClose);
      try {
        const result = await assist(body, { signal: controller.signal });
        if (!res.destroyed && !res.writableEnded) json(res, 200, result);
      } finally {
        res.off('close', onClose);
      }
      return;
    }
    if (path === '/api/ai/models' && req.method === 'POST') {
      const body = await readBody(req);
      const result = await listModels(String(body.provider || 'ollama'), { baseUrl: body.baseUrl, apiKey: body.apiKey });
      return json(res, 200, result);
    }
    if (path === '/api/ai/hosted' && req.method === 'POST') {
      const { hostedBrainReply } = await import('./hosted-brain.js');
      const body = await readBody(req);
      const controller = new AbortController();
      const cancel = () => controller.abort();
      res.on('close', cancel);
      try {
        const text = await hostedBrainReply(body, controller.signal);
        if (!res.destroyed) return json(res, 200, {text});
      } finally {
        res.off('close', cancel);
      }
      return;
    }
    if (path === '/api/ai/chat' && req.method === 'POST') {
      return await chat(req, res);
    }
    if (path === '/api/leetcode/progress' && req.method === 'GET') {
      return json(res, 200, await getPublicProgress(url.searchParams.get('username')));
    }
    if (path === '/api/leetcode/problems' && req.method === 'GET') {
      const refresh = url.searchParams.get('refresh') === '1';
      const result = await searchProblems({
        query: url.searchParams.get('query') || '',
        difficulty: url.searchParams.get('difficulty') || '',
        tag: url.searchParams.get('tag') || '',
        limit: url.searchParams.get('limit') || 30,
        skip: url.searchParams.get('skip') || 0,
        refresh
      });
      // The server already caches the LeetCode list for six hours. Let the
      // browser reuse a normal read too; refresh and live requests stay fresh.
      return json(res, 200, result, { cache: refresh ? 'no-store' : 'private, max-age=300, stale-while-revalidate=600' });
    }
    if (path === '/api/leetcode/problem' && req.method === 'GET') {
      const live = url.searchParams.get('live') === '1';
      const result = await getProblem(url.searchParams.get('slug'), { preferLive: live });
      return json(res, 200, result, { cache: live ? 'no-store' : 'private, max-age=900, stale-while-revalidate=1800' });
    }
    if (path === '/api/leetcode/resolve' && req.method === 'GET') {
      const result = await resolveProblem(url.searchParams.get('q'));
      return json(res, 200, result);
    }
    return json(res, 404, { error: 'Unknown API route.' });
  } catch (error) {
    const status = error instanceof AiError || error instanceof LeetCodeError || error instanceof AccountError ? error.status : 500;
    if (status === 500) console.error(redactSensitiveText(error?.stack || error?.message || String(error)));
    if (res.destroyed || res.writableEnded) return;
    if (!res.headersSent) return json(res, status, { error: redactSensitiveText(error?.message || 'Server error.') });
    res.end();
  }
}






