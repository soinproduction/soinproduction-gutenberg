import { editorEnvironment } from './environment.js';
import { textFontSize } from '../fields/appearance.js';
import { useId, useRef, useState, type KeyboardEvent } from 'react';
import { OrderedInspectorControls } from './inspector.js';
import { EditorAction } from '../ui/editor-action.js';
import { SettingLabel } from './reset.js';
declare const wp: any;
export function Palette({ label, value, onChange }: any) {
  const root = useRef<HTMLFieldSetElement>(null);
  const reset = () => {
    // Keep focus inside a popover before its Reset action becomes disabled.
    root.current?.querySelector<HTMLElement>('[role="option"], [role="radio"], input')?.focus({ preventScroll: true });
    onChange('');
  };
  const [colors = []] = wp.blockEditor.useSettings('color.palette');
  const selected = colors.find((color: any) => color.slug === value)?.color ?? (typeof value === 'string' && value.startsWith('#') ? value : undefined);
  return <fieldset ref={root} className="site-field-color">
    <legend><SettingLabel onReset={reset} resetDisabled={!value} resetLabel={`Reset ${label.toLowerCase()} to default`}>{label}</SettingLabel></legend>
    <wp.components.ColorPalette colors={colors} value={selected} disableCustomColors clearable={false} onChange={(color: string | undefined) => onChange(colors.find((item: any) => item.color === color)?.slug ?? '')} />
  </fieldset>;
}
/** A field-label disclosure; the palette participates in the inspector layout. */
export function AppearanceColorButton({ label, paletteLabel = 'Text color', value, onChange }: any) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const trigger = useRef<HTMLDivElement>(null);
  return <>
    <div ref={trigger} className="site-appearance-toggle"><EditorAction action="style" label={label}
      aria-expanded={open} aria-controls={id} aria-pressed={Boolean(value)} onClick={() => setOpen(current => !current)} /></div>
    <div id={id} className="site-appearance-disclosure" hidden={!open} onKeyDown={event => {
      if (event.key !== 'Escape') return;
      event.preventDefault(); event.stopPropagation(); setOpen(false);
      trigger.current?.querySelector('button')?.focus({ preventScroll: true });
    }}>{open && <Palette label={paletteLabel} value={value} onChange={onChange} />}</div>
  </>;
}

function AppearancePanel({ field, children, controls, options }: any) {
  if (options?.labelOnly) return children;
  const row = <div className="site-field-appearance"><span>{(field.label ?? 'Text') + ' color'}</span>{children}</div>;
  return controls ? row : <OrderedInspectorControls order={field.order}><div className="site-field-appearance-panel">{row}</div></OrderedInspectorControls>;
}
function TextSizeControl({ value = {}, setValue, options = {} }: any) {
  const [configured = []] = wp.blockEditor.useSettings('typography.fontSizes');
  const entries = (Array.isArray(configured) ? configured : Object.values(configured).flat()).filter((preset: any) => textFontSize(preset?.slug));
  const presets = [...new Map(entries.map((preset: any) => [preset.slug, preset])).values()] as any[];
  if (!presets.length) return null;
  const override = textFontSize(value.fontSize) ? value.fontSize : '';
  const allowed = editorEnvironment().textSizes;
  const fallback = textFontSize(options.defaults?.fontSize) ? options.defaults.fontSize : '';
  const selected = override || (allowed && !Object.hasOwn(allowed, '') ? fallback : '');
  const choices: {value: string; label: string; disabled?: boolean}[] = allowed ? Object.entries(allowed).filter(([slug]) => slug === '' || presets.some(preset => preset.slug === slug)).map(([value, label]) => ({ value, label }))
    : [{ value: '', label: 'Section default' }, ...presets.map(preset => ({ value: preset.slug, label: preset.name ?? preset.slug }))];
  if (allowed && selected && !choices.some(choice => choice.value === selected)) choices.push({value: selected, label: 'Current: ' + (presets.find(preset => preset.slug === selected)?.name ?? selected), disabled: true});
  const select = (fontSize: string) => setValue({ ...value, fontSize: fontSize || undefined });
  const navigate = (event: KeyboardEvent<HTMLDivElement>) => {
    const current = (event.target as HTMLElement).closest<HTMLElement>('[data-text-size]');
    if (!current) return;
    const enabled = choices.filter(choice => !choice.disabled);
    if (!enabled.length) return;
    const index = enabled.findIndex(choice => choice.value === current.dataset.textSize);
    const target = event.key === 'Home' ? 0 : event.key === 'End' ? enabled.length - 1 :
      ['ArrowRight', 'ArrowDown'].includes(event.key) ? (index + 1) % enabled.length :
      ['ArrowLeft', 'ArrowUp'].includes(event.key) ? (index + enabled.length - 1) % enabled.length : null;
    if (target === null) return;
    event.preventDefault();
    select(enabled[target].value);
    event.currentTarget.querySelectorAll<HTMLButtonElement>('[data-text-size]:not(:disabled)')[target]?.focus();
  };
  return <fieldset className="site-heading-setting site-text-size-setting">
    <legend><SettingLabel onReset={() => select('')} resetDisabled={!override}
      resetLabel="Reset text size to section default">Text size</SettingLabel></legend>
    <div className="site-heading-options site-text-size-options" role="radiogroup" aria-label="Text size" onKeyDown={navigate}
      style={{ gridTemplateColumns: `repeat(${Math.min(choices.length, 5)}, minmax(0, 1fr))` }}>
      {choices.map((choice, index) => <wp.components.Button key={choice.value} type="button" role="radio"
        aria-checked={selected === choice.value} disabled={choice.disabled}
        tabIndex={!choice.disabled && (selected === choice.value || (!choices.some(option => !option.disabled && option.value === selected) && index === 0)) ? 0 : -1}
        data-text-size={choice.value} onClick={() => select(choice.value)}>{choice.label}</wp.components.Button>)}
    </div>
  </fieldset>;
}
export function TextAppearanceControl(props: any) {
  if (props.options?.itemPanel && !props.controls) return null;
  const { value = {}, setValue } = props;
  const color = <AppearanceColorButton label={`${props.field.label ?? 'Text'} color settings`} value={value.color} onChange={(color: string) => setValue({ ...value, color })} />;
  return props.options?.fontSize && !props.controls ? <OrderedInspectorControls order={props.field.order}>
    <wp.components.PanelBody title={props.field.label ?? 'Text'} initialOpen>
      <TextSizeControl {...props} />
      <div className="site-field-appearance site-text-color-setting"><span>Text color</span>{color}</div>
    </wp.components.PanelBody>
  </OrderedInspectorControls> : <AppearancePanel {...props}>{color}</AppearancePanel>;
}
export function IconAppearanceControl(props: any) {
  if (props.options?.itemPanel && !props.controls) return null;
  return <AppearancePanel {...props}><AppearanceColorButton label={`${props.field.label ?? 'Icon'} color settings`} paletteLabel="Icon color" value={props.value} onChange={props.setValue} /></AppearancePanel>;
}
