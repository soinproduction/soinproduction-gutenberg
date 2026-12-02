'use client';
import { useSite } from '../content/context.js';
import { iconMask } from './library.js';
import { appearanceColor } from '../fields/appearance.js';
/** Stored markup contains catalogue IDs only; resolve the current project asset at render time. */
export function InlineIcon({ icon, color }: { icon: string; color?: string }) {
  const site = useSite(), mask = iconMask(icon, site.icons);
  if (!mask) return null;
  return <span className="site-inline-icon" data-icon={icon} data-icon-color={color || undefined} aria-hidden="true"
    style={{ color: appearanceColor(color), maskImage: mask, WebkitMaskImage: mask }} />;
}
