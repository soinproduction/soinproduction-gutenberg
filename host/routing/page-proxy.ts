import { NextResponse, type NextRequest } from 'next/server';

type Options = {
  assets: readonly string[];
  wordpressUrl: () => string | undefined;
  fetch?: typeof fetch;
};

/** Resolve public CMS paths before rendering, so the 404 HTML never relies on a thrown RSC fallback. */
export function createPageProxy({ assets, wordpressUrl, fetch: requestPage = fetch }: Options) {
  const publicFiles = new Set(assets);
  const missing = (request: NextRequest, rewrite = true) => {
    const url = request.nextUrl.clone();
    url.pathname = '/404';
    const options = {
      status: 404,
      headers: { 'X-Robots-Tag': 'noindex', 'Cache-Control': 'no-store' },
    };
    return rewrite ? NextResponse.rewrite(url, options) : NextResponse.next(options);
  };
  return async (request: NextRequest) => {
    if (!['GET', 'HEAD'].includes(request.method)) return NextResponse.next();
    const pathname = request.nextUrl.pathname;
    if (pathname.replace(/\/$/, '') === '/404') return missing(request, false);
    let decoded = pathname;
    try {
      decoded = decodeURIComponent(pathname);
    } catch {
      /* Let Next handle malformed URLs. */
    }
    if (publicFiles.has(decoded)) return NextResponse.next();
    const origin = wordpressUrl();
    if (!origin) return NextResponse.next();
    try {
      // Preview links are private: let the existing signed preview API decide visibility.
      if (pathname === '/preview' || pathname.startsWith('/preview/')) {
        const id = /^\/preview\/(\d+)\/?$/.exec(pathname)?.[1];
        let token;
        try {
          token = JSON.parse(request.cookies.get('site_preview')?.value ?? 'null');
        } catch {}
        if (
          !id ||
          token?.id !== id ||
          !Number.isFinite(Number(token?.expires)) ||
          Number(token.expires) < Date.now() / 1000 ||
          typeof token.signature !== 'string'
        )
          return missing(request);
        const endpoint = new URL(origin.replace(/\/$/, '') + '/wp-json/site/v1/preview/' + id);
        endpoint.searchParams.set('expires', String(token.expires));
        endpoint.searchParams.set('signature', token.signature);
        const options = {
          cache: 'no-store',
          redirect: 'error',
          signal: AbortSignal.timeout(5000),
        } as const;
        const result = await requestPage(endpoint, { ...options, method: 'HEAD' });
        if ([401, 403].includes(result.status)) return missing(request);
        if (result.status === 404) {
          const detail = await requestPage(endpoint, options);
          if (detail.status === 404 && (await detail.json()).code === 'not_found')
            return missing(request);
        }
        return NextResponse.next();
      }
      const endpoint = new URL(origin.replace(/\/$/, '') + '/wp-json/site/v1/resolve');
      endpoint.searchParams.set('path', pathname);
      const result = await requestPage(endpoint, {
        method: 'HEAD',
        cache: 'no-store',
        redirect: 'error',
        signal: AbortSignal.timeout(5000),
      });
      // A missing resolver, an upstream error or an outage is not evidence of a missing page.
      if (result.status === 404 && result.headers.get('X-Site-Page') === 'missing')
        return missing(request);
    } catch {
      /* The page's normal CMS error handling owns unavailable upstreams. */
    }
    return NextResponse.next();
  };
}
