import {elementVariations} from './element-catalog.js';
import { registerFlowColumn } from '../../components/drag/editor';
import { getEditorModules } from '../../generated/editor-registry.js';
import { ContentProvider } from '../../core/content/context';
import { SchemaEditor } from '../../core/fields/editor';
import { siteFieldEditor } from './field-controls.js';
import { editorRecordContext } from './record.js';
import { rememberExistingMedia, withMediaRefs } from '../../core/editor/media';
import { valuesFor } from '../../core/fields/values';
import { mediaValues } from '../media/resolve.js';
declare const wp: any;
/** Both travel with a webp preview; CSS shows it in inserter tiles and the icon everywhere else. */
function blockIcon(icon: string, preview?: string) {
  if (!preview?.endsWith('.webp')) return icon;
  return () => (
    <span className="site-block-icon">
      <wp.components.Icon icon={icon} />
      <img src={window.SITE_EDITOR_CONFIG.previews + preview} alt="" />
    </span>
  );
}
export function registerModules(useSiteData: () => any) {
  for (const { definition, Edit } of getEditorModules())
    wp.blocks.registerBlockType(definition.name, {
      apiVersion: 3,
      title: definition.title,
      category: 'site',
      icon: blockIcon(
        definition.icon ?? (definition.kind === 'section' ? 'layout' : 'block-default'),
        definition.preview
      ),
      ...(definition.parent?.length ? { parent: definition.parent } : {}),
      attributes: { data: { type: 'object', default: {} } },
      supports: { html: false },
      example: {
        viewportWidth: 1280,
        attributes: { data: { __preview: true } },
      },
      edit: ({ attributes, setAttributes, clientId }: any) => {
        const rawSite = useSiteData();
        const record = wp.data.useSelect((select: any) => {
          const editor = select('core/editor');
          const taxonomies = select('core').getTaxonomies({ type: editor.getCurrentPostType() }) ?? [];
          return editorRecordContext(editor, Object.values(taxonomies));
        }, []);
        const site = mediaValues(rawSite ?? {}, window.SITE_EDITOR_CONFIG.media),
          data = mediaValues(attributes.data ?? {}, site.media ?? window.SITE_EDITOR_CONFIG.media);
        const schema = definition.schema ?? [];
        const resolved = valuesFor(schema, data, site, record);
        for (const field of schema)
          if (field.recordField || field.recordMeta) data[field.name] = resolved[field.name];
        const update = (next: any) => {
          for (const field of schema) {
            if (next[field.name] === data[field.name]) continue;
            if (field.recordMeta)
              wp.data.dispatch('core/editor').editPost({
                meta: {
                  ...wp.data.select('core/editor').getEditedPostAttribute('meta'),
                  [field.recordMeta]: next[field.name],
                },
              });
            if (field.recordField) {
              const element = document.createElement('div');
              element.innerHTML = String(next[field.name] ?? '');
              wp.data
                .dispatch('core/editor')
                .editPost({ [field.recordField]: element.textContent ?? '' });
            }
          }
          setAttributes({ data: withMediaRefs(next) });
        };
        rememberExistingMedia(data);
        if (data.__preview)
          return definition.preview ? (
            <img
              className="site-section-preview"
              src={window.SITE_EDITOR_CONFIG.previews + definition.preview}
              alt={definition.title + ' — layout preview'}
            />
          ) : (
            <p className="site-preview-message">{definition.title}</p>
          );
        if (!rawSite) return <p>Loading content…</p>;
        return (
          <ContentProvider
            editor
            data={valuesFor(schema, data, site, record)}
            site={site}
            record={record}
          >
            <Edit
              kind={definition.kind}
              clientId={clientId}
              data={data}
              site={site}
              record={record}
              onChange={update}
            />
          </ContentProvider>
        );
      },
      save: () => <wp.blockEditor.InnerBlocks.Content />,
    });
  wp.domReady(() => {
    const extra: string[] = [];
    for (const { definition } of getEditorModules()) {
      const field = definition.schema.find((item) => item.control === 'kit-drag');
      if (!field) continue;
      extra.push(definition.name + '-element');
      if (field.controlOptions?.flow) extra.push(definition.name + '-column');
      for (const palette of (field.controlOptions?.palettes as any[]) ?? [])
        extra.push(definition.name + '-' + palette.name + '-element');
    }
    let updating = false;
    const sync = () => {
      if (updating) return;
      const allowed = wp.data.select('core/block-editor')?.getSettings?.().allowedBlockTypes;
      if (!Array.isArray(allowed) || extra.every((name) => allowed.includes(name))) return;
      updating = true;
      try {
        wp.data
          .dispatch('core/block-editor')
          .updateSettings({ allowedBlockTypes: [...new Set([...allowed, ...extra])] });
      } finally {
        updating = false;
      }
    };
    wp.data.subscribe(sync);
    sync();
  });
  for (const { definition } of getEditorModules()) {
    const elements = definition.schema?.find((field) => field.control === 'kit-drag')?.elements;
    if (elements) {
      const dragField = definition.schema.find((field) => field.control === 'kit-drag')!;
      if (dragField.controlOptions?.flow) registerFlowColumn(definition, dragField);
      registerElements(definition, elements, useSiteData);
      const palettes =
        (definition.schema.find((field) => field.control === 'kit-drag')?.controlOptions
          ?.palettes as any[]) ?? [];
      for (const palette of palettes)
        registerElements(
          { ...definition, name: definition.name + '-' + palette.name, ancestor: definition.name },
          elements.filter((element: any) => element.palette === palette.name),
          useSiteData,
          false
        );
    }
  }
}
/** One child block per section, one variation per element of its Drag. */
function registerElements(section: any, elements: any[], useSiteData: () => any, inserter = true) {
  wp.blocks.registerBlockType(section.name + '-element', {
    apiVersion: 3,
    title: section.title + ' element',
    category: 'site',
    icon: 'block-default',
    ancestor: [section.ancestor ?? section.name],
    attributes: { element: { type: 'string' }, data: { type: 'object', default: {} } },
    supports: { html: false, inserter },
    variations: elementVariations(elements, inserter),
    edit: ({ attributes, setAttributes }: any) => {
      const rawSite = useSiteData();
      const element = elements.find(({ key }) => key === attributes.element) ?? elements[0];
      if (!rawSite) return <p>Loading content…</p>;
      const site = mediaValues(rawSite, window.SITE_EDITOR_CONFIG.media),
        data = mediaValues(attributes.data ?? {}, site.media ?? window.SITE_EDITOR_CONFIG.media);
      rememberExistingMedia(data);
      return (
        <ContentProvider
          editor
          data={valuesFor(element.fields, data, site, {})}
          site={site}
          record={{}}
        >
          <SchemaEditor
            kind="component"
            schema={element.fields}
            Component={element.View}
            data={data}
            site={site}
            onChange={(next) => setAttributes({ data: withMediaRefs(next) })}
            renderCustomField={siteFieldEditor}
          />
        </ContentProvider>
      );
    },
    save: () => null,
  });
}
