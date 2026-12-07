'use client';
import { Palette } from '../../core/editor/appearance.js';
import { ResetButton } from '../../core/editor/reset.js';
import { OrderedInspectorControls } from '../../core/editor/inspector.js';
import { ChevronDown } from 'lucide-react';
import { useId, useState, type KeyboardEvent} from 'react';
import { headingTags, headingStyles, isHeadingTag, isHeadingStyle, type HeadingSettings } from './model.js';
declare const wp: any;

export function HeadingSettingsControl(props: any) {
  // A grouped row owns all its controls; canvas headings must not add sibling panels.
  return props.options?.itemPanel && !props.controls ? null : <HeadingSettings {...props} />;
}
function HeadingSettings({ field, value = {}, setValue, options = {}, controls = false }: any) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const { PanelBody, Button, TextControl } = wp.components;
  const defaults = options.defaults ?? {};
  const select = (key: keyof HeadingSettings, selected: string) => {
    const next = { ...value };
    if (key === 'tag' ? isHeadingTag(selected) : isHeadingStyle(selected)) next[key] = selected;
    else next[key] = undefined;
    setValue(next);
  };
  const navigate = (event: KeyboardEvent<HTMLDivElement>, key: keyof HeadingSettings) => {
    const current = (event.target as HTMLElement).closest<HTMLElement>('[data-heading-value]');
    if (!current) return;
    const choices: readonly string[] = key === 'tag' ? headingTags : headingStyles;
    const index = choices.indexOf(current.dataset.headingValue ?? '');
    const target = event.key === 'Home' ? 0 : event.key === 'End' ? choices.length - 1 :
      ['ArrowRight', 'ArrowDown'].includes(event.key) ? (index + 1) % choices.length :
      ['ArrowLeft', 'ArrowUp'].includes(event.key) ? (index + choices.length - 1) % choices.length : null;
    if (target === null) return;
    event.preventDefault();
    const next = choices[target];
    select(key, next);
    event.currentTarget.querySelector<HTMLButtonElement>(`[data-heading-value="${next}"]`)?.focus();
  };
  const fields = <>
    {([{key:'tag',label:'HTML tag',fallback:defaults.tag ?? 'h2'},
       {key:'textStyle',label:'Heading style',fallback:defaults.textStyle}] as const).map(({key,label,fallback}) => {
      const choices: readonly string[] = key === 'tag' ? headingTags : headingStyles;
      const valid = key === 'tag' ? isHeadingTag : isHeadingStyle;
      const selected = valid(value[key]) ? value[key] : fallback;
      return <fieldset className="site-heading-setting" key={key}>
        <legend><span>{label}</span><ResetButton disabled={!valid(value[key])} label={`Reset ${label.toLowerCase()} to section default`} onClick={() => select(key, '')} /></legend>
        <div className={key === 'tag' ? 'site-heading-options is-tag' : 'site-heading-options'} role="radiogroup" aria-label={label} onKeyDown={event => navigate(event,key)}>
          {choices.map((tag,index) => <Button key={tag} type="button" role="radio" aria-checked={selected === tag}
            tabIndex={selected === tag || (!valid(selected) && index === 0) ? 0 : -1}
            data-heading-value={tag} onClick={() => select(key,tag)}>{tag.startsWith('h') ? tag.toUpperCase() : tag}</Button>)}
        </div>
      </fieldset>;
    })}
    <TextControl label="Anchor" value={value.anchor ?? ''} onChange={(anchor: string) => setValue({ ...value, anchor })}
      help="Optional stable link target. The table of contents fills it automatically." />
    {!controls && options.setAppearance && <Palette label="Text color" value={options.appearance?.color} onChange={(color: string) => options.setAppearance({ ...options.appearance, color })} />}
  </>;
  return controls ? <div className="site-item-heading-settings">
    <Button className="site-item-heading-toggle" aria-expanded={open} aria-controls={id} onClick={() => setOpen(current => !current)}>
      <span>Heading settings</span><ChevronDown size={16} aria-hidden="true" />
    </Button>
    <div id={id} className="site-item-heading-content" hidden={!open}>{fields}</div>
  </div> : <OrderedInspectorControls><PanelBody title={field.label ?? 'Heading'} initialOpen>{fields}</PanelBody></OrderedInspectorControls>;
}

export { TextAppearanceControl } from '../../core/editor/appearance.js';
