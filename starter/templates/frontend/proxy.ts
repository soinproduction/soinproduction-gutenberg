export {proxy} from '@kit/host/next/proxy';

export const config = {
  matcher: [
    '/((?!api(?:/|$)|_next(?:/|$)|robots\\.txt$|sitemap(?:_index)?\\.xml$|[^/]+-sitemap[0-9]*\\.(?:xml|xsl)$).*)',
  ],
};
