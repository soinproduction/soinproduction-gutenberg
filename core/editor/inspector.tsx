import { createContext, useContext, type ReactNode } from 'react';
import { fieldOrder } from '../fields/order.js';
declare const wp: any;
export const InspectorOrderContext = createContext<number | undefined>(undefined);
/** Keep an editor-only priority out of authored DOM attributes and frontend CSS. */
export function OrderedInspectorControls({ children, order }: { children: ReactNode; order?: number }) {
  const inherited = useContext(InspectorOrderContext);
  return <wp.blockEditor.InspectorControls><div className="site-inspector-group site-control-scope" style={{order: fieldOrder(order ?? inherited)}}>{children}</div></wp.blockEditor.InspectorControls>;
}
