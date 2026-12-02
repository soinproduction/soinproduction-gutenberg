'use client';
import { ContentProvider, useSite } from '../../core/content/context';
import { SectionActions } from '../../components/buttons/implementation/actions';
import { BlockList } from '../rendering/block-list.js';
export function ModalContent({ blocks, nested = false }: { blocks: any[]; nested?: boolean }) {
  const site = useSite();
  const content = blocks.map((block, index) => {
    if (block.name.startsWith('site/'))
      return <BlockList key={index} blocks={[block]} site={site} />;
    if (block.name === 'core/buttons') return <ModalActions key={index} block={block} />;
    if (['core/group', 'core/columns', 'core/column'].includes(block.name)) {
      const style = Object.fromEntries(
        String(block.wrapper?.style ?? '')
          .split(';')
          .filter(Boolean)
          .map((rule) => {
            const at = rule.indexOf(':');
            const key = rule.slice(0, at).trim();
            return [
              key.startsWith('--') ? key : key.replace(/-([a-z])/g, (_, c) => c.toUpperCase()),
              rule.slice(at + 1).trim(),
            ];
          })
      );
      const layout = block.attrs?.layout;
      const flex = block.name === 'core/columns' || layout?.type === 'flex';
      return (
        <div
          key={index}
          style={style}
          className={[
            block.wrapper?.class ?? '',
            flex ? 'flex flex-col gap-6 for-mobile:flex-row' : '',
            block.name === 'core/column' ? 'flex-1 min-w-0' : '',
            layout?.orientation === 'vertical' ? 'for-mobile:flex-col' : '',
          ].join(' ')}
        >
          <ModalContent blocks={block.innerBlocks ?? []} nested />
        </div>
      );
    }
    return <div key={index} dangerouslySetInnerHTML={{ __html: block.html ?? '' }} />;
  });
  return nested ? <>{content}</> : <div className="site-modal-content">{content}</div>;
}
function ModalActions({ block }: any) {
  const site = useSite();
  return (
    <ContentProvider site={site} innerBlocks={[block]}>
      <SectionActions defaults={[]} />
    </ContentProvider>
  );
}
