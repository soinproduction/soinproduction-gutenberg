import { useRef } from 'react';
import { OrderedInspectorControls } from './inspector.js';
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
function AppearancePanel({ field, children, controls }: any) {
  return controls ? <div className="site-field-appearance">{children}</div> : <OrderedInspectorControls order={field.order}><wp.components.PanelBody title={(field.label ?? 'Text') + ' appearance'} initialOpen>{children}</wp.components.PanelBody></OrderedInspectorControls>;
}
export function TextAppearanceControl(props: any) {
  if (props.options?.itemPanel && !props.controls) return null;
  const { value = {}, setValue } = props;
  return <AppearancePanel {...props}><Palette label="Text color" value={value.color} onChange={(color: string) => setValue({ ...value, color })} /></AppearancePanel>;
}
export function IconAppearanceControl(props: any) {
  if (props.options?.itemPanel && !props.controls) return null;
  return <AppearancePanel {...props}><Palette label="Icon color" value={props.value} onChange={props.setValue} /></AppearancePanel>;
}
