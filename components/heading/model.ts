export const headingStyles = ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'] as const;
export const headingTags = [...headingStyles, 'p', 'span'] as const;
export type HeadingStyle = (typeof headingStyles)[number];
export type HeadingTag = (typeof headingTags)[number];
export type HeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;
export type HeadingSettings = { tag?: HeadingTag; textStyle?: HeadingStyle; anchor?: string };
export const headingAnchor = (value: unknown): string | undefined => typeof value === 'string' ?
  value.trim().replace(/^#+/, '').replace(/[^\p{L}\p{N}_.:-]+/gu, '-').replace(/^-|-$/g, '').slice(0, 200) || undefined : undefined;
export type HeadingDefaults = HeadingSettings & { level?: HeadingLevel };
const object = (value: unknown): Record<string, any> =>
  value && typeof value === 'object' && !Array.isArray(value) ? value : {};
export const isHeadingTag = (value: unknown): value is HeadingTag =>
  headingTags.includes(value as HeadingTag);
export const isHeadingStyle = (value: unknown): value is HeadingStyle =>
  headingStyles.includes(value as HeadingStyle);

/** The semantic tag and visual heading class are independent, bounded choices. */
export function resolveHeading(settings: unknown, defaults: HeadingDefaults = {}) {
  const saved = object(settings);
  const defaultTag = isHeadingTag(defaults.tag) ? defaults.tag :
    isHeadingStyle(`h${defaults.level}`) ? `h${defaults.level}` as HeadingStyle : 'h2';
  return {
    tag: isHeadingTag(saved.tag) ? saved.tag : defaultTag,
    textStyle: isHeadingStyle(saved.textStyle) ? saved.textStyle :
      isHeadingStyle(defaults.textStyle) ? defaults.textStyle : undefined,
  };
}

/** Keep text fields and sibling settings untouched, including repeater rows. */
export function updateHeadingSettings(data: Record<string, any>, name: string, patch: Record<string, unknown>) {
  const headings = { ...object(data.__headings) };
  const settings = { ...object(headings[name]), ...patch };
  if (!isHeadingTag(settings.tag)) delete settings.tag;
  if (!isHeadingStyle(settings.textStyle)) delete settings.textStyle;
  if (Object.hasOwn(settings, 'anchor')) { const anchor = headingAnchor(settings.anchor); if (anchor) settings.anchor = anchor; else delete settings.anchor; }
  if (Object.keys(settings).length) headings[name] = settings;
  else delete headings[name];
  const next = { ...data };
  if (Object.keys(headings).length) next.__headings = headings;
  else delete next.__headings;
  return next;
}
