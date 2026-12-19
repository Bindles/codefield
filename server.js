import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { basename, dirname, extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { brotliCompress, constants, gzip } from 'node:zlib';
import { promisify } from 'node:util';
import { redactSensitiveText } from './app/redact.js';
const compressGzip=promisify(gzip);
const compressBrotli=promisify(brotliCompress);
const compressed=new Map();
// Content-hashed route bodies never change under their URL. Keep recent
// encoded copies in a bounded memory cache so repeat requests skip both the
// sidecar stat/read and recompression until the server restarts.
const immutableBodies=new Map();
let immutableBodyBytes=0;
const IMMUTABLE_BODY_LIMIT=16*1024*1024;
function rememberImmutable(key,data){
  if(data.length>IMMUTABLE_BODY_LIMIT/4)return data;
  const previous=immutableBodies.get(key);
  if(previous){immutableBodyBytes-=previous.length;immutableBodies.delete(key);}
  immutableBodies.set(key,data);
  immutableBodyBytes+=data.length;
  while(immutableBodyBytes>IMMUTABLE_BODY_LIMIT){
    const oldest=immutableBodies.entries().next().value;
    if(!oldest)break;
    immutableBodies.delete(oldest[0]);
    immutableBodyBytes-=oldest[1].length;
  }
  return data;
}
const ACCEPT_ENCODING={
  br:/\bbr\b(?![^,;]*;\s*q=0(?:\.0*)?(?:,|$))/i,
  gzip:/\bgzip\b(?![^,;]*;\s*q=0(?:\.0*)?(?:,|$))/i
};
const BROTLI_OPTIONS={params:{[constants.BROTLI_PARAM_QUALITY]:5}};
// Content-hashed route files never change under their URL, so the one-time cost
// of the slowest brotli setting is paid once and every later request is smaller.
const BROTLI_IMMUTABLE_OPTIONS={params:{[constants.BROTLI_PARAM_QUALITY]:9,[constants.BROTLI_PARAM_LGWIN]:22}};
let apiHandlerPromise;
const loadApiHandler = () => (apiHandlerPromise ??= import('./server/api.js').then(module => module.handleApi));
// Route output is content-addressed by the build. These files can live in the
// browser cache forever; HTML and unversioned source files still revalidate.
const IMMUTABLE_ROUTE = /^(?:route-chunk-[A-Z0-9]+\.js|route-asset-[A-Z0-9]+\.[A-Za-z0-9]+|route-[\w-]+\.[A-Z0-9]+\.(?:bundle\.)?(?:js|css|svg|png|webp|woff2|wasm))$/;
// Local language runtimes use stable file names across releases. Keep the
// large bodies for a day, then revalidate with the ETag so updated glue and
// WASM files cannot stay paired in a stale browser cache.
const VENDOR_RUNTIME = /^app\/vendor\/runtimes\//;
// A dated capture belongs to one UI state. Serve it for a day, then refresh it
// in the background so an updated same-day capture cannot stay stale forever.
const CAPTURE_ASSET = /^app\/ui-history\/\d{4}-\d{2}-\d{2}\/[^/]+\.(?:png|webp)$/;

// Missing content-hashed route assets are recoverable: an old tab can still
// request a chunk from the previous build after a deploy. Return a small JSON
// marker instead of a bare HTML 404 so the client can show a reload action.
function sendMissingAsset(req, res, pathname) {
  let name = '';
  try { name = basename(decodeURIComponent(pathname)); } catch { name = basename(pathname); }
  if (!IMMUTABLE_ROUTE.test(name)) return false;
  const body = JSON.stringify({ error: 'asset-missing', recoverable: true, path: name });
  res.writeHead(404, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store',
    'X-Codefield-Asset-Missing': '1',
    'X-Content-Type-Options': 'nosniff'
  });
  res.end(req.method === 'HEAD' ? undefined : body);
  return true;
}

const root = dirname(fileURLToPath(import.meta.url));
const port = Number(process.env.CODEFIELD_PORT || process.env.PORT) || 8765;
const lanArg = process.argv.includes('--lan') || process.env.CODEFIELD_LAN === '1';
const requestedHost = process.env.HOST || '';
const lanMode = lanArg || (requestedHost && requestedHost !== '127.0.0.1' && requestedHost !== 'localhost' && requestedHost !== '::1');
if (lanMode) process.env.CODEFIELD_LAN = '1';
const host = lanMode
  ? (requestedHost && requestedHost !== '127.0.0.1' && requestedHost !== 'localhost' && requestedHost !== '::1' ? requestedHost : '0.0.0.0')
  : '127.0.0.1';
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.wasm': 'application/wasm',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/plain; charset=utf-8',
  '.woff2': 'font/woff2'
};

async function serveStatic(req, res, pathname) {
  let path = resolve(root, '.' + decodeURIComponent(pathname));
  if (!path.startsWith(root + sep)) {
    res.writeHead(403).end('Forbidden');
    return;
  }
  let relative = path.slice(root.length + 1).replace(/\\/g, '/');
  if (!['app', 'demo', 'src'].some(directory => relative === directory || relative.startsWith(directory + '/'))) {
    res.writeHead(404).end('Not found');
    return;
  }
  let info;
  const cleanPath = path;
  try {
    info = await stat(path);
    if (info.isDirectory()) {
      path = join(path, 'index.html');
      info = await stat(path);
    }
  } catch {
    // Match the hosted site's clean URLs without changing existing .html links.
    if (extname(cleanPath)) {
      if (sendMissingAsset(req, res, pathname)) return;
      res.writeHead(404).end('Not found');
      return;
    }
    try {
      const htmlPath = cleanPath + '.html';
      info = await stat(htmlPath);
      path = htmlPath;
    } catch {
      if (sendMissingAsset(req, res, pathname)) return;
      res.writeHead(404).end('Not found');
      return;
    }
  }
  // Directory and clean URLs resolve to their .html file; use that resolved
  // path for sidecar, vendor and capture lookups too.
  relative = path.slice(root.length + 1).replace(/\\/g, '/');
  try {
    const accepts=req.headers['accept-encoding']||'';
    const compressible=info.size>=2048 && /\.(css|html|js|mjs|json|svg|wasm)$/.test(path);
    const encoding=compressible&&ACCEPT_ENCODING.br.test(accepts)?'br':compressible&&ACCEPT_ENCODING.gzip.test(accepts)?'gzip':null;
    const etag='W/"'+info.size+'-'+info.mtimeMs+'"';
    res.setHeader('Vary','Accept-Encoding');
    const immutable=IMMUTABLE_ROUTE.test(basename(path));
    const vendorRuntime=VENDOR_RUNTIME.test(relative);
    const capture=CAPTURE_ASSET.test(relative);
    res.setHeader('ETag',etag);
    const ifNoneMatch=req.headers['if-none-match'];
    if(ifNoneMatch && ifNoneMatch.split(',').some(value=>value.trim()===etag)){res.writeHead(304).end();return;}
    let data;
    const bodyKey=immutable&&encoding?relative+'\n'+etag+'\n'+encoding:'';
    if(bodyKey)data=immutableBodies.get(bodyKey);
    if(data){
      if(encoding)res.setHeader('Content-Encoding',encoding);
    }else if(encoding==='br'){
      const cachedPath=join(root,'.cache','precompressed',relative+'.br');
      try{
        const cachedInfo=await stat(cachedPath);
        if(cachedInfo.mtimeMs>=info.mtimeMs){data=await readFile(cachedPath);res.setHeader('Content-Encoding','br');if(bodyKey)rememberImmutable(bodyKey,data);}
      }catch{}
    }
    if(data){
      // A sidecar or memory entry already holds the final encoded bytes.
    }else if(encoding){
      const key=path+'\n'+encoding;
      let cached=compressed.get(key);
      if(cached?.etag!==etag){
        if(compressed.size>=400)compressed.delete(compressed.keys().next().value);
        cached={etag,bytes:readFile(path).then(raw=>encoding==='br'?compressBrotli(raw,immutable?BROTLI_IMMUTABLE_OPTIONS:BROTLI_OPTIONS):compressGzip(raw,{level:immutable?9:4}))};
        compressed.set(key,cached);
      }
      try{data=await cached.bytes;}catch(error){compressed.delete(key);throw error;}
      res.setHeader('Content-Encoding',encoding);
      if(bodyKey)rememberImmutable(bodyKey,data);
    }else data=await readFile(path);
    const extension = extname(path).toLowerCase();
    const cacheControl = immutable ? 'public, max-age=31536000, immutable'
      : relative === 'app/build-manifest.json' ? 'no-store'
      : vendorRuntime ? 'public, max-age=86400'
      : capture ? 'public, max-age=86400, stale-while-revalidate=604800'
      : extension === '.html' ? 'no-cache, must-revalidate'
      : ['.js', '.mjs', '.css'].includes(extension) ? 'no-cache'
      : 'public, max-age=60';
    res.writeHead(200, {
      'Content-Type': types[extension] || 'application/octet-stream',
      'Content-Length': data.length,
      'Cache-Control': cacheControl,
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer'
    });
    res.end(req.method === 'HEAD' ? undefined : data);
  } catch {
    if (sendMissingAsset(req, res, pathname)) return;
    res.writeHead(404).end('Not found');
  }
}

const server = createServer(async (req, res) => {
  // Browsers request the site icon even when a page does not link one. Answer
  // it from the app icon instead of logging a 404 for every visit.
  if (req.url === '/favicon.ico' || req.url === '/favicon.svg') {
    try {
      const iconPath = join(root, 'app', 'favicon.svg');
      const iconInfo = await stat(iconPath);
      const iconEtag = 'W/"' + iconInfo.size + '-' + iconInfo.mtimeMs + '"';
      if (req.headers['if-none-match'] === iconEtag) { res.writeHead(304, {'ETag': iconEtag}).end(); return; }
      const icon = await readFile(iconPath);
      res.writeHead(200, {'Content-Type':'image/svg+xml','Cache-Control':'public, max-age=86400','X-Content-Type-Options':'nosniff','ETag':iconEtag});
      res.end(req.method === 'HEAD' ? undefined : icon);
    } catch { res.writeHead(404).end(); }
    return;
  }
  let url;
  try {
    url = new URL(req.url, 'http://localhost');
    decodeURIComponent(url.pathname);
  } catch {
    res.writeHead(400).end('Invalid URL');
    return;
  }
  if (url.pathname.startsWith('/api/')) {
    if (req.headers.origin && req.headers.origin !== 'http://' + req.headers.host && req.headers.origin !== 'https://' + req.headers.host) {
      res.writeHead(403).end('Cross-origin request denied');
      return;
    }
    try {
      if (url.pathname === '/api/build/version') {
        if (!['GET', 'HEAD'].includes(req.method || 'GET')) {
          res.writeHead(405, { 'Allow': 'GET, HEAD', 'Cache-Control': 'no-store' }).end();
          return;
        }
        let manifest = { version: 1, buildId: '', assets: [], routeBundles: {} };
        try {
          const stored = JSON.parse(await readFile(join(root, 'app', 'build-manifest.json'), 'utf8'));
          manifest = {
            version: Number.isInteger(stored?.version) ? stored.version : 1,
            buildId: typeof stored?.buildId === 'string' ? stored.buildId : '',
            assets: Array.isArray(stored?.assets) ? stored.assets : [],
            routeBundles: stored?.routeBundles && typeof stored.routeBundles === 'object' ? stored.routeBundles : {}
          };
        } catch {}
        const body = JSON.stringify(manifest);
        res.writeHead(200, {
          'Content-Type': 'application/json; charset=utf-8',
          'Content-Length': Buffer.byteLength(body),
          'Cache-Control': 'no-store, max-age=0',
          'X-Content-Type-Options': 'nosniff'
        });
        res.end(req.method === 'HEAD' ? undefined : body);
        return;
      }
      if (url.pathname === '/api/iron/verify' && !lanMode && process.env.IRON_CORE_URL) {
        const {verifyRequest}=await import(process.env.IRON_CORE_URL);
        return await verifyRequest(req,res);
      }
      const handleApi = await loadApiHandler();
      await handleApi(req, res, url);
    } catch (error) {
      if (!res.headersSent) res.writeHead(500, {'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});
      res.end(JSON.stringify({error:'The API could not start.'}));
      console.error(redactSensitiveText(error?.stack || error?.message || String(error)));
    }
    return;
  }
  if (url.pathname === '/') {
    res.writeHead(302, { Location: '/app/' }).end();
    return;
  }
  await serveStatic(req, res, url.pathname);
});

server.listen(port, host, () => {
  const actual = server.address();
  const boundAddress = typeof actual === 'object' && actual ? actual.address : '';
  process.env.CODEFIELD_BOUND_ADDRESS = boundAddress;
  const loopbackBound = boundAddress === '127.0.0.1' || boundAddress === '::1' || boundAddress === '::ffff:127.0.0.1';
  console.log(`Codefield running at http://${host === '0.0.0.0' ? '127.0.0.1' : host}:${port}/`);
  if (lanMode && loopbackBound) {
    console.warn('LAN companion mode is blocked by this Node launcher: the server is still bound to 127.0.0.1.');
    console.warn('Run npm run start:lan from a regular terminal that can bind your network interface.');
  } else if (lanMode) {
    import('./server/display-sessions.js').then(({ lanAddresses }) => {
      const addresses = lanAddresses().map(item => item.address);
      console.log('LAN companion mode: ' + (addresses.length ? addresses.map(address => `http://${address}:${port}/app/`).join(' · ') : 'no LAN address found'));
      console.log('Listening on the local network; only use this on a trusted network.');
    }).catch(() => console.warn('LAN companion mode could not load the address helper.'));
  }
  console.log('Local models: Ollama :11434 · Strata Desktop :47831/v1 (terminal :8080/v1) · LM Studio :1234/v1');
  setTimeout(() => {
    import('./server/execution.js').then(({ warmExecution }) => warmExecution()).then(result => {
      if (result.skipped) return;
      const ready = result.warmed.filter(item => item.ok).map(item => item.language);
      if (ready.length) console.log(`Warm execution cache: ${ready.join(', ')} (${result.durationMs} ms)`);
    }).catch(() => {});
  }, 2500).unref();
});
