import { jsxDEV as reactJsxDEV } from 'react/jsx-dev-runtime';
import { onlyElement } from './core/markup/element.js';
export { Fragment } from 'react/jsx-dev-runtime';
export type { JSX } from 'react/jsx-dev-runtime';

export function jsxDEV(type: any, props: any, key: any, isStaticChildren: boolean, source: any, self: any) {
  const element = onlyElement(type, props, key);
  return element
    ? reactJsxDEV(element.type, element.props, element.key, isStaticChildren, source, self)
    : reactJsxDEV(type, props, key, isStaticChildren, source, self);
}
export type { OnlyView } from './core/markup/only.js';
