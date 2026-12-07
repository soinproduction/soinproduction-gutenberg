# Подход к разработке темы

## Три владельца кода

KIT отвечает за поведение компонентов, поля, редактор, медиа, повторители, Drag/Cols, `only`, подключение зависимостей и дополнительные модули. Изменения библиотеки делаем в её каноническом репозитории и доставляем npm-релизом. `frontend/kit` и `node_modules` не редактируем.

KIT содержит общие CMS, редактор, рендеринг, маршруты, SEO и сборку. Boilerplate оставляет только проектные секции, компоненты, стили, токены, конфигурацию и PHP бизнес-логику. Карта владения находится в npm-пакете: starter/map.json.

Проект отвечает за секции, дизайн, анимации, иллюстрации, контент, типы записей, связи и бизнес-правила. Данные CMS не входят в boilerplate. Подключение модулей и дизайн-токены — конфигурация проекта.

## Секции: одна разметка для редактора и сайта

Создание: `npm run new:section -- example` из `frontend`. Основная форма — `section(meta, () => (...))` в `src/sections/section-example/section.tsx`. Метаданные — рядом в `section.json`. Предпросмотр — рядом в `preview.webp` или `preview.svg`.

Шапки делаем через Drag и Cols. Колонка по умолчанию может занимать всю строку; редактор может добавлять колонки и менять ширину. Доступны accent, heading, description, стандартный Gutenberg list и buttons. Не заменяем обычный текстовый список повторителем KIT `List`.

```tsx
import { Section, Drag, Cols, Text, Heading, Buttons, section } from '@kit';
import meta from './section.json';

export default section(meta, () => (
  <Section className="bg-background py-section text-foreground">
    <div className="mx-auto max-w-7xl px-gutter">
      <Drag name="intro" label="Section heading" grid={24} mobileGrid={1}
        gap={0} allow={['core/list']}
        className="grid grid-cols-[repeat(var(--site-flow-columns),minmax(0,1fr))] gap-4">
        <Cols name="intro" label="Content" span={24}>
          <Text name="accent" label="Accent" order={10} />
          <Heading name="heading" label="Heading" level={2} order={20} />
          <Text name="description" label="Description" order={30} initial={false} />
          <Buttons name="actions" label="Buttons" order={40} max={2} initial={false} />
        </Cols>
      </Drag>
    </div>
  </Section>
));
```

`initial={false}` оставляет элемент доступным для добавления, но не вставляет его в начальную композицию. `order` управляет порядком полей/контролов в админке, а не CSS-порядком на сайте. Сохранённые `name`, slug блока, ключи и связи считаем публичным контрактом. При изменении структуры populated-секции переносим значения и InnerBlocks отдельной идемпотентной миграцией с резервной копией.

Переиспользуемую React-разметку держим в `src/components/<name>/component.tsx`, импортируем напрямую. Не создаём для обычного React-компонента schema/editor/PHP-файлы и пустой CSS. Редактируемые поля оставляем видимыми в декларативной разметке секции либо передаём children. Stateful-поведение выносим в дочерние компоненты.

## Повторители и записи

`List` — локальные повторяемые элементы секции. Поля и их настройки принадлежат своему Item: картинка, заголовок, описание и ссылка должны редактироваться внутри этого элемента, а не отдельными глобальными панелями.

`Records` — выбор существующих записей CMS. Тип записи, правила публичности, связи, редактор карточки и источник данных принадлежат проекту. Не копируем политику Results/Reviews одного сайта в другой. Перед решением о CPT проверяем, нужны ли переиспользование данных, публичные страницы и архивы.

Обычная ссылка оформляется `Link`; для действий/группы CTA используем `Button`/`Buttons`. Редактор и фронт должны показывать одно оформление. Свойства компонентов сверяем с документацией установленной версии KIT; не дублируем большой список пропсов в документации проекта.

## Только админка / только фронт

На HTML/SVG-тегах работает `only="admin"` или `only="front"`; нужны `jsxOnly: true` и JSX runtime KIT, подключаемые подготовкой проекта. Такой тег вместе с его детьми отсутствует в другом окружении — это не CSS-скрытие и не снятие только обёртки. Не прячем внутри admin-only контейнера контент, который должен быть на сайте.

`className` используется в общей разметке. `adminClassName` и `frontClassName` применяем по назначению. Для размещения админских инструментов используем scoped-стили, например на `List`:

```tsx
adminClassName="[&>.site-editor-row>.site-button-tools]:top-0! [&>.site-editor-row>.site-button-tools]:right-0!"
```

Позиционирование через CSS принадлежит контейнеру компонентов. Атрибут на произвольном `<article>` сам по себе не становится настройкой инструмента KIT.

## CSS и размеры

Обычные отступы, сетку, типографику, цвета и hover задаём Tailwind-классами в общей JSX-разметке. `theme.json` — источник токенов, генерация — через `npm run connect`. Калибровка: site root 62.5%, размеры в rem, физические брейкпоинты — из `theme.json → kit.responsive`. На wp-admin размер корневого шрифта сайта не переносим.

`sectionStyles: "isolated"` компилирует CSS рядом с секцией и ограничивает селекторы её корнем; стили подключаются по manifest только для присутствующих на странице секций. Сложные keyframes, SVG/motion и специальные стили интеграции допустимы рядом с компонентом. Сбросы, шрифты, токены и общие утилиты — в общем entry. Не импортируем CSS всех секций вручную и не правим generated-файлы.

Не используем общие `.card`, `.title`, `article` для изменения соседних секций. Декоративную рамку, underline и progress по возможности позиционируем абсолютно внутри `relative`-контейнера, чтобы hover/анимация не меняли высоту. SVG: корректный viewBox, учёт stroke на краях, отсутствие обрезания рамки.

## Анимации

Начальное скрытое состояние задаём в загруженном CSS до первого кадра, а не после инициализации JS. Иначе получается «видно → исчезло → появилось». Наблюдатель включает появление один раз; новые элементы после «Показать ещё» тоже должны подключаться. Предусматриваем reduced motion, отсутствие JS и паузу анимации; статический результат остаётся доступным. Не скрываем редактируемый контент в Gutenberg. Счётчики и прочие эффекты проверяем после разделения CSS.

## Проверка и обновления

- Перед изменениями проверяем существующие правки; сохраняем их и публичные ключи.
- `npm run connect` генерирует зависимости и реестры. Секции не перечисляем вручную.
- Типы: `npm run typecheck`; поведение: относящиеся к изменению тесты; сборки: `npm run build` и `npm run build:wordpress`.
- После смены host/routing: `npm run test:routes` проверяет реальные HTTP-статусы и initial HTML на временном CMS fixture без изменения WordPress.
- В браузере сверяем фронт и редактор, адаптив, hover, first paint и reduced motion. Если CMS недоступна, явно фиксируем непроверенную часть.
- Модули активируем только при необходимости. Старые копии KIT, seed-скрипты, fixture-контент, `.env`, кеши и build-output не экспортируем как boilerplate.

### Shared section reveal

`<Section motion>` enables the Kit reveal (32px rise and fade). Mark independent groups with `data-motion`; without markers a Drag/Cols layout reveals each outer column independently, otherwise the section is one reveal target. Nested columns stay in their outer group. Viewport entry uses an 8% intersection threshold and a 32px bottom inset. The editor, reduced-motion preference, missing browser support and initial viewport keep content visible. Added or replaced targets are observed without replaying revealed nodes, including stable portal moves. `data-motion-delay` or `--site-motion-delay` sets an optional delay in milliseconds. Hero entrances and continuous Marquee motion stay project-owned. New section scaffolds include `motion`; omit it or use `motion={false}` to disable. PHP sections and React use the same controller.

### Shared text and icon appearance

Text fields and grouped/repeater headings have a compact color-settings action beside their sidebar field label; the theme palette and Reset expand in the inspector layout only when that action is opened, pushing subsequent fields down without an overlay. Standalone Text elements expose the same action in a compact inspector row. A standalone Heading shows its color palette directly in the Heading panel alongside HTML tag and Heading style, with no separate color disclosure. Every `<Icon>` has an independent color action. Color overrides live in per-field metadata and keep original content/icon fields intact. Existing authored/stored decoration settings remain compatible; use `<Text name="description" decoration="line" decorationColor="accent" />` for an authored default. Do not hand-build a special line wrapper for a single description. Eyebrow groups use the same Icon/Text primitives and controls across sections.

A Drag section exposes one insertion choice per semantic kind/label. Palette-specific block names remain registered for saved content but are hidden from the inserter. In a sync group the common choices are available in every column; duplicate labels such as Description collapse to one choice without removing existing content.

### Inline icons and text colors

Use the block toolbar **Inline icon** in Text, Heading, button labels and native text blocks. Pick an icon from the configured CMS catalogue and an independent palette color. Select the object to edit or remove it. Content stores only the icon ID and color; editor, Next and WordPress resolve the same current catalogue. Use **Highlight** to color selected words; the appearance panel sets the whole field color. Sidebar Decoration/Line controls are retired; legacy Text decoration props and stored overrides remain render-compatible. New authored content should insert a Dash icon at the cursor instead.


Inline icon editing uses the **Inline icon** button in the block toolbar, matching the list icon dropdown. A text caret starts a new insertion at that exact position; an actually selected icon opens its own editing controls. Each window targets one icon: choosing a catalogue item inserts it once, then further icon/color changes update that same object until the window closes. There are no groups, numbered previews or Add icon action inside the popup. Click/select another icon or place the caret elsewhere before reopening the toolbar button. The target stays pinned while focus moves into its picker or palette. **Reset** belongs at the right of setting labels; use core/editor/reset rather than ad hoc reset links.

Native core/list and core/list-item use their existing list/item marker icon controls. The inline icon format exposes neither inspector nor text toolbar actions for these block contexts; existing content remains render-compatible.

### Configurable archives

Use `Archive` for a public site collection, with card markup directly inside `Records`. The section author supplies allowed filter sources; the page editor can enable/reorder them and choose Buttons, Select, Checkboxes, Radio or Multi-select. Archive settings appear directly in native inspector panels: display, content, filters and text. Loading uses the same CollectionDisplaySettings control as List, including its icon tiles and load-more button appearance. No modal or canvas settings button is rendered. No root field is needed for each UI label. `defaults` are authored defaults; the one saved object (the Archive `name`) stores overrides. Empty filter arrays and disabled rows are intentional and preserved. Reset uses the shared setting-label action.

```tsx
<Archive name="archive" type="post" locale="uk"
  filters={[{ name: 'category', field: 'category', label: 'Теми', adminLabel: 'Topics', ui: 'buttons' }]}
  defaults={{ perPage: 6, loading: 'pagination' }}>
  <ArchiveFilters />
  <ArchiveSortControl />
  <ArchiveSearch />
  <ArchiveStatus />
  <ArchiveResults name="articles">
    <Records name="articles" type="post">
      <article><RecordLink><RecordTitle as="h2" /><RecordExcerpt /></RecordLink></article>
    </Records>
  </ArchiveResults>
  <ArchivePagination />
</Archive>
```

`collection` overrides the default `type + 's'` site-data key. Filter `field` supports a scalar, array or dotted record path; `options` supplies explicit values/labels. `scope` restricts the base records independently of visitor filters. `queryPrefix` isolates multiple archives on one page; explicit `pageArg`/`sortArg`/`searchArg` and per-filter `queryArg` support existing URLs. Query names must be unique. Repeated query args carry multiple values, preserving commas in labels/IDs. Unknown parameters and hashes are kept; history/back/reload work. The page record supplies the initial SSR path/query. Editor preview changes never rewrite wp-admin history.

The editor can choose all public records or a manual ordered subset. Manual selection uses the same RelationshipPicker as Records (search, image previews, Available/Selected lists and pointer/keyboard reordering). Inspector layout CSS belongs in admin-ui/editor.css, because the WordPress inspector is outside the scoped site canvas. Manual order takes priority over sorting. `loading` is `pagination`, `show-more`, `lazyload` or `all`; the first three use `perPage`. Load-more/infinite modes progressively reveal the supplied public collection, with a normal link fallback; they do not invent a server query endpoint or fetch private/unavailable records. Projects requiring server-side catalogue queries should supply that public collection through their CMS integration. Search is opt-in. `labels` supplies website-language defaults; text overrides appear in the Archive text inspector panel only when relevant to the active mode: page captions for pagination, fallback load-more text for infinite scroll, search/sort/filter captions only while those controls are enabled. Load-more button text/style/icon live with the shared loading settings. Hidden settings are retained when switching modes. Styling hooks live on each control component; source policies and card design remain project-owned. Generic archive behavior never assumes a post type, taxonomy, route, ACF key or language.

Archive visitor filters and sorting use the shared ui Select, MultiSelect, Checkbox and RadioGroup controls. Inspector dropdowns use ui SelectControl rather than WordPress/native selects. MultiSelect keeps its popup open while choices update and shares Checkbox styling; theme classes stay on triggers, never on the radio/checkbox indicators.


### Collection layout motion

ArchiveResults enables shared layout motion on its matching Records by default. Remaining cards move to their new grid positions on filtering/sorting; added cards appear in 220ms and removed cards fade in 140ms, with a 260ms move. Load-more uses the same entry behavior. Initial rendering and offscreen section reveals keep their existing behavior. No extra card wrappers or changes to stored content/relationships are added. Motion is disabled in Gutenberg, for prefers-reduced-motion and when browser animation APIs are absent. Rapid updates interrupt active effects. Exiting cards are inert/aria-hidden. Use `<ArchiveResults motion={false}>` to opt out, or `<Records motion>` to opt an ordinary collection in. Each Records template should use ordinary keyed React content; the controller animates its existing direct DOM children. Core collection motion uses AutoAnimate for DOM reconciliation, a shared transform/opacity-only plugin and explicit observer cleanup.

Standalone Text exposes one theme-preset Text size control. A stored `__textStyles[field].fontSize` overrides the authored font size; Reset removes only that override. The optional `fontSize` prop supplies an authored theme preset default. Existing Text classes, values, colors and legacy element names remain valid. Use one Text insertion label for narrative body, introduction, description and captions; retain distinct labels only for a distinct semantic component such as Eyebrow.

Projects may restrict the standalone Text size menu through `configureEditor({textSizes: {small: 'Small', '': 'Default', large: 'Large'}})`. Keys are existing theme font-preset slugs; the empty key resets to the authored section size. This filters editor choices only: theme tokens and saved overrides remain intact. Keep the project map in its theme configuration and configure it in the project editor entry before mounting.

For a fixed global scale, configure only named presets, for example `textSizes: {small: 'Small', medium: 'Medium', large: 'Large'}`, and author `<Text fontSize="medium" />` (using actual theme slugs). The inspector highlights the authored size when no override is saved; Reset removes the override and selects that default. An empty-key Default option is optional, not required. Each named choice always resolves to the same global theme token in every section.


Column inspectors expose **Column gap** for horizontal spacing between columns of the owning Drag area. It is shared across its columns (and synchronized areas of one group), supports px/rem/em/%, and Reset restores the authored design without changing vertical spacing. The optional override is stored in scoped `__drag` metadata, separately from content and placement. Large values are constrained by the available grid width. Column drops retain the native block names/data and respect move/insertion locks.
