import { useEffect, useRef, useState } from 'react';
import { IconPicker } from './icons.js';
import { Palette } from './appearance.js';
import { appearanceColor } from '../fields/appearance.js';
import { iconMask, libraryIcons } from '../icons/library.js';
declare const wp: any;
export const inlineIconFormat = 'site/inline-icon';
/** A normal insertion never replaces selected copy. Editing replaces only the selected object. */
export function insertInlineIcon(value: any, icon: string, color = '') {
  const active = wp.richText.getActiveObject(value)?.type === inlineIconFormat;
  const end = value.end ?? value.text.length;
  return wp.richText.insertObject(value, { type: inlineIconFormat, attributes: { icon, color, hidden: 'true', alt: '' } }, active ? value.start : end, end);
}
export function inlineIcons(value: any): { position: number; attributes: Record<string, string> }[] {
  return (value.replacements ?? []).flatMap((object: any, position: number) => object?.type === inlineIconFormat ? [{ position, attributes: object.attributes ?? {} }] : []);
}
export function replaceInlineIcon(value: any, position: number, icon: string, color = '') {
  if (value.replacements?.[position]?.type !== inlineIconFormat) return value;
  return insertInlineIcon({ ...value, start: position, end: position + 1 }, icon, color);
}
export type InlineIconTarget = { position: number | null; insertAt: number; color: string };
/** Only an actually selected icon is editable. A text caret never targets a neighboring icon. */
export function inlineIconTarget(value: any): InlineIconTarget {
  const object = wp.richText.getActiveObject(value);
  const position = object?.type === inlineIconFormat ? value.start : null;
  return { position, insertAt: Math.max(0, Math.min(value.end ?? value.text.length, value.text.length)), color: position === null ? '' : object.attributes?.color ?? '' };
}
/** A dropdown captures one cursor/object target at opening and retains it while controls have focus. */
export function InlineIconEdit({ value, onChange, contentRef, library }: any) {
  const [target, setTarget] = useState<InlineIconTarget | null>(null);
  const current = useRef(value), selection = useRef({ start: value.start, end: value.end });
  current.current = value;
  if (Number.isInteger(value.start) && Number.isInteger(value.end)) selection.current = { start: value.start, end: value.end };
  const rememberSelection = () => {
    const element = contentRef?.current, native = element?.ownerDocument?.getSelection();
    if (!element || !native?.rangeCount) return;
    const range = native.getRangeAt(0);
    if (!element.contains(range.startContainer) || !element.contains(range.endContainer)) return;
    const selected = wp.richText.create({ element, range });
    if (Number.isInteger(selected.start) && Number.isInteger(selected.end)) selection.current = { start: selected.start, end: selected.end };
  };
  const cursorTarget = () => inlineIconTarget({ ...current.current, ...selection.current });
  const change = (next: any) => { current.current = next; onChange(next); };
  const choose = (icon: string) => {
    if (!target || !libraryIcons(library).some(item => item.value === icon)) return;
    if (target.position === null) {
      const at = Math.min(target.insertAt, current.current.text.length);
      const next = insertInlineIcon({ ...current.current, start: at, end: at }, icon, target.color);
      setTarget({ ...target, position: at }); change(next);
    } else {
      const color = current.current.replacements?.[target.position]?.attributes?.color ?? target.color;
      change(replaceInlineIcon(current.current, target.position, icon, color));
    }
  };
  return <wp.blockEditor.BlockControls group="block"><wp.components.ToolbarGroup>
    <wp.components.Dropdown popoverProps={{ placement: 'bottom-start' }}
      renderToggle={({ isOpen, onToggle }: any) => {
        const position = isOpen ? target?.position ?? null : cursorTarget().position;
        const object = position === null ? undefined : value.replacements?.[position];
        const mask = iconMask(object?.attributes?.icon ?? '', library);
        return <wp.components.ToolbarButton
          icon={mask ? <span aria-hidden="true" className="site-list-icon-toggle" style={{ maskImage: mask, WebkitMaskImage: mask }} /> : 'star-empty'}
          label="Inline icon" aria-expanded={isOpen} onPointerDown={rememberSelection} onClick={() => {
            if (!isOpen) { rememberSelection(); setTarget(cursorTarget()); }
            onToggle();
          }} />;
      }}
      renderContent={({ onClose }: any) => target && <div className="site-list-icon-picker site-inline-icon-popover" aria-label="Inline icon settings">
        <div className="site-inline-icon-heading"><strong>{target.position === null ? 'Insert icon' : 'Edit icon'}</strong></div>
        <IconPicker key={target.position === null ? 'insert' : target.position} value={{ type: target.position === null ? '' : value.replacements?.[target.position]?.attributes?.icon }}
          onChange={(next: any) => choose(next.type)} library={library} allowImage={false} allowNone={false} />
        <Palette label="Icon color" value={target.position === null ? target.color : value.replacements?.[target.position]?.attributes?.color} onChange={(color: string) => {
          if (target.position === null) setTarget({ ...target, color });
          else {
            const icon = current.current.replacements?.[target.position]?.attributes?.icon;
            if (icon) change(replaceInlineIcon(current.current, target.position, icon, color));
          }
        }} />
        {target.position !== null && <wp.components.Button isDestructive variant="secondary" onClick={() => {
          const position = target.position;
          if (position === null) return;
          if (current.current.replacements?.[position]?.type === inlineIconFormat) change(wp.richText.remove(current.current, position, position + 1));
          onClose();
        }}>Remove icon</wp.components.Button>}
      </div>} />
  </wp.components.ToolbarGroup></wp.blockEditor.BlockControls>;
}
/** RichText owns its DOM. Supply masks via a stylesheet, without changing saved markup. */
export function watchInlineIcons(doc: Document, library: unknown) {
  const style = doc.createElement('style');
  style.dataset.siteInlineIcons = 'true';
  doc.head.append(style);
  let last = '';
  const update = () => {
    const rules = new Set<string>();
    doc.querySelectorAll<HTMLElement>('.site-inline-icon[data-icon]').forEach(node => {
      const key = node.dataset.icon ?? '', mask = iconMask(key, library);
      if (mask) rules.add(`.site-inline-icon[data-icon=${JSON.stringify(key)}]{mask-image:${mask};-webkit-mask-image:${mask}}`);
      const raw = node.dataset.iconColor, color = appearanceColor(raw);
      if (color) rules.add(`.site-inline-icon[data-icon-color=${JSON.stringify(raw)}]{color:${color}}`);
    });
    const next = [...rules].join('\n');
    if (next !== last) { last = next; style.textContent = next; }
  };
  const observer = new MutationObserver(update);
  observer.observe(doc.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-icon', 'data-icon-color'] });
  update();
  return () => { observer.disconnect(); style.remove(); };
}
export function registerInlineIcons(useSiteData: () => any) {
  if (!wp.richText?.registerFormatType) return;
  function SiteInlineIconEdit(props: any) {
    const site = useSiteData();
    return <InlineIconEdit {...props} library={site?.icons ?? []} />;
  }
  if (!wp.data.select('core/rich-text')?.getFormatType(inlineIconFormat)) wp.richText.registerFormatType(inlineIconFormat, {
    title: 'Inline icon', tagName: 'img', className: 'site-inline-icon', object: true,
    attributes: { icon: 'data-icon', color: 'data-icon-color', hidden: 'aria-hidden', alt: 'alt' },
    edit: (props: any) => {
      const { name } = wp.blockEditor.useBlockEditContext();
      // Native lists own their marker icons; do not expose a competing text-icon editor.
      return name === 'core/list' || name === 'core/list-item' ? null : <SiteInlineIconEdit {...props} />;
    },
  });
  wp.plugins.registerPlugin('site-inline-icons', { render: () => {
    const site = useSiteData();
    useEffect(() => {
      const docs = new Map<Document, () => void>(), frames = new Map<HTMLIFrameElement, () => void>();
      const attach = (doc: Document | null) => { if (doc && !docs.has(doc)) docs.set(doc, watchInlineIcons(doc, site?.icons ?? [])); };
      const scan = () => {
        attach(document);
        document.querySelectorAll('iframe').forEach(frame => {
          if (!frames.has(frame)) { const load = () => { try { attach(frame.contentDocument); } catch {} }; frames.set(frame, load); frame.addEventListener('load', load); load(); }
        });
        for (const [doc, cleanup] of docs) if (doc !== document && ![...frames.keys()].some(frame => frame.isConnected && frame.contentDocument === doc)) { cleanup(); docs.delete(doc); }
        for (const [frame, load] of frames) if (!frame.isConnected) { frame.removeEventListener('load', load); frames.delete(frame); }
      };
      const observer = new MutationObserver(scan);
      observer.observe(document.body, { childList: true, subtree: true }); scan();
      return () => { observer.disconnect(); docs.forEach(cleanup => cleanup()); frames.forEach((load, frame) => frame.removeEventListener('load', load)); };
    }, [site?.icons]);
    return null;
  } });
}
