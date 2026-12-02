import type { ButtonAppearance } from "../../core/ui/button-appearance.js";
export type ArchiveRecord = { id: number | string; [key: string]: any };
export type FilterUI =
  | "buttons"
  | "select"
  | "checkbox"
  | "radio"
  | "multiselect";
export type ArchiveFilter = {
  name: string;
  field: string;
  label: string;
  adminLabel?: string;
  ui?: FilterUI;
  queryArg?: string;
  options?: { value: string; label: string }[];
};
export type ArchiveFilterSetting = {
  name: string;
  enabled: boolean;
  label: string;
  ui: FilterUI;
};
export type ArchiveLoading = "pagination" | "show-more" | "lazyload" | "all";
export type ArchiveSort = "newest" | "oldest" | "title" | "title-desc";
export type ArchiveLabels = {
  all: string;
  sort: string;
  newest: string;
  oldest: string;
  title: string;
  titleDesc: string;
  search: string;
  results: string;
  empty: string;
  reset: string;
  more: string;
  pages: string;
  previous: string;
  next: string;
  page: string;
};
export const archiveLabels: ArchiveLabels = {
  all: "All",
  sort: "Sort",
  newest: "Newest first",
  oldest: "Oldest first",
  title: "Title A–Z",
  titleDesc: "Title Z–A",
  search: "Search",
  results: "{total} results · page {page} of {pages}",
  empty: "No matching records.",
  reset: "Clear filters",
  more: "Load more",
  pages: "Archive pages",
  previous: "Previous page",
  next: "Next page",
  page: "Page",
};
export type ArchiveConfig = {
  source: "all" | "manual";
  ids: (number | string)[];
  perPage: number;
  loading: ArchiveLoading;
  sort: ArchiveSort;
  showSort: boolean;
  search: boolean;
  filters: ArchiveFilterSetting[];
  labels: Partial<ArchiveLabels>;
  button?: ButtonAppearance;
};
export type ArchiveQuery = {
  filters: Record<string, string[]>;
  sort: ArchiveSort;
  search: string;
  page: number;
};
export type ArchiveDefinition = {
  filters?: ArchiveFilter[];
  defaults?: Partial<ArchiveConfig>;
  queryPrefix?: string;
  sortArg?: string;
  pageArg?: string;
  searchArg?: string;
  locale?: string;
  searchFields?: string[];
  scope?: Record<string, string[]>;
};
export const filterUIs: FilterUI[] = [
  "buttons",
  "select",
  "checkbox",
  "radio",
  "multiselect",
];
export const sortModes: ArchiveSort[] = [
  "newest",
  "oldest",
  "title",
  "title-desc",
];
export function normalizeArchive(
  raw: unknown,
  definition: ArchiveDefinition,
): ArchiveConfig {
  const value =
    raw && typeof raw === "object" && !Array.isArray(raw)
      ? (raw as Partial<ArchiveConfig>)
      : {};
  const defaults = definition.defaults ?? {},
    source = { ...defaults, ...value };
  const available = definition.filters ?? [];
  const rows = Array.isArray(source.filters)
    ? source.filters
    : available.map((filter) => ({
        name: filter.name,
        enabled: true,
        label: filter.label,
        ui: filter.ui ?? "buttons",
      }));
  const seen = new Set<string>();
  const filters = rows.flatMap((row) => {
    const filter = available.find((filter) => filter.name === row?.name);
    if (!filter || seen.has(filter.name)) return [];
    seen.add(filter.name);
    return [
      {
        name: filter.name,
        enabled: row.enabled !== false,
        label: typeof row.label === "string" ? row.label : filter.label,
        ui: filterUIs.includes(row.ui) ? row.ui : filter.ui ?? "buttons",
      },
    ];
  });
  return {
    source: source.source === "manual" ? "manual" : "all",
    ids: Array.isArray(source.ids) ? [...new Set(source.ids.map(String))] : [],
    perPage: Math.min(
      1000,
      Math.max(1, Math.trunc(Number(source.perPage)) || 6),
    ),
    loading: ["pagination", "show-more", "lazyload", "all"].includes(
      String(source.loading),
    )
      ? source.loading!
      : "pagination",
    sort: sortModes.includes(source.sort!) ? source.sort! : "newest",
    showSort: source.showSort !== false,
    search: Boolean(source.search),
    filters,
    button:
      source.button &&
      typeof source.button === "object" &&
      !Array.isArray(source.button)
        ? {
            ...(typeof source.button.text === "string"
              ? { text: source.button.text }
              : {}),
            ...(typeof source.button.style === "string"
              ? { style: source.button.style }
              : {}),
            ...(typeof source.button.icon === "string"
              ? { icon: source.button.icon }
              : {}),
            ...(source.button.iconPosition === "before" ||
            source.button.iconPosition === "after"
              ? { iconPosition: source.button.iconPosition }
              : {}),
          }
        : undefined,
    labels:
      source.labels && typeof source.labels === "object"
        ? Object.fromEntries(
            Object.entries(source.labels).filter(
              ([key, value]) =>
                key in archiveLabels && typeof value === "string",
            ),
          )
        : {},
  };
}
export function archiveArgs(definition: ArchiveDefinition) {
  const prefix = definition.queryPrefix ? definition.queryPrefix + "-" : "";
  const args = {
    sort: definition.sortArg ?? prefix + "sort",
    page: definition.pageArg ?? prefix + "page",
    search: definition.searchArg ?? prefix + "search",
    filters: Object.fromEntries(
      (definition.filters ?? []).map((filter) => [
        filter.name,
        filter.queryArg ?? prefix + filter.name,
      ]),
    ),
  };
  const names = [
    args.sort,
    args.page,
    args.search,
    ...Object.values(args.filters),
  ];
  if (
    names.some((name) => !/^[a-zA-Z][a-zA-Z0-9_-]*$/.test(name)) ||
    new Set(names).size !== names.length ||
    new Set((definition.filters ?? []).map((filter) => filter.name)).size !==
      (definition.filters ?? []).length
  )
    throw new Error(
      "Archive query parameters and filter names must be valid and unique.",
    );
  return args;
}
function plain(value: unknown): string {
  return String(value ?? "")
    .replace(/<[^>]*>/g, "")
    .trim();
}
export function archiveField(record: ArchiveRecord, field: string): string[] {
  const value = field
    .split(".")
    .reduce<any>(
      (value, key) =>
        value && Object.prototype.hasOwnProperty.call(value, key)
          ? value[key]
          : undefined,
      record,
    );
  const values = Array.isArray(value) ? value : [value];
  return values
    .flatMap((value) =>
      value == null || value === ""
        ? []
        : [
            plain(
              typeof value === "object"
                ? value.slug ?? value.id ?? value.name ?? ""
                : value,
            ),
          ],
    )
    .filter(Boolean);
}
export function archiveOptions(
  records: ArchiveRecord[],
  filter: ArchiveFilter,
) {
  if (filter.options) return filter.options;
  return [
    ...new Set(records.flatMap((record) => archiveField(record, filter.field))),
  ].map((value) => ({ value, label: value }));
}
export function readArchiveQuery(
  query: Record<string, unknown>,
  definition: ArchiveDefinition,
  config: ArchiveConfig,
): ArchiveQuery {
  const args = archiveArgs(definition);
  const first = (value: unknown) =>
    String(Array.isArray(value) ? value[0] ?? "" : value ?? "");
  return {
    sort:
      config.showSort &&
      sortModes.includes(first(query[args.sort]) as ArchiveSort)
        ? (first(query[args.sort]) as ArchiveSort)
        : config.sort,
    search: config.search ? first(query[args.search]) : "",
    page: Math.max(1, Math.trunc(Number(first(query[args.page]))) || 1),
    filters: Object.fromEntries(
      config.filters
        .filter((filter) => filter.enabled)
        .map((filter) => {
          const raw = first(query[args.filters[filter.name]]);
          return [
            filter.name,
            !raw || raw === "all"
              ? []
              : ["checkbox", "multiselect"].includes(filter.ui)
                ? (Array.isArray(query[args.filters[filter.name]])
                    ? (query[args.filters[filter.name]] as string[])
                    : [raw]
                  )
                    .map(String)
                    .filter(Boolean)
                : [raw],
          ];
        }),
    ),
  };
}
export function archiveResults(
  records: ArchiveRecord[],
  definition: ArchiveDefinition,
  config: ArchiveConfig,
  query: ArchiveQuery,
) {
  const source =
    config.source === "manual"
      ? config.ids.flatMap((id) =>
          records
            .filter((record) => String(record.id) === String(id))
            .slice(0, 1),
        )
      : [...records];
  const scoped = source.filter((record) =>
    Object.entries(definition.scope ?? {}).every(
      ([field, values]) =>
        !values.length ||
        archiveField(record, field).some((value) => values.includes(value)),
    ),
  );
  const enabled = config.filters.filter((filter) => filter.enabled);
  const filtered = scoped.filter(
    (record) =>
      enabled.every((filter) => {
        const selected = query.filters[filter.name] ?? [];
        const field = definition.filters?.find(
          (item) => item.name === filter.name,
        )?.field;
        return (
          !selected.length ||
          Boolean(
            field &&
              archiveField(record, field).some((value) =>
                selected.includes(value),
              ),
          )
        );
      }) &&
      (!query.search ||
        (definition.searchFields ?? ["title", "excerpt"]).some((field) =>
          archiveField(record, field)
            .join(" ")
            .toLocaleLowerCase(definition.locale)
            .includes(query.search.toLocaleLowerCase(definition.locale)),
        )),
  );
  const date = (record: ArchiveRecord) =>
    Date.parse(record.publishedAt ?? record.date ?? "") || 0;
  if (config.source !== "manual")
    filtered.sort(
      (a, b) =>
        (query.sort === "title" || query.sort === "title-desc"
          ? plain(a.title).localeCompare(plain(b.title), definition.locale) *
            (query.sort === "title-desc" ? -1 : 1)
          : (date(a) - date(b)) * (query.sort === "oldest" ? 1 : -1)) ||
        String(a.id).localeCompare(String(b.id)),
    );
  const pages =
    config.loading === "all"
      ? 1
      : Math.max(1, Math.ceil(filtered.length / config.perPage));
  const current = Math.min(
    pages,
    Number.isFinite(query.page) ? Math.max(1, query.page) : 1,
  );
  const offset =
    config.loading === "pagination" ? (current - 1) * config.perPage : 0;
  const limit =
    config.loading === "all"
      ? filtered.length
      : config.loading === "pagination"
        ? config.perPage
        : current * config.perPage;
  return {
    items: filtered.slice(offset, offset + limit),
    source: scoped,
    total: filtered.length,
    pages,
    current,
    hasMore: offset + limit < filtered.length,
  };
}
export function archiveUrl(
  path: string,
  search: string,
  hash: string,
  query: ArchiveQuery,
  definition: ArchiveDefinition,
  config: ArchiveConfig,
) {
  const params = new URLSearchParams(search),
    args = archiveArgs(definition);
  for (const key of [
    args.page,
    args.sort,
    args.search,
    ...Object.values(args.filters),
  ])
    params.delete(key);
  if (query.page > 1) params.set(args.page, String(query.page));
  if (
    config.showSort &&
    config.source !== "manual" &&
    query.sort !== config.sort
  )
    params.set(args.sort, query.sort);
  if (config.search && query.search) params.set(args.search, query.search);
  for (const filter of config.filters.filter((filter) => filter.enabled))
    if (query.filters[filter.name]?.length)
      for (const value of query.filters[filter.name])
        params.append(args.filters[filter.name], value);
  return path + (params.size ? "?" + params : "") + hash;
}
export function archiveCount(
  template: string,
  total: number,
  page: number,
  pages: number,
) {
  return template.replace(/\{(total|page|pages)\}/g, (_, key) =>
    String({ total, page, pages }[key as "total"]),
  );
}

/** UI visibility follows capabilities, while all stored text remains intact across mode changes. */
export function archiveLabelKeys(
  config: ArchiveConfig,
): (keyof ArchiveLabels)[] {
  const keys: (keyof ArchiveLabels)[] = ["results", "empty"];
  const filters = config.filters.filter((filter) => filter.enabled);
  if (
    filters.some((filter) => ["buttons", "select", "radio"].includes(filter.ui))
  )
    keys.push("all");
  if (filters.length || config.search) keys.push("reset");
  if (config.search) keys.push("search");
  if (config.source !== "manual" && config.showSort)
    keys.push("sort", "newest", "oldest", "title", "titleDesc");
  if (config.loading === "pagination")
    keys.push("pages", "previous", "next", "page");
  if (config.loading === "show-more" || config.loading === "lazyload")
    keys.push("more");
  return keys;
}
