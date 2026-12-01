import { editorEnvironment } from '../../core/editor/environment.js';
declare const wp: any;
/** The host supplies its admin base; record identity stays in the relationship. */
export function RecordEditControl({ value, options, className }: any) {
  const admin = editorEnvironment().adminUrl;
  const id = Number(value);
  if (!admin || !Number.isSafeInteger(id) || id < 1) return null;
  return <wp.components.Button variant="secondary" className={className}
    href={new URL('post.php?post=' + id + '&action=edit', admin).href}
    target="_blank" rel="noopener noreferrer" data-site-edit-record="true">
    {options?.label ?? 'Edit record'}
  </wp.components.Button>;
}
