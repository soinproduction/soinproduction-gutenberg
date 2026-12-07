'use client';
import { Palette } from '../../core/editor/appearance.js';
import { ResetButton } from '../../core/editor/reset.js';
import { OrderedInspectorControls } from '../../core/editor/inspector.js';
import { headingTags, headingStyles, isHeadingTag, isHeadingStyle, type HeadingSettings } from './model.js';
declare const wp: any;

export function HeadingSettingsControl(props: any) {
  // A grouped row owns all its controls; canvas headings must not add sibling panels.
  return props.options?.itemPanel && !props.controls ? null : <HeadingSettings {...props} />;
}
function HeadingSettings({ field, value = {}, setValue, options = {}, controls = false }: any) {
  const { PanelBody, TextControl } = wp.components;
  const defaults = options.defaults ?? {};
  const select = (key: keyof HeadingSettings, selected: string) => {
    const next = { ...value };
    if (key === 'tag' ? isHeadingTag(selected) : isHeadingStyle(selected)) next[key] = selected;
    else next[key] = undefined;
    setValue(next);
  };
  const fields = <>
    {([{key:'tag',label:'HTML tag',fallback:defaults.tag ?? 'h2'},
       {key:'textStyle',label:'Heading style',fallback:defaults.textStyle}] as const).map(({key,label,fallback}) => {
      const choices: readonly string[] = key === 'tag' ? headingTags : headingStyles;
      const valid = key === 'tag' ? isHeadingTag : isHeadingStyle;
      const selected = valid(value[key]) ? value[key] : fallback;
      return <fieldset className="site-heading-setting" key={key}>
        <legend><span>{label}</span><ResetButton disabled={!valid(value[key])} label={`Reset ${label.toLowerCase()} to section default`} onClick={() => select(key, '')} /></legend>
        {key === 'tag' ? <wp.components.SelectControl label={label} hideLabelFromVision value={selected}
          options={choices.map(tag=>({value:tag,label:tag.startsWith('h')?tag.toUpperCase():tag}))}
          onChange={(next:string)=>select(key,next)} __next40pxDefaultSize __nextHasNoMarginBottom /> :
          <wp.components.__experimentalToggleGroupControl label={label} hideLabelFromVision isBlock value={selected}
            onChange={(next:string)=>select(key,next)} __next40pxDefaultSize __nextHasNoMarginBottom>
            {choices.map(tag=><wp.components.__experimentalToggleGroupControlOption key={tag} value={tag} label={tag.toUpperCase()} />)}
          </wp.components.__experimentalToggleGroupControl>}

      </fieldset>;
    })}
    <TextControl label="Anchor" value={value.anchor ?? ''} onChange={(anchor: string) => setValue({ ...value, anchor })}
      help="Optional stable link target. The table of contents fills it automatically." />
    {!controls && options.setAppearance && <Palette label="Text color" value={options.appearance?.color} onChange={(color: string) => options.setAppearance({ ...options.appearance, color })} />}
  </>;
  return controls ? <div className="site-item-heading-settings"><PanelBody title="Heading settings" initialOpen={false}>{fields}</PanelBody></div>
    : <OrderedInspectorControls><PanelBody title={field.label ?? 'Heading'} initialOpen>{fields}</PanelBody></OrderedInspectorControls>;
}

export { TextAppearanceControl } from '../../core/editor/appearance.js';
