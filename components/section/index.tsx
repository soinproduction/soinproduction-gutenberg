'use client';
import { useValues } from '../../core/fields/render.js';
import { useFieldScope } from '../../core/fields/render.js';
import { useSectionAnchor } from '../../core/modules/section.js';
import { useMotion } from '../../hooks/use-motion.js';
import type { ReactNode } from 'react';
import { Classes } from '../../shared/index.js';
import { useClasses } from '../../shared/index.js';

/** Root of every section: connects the anchor from "Section settings". */
export function Section({ when, motion = false, children, ...classes }: Classes & { when?: string; motion?: boolean; children: ReactNode }) {
  const className = useClasses(classes);
  const values = useValues();
  const {edit:editor,blockName} = useFieldScope();
  const anchor = useSectionAnchor();
  const visible = !when || editor || (Array.isArray(values[when]) ? values[when].length : values[when]);
  const enabled = Boolean(motion && !editor && visible);
  const ref = useMotion<HTMLElement>('', {enabled, animate:true, fallbackToRoot:true});
  if (!visible) return null;
  return (
    <section ref={ref} data-section-motion={enabled ? 'reveal' : undefined} id={anchor} className={className} data-site-section={blockName}>
      {children}
    </section>
  );
}
