// Test doubles for WordPress-owned controls. Tests exercise Kit callbacks, not Gutenberg internals.
import {createElement as h} from 'react';
export const nativeControls = {
 SelectControl: ({label,value,options=[],onChange})=>h('label',null,label,h('select',{value,onChange:e=>onChange(e.target.value)},options.map(option=>h('option',{key:option.value,value:option.value},option.label)))),
 __experimentalToggleGroupControl: ({label,children})=>h('div',{'aria-label':label},children),
 __experimentalToggleGroupControlOption: ({label})=>h('span',null,label),
 __experimentalToggleGroupControlOptionIcon: ({label})=>h('span',null,label),
 RangeControl: ()=>null,
 SearchControl: ()=>null,
 __experimentalNumberControl: ()=>null,
 PanelBody: ({children})=>children,
 DropdownMenu: ()=>null,
 MenuItemsChoice: ()=>null,
};
