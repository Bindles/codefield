import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { basename, dirname, extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { brotliCompress, constants, gzip } from 'node:zlib';
import { promisify } from 'node:util';
const compressGzip=promisify(gzip);
const compressBrotli=promisify(brotliCompress);
const compressed=new Map();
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
  const relative = path.slice(root.length + 1).replace(/\\/g, '/');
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
      res.writeHead(404).end('Not found');
      return;
    }
    try {
      const htmlPath = cleanPath + '.html';
      info = await stat(htmlPath);
      path = htmlPath;
    } catch {
      res.writeHead(404).end('Not found');
      return;
    }
  }
  try {
    const accepts=req.headers['accept-encoding']||'';
    const acceptsEncoding=name=>new RegExp('\\b'+name+'\\b(?![^,;]*;\\s*q=0(?:\\.0*)?(?:,|$))','i').test(accepts);
    const compressible=info.size>=2048 && /\.(css|html|js|mjs|json|svg|wasm)$/.test(path);
    const encoding=compressible&&acceptsEncoding('br')?'br':compressible&&acceptsEncoding('gzip')?'gzip':null;
    const etag='W/"'+info.size+'-'+info.mtimeMs+'"';
    res.setHeader('Vary','Accept-Encoding');
    const immutable=IMMUTABLE_ROUTE.test(basename(path));
    const vendorRuntime=VENDOR_RUNTIME.test(relative);
    const capture=CAPTURE_ASSET.test(relative);
    res.setHeader('ETag',etag);
    if(req.headers['if-none-match']===etag){res.writeHead(304).end();return;}
        let data;
    let sidecar=false;
    if(encoding==='br'){
      const cachedPath=join(root,'.cache','precompressed',relative+'.br');
      try{
        const cachedInfo=await stat(cachedPath);
        if(cachedInfo.mtimeMs>=info.mtimeMs){data=await readFile(cachedPath);sidecar=true;res.setHeader('Content-Encoding','br');}
      }catch{}
    }
    if(sidecar){
      // The build wrote the immutable Brotli body once; this request only
      // reads it. Large WASM files no longer pay a per-process encode.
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
    }else data=await readFile(path);
    const extension = extname(path).toLowerCase();
    res.writeHead(200, {
      'Content-Type': types[extension] || 'application/octet-stream',
      'Content-Length': data.length,
      'Cache-Control': immutable ? 'public, max-age=31536000, immutable' : vendorRuntime ? 'public, max-age=86400' : capture ? 'public, max-age=86400, stale-while-revalidate=604800' : ['.html', '.js', '.mjs', '.css'].includes(extension) ? 'no-cache' : 'public, max-age=60',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer'
    });
    res.end(req.method === 'HEAD' ? undefined : data);
  } catch {
    res.writeHead(404).end('Not found');
  }
}

const server = createServer(async (req, res) => {
  // Browsers request the site icon even when a page does not link one. Answer
  // it from the app icon instead of logging a 404 for every visit.
  if (req.url === '/favicon.ico' || req.url === '/favicon.svg') {
    try {
      const icon = await readFile(join(root, 'app', 'favicon.svg'));
      res.writeHead(200, {'Content-Type':'image/svg+xml','Cache-Control':'public, max-age=86400','X-Content-Type-Options':'nosniff'});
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
      if (url.pathname === '/api/iron/verify' && !lanMode && process.env.IRON_CORE_URL) {
        const {verifyRequest}=await import(process.env.IRON_CORE_URL);
        return await verifyRequest(req,res);
      }
      const handleApi = await loadApiHandler();
      await handleApi(req, res, url);
    } catch (error) {
      if (!res.headersSent) res.writeHead(500, {'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});
      res.end(JSON.stringify({error:'The API could not start.'}));
      console.error(error);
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
