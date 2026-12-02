import type { CmsRecord } from '../cms/contract.js';

type EditorStore = {
  getCurrentPostId(): number | undefined;
  getCurrentPostType(): string;
  getEditedPostAttribute(name: string): unknown;
};
type Taxonomy = { slug: string; rest_base?: string };
const string = (value: unknown) => typeof value === 'string' ? value : '';

/** Match the CMS record context using the current unsaved editor values. */
export function editorRecordContext(editor: EditorStore, taxonomies: Taxonomy[]): CmsRecord {
  const meta = editor.getEditedPostAttribute('meta') as { site_record?: Record<string, unknown> } | undefined;
  return {
    ...meta?.site_record,
    id: Number(editor.getCurrentPostId()) || 0,
    type: editor.getCurrentPostType(),
    title: string(editor.getEditedPostAttribute('title')),
    excerpt: string(editor.getEditedPostAttribute('excerpt')),
    slug: string(editor.getEditedPostAttribute('slug')),
    url: string(editor.getEditedPostAttribute('link')),
    taxonomies: Object.fromEntries(taxonomies.map(taxonomy => {
      const value = editor.getEditedPostAttribute(taxonomy.rest_base || taxonomy.slug);
      return [taxonomy.slug, Array.isArray(value) ? value.filter(id => Number.isSafeInteger(id) && id > 0) : []];
    })),
  };
}
