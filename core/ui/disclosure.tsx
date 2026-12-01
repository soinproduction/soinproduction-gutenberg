'use client';
import { useClasses, type Classes } from '../../shared/index.js';
import { Fragment, useEffect, useRef, useState, useContext, createContext, useId, type ReactNode } from 'react';
import { Icon } from '../icons/icon.js';

export type DisclosureMode = 'accordion' | 'tabs' | 'static';
export type DisclosureSettings = {
  mode?: DisclosureMode; multiple?: boolean; firstOpen?: boolean; duration?: number; icon?: string;
  iconPosition?: 'before' | 'after'; responsive?: Record<string, DisclosureMode>;
  autoplay?: number; autoplayAbove?: string; hoverPreview?: boolean; motionStateAttribute?: string;
};
export function disclosureMode(settings: DisclosureSettings, width: number, breakpoints: Record<string, number>) {
  const range = Object.entries(breakpoints).sort((a, b) => a[1] - b[1]).filter(([, min]) => width >= min).at(-1)?.[0];
  return (range && settings.responsive?.[range]) || settings.mode || 'accordion';
}
export function disclosureItems(root: HTMLElement) {
  return Array.from(root.querySelectorAll<HTMLDetailsElement>('details[data-disclosure-item]'))
    .filter(item => item.closest('[data-disclosure-mode]') === root && !item.closest('[aria-hidden="true"]'));
}
export function disclosureAutoplay(settings: DisclosureSettings, state: {
  editor: boolean; mode: DisclosureMode; count: number; visible: boolean; reduced: boolean;
  hidden: boolean; held: boolean; focused: boolean; pinned: boolean; wide: boolean; paused: boolean;
}) {
  return Number.isFinite(settings.autoplay) && Number(settings.autoplay) > 0 && !state.editor &&
    state.mode !== 'static' && state.count > 1 && state.visible && !state.reduced && !state.hidden &&
    !state.held && !state.focused && !state.pinned && state.wide && !state.paused;
}

/** Shared native disclosure controller; authored markup and stored fields stay independent of playback. */
export function mountDisclosure(root: HTMLElement, settings: DisclosureSettings, breakpoints: Record<string, number>, editor = false) {
  const doc = root.ownerDocument, win = doc.defaultView!;
  const nav = doc.createElement('div'); nav.className = 'site-disclosure-tabs'; nav.setAttribute('role', 'tablist'); nav.setAttribute('aria-label', 'Sections'); root.prepend(nav);
  const items = () => disclosureItems(root);
  const animations = new Map<Element, Animation>(), intended = new Map<Element, boolean>();
  const reduced = win.matchMedia('(prefers-reduced-motion: reduce)');
  let mode: DisclosureMode = settings.mode || 'accordion', initialized = false;
  let visible = !win.IntersectionObserver, held = false, focused = false, pinned: HTMLDetailsElement | null = null, activeItem: HTMLDetailsElement | null = null;
  let timer = 0, progress: Animation | undefined, known: HTMLDetailsElement[] = [], titles: string[] = [];
  const playedAt = new WeakMap<HTMLDetailsElement, number>();
  const replay = (item: HTMLDetailsElement) => {
    if (editor) return;
    item.dispatchEvent(new win.CustomEvent('kit:disclosure-replay'));
    playedAt.set(item, Date.now());
  };
  const stop = () => {
    win.clearTimeout(timer); timer = 0; progress?.cancel(); progress = undefined;
    root.querySelectorAll<HTMLElement>('[data-disclosure-progress]').forEach(track => { if (track.closest('[data-disclosure-mode]') === root) track.hidden = true; });
    root.dataset.disclosurePlaying = 'false';
  };
  const playback = () => {
    stop();
    const rows = items(), threshold = settings.autoplayAbove ? breakpoints[settings.autoplayAbove] : 0;
    if (!disclosureAutoplay(settings, {
      editor, mode, count: rows.length, visible, reduced: reduced.matches, hidden: doc.hidden,
      held, focused, pinned: Boolean(pinned && rows.includes(pinned)), wide: !threshold || win.innerWidth >= threshold,
      paused: doc.documentElement.getAttribute(settings.motionStateAttribute || 'data-motion') === 'paused',
    })) return;
    let index = rows.findIndex(item => item.open);
    if (index < 0) { index = 0; rows[0].open = true; }
    const track = rows[index].querySelector<HTMLElement>('[data-disclosure-progress]');
    if (track) {
      track.hidden = false;
      progress = track.querySelector<HTMLElement>('[data-disclosure-progress-fill]')?.animate?.(
        [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }],
        { duration: settings.autoplay, easing: 'linear', fill: 'forwards' }
      );
    }
    root.dataset.disclosurePlaying = 'true';
    timer = win.setTimeout(() => select((index + 1) % rows.length), settings.autoplay);
  };
  const select = (index: number, focus = false, pin = false) => {
    const rows = items(); if (!rows[index]) return;
    animations.forEach(animation => animation.cancel()); animations.clear(); intended.clear();
    activeItem = rows[index];
    if (pin) pinned = rows[index];
    rows.forEach((item, i) => {
      item.open = i === index;
      const tab = nav.children[i] as HTMLButtonElement | undefined;
      tab?.setAttribute('aria-selected', String(i === index)); if (tab) tab.tabIndex = i === index ? 0 : -1;
    });
    replay(rows[index]);
    if (focus) (nav.children[index] as HTMLElement)?.focus();
    playback();
  };
  const animate = (item: HTMLDetailsElement, open: boolean) => {
    const panel = item.querySelector<HTMLElement>('[data-disclosure-content]'), previous = animations.get(item);
    if (previous && intended.get(item) === open) return;
    const from = item.getBoundingClientRect().height; previous?.cancel(); intended.set(item, open);
    if (!panel || !item.animate || reduced.matches || !settings.duration) { item.open = open; intended.delete(item); return; }
    const summary = item.querySelector('summary')!; item.open = true;
    const expanded = item.getBoundingClientRect().height;
    const border = parseFloat(win.getComputedStyle(item).borderTopWidth) + parseFloat(win.getComputedStyle(item).borderBottomWidth);
    const animation = item.animate([{ height: from + 'px', overflow: 'hidden' }, { height: (open ? expanded : summary.getBoundingClientRect().height + border) + 'px', overflow: 'hidden' }], { duration: settings.duration, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'both' });
    animations.set(item, animation);
    animation.onfinish = () => { if (animations.get(item) !== animation) return; item.open = open; animation.cancel(); animations.delete(item); intended.delete(item); };
  };
  const update = () => {
    const next = disclosureMode(settings, win.innerWidth, breakpoints), changed = !initialized || mode !== next; mode = next; initialized = true;
    root.dataset.disclosureMode = mode; nav.hidden = mode !== 'tabs';
    const rows = items();
    rows.forEach(item => {
      const summary = item.querySelector('summary');
      if (mode === 'tabs') { item.setAttribute('role', 'tabpanel'); item.setAttribute('aria-labelledby', item.id + '-tab'); }
      else { item.removeAttribute('role'); item.removeAttribute('aria-labelledby'); }
      if (mode === 'static') { item.open = true; summary?.setAttribute('aria-disabled', 'true'); }
      else summary?.removeAttribute('aria-disabled');
    });
    if (mode === 'tabs') select(Math.max(0, activeItem && rows.includes(activeItem) ? rows.indexOf(activeItem) : rows.findIndex(item => item.open)));
    else if (changed && mode !== 'static' && !settings.multiple) {
      const active = activeItem && rows.includes(activeItem) ? rows.indexOf(activeItem) : rows.findIndex(item => item.open);
      rows.forEach((item, index) => { item.open = index === (active < 0 && settings.firstOpen ? 0 : active); });
      playback();
    } else playback();
  };
  const setup = () => {
    const rows = items(), labels = rows.map(item => item.querySelector('summary')?.textContent?.trim() || '');
    if (initialized && rows.length === known.length && rows.every((row, i) => row === known[i] && labels[i] === titles[i])) return;
    known = rows; titles = labels;
    nav.replaceChildren(...rows.map((item, i) => {
      const button = doc.createElement('button'); button.type = 'button'; button.setAttribute('role', 'tab'); button.textContent = labels[i] || `Item ${i + 1}`;
      const id = root.id + '-' + i; item.id = id; button.id = id + '-tab'; button.setAttribute('aria-controls', id);
      button.onclick = () => select(i, false, Boolean(settings.autoplay));
      button.onkeydown = event => {
        const next = event.key === 'ArrowRight' ? (i + 1) % rows.length : event.key === 'ArrowLeft' ? (i + rows.length - 1) % rows.length : event.key === 'Home' ? 0 : event.key === 'End' ? rows.length - 1 : -1;
        if (next < 0) return; event.preventDefault(); select(next, true, Boolean(settings.autoplay));
      }; return button;
    }));
    rows.forEach(item => item.removeAttribute('name'));
    update();
  };
  const ownSummary = (target: EventTarget | null) => {
    const summary = (target as Element | null)?.closest?.('summary');
    return summary && items().includes(summary.parentElement as HTMLDetailsElement) ? summary : null;
  };
  const click = (event: MouseEvent) => {
    const target = event.target as Element, summary = ownSummary(target); if (!summary) return;
    const item = summary.parentElement as HTMLDetailsElement;
    if (editor && target.closest('[contenteditable=true]')) { event.preventDefault(); return; }
    if (target.closest('[contenteditable=true],input,textarea,a,button')) return;
    if (mode === 'static') { event.preventDefault(); replay(item); return; }
    if (mode === 'tabs') return;
    event.preventDefault();
    if (settings.autoplay) { select(items().indexOf(item), false, true); return; }
    const open = !(intended.get(item) ?? item.open);
    if (open && !settings.multiple) items().filter(row => row !== item && row.open).forEach(row => animate(row, false));
    animate(item, open); if (open) replay(item);
  };
  const enter = (event: PointerEvent) => { if (event.pointerType !== 'touch') { held = true; playback(); } };
  const preview = (event: PointerEvent) => {
    if (!settings.hoverPreview || editor || mode === 'static' || event.pointerType === 'touch') return;
    const summary = ownSummary(event.target), item = summary?.parentElement as HTMLDetailsElement | undefined;
    if (item && !item.open) select(items().indexOf(item));
    else if (item && Date.now() - (playedAt.get(item) ?? 0) > 4500) replay(item);
  };
  const leave = () => { held = false; const index = pinned ? items().indexOf(pinned) : -1; if (index >= 0) select(index); else playback(); };
  const focus = (event: FocusEvent) => { focused = true; const summary = ownSummary(event.target); if (settings.hoverPreview && !editor && mode !== 'static' && summary) select(items().indexOf(summary.parentElement as HTMLDetailsElement)); else playback(); };
  const blur = (event: FocusEvent) => { if (!root.contains(event.relatedTarget as Node | null)) { focused = false; const index = pinned ? items().indexOf(pinned) : -1; if (index >= 0) select(index); else playback(); } };
  const initial = items(); if (settings.firstOpen && initial[0]) { initial[0].open = true; activeItem = initial[0]; }
  setup();
  const observer = new win.MutationObserver(records => { if (records.some(record => !nav.contains(record.target))) setup(); });
  const slot = root.querySelector('[data-disclosure-items]'); if (slot) observer.observe(slot, { childList: true, subtree: true, characterData: true });
  const visibility = win.IntersectionObserver ? new win.IntersectionObserver(([entry]) => { const entering = !visible && entry.isIntersecting; visible = entry.isIntersecting; if (entering && mode !== 'static') items().filter(item => item.open).forEach(replay); playback(); }, { threshold: 0.1 }) : null;
  visibility?.observe(root);
  root.addEventListener('click', click); root.addEventListener('pointerenter', enter); root.addEventListener('pointerover', preview); root.addEventListener('pointerleave', leave);
  root.addEventListener('focusin', focus); root.addEventListener('focusout', blur);
  win.addEventListener('resize', update); reduced.addEventListener('change', playback); doc.addEventListener('visibilitychange', playback); doc.addEventListener('site:motion-change', playback);
  return () => {
    stop(); observer.disconnect(); visibility?.disconnect(); animations.forEach(animation => animation.cancel()); nav.remove();
    root.removeEventListener('click', click); root.removeEventListener('pointerenter', enter); root.removeEventListener('pointerover', preview); root.removeEventListener('pointerleave', leave);
    root.removeEventListener('focusin', focus); root.removeEventListener('focusout', blur);
    win.removeEventListener('resize', update); reduced.removeEventListener('change', playback); doc.removeEventListener('visibilitychange', playback); doc.removeEventListener('site:motion-change', playback);
    delete root.dataset.disclosurePlaying;
  };
}
const SettingsContext = createContext<DisclosureSettings>({});
export function DisclosureView({ children, className, settings, breakpoints, editor = false }: { children: ReactNode; className?: string; settings: DisclosureSettings; breakpoints: Record<string, number>; editor?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => ref.current ? mountDisclosure(ref.current, settings, breakpoints, editor) : undefined, [JSON.stringify(settings), JSON.stringify(breakpoints), editor]);
  return <SettingsContext.Provider value={settings}><div ref={ref} id={'disclosure-' + useStableId()} className={className} data-disclosure-editor={editor ? 'true' : undefined} data-disclosure-mode={settings.mode || 'accordion'} data-icon-position={settings.iconPosition || 'after'}><div data-disclosure-items>{children}</div></div></SettingsContext.Provider>;
}
function useStableId() { return useId().replace(/[^a-zA-Z0-9_-]/g, ''); }
export function AccordionItem({ children, ...classes }: Classes & { children: ReactNode }) {
  const settings = useContext(SettingsContext);
  return <details data-disclosure-item className={useClasses(classes)} open={settings.mode === 'static'}>{children}</details>;
}
export function AccordionTrigger({ children, ...classes }: Classes & { children: ReactNode }) {
  const settings = useContext(SettingsContext);
  return <summary className={useClasses(classes)}>{children}{settings.icon !== '' && <span data-disclosure-icon>{settings.icon ? <Icon icon={{ type: settings.icon }} /> : <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>}</span>}</summary>;
}
export function AccordionContent({ children, replay = false, ...classes }: Classes & { children: ReactNode; replay?: boolean }) {
  const ref = useRef<HTMLDivElement>(null), [version, setVersion] = useState(0);
  const className = useClasses(classes);
  useEffect(() => {
    const item = ref.current?.closest('details[data-disclosure-item]'); if (!item || !replay || item.closest('[data-disclosure-editor=true]')) return;
    const opened = () => { if (item.hasAttribute('open')) setVersion(value => value + 1); };
    item.addEventListener('kit:disclosure-replay', opened);
    const win = item.ownerDocument.defaultView!;
    let seen = false;
    const observer = win.IntersectionObserver ? new win.IntersectionObserver(([entry]) => {
      if (!seen && entry.isIntersecting && item.closest('[data-disclosure-mode]')?.getAttribute('data-disclosure-mode') === 'static') { seen = true; opened(); }
    }, { threshold: 0.1 }) : null;
    observer?.observe(item);
    return () => { observer?.disconnect(); item.removeEventListener('kit:disclosure-replay', opened); };
  }, [replay]);
  return <div ref={ref} data-disclosure-content className={className}><Fragment key={version}>{children}</Fragment></div>;
}
export function AccordionProgress({ fillClassName, ...classes }: Classes & { fillClassName?: string }) {
  return <div data-disclosure-progress aria-hidden="true" hidden className={useClasses(classes)}><span data-disclosure-progress-fill className={fillClassName} /></div>;
}
