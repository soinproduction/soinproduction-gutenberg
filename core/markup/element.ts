import { OnlyTag } from './only.js';

export function onlyElement(type: any, props: any, key?: any) {
  if (typeof type !== 'string' || (props?.only !== 'admin' && props?.only !== 'front')) return null;
  return { type: OnlyTag, props: { tag: type, elementProps: props, children: props.children }, key: props.key !== undefined ? props.key : key };
}
