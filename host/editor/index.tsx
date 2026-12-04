import { OrderedInspectorControls } from '../../core/editor/inspector.js';
import { registerInlineIcons } from '../../core/editor/inline-icon';
import editorConfig from '../../generated/editor-config.json';
import { SelectControl } from '../../ui/select';
import { registerSeoAnalysis } from '../../editor/seo';
import { registerPageCanvas } from './page-canvas.js';
import { editorEnvironment } from '../../core/editor/environment';
import { configureSiteEditor } from './environment.js';

import { getEditorModules } from '../../generated/editor-registry.js';
import { registerModules } from './register.js';
import { allowedAtRoot } from '../../editor/root-sections';
import { registerButtonIcons } from '../../editor/button-icons';
import { registerListIcons } from '../../editor/list-icons';
import { registerViewportBar } from '../../admin-ui/viewport';
import { modalFromUrl, modalUrl } from '../../modules/modals/links';
import { useEffect, useState } from 'react';
import { parseEditorSite, type CmsEditorSite } from '../cms/contract.js';
configureSiteEditor();
registerSeoAnalysis(useSiteData);
declare const wp: any;
const { PanelBody, TextControl } = wp.components;
let siteRequest: Promise<CmsEditorSite | null> | null = null;
let siteSnapshot: CmsEditorSite | null = null;
const siteSubscribers = new Set<(site: CmsEditorSite) => void>();
function loadSiteData(refresh = false) {
  if (refresh) siteRequest = null;
  return (siteRequest ??= wp
    .apiFetch({ path: '/site/v1/editor/site' })
    .then((response: unknown) => {
      const site = parseEditorSite(response);
      siteSnapshot = site;
      window.SITE_EDITOR_CONFIG.site = site;
      siteSubscribers.forEach((update) => update(site));
      return site;
    })
    .catch(() => {
      siteRequest = null;
      return null;
    }));
}
window.addEventListener('focus', () => {
  if (siteSubscribers.size) void loadSiteData(true);
});
function useSiteData() {
  const [site, setSite] = useState<CmsEditorSite | null>(siteSnapshot);
  useEffect(() => {
    siteSubscribers.add(setSite);
    void loadSiteData();
    return () => {
      siteSubscribers.delete(setSite);
    };
  }, []);
  return site;
}
registerPageCanvas(useSiteData);
registerButtonIcons(useSiteData);
registerListIcons(useSiteData, { settings: true, compact: true });
registerInlineIcons(useSiteData);
registerModules(useSiteData);
registerViewportBar();
const sectionNames = new Set(
  getEditorModules()
    .filter(({ definition }) => definition.kind === 'section')
    .map(({ definition }) => definition.name)
);
if (sectionNames.size)
  wp.hooks.addFilter(
    'blockEditor.__unstableCanInsertBlockType',
    'site/root-sections',
    (canInsert: boolean, blockType: any, rootClientId?: string | null) =>
      canInsert &&
      allowedAtRoot(
        blockType.name,
        rootClientId,
        wp.data.select('core/editor').getCurrentPostType(),
        sectionNames
      )
  );
wp.plugins.registerPlugin('site-next-preview', {
  render: () => {
    const [busy, setBusy] = useState(false);
    const PreviewItem = wp.editor.PluginPreviewMenuItem;
    return (
      <PreviewItem
        disabled={busy}
        onClick={async () => {
          const preview = window.open('about:blank', 'site-next-preview');
          setBusy(true);
          try {
            await wp.data.dispatch('core/editor').autosave();
            const id = wp.data.select('core/editor').getCurrentPostId();
            const result = await wp.apiFetch({
              path: `/site/v1/preview-link/${id}`,
              method: 'POST',
            });
            if (preview) preview.location.href = result.url;
          } catch (error: any) {
            preview?.close();
            wp.data
              .dispatch('core/notices')
              .createErrorNotice(error.message ?? 'Could not open preview', {
                type: 'snackbar',
              });
          } finally {
            setBusy(false);
          }
        }}
      >
        Next.js preview · current changes
      </PreviewItem>
    );
  },
});
wp.richText.registerFormatType('site/accent', {
  title: 'Accent',
  tagName: 'mark',
  className: 'site-accent',
  edit: ({ isActive, value, onChange }: any) => (
    <wp.blockEditor.RichTextToolbarButton
      icon="editor-textcolor"
      title="Accent"
      isActive={isActive}
      onClick={() =>
        onChange(
          wp.richText.toggleFormat(value, {
            type: 'site/accent',
          })
        )
      }
    />
  ),
});
wp.hooks.addFilter('editor.BlockEdit', 'site/button-action', (BlockEdit: any) => (props: any) => {
  const loadedSite = useSiteData();
  if (props.name !== 'core/button') return <BlockEdit {...props} />;
  const url = String(props.attributes.url ?? '');
  const site = loadedSite ?? { modals: [], linkRecords: [] };
  const match = modalFromUrl(url, site.modals ?? []);
  const id = Number(props.attributes.metadata?.siteModalId) || match?.modal.id;
  const modals = site.modals ?? [];
  const targets = editorEnvironment().linkRecords?.(site) ?? [];
  const linkId = Number(props.attributes.metadata?.siteLinkId) || 0;
  const selected = id ? 'modal:' + id : linkId ? 'record:' + linkId : 'link';
  const modal = modals.find((m: any) => m.id === id);
  return (
    <>
      <BlockEdit {...props} />
      {props.isSelected && (
        <OrderedInspectorControls>
          <PanelBody title="Button action" initialOpen>
            <SelectControl
              label="Link or modal"
              value={selected}
              options={[
                {
                  label: 'Regular link',
                  value: 'link',
                },
                ...targets.map((target) => ({
                  label: target.kind + ' · ' + target.title,
                  value: 'record:' + target.id,
                })),
                ...modals.map((m: any) => ({
                  label: 'Modal \xB7 ' + m.title,
                  value: 'modal:' + m.id,
                })),
                ...(id && !modal
                  ? [
                      {
                        label: 'Modal is unavailable or unpublished',
                        value: selected,
                        disabled: true,
                      },
                    ]
                  : []),
              ]}
              onChange={(action: string) =>
                props.setAttributes({
                  url: action.startsWith('modal:')
                    ? modalUrl(modals.find((m: any) => m.id === Number(action.slice(6))))
                    : action.startsWith('record:')
                      ? targets.find((target) => Number(target.id) === Number(action.slice(7)))
                          ?.url ?? ''
                      : '',
                  metadata: {
                    ...props.attributes.metadata,
                    siteModalId: action.startsWith('modal:') ? Number(action.slice(6)) : undefined,
                    siteModalPlan: undefined,
                    siteLinkId: action.startsWith('record:') ? Number(action.slice(7)) : undefined,
                  },
                })
              }
            />
            <p className="site-menu-hint">
              Create and edit windows in Modals. Only published modals are available here.
            </p>
          </PanelBody>
        </OrderedInspectorControls>
      )}
    </>
  );
});
// Gutenberg shows the panels and toolbar tools of every such block of the page on whichever block is selected.
wp.hooks.addFilter(
  'blocks.registerBlockType',
  'site/foreign-block-tools',
  (settings: any, name: string) => {
    if (name === 'core/list')
      return { ...settings, supports: { ...settings.supports, listView: false } };
    if (name !== 'core/buttons') return settings;
    const { supports } = settings;
    return {
      ...settings,
      supports: {
        ...supports,
        listView: false,
        layout: { ...supports.layout, allowJustification: false, allowVerticalAlignment: false },
      },
    };
  }
);
wp.domReady(() => {
  wp.data.dispatch('core/blocks').reapplyBlockTypeFilters();
  for (const {name, label} of editorConfig.buttonStyles ?? [])
    wp.blocks.registerBlockStyle('core/button', {
      name,
      label,
    });
});
wp.plugins.registerPlugin('site-modal-settings', {
  render: () => {
    const state = wp.data.useSelect(
      (select: any) => ({
        type: select('core/editor').getCurrentPostType(),
        slug: select('core/editor').getEditedPostAttribute('slug') ?? '',
      }),
      []
    );
    if (state.type !== 'site_modal') return null;
    const Panel = wp.editor.PluginDocumentSettingPanel;
    return (
      <Panel name="site-modal-settings" title="Modal settings">
        <TextControl
          label="Modal slug"
          value={readableSlug(state.slug)}
          help="Use a readable slug, for example consultation or contact."
          onChange={(slug: string) => wp.data.dispatch('core/editor').editPost({ slug })}
        />
        <p>Link: /#modal-{readableSlug(state.slug) || 'your-slug'}</p>
      </Panel>
    );
  },
});

function readableSlug(value: string) {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}
