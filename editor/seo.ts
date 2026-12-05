import { useEffect } from 'react';
declare const wp: any;
/** Feed Rank Math the rendered page, including schema fields, without editor chrome/site parts. */
export function registerSeoAnalysis(useSiteData: () => any) {
  wp.plugins.registerPlugin('site-rank-math-analysis', {
    render: () => {
      const site = useSiteData();
      useEffect(() => {
        if (!site) return;
        const timer = setTimeout(() => (window as any).rankMathEditor?.refresh?.('content'), 250);
        return () => clearTimeout(timer);
      }, [site]);
      return null;
    },
  });
  wp.hooks.addFilter(
    'rank_math_content',
    'site/rendered-content',
    (fallback: string) => {
      const docs = [
        ...Array.from(document.querySelectorAll('iframe')).flatMap((frame) => {
          try {
            return frame.contentDocument ? [frame.contentDocument] : [];
          } catch {
            return [];
          }
        }),
        document,
      ];
      const root = docs.map((doc) => doc.querySelector('.is-root-container')).find(Boolean);
      if (!root) return fallback;
      const clone = root.cloneNode(true) as HTMLElement;
      clone
        .querySelectorAll(
          '.site-editor-ui,.site-inline-tools,.site-inline-add,.site-background-tools,.block-editor-inserter,.components-button,.block-editor-block-list__block-selection-button,.block-list-appender,[role=toolbar],a[href*="/wp-admin/"],script,style,template'
        )
        .forEach((node) => node.remove());
      // Normalize a real authored TOC to the signature understood by Rank Math.
      // Only linked sections that exist in this same document qualify.
      clone.querySelectorAll<HTMLElement>('[data-site-toc]').forEach((toc) => {
        const targets = new Set(Array.from(toc.querySelectorAll<HTMLAnchorElement>('a[href^="#"]'))
          .map((link) => {
            const fragment = link.getAttribute('href')!.slice(1);
            try { return decodeURIComponent(fragment); } catch { return fragment; }
          })
          .filter((id) => id && Array.from(clone.querySelectorAll('[id]')).some((node) => node.id === id)));
        if (targets.size >= 2) toc.classList.add('wp-block-rank-math-toc-block');
      });
      return clone.innerHTML;
    },
    20
  );
  if (typeof wp.data.subscribe !== 'function') return;
  let previous: any, timer: ReturnType<typeof setTimeout>;
  wp.data.subscribe(() => {
    const blocks = wp.data.select('core/block-editor')?.getBlocks();
    if (blocks === previous) return;
    previous = blocks;
    clearTimeout(timer);
    timer = setTimeout(() => {
      (window as any).rankMathEditor?.refresh?.('content');
    }, 750);
  });
}
