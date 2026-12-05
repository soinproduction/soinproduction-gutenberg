'use client';
import { useEffect, useId } from 'react';
import { registerHeadingAnchor } from '../../core/editor/heading-anchors.js';
import { appearanceColor, updateAppearance } from '../../core/fields/appearance.js';
import { Field, useField, useFieldScope } from '../../core/fields/render.js';
import { kit, type Props } from '../../shared/index.js';
import { headingAnchor, resolveHeading, updateHeadingSettings, type HeadingDefaults } from './model.js';
export type { HeadingTag, HeadingLevel, HeadingStyle } from './model.js';
export type HeadingProps = Props & HeadingDefaults;

export function HeadingView({ name, label, level = 2, tag, textStyle, anchor, className }: HeadingProps & { name: string }) {
  const scope = useFieldScope();
  const key = useId();
  useEffect(() => {
    if (!scope.edit || !scope.onChange) return;
    return registerHeadingAnchor(key, next => scope.onChange?.(updateHeadingSettings(scope.value, name, { anchor: next })), headingAnchor(scope.value.__headings?.[name]?.anchor));
  }, [key, name, scope.value, scope.onChange, scope.edit]);
  const field = useField(name);
  const stored = scope.value.__headings?.[name];
  const defaults = resolveHeading(undefined, { level, tag, textStyle });
  const heading = resolveHeading(stored, { level, tag, textStyle });
  const appearance = scope.value.__textStyles?.[name] ?? {};
  return <>
    {field.edit && field.edit({
      name,
      field: { name, order: field.field.order, type: 'custom', control: 'heading-settings', label: label ?? field.field.label ?? 'Heading' },
      value: stored ?? {},
      setValue: (next) => scope.onChange?.(updateHeadingSettings(scope.value, name, next)),
      site: scope.site,
      options: { defaults, appearance, setAppearance: (next: any) => scope.onChange?.(updateAppearance(scope.value, '__textStyles', name, next)) },
    })}
    <Field name={name} id={headingAnchor(stored?.anchor ?? anchor)} data-site-heading={scope.edit ? key : undefined} style={{ color: appearanceColor(appearance.color) }} as={heading.tag} className={[heading.textStyle, className].filter(Boolean).join(' ') || undefined} />
  </>;
}

/** `level` remains compatible; `tag` and `textStyle` set independent editor defaults. */
export const Heading = kit<HeadingProps>(
  'heading',
  ({ label, level = 2, tag, textStyle, anchor }) => ({ type: 'richText', tag: resolveHeading(undefined, { level, tag }).tag, label: label ?? 'Heading', controlOptions: { textAppearanceDefaults: {}, headingDefaults: resolveHeading(undefined, { level, tag, textStyle }), ...(anchor ? { headingAnchorDefault: headingAnchor(anchor) } : {}) } }),
  (props) => <HeadingView {...props} />
);
