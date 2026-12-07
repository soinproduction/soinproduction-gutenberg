import {nativeControls} from './native-controls.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {buildSync} from 'esbuild';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),module={exports:{}};
const output=buildSync({stdin:{contents:"export {registerListIcons} from './editor/list-icons';export {listColumnsClass,listIconStyle,IconList} from './core/icons/list';export {ContentProvider} from './core/content/context';",resolveDir:process.cwd(),loader:'tsx'},bundle:true,write:false,platform:'node',format:'cjs',packages:'external',jsx:'automatic'});
const original=globalThis.wp;
globalThis.wp={components:{...nativeControls,TextControl:()=>null}};
new Function('module','exports','require',output.outputFiles[0].text)(module,module.exports,require);
globalThis.wp=original;
const {registerListIcons,listColumnsClass,listIconStyle,IconList,ContentProvider}=module.exports;
const {createElement:h}=require('react'),{renderToStaticMarkup:render}=require('react-dom/server');
const icons=[{value:'custom:test:check',label:'Check',set:'Test',svg:'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="m4 12 5 5 11-11"/></svg>'}];

test('list presentation validates columns and palette slugs and keeps unknown icons invisible',()=>{
 assert.equal(listColumnsClass(), '');assert.equal(listColumnsClass({siteListColumns:1}), '');
 for(const n of [2,3])assert.equal(listColumnsClass({siteListColumns:n}),`site-list-columns-${n}`);
 for(const n of [0,4,'2','2 bad'])assert.equal(listColumnsClass({siteListColumns:n}), '');
 assert.equal(listIconStyle({siteListIcon:'missing'} ,icons),undefined);
 assert.deepEqual(listIconStyle({siteListIconColor:'highlight'}),{'--site-list-icon-color':'var(--wp--preset--color--highlight)'});
 assert.equal(listIconStyle({siteListIconColor:'red);background:url(bad)'}),undefined);
});
test('React retains native styles, text colors, ordered attributes and nested list overrides',()=>{
 const meta={siteListIcon:'custom:test:check',siteListIconColor:'highlight',siteListColumns:2};
 const nested={name:'core/list',attrs:{metadata:{siteListColumns:3,siteListIconColor:'contrast'}},innerBlocks:[]};
 const html=render(h(ContentProvider,{site:{icons}},h(IconList,{metadata:meta,items:[{attrs:{metadata:{siteListIconColor:'contrast'}},innerBlocks:[nested]}]},
  h('ol',{className:'wp-block-list has-contrast-color',start:3,style:{marginTop:'1em'}},h('li',{style:{fontWeight:600}},'One',h('ul',{className:'wp-block-list'},h('li',null,'Nested')))))));
 assert.match(html,/class="wp-block-list has-contrast-color site-icon-list site-list-columns-2"/);
 assert.match(html,/start="3"/);assert.match(html,/margin-top:1em/);assert.match(html,/font-weight:600;--site-list-icon-color:var\(--wp--preset--color--contrast\)/);
 assert.match(html,/class="wp-block-list site-list-columns-3"/);
 assert.equal((html.match(/site-icon-list/g)||[]).length,1);
});
test('editor settings use the provided palette, update each color separately and preserve metadata',()=>{
 const old=globalThis.wp,filters={},palettes=[],buttons=[],groups=[];
 const palette=[{slug:'contrast',color:'#181818'},{slug:'highlight',color:'#cc8800'}];
 globalThis.wp={domReady:fn=>fn(),data:{select:()=>({getSettings:()=>({blockInspectorTabs:{'core/heading':false}})}),dispatch:()=>({updateSettings:settings=>{assert.deepEqual(settings.blockInspectorTabs,{'core/heading':false,'core/list':false,'core/list-item':false});}})},hooks:{addFilter:(hook,key,fn)=>filters[hook]=fn},
  blockEditor:{useSettings:()=>[palette],InspectorControls:({children})=>children,BlockControls:()=>null},
  components:{...nativeControls,__experimentalToggleGroupControl:p=>{groups.push(p);return p.children;},PanelBody:({children})=>children,BaseControl:({children})=>children,ColorPalette:p=>{palettes.push(p);return null;},ButtonGroup:({children})=>children,Button:p=>{buttons.push(p);return null;}}};
 try{
  registerListIcons(()=>({icons}),{settings:true,compact:true});
  let patch;
  const metadata={siteListIcon:icons[0].value,siteListIconColor:'highlight',bindings:{content:{source:'test'}}};
  const props={name:'core/list',clientId:'list',isSelected:true,attributes:{textColor:'contrast',metadata,style:{color:{text:'#123456',background:'#abcdef'},spacing:{margin:'1em'}}},setAttributes:p=>patch=p};
  render(h(filters['editor.BlockEdit'](()=>null),props));
  assert.equal(palettes.length,2);assert.equal(palettes[0].value,'#181818');assert.equal(palettes[1].value,'#cc8800');
  assert.equal(palettes[0].disableCustomColors,true);assert.deepEqual(palettes[1].colors,palette);
  palettes[1].onChange('#181818');assert.deepEqual(patch,{metadata:{...metadata,siteListIconColor:'contrast'}});
  palettes[0].onChange('#cc8800');assert.equal(patch.textColor,'highlight');assert.equal(patch.style.color.text,undefined);assert.equal(patch.style.color.background,'#abcdef');assert.deepEqual(patch.style.spacing,{margin:'1em'});
  groups.find(g=>g.label==='Columns').onChange(3);assert.deepEqual(patch,{metadata:{...metadata,siteListColumns:3}});
  groups.find(g=>g.label==='Columns').onChange(1);assert.equal(patch.metadata.siteListColumns,undefined);assert.deepEqual(patch.metadata.bindings,metadata.bindings);
  palettes[1].onChange(undefined);assert.equal(patch.metadata.siteListIconColor,undefined);
 }finally{globalThis.wp=old;}
});
test('legacy registration retains its inspector and column-only preview works without an icon',()=>{
 const old=globalThis.wp,filters={};
 globalThis.wp={hooks:{addFilter:(hook,key,fn)=>filters[hook]=fn},blockEditor:{BlockControls:()=>null},components:{...nativeControls,}};
 try{
  registerListIcons(()=>({icons}));
  const html=render(h(filters['editor.BlockListBlock'](p=>h('ul',{className:p.className,style:p.wrapperProps.style})),{name:'core/list',attributes:{metadata:{siteListColumns:3}},wrapperProps:{style:{color:'red'}}}));
  assert.match(html,/site-list-columns-3/);assert.match(html,/color:red/);assert.doesNotMatch(html,/site-icon-list/);
  render(h(filters['editor.BlockEdit'](()=>null),{name:'core/list',isSelected:true,attributes:{}}));
 }finally{globalThis.wp=old;}
});
