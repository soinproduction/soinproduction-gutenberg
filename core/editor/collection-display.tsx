import { ButtonIconSettings } from './button-icon-settings.js';
import { ButtonStylePicker } from '../../components/buttons/shared/index.js';
import { LayoutGrid, ListOrdered, ArrowDown, Plus, ImagePlus, X } from 'lucide-react';
declare const wp: any;
const modes = [
  { value: 'all', label: 'Show all', description: 'Display every item', Icon: LayoutGrid },
  { value: 'pagination', label: 'Pagination', description: 'Numbered pages', Icon: ListOrdered },
  { value: 'lazyload', label: 'Infinite scroll', description: 'Load while scrolling', Icon: ArrowDown },
  { value: 'show-more', label: 'Show more', description: 'Load with a button', Icon: Plus },
];
/** Native Gutenberg controls; the authored collection owns its content and markup. */
export function CollectionDisplaySettings({ label, value, onChange }: { label: string; value: any; onChange: (value: any) => void }) {
  const display=value ?? {}, mode=display.loading ?? 'all';
  return <div className="site-list-display-settings">
    <p className="site-collection-display-title">{label}</p>
    <wp.components.__experimentalToggleGroupControl label="Loading mode" isBlock value={mode}
      onChange={(loading:string)=>onChange({...display,loading})} __next40pxDefaultSize __nextHasNoMarginBottom>
      {modes.map(({value,label,Icon})=><wp.components.__experimentalToggleGroupControlOptionIcon key={value} value={value} label={label}
        icon={<Icon size={20} strokeWidth={1.75} aria-hidden="true" />} />)}
    </wp.components.__experimentalToggleGroupControl>
    {mode!=='all' && <wp.components.__experimentalNumberControl label="Items per page" min={1} step={1} value={display.perPage ?? 7} spinControls="custom" __next40pxDefaultSize
      onChange={(raw:string)=>{const perPage=Number(raw);if(Number.isFinite(perPage)&&perPage>=1)onChange({...display,perPage:Math.floor(perPage)});}} />}
    {mode==='show-more' && <div className="site-collection-button-settings">
      <div className="site-collection-button-row"><wp.components.TextControl label="Button text" __next40pxDefaultSize __nextHasNoMarginBottom value={display.button?.text ?? 'LoadMore'} placeholder="LoadMore" onChange={(text:string)=>onChange({...display,button:{...display.button,text}})} />
      <ButtonStylePicker button={display.button??{}} onChange={button=>onChange({...display,button})} />
      <wp.components.Dropdown popoverProps={{placement:'bottom-end'}} renderToggle={({isOpen,onToggle}:any)=><wp.components.Button label="Button icon" aria-label="Button icon" aria-expanded={isOpen} aria-pressed={Boolean(display.button?.icon && display.button.icon!=='none')} className="site-collection-icon-toggle" onClick={onToggle}><ImagePlus size={20} /></wp.components.Button>} renderContent={({onClose}:any)=><div className="site-collection-icon-popover"><div className="site-collection-icon-header"><span>Button icon</span><wp.components.Button label="Close" aria-label="Close icon settings" onClick={onClose}><X size={16} aria-hidden="true" /></wp.components.Button></div><ButtonIconSettings value={display.button??{}} onChange={button=>onChange({...display,button})} /></div>} />
      </div>
    </div>}
  </div>;
}
