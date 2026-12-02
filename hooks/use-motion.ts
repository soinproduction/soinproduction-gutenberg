import {useEffect, useRef} from 'react';
import {mountSectionMotion, type MotionOptions} from '../core/ui/section-motion.js';

/** Legacy class-based reveals remain supported; Section opts into the shared animation. */
export function useMotion<T extends HTMLElement = HTMLDivElement>(pageKey = '', {enabled = true, animate = false, fallbackToRoot = false}: MotionOptions & {enabled?: boolean} = {}) {
  const ref = useRef<T>(null);
  useEffect(() => {
    if (enabled && ref.current) return mountSectionMotion(ref.current, {animate, fallbackToRoot});
  }, [pageKey, enabled, animate, fallbackToRoot]);
  return ref;
}
