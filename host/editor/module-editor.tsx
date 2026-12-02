import { SchemaEditor as FieldEditor } from '../../core/fields/editor';
import type { ComponentProps } from 'react';
import { siteFieldEditor } from './field-controls.js';
export function SchemaEditor(props: ComponentProps<typeof FieldEditor>) {
  return <FieldEditor {...props} renderCustomField={siteFieldEditor} />;
}
