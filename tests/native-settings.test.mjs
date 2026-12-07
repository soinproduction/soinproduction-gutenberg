import test from 'node:test';
import assert from 'node:assert/strict';
import {buildSync} from 'esbuild';
import {createRequire} from 'node:module';
import {createElement as h} from 'react';
import {renderToStaticMarkup as render} from 'react-dom/server';
import {nativeControls} from './native-controls.mjs';
const require=createRequire(import.meta.url),m={exports:{}};
const result=buildSync({stdin:{contents:`export {RepeatableList} from './core/editor/repeater';export {ButtonWidthControl} from './core/editor/button-width';export {ButtonIconSettings} from './core/editor/button-icon-settings';export {CollectionDisplaySettings} from './core/editor/collection-display';export {WidthPicker,LayoutPicker} from './modules/forms/frontend/layout-controls';export {SelectControl} from './ui/select';`,resolveDir:process.cwd(),loader:'tsx'},bundle:true,write:false,platform:'node',format:'cjs',packages:'external',jsx:'automatic'});
const initialWp=globalThis.wp;globalThis.wp={components:{...nativeControls,Button:p=>globalThis.wp.components.Button(p),PanelBody:p=>globalThis.wp.components.PanelBody(p)}};
new Function('module','exports','require',result.outputFiles[0].text)(m,m.exports,require);globalThis.wp=initialWp;
const {RepeatableList,ButtonWidthControl,ButtonIconSettings,CollectionDisplaySettings,WidthPicker,LayoutPicker,SelectControl}=m.exports;
function withControls(run){const old=globalThis.wp,captured={groups:[],ranges:[],selects:[],choices:[],numbers:[]};globalThis.wp={components:{...nativeControls,
 Button:()=>null,TextControl:()=>null,Dropdown:()=>null,
 __experimentalToggleGroupControl:p=>{captured.groups.push(p);return p.children;},RangeControl:p=>{captured.ranges.push(p);return null;},SelectControl:p=>{captured.selects.push(p);return null;},
 __experimentalNumberControl:p=>{captured.numbers.push(p);return null;},DropdownMenu:p=>p.children({onClose(){captured.closed=true;}}),MenuItemsChoice:p=>{captured.choices.push(p);return null;}}};try{run(captured);}finally{globalThis.wp=old;}}
test('native width controls preserve arbitrary percentages and map Auto/reset to the existing empty value',()=>withControls(c=>{
 let next;render(h(ButtonWidthControl,{value:37,onChange:v=>next=v}));assert.equal(c.groups[0].value,37);assert.equal(c.ranges[0].value,37);
 assert.deepEqual(c.groups[0].children.map(child=>child.props.value),[0,25,50,75,100]);c.groups[0].onChange(75);assert.equal(next,75);c.ranges[0].onChange(0);assert.equal(next,undefined);c.ranges[0].onChange(undefined);assert.equal(next,undefined);
}));
test('native icon position and collection settings retain unrelated button and collection values',()=>withControls(c=>{
 let next;const button={text:'Continue',url:'/next',width:37,icon:'custom:arrow',keep:'yes'};render(h(ButtonIconSettings,{value:button,onChange:v=>next=v}));c.groups[0].onChange('before');assert.deepEqual(next,{...button,iconPosition:'before'});
 const value={loading:'show-more',perPage:7,button,other:'keep'};render(h(CollectionDisplaySettings,{label:'Cards',value,onChange:v=>next=v}));c.groups.find(g=>g.label==='Loading mode').onChange('pagination');assert.deepEqual(next,{...value,loading:'pagination'});
 c.numbers[0].onChange('4.9');assert.deepEqual(next,{...value,perPage:4});c.choices[0].onSelect('outline');assert.deepEqual(next,{...value,button:{...button,style:'outline'}});assert.equal(c.closed,true);
}));
test('native form selectors retain exact fractional widths and predefined layout arrays',()=>withControls(c=>{
 let next;render(h(WidthPicker,{value:33.3333,onChange:v=>next=v}));const width=c.selects[0];assert.equal(width.value,'33.3333');width.onChange('66.6667');assert.equal(next,66.6667);
 render(h(LayoutPicker,{value:'33 / 33 / 33',onChange:v=>next=v}));c.selects[1].onChange('33 / 33 / 33');assert.deepEqual(next,[33.3333,33.3333,33.3333]);c.selects[1].onChange('');assert.deepEqual(next,[33.3333,33.3333,33.3333]);
}));
test('Kit select API delegates labels, help, empty values and callbacks to the stock WordPress selector',()=>withControls(c=>{
 let next;const options=[{value:'',label:'Default'},{value:'x',label:'Choice'}];render(h(SelectControl,{label:'Source',help:'Choose a source',value:'',options,onChange:v=>next=v}));assert.equal(c.selects[0].value,'');assert.equal(c.selects[0].label,'Source');assert.deepEqual(c.selects[0].options,options);assert.equal(c.selects[0].__next40pxDefaultSize,true);c.selects[0].onChange('x');assert.equal(next,'x');
}));

test('native repeatable panels preserve field data, add/delete and keyboard reorder callbacks',()=>{
 const old=globalThis.wp,captured={panels:[],buttons:[],fields:[]};let next;
 const items=[{label:'First',url:'/first',keep:1},{label:'Second',url:'/second',keep:2}];
 globalThis.wp={components:{PanelBody:p=>{captured.panels.push(p);return p.children;},Button:p=>{captured.buttons.push(p);return null;}}};
 try{
  render(h(RepeatableList,{items,onChange:v=>next=v,createItem:()=>({label:'Third'}),renderFields:(item,update)=>{captured.fields.push(update);return null;}}));
  assert.equal(captured.panels.length,2);assert.equal(captured.panels[0].opened,false);
  captured.fields[0]({url:'/changed'});assert.deepEqual(next,[{...items[0],url:'/changed'},items[1]]);
  captured.buttons.find(p=>p.className==='site-menu-grip').onKeyDown({key:'ArrowDown',preventDefault(){}});assert.deepEqual(next,[items[1],items[0]]);
  captured.buttons.find(p=>p.className==='site-menu-delete').onClick();assert.deepEqual(next,[items[1]]);
  captured.buttons.find(p=>p.className==='site-menu-add').onClick();assert.deepEqual(next,[...items,{label:'Third'}]);
 }finally{globalThis.wp=old;}
});
