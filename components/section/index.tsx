'use client';
import { useContext } from 'react';
import { ContentContext } from '../../core/content/context.js';
import { SectionOutlineContext } from '../../core/content/outline-context.js';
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
  const scope = useFieldScope();
  const {edit:editor,blockName} = scope;
  const { innerBlocks = [] } = useContext(ContentContext);
  const anchor = useSectionAnchor();
  const visible = !when || editor || (Array.isArray(values[when]) ? values[when].length : values[when]);
  const enabled = Boolean(motion && !editor && visible);
  const ref = useMotion<HTMLElement>('', {enabled, animate:true, fallbackToRoot:true});
  if (!visible) return null;
  return (
    <SectionOutlineContext.Provider value={{ schema: scope.schema, data: values, blocks: innerBlocks }}>
    <section ref={ref} data-section-motion={enabled ? 'reveal' : undefined} id={anchor} className={className} data-site-section={blockName}>
      {children}
    </section>
    </SectionOutlineContext.Provider>
  );
}
