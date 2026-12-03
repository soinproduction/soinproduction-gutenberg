export type TextAppearance = { color?: string; fontSize?: string; decoration?: 'none' | 'line'; decorationColor?: string };
/** Palette slugs remain connected to the theme; legacy hexadecimal colors remain valid. */
export function appearanceColor(value: unknown): string | undefined {
 if(typeof value!=='string')return;
 if(/^#(?:[\da-f]{3}|[\da-f]{4}|[\da-f]{6}|[\da-f]{8})$/i.test(value))return value;
 if(/^[a-z][a-z0-9-]*$/.test(value))return `var(--wp--preset--color--${value})`;
 if(/^var\(--wp--preset--color--[a-z][a-z0-9-]*\)$/.test(value))return value;
}
/** Only theme preset slugs are accepted; arbitrary CSS never becomes an inline font size. */
export function textFontSize(value: unknown): string | undefined {
 return typeof value === 'string' && /^[a-z][a-z0-9-]*$/.test(value) ? `var(--wp--preset--font-size--${value})` : undefined;
}
export function textAppearance(value: unknown, defaults: TextAppearance = {}): TextAppearance {
 const settings=value&&typeof value==='object'&&!Array.isArray(value)?value as TextAppearance:{};
 return {color:appearanceColor(settings.color)?settings.color:undefined,
  fontSize:textFontSize(settings.fontSize)?settings.fontSize:textFontSize(defaults.fontSize)?defaults.fontSize:undefined,
  decoration:settings.decoration==='line'||settings.decoration==='none'?settings.decoration:defaults.decoration??'none',
  decorationColor:appearanceColor(settings.decorationColor)?settings.decorationColor:defaults.decorationColor};
}
/** Metadata never replaces the content string or sibling field settings. Empty overrides are removed. */
export function updateAppearance(data: Record<string, any>, map: '__textStyles' | '__iconColors', name: string, settings: any) {
 if(['__proto__','prototype','constructor'].includes(name))return data;
 const previous=data[map]&&typeof data[map]==='object'&&!Array.isArray(data[map])?data[map]:{};
 const entries={...previous};
 if(map==='__iconColors') {if(appearanceColor(settings))entries[name]=settings;else delete entries[name];}
 else {
  const next:TextAppearance={};
  if(textFontSize(settings?.fontSize))next.fontSize=settings.fontSize;
  if(appearanceColor(settings?.color))next.color=settings.color;
  if(settings?.decoration==='none'||settings?.decoration==='line')next.decoration=settings.decoration;
  if(appearanceColor(settings?.decorationColor))next.decorationColor=settings.decorationColor;
  if(Object.keys(next).length)entries[name]=next;else delete entries[name];
 }
 const next={...data};if(Object.keys(entries).length)next[map]=entries;else delete next[map];return next;
}
