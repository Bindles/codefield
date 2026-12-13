/**
 * Compare the compression encodings the deployed edge serves for the shell.
 *
 * Usage:
 *   node tools/encoding-compare.mjs --base https://example.com --route /app/ \
 *     --samples 3 --out .cache/perf/encodings.json
 *
 * Each URL is requested with `Accept-Encoding: identity`, `zstd`, `br` and
 * `gzip`. The tool records the body bytes and the response headers, then
 * encodes the identity body locally with brotli quality 4 and 9. This separates
 * the bytes the edge serves from the bytes quality 9 would produce.
 *
 * The route HTML names the hashed files, so the report is pinned to the build
 * that is live at the time of the run. The five source sheets are measured as
 * they are deployed now, not as they were at an older commit.
 */
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { get as httpsGet } from 'node:https';
import { brotliCompressSync, constants } from 'node:zlib';

const argv = process.argv.slice(2);
const value = name => {
  const index = argv.findLastIndex(item => item === `--${name}` || item.startsWith(`--${name}=`));
  if (index < 0) return '';
  const item = argv[index];
  if (item.includes('=')) return item.slice(item.indexOf('=') + 1);
  const next = argv[index + 1];
  return next && !next.startsWith('--') ? next : '';
};

const base = (value('base') || process.env.CODEFIELD_URL || 'https://codefield-gz63gc.freebuff.site').replace(/\/$/, '');
const route = (value('route') || '/app/').replace(/^\/?/, '/').replace(/\/?$/, '/');
const sampleCount = Math.max(1, Number(value('samples')) || 3);
const output = value('out') || '.cache/perf/encodings.json';
const routeUrl = new URL(route, base).href;
const ENCODINGS = ['identity', 'zstd', 'br', 'gzip'];
const SOURCE_SHEETS = [
  'workspace-frame.css',
  'core-foundation.css',
  'playground-cockpit.css',
  'signature.css',
  'lyra.css'
];

const round = (number, digits = 0) => Math.round(Number(number) * 10 ** digits) / 10 ** digits;
const kib = bytes => round(bytes / 1024, 1);

function fetchBody(url, acceptEncoding, redirects = 0) {
  return new Promise((resolve, reject) => {
    const request = httpsGet(url, {
      headers: {
        'accept-encoding': acceptEncoding,
        'user-agent': 'codefield-encoding-compare'
      },
      timeout: 30000
    }, response => {
      const status = response.statusCode || 0;
      const location = response.headers.location;
      if (status >= 300 && status < 400 && location) {
        response.resume();
        if (redirects >= 3) {
          reject(Error(`Too many redirects: ${url}`));
          return;
        }
        fetchBody(new URL(location, url), acceptEncoding, redirects + 1).then(resolve, reject);
        return;
      }
      const chunks = [];
      response.on('data', chunk => chunks.push(chunk));
      response.on('end', () => resolve({
        status,
        encoding: String(response.headers['content-encoding'] || ''),
        cacheControl: String(response.headers['cache-control'] || ''),
        cfCacheStatus: String(response.headers['cf-cache-status'] || ''),
        body: Buffer.concat(chunks)
      }));
    });
    request.on('timeout', () => request.destroy(Error(`Timed out: ${url}`)));
    request.on('error', reject);
    request.end();
  });
}

function median(values) {
  const sorted = values.slice().sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

function stats(values) {
  return {
    median: round(median(values)),
    min: Math.min(...values),
    max: Math.max(...values),
    samples: values
  };
}

function uniqueMatch(text, pattern, label) {
  const matches = [...new Set(text.match(pattern) || [])];
  if (matches.length !== 1) {
    throw Error(`Expected one ${label} reference in the route HTML, found ${matches.length}.`);
  }
  return matches[0];
}

async function main() {
  const routeResponse = await fetchBody(routeUrl, 'identity');
  if (routeResponse.status !== 200) throw Error(`Route returned HTTP ${routeResponse.status}.`);
  if (routeResponse.encoding) throw Error(`Route returned ${routeResponse.encoding}; identity expected.`);

  const html = routeResponse.body.toString('utf8');
  const coreCss = uniqueMatch(html, /route-core\.[A-Z0-9]+\.css/g, 'route-core CSS');
  const indexCss = uniqueMatch(html, /route-index\.[A-Z0-9]+\.css/g, 'route-index CSS');
  const bundle = uniqueMatch(html, /route-index\.[A-Z0-9]+\.bundle\.js/g, 'route-index bundle');
  const assetUrl = name => new URL(name, routeUrl).href;
  const files = [
    { role: 'route-core CSS', group: 'hashed', url: assetUrl(coreCss) },
    { role: 'route-index CSS', group: 'hashed', url: assetUrl(indexCss) },
    { role: 'route-index bundle', group: 'hashed', url: assetUrl(bundle) },
    ...SOURCE_SHEETS.map(name => ({ role: name, group: 'source', url: assetUrl(name) }))
  ];

  for (const file of files) {
    file.bytes = {};
    file.headers = {};
    for (const encoding of ENCODINGS) {
      const samples = [];
      for (let index = 0; index < sampleCount; index += 1) {
        const response = await fetchBody(file.url, encoding);
        if (response.status !== 200) {
          throw Error(`${file.url} returned HTTP ${response.status} for ${encoding}.`);
        }
        const expected = encoding === 'identity' ? '' : encoding;
        if (response.encoding !== expected) {
          throw Error(`${file.url} asked for ${encoding} but got ${response.encoding || 'no encoding'}.`);
        }
        if (encoding === 'identity' && index === 0) file.body = response.body;
        if (index === 0) {
          file.headers[encoding] = {
            encoding: response.encoding,
            cacheControl: response.cacheControl,
            cfCacheStatus: response.cfCacheStatus
          };
        }
        samples.push(response.body.length);
      }
      file.bytes[encoding] = stats(samples);
      if (encoding !== 'identity' && file.bytes[encoding].median >= file.bytes.identity.median) {
        throw Error(`${file.url} ${encoding} is not smaller than the identity body.`);
      }
    }
    if (file.group === 'hashed') {
      const options = quality => ({
        params: {
          [constants.BROTLI_PARAM_QUALITY]: quality,
          [constants.BROTLI_PARAM_LGWIN]: 22,
          [constants.BROTLI_PARAM_SIZE_HINT]: file.body.length
        }
      });
      file.local = {
        brotliQ4: brotliCompressSync(file.body, options(4)).length,
        brotliQ9: brotliCompressSync(file.body, options(9)).length
      };
    }
    delete file.body;
  }

  const hashed = files.filter(file => file.group === 'hashed');
  const sources = files.filter(file => file.group === 'source');
  const total = (list, key) => {
    const values = list[0].bytes[key].samples.map((_, index) => list.reduce((sum, file) => sum + file.bytes[key].samples[index], 0));
    return stats(values);
  };
  const hashedTotals = {
    requests: hashed.length,
    zstd: total(hashed, 'zstd'),
    br: total(hashed, 'br'),
    gzip: total(hashed, 'gzip'),
    brotliQ4: { bytes: hashed.reduce((sum, file) => sum + file.local.brotliQ4, 0) },
    brotliQ9: { bytes: hashed.reduce((sum, file) => sum + file.local.brotliQ9, 0) }
  };
  const sourceTotals = {
    requests: sources.length,
    zstd: total(sources, 'zstd'),
    br: total(sources, 'br'),
    gzip: total(sources, 'gzip')
  };

  const core = hashed.find(file => /route-core/.test(file.role));
  const saving = {
    requests: sources.length - 1,
    zstdBytes: round(sourceTotals.zstd.median - core.bytes.zstd.median),
    brotliBytes: round(sourceTotals.br.median - core.bytes.br.median),
    zstdPercent: round(100 * (sourceTotals.zstd.median - core.bytes.zstd.median) / sourceTotals.zstd.median, 1),
    brotliPercent: round(100 * (sourceTotals.br.median - core.bytes.br.median) / sourceTotals.br.median, 1)
  };

  const report = {
    mode: 'encoding-compare',
    base,
    route,
    routeUrl,
    at: new Date().toISOString(),
    samplesPerEncoding: sampleCount,
    sampleNote: 'Each encoding is requested this many times per file; the table uses the median body size.',
    build: { coreCss, indexCss, bundle },
    files: files.map(file => ({
      role: file.role,
      group: file.group,
      url: file.url,
      bytes: file.bytes,
      local: file.local || null,
      headers: file.headers
    })),
    totals: { hashedShell: hashedTotals, sourceSheets: sourceTotals },
    saving
  };

  const text = JSON.stringify(report, null, 2);
  await mkdir(dirname(output), { recursive: true });
  await writeFile(output, text + '\n');

  const fmt = entry => `${kib(entry.median)} KiB (${kib(entry.min)}-${kib(entry.max)})`;
  console.log(`Encoding compare · ${routeUrl} · ${sampleCount} request${sampleCount === 1 ? '' : 's'} per encoding`);
  console.log(`Build: ${coreCss} · ${indexCss} · ${bundle}`);
  console.log('\n| Shell path | Requests | zstd | brotli (edge) | gzip (edge) |');
  console.log('| --- | ---: | ---: | ---: | ---: |');
  console.log(`| Five deployed source sheets | ${sourceTotals.requests} | ${fmt(sourceTotals.zstd)} | ${fmt(sourceTotals.br)} | ${fmt(sourceTotals.gzip)} |`);
  console.log(`| One hashed route-core sheet | 1 | ${fmt(core.bytes.zstd)} | ${fmt(core.bytes.br)} | ${fmt(core.bytes.gzip)} |`);
  console.log(`\nSaving: ${kib(saving.zstdBytes)} KiB zstd (${saving.zstdPercent}%) and ${saving.requests} requests; ${kib(saving.brotliBytes)} KiB brotli (${saving.brotliPercent}%).`);
  console.log('\n| Three hashed shell files | Compressed body | Versus zstd |');
  console.log('| --- | ---: | ---: |');
  const rows = [
    ['zstd (served to the browser)', hashedTotals.zstd.median],
    ['brotli (edge)', hashedTotals.br.median],
    ['gzip (edge)', hashedTotals.gzip.median],
    ['brotli q9 (local encode)', hashedTotals.brotliQ9.bytes]
  ];
  for (const [label, bytes] of rows) {
    const delta = bytes - hashedTotals.zstd.median;
    console.log(`| ${label} | ${kib(bytes)} KiB | ${delta === 0 ? '-' : `${kib(delta)} KiB`} |`);
  }
  const q4Diff = hashed.map(file => Math.abs(file.local.brotliQ4 - file.bytes.br.median));
  console.log(`\nLocal brotli q4 vs edge brotli: ${Math.min(...q4Diff)}-${Math.max(...q4Diff)} bytes per file.`);
  console.log(`Wrote ${output}`);
}

main().catch(error => {
  console.error(error?.message || error);
  process.exit(1);
});
