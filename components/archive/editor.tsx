"use client";
import { ArrowUp, ArrowDown } from "lucide-react";
import { SelectControl } from "../../ui/select.js";
import { CollectionDisplaySettings } from "../../core/editor/collection-display.js";
import { OrderedInspectorControls } from "../../core/editor/inspector.js";
import { SettingLabel } from "../../core/editor/reset.js";
import { RelationshipPicker } from "../../core/editor/relationship.js";
import {
  archiveLabels,
  archiveLabelKeys,
  filterUIs,
  normalizeArchive,
  sortModes,
  type ArchiveConfig,
  type ArchiveDefinition,
  type ArchiveFilterSetting,
  type ArchiveLabels,
} from "./model.js";
declare const wp: any;
const sortLabels = {
  newest: "Newest first",
  oldest: "Oldest first",
  title: "Title A–Z",
  "title-desc": "Title Z–A",
};
const uiLabels = {
  buttons: "Buttons",
  select: "Select",
  checkbox: "Checkboxes",
  radio: "Radio",
  multiselect: "Multi-select",
};
const labelNames: Record<keyof ArchiveLabels, string> = {
  all: "All options",
  sort: "Sorting label",
  newest: "Newest first",
  oldest: "Oldest first",
  title: "Title A–Z",
  titleDesc: "Title Z–A",
  search: "Search label",
  results: "Results ({total}, {page}, {pages})",
  empty: "Empty results",
  reset: "Reset filters",
  more: "Load more fallback",
  pages: "Pagination label",
  previous: "Previous page",
  next: "Next page",
  page: "Page label",
};
/** Archive settings live in the native inspector; visibility never deletes saved overrides. */
export function ArchiveBuilderControl({
  field,
  value,
  setValue,
  site,
  controls = false,
}: any) {
  if (controls) return null;
  const definition = field.controlOptions.definition as ArchiveDefinition & {
    type: string;
    collection?: string;
    labels?: Partial<ArchiveLabels>;
  };
  const config = normalizeArchive(value, definition);
  const { Button, PanelBody, TextControl, ToggleControl } =
    wp.components;
  const save = (patch: Partial<ArchiveConfig>) =>
    setValue({ ...(value ?? {}), ...patch });
  const records = site[definition.collection ?? definition.type + "s"] ?? [];
  const rows = config.filters;
  const updateRow = (index: number, patch: Partial<ArchiveFilterSetting>) =>
    save({
      filters: rows.map((row, i) => (i === index ? { ...row, ...patch } : row)),
    });
  const move = (index: number, direction: number) => {
    const next = [...rows],
      [row] = next.splice(index, 1);
    next.splice(index + direction, 0, row);
    save({ filters: next });
  };
  const available = (definition.filters ?? []).filter(
    (filter) => !rows.some((row) => row.name === filter.name),
  );
  const button = {
    ...config.button,
    text:
      config.button?.text ??
      config.labels.more ??
      definition.labels?.more ??
      archiveLabels.more,
  };
  const textKeys = archiveLabelKeys(config).filter(
    (key) => !(key === "more" && config.loading === "show-more"),
  );
  return (
    <OrderedInspectorControls order={field.order}>
      <div className="site-archive-settings">
        <PanelBody title={field.label ?? "Archive"} initialOpen>
          <CollectionDisplaySettings
            label="Display settings"
            value={{ loading: config.loading, perPage: config.perPage, button }}
            onChange={(next) => {
              const patch: Partial<ArchiveConfig> = {
                loading: next.loading,
                perPage: Math.min(1000, next.perPage ?? config.perPage),
              };
              if (next.button !== button) patch.button = next.button;
              save(patch);
            }}
          />
          {config.source !== "manual" && (
            <>
              <ToggleControl
                label="Show sorting"
                checked={config.showSort}
                onChange={(showSort: boolean) => save({ showSort })}
              />
              <SelectControl
                label="Default order"
                value={config.sort}
                options={sortModes.map((value) => ({
                  value,
                  label: sortLabels[value],
                }))}
                onChange={(sort) => save({ sort: sort as ArchiveConfig["sort"] })}
              />
            </>
          )}
        </PanelBody>
        <PanelBody title="Archive content" initialOpen={false}>
          <SelectControl
            label="Records source"
            value={config.source}
            options={[
              { value: "all", label: "All published records" },
              { value: "manual", label: "Manual selection and order" },
            ]}
            onChange={(source) => save({ source: source as ArchiveConfig["source"] })}
          />
          {config.source === "manual" && (
            <RelationshipPicker
              label="Archive records"
              records={records.map((record: any) => ({
                key: String(record.id),
                label: record.title,
                image: record.image,
              }))}
              value={config.ids.map(String)}
              onChange={(ids) => save({ ids })}
            />
          )}
        </PanelBody>
        <PanelBody title="Archive filters" initialOpen={false}>
          <div className="site-archive-filter-settings">
            {rows.map((row, index) => (
              <div className="site-archive-filter-setting" key={row.name}>
                <div className="site-archive-filter-heading">
                  <ToggleControl
                    label={
                      definition.filters?.find(
                        (filter) => filter.name === row.name,
                      )?.adminLabel ?? row.name
                    }
                    checked={row.enabled}
                    onChange={(enabled: boolean) =>
                      updateRow(index, { enabled })
                    }
                    __nextHasNoMarginBottom
                  />
                  {rows.length > 1 && (
                    <div className="site-archive-record-actions">
                      <Button
                        label="Move filter up"
                        disabled={!index}
                        onClick={() => move(index, -1)}
                      >
                        <ArrowUp size={16} />
                      </Button>
                      <Button
                        label="Move filter down"
                        disabled={index === rows.length - 1}
                        onClick={() => move(index, 1)}
                      >
                        <ArrowDown size={16} />
                      </Button>
                    </div>
                  )}
                </div>
                {row.enabled && (
                  <div className="site-archive-filter-options">
                    <SelectControl
                      label="Display"
                      value={row.ui}
                      options={filterUIs.map((value) => ({
                        value,
                        label: uiLabels[value],
                      }))}
                      onChange={(ui) =>
                        updateRow(index, { ui: ui as ArchiveFilterSetting["ui"] })
                      }
                    />
                    <TextControl
                      label="Website label"
                      value={row.label}
                      onChange={(label: string) => updateRow(index, { label })}
                      __nextHasNoMarginBottom
                    />
                  </div>
                )}
              </div>
            ))}
          </div>
          {available.length > 0 && (
            <SelectControl
              label="Add filter"
              value=""
              options={[
                { value: "", label: "Choose a source…" },
                ...available.map((filter) => ({
                  value: filter.name,
                  label: filter.adminLabel ?? filter.label,
                })),
              ]}
              onChange={(name: string) => {
                const filter = available.find((filter) => filter.name === name);
                if (filter)
                  save({
                    filters: [
                      ...rows,
                      {
                        name,
                        enabled: true,
                        ui: filter.ui ?? "buttons",
                        label: filter.label,
                      },
                    ],
                  });
              }}
            />
          )}
          <ToggleControl
            label="Show search"
            checked={config.search}
            onChange={(search: boolean) => save({ search })}
          />
        </PanelBody>
        <PanelBody title="Archive text" initialOpen={false}>
          <div className="site-archive-text-settings">
            {textKeys.map((key) => (
              <fieldset className="site-heading-setting" key={key}>
                <legend>
                  <SettingLabel
                    onReset={() => {
                      const labels = { ...config.labels };
                      delete labels[key];
                      save({ labels });
                    }}
                  >
                    {labelNames[key]}
                  </SettingLabel>
                </legend>
                <TextControl
                  label={labelNames[key]}
                  hideLabelFromVision
                  value={
                    config.labels[key] ??
                    definition.labels?.[key] ??
                    archiveLabels[key]
                  }
                  onChange={(text: string) =>
                    save({ labels: { ...config.labels, [key]: text } })
                  }
                  __nextHasNoMarginBottom
                />
              </fieldset>
            ))}
          </div>
        </PanelBody>
      </div>
    </OrderedInspectorControls>
  );
}
