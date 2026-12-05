'use client';
import { useContext, useEffect, useRef, useState } from 'react';
import { Field, useField, useFieldScope } from '../../core/fields/render.js';
import { SectionOutlineContext } from '../../core/content/outline-context.js';
import { outlineLevels, outlineSlug, sectionOutline, outlineText, type OutlineEntry } from '../../core/content/outline.js';
import { headingAnchorCommitted, subscribeHeadingAnchors, writeHeadingAnchor } from '../../core/editor/heading-anchors.js';
import { kit, type Props } from '../../shared/index.js';
import type { HeadingLevel } from '../heading/model.js';

export type TocProps = Props & {
  levels?: readonly HeadingLevel[];
  ariaLabel?: string;
  titleClassName?: string;
  listClassName?: string;
  linkClassName?: string;
};
const pendingAnchorWrites = new WeakMap<Element, { key: string; anchor: string }>();

function TocView({ name, levels, ariaLabel = 'Table of contents', className, titleClassName, listClassName, linkClassName }: TocProps & { name: string }) {
  const source = useContext(SectionOutlineContext), scope = useFieldScope(), field = useField(name);
  const nav = useRef<HTMLElement>(null);
  const selected = outlineLevels(levels), signature = selected.join(',');
  const initial = source ? sectionOutline(source).filter(entry => selected.includes(entry.level)) : [];
  const [live, setLive] = useState<OutlineEntry[] | null>(null);
  const entries = live ?? initial;
  useEffect(() => {
    const element = nav.current, root = element?.closest('section[data-site-section]');
    if (!element || !root) return;
    const document = element.ownerDocument, view = document.defaultView;
    if (!view) return;
    let frame = 0, alive = true;
    const schedule = () => { if (alive && !frame) frame = view.requestAnimationFrame(scan); };
    const scan = () => {
      frame = 0;
      if (!alive) return;
      const next: OutlineEntry[] = [], used = new Set<string>();
      const pending = pendingAnchorWrites.get(root);
      if (pending && (headingAnchorCommitted(pending.key, pending.anchor) ||
        !Array.from(root.querySelectorAll<HTMLElement>('[data-site-heading]')).some(node => node.dataset.siteHeading === pending.key))) pendingAnchorWrites.delete(root);
      let wrote = false;
      for (const heading of root.querySelectorAll<HTMLElement>('h1,h2,h3,h4,h5,h6')) {
        if (heading.closest('section[data-site-section]') !== root || heading.closest('[data-site-toc],.site-editor-ui,[role="toolbar"],[hidden],[inert],.site-record-add,[aria-hidden="true"]')) continue;
        const level = Number(heading.tagName.slice(1)) as HeadingLevel, text = heading.textContent?.replace(/\s+/g, ' ').trim();
        if (!selected.includes(level) || !text) continue;
        let id = heading.id;
        if (!id || used.has(id) || document.getElementById(id) !== heading) {
          const key = heading.dataset.siteHeading;
          if (scope.edit && key) {
            // Wait for the committed field scope before another write, across all TOCs in this section.
            if (wrote || pendingAnchorWrites.has(root)) { schedule(); continue; }
            const suffix = globalThis.crypto?.randomUUID?.().slice(0, 8) ?? Math.random().toString(36).slice(2, 10);
            id = `${outlineSlug(text)}-${suffix}`;
            pendingAnchorWrites.set(root, { key, anchor: id });
            if (!writeHeadingAnchor(key, id)) { pendingAnchorWrites.delete(root); continue; }
            wrote = true; schedule();
          } else {
            const base = outlineSlug(text); id = base;
            let suffix = 2;
            while (used.has(id) || (document.getElementById(id) && document.getElementById(id) !== heading)) id = `${base}-${suffix++}`;
          }
          heading.id = id;
        }
        used.add(id); next.push({ id, text, level });
      }
      setLive(current => JSON.stringify(current) === JSON.stringify(next) ? current : next);
    };
    const observer = new view.MutationObserver(schedule);
    observer.observe(root, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['id', 'hidden', 'inert', 'aria-hidden', 'data-site-heading'] });
    const unsubscribe = scope.edit ? subscribeHeadingAnchors(schedule) : () => {};
    schedule();
    return () => { alive = false; observer.disconnect(); unsubscribe(); if (frame) view.cancelAnimationFrame(frame); };
  }, [signature, Boolean(scope.edit)]);
  const title = String(field.value ?? '').trim(), minimum = Math.min(...selected);
  return <nav ref={nav} data-site-toc="" className={className} aria-label={title ? outlineText(title) : ariaLabel} hidden={!scope.edit && !entries.length}>
    {(title || scope.edit) && <Field name={name} as="p" className={titleClassName} />}
    <ol className={listClassName}>
      {entries.map(entry => <li key={entry.id} style={entry.level > minimum ? { paddingInlineStart: `${entry.level - minimum}em` } : undefined}>
        <a className={linkClassName} href={'#' + encodeURIComponent(entry.id)} onClick={() => {
          const target = nav.current?.ownerDocument.getElementById(entry.id);
          if (target) { if (!target.hasAttribute('tabindex')) target.tabIndex = -1; target.focus({ preventScroll: true }); }
        }}>{entry.text}</a>
      </li>)}
    </ol>
    {scope.edit && !entries.length && <p className="site-field-help">Add headings to generate the contents.</p>}
  </nav>;
}

/** A movable, section-scoped outline of actual semantic headings. Anchors survive renaming and reordering. */
export const Toc = kit<TocProps>('toc', ({ label }) => ({ type: 'text', label: label ?? 'Table of contents' }), props => <TocView {...props} />);
