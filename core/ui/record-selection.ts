/** Optional selection/playback for plain card markup inside Records. */
export type RecordSelectionSettings = {
  selectable: boolean | string;
  autoplay?: number;
  hoverPreview?: boolean;
  motionStateAttribute?: string;
};
export function mountRecordSelection(root: HTMLElement, settings: RecordSelectionSettings, breakpoints: Record<string, number>, editor = false) {
  const doc = root.ownerDocument, win = doc.defaultView!, reduced = win.matchMedia('(prefers-reduced-motion: reduce)');
  const items = () => Array.from(root.querySelectorAll<HTMLElement>('[data-record-item]'))
    .filter(item => item.closest('[data-records-selectable]') === root && !item.closest('[aria-hidden="true"]'));
  let rows: HTMLElement[] = [], active: HTMLElement | undefined, pinned: HTMLElement | undefined;
  let visible = !win.IntersectionObserver, held = false, focused = false, timer = 0, progress: Animation | undefined;
  const playedAt = new WeakMap<HTMLElement, number>(), seen = new WeakSet<HTMLElement>();
  const single = () => typeof settings.selectable !== 'string' || win.innerWidth >= (breakpoints[settings.selectable] ?? 0);
  const replay = (item: HTMLElement) => {
    if (editor) return;
    item.dispatchEvent(new win.CustomEvent('kit:record-replay'));
    playedAt.set(item, Date.now());
  };
  const stop = () => {
    win.clearTimeout(timer); timer = 0; progress?.cancel(); progress = undefined;
    rows.forEach(item => { const track = item.querySelector<HTMLElement>('[data-record-progress]'); if (track) track.hidden = true; });
    root.dataset.recordsPlaying = 'false';
  };
  const playback = () => {
    stop();
    if (!single() || editor || rows.length < 2 || !visible || held || focused || pinned || reduced.matches || doc.hidden ||
      !Number.isFinite(settings.autoplay) || Number(settings.autoplay) <= 0 ||
      doc.documentElement.getAttribute(settings.motionStateAttribute || 'data-motion') === 'paused') return;
    const track = active?.querySelector<HTMLElement>('[data-record-progress]');
    if (track) {
      track.hidden = false;
      progress = track.querySelector<HTMLElement>('[data-record-progress-fill]')?.animate?.(
        [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }],
        { duration: settings.autoplay, easing: 'linear', fill: 'forwards' }
      );
    }
    root.dataset.recordsPlaying = 'true';
    timer = win.setTimeout(() => select(rows[(rows.indexOf(active!) + 1) % rows.length]), settings.autoplay);
  };
  const update = () => {
    const selected = single(); root.dataset.recordsMode = selected ? 'selectable' : 'static';
    rows.forEach((item, index) => {
      const current = item === active;
      if (current) item.setAttribute('data-active', ''); else item.removeAttribute('data-active');
      const trigger = item.querySelector<HTMLElement>('[data-record-trigger]'), content = item.querySelector<HTMLElement>('[data-record-content]');
      if (trigger) {
        trigger.setAttribute('aria-expanded', String(!selected || current));
        if (!selected) trigger.setAttribute('aria-disabled', 'true'); else trigger.removeAttribute('aria-disabled');
        if (content) { content.id = `${root.id}-content-${index}`; trigger.setAttribute('aria-controls', content.id); }
      }
      if (content) content.hidden = selected && !current;
    });
    playback();
  };
  const select = (item: HTMLElement | undefined, pin = false) => {
    if (!item || !rows.includes(item)) return;
    active = item; if (pin) pinned = item;
    update(); replay(item);
  };
  const ownTrigger = (target: EventTarget | null) => {
    const trigger = (target as Element | null)?.closest('[data-record-trigger]');
    const item = trigger?.closest<HTMLElement>('[data-record-item]');
    return item && rows.includes(item) ? item : undefined;
  };
  const click = (event: MouseEvent) => {
    const target = event.target as Element, item = ownTrigger(target);
    if (!item || target.closest('[contenteditable=true],input,textarea,a')) return;
    if (single()) select(item, true); else replay(item);
  };
  const enter = (event: PointerEvent) => { if (event.pointerType !== 'touch') { held = true; playback(); } };
  const preview = (event: PointerEvent) => {
    if (!settings.hoverPreview || editor || !single() || event.pointerType === 'touch') return;
    const item = ownTrigger(event.target);
    if (item && item !== active) select(item);
    else if (item && Date.now() - (playedAt.get(item) ?? 0) > 4500) replay(item);
  };
  const leave = () => { held = false; if (pinned) select(pinned); else playback(); };
  const focus = (event: FocusEvent) => {
    focused = true;
    const item = ownTrigger(event.target);
    if (item && settings.hoverPreview && !editor && single() && item !== active) select(item);
    else playback();
  };
  const blur = (event: FocusEvent) => { if (!root.contains(event.relatedTarget as Node | null)) { focused = false; playback(); } };
  const cardVisibility = win.IntersectionObserver ? new win.IntersectionObserver(entries => {
    if (single()) return;
    entries.forEach(entry => { if (entry.isIntersecting && !seen.has(entry.target as HTMLElement)) { seen.add(entry.target as HTMLElement); replay(entry.target as HTMLElement); } });
  }, { threshold: 0.1 }) : null;
  const setup = () => {
    const next = items(); if (next.length === rows.length && next.every((row, index) => row === rows[index])) return;
    rows = next;
    if (!active || !rows.includes(active)) active = rows[0];
    if (pinned && !rows.includes(pinned)) pinned = undefined;
    cardVisibility?.disconnect(); rows.forEach(row => cardVisibility?.observe(row)); update();
  };
  setup();
  const observer = new win.MutationObserver(setup); observer.observe(root, { childList: true, subtree: true });
  const visibility = win.IntersectionObserver ? new win.IntersectionObserver(([entry]) => {
    const entering = !visible && entry.isIntersecting; visible = entry.isIntersecting;
    if (entering && single() && active) replay(active); playback();
  }, { threshold: 0.1 }) : null;
  visibility?.observe(root);
  root.addEventListener('click', click); root.addEventListener('pointerenter', enter); root.addEventListener('pointerover', preview); root.addEventListener('pointerleave', leave);
  root.addEventListener('focusin', focus); root.addEventListener('focusout', blur);
  win.addEventListener('resize', update); reduced.addEventListener('change', playback); doc.addEventListener('visibilitychange', playback); doc.addEventListener('site:motion-change', playback);
  return () => {
    stop(); observer.disconnect(); visibility?.disconnect(); cardVisibility?.disconnect();
    root.removeEventListener('click', click); root.removeEventListener('pointerenter', enter); root.removeEventListener('pointerover', preview); root.removeEventListener('pointerleave', leave);
    root.removeEventListener('focusin', focus); root.removeEventListener('focusout', blur);
    win.removeEventListener('resize', update); reduced.removeEventListener('change', playback); doc.removeEventListener('visibilitychange', playback); doc.removeEventListener('site:motion-change', playback);
    rows.forEach(item => { item.removeAttribute('data-active'); const content = item.querySelector<HTMLElement>('[data-record-content]'); if (content) content.hidden = false; });
    delete root.dataset.recordsPlaying; delete root.dataset.recordsMode;
  };
}
