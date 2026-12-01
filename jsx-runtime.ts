import { jsx as reactJsx, jsxs as reactJsxs } from 'react/jsx-runtime';
import { onlyElement } from './core/markup/element.js';
export { Fragment } from 'react/jsx-runtime';
export type { JSX } from 'react/jsx-runtime';

export function jsx(type: any, props: any, key?: any) {
  const element = onlyElement(type, props, key);
  return element ? reactJsx(element.type, element.props, element.key) : reactJsx(type, props, key);
}
export function jsxs(type: any, props: any, key?: any) {
  const element = onlyElement(type, props, key);
  return element ? reactJsxs(element.type, element.props, element.key) : reactJsxs(type, props, key);
}
export type { OnlyView } from './core/markup/only.js';
