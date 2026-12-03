'use client';
import { ModalContext, ModalPresentationContext } from '../../modules/modals/context';
import { BookingContext } from '../../components/buttons/implementation/booking';
import { modalFromUrl, modalUrl } from '../../modules/modals/links';
import { parseModal } from '../cms/contract.js';
import type { CmsSite, CmsModal } from '../cms/contract.js';
import { lazy, Suspense, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
const ModalDialog = lazy(() => import('./dialog.js'));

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
  const [selectedPlan, setSelectedPlan] = useState<string | undefined>();
  const [freshModal, setFreshModal] = useState<CmsModal | null>(null),
    [loading, setLoading] = useState(false),
    [unavailable, setUnavailable] = useState(false);
  const sequence = useRef(0);
  const modal =
    freshModal?.id === modalId
      ? freshModal
      : (site.modals ?? []).find((m) => m.id === modalId);
  const openModal = useCallback(
    async (id: number, plan?: string, writeUrl = true) => {
      if (!(site.modals ?? []).some((m) => m.id === id)) return;
      const request = ++sequence.current;
      setModalId(id);
      setSelectedPlan(plan);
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
            window.history.pushState({ siteModal: true, returnTo: previous, siteModalPlan: plan }, '', url);
          else window.history.replaceState({ ...window.history.state, siteModalPlan: plan }, '', url);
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
        <BookingContext.Provider value={plan => {
          const id = Number(site.bookingModalId);
          if ((site.modals ?? []).some(modal => modal.id === id)) void openModal(id, plan);
        }}>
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
              void openModal(match.modal.id, anchor.dataset.modalPlan || match.plan);
            }
          }}
        >
          {children}
        </div>
        </BookingContext.Provider>
        {modalId !== undefined && (
          <Suspense fallback={open ? <p role="status">Loading…</p> : null}>
            <ModalPresentationContext.Provider value={{ inModal: true, plan: selectedPlan }}>
              <ModalDialog open={open} onOpenChange={close} modal={modal}
                brand={site.meta?.title ?? ''} loading={loading} unavailable={unavailable} />
            </ModalPresentationContext.Provider>
          </Suspense>
        )}
      </ModalContext.Provider>
    </>
  );
}
