import { useEffect } from 'react';
import { IconPicker } from '../core/editor/icons.js';
import { iconMask } from '../core/icons/library.js';
import { listColumnsClass, listIconStyle } from '../core/icons/list.js';
declare const wp: any;
const classes: Record<string, string> = { 'core/list': 'site-icon-list', 'core/list-item': 'site-icon-item' };
type ListOptions = { settings?: boolean; compact?: boolean };

function ListSettings({ props, compact }: any) {
  const { InspectorControls, useSettings } = wp.blockEditor;
  const { PanelBody, BaseControl, ColorPalette, Button, ButtonGroup } = wp.components;
  const [colors = []] = useSettings('color.palette');
  useEffect(() => {
    if (!compact) return;
    const settings = wp.data.select('core/block-editor').getSettings();
    if (settings.blockInspectorTabs?.['core/list'] === false && settings.blockInspectorTabs?.['core/list-item'] === false) return;
    wp.data.dispatch('core/block-editor').updateSettings({
      blockInspectorTabs: { ...settings.blockInspectorTabs, 'core/list': false, 'core/list-item': false },
    });
  }, [compact]);
  const meta = props.attributes.metadata ?? {};
  const textColor = colors.find((color: any) => color.slug === props.attributes.textColor)?.color
    ?? props.attributes.style?.color?.text;
  const iconColor = colors.find((color: any) => color.slug === meta.siteListIconColor)?.color;
  const setColor = (value: string | undefined, icon: boolean) => {
    const slug = colors.find((color: any) => color.color.toLowerCase() === value?.toLowerCase())?.slug;
    if (icon) props.setAttributes({ metadata: { ...meta, siteListIconColor: slug } });
    else props.setAttributes({
      textColor: slug,
      style: { ...props.attributes.style, color: { ...props.attributes.style?.color, text: undefined } },
    });
  };
  return <InspectorControls>
    <PanelBody title={props.name === 'core/list' ? 'List' : 'List item'} initialOpen
      className={`site-native-list-settings${compact ? ' is-compact' : ''}`}>
      {props.name === 'core/list' && <BaseControl label="Columns" id={`${props.clientId}-columns`}>
        <ButtonGroup className="site-list-column-options" aria-label="Columns">
          {[1, 2, 3].map(columns => <Button key={columns} isPressed={(meta.siteListColumns ?? 1) === columns}
            aria-label={`${columns} ${columns === 1 ? 'column' : 'columns'}`}
            onClick={() => props.setAttributes({ metadata: { ...meta, siteListColumns: columns === 1 ? undefined : columns } })}>{columns}</Button>)}
        </ButtonGroup>
      </BaseControl>}
      {[[false, 'Text color', textColor], [true, 'Icon color', iconColor]].map(([icon, label, value]) =>
        <BaseControl key={String(label)} label={label} id={`${props.clientId}-${icon ? 'icon' : 'text'}-color`}>
          <ColorPalette colors={colors} value={value} onChange={(color: string | undefined) => setColor(color, Boolean(icon))}
            disableCustomColors clearable aria-label={label} />
        </BaseControl>)}
    </PanelBody>
  </InspectorControls>;
}

/** Settings are opt-in so existing integrations retain their native inspector. */
export function registerListIcons(useSiteData: () => any, options: ListOptions = {}) {
  wp.hooks.addFilter('editor.BlockEdit', 'site/list-icon-settings', (BlockEdit: any) => (props: any) => {
    const site = useSiteData();
    if (!classes[props.name]) return <BlockEdit {...props} />;
    const { Dropdown, ToolbarButton, ToolbarGroup } = wp.components;
    const meta = props.attributes.metadata ?? {};
    const mask = iconMask(meta.siteListIcon, site?.icons);
    return <>
      <BlockEdit {...props} />
      {props.isSelected && <>
        {options.settings && <ListSettings props={props} compact={options.compact} />}
        <wp.blockEditor.BlockControls group="block"><ToolbarGroup>
          <Dropdown popoverProps={{ placement: 'bottom-start' }}
            renderToggle={({ isOpen, onToggle }: any) => <ToolbarButton
              icon={mask ? <span aria-hidden="true" className="site-list-icon-toggle"
                style={{ maskImage: mask, WebkitMaskImage: mask }} /> : 'star-empty'}
              label={props.name === 'core/list' ? 'List icon' : 'Item icon'} aria-expanded={isOpen} onClick={onToggle} />}
            renderContent={() => <div className="site-list-icon-picker"><IconPicker library={site?.icons} allowImage={false}
              value={{ type: meta.siteListIcon ?? 'none' }}
              onChange={(icon: any) => props.setAttributes({ metadata: { ...meta, siteListIcon: icon.type === 'none' ? undefined : icon.type } })} />
            </div>} />
        </ToolbarGroup></wp.blockEditor.BlockControls>
      </>}
    </>;
  });
  wp.hooks.addFilter('editor.BlockListBlock', 'site/list-icon-preview', (BlockListBlock: any) => (props: any) => {
    const site = useSiteData();
    if (!classes[props.name]) return <BlockListBlock {...props} />;
    const meta = props.attributes.metadata;
    const style = listIconStyle(meta, site?.icons);
    const className = [props.className, iconMask(meta?.siteListIcon, site?.icons) && classes[props.name],
      props.name === 'core/list' && listColumnsClass(meta)].filter(Boolean).join(' ');
    return <BlockListBlock {...props} className={className}
      wrapperProps={{ ...props.wrapperProps, style: { ...props.wrapperProps?.style, ...style } }} />;
  });
}
