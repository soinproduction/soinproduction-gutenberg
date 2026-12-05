/** Native Gutenberg blocks have independent field scopes; callbacks preserve their own data paths. */
const writers = new Map<string, { write: (anchor: string) => void; anchor?: string }>();
const listeners = new Set<() => void>();
export function registerHeadingAnchor(key: string, write: (anchor: string) => void, anchor?: string) {
  const entry = { write, anchor };
  writers.set(key, entry);
  for (const listener of listeners) listener();
  return () => { if (writers.get(key) === entry) writers.delete(key); };
}
export function writeHeadingAnchor(key: string, anchor: string) {
  const entry = writers.get(key);
  if (!entry) return false;
  entry.write(anchor); return true;
}
export function subscribeHeadingAnchors(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export const headingAnchorCommitted = (key: string, anchor: string) => writers.get(key)?.anchor === anchor;
