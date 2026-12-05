import type { ContentBlock } from './context.js';
import type { FieldDefinition } from '../fields/schema.js';
import { plainText } from './rich-text.js';
import { headingAnchor, resolveHeading, type HeadingLevel } from '../../components/heading/model.js';

export type OutlineEntry = { id: string; text: string; level: HeadingLevel };
export type OutlineSource = { schema: FieldDefinition[]; data: Record<string, any>; blocks: ContentBlock[] };
export const outlineLevels = (levels?: readonly number[]): HeadingLevel[] => {
  const valid = [...new Set(levels?.filter(level => Number.isInteger(level) && level >= 1 && level <= 6))] as HeadingLevel[];
  return valid.length ? valid : [2, 3];
};
export const outlineText = (value: unknown) => plainText(value).replace(/\s+/g, ' ').trim();
export const outlineSlug = (value: string) => outlineText(value).normalize('NFKC').toLowerCase()
  .replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '').slice(0, 100) || 'heading';

/** Saved anchors give the server and editor the same links, including inside native Cols. */
export function sectionOutline({ schema, data, blocks }: OutlineSource): OutlineEntry[] {
  const result: OutlineEntry[] = [], seen = new Set<string>();
  const add = (value: unknown, tag: string, anchor: unknown) => {
    const id = headingAnchor(anchor), text = outlineText(value);
    if (!id || !text || !/^h[1-6]$/.test(tag) || seen.has(id)) return;
    seen.add(id); result.push({ id, text, level: Number(tag.slice(1)) as HeadingLevel });
  };
  const fields = (definitions: FieldDefinition[], values: Record<string, any>) => {
    for (const field of definitions) {
      if (field.controlOptions?.headingDefaults) {
        const saved = values.__headings?.[field.name];
        add(values[field.name] ?? field.defaultValue, resolveHeading(saved, field.controlOptions.headingDefaults).tag,
          saved?.anchor ?? field.controlOptions.headingAnchorDefault);
      }
      if (field.type === 'group') fields(field.fields ?? [], values[field.name] ?? {});
      if (field.type === 'repeater') for (const row of Array.isArray(values[field.name]) ? values[field.name] : [])
        if (row && typeof row === 'object') fields(field.fields ?? [], row);
      if (field.control === 'kit-drag') walk(blocks, field.elements ?? []);
    }
  };
  const walk = (items: ContentBlock[], elements: any[]) => {
    for (const block of items) {
      const element = elements.find(item => item.key === block.attrs.element);
      if (element) fields(element.fields, block.attrs.data ?? {});
      else if (block.name === 'core/heading') add(block.html ?? '', `h${block.attrs.level ?? 2}`, block.attrs.anchor);
      else walk(block.innerBlocks ?? [], elements);
    }
  };
  fields(schema, data);
  return result;
}
