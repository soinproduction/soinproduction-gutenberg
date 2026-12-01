'use client';
import { createElement, type ReactNode } from 'react';
import { useFieldScope } from '../fields/context.js';

export type OnlyView = 'admin' | 'front';
declare module 'react' {
  interface HTMLAttributes<T> { only?: OnlyView; }
  interface SVGAttributes<T> { only?: OnlyView; }
}

/** The opposite view keeps children, without mounting an extra DOM wrapper. */
export const OnlyTag = Object.assign(function OnlyTag({ tag, elementProps }: {
  tag: string;
  elementProps: Record<string, any> & { only: OnlyView; children?: ReactNode };
}) {
  const { edit } = useFieldScope();
  const { only, children, ...attributes } = elementProps;
  return only === (edit ? 'admin' : 'front')
    ? createElement(tag, attributes, children)
    : children ?? null;
}, { kitOnlyTag: true });

