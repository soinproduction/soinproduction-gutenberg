'use client';
import { useIsEditor, useSite } from '../../../../core/content/context.js';
import { BookingWidget } from '../../frontend/widget.js';
import type { BookingVariant } from '../../frontend/types.js';
import { useContext, useEffect, useState } from 'react';
import { ModalPresentationContext } from '../../../modals/context.js';

export function Component({ initialPlan, variant }: { initialPlan?: string; variant?: BookingVariant } = {}) {
  const editor = useIsEditor();
  const site=useSite();
  const presentation = useContext(ModalPresentationContext);
  const [queryPlan, setQueryPlan] = useState<string | undefined>();
  useEffect(() => { setQueryPlan(new URL(window.location.href).searchParams.get('plan') ?? undefined); }, []);
  const selectedPlan = initialPlan ?? presentation.plan ?? queryPlan;
  const layout = variant ?? (presentation.inModal ? 'modal' : 'inline');
  if (!editor) return <BookingWidget endpoint={site.runtime?.bookingEndpoint} initialPlan={selectedPlan} variant={layout} />;
  // wp-admin has no Next proxy, so the editor preview reads the same public REST routes.
  const root = (window as any).wpApiSettings?.root ?? '/wp-json/';
  return (
    <div inert>
      <BookingWidget endpoint={root + 'site/v1/booking'} initialPlan={selectedPlan} variant={layout} preview />
    </div>
  );
}
