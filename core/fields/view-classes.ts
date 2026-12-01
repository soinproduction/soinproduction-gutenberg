export type ViewClasses = {
  /** Sidebar priority within its settings group. Lower numbers appear first; default 0. */
  order?: number;
  className?: string;
  adminClassName?: string;
  frontClassName?: string;
};

export function viewClasses({ className, adminClassName, frontClassName }: ViewClasses, editor: boolean) {
  return [className, editor ? adminClassName : frontClassName].filter(Boolean).join(' ') || undefined;
}
