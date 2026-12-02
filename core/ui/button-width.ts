import type { CSSProperties } from 'react';

/** Stored percentages are shared by Button, Buttons and native content buttons. */
export function buttonWidth(value: unknown): number | undefined {
  if (typeof value !== 'number' && typeof value !== 'string') return;
  if (typeof value === 'string' && !value.trim()) return;
  const width = Number(value);
  return Number.isFinite(width) && width > 0 && width <= 100 ? width : undefined;
}

export function buttonWidthStyle(value: unknown): CSSProperties | undefined {
  const width = buttonWidth(value);
  if (width === undefined) return;
  const size = `calc(${width}% - (1 - ${width / 100}) * var(--site-button-width-gap, 0px))`;
  return { width: size, flexBasis: size, flexGrow: 0, flexShrink: 0, maxWidth: '100%' };
}
