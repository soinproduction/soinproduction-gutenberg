import 'server-only';
import { cache } from 'react';
import { wordpressUrl } from '../cms/server.js';
import { parseRankMathHead, publicSeoUrl } from './parse.js';
import { publicCmsPolicy } from '../cms/policy.js';
export function siteUrl() {
  const value = process.env.NEXT_PUBLIC_SITE_URL;
  if (!value) throw new Error('NEXT_PUBLIC_SITE_URL must be configured');
  return value;
}
export const getSeo = cache(async (path: string, search = '') => {
  const cms = wordpressUrl(),
    endpoint = new URL('/wp-json/rankmath/v1/getHead', cms);
  const target = new URL('/' + path.replace(/^\//, ''), cms);
  target.search = search;
  endpoint.searchParams.set('url', target.toString());
  try {
    const response = await fetch(endpoint, {
      ...publicCmsPolicy(),
      signal: AbortSignal.timeout(15000),
    });
    if (!response.ok) throw new Error(`Rank Math API: ${response.status}`);
    const data: unknown = await response.json();
    if (!data || typeof data !== 'object' || !('success' in data) || data.success !== true || !('head' in data) || typeof data.head !== 'string') return null;
    return parseRankMathHead(data.head, cms, siteUrl());
  } catch (error) {
    console.error('SEO metadata unavailable', error);
    return null;
  }
});
export async function seoFile(file: string) {
  if (!/^(sitemap(?:_index)?\.xml|[a-zA-Z0-9_-]+-sitemap\d*\.(?:xml|xsl)|robots\.txt)$/.test(file))
    return new Response('Not found', { status: 404 });
  try {
    const response = await fetch(new URL('/' + file, wordpressUrl()), {
      cache: 'no-store',
      redirect: 'manual',
      signal: AbortSignal.timeout(15000),
    });
    if (!response.ok)
      return new Response('SEO document unavailable', {
        status: response.status >= 500 ? 503 : response.status,
      });
    let body = await response.text();
    if (file.endsWith('.xml') && !/<(?:sitemapindex|urlset)\b/.test(body))
      return new Response('Invalid sitemap response', { status: 502 });
    body = body.replace(/(?:https?:)?\/\/[^\s<>"']+/g, (value) =>
      publicSeoUrl(value, wordpressUrl(), siteUrl())
    );
    return new Response(body, {
      headers: {
        'Content-Type': file.endsWith('.txt')
          ? 'text/plain; charset=utf-8'
          : file.endsWith('.xsl')
            ? 'text/xsl; charset=utf-8'
            : 'application/xml; charset=utf-8',
        'Cache-Control': 'no-store',
        'X-Robots-Tag': 'noindex',
      },
    });
  } catch {
    return new Response('SEO document unavailable', { status: 503 });
  }
}
