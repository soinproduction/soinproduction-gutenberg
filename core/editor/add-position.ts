import type { CSSProperties } from 'react';

export type AddButtonPosition = `${'top' | 'bottom'} ${'left' | 'center' | 'right'}` | (string & {});
type Edge = 'top' | 'right' | 'bottom' | 'left';
const edges = new Set(['top', 'right', 'bottom', 'left']);
const length = /^[+-]?(?:\d+(?:\.\d+)?|\.\d+)(px|rem|em|%|vh|vw|dvh|dvw|svh|svw|lvh|lvw|vmin|vmax|ch|ex)?$/;

function parse(position?: AddButtonPosition) {
  const tokens = position?.trim().split(/\s+/).filter(Boolean) ?? [];
  const alignment: string[] = [], coordinates: Partial<Record<Edge, string>> = {};
  let explicit = false;
  for (let index = 0; index < tokens.length; index++) {
    const token = tokens[index];
    if (!edges.has(token) && token !== 'center')
      throw new Error(`Invalid buttonPosition token "${token}". Use e.g. "top 0 left -20".`);
    alignment.push(token);
    if (token === 'center') continue;
    const next = tokens[index + 1], value = next?.match(length);
    if (value || next === 'auto') {
      coordinates[token as Edge] = next === 'auto' ? next : value![1] ? next : next + 'px';
      explicit = true;
      index++;
    } else coordinates[token as Edge] = '0px';
  }
  return { alignment, coordinates, explicit };
}

/** Legacy alignment classes remain identical; numeric tokens never become CSS classes. */
export function addClasses(position?: AddButtonPosition) {
  if (!position) return undefined;
  return parse(position).alignment.map(part => 'is-' + part).join(' ');
}

/** Exact native CSS insets are an editor opt-in. Bare numbers are pixels. */
export function addStyle(position?: AddButtonPosition): CSSProperties | undefined {
  const { alignment, coordinates, explicit } = parse(position);
  if (!explicit) return undefined;
  const style: CSSProperties = {
    position: 'absolute', top: 'auto', right: 'auto', bottom: 'auto', left: 'auto',
    margin: 0, padding: 0, transform: 'none', zIndex: 5,
    ...coordinates,
  };
  if (!('top' in coordinates) && !('bottom' in coordinates)) style.bottom = '0px';
  if (!('left' in coordinates) && !('right' in coordinates)) {
    if (alignment.includes('center')) {
      style.left = '50%';
      style.transform = 'translateX(-50%)';
    } else style.right = '0px';
  }
  return style;
}

/** Native Gutenberg owns its appender wrapper, so insets reach it via its parent. */
export function addVariables(position?: AddButtonPosition): CSSProperties | undefined {
  const style = addStyle(position);
  if (!style) return undefined;
  return Object.fromEntries(['top', 'right', 'bottom', 'left', 'transform'].map(name =>
    ['--site-add-' + name, style[name as keyof CSSProperties]])) as CSSProperties;
}
