import { seoFile } from '../../seo/server.js';
export const dynamic = 'force-dynamic';
export async function GET() {
  return seoFile('sitemap_index.xml');
}
