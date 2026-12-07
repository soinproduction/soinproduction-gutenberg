"use client";
import { EditorAction } from "../../ui/editor-action.js";
import { UniversalMedia } from "./component.js";
import {
  editorMediaIds,
  editorMediaValue,
  editorMediaDefaultPosterIds,
  type EditorMediaFiles,
} from "./editor-value.js";
import {
  VideoInheritance,
  useVideoDefaults,
} from "../../editor/video-inheritance.js";
import { rememberMedia } from "../../editor/media.js";
import { mediaWithDefaults } from "./model.js";
import { SelectControl } from "../../../ui/select.js";
import { useState } from "react";
import { Image, Monitor, Tablet, Smartphone } from "lucide-react";
import {
  emptyMedia,
  providerId,
  type MediaOptions,
  type MediaValue,
  type MediaVariant,
  type MediaSource,
  type MediaDisplay,
} from "./model.js";
declare const wp: any;
const sources: Record<MediaSource, string> = {
  library: "Media library",
  youtube: "YouTube",
  vimeo: "Vimeo",
};
const displays: Record<MediaDisplay, string> = {
  inline: "On page",
  popup: "In modal",
};
export function MediaEditor({
  value,
  onChange,
  options = {},
  label = "Media",
  previewOnly = false,
  className,
}: {
  value?: MediaValue;
  onChange: (value: MediaValue) => void;
  options?: MediaOptions;
  label?: string;
  previewOnly?: boolean;
  className?: string;
}) {
  const [device, setDevice] = useState<"desktop" | "tablet" | "mobile">(
    "desktop",
  );
  const base = value?.kind === "sp-media" ? value : emptyMedia();
  const responsive = !!options.responsive;
  const desktopValue: MediaVariant =
    base.desktop ??
    Object.fromEntries(
      Object.entries(base).filter(
        ([key]) => !["kind", "desktop", "tablet", "mobile"].includes(key),
      ),
    );
  const variant: MediaVariant = responsive
    ? base[device] ?? (device === "desktop" ? desktopValue : {})
    : base;
  const defaults = useVideoDefaults(
    variant.attachment_id,
    variant.url,
    variant.library_defaults,
  );
  const ids = editorMediaIds(base);
  const files: EditorMediaFiles = wp.data.useSelect(
    (select: any) => {
      const core = select("core");
      const result: EditorMediaFiles = Object.fromEntries(
        ids.map((id) => [id, core.getMedia(id)]),
      );
      for (const id of editorMediaDefaultPosterIds(result))
        result[id] = core.getMedia(id);
      return result;
    },
    [ids.join(",")],
  );
  const resolved = editorMediaValue(base, files);
  const resolvedVariant = responsive
    ? resolved[device] ??
      (device === "desktop" ? resolved.desktop ?? resolved : {})
    : resolved;
  const effective = mediaWithDefaults(resolvedVariant, {
    ...defaults,
    ...resolvedVariant.library_defaults,
  });
  const update = (patch: Partial<MediaVariant>) => {
    const next = { ...variant, ...patch };
    if (!availableSources.includes(next.source ?? "library"))
      next.source = availableSources[0];
    if (!availableDisplays.includes(next.display ?? "inline"))
      next.display = availableDisplays[0];
    onChange(
      responsive
        ? {
            kind: "sp-media",
            desktop: desktopValue,
            tablet: base.tablet,
            mobile: base.mobile,
            [device]: next,
          }
        : { ...base, ...next },
    );
  };
  const reset = () => {
    if (responsive) {
      const next = {
        ...base,
        kind: "sp-media" as const,
        desktop: desktopValue,
      };
      delete next[device];
      if (device === "desktop") next.desktop = {};
      onChange(next);
    } else onChange(emptyMedia());
  };
  const source = variant.source ?? "library",
    display = variant.display ?? options.displays?.[0] ?? "inline";
  const availableSources = options.sources?.length
    ? options.sources
    : (Object.keys(sources) as MediaSource[]);
  const availableDisplays = options.displays?.length
    ? options.displays
    : (Object.keys(displays) as MediaDisplay[]);
  const currentSource = availableSources.includes(source)
    ? source
    : availableSources[0];
  const isVideo =
    currentSource !== "library" || effective.media_type === "video";
  const { TextControl, ToggleControl } = wp.components;
  const { MediaUpload, MediaUploadCheck } = wp.blockEditor;
  const select = (poster = false) => (
    <MediaUploadCheck>
      <MediaUpload
        allowedTypes={poster ? ["image"] : ["image", "video"]}
        value={poster ? variant.poster_id : variant.attachment_id}
        onSelect={(asset: any) => {
          rememberMedia(asset);
          wp.data.dispatch("core").invalidateResolution("getMedia", [asset.id]);
          update(
            poster
              ? { poster_id: asset.id, poster_url: asset.url }
              : {
                  source: "library",
                  ...(asset.id !== variant.attachment_id
                    ? { inherit_playback: true, inherit_poster: true }
                    : {}),
                  library_defaults: asset.site_video_defaults,
                  attachment_id: asset.id,
                  url: asset.url,
                  media_type: asset.type === "video" ? "video" : "image",
                  mime_type: asset.mime,
                  alt: asset.alt ?? "",
                  title: asset.title ?? "",
                },
          );
        }}
        render={({ open }: any) => (
          <EditorAction
            action="image"
            label={
              variant.attachment_id || variant.url
                ? "Replace media"
                : "Select media"
            }
            onClick={open}
          >
            {variant.attachment_id || variant.url
              ? "Replace media"
              : "Select media"}
          </EditorAction>
        )}
      />
    </MediaUploadCheck>
  );
  if (previewOnly)
    return <UniversalMedia value={resolved} editor className={className} />;
  return (
    <div className="sp-media-control" role="group" aria-label={label}>
      {responsive && (
        <div
          className="sp-media-tabs sp-media-device-tabs"
          role="group"
          aria-label="Media breakpoint"
        >
          {(
            [
              ["desktop", Monitor],
              ["tablet", Tablet],
              ["mobile", Smartphone],
            ] as const
          ).map(([name, Icon]) => (
            <button
              type="button"
              key={name}
              title={name}
              aria-label={name}
              aria-pressed={device === name}
              onClick={() => setDevice(name)}
            >
              <Icon size={16} />
              <span>{name}</span>
            </button>
          ))}
        </div>
      )}
      {responsive && device !== "desktop" && !base[device]?.url && (
        <p className="sp-media-help">
          Inherits the nearest wider screen until you choose separate media.
        </p>
      )}
      <SelectControl
        label="Source"
        value={currentSource}
        options={availableSources.map((value) => ({
          value,
          label: sources[value],
        }))}
        onChange={(source) =>
          update({
            source: source as MediaSource,
            attachment_id: 0,
            url: "",
            media_type: source === "library" ? undefined : "embed",
          })
        }
      />
      {currentSource === "library" ? (
        <>
          <div
            className={
              "sp-media-control-preview" + (!effective.url ? " is-empty" : "")
            }
          >
            {effective.url ? (
              effective.media_type === "video" ? (
                <video
                  src={effective.url}
                  poster={effective.poster_url}
                  muted
                  controls
                  preload="metadata"
                />
              ) : (
                <img src={effective.url} alt={variant.alt ?? ""} />
              )
            ) : (
              <span>
                <Image size={20} aria-hidden="true" />
                Choose an image or video
              </span>
            )}
          </div>
          <div className="sp-media-control-actions">
            {select()}
            {variant.attachment_id || variant.url ? (
              <EditorAction
                action="remove"
                label="Remove media"
                onClick={reset}
              />
            ) : null}
          </div>
          {effective.media_type === "image" && (
            <TextControl
              label="Alternative text"
              value={variant.alt ?? ""}
              onChange={(alt: string) => update({ alt })}
            />
          )}
        </>
      ) : (
        <>
          <TextControl
            label={sources[currentSource] + " URL"}
            type="url"
            placeholder={
              currentSource === "youtube"
                ? "https://www.youtube.com/watch?v=…"
                : "https://vimeo.com/…"
            }
            value={variant.url ?? ""}
            onChange={(url: string) =>
              update({ source: currentSource, url, media_type: "embed" })
            }
          />
          {variant.url && !providerId(variant.url, currentSource) && (
            <p className="sp-media-error">
              Enter a valid HTTPS {sources[currentSource]} video URL.
            </p>
          )}
          <TextControl
            label="Accessible title"
            value={variant.title ?? ""}
            onChange={(title: string) => update({ title })}
          />
        </>
      )}
      <SelectControl
        label="Open"
        value={
          availableDisplays.includes(display) ? display : availableDisplays[0]
        }
        options={availableDisplays.map((value) => ({
          value,
          label: displays[value],
        }))}
        onChange={(display: string) =>
          update({ display: display as MediaDisplay })
        }
      />
      {isVideo && (
        <>
          <VideoInheritance
            value={resolvedVariant}
            defaults={{ ...defaults, ...resolvedVariant.library_defaults }}
            onChange={update}
            library={currentSource === "library"}
          />
          <details className="sp-media-advanced">
            <summary>Playback settings</summary>
            {([["playsinline", "Play inline on mobile"]] as const).map(
              ([key, label]) => (
                <ToggleControl
                  key={key}
                  label={label}
                  checked={
                    variant[key] ??
                    ["controls", "playsinline", "custom_play"].includes(key)
                  }
                  onChange={(checked: boolean) => update({ [key]: checked })}
                />
              ),
            )}
            <p className="sp-media-help">
              Browsers usually require muted video for autoplay.
            </p>
          </details>
        </>
      )}
    </div>
  );
}
