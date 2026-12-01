import { DomUtils, parseDocument } from 'htmlparser2';
import { safeUrl } from './records.js';
/** Old inline links remain usable; new edits store the URL on the whole record. */
export function recordLinkUrl(record: any): string {
  const explicit = safeUrl(record.url);
  if (explicit) return explicit;
  const title = typeof record.title === 'object' ? record.title?.rendered : record.title;
  const anchors = DomUtils.findAll(node => node.type === 'tag' && node.name === 'a', parseDocument(String(title ?? '')).children);
  for (const anchor of anchors) {
    const url = safeUrl(anchor.attribs.href);
    if (url) return url;
  }
  return '';
}
/** Preserve emphasis and text while removing nested anchor markup. */
export function withoutRecordLinks(value: unknown): string {
  const document = parseDocument(String(value ?? ''));
  const unwrap = (nodes: any[]) => {
    for (const node of [...nodes]) {
      if (node.children) unwrap(node.children);
      if (node.type === 'tag' && node.name === 'a') {
        for (const child of [...node.children]) DomUtils.prepend(node, child);
        DomUtils.removeElement(node);
      }
    }
  };
  unwrap(document.children);
  return DomUtils.getInnerHTML(document);
}
