'use client';
import { getModules } from '../../generated/registry.js';
import { ContentProvider, useRecord, type ContentBlock } from '../../core/content/context';
import { SectionActions } from '../../components/buttons/implementation/actions';
import { mediaValues } from '../media/resolve.js';
import { htmlNodes } from './html.js';
import { Fragment } from 'react';
import sectionStyles from '../../generated/section-styles.json';
import type { CmsSite, CmsRecord } from '../cms/contract.js';
export function BlockList({
  blocks,
  site,
  record: suppliedRecord,
}: {
  blocks: ContentBlock[];
  site: CmsSite;
  record?: CmsRecord | Record<string, unknown>;
}) {
  const inheritedRecord = useRecord();
  const record = suppliedRecord ?? inheritedRecord;
  return (
    <>
      {blocks.map((block, index) => {
        const module = getModules().find((m) => m.name === block.name);
        if (module) {
          const View = module.View;
          const style = (sectionStyles.sections as Record<string, { href: string; file: string }>)[
            block.name
          ];
          const styleHref =
            style &&
            (site.runtime?.sectionStyleBase
              ? site.runtime.sectionStyleBase + style.file
              : style.href);
          const data = mediaValues(block.attrs.data ?? {}, site.media);
          return (
            <ContentProvider
              key={index}
              data={data}
              site={site}
              record={record}
              innerBlocks={block.innerBlocks}
            >
              {styleHref && <link rel="stylesheet" href={styleHref} precedence="site-sections" />}
              <View data={data} blocks={block.innerBlocks ?? []} site={site} record={record} />
            </ContentProvider>
          );
        }
        if (block.name === 'core/button')
          return (
            <ContentProvider
              key={index}
              site={site}
              innerBlocks={[{ name: 'core/buttons', attrs: {}, innerBlocks: [block] }]}
            >
              <SectionActions defaults={[]} />
            </ContentProvider>
          );
        if (block.name === 'core/buttons')
          return (
            <ContentProvider key={index} site={site} innerBlocks={[block]}>
              <SectionActions defaults={[]} />
            </ContentProvider>
          );
        if (!block.name.startsWith('core/')) return null;
        if (['core/group', 'core/columns', 'core/column'].includes(block.name)) {
          const style = Object.fromEntries(
            String(block.wrapper?.style ?? '')
              .split(';')
              .filter((r) => r.includes(':'))
              .map((rule) => {
                const at = rule.indexOf(':');
                const key = rule.slice(0, at).trim();
                return [
                  key.startsWith('--') ? key : key.replace(/-([a-z])/g, (_, c) => c.toUpperCase()),
                  rule.slice(at + 1).trim(),
                ];
              })
          );
          const layout = block.attrs.layout ?? {};
          if (layout.type === 'flex')
            Object.assign(style, {
              justifyContent: (
                {
                  left: 'flex-start',
                  right: 'flex-end',
                  center: 'center',
                  'space-between': 'space-between',
                } as any
              )[layout.justifyContent],
              flexWrap: layout.flexWrap ?? 'wrap',
              alignItems: 'center',
            });
          const inner = <BlockList blocks={block.innerBlocks ?? []} site={site} record={record} />;
          return (
            <div
              key={index}
              style={style}
              className={[
                block.wrapper?.class ?? '',
                block.name === 'core/columns'
                  ? 'flex flex-col gap-6 for-small-tablet:flex-row'
                  : '',
                block.name === 'core/column' ? 'flex-1 min-w-0' : '',
                block.attrs.layout?.type === 'flex' ? 'flex gap-4' : '',
                block.attrs.layout?.orientation === 'vertical' ? 'flex-col' : '',
              ].join(' ')}
            >
              {layout.type === 'constrained' && layout.contentSize ? (
                <div style={{ maxWidth: layout.contentSize, marginInline: 'auto' }}>{inner}</div>
              ) : (
                inner
              )}
            </div>
          );
        }
        return <Fragment key={index}>{htmlNodes(block.html ?? '', 'site-native-block')}</Fragment>;
      })}
    </>
  );
}
