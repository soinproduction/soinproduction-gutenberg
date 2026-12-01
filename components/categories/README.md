# Categories

A taxonomy relationship using the same selection and ordering controls as Records. It stores term IDs; `manual` also allows local items with an editable title. Manual tabs do not create WordPress terms. The host supplies terms through `site.taxonomies[taxonomy]` (`id`, `title` or `name`, optional `description`, `count`, `slug`, `url`).

```tsx
<Accordion mode="tabs" firstOpen icon="">
  <Categories name="categories" taxonomy="category" manual className="contents">
    <AccordionItem>
      <AccordionTrigger><RecordTitle as="span" /></AccordionTrigger>
      <AccordionContent />
    </AccordionItem>
  </Categories>
</Accordion>
```

Children are the shared markup of one category or manual tab. Categories provides data and editing; Accordion provides tab behavior. Titles of linked categories follow the taxonomy. Manual titles are edited inline. This first element does not select or render posts inside a category.

## A single row of tabs

```tsx
<Categories name="categories" taxonomy="category" mode="tabs" manual
  className="inline-flex gap-2"
  itemClassName="rounded-full px-5 py-3 aria-selected:bg-primary">
  <RecordTitle as="span" />
</Categories>
```

This mode needs no Accordion or disclosure panels. Manual names are edited directly on their tab. Arrow keys, Home and End move between tabs; editing text retains the arrow keys for caret movement. Post content is outside the scope of this first selector.

## Independent content for each tab

Pass the tab-label template through `tab` and place fields in `children`:

```tsx
<Categories name="topics" taxonomy="category" mode="tabs" manual
  tab={<RecordTitle as="span" />}
  tabsClassName="inline-flex gap-2"
  contentClassName="mt-6">
  <Records name="articles" type="post" fromCategory manual>
    <article><RecordTitle /><RecordExcerpt /><RecordImage /></article>
  </Records>
</Categories>
```

Nested fields belong to each term or local tab, not to the section root. Saved IDs and local category objects retain their original shape. Child data is stored separately in `topicsContent`, keyed by `term:<taxonomy>:<id>` or `manual:<id>`. Reordering or renaming tabs preserves their data; removing and re-adding a term restores its selection. No taxonomy or post content is copied into the selection.

`Records fromCategory` filters its picker to posts whose taxonomy IDs include the current term. It still permits manual cards when `manual` is set. Within a local tab it forces manual cards and hides the available-post picker. Only the active tab mounts editor controls. The public document contains all panels, with inactive panels hidden. The host controls published/draft visibility in its record collections.
