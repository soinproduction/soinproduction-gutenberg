import { seoFile } from '../../../../seo/server.js';
export const dynamic = 'force-dynamic';
export async function GET(request: Request) {
  const url = new URL(request.url);
  // Rewritten Route Handlers may retain the original public URL.
  return seoFile(url.searchParams.get('file') ?? url.pathname.split('/').at(-1) ?? '');
}
