import type { ContentBlock } from '../../core/content/context';
import type { MediaLibrary } from '../../core/media/values';

export type CmsRecord = Record<string, unknown> & {
  id: number;
  type: string;
  slug: string;
  url: string;
  title: string;
  excerpt: string;
  taxonomies: Record<string, number[]>;
};
export type CmsModalSummary = { id: number; slug: string; title: string; blocks?: ContentBlock[] };
export type CmsModal = CmsModalSummary & { blocks: ContentBlock[] };
export type CmsSite = Record<string, unknown> & {
  meta: { title: string; description?: string; icons?: { icon?: { url: string; sizes?: string }[]; apple?: { url: string; sizes?: string }[] } | null };
  header: ContentBlock[];
  footer: ContentBlock[];
  cookies?: ContentBlock[];
  media: MediaLibrary;
  modals: CmsModalSummary[];
  pages: { id: number; title: string; to: string }[];
  runtime?: Record<string, string | undefined>;
  settings?: Record<string, unknown>;
};
export type CmsPage = {
  id: number;
  slug: string;
  url: string;
  type: string;
  title: string;
  description: string;
  date: string;
  archive: string | null;
  record: CmsRecord;
  blocks: ContentBlock[];
};
export type EditorLink = { id: number; title: string; url: string; kind: string; key: string };
export type CmsEditorSite = CmsSite & { linkRecords: EditorLink[] };

function object(value: unknown, path: string): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw new Error(`Invalid CMS response: ${path} must be an object`);
  return value as Record<string, unknown>;
}
function text(value: unknown, path: string): asserts value is string {
  if (typeof value !== 'string') throw new Error(`Invalid CMS response: ${path} must be a string`);
}
function id(value: unknown, path: string): asserts value is number {
  if (!Number.isSafeInteger(value) || Number(value) <= 0)
    throw new Error(`Invalid CMS response: ${path} must be a positive integer`);
}
function array(value: unknown, path: string): unknown[] {
  if (!Array.isArray(value)) throw new Error(`Invalid CMS response: ${path} must be an array`);
  return value;
}
function blocks(value: unknown, path: string): void {
  array(value, path).forEach((item, index) => {
    const block = object(item, `${path}[${index}]`);
    text(block.name, `${path}[${index}].name`);
    if (Array.isArray(block.attrs) && !block.attrs.length) block.attrs = {};
    object(block.attrs, `${path}[${index}].attrs`);
    if (block.innerBlocks !== undefined) blocks(block.innerBlocks, `${path}[${index}].innerBlocks`);
    if (block.html !== undefined) text(block.html, `${path}[${index}].html`);
  });
}
function parseModalSummary(value: unknown, path: string): CmsModalSummary {
  const modal = object(value, path);
  id(modal.id, `${path}.id`);
  text(modal.slug, `${path}.slug`);
  text(modal.title, `${path}.title`);
  if (modal.blocks !== undefined) blocks(modal.blocks, `${path}.blocks`);
  return modal as CmsModalSummary;
}
export function parseModal(value: unknown, path = 'modal'): CmsModal {
  const modal = parseModalSummary(value, path);
  blocks(modal.blocks, `${path}.blocks`);
  return modal as CmsModal;
}
export function parseRecord(value: unknown, path = 'record'): CmsRecord {
  const record = object(value, path);
  id(record.id, `${path}.id`);
  for (const name of ['type', 'slug', 'url', 'title', 'excerpt']) text(record[name], `${path}.${name}`);
  if (Array.isArray(record.taxonomies) && !record.taxonomies.length) record.taxonomies = {};
  const taxonomies = object(record.taxonomies, `${path}.taxonomies`);
  for (const [name, terms] of Object.entries(taxonomies))
    array(terms, `${path}.taxonomies.${name}`).forEach(term => id(term, `${path}.taxonomies.${name}`));
  return record as CmsRecord;
}
export function parsePage(value: unknown): CmsPage {
  const page = object(value, 'page');
  id(page.id, 'page.id');
  for (const name of ['slug', 'url', 'type', 'title', 'description', 'date']) text(page[name], `page.${name}`);
  if (page.archive !== null) text(page.archive, 'page.archive');
  const record = parseRecord(page.record);
  if (record.id !== page.id || record.type !== page.type)
    throw new Error('Invalid CMS response: document and record identity differ');
  blocks(page.blocks, 'page.blocks');
  return page as CmsPage;
}
export function parseSite(value: unknown): CmsSite {
  const site = object(value, 'site');
  const meta = object(site.meta, 'site.meta');
  text(meta.title, 'site.meta.title');
  if (meta.description !== undefined) text(meta.description, 'site.meta.description');
  if (meta.icons !== undefined && meta.icons !== null) {
    const icons = object(meta.icons, 'site.meta.icons');
    for (const group of ['icon', 'apple']) if (icons[group] !== undefined)
      array(icons[group], `site.meta.icons.${group}`).forEach(item => {
        const icon = object(item, 'site.meta.icon'); text(icon.url, 'site.meta.icon.url');
        if (icon.sizes !== undefined) text(icon.sizes, 'site.meta.icon.sizes');
      });
  }
  for (const name of ['header', 'footer']) blocks(site[name], `site.${name}`);
  if (site.cookies !== undefined) blocks(site.cookies, 'site.cookies');
  // PHP serializes empty associative arrays as []; normalize those maps at the boundary.
  for (const name of ['media', 'settings']) {
    if (Array.isArray(site[name]) && site[name].length === 0) site[name] = {};
  }
  for (const [key, value] of Object.entries(object(site.media, 'site.media'))) {
    const media = object(value, `site.media.${key}`); text(media.url, `site.media.${key}.url`);
    for (const field of ['alt', 'mime']) if (media[field] !== undefined) text(media[field], `site.media.${key}.${field}`);
    if (media.id !== undefined && (!Number.isSafeInteger(media.id) || Number(media.id) < 0)) throw new Error(`Invalid CMS response: site.media.${key}.id`);
  }
  array(site.modals, 'site.modals').forEach((modal, index) => parseModalSummary(modal, `site.modals[${index}]`));
  array(site.pages, 'site.pages').forEach((item, index) => {
    const page = object(item, `site.pages[${index}]`);
    id(page.id, 'site.pages.id'); text(page.title, 'site.pages.title'); text(page.to, 'site.pages.to');
  });
  if (site.settings !== undefined) object(site.settings, 'site.settings');
  if (site.runtime !== undefined)
    Object.entries(object(site.runtime, 'site.runtime')).forEach(([key, value]) => text(value, `site.runtime.${key}`));
  return site as CmsSite;
}
export function parseEditorSite(value: unknown): CmsEditorSite {
  const site = parseSite(value);
  array(site.linkRecords, 'editor.linkRecords').forEach(item => {
    const link = object(item, 'editor.linkRecords[]');
    id(link.id, 'editor.link.id');
    for (const key of ['title', 'url', 'kind', 'key']) text(link[key], `editor.link.${key}`);
  });
  return site as CmsEditorSite;
}
