'use client';
import { NativeAreaContent } from '../../core/content/areas/render';
import { BlockList } from './block-list.js';
import { ContentContext } from '../../core/content/context';
import type { ContentRendererProps } from '../../core/fields/render';
import type { ContentBlock } from '../../core/content/context';
import { buttonLayoutStyle } from '../../components/buttons/implementation/data';
import { ContentButton } from '../../components/buttons/implementation/content';
import { htmlNodes } from './html.js';
import { Fragment, useContext } from 'react';

/** Select shared child-block components; section layout stays in component.tsx. */
export function NativeContent({ blocks = [], options }: ContentRendererProps) {
  const context = useContext(ContentContext);
  return (
    <>
      {blocks.map((block, index) => {
        const a = block.attrs;
        if (block.name === 'core/buttons')
          return <ContentButtons key={index} block={block} fixedLayout={options?.fixedLayout} />;
        if (block.name === 'core/button')
          return <ContentButton key={index} attributes={a} fixedLayout={options?.fixedLayout} />;
        if (block.name === 'core/group')
          return (
            <div key={index} className={a.className ?? block.wrapper?.class}>
              <NativeContent blocks={block.innerBlocks ?? []} options={options} />
            </div>
          );
        if (['core/paragraph', 'core/heading'].includes(block.name))
          return (
            <Fragment key={index}>
              {htmlNodes(
                block.html ??
                  (block.name === 'core/heading'
                    ? `<h${a.level ?? 2}>${a.content ?? ''}</h${a.level ?? 2}>`
                    : `<p>${a.content ?? ''}</p>`),
                'site-native-block'
              )}
            </Fragment>
          );
        if (block.name.startsWith('core/'))
          return <NativeAreaContent key={index} blocks={[block]} />;
        return <BlockList key={index} blocks={[block]} site={context.site} record={context.record} />;
      })}
    </>
  );
}
export function ContentButtons({
  block,
  className,
  fixedLayout = false,
}: {
  block: ContentBlock;
  className?: string;
  fixedLayout?: boolean;
}) {
  const layout = block.attrs.layout ?? {};
  const style = buttonLayoutStyle(layout);
  return (
    <div
      className={
        className ??
        [
          ...new Set([
            'site-actions',
            ...(block.attrs.className ?? '').split(/\s+/).filter(Boolean),
          ]),
        ].join(' ')
      }
      style={style}
    >
      {(block.innerBlocks ?? [])
        .filter((child) => child.name === 'core/button')
        .map((child, index) => (
          <ContentButton key={index} attributes={child.attrs} fixedLayout={fixedLayout} />
        ))}
    </div>
  );
}
