import themeConfig from './theme-config.cjs';
import fs from 'node:fs';
import path from 'node:path';
import {listBlocks} from './block-paths.mjs';
import {syncSections} from './sync-sections.mjs';

const phpString = value => "'" + value.replaceAll('\\', '\\\\').replaceAll("'", "\\'") + "'";
const toTitle = slug => slug.replace(/[-_]+/g, ' ').replace(/\b\w/g, char => char.toUpperCase());

export function createPostType(projectRoot, rawSlug, options = {}) {
  const slug = String(rawSlug ?? '').trim().toLowerCase().replaceAll('-', '_');
  if (!/^[a-z][a-z0-9_]{0,19}$/.test(slug)) {
    throw new Error('Use a post type slug of 1–20 characters: lowercase letters, digits and underscores.');
  }

  const isFrontend = path.basename(projectRoot) === 'frontend';
  const themeRoot = isFrontend ? path.dirname(projectRoot) : projectRoot;
  const frontendRoot = isFrontend ? projectRoot : path.join(projectRoot, 'frontend');
  const bootstrap = path.join(themeRoot, 'inc/bootstrap.php');
  const configPath = themeConfig.themeFile(frontendRoot);
  const source = fs.readFileSync(bootstrap, 'utf8');
  const theme = themeConfig.readTheme(frontendRoot);
  const config = theme.kit ?? {};
  const reserved = ['post', 'page', 'attachment', 'revision', 'nav_menu_item', 'custom_css',
    'customize_changeset', 'oembed_cache', 'user_request', 'wp_block', 'wp_template',
    'wp_template_part', 'wp_global_styles', 'wp_navigation', 'wp_font_family', 'wp_font_face',
    'tariff', 'site_part', 'site_modal', 'site_form', 'site_entry',
    config.forms?.postType, config.forms?.entryType, config.forms?.modalType];
  if (reserved.includes(slug)) throw new Error('Post type is reserved: ' + slug);
  if (config.postTypes !== undefined && !Array.isArray(config.postTypes)) {
    throw new Error('theme.json: kit.postTypes must be an array.');
  }
  const isCollection = Boolean(options.collection);
  const isPublic = options.public ?? !isCollection;
  const hasArchive = Boolean(options.archive);
  if (hasArchive && !isPublic) throw new Error('--archive requires a public post type.');
  if (options.block && !isCollection) throw new Error('--block requires --collection.');

  const blockName = options.block || 'site/' + slug.replaceAll('_', '-') + '-card';
  if (!/^site\/[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(blockName)) {
    throw new Error('Use a block name like site/case-study-card.');
  }
  const blockSlug = blockName.split('/')[1];
  const title = options.label ?? toTitle(slug);
  const plural = options.pluralLabel ?? (title.endsWith('s') ? title : title + 's');
  const pluralKey = slug + 's';
  const rewrite = options.rewrite ?? (slug.endsWith('s') ? slug : pluralKey).replaceAll('_', '-');
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(rewrite)) throw new Error('Use a URL slug like case-studies.');
  const taxonomies = [...new Set(options.taxonomies ?? [])];
  if (taxonomies.some(value => !/^[a-z][a-z0-9_-]{0,31}$/.test(value))) {
    throw new Error('Use registered taxonomy slugs, for example category or post_tag.');
  }

  const relativeFile = 'post-types/' + slug + '.php';
  const file = path.join(themeRoot, 'inc', relativeFile);
  if (fs.existsSync(file) && !options.force) throw new Error('Post type file already exists: ' + file);

  const directory = path.join(frontendRoot, 'src/blocks/elements', blockSlug);
  const existing = isCollection && listBlocks(frontendRoot).find(block => {
    const registration = path.join(block.directory, 'register.php');
    if (!fs.existsSync(registration)) return false;
    const name = fs.readFileSync(registration, 'utf8').match(/['"]name['"]\s*=>\s*['"]([^'"]+)['"]/);
    return name?.[1] === blockName;
  });
  const createCard = isCollection && !existing;
  if (createCard && fs.existsSync(directory)) throw new Error('Card directory already exists: ' + directory);

  const register = [
    "        'labels' => ['name' => " + phpString(plural) + ", 'singular_name' => " + phpString(title) + '],',
    "        'public' => " + isPublic + ',',
    "        'show_ui' => true,",
    "        'show_in_rest' => true,",
    "        'has_archive' => " + hasArchive + ',',
    "        'rewrite' => " + (isPublic ? "['slug' => " + phpString(rewrite) + ", 'with_front' => false]" : 'false') + ',',
    "        'taxonomies' => [" + taxonomies.map(phpString).join(', ') + '],',
    "        'menu_icon' => '" + (isCollection ? 'dashicons-index-card' : 'dashicons-portfolio') + "',",
    "        'supports' => ['title', 'editor', 'revisions', 'excerpt', 'thumbnail', 'page-attributes', 'custom-fields'],",
  ];
  if (isCollection) {
    register.push("        'template' => [[" + phpString(blockName) + ', []]],', "        'template_lock' => 'all',");
  }
  const quote = JSON.stringify;
  const records = isCollection
    ? 'collection_records(' + phpString(slug) + ', ' + phpString(blockName) + ')'
    : 'cards(' + phpString(slug) + ')';
  const updated = new Map([
    [file, [
      '<?php', 'namespace SiteTheme;', "defined('ABSPATH') || exit;", '',
      "add_action('init', function () {",
      '    register_post_type(' + phpString(slug) + ', [',
      ...register, '    ]);', '}, 9);', '',
      "add_filter('site_public_data', function (array $data): array {",
      '    $data[' + phpString(pluralKey) + '] = ' + records + ';',
      '    return $data;', '});', '',
    ].join('\n')],
    [configPath, JSON.stringify({...theme, kit: {...config, postTypes: [...new Set([...(config.postTypes ?? []), slug])]}}, null, 2) + '\n'],
  ]);
  if (!source.includes(phpString('/' + relativeFile)) && !source.includes(phpString(relativeFile))
      && !source.includes('"/' + relativeFile + '"') && !source.includes('"' + relativeFile + '"')) {
    if (source.includes('?>')) throw new Error('Remove the closing PHP tag from inc/bootstrap.php before generating.');
    updated.set(bootstrap, source.trimEnd() + '\n\nrequire_once __DIR__ . ' + phpString('/' + relativeFile) + ';\n');
  }
  if (createCard) {
    const cardTitle = title + ' Card';
    const files = {
      'schema.ts': [
        "import {fields} from '@kit/core/fields/schema';",
        "import type {ModuleInfo} from '@kit/core/modules/types';",
        '',
        'export const schema = fields()',
        "  .addTextarea('description', {label: 'Description'})",
        "  .addImage('image', {label: 'Image'})",
        '  .build();',
        'export const moduleInfo = {name: ' + quote(blockName) + ', title: ' + quote(cardTitle) + ", kind: 'component', icon: 'index-card'} satisfies ModuleInfo;",
      ],
      'component.tsx': [
        "'use client';",
        "import {Field} from '@kit/core/fields/render';",
        '',
        'export function Component() {',
        '  return <article className="space-y-4">',
        '    <Field name="image" />',
        '    <Field name="description" as="p" />',
        '  </article>;',
        '}',
      ],
      'editor.tsx': [
        "import {SchemaEditor} from '@kit/core/fields/editor';",
        "import type {ModuleProps} from '@kit/core/modules/types';",
        "import {Component} from './component';",
        "import {schema, moduleInfo} from './schema';",
        '',
        'export function Edit(props: ModuleProps & {onChange: (data: Record<string, unknown>) => void}) {',
        '  return <SchemaEditor {...props} schema={schema} Component={Component} blockName={moduleInfo.name} />;',
        '}',
      ],
      'register.php': [
        '<?php', 'return [',
        "    'id' => " + phpString(blockSlug) + ',',
        "    'name' => " + phpString(blockName) + ',',
        "    'title' => " + phpString(cardTitle) + ',',
        "    'kind' => 'component',",
        "    'group' => 'custom',",
        "    'icon' => 'index-card',",
        "    'attributes' => ['data' => ['type' => 'object', 'default' => new \\stdClass()]],",
        '];',
      ],
    };
    for (const [name, lines] of Object.entries(files)) updated.set(path.join(directory, name), lines.join('\n') + '\n');
  }
  const generated = [
    'kit/generated/sections.ts', 'kit/generated/sections.css',
    'kit/generated/registry.ts', 'kit/generated/editor-registry.ts',
    'kit/generated/blocks.css', 'kit/generated/blocks.php',
  ].map(name => path.join(frontendRoot, name));
  const originals = new Map([...updated.keys(), ...(isCollection ? generated : [])].map(name =>
    [name, fs.existsSync(name) ? fs.readFileSync(name) : null]));
  try {
    for (const [name, contents] of updated) {
      fs.mkdirSync(path.dirname(name), {recursive: true});
      fs.writeFileSync(name, contents);
    }
    if (isCollection) syncSections(frontendRoot);
  } catch (error) {
    for (const [name, contents] of originals) {
      if (contents === null) fs.rmSync(name, {force: true});
      else fs.writeFileSync(name, contents);
    }
    if (createCard && fs.existsSync(directory)) fs.rmdirSync(directory);
    throw error;
  }

  return {slug, file, isCollection, pluralKey, blockName, cardDirectory: createCard ? directory : null};
}
