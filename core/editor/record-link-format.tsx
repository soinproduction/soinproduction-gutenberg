import { useState } from 'react';
import { useRecordLink } from '../fields/render.js';
import { LinkModal } from './manual-record.js';
declare const wp: any;
export const recordLinkFormat = 'site/record-link';
/** Uses the normal rich-text link toolbar position, but edits the whole RecordLink. */
export function RecordLinkFormat() {
  const link = useRecordLink(), [open, setOpen] = useState(false);
  if (!link?.setUrl) return null;
  return <>
    <wp.blockEditor.RichTextToolbarButton name="link" icon="admin-links" title="Link"
      isActive={Boolean(link.url) || open} onClick={() => setOpen(true)}
      shortcutType="primary" shortcutCharacter="k" />
    <wp.blockEditor.RichTextShortcut type="primary" character="k" onUse={() => setOpen(true)} />
    <wp.blockEditor.RichTextShortcut type="primaryShift" character="k" onUse={() => link.setUrl?.('')} />
    {open && <LinkModal url={link.url} onChange={url => link.setUrl?.(url)} onClose={() => setOpen(false)} />}
  </>;
}
/** Format lookup is a core/rich-text store selector, not a wp.richText export. */
export function registerRecordLinkFormat() {
  if (typeof wp === 'undefined' || !wp.richText?.registerFormatType || !wp.data?.select) return;
  const formats = wp.data.select('core/rich-text');
  if (!formats?.getFormatType || formats.getFormatType(recordLinkFormat)) return;
  wp.richText.registerFormatType(recordLinkFormat, { title: 'Link', tagName: 'a', className: 'site-record-link', edit: RecordLinkFormat });
}
registerRecordLinkFormat();
