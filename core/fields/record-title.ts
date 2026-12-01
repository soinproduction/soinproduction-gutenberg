import { DomUtils, parseDocument } from 'htmlparser2';
export type RecordTitleAffixes = { beforeText?: string; afterText?: string; beforeHtml?: string; afterHtml?: string; titles?: Record<string, string> };
/** Empty strings are authored values; only missing values use JSX defaults. */
export function recordTitleAffixes(data: any, name: string, defaults: RecordTitleAffixes): RecordTitleAffixes {
  const saved = data.__recordTitles?.[name] ?? {};
  return {
    beforeText: typeof saved.beforeText === 'string' ? saved.beforeText : defaults.beforeText,
    afterText: typeof saved.afterText === 'string' ? saved.afterText : defaults.afterText,
  };
}
export function updateRecordTitleAffixes(data: any, name: string, patch: RecordTitleAffixes) {
  return { ...data, __recordTitles: { ...data.__recordTitles, [name]: { ...data.__recordTitles?.[name], ...patch } } };
}

export const recordTitleText = (html: string): string => {
  const text = (nodes: any[]): string => nodes.map(node => node.type === 'text' ? node.data : node.name === 'br' ? '\n' : text(node.children ?? [])).join('');
  return text(parseDocument(html).children);
};
export const recordTitleHtml = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
/** Slice markup by decoded text offsets, preserving emphasis and entities. */
function sliceTitleHtml(html: string, start: number, end: number): string {
  const document = parseDocument(html);
  let offset = 0;
  const visit = (nodes: any[]) => {
    for (const node of [...nodes]) {
      if (node.type === 'text') {
        const length = node.data.length;
        node.data = node.data.slice(Math.max(0, start - offset), Math.max(0, Math.min(length, end - offset)));
        offset += length;
        if (!node.data) DomUtils.removeElement(node);
      } else if (node.name === 'br') {
        if (offset < start || offset >= end) DomUtils.removeElement(node);
        offset++;
      } else if (node.children) {
        visit(node.children);
        if (!node.children.length) DomUtils.removeElement(node);
      } else DomUtils.removeElement(node);
    }
  };
  visit(document.children);
  return DomUtils.getInnerHTML(document);
}
/** One editing surface keeps prefix/title/suffix bindings through text and format edits. */
export function splitRecordTitleLabel(beforeText: string, title: string, afterText: string, html: string) {
  const oldText = beforeText + recordTitleText(title) + afterText, nextText = recordTitleText(html);
  let start = 0, tail = 0;
  while (start < oldText.length && start < nextText.length && oldText[start] === nextText[start]) start++;
  while (tail < oldText.length - start && tail < nextText.length - start && oldText[oldText.length - tail - 1] === nextText[nextText.length - tail - 1]) tail++;
  const oldEnd = oldText.length - tail, nextEnd = nextText.length - tail, delta = nextText.length - oldText.length;
  const titleStart = beforeText.length, titleEnd = oldText.length - afterText.length;
  let from = start >= titleStart ? titleStart : oldEnd <= titleStart ? titleStart + delta : start;
  const to = start > titleEnd || (start === titleEnd && oldEnd > start) ? titleEnd : oldEnd <= titleEnd ? titleEnd + delta : nextEnd;
  // Typing before an intact title restores a previously cleared prefix.
  if (!beforeText && start === 0 && oldEnd === 0 && nextEnd > 0) from = nextEnd;
  const left = Math.max(0, Math.min(nextText.length, from)), right = Math.max(left, Math.min(nextText.length, to));
  return { beforeText: nextText.slice(0, left), title: sliceTitleHtml(html, left, right), afterText: nextText.slice(right), beforeHtml: sliceTitleHtml(html, 0, left), afterHtml: sliceTitleHtml(html, right, nextText.length) };
}
