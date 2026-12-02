export type MotionOptions = { animate?: boolean; fallbackToRoot?: boolean };

/** Progressive, one-time reveal. No hidden SSR state and no animation of already visible content. */
export function mountSectionMotion(root: HTMLElement, {animate = true, fallbackToRoot = true}: MotionOptions = {}) {
  const win = root.ownerDocument.defaultView;
  if (!win?.IntersectionObserver) return () => {};
  const preference = win.matchMedia('(prefers-reduced-motion: reduce)');
  const shown = new WeakSet<HTMLElement>();
  const pending = new Set<HTMLElement>();
  const animations = new Map<HTMLElement, Set<Animation>>();
  let observer: IntersectionObserver | undefined;
  const cancel = (node: HTMLElement) => {
    animations.get(node)?.forEach(animation => animation.cancel());
    animations.delete(node);
    pending.delete(node);
    observer?.unobserve(node);
  };
  const visible = (node: HTMLElement) => {
    shown.add(node);
    node.classList.add('is-visible');
    pending.delete(node);
    observer?.unobserve(node);
  };
  const reveal = (node: HTMLElement) => {
    visible(node);
    animations.get(node)?.forEach(animation => animation.play());
  };
  const collect = () => {
    const selector = animate ? '[data-motion]' : '[data-motion], main > section, main article > section, main article > figure';
    const nodes = Array.from(root.querySelectorAll<HTMLElement>(selector)).filter(node => {
      const section = node.closest('[data-section-motion]');
      return !animate || !section || section === root;
    });
    if (nodes.length || !fallbackToRoot) return nodes;
    // A section built from independent columns reveals each column at its own viewport entry.
    // Keep nested layouts in one group, and never animate both a column and its descendants.
    const columns = Array.from(root.querySelectorAll<HTMLElement>('.site-flow-column')).filter(node => {
      const section = node.closest('[data-section-motion]');
      const parent = node.parentElement?.closest('.site-flow-column');
      return (!section || section === root) && (!parent || !root.contains(parent));
    });
    return columns.length ? columns : [root];
  };
  const sync = () => {
    const targets = new Set(collect());
    for (const node of new Set([...pending, ...animations.keys()])) if (!targets.has(node)) cancel(node);
    for (const node of targets) {
      if (shown.has(node) || node.classList.contains('is-visible')) continue;
      if (preference.matches || node.getBoundingClientRect().top < win.innerHeight || (animate && typeof node.animate !== 'function')) {
        cancel(node); visible(node); continue;
      }
      if (pending.has(node)) continue;
      if (!node.hasAttribute('data-motion') && !animate) node.setAttribute('data-motion', '');
      if (animate) {
        const style = win.getComputedStyle(node);
        const delay = Math.max(0, Math.min(1000, parseFloat(node.getAttribute('data-motion-delay') ?? style.getPropertyValue('--site-motion-delay')) || 0));
        const effects = new Set([
          node.animate([{transform:'translateY(32px)'},{transform:'translateY(0)'}], {duration:1000,delay,easing:'cubic-bezier(.2,.7,.2,1)',fill:'both',composite:'add'}),
          node.animate([{opacity:0},{opacity:style.opacity}], {duration:850,delay,easing:'ease',fill:'both'}),
        ]);
        animations.set(node, effects);
        effects.forEach(animation => {
          animation.pause(); animation.currentTime = 0;
          animation.onfinish = () => {
            animation.cancel(); effects.delete(animation);
            if (!effects.size) animations.delete(node);
          };
        });
      }
      pending.add(node);
      observer?.observe(node);
    }
  };
  const configure = () => {
    observer?.disconnect();
    for (const node of new Set([...pending, ...animations.keys()])) cancel(node);
    root.classList.remove('motion-enabled');
    if (!preference.matches) observer = new win.IntersectionObserver(entries => {
      for (const entry of entries) if (entry.isIntersecting) reveal(entry.target as HTMLElement);
    }, {threshold: .08, rootMargin:'0px 0px -32px 0px'});
    else observer = undefined;
    sync();
    if (!preference.matches) root.classList.add('motion-enabled');
  };
  // Collection layout motion takes over visible cards only, so scroll entrances
  // cannot keep an existing card transparent or replay on a filter/sort update.
  const layoutReveal = (event: Event) => {
    const card = event.target as HTMLElement | null;
    if (!card) return;
    for (const node of collect()) if (node === card || card.contains(node)) {
      cancel(node); visible(node);
    }
  };
  root.addEventListener('site:layout-reveal', layoutReveal);
  configure();
  const mutation = new win.MutationObserver(sync);
  mutation.observe(root, {subtree:true, childList:true});
  preference.addEventListener('change', configure);
  return () => {
    mutation.disconnect(); observer?.disconnect();
    root.removeEventListener('site:layout-reveal', layoutReveal);
    preference.removeEventListener('change', configure);
    for (const node of new Set([...pending, ...animations.keys()])) cancel(node);
    root.classList.remove('motion-enabled');
  };
}
