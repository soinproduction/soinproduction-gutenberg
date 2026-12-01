'use client';
import { useFieldScope } from '../core/fields/render.js';
import type { FieldDefinition } from '../core/fields/schema.js';
import type { ReactNode } from 'react';

import { viewClasses, type ViewClasses } from '../core/fields/view-classes.js';

export type Classes = ViewClasses & {
  /** Inside Drag: false keeps the element in the inserter and out of the initial layout. */
  initial?: boolean;
};

export type Props = Classes & { name?: string; label?: string };

/** The editor's add button: where it sits and what it says. */
export type AddButton = {
  buttonPosition?: AddButtonPosition;
  buttonText?: string;
};

export { addClasses, addStyle, addVariables } from '../core/editor/add-position.js';
import type { AddButtonPosition } from '../core/editor/add-position.js';
export type { AddButtonPosition } from '../core/editor/add-position.js';

export type Kit<P> = ((props: P) => ReactNode) & {
  kind: string;
  field: (props: P) => Omit<FieldDefinition, 'name'>;
};

export function kit<P extends Props>(
  kind: string,
  field: Kit<P>['field'],
  render: (props: P & { name: string }) => ReactNode
) {
  function Component(props: P) {
    return render({ ...props, className: useClasses(props) } as P & { name: string });
  }
  return Object.assign(Component, { kind, field: (props: P) => ({...field(props), ...(typeof props.order === 'number' && Number.isFinite(props.order) ? {order: props.order} : {})}) });
}

export function useClasses(classes: ViewClasses) {
  return viewClasses(classes, Boolean(useFieldScope().edit));
}
