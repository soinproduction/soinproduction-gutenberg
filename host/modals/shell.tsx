'use client';
import { lazy, Suspense, type ReactNode } from 'react';
import { ContentProvider } from '../../core/content/context';
import { BlockList } from '../rendering/block-list.js';
import type { CmsSite, CmsRecord } from '../cms/contract.js';

const ModalShell = lazy(() => import('./modal-shell.js'));

/** Pages without modals do not load the modal runtime or install its event listeners. */
export function SiteShell({ site, record, children, initialModal, chrome = true }: {
  site: CmsSite; record?: CmsRecord; children: ReactNode; initialModal?: number; chrome?: boolean;
}) {
  const content = <>
    {chrome && <BlockList blocks={site.header} site={site} record={record} />}
    <main>{children}</main>
    {chrome && <BlockList blocks={site.footer} site={site} record={record} />}
  </>;
  return <ContentProvider site={site} record={record}>
    {site.modals.length || initialModal
      ? <Suspense fallback={<div>{content}</div>}><ModalShell site={site} initialModal={initialModal}>{content}</ModalShell></Suspense>
      : <div>{content}</div>}
  </ContentProvider>;
}
