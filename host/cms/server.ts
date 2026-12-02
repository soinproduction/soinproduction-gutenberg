import 'server-only';
import { cache } from 'react';
import { parseModal, parsePage, parseSite } from './contract.js';
import { publicCmsPolicy } from './policy.js';
export function wordpressUrl() {
  const url = process.env.WORDPRESS_URL;
  if (!url) throw new Error('WORDPRESS_URL must be configured');
  return url;
}
export async function cms(path: string, policy: RequestInit & { next?: { revalidate: number; tags: string[] } } = { cache: 'no-store' }): Promise<unknown | null> {
  const response = await fetch(`${wordpressUrl().replace(/\/$/, '')}/wp-json/site/v1/${path}`, {
    ...policy,
    signal: AbortSignal.timeout(15000),
  });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`WordPress API returned ${response.status}`);
  return response.json();
}
export const getSite = cache(async () => parseSite(await cms('site', publicCmsPolicy())));
export const getPage = cache(async (path: string) => {
  const page = await cms('page?path=' + encodeURIComponent(path), publicCmsPolicy());
  return page === null ? null : parsePage(page);
});
export async function getPreview(path: string) {
  const page = await cms(path);
  return page === null ? null : parsePage(page);
}
export async function getPreviewSite() { return parseSite(await cms('site')); }
export async function getModal(id: string) {
  const modal = await cms('modal/' + id);
  return modal === null ? null : parseModal(modal);
}
