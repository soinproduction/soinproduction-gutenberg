# soinproduction-gutenberg

[Справочник компонентов](https://soinproduction.github.io/soinproduction-gutenberg/) · [Паттерн компонентов](docs/PATTERN.md)


Portable React / WordPress components with their field engine, editors, PHP rendering, administration UI and module assets.

```sh
npm install soinproduction-gutenberg react react-dom
```

```tsx
import {Background, Heading, Section} from 'soinproduction-gutenberg';
```

The npm package includes compiled ESM, TypeScript declarations, source templates, PHP, CSS and browser/admin assets. React and React DOM are peers. Next is an optional peer used only by the Next adapter.

## WordPress project preparation

The project owns authored sections/components/styles, theme tokens, language, configuration, content and business PHP. Kit owns CMS/editor/rendering/routing/SEO infrastructure, build tools, generic checks and neutral starter templates.

For the existing declarative theme architecture, add this to the frontend's `package.json`:

```json
{"scripts":{"kit:prepare":"soinproduction-kit prepare"}}
```

Run preparation before the editor/site builds. This materializes an npm-managed `kit/` source tree from the installed version and generates the project's connections there. It does not modify `node_modules`. Subsequent preparations refresh the managed source from the installed package, so change reusable code in this repository rather than in the generated copy.

An existing hand-maintained `kit/` is never overwritten. Move it aside when migrating to the npm dependency.

The host supplies:

- `theme.json → kit.responsive`: `breakpoints`, `media.columns` and `layoutIgnore`.
- `theme.json → kit`: enabled global modules and editor settings.
- `src/sections/section-*/section.tsx` and `section.json`: authored sections.
- Existing project content renderer and editor integration points when using legacy blocks.

Example `theme.json → kit`:

```json
{
  "modules": ["forms", "icons", "video-posters"],
  "editor": {"stylesheet":"app/globals.css"}
}
```

Point the host TypeScript aliases `@kit` and `@kit/*` to `kit/index.tsx` and `kit/*`; `@ui/*` to `kit/ui/*`; and `@forms/*` to `kit/modules/forms/frontend/*` where existing host code uses them. The generated source itself uses relative imports. Compile authored portable sections through the root `@kit` import so the WordPress compiler can substitute its markers.

Load `kit/wordpress/theme.php` once from the WordPress theme and supply module settings through host integration files. Deploy the managed kit's PHP and published assets along with the theme. Node is needed for preparation/building, not PHP request rendering.

## Automatic connections

Static imports/re-exports identify components. Each component's `manifest.json` describes transitive component dependencies, editor controls, PHP, styles, modules and assets. Preparation regenerates frontend/editor/PHP block registries and component connection files. Removing usage removes stale generated connections. No per-component project registry edits are needed.

New primitive kinds still need matching WordPress compiler/interpreter support; automatic discovery does not invent server rendering behavior.

## Structure

- `components/`: component-specific rendering, editing, metadata and server code.
- `core/`: fields, content, media, shared controls and utilities.
- `ui/`, `admin-ui/`: shared controls and administration design system.
- `modules/`: Forms, Booking, Icons, WebP Uploads, Video Posters and modal contexts.
- `adapters/`: WordPress and Next integration.
- `tooling/`: discovery, preparation, builds and generators.
- `generated/responsive.ts`: default responsive values for direct ESM use; host preparation replaces these with host values in the managed copy.

## Development and releases

```sh
npm ci
npm run check
npm pack --dry-run
```

CI checks types, isolated component-connection tests, package exports, PHP syntax and packaging. Push a matching `vX.Y.Z` tag to publish version `X.Y.Z` automatically. See [RELEASING.md](RELEASING.md) for one-time npm trusted-publisher setup.

Source is published without an open-source license grant (`UNLICENSED`).

## Project commands

Use the installed `soinproduction-kit` binary in npm scripts:

```json
{"scripts":{"dev":"soinproduction-kit dev","start":"soinproduction-kit start","create:component":"soinproduction-kit create component","create:section":"soinproduction-kit create section","create:layout":"soinproduction-kit create layout","new:section":"soinproduction-kit new section","render:module":"soinproduction-kit render"}}
```

`dev` and `start` select a free port automatically. Explicit `--port`/`-p` or `PORT` take precedence. Development propagates the actual origin to site/forms configuration and writes `build/next-server.json`; the Next PHP adapter loaded by `bootstrap.php` reads it for local frontend URLs. Public deployment URLs stay configured. Override the project-relative runtime path with `runtime.file` in `theme.json → kit`.

Generators prepare the installed kit automatically, then create the component schema, renderer, editor, PHP registration, styles and preview in the project. `new section` creates a declarative section. Use `--no-build` to generate without an editor build. `render` regenerates module markup from its schema. All commands accept `--project PATH`. The project owns component/section selection and optional `adapters.contentRenderer` / `adapters.editorAdapter` objects (`from`, `export`); portable defaults are provided. Preparation reuses unchanged package sources and refreshes generated connections without disturbing a running Next watcher.

## Кастомные типы записей

Выполните команду из корня темы или из её папки `frontend`.

```sh
npx soinproduction-kit create post-type case_study
```

В терминале команда задаст вопросы о формате, названиях, публичности, архиве,
адресе, таксономиях и блоке карточки. Enter принимает предложенное значение.
Файлы записываются после подтверждения. Для автоматизации передайте параметры
флагами или добавьте `--no-interactive`, чтобы применить значения по умолчанию.

```sh
npx soinproduction-kit create post-type case_study --collection \
  --label "Кейс" --plural-label "Кейсы" --taxonomies category,post_tag
```

Kit создаёт `inc/post-types/case_study.php`, подключает его в `inc/bootstrap.php`
и добавляет тип в `theme.json → kit`. Для коллекции Kit создаёт блок
`site/case-study-card` с описанием и изображением и фиксирует его в шаблоне записи.
`--block site/study-card` задаёт другое имя. Если такой блок уже существует в теме,
Kit использует его. После генерации пересоберите редактор обычной командой проекта
(`npm run build:editor` из `frontend` в Complex Studio).

```tsx
import { Records, RecordImage, RecordText, RecordTitle } from '@kit';

<Records name="caseStudies" type="case_study">
  <article>
    <RecordImage />
    <RecordTitle />
    <RecordText field="description" />
  </article>
</Records>
```

- `--public` и `--private` управляют отдельными страницами записей. Тип с `--collection` по умолчанию не имеет отдельных страниц, обычный тип публичен. Опубликованные записи обоих типов доступны в публичных данных Kit для вывода через `Records`.
- `--archive` включает архив публичного типа, `--rewrite case-studies` задаёт часть URL. После добавления или изменения публичного маршрута обновите правила постоянных ссылок в WordPress.
- `--taxonomies category,post_tag` привязывает существующие таксономии. Собственные таксономии и их параметры регистрируются через `register_taxonomy()`.
- `--label` и `--plural-label` задают названия в админке. Иконку, набор полей WordPress, полный набор лейблов и прочие параметры можно изменить в сгенерированном PHP.


Project scaffolding: create/new component writes only src/components/NAME/component.tsx; create/new section writes src/sections/section-NAME with declarative Kit fields and Tailwind markup, without Drag/Cols wrappers by default. Both commands accept a frontend or theme root. Explicit --schema retains legacy generators. No project sections or content are bundled.

### Heading tag and appearance

`Heading` keeps the HTML tag separate from its visual class. The tag accepts `h1`–`h6`, `p` and
`span`; the visual class accepts `h1`–`h6`. The editor exposes an independent native **HTML tag** selector and **Heading style** toggle group.
Each group supports arrow keys, Home/End and resetting to its section default.

```tsx
<Heading name="title" label="Title" tag="h3" textStyle="h1" />
```

This renders `<h3 class="h1">…</h3>`. Projects define the `.h1`–`.h6` typography in
their own theme tokens and Tailwind utilities. `level` remains supported, and
headings without `textStyle` retain their existing section classes. Editor choices
are saved separately under `__headings[fieldName]`; the text field stays a string.
The portable PHP renderer resolves the same tag, class and defaults as React.

### Isolated section styles

Set `"sectionStyles": "isolated"` in `theme.json → kit` to compile each section's `styles.css` into a hashed asset. Preparation emits `src/sections/styles.manifest.generated.json` and `public/kit/sections/`. Keep those public assets available alongside a deployed Next build. The shared stylesheet retains theme declarations; selectors and keyframes load per rendered section. Existing projects retain global imports unless they opt in.

The existing `Section` root receives `data-site-section="site/slug"`. Compiled selectors are guarded by that owner without increasing specificity; keyframe names are unique to the section. Document state ancestors such as `html[data-motion]` still work. Keep reset rules, fonts and global custom properties in the shared entry. Use unique names for section `@theme` tokens; global directives such as `@font-face`, `@property`, `@utility` and `@apply` are rejected inside isolated section styles.

In a custom React block renderer, look up the actual block name in the generated manifest and render `<link rel="stylesheet" href={asset.href} precedence="site-sections" />` beside its View. React hoists and deduplicates the stylesheet and waits for it before revealing the section. For WordPress browser islands use `site.runtime.sectionStyleBase + asset.file` when that base is supplied. Do not import every section stylesheet from a registry. Gutenberg receives all isolated section styles so newly inserted sections work immediately; the WordPress build copies the assets and enqueues only section names found in the current page and its layout slots, including synced blocks.

## View-specific native wrappers

Enable `"jsxOnly": true` in `theme.json → kit` and run Kit preparation once. It connects the Kit JSX runtime through the project's `jsxImportSource`. Existing consumers stay on their current runtime unless opted in; an unrelated custom runtime is never replaced automatically.

```tsx
<div only="admin" className="relative">
  <Background name="background" />
</div>
<a only="front" href="/services">
  <span>Services</span>
</a>
```

`only="admin"` keeps the native HTML/SVG tag in the Gutenberg canvas and unwraps it on the frontend. `only="front"` does the reverse. Children remain in both views; the attribute never appears in rendered HTML. This changes wrappers, not field names or saved data. Ordinary tags without `only` retain standard React behavior, including keys and refs. The production and development JSX runtimes and the portable PHP renderer share these semantics.

## Editor add-button coordinates

Every component with `buttonPosition` accepts exact edge coordinates as well as the existing alignment names:

```tsx
<List name="items" buttonPosition="top 0 left -20">...</List>
<Buttons name="actions" buttonPosition="bottom 8 right 0" />
<Cols name="intro" buttonPosition="top -28 right 4">...</Cols>
```

Bare numbers are pixels; explicit CSS units such as `px`, `rem`, `em` and `%` are supported. Negative values move the control outside its edge. Numeric coordinates use exact CSS insets without the legacy percentage translation; `top left` and the other existing alignments retain their current behavior. An omitted axis defaults to bottom/right at zero, and `center` centers horizontally. Offsets affect editor controls only, without changing saved content or frontend markup. Flow `Drag` also supports the same syntax through `toolbarPosition` (or `buttonPosition` when no toolbar position is specified).

## Plain links

`<Link name="action" label="Link" icon="custom:library:arrow" className="..." />` uses the same stored `{text, url, linkId, modalId, icon}` value as `Button`, with plain link presentation in both views. Existing values and field names stay intact when replacing a Button. Caption text edits on the canvas; the link control or Ctrl/Cmd+K edits the destination, and Ctrl/Cmd+Shift+K removes it. Section classes own its appearance.

### Settings order in the editor

Every public JSX component accepts `order?: number`. Lower values appear first inside the same Item or settings group; the default is `0`, and ties keep JSX order. Negative values are allowed. `order` does not change frontend DOM order, grid placement, stored field names or list item order. Structural components without their own settings do not add a sidebar panel.

```tsx
<List name="cards">
  <article>
    <Background name="image" order={10} />
    <Heading name="title" order={20} />
    <Text name="description" order={30} />
    <Link name="action" order={40} />
  </article>
</List>
```

The component reference includes all public JSX props, including inherited props. Its type table is regenerated from TypeScript before each documentation build. Run `node tooling/build-doc-props.mjs --check` to check it without writing files.


## Explicit project data

The site API contains WordPress metadata, shared layout blocks, media references, public page links and archive assignments. It does not create project post types, guess collection block names, read a theme settings function or load project collections. Project PHP registers its own post types and exports data explicitly:

```php
add_filter('site_public_data', function (array $data): array {
    $data['settings'] = (array) get_option('project_settings', []);
    $data['resources'] = collection_records('resource', 'site/resource-card');
    return $data;
});
```

`collection_records($postType, $blockName)` requires both arguments. It returns the saved block fields plus record identity and extra blocks, without injecting domain-specific fields or labels. The CLI generates this explicit integration in the theme. `postTypes` in `theme.json → kit` selects project types for the Kit editor; omitting project configuration creates no project collections. Optional icons, forms and booking modules contribute their data only when connected. Project-specific internal SEO documents use `site_seo_internal_document`.

Compose review carousels and pricing sections in the project using `Records`, `Slider`, `List` and their child primitives. KIT no longer ships the old project-specific review/pricing widgets or their automatic API collections. There are no compatibility aliases for these removed integrations.


## Record and editor API contracts

Every document's `record` contains `id`, `type`, `slug`, `url`, `title`, `excerpt` and `taxonomies` (a map of taxonomy names to term ID arrays), plus the project's saved `site_record` fields. Core identity always comes from WordPress, not from editable metadata. Linked cards and collection records use the same context. Projects decide which relationship fields to save; KIT does not guess them.

`GET /site/v1/site` contains public data only. Editor-only integrations use the `site_editor_data` filter and authenticated `GET /site/v1/editor/site`, which requires `edit_posts` and returns `Cache-Control: private, no-store`. Do not add editor catalogues or private data to `site_public_data`.

## Thin starter (0.2)

Use `soinproduction-kit export /absolute/new-directory` to create a neutral theme from package-owned templates. The current site's sections, settings and secrets are never copied. The export includes the local pinned npm archive, lock and `kit.lock.json` provenance. `starter/map.json` is the ownership map.

No project `src/lib`, `src/site`, registry files or scripts are needed. `prepare` writes all connections under `kit/generated`. `app` route files re-export `@kit/host/next/*`; the root layout, stylesheet and language stay project-owned. PHP entry files load `kit/wordpress/theme.php` and `kit/wordpress/template.php`. Common documentation and checks are shipped in `host/docs` and `host/checks`.

Commands: `prepare`, `build`, `build:editor`, `build:wordpress`, `dev`, `start`, `check`, `check:routes`, `check:cms`, `clean`, `export`. Projects may add their own `tests/*.test.mjs`; `check` runs them alongside the package's generic checks.

Optional custom integration: `editor.extensions` imports a project editor extension after the default entry; `editor.entry` replaces the entry; `editor.styles` adds editor CSS. `adapters.shell`, `adapters.contentRenderer`, and `adapters.editorAdapter` accept explicit `{from, export}` module references. Configure `editor.buttonStyles` as name/label objects. No project styles are registered implicitly.

The neutral starter stores Manrope and Unbounded locally with their licenses. Next loads them through next/font/local; WordPress uses theme.json fontFace and published build/assets/fonts. adminUi.locale optionally configures the admin/login/editor language while leaving the public locale unchanged. Shared custom admin controls have English labels.


### Inline record templates

`Records` accepts either ordinary JSX children or a render function with the current record. Use the function for record-dependent classes, attributes, numbers and arrays while keeping the complete card markup inside the collection:

```tsx
<Records name="items" type="item">
  {record => <article data-record-id={record.id} className={record.highlighted ? 'bg-muted' : 'bg-background'}>
    <RecordTitle />
    <RecordText field="description" />
  </article>}
</Records>
```

Record primitives keep the same current-record context in both forms. Selection stores IDs and preserves their order. A render function supplies presentation only; it does not declare editable section fields. An editor add tile renders with an empty record (`title`, `excerpt`, `index`), so guard optional arrays and nested values. Dynamic templates render in Next SSR and Gutenberg; WordPress mode uses the existing browser island because PHP cannot serialize JavaScript callbacks. Ordinary declarative JSX templates retain their existing PHP blueprint behavior.


### Synchronized Drag areas

Give multiple Drag areas in one section the same `sync` value (`true` uses the section's shared group). Each area needs its own name and each Cols palette needs a unique name. Synchronized areas use the same grid/mobileGrid/gap/maxCol and share one native Gutenberg block pool; existing first-area block names stay unchanged.

```tsx
<Drag name="heading" sync="layout" grid={18} mobileGrid={1} gap={0}>
  <Cols name="main" span={13}><Heading name="title" /></Cols>
</Drag>
<Drag name="footer" sync="layout" grid={18} mobileGrid={1} gap={0}>
  <Cols name="action" span={5}><Buttons name="actions" /></Cols>
</Drag>
```

A column's English aside `Area` control selects its default area or the area for the chosen screen range. Stored `syncArea` and `responsive[breakpoint].syncArea` route the whole column, including its elements. Each range is independent; removing a range's route restores the default. Normal Gutenberg operations still move child elements between columns in the common pool. Synchronization creates no copies of field data. Stable portal hosts move between areas while keeping mounted React state and focus. Guides and resize frames are shared across the areas of that section.

Enabling this on existing content requires a backed-up project migration: put the area's fields into its columns, assign stable `syncId` strings to columns, and set their default `syncArea` names. This is an explicit project data migration, never a library request-time rewrite. Sections using a single ordinary Drag keep their existing behavior. Default placement is available in Next SSR, with responsive portal routing enhanced in the browser. WordPress portable mode uses the existing browser island for synchronized areas; PHP does not execute the portal controller.

The editor's **Fit window** mode previews and edits the actual canvas breakpoint, including saved column and area overrides. A named device previews that independent screen range. **Default** in the column layout tabs explicitly edits the base layout on a wide canvas; returning to Fit window restores responsive preview. Column alignment and below-breakpoint full-row placement share the same stylesheet on React, PHP and Gutenberg.

### Shared section reveal

`<Section motion>` enables the Kit reveal (32px rise and fade). Mark independent groups with `data-motion`; without markers the section is one reveal target. The editor, reduced-motion preference, missing browser support and initial viewport keep content visible. Added or replaced targets are observed without replaying revealed nodes, including stable portal moves. `data-motion-delay` or `--site-motion-delay` sets an optional delay in milliseconds. Hero entrances and continuous Marquee motion stay project-owned. New section scaffolds include `motion`; omit it or use `motion={false}` to disable. PHP sections and React use the same controller.

### Gutenberg settings controls

Block settings use WordPress controls for selects, numeric fields, ranges, toggle groups,
search, menus, toolbars and collapsible panels. Keep their stock focus, keyboard and
visual behavior; editor CSS owns layout and field labels, not duplicate control skins.
Use the existing `ButtonStylePicker` for both authored buttons and collection buttons.
Custom grid placement, ordered record selection and icon catalogues keep their domain
behavior while using native buttons and inputs. Stored settings and frontend styling
remain independent of these editor controls.
