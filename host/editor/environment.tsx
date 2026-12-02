import { siteFieldEditor } from './field-controls.js';
import { configureEditor } from '../../core/editor/environment';
export function configureSiteEditor() {
  configureEditor({
    renderCustomField: siteFieldEditor,
    adminUrl: window.SITE_EDITOR_CONFIG.admin,
    media: () => (window.SITE_EDITOR_CONFIG.media ??= {}),
    linkRecords: (site) => site.linkRecords ?? [],
  });
}
