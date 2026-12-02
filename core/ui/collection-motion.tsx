"use client";
import { createContext } from "react";
import autoAnimate from "@formkit/auto-animate";

/** ArchiveResults opts its own Records into layout motion without changing card markup. */
export const CollectionMotionContext = createContext<{ name: string; enabled: boolean } | null>(null);

/** Animate DOM identity changes; leave initial content, card design and CMS data untouched. */
export function mountCollectionMotion(root: HTMLElement) {
  const win = root.ownerDocument.defaultView;
  if (!win?.matchMedia || typeof root.animate !== "function" || !win.KeyframeEffect) return () => {};
  const preference = win.matchMedia("(prefers-reduced-motion: reduce)");
  const hidden = new WeakMap<Element, { inert: string | null; ariaHidden: string | null }>();
  let controller: ReturnType<typeof autoAnimate> | undefined;
  const restore = (el: Element) => {
    const original = hidden.get(el);
    if (!original) return;
    for (const [attribute, value] of [["inert", original.inert], ["aria-hidden", original.ariaHidden]] as const) {
      if (value === null) el.removeAttribute(attribute); else el.setAttribute(attribute, value);
    }
    hidden.delete(el);
  };
  const configure = () => {
    controller?.destroy?.();
    controller = undefined;
    if (preference.matches) return;
    controller = autoAnimate(root, (el, action, before, after) => {
      // The collection itself remains in normal layout. Only cards move/fade.
      if (el === root) return new win.KeyframeEffect(el, [], { duration: 0 });
      if (action === "remove") {
        hidden.set(el, { inert: el.getAttribute("inert"), ariaHidden: el.getAttribute("aria-hidden") });
        el.setAttribute("inert", "");
        el.setAttribute("aria-hidden", "true");
        return new win.KeyframeEffect(el, [{ opacity: 1 }, { opacity: 0 }], { duration: 140, easing: "ease-out" });
      }
      restore(el);
      // Finish any outstanding section reveal on this visible card before FLIP.
      // New offscreen cards retain the section's ordinary scroll reveal.
      el.dispatchEvent(new win.CustomEvent("site:layout-reveal", { bubbles: true }));
      if (action === "add") {
        const style = win.getComputedStyle(el), base = style.transform === "none" ? "" : style.transform;
        return new win.KeyframeEffect(el,
          [{ opacity: 0, transform: `translateY(8px) ${base}` }, { opacity: style.opacity, transform: base || "none" }],
          { duration: 220, easing: "cubic-bezier(.23,1,.32,1)" });
      }
      const x = (before?.left ?? 0) - (after?.left ?? 0);
      const y = (before?.top ?? 0) - (after?.top ?? 0);
      return new win.KeyframeEffect(el,
        [{ transform: `translate(${x}px, ${y}px)` }, { transform: "translate(0, 0)" }],
        { duration: x || y ? 260 : 0, easing: "cubic-bezier(.23,1,.32,1)", composite: "add" });
    });
  };
  configure();
  preference.addEventListener("change", configure);
  return () => {
    preference.removeEventListener("change", configure);
    controller?.destroy?.();
  };
}
