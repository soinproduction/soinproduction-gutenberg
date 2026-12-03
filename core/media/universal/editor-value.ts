import { type MediaValue, type MediaVariant } from "./model.js";

type Attachment = {
  source_url?: string;
  url?: string;
  mime_type?: string;
  mime?: string;
  media_type?: string;
  type?: string;
  site_video_defaults?: MediaVariant["library_defaults"];
};
export type EditorMediaFiles = Record<number, Attachment | null | undefined>;
const url = (asset?: Attachment | null) =>
  asset?.source_url || asset?.url || "";
export function editorMediaIds(value: MediaValue) {
  const variants = value.desktop
    ? [value.desktop, value.tablet, value.mobile]
    : [value];
  return [
    ...new Set(
      variants
        .flatMap((v) =>
          v
            ? [
                (v.source ?? "library") === "library"
                  ? Number(v.attachment_id) || 0
                  : 0,
                Number(v.poster_id) || 0,
              ]
            : [],
        )
        .filter(Boolean),
    ),
  ];
}
/** Resolve attachment references for the editor without changing the stored value. */
export function editorMediaValue(
  value: MediaValue,
  files: EditorMediaFiles,
): MediaValue {
  const variant = (v: MediaVariant): MediaVariant => {
    const asset =
      (v.source ?? "library") === "library"
        ? files[Number(v.attachment_id)]
        : null;
    const defaults = asset?.site_video_defaults ?? v.library_defaults;
    const mime = asset?.mime_type || asset?.mime || v.mime_type || "";
    const type = mime.startsWith("video/")
      ? "video"
      : mime.startsWith("image/")
        ? "image"
        : v.media_type;
    const hydrated = {
      ...v,
      ...(asset
        ? { url: url(asset) || v.url, media_type: type, mime_type: mime }
        : {}),
      ...(defaults
        ? {
            library_defaults: {
              ...defaults,
              poster_url:
                url(files[Number(defaults.poster_id)]) || defaults.poster_url,
            },
          }
        : {}),
      poster_url: url(files[Number(v.poster_id)]) || v.poster_url,
    };
    return hydrated;
  };
  return value.desktop
    ? {
        ...value,
        desktop: variant(value.desktop),
        ...(value.tablet ? { tablet: variant(value.tablet) } : {}),
        ...(value.mobile ? { mobile: variant(value.mobile) } : {}),
      }
    : { ...value, ...variant(value) };
}
export function editorMediaDefaultPosterIds(files: EditorMediaFiles) {
  return Object.values(files)
    .map((asset) => Number(asset?.site_video_defaults?.poster_id) || 0)
    .filter(Boolean);
}
