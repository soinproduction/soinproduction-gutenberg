'use client';
import { lazy, Suspense } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '../../core/ui/dialog';
import type { CmsModalSummary } from '../cms/contract.js';

const ModalContent = lazy(() => import('./content.js').then(module => ({default: module.ModalContent})));

/** Heavy dialog/content code never wraps or replaces the visible page. */
export default function ModalDialog({open, onOpenChange, modal, brand, loading, unavailable}: {
  open: boolean; onOpenChange: (open: boolean) => void; modal?: CmsModalSummary | null;
  brand: string; loading: boolean; unavailable: boolean;
}) {
  return <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent className="max-h-[92dvh] w-[calc(100%-2.4rem)] max-w-2xl has-[.site-booking]:max-w-5xl has-[.site-booking-widget-skeleton]:max-w-5xl overflow-y-auto [scrollbar-gutter:stable] p-5 for-mobile:p-8">
      <DialogTitle>{modal?.title || 'Dialog'}</DialogTitle>
      <DialogDescription>{brand}</DialogDescription>
      {loading ? <p role="status" className="py-8">Loading…</p>
        : unavailable ? <p role="alert" className="py-8">This modal is unavailable. Please try again.</p>
        : modal ? <Suspense fallback={<p role="status" className="py-8">Loading…</p>}>
          <ModalContent key={`${modal.id}-${open}`} blocks={modal.blocks ?? []} />
        </Suspense> : <p role="alert">The requested modal is not configured.</p>}
    </DialogContent>
  </Dialog>;
}
