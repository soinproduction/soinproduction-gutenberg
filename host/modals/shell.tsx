'use client';
import type { ReactNode } from 'react';
import { ContentProvider } from '../../core/content/context';
import { BlockList } from '../rendering/block-list.js';
import type { CmsSite, CmsRecord } from '../cms/contract.js';

import ModalShell from './modal-shell.js';

/** Keep page DOM stable; only the modal dialog UI loads asynchronously. */
export function SiteShell({ site, record, children, initialModal, chrome = true }: {
  site: CmsSite; record?: CmsRecord; children: ReactNode; initialModal?: number; chrome?: boolean;
}) {
  const content = <>
    {chrome && <BlockList blocks={site.header} site={site} record={record} />}
    <main id="main-content" tabIndex={-1}>{children}</main>
    {chrome && <BlockList blocks={site.footer} site={site} record={record} />}
  </>;
  return <ContentProvider site={site} record={record}>
    {site.modals.length || initialModal
      ? <ModalShell site={site} initialModal={initialModal}>{content}</ModalShell>
      : <div>{content}</div>}
  </ContentProvider>;
}
