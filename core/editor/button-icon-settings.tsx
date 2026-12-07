import { IconPicker } from './icons.js';
import { AlignHorizontalJustifyStart, AlignHorizontalJustifyEnd } from 'lucide-react';
declare const wp: any;
/** Shared button icon and placement controls, available even before choosing an icon. */
export function ButtonIconSettings({ value, onChange }: { value: any; onChange: (value: any) => void }) {
 return <div className="site-button-icon-settings">
  <wp.components.__experimentalToggleGroupControl label="Icon position" isBlock value={value.iconPosition||'after'}
    onChange={(iconPosition:string)=>onChange({...value,iconPosition})} __next40pxDefaultSize __nextHasNoMarginBottom>
    {([{value:'before',label:'Before text',Icon:AlignHorizontalJustifyStart},{value:'after',label:'After text',Icon:AlignHorizontalJustifyEnd}] as const).map(({value:position,label,Icon})=>
      <wp.components.__experimentalToggleGroupControlOptionIcon key={position} value={position} label={label} icon={<Icon size={20} aria-hidden="true" />} />)}
  </wp.components.__experimentalToggleGroupControl>
  <IconPicker allowImage={false} value={{type:value.icon||'none'}} onChange={(icon:any)=>onChange({...value,icon:icon.type==='none'?'':icon.type})} />
 </div>;
}
