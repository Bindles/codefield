// Codefield's static host.
//
// The app is a set of prebuilt assets. This Worker only adds the parts a static
// origin should have: canonical redirects, crawl files, safe response headers,
// and long-lived caching for content-hashed bundles.

const ORIGIN = 'https://codefield-gz63gc.freebuff.site';
const HASHED_ASSET = /^\/app\/(?:route-[^/]+?\.[A-Z0-9]{10}\.(?:bundle\.js|js|css)|route-chunk-[A-Z0-9]+\.js|route-asset-[A-Z0-9]+\.[A-Za-z0-9]+|route-palette\.[A-Z0-9]+\.js)$/;
const CAPTURE = /^\/app\/ui-history\/[^/]+\/[^/]+\.(?:png|webp)$/;

function responseWith(body, headers) {
  return new Response(body, {headers});
}

function textResponse(body, contentType, cache = 'public, max-age=3600') {
  const headers = new Headers({
    'Content-Type': contentType,
    'Cache-Control': cache,
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin'
  });
  return responseWith(body, headers);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const preview = url.hostname.endsWith('-preview.freebuff.site');

    if (url.pathname === '/' || url.pathname === '') {
      return Response.redirect(new URL('/app/', url).toString(), 308);
    }

    if (url.pathname === '/app' || url.pathname === '/app/index.html') {
      const target = new URL('/app/', url);
      target.search = url.search;
      return Response.redirect(target.toString(), 308);
    }

    // Sites serves HTML assets through clean URLs. Make the .html alias a
    // permanent redirect so old links and the sitemap agree on one address.
    if (url.pathname.endsWith('.html')) {
      const target = url.pathname.slice(0, -5) + url.search;
      return Response.redirect(new URL(target, url).toString(), 308);
    }

    if (url.pathname === '/robots.txt') {
      const body = preview
        ? 'User-agent: *\nDisallow: /\n'
        : `User-agent: *\nAllow: /\n\nSitemap: ${ORIGIN}/sitemap.xml\n`;
      return textResponse(body, 'text/plain; charset=utf-8');
    }

    // /sitemap.xml is a staged asset, generated from tools/route-catalog.js.

    if (url.pathname === '/healthz') {
      return textResponse(JSON.stringify({ok: true, site: 'codefield'}), 'application/json; charset=utf-8', 'no-store');
    }

    const response = await env.ASSETS.fetch(request);
    const headers = new Headers(response.headers);

    headers.set('X-Content-Type-Options', 'nosniff');
    headers.set('X-Frame-Options', 'SAMEORIGIN');
    headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
    headers.set('X-Robots-Tag', preview ? 'noindex, nofollow' : 'index, follow');
    headers.set('Strict-Transport-Security', 'max-age=31536000');

    if (HASHED_ASSET.test(url.pathname)) {
      headers.set('Cache-Control', 'public, max-age=31536000, immutable');
    } else if (CAPTURE.test(url.pathname)) {
      headers.set('Cache-Control', 'public, max-age=86400, stale-while-revalidate=604800');
    } else if (url.pathname.endsWith('/')) {
      headers.set('Cache-Control', 'public, max-age=0, must-revalidate');
    } else if (/\.(?:js|css|png|svg|webp|woff2?)$/.test(url.pathname)) {
      headers.set('Cache-Control', 'public, max-age=3600');
    }

    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers
    });
  }
};
