import { Image, Film, Images, RefreshCw } from 'lucide-react';
declare const wp: any;

/** One media-library affordance shared by background and field controls. */
export function MediaSelectAction({ selected = false, kind = 'image', label, framed = false, onClick }: {
  selected?: boolean;
  /** Canvas placeholders use the shared moving frame; sidebar controls retain their compact surface. */
  framed?: boolean;
  kind?: 'image' | 'video' | 'media' | 'cover';
  label?: string;
  onClick: () => void;
}) {
  const Icon = selected ? RefreshCw : kind === 'video' ? Film : kind === 'media' ? Images : Image;
  const name = kind === 'cover' ? 'cover image' : kind;
  const title = label ?? (selected ? `Replace ${name}` : `Select ${name}`);
  return (
    <wp.components.Button
      className={`site-media-select-action ${selected ? 'is-replace' : 'is-empty'}${framed && !selected ? ' is-framed site-record-add' : ''}`}
      onClick={onClick}
      aria-label={title}
      label={selected ? title : undefined}
    >
      {framed && !selected && <svg className="site-record-add-frame" aria-hidden="true"><rect rx="2" /></svg>}
      <Icon size={selected ? 16 : 22} strokeWidth={1.65} aria-hidden="true" />
      {!selected && <span className="site-media-select-copy">
        <span>{title}</span>
        <span className="site-media-select-hint">From Media Library</span>
      </span>}
    </wp.components.Button>
  );
}
