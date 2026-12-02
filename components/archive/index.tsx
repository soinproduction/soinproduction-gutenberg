"use client";
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type MouseEvent,
  type ReactNode,
  type RefObject,
} from "react";
import { CollectionMotionContext } from "../../core/ui/collection-motion.js";
import { Select } from "../../ui/select.js";
import { MultiSelect } from "../../ui/multi-select.js";
import { Checkbox } from "../../ui/checkbox.js";
import { RadioGroup, RadioItem } from "../../ui/radio-group.js";
import type { ViewClasses } from "../../core/fields/view-classes.js";
import { ButtonLabel } from "../../core/icons/button.js";
import { buttonClasses } from "../../core/ui/button-appearance.js";
import { useIsEditor, useSite } from "../../core/content/context.js";
import {
  Field,
  FieldScope,
  useField,
  useFieldScope,
} from "../../core/fields/render.js";
import { kit, useClasses, type Props } from "../../shared/index.js";
import {
  archiveArgs,
  archiveCount,
  archiveLabels,
  archiveOptions,
  archiveResults,
  archiveUrl,
  normalizeArchive,
  readArchiveQuery,
  sortModes,
  type ArchiveConfig,
  type ArchiveDefinition,
  type ArchiveLabels,
  type ArchiveQuery,
} from "./model.js";
export type {
  ArchiveConfig,
  ArchiveDefinition,
  ArchiveFilter,
  ArchiveLabels,
} from "./model.js";
type Definition = ArchiveDefinition & {
  type: string;
  collection?: string;
  labels?: Partial<ArchiveLabels>;
};
type State = ReturnType<typeof archiveResults> & {
  config: ArchiveConfig;
  definition: Definition;
  labels: ArchiveLabels;
  query: ArchiveQuery;
  editor: boolean;
  resultsRef: RefObject<HTMLDivElement | null>;
  href: (patch: Partial<ArchiveQuery>) => string;
  navigate: (
    patch: Partial<ArchiveQuery>,
    event?: MouseEvent<HTMLAnchorElement>,
    append?: boolean,
  ) => void;
};
const Context = createContext<State | null>(null);
export function useArchive() {
  const archive = useContext(Context);
  if (!archive) throw new Error("Archive controls require an Archive parent.");
  return archive;
}
const readSearch = (search: string) => {
  const params = new URLSearchParams(search);
  return Object.fromEntries(
    [...new Set(params.keys())].map((key) => [
      key,
      params.getAll(key).length > 1 ? params.getAll(key) : params.get(key),
    ]),
  );
};
/** A configurable archive of an existing public collection. Card markup stays in Records. */
export const Archive = Object.assign(
  kit<Props & Definition & { children: ReactNode }>(
    "archive",
    (props) => ({
      type: "custom",
      control: "archive-builder",
      label: props.label ?? "Archive",
      settings: false,
      defaultValue: {},
      controlOptions: {
        definition: {
          type: props.type,
          collection: props.collection,
          filters: props.filters,
          defaults: props.defaults,
          labels: props.labels,
        },
      },
    }),
    (props) => <ArchiveProvider {...props} />,
  ),
  { wraps: true },
);
function ArchiveProvider({
  children,
  name,
  className,
  ...definition
}: Props & Definition & { name: string; children: ReactNode }) {
  const field = useField(name),
    site = useSite(),
    scope = useFieldScope(),
    editor = useIsEditor();
  const config = normalizeArchive(field.value, definition);
  archiveArgs(definition);
  const [raw, setRaw] = useState<Record<string, unknown>>(
    editor ? {} : site.query ?? {},
  );
  const [location, setLocation] = useState({
    path: scope.record?.url || site.archives?.[definition.type]?.url || "/",
    search: new URLSearchParams(
      Object.entries(site.query ?? {}).flatMap(([key, value]) =>
        (Array.isArray(value) ? value : [value]).map((value) => [
          key,
          String(value),
        ]),
      ),
    ).toString(),
    hash: "",
  });
  const resultsRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (editor) return;
    const read = () => {
      setRaw(readSearch(window.location.search));
      setLocation({
        path: window.location.pathname,
        search: window.location.search,
        hash: window.location.hash,
      });
    };
    read();
    window.addEventListener("popstate", read);
    window.addEventListener("site:archive-query", read);
    return () => {
      window.removeEventListener("popstate", read);
      window.removeEventListener("site:archive-query", read);
    };
  }, [editor]);
  const query = readArchiveQuery(raw, definition, config);
  const result = archiveResults(
    site[definition.collection ?? definition.type + "s"] ?? [],
    definition,
    config,
    query,
  );
  const next = (patch: Partial<ArchiveQuery>) => ({
    ...query,
    page: result.current,
    ...patch,
  });
  const href = (patch: Partial<ArchiveQuery>) =>
    archiveUrl(
      location.path,
      location.search,
      location.hash,
      next(patch),
      definition,
      config,
    );
  const navigate: State["navigate"] = (patch, event, append = false) => {
    if (
      event &&
      (event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey ||
        event.button !== 0)
    )
      return;
    event?.preventDefault();
    const url = href(patch),
      parsed = new URL(url, "http://archive.local");
    setRaw(readSearch(parsed.search));
    if (!editor) {
      window.history.pushState(window.history.state, "", url);
      window.dispatchEvent(new Event("site:archive-query"));
    }
    if (
      !editor &&
      !append &&
      patch.page !== undefined &&
      patch.page !== result.current
    )
      requestAnimationFrame(() => {
        resultsRef.current?.focus({ preventScroll: true });
        resultsRef.current?.scrollIntoView({
          block: "start",
          behavior: "instant",
        });
      });
  };
  return (
    <Context.Provider
      value={{
        ...result,
        config,
        definition,
        labels: { ...archiveLabels, ...definition.labels, ...config.labels },
        query,
        editor,
        resultsRef,
        href,
        navigate,
      }}
    >
      <div className={className} data-site-archive={name}>
        <Field name={name} />
        {children}
      </div>
    </Context.Provider>
  );
}
export function ArchiveFilters(
  props: ViewClasses & { controlClassName?: string; activeClassName?: string },
) {
  const className = useClasses(props),
    { controlClassName, activeClassName } = props;
  const { config, definition, source, query, labels, navigate, href } =
    useArchive();
  if (!config.filters.some((filter) => filter.enabled)) return null;
  return (
    <div className={className ?? "site-archive-filters"}>
      {config.filters
        .filter((filter) => filter.enabled)
        .map((filter) => {
          const original = definition.filters!.find(
            (item) => item.name === filter.name,
          )!;
          const choices = archiveOptions(source, original),
            selected = query.filters[filter.name] ?? [];
          const change = (values: string[]) =>
            navigate({
              filters: { ...query.filters, [filter.name]: values },
              page: 1,
            });
          const toggle = (value: string) =>
            change(
              selected.includes(value)
                ? selected.filter((item) => item !== value)
                : [...selected, value],
            );
          return (
            <fieldset
              className={"site-archive-filter is-" + filter.ui}
              key={filter.name}
            >
              <legend>{filter.label}</legend>
              {filter.ui === "buttons" ? (
                <div className="site-archive-options">
                  {[{ value: "", label: labels.all }, ...choices].map(
                    (option) => {
                      const active = option.value
                        ? selected.includes(option.value)
                        : !selected.length;
                      const patch = {
                        filters: {
                          ...query.filters,
                          [filter.name]: option.value ? [option.value] : [],
                        },
                        page: 1,
                      };
                      return (
                        <a
                          className={
                            (controlClassName ?? "site-archive-control") +
                            (active
                              ? " " + (activeClassName ?? "is-active")
                              : "")
                          }
                          key={option.value}
                          href={href(patch)}
                          aria-current={active ? "true" : undefined}
                          onClick={(event) => navigate(patch, event)}
                        >
                          {option.label}
                        </a>
                      );
                    },
                  )}
                </div>
              ) : filter.ui === "select" ? (
                <Select
                  className={controlClassName}
                  aria-label={filter.label}
                  options={[{ value: "", label: labels.all }, ...choices]}
                  value={selected[0] ?? ""}
                  onValueChange={(value) => change(value ? [value] : [])}
                />
              ) : filter.ui === "multiselect" ? (
                <MultiSelect
                  className={controlClassName}
                  aria-label={filter.label}
                  placeholder={labels.all}
                  options={choices}
                  value={selected}
                  onValueChange={change}
                />
              ) : filter.ui === "radio" ? (
                <RadioGroup
                  className="site-archive-options"
                  aria-label={filter.label}
                  name={archiveArgs(definition).filters[filter.name]}
                  value={selected[0] ?? ""}
                  onValueChange={(value) => change(value ? [value] : [])}
                >
                  {[{ value: "", label: labels.all }, ...choices].map((option) => (
                    <label key={option.value} className="site-archive-choice">
                      <RadioItem value={option.value} />
                      {option.label}
                    </label>
                  ))}
                </RadioGroup>
              ) : (
                <div className="site-archive-options">
                  {choices.map((option) => (
                    <label key={option.value} className="site-archive-choice">
                      <Checkbox
                        name={archiveArgs(definition).filters[filter.name]}
                        value={option.value}
                        checked={selected.includes(option.value)}
                        onCheckedChange={() => toggle(option.value)}
                      />
                      {option.label}
                    </label>
                  ))}
                </div>
              )}
            </fieldset>
          );
        })}
    </div>
  );
}
export function ArchiveSortControl(
  props: ViewClasses & { controlClassName?: string },
) {
  const className = useClasses(props),
    { controlClassName } = props;
  const { config, query, labels, navigate } = useArchive();
  return config.showSort && config.source !== "manual" ? (
    <label className={className ?? "site-archive-sort"}>
      {labels.sort}
      <Select
        className={controlClassName}
        aria-label={labels.sort}
        value={query.sort}
        onValueChange={(sort) => navigate({ sort: sort as ArchiveQuery["sort"], page: 1 })}
        options={sortModes.map((value) => ({
          value,
          label: { newest: labels.newest, oldest: labels.oldest, title: labels.title, "title-desc": labels.titleDesc }[value],
        }))}
      />
    </label>
  ) : null;
}
export function ArchiveSearch(props: ViewClasses) {
  const className = useClasses(props);
  const { config, query, labels, navigate } = useArchive();
  const [text, setText] = useState(query.search);
  useEffect(() => setText(query.search), [query.search]);
  return config.search ? (
    <form
      role="search"
      className={className ?? "site-archive-search"}
      onSubmit={(event) => {
        event.preventDefault();
        navigate({ search: text, page: 1 });
      }}
    >
      <label>
        <span className="screen-reader-text">{labels.search}</span>
        <input
          type="search"
          className="site-archive-control"
          value={text}
          placeholder={labels.search}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              navigate({ search: text, page: 1 });
            }
          }}
        />
      </label>
      <button
        type="button"
        onClick={() => navigate({ search: text, page: 1 })}
        className="site-archive-control"
      >
        {labels.search}
      </button>
    </form>
  ) : null;
}
export function ArchiveStatus(props: ViewClasses) {
  const className = useClasses(props);
  const { labels, total, current, pages } = useArchive();
  return (
    <p
      role="status"
      aria-live="polite"
      aria-atomic="true"
      className={className}
    >
      {archiveCount(labels.results, total, current, pages)}
    </p>
  );
}
export function ArchiveReset(props: ViewClasses) {
  const className = useClasses(props);
  const { config, labels, href, navigate } = useArchive(),
    patch = {
      filters: Object.fromEntries(
        config.filters.map((filter) => [filter.name, []]),
      ),
      search: "",
      sort: config.sort,
      page: 1,
    };
  return (
    <a
      className={className ?? "site-archive-control"}
      href={href(patch)}
      onClick={(event) => navigate(patch, event)}
    >
      {labels.reset}
    </a>
  );
}
/** Supply the active page to an ordinary Records child, keeping its record context/edit links. */
export function ArchiveResults(
  props: ViewClasses & {
    name: string;
    children: ReactNode;
    emptyClassName?: string;
    motion?: boolean;
  },
) {
  const className = useClasses(props),
    { name, children, emptyClassName, motion = true } = props;
  const scope = useFieldScope(),
    { items, total, labels, resultsRef, editor } = useArchive();
  const field = scope.schema.find((field) => field.name === name);
  const collection = field?.collection ?? (field?.postType ?? "post") + "s";
  return (
    <div
      ref={resultsRef}
      tabIndex={-1}
      className={className ?? "site-archive-results"}
    >
      <FieldScope
        {...scope}
        site={{ ...scope.site, [collection]: items }}
        value={{ ...scope.value, [name]: items.map((item) => item.id) }}
        resolvedValue={undefined}
        edit={
          scope.edit
            ? (props) => (props.name === name ? null : scope.edit!(props))
            : undefined
        }
      >
        <CollectionMotionContext.Provider value={{ name, enabled: motion && !editor }}>
          {children}
        </CollectionMotionContext.Provider>
      </FieldScope>
      {!total && (
        <div className={emptyClassName ?? "site-archive-empty"}>
          <p>{labels.empty}</p>
          <ArchiveReset />
        </div>
      )}
    </div>
  );
}
export function ArchivePagination(
  props: ViewClasses & { controlClassName?: string; activeClassName?: string },
) {
  const className = useClasses(props),
    { controlClassName, activeClassName } = props;
  const { config, labels, current, pages, hasMore, editor, href, navigate } =
      useArchive(),
    sentinel = useRef<HTMLDivElement>(null);
  const navigateRef = useRef(navigate);
  navigateRef.current = navigate;
  useEffect(() => {
    if (
      editor ||
      config.loading !== "lazyload" ||
      !hasMore ||
      !sentinel.current ||
      typeof IntersectionObserver === "undefined"
    )
      return;
    let used = false;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!used && entries.some((entry) => entry.isIntersecting)) {
          used = true;
          navigateRef.current({ page: current + 1 }, undefined, true);
        }
      },
      { rootMargin: "100px" },
    );
    observer.observe(sentinel.current);
    return () => observer.disconnect();
  }, [editor, config.loading, hasMore, current]);
  const control = controlClassName ?? "site-archive-control";
  if (config.loading === "all" || pages < 2) return null;
  if (config.loading !== "pagination")
    return hasMore ? (
      <div ref={sentinel} className={className ?? "site-archive-pagination"}>
        <a
          className={
            config.loading === "show-more" && config.button?.style
              ? buttonClasses("is-style-studio-" + config.button.style)
              : control
          }
          href={href({ page: current + 1 })}
          onClick={(event) => navigate({ page: current + 1 }, event, true)}
        >
          <ButtonLabel
            attributes={{
              metadata:
                config.loading === "show-more"
                  ? {
                      siteButtonIcon: config.button?.icon,
                      siteButtonIconPosition: config.button?.iconPosition,
                    }
                  : {},
            }}
          >
            {config.loading === "show-more"
              ? config.button?.text ?? labels.more
              : labels.more}
          </ButtonLabel>
        </a>
      </div>
    ) : null;
  const numbers =
    pages <= 9
      ? Array.from({ length: pages }, (_, i) => i + 1)
      : [
          ...new Set(
            [1, current - 1, current, current + 1, pages].filter(
              (page) => page > 0 && page <= pages,
            ),
          ),
        ];
  return (
    <nav
      aria-label={labels.pages}
      className={className ?? "site-archive-pagination"}
    >
      {current > 1 ? (
        <a
          className={control}
          href={href({ page: current - 1 })}
          aria-label={labels.previous}
          onClick={(event) => navigate({ page: current - 1 }, event)}
        >
          ←
        </a>
      ) : (
        <span
          className={control}
          aria-disabled="true"
          aria-label={labels.previous}
        >
          ←
        </span>
      )}
      {numbers.map((page, index) => (
        <span className="site-archive-page" key={page}>
          {index > 0 && numbers[index - 1] < page - 1 && (
            <span aria-hidden="true">…</span>
          )}
          <a
            className={
              control +
              (current === page ? " " + (activeClassName ?? "is-active") : "")
            }
            href={href({ page })}
            aria-label={`${labels.page} ${page}`}
            aria-current={page === current ? "page" : undefined}
            onClick={(event) => navigate({ page }, event)}
          >
            {page}
          </a>
        </span>
      ))}
      {current < pages ? (
        <a
          className={control}
          href={href({ page: current + 1 })}
          aria-label={labels.next}
          onClick={(event) => navigate({ page: current + 1 }, event)}
        >
          →
        </a>
      ) : (
        <span className={control} aria-disabled="true" aria-label={labels.next}>
          →
        </span>
      )}
    </nav>
  );
}
