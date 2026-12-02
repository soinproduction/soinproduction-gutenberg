import { appearanceColor } from '../fields/appearance.js';
import { InlineIcon } from '../icons/inline.js';
import { isInlineIcon } from '../icons/library.js';
import { safeUrl } from '../fields/records.js';
import { DomUtils, parseDocument } from 'htmlparser2';
import type { ReactNode } from 'react';
export function richText(value: unknown, { links = true }: { links?: boolean } = {}): ReactNode {
  const visit = (node: any, index: number): ReactNode => {
    if (node.type === 'text') return node.data;
    if (isInlineIcon(node)) return <InlineIcon key={index} icon={node.attribs['data-icon']} color={node.attribs['data-icon-color']} />;
    if (node.type !== 'tag' || ['script', 'style', 'iframe', 'object', 'embed'].includes(node.name))
      return null;
    const children = node.children.map(visit);
    if (['b', 'strong'].includes(node.name)) return <strong key={index}>{children}</strong>;
    if (['i', 'em'].includes(node.name)) return <em key={index}>{children}</em>;
    if (['s', 'del'].includes(node.name)) return <s key={index}>{children}</s>;
    if (node.name === 'mark' && (node.attribs?.class ?? '').split(/\s+/).includes('site-accent'))
      return (
        <mark key={index} className="site-accent">
          {children}
        </mark>
      );
    if (['span', 'mark'].includes(node.name)) {
      const classes = (node.attribs?.class ?? '').split(/\s+/);
      const preset = classes.find((c: string) => c !== 'has-inline-color' && /^has-[a-z0-9-]+-color$/.test(c));
      const rawColor = node.attribs?.style?.match(/(?:^|;)\s*color\s*:\s*([^;]+)/i)?.[1]?.trim();
      const color = appearanceColor(preset ? preset.slice(4, -6) : rawColor);
      const rawBackground = node.attribs?.style?.match(/(?:^|;)\s*background-color\s*:\s*([^;]+)/i)?.[1]?.trim();
      const backgroundColor = appearanceColor(rawBackground);
      if (node.name === 'mark') return <mark key={index} style={{ color, backgroundColor: backgroundColor ?? 'transparent' }}>{children}</mark>;
      if (color) return <span key={index} style={{ color }}>{children}</span>;
    }
    if (node.name === 'br') return <br key={index} />;
    if (links && node.name === 'a') {
      const href = safeUrl(node.attribs?.href);
      return href ? (
        <a key={index} href={href}>
          {children}
        </a>
      ) : (
        <span key={index}>{children}</span>
      );
    }
    return <span key={index}>{children}</span>;
  };
  return parseDocument(String(value ?? '')).children.map(visit);
}

export function richNodes(value: unknown): ReactNode {
  return richText(value, { links: false });
}

export function plainText(value: unknown) {
  return DomUtils.textContent(parseDocument(String(value ?? ''))).replace(/[\r\n]+/g, ' ');
}
