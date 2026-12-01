'use client';
import { Field, useField, useFieldScope } from '../../core/fields/render.js';
import { kit, type Props } from '../../shared/index.js';
import { resolveHeading, updateHeadingSettings, type HeadingDefaults } from './model.js';
export type { HeadingTag, HeadingLevel, HeadingStyle } from './model.js';
export type HeadingProps = Props & HeadingDefaults;

export function HeadingView({ name, label, level = 2, tag, textStyle, className }: HeadingProps & { name: string }) {
  const scope = useFieldScope();
  const field = useField(name);
  const stored = scope.value.__headings?.[name];
  const defaults = resolveHeading(undefined, { level, tag, textStyle });
  const heading = resolveHeading(stored, { level, tag, textStyle });
  return <>
    {field.edit && field.edit({
      name,
      field: { name, order: field.field.order, type: 'custom', control: 'heading-settings', label: label ?? field.field.label ?? 'Heading' },
      value: stored ?? {},
      setValue: (next) => scope.onChange?.(updateHeadingSettings(scope.value, name, next)),
      site: scope.site,
      options: { defaults },
    })}
    <Field name={name} as={heading.tag} className={[heading.textStyle, className].filter(Boolean).join(' ') || undefined} />
  </>;
}

/** `level` remains compatible; `tag` and `textStyle` set independent editor defaults. */
export const Heading = kit<HeadingProps>(
  'heading',
  ({ label, level = 2, tag, textStyle }) => ({ type: 'richText', tag: resolveHeading(undefined, { level, tag }).tag, label: label ?? 'Heading', controlOptions: { headingDefaults: resolveHeading(undefined, { level, tag, textStyle }) } }),
  (props) => <HeadingView {...props} />
);
