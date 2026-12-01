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

The host owns its theme tokens, authored sections/layouts, CMS data, endpoint configuration and secrets. Kit owns reusable component functionality.

For the existing declarative theme architecture, add this to the frontend's `package.json`:

```json
{"scripts":{"kit:prepare":"soinproduction-kit prepare"}}
```

Run preparation before the editor/site builds. This materializes an npm-managed `kit/` source tree from the installed version and generates the project's connections there. It does not modify `node_modules`. Subsequent preparations refresh the managed source from the installed package, so change reusable code in this repository rather than in the generated copy.

An existing hand-maintained `kit/` is never overwritten. Move it aside when migrating to the npm dependency.

The host supplies:

- `config/breakpoints.json`: `breakpoints`, `media.columns` and `layoutIgnore`.
- `kit.config.json`: enabled global modules and editor settings.
- `src/sections/section-*/section.tsx` and `section.json`: authored sections.
- Existing project content renderer and editor integration points when using legacy blocks.

Example `kit.config.json`:

```json
{
  "modules": ["forms", "icons", "video-posters"],
  "editor": {"entry":"src/site/editor/index.tsx","stylesheet":"app/globals.css"},
  "wordpress": {"entry":"src/wordpress.tsx"}
}
```

Point the host TypeScript aliases `@kit` and `@kit/*` to `kit/index.tsx` and `kit/*`; `@ui/*` to `kit/ui/*`; and `@forms/*` to `kit/modules/forms/frontend/*` where existing host code uses them. The generated source itself uses relative imports. Compile authored portable sections through the root `@kit` import so the WordPress compiler can substitute its markers.

Load `kit/bootstrap.php` once from the WordPress theme and supply module settings through host integration files. Deploy the managed kit's PHP and published assets along with the theme. Node is needed for preparation/building, not PHP request rendering.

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

`dev` and `start` select a free port automatically. Explicit `--port`/`-p` or `PORT` take precedence. Development propagates the actual origin to site/forms configuration and writes `build/next-server.json`; the Next PHP adapter loaded by `bootstrap.php` reads it for local frontend URLs. Public deployment URLs stay configured. Override the project-relative runtime path with `runtime.file` in `kit.config.json`.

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
и добавляет тип в `frontend/kit.config.json`. Для коллекции Kit создаёт блок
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
`span`; the visual class accepts `h1`–`h6`. The editor exposes independent **HTML tag** and **Heading style** button groups.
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

Set `"sectionStyles": "isolated"` in `kit.config.json` to compile each section's `styles.css` into a hashed asset. Preparation emits `src/sections/styles.manifest.generated.json` and `public/kit/sections/`. Keep those public assets available alongside a deployed Next build. The shared stylesheet retains theme declarations; selectors and keyframes load per rendered section. Existing projects retain global imports unless they opt in.

The existing `Section` root receives `data-site-section="site/slug"`. Compiled selectors are guarded by that owner without increasing specificity; keyframe names are unique to the section. Document state ancestors such as `html[data-motion]` still work. Keep reset rules, fonts and global custom properties in the shared entry. Use unique names for section `@theme` tokens; global directives such as `@font-face`, `@property`, `@utility` and `@apply` are rejected inside isolated section styles.

In a custom React block renderer, look up the actual block name in the generated manifest and render `<link rel="stylesheet" href={asset.href} precedence="site-sections" />` beside its View. React hoists and deduplicates the stylesheet and waits for it before revealing the section. For WordPress browser islands use `site.runtime.sectionStyleBase + asset.file` when that base is supplied. Do not import every section stylesheet from a registry. Gutenberg receives all isolated section styles so newly inserted sections work immediately; the WordPress build copies the assets and enqueues only section names found in the current page and its layout slots, including synced blocks.

## View-specific native wrappers

Enable `"jsxOnly": true` in `kit.config.json` and run Kit preparation once. It connects the Kit JSX runtime through the project's `jsxImportSource`. Existing consumers stay on their current runtime unless opted in; an unrelated custom runtime is never replaced automatically.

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
