'use client';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '../../core/ui/dialog';
const ModalContent = lazy(() =>
  import('./content.js').then((module) => ({ default: module.ModalContent }))
);
import { ModalContext } from '../../modules/modals/context';
import { modalFromUrl, modalUrl } from '../../modules/modals/links';
import { parseModal } from '../cms/contract.js';
import type { CmsSite, CmsModal } from '../cms/contract.js';
import { lazy, Suspense, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
export default function ModalShell({
  site,
  children,
  initialModal,
}: {
  site: CmsSite;
  children: ReactNode;
  initialModal?: number;
}) {
  const [open, setOpen] = useState(Boolean(initialModal));
  const [modalId, setModalId] = useState<number | undefined>(initialModal);
  const [freshModal, setFreshModal] = useState<CmsModal | null>(null),
    [loading, setLoading] = useState(false),
    [unavailable, setUnavailable] = useState(false);
  const sequence = useRef(0);
  const modal =
    freshModal?.id === modalId
      ? freshModal
      : (site.modals ?? []).find((m) => m.id === modalId);
  const openModal = useCallback(
    async (id: number, _plan?: string, writeUrl = true) => {
      if (!(site.modals ?? []).some((m) => m.id === id)) return;
      const request = ++sequence.current;
      setModalId(id);
      setLoading(true);
      setUnavailable(false);
      setOpen(true);
      try {
        const response = await fetch((site.runtime?.modalEndpoint ?? '/api/modals/') + id, {
          cache: 'no-store',
        });
        if (!response.ok) throw new Error('Unavailable');
        const current = parseModal(await response.json());
        if (sequence.current !== request) return;
        setFreshModal(current);
        if (writeUrl) {
          const url = modalUrl(current);
          const previous = window.location.pathname + window.location.search + window.location.hash;
          if (previous !== url)
            window.history.pushState({ siteModal: true, returnTo: previous }, '', url);
        }
      } catch {
        if (sequence.current === request) setUnavailable(true);
      } finally {
        if (sequence.current === request) setLoading(false);
      }
    },
    [site.modals]
  );
  useEffect(() => {
    const sync = () => {
      const match = modalFromUrl(window.location.href, site.modals);
      if (match)
        void openModal(match.modal.id, window.history.state?.siteModalPlan ?? match.plan, false);
      else if (!initialModal) {
        sequence.current++;
        setOpen(false);
      }
    };
    sync();
    window.addEventListener('popstate', sync);
    window.addEventListener('hashchange', sync);
    return () => {
      window.removeEventListener('popstate', sync);
      window.removeEventListener('hashchange', sync);
    };
  }, [site.modals, initialModal, openModal]);
  const close = (next: boolean) => {
    setOpen(next);
    if (!next) {
      sequence.current++;
      if (window.location.hash.startsWith('#modal-')) {
        if (window.history.state?.siteModal) window.history.back();
        else
          window.history.replaceState(null, '', window.location.pathname + window.location.search);
      }
    }
  };
  return (
    <>
      <ModalContext.Provider value={openModal}>
        <div
          onClickCapture={(event) => {
            const anchor = (event.target as HTMLElement).closest('a');
            if (
              !anchor ||
              event.defaultPrevented ||
              event.ctrlKey ||
              event.metaKey ||
              event.shiftKey ||
              anchor.target === '_blank'
            )
              return;
            const href = anchor.getAttribute('href') ?? '';
            if (!href.startsWith('/') && !href.startsWith('#')) return;
            const match = modalFromUrl(href, site.modals);
            if (match) {
              event.preventDefault();
              void openModal(match.modal.id, match.plan);
            }
          }}
        >
          {children}
        </div>
        <Dialog open={open} onOpenChange={close}>
          <DialogContent className="max-h-[92dvh] w-[calc(100%-2.4rem)] max-w-2xl overflow-y-auto [scrollbar-gutter:stable] p-5 for-mobile:p-8">
            <DialogTitle>{modal?.title || 'Dialog'}</DialogTitle>
            <DialogDescription>
              {site.meta?.title ?? ''}
            </DialogDescription>
            {loading ? (
              <p role="status" className="py-8">
                Loading…
              </p>
            ) : unavailable ? (
              <p role="alert" className="py-8">
                This modal is unavailable. Please try again.
              </p>
            ) : modal ? (
              <Suspense
                fallback={
                  <p role="status" className="py-8">
                    Loading…
                  </p>
                }
              >
                <ModalContent key={`${modal.id}-${open}`} blocks={modal.blocks ?? []} />
              </Suspense>
            ) : (
              <p role="alert">The requested modal is not configured.</p>
            )}
          </DialogContent>
        </Dialog>
      </ModalContext.Provider>
    </>
  );
}
