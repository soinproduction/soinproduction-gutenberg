import test from 'node:test';
import assert from 'node:assert/strict';
import {buildSync} from 'esbuild';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),React=require('react'),{renderToStaticMarkup:render}=require('react-dom/server');
const {parseDocument,DomUtils}=require('htmlparser2');
let opened=0,registered,handlers=new Map(),changed,innerOptions=[];
const Button=({children,label,className,onClick,disabled,...props})=>{
 const name=props['aria-label']??label;
 if(name&&onClick)handlers.set(name,onClick);
 return React.createElement('button',{className:['components-button',className].filter(Boolean).join(' '),'aria-label':name,onClick,disabled},children);
};
const oldWp=globalThis.wp;
globalThis.wp={components:{Button,__experimentalUnitControl:()=>null,TextControl:()=>null,PanelBody:({children})=>children,Dropdown:({renderToggle})=>renderToggle({onToggle:()=>opened++,isOpen:false})},
 blockEditor:{RichText:({tagName='span',value,className})=>React.createElement(tagName,{className,dangerouslySetInnerHTML:{__html:value??''}}),InspectorControls:()=>null,
  useBlockProps:props=>props,useBlockEditContext:()=>({name:'site/example',clientId:'column'}),
  useInnerBlocksProps:(props,options)=>{innerOptions.push(options);const {renderAppender}=options;return {...props,children:renderAppender?React.createElement('div',{className:'block-list-appender'},React.createElement(renderAppender)):null};},
  Inserter:({renderToggle})=>renderToggle({onToggle:()=>opened++,disabled:false,isOpen:false}),
  InnerBlocks:{ButtonBlockAppender:()=>React.createElement(Button,{label:'Add native block',onClick:()=>opened++})}},
 data:{useRegistry:()=>globalThis.wp.data,useSelect:fn=>fn(()=>({getBlockRootClientId:()=> 'parent',getBlockAttributes:()=>({data:{}}),getBlocks:()=>[{clientId:'column',name:'site/example-column'}],getBlockCount:()=>1})),dispatch:()=>({}),select:()=>({getBlock:()=>({name:'site/example'})})},
 blocks:{registerBlockType:(_name,settings)=>{registered=settings;}}};
const output=buildSync({stdin:{contents:`export {addClasses,addStyle,addVariables} from './core/editor/add-position';export {SchemaEditor} from './core/fields/editor';export {FieldScope} from './core/fields/render';export {List} from './components/list';export {Buttons} from './components/buttons';export {Paragraphs} from './components/paragraphs';export {Records} from './components/records';export {Categories} from './components/categories';export {Area} from './components/area';export {Text} from './components/text';export {Drag,dragDefinition} from './components/drag';export {Cols} from './components/cols';export {registerFlowColumn} from './components/drag/editor';`,resolveDir:process.cwd(),loader:'tsx'},bundle:true,write:false,format:'cjs',platform:'node',packages:'external',jsx:'automatic'});
const m={exports:{}};const jsxRuntime=require('react/jsx-runtime');
const capture=make=>(type,props,key)=>{if(typeof type==='string'&&props?.['aria-label']){if(props.onClick)handlers.set(props['aria-label'],props.onClick);if(props.onKeyDown)handlers.set(props['aria-label']+':keydown',props.onKeyDown);}return make(type,props,key);};
new Function('module','exports','require',output.outputFiles[0].text)(m,m.exports,id=>id==='react/jsx-runtime'?{...jsxRuntime,jsx:capture(jsxRuntime.jsx),jsxs:capture(jsxRuntime.jsxs)}:require(id));
const api=m.exports,{addClasses,addStyle,addVariables,SchemaEditor,FieldScope,List,Buttons,Paragraphs,Records,Categories,Area,Text,Drag,Cols,registerFlowColumn}=api;
const h=React.createElement,position='top 0 left -20';
const all=(html,condition)=>DomUtils.findAll(condition,parseDocument(html).children);
const hasClass=(node,name)=>node.type==='tag'&&(node.attribs.class??'').split(' ').includes(name);
function editor(Component,props,data={}){
 handlers=new Map();changed=undefined;
 const element=h(Component,props),schema=[{name:props.name,...Component.field(props)}];
 return render(h(SchemaEditor,{schema,data,site:{},Component:()=>element,blockName:'site/example',onChange:next=>{changed=next;}}));
}
function exact(node){assert.ok(node,'Appender exists');const style=node.attribs.style??'';assert.match(style,/position:absolute/);assert.match(style,/top:0px/);assert.match(style,/left:-20px/);assert.match(style,/right:auto/);assert.match(style,/transform:none/);}
test.after(()=>{globalThis.wp=oldWp;});

test('old alignments keep their classes and do not gain any positioning styles',()=>{
 assert.equal(addClasses(),undefined);assert.equal(addStyle(),undefined);assert.equal(addVariables(),undefined);
 for(const y of ['top','bottom'])for(const x of ['left','center','right']){
  assert.equal(addClasses(y+' '+x),`is-${y} is-${x}`);assert.equal(addStyle(y+' '+x),undefined);assert.equal(addVariables(y+' '+x),undefined);
 }
});
test('coordinates accept zero, negatives, decimals and CSS units with exact edges',()=>{
 assert.deepEqual(addStyle(position),{position:'absolute',top:'0px',right:'auto',bottom:'auto',left:'-20px',margin:0,padding:0,transform:'none',zIndex:5});
 assert.equal(addClasses(position),'is-top is-left');
 assert.equal(addStyle('left -20').bottom,'0px');assert.equal(addStyle('left -20').right,'auto');
 assert.equal(addStyle('bottom 1.5rem right -2%').bottom,'1.5rem');assert.equal(addStyle('bottom 1.5rem right -2%').right,'-2%');
 assert.equal(addStyle('top -.5em center').left,'50%');assert.equal(addStyle('top -.5em center').transform,'translateX(-50%)');
 assert.equal(addStyle('left auto right 0').left,'auto');assert.equal(addStyle('top 0 left 0 right 0').right,'0px');
 assert.equal(addVariables(position)['--site-add-left'],'-20px');
 for(const invalid of ['top nope left 0','left calc(1px)','top 1; color red'])assert.throws(()=>addStyle(invalid),/Invalid buttonPosition/);
});
test('List and gallery appenders receive coordinates, retain actions and obey max',()=>{
 for(const gallery of [false,true]){
  const props={name:'items',label:'Items',buttonPosition:position,gallery,children:h(Text,{name:'title'})};
  const html=editor(List,props,{items:[{title:'First'}]});
  const appender=all(html,node=>hasClass(node,'site-collection-add'))[0];exact(appender);
  if(!gallery){handlers.get('Add Items')({stopPropagation(){}});assert.equal(changed.items.length,2);assert.equal(changed.items[0].title,'First');}
  assert.equal(all(editor(List,{...props,max:1},{items:[{title:'First'}]}),node=>hasClass(node,'site-collection-add')).length,0);
 }
});
test('Buttons and Paragraphs pass exact positions into the actual editor controls',()=>{
 exact(all(editor(Buttons,{name:'actions',buttonPosition:position},{actions:[]}),n=>hasClass(n,'site-editor-add'))[0]);
 handlers.get('Add button')();assert.equal(changed.actions.length,1);
 exact(all(editor(Paragraphs,{name:'copy',buttonPosition:position},{copy:[]}),n=>hasClass(n,'site-description-add'))[0]);
 handlers.get('Add paragraph')();assert.equal(changed.copy.length,1);
});
test('Records and Categories position manual add controls and preserve selected data',()=>{
 for(const [Component,extra] of [[Records,{type:'post'}],[Categories,{taxonomy:'genre',mode:'tabs',tab:h('span',null,'Tab'),children:h('p',null,'Panel')} ]]){
  const props={name:'items',manual:true,buttonPosition:position,children:h('span',null,'Card'),...extra};
  const html=editor(Component,props,{items:[]});exact(all(html,n=>hasClass(n,'site-record-add'))[0]);
 }
});
test('Area positions its existing add palette and still adds the chosen field',()=>{
 const props={name:'content',buttonPosition:position,children:h(Text,{name:'copy',label:'Text'})};
 const html=editor(Area,props,{content:[]});
 exact(all(html,n=>n.type==='tag'&&(n.attribs.style??'').includes('position:absolute'))[0]);
 handlers.get('Add Text')();assert.equal(changed.content.length,1);assert.equal(changed.content[0].type,'text');
});
test('plain Drag, flow Drag and Cols forward exact positions to Gutenberg appenders',()=>{
 const html=editor(Drag,{name:'intro',buttonPosition:position,children:h(Text,{name:'title'})},{});
 const plain=all(html,n=>hasClass(n,'site-drag'))[0];assert.equal(plain.attribs['data-site-add-positioned'],'true');assert.match(plain.attribs.style,/--site-add-left:-20px/);
 handlers.get('Add block')();assert.ok(opened>0);
 const children=h(Cols,{name:'body',buttonPosition:position},h(Text,{name:'title'}));
 const flowProps={name:'intro',buttonPosition:position,grid:12,children},field={name:'intro',...Drag.field(flowProps)};
 assert.equal(field.controlOptions.toolbarPosition,position);
 exact(all(editor(Drag,flowProps,{}),n=>hasClass(n,'site-flow-drag-tools'))[0]);
 handlers.get('Add column')();
 registerFlowColumn({name:'site/example'},field);
 const column=render(h(registered.edit,{attributes:{palette:'body'},setAttributes:()=>{},clientId:'column'}));
 const node=all(column,n=>hasClass(n,'site-flow-column'))[0];assert.equal(node.attribs['data-site-add-positioned'],'true');assert.match(node.attribs.style,/--site-add-left:-20px/);
});
test('coordinates change neither frontend markup nor field data for existing components',()=>{
 const examples=[
  [List,{name:'items',children:h(Text,{name:'title'})},{items:[{title:'First'}]}],
  [Buttons,{name:'actions'},{actions:[{text:'Action',url:'/example'}]}],
  [Paragraphs,{name:'copy'},{copy:['Paragraph']}],
  [Records,{name:'items',type:'post',manual:true,children:h('p',null,'Card')},{items:[]}],
  [Categories,{name:'items',taxonomy:'genre',manual:true,children:h('span',null,'Tab')},{items:[]}],
  [Area,{name:'content',children:h(Text,{name:'copy'})},{content:[]}],
 ];
 for(const [Component,props,data] of examples){
  const view=buttonPosition=>render(h(FieldScope,{schema:[{name:props.name,...Component.field(props)}],value:data,site:{}},h(Component,{...props,buttonPosition})));
  assert.equal(view(position),view(undefined));
  assert.doesNotMatch(view(position),/--site-add-|site-add-positioned/);
 }
});

test('ordinary lists add through a keyboard-accessible framed grid tile, including empty lists',()=>{
 const props={name:'items',label:'Items',buttonText:'Add Item',children:h('article',null,h(Text,{name:'title'}))};
 let html=editor(List,props,{items:[{title:'First'}]});
 const tile=all(html,n=>hasClass(n,'site-collection-add'))[0];
 assert.equal(tile.attribs.role,'button');assert.equal(tile.attribs.tabindex,'0');assert.equal(tile.attribs['aria-label'],'Add Item');
 assert.ok(tile.parent.children.some(n=>hasClass(n,'site-editor-row')),'frame is the next grid cell');
 assert.equal(all(html,n=>hasClass(n,'site-editor-add')).length,0);
 assert.equal(all(html,n=>hasClass(n,'site-record-add-frame')).length,1);
 assert.ok(all(html,n=>hasClass(n,'site-record-add-shape'))[0].attribs.inert!==undefined);
 handlers.get('Add Item:keydown')({key:'Enter',preventDefault(){},stopPropagation(){}});
 assert.equal(changed.items.length,2);assert.equal(changed.items[0].title,'First');
 html=editor(List,props,{items:[]});
 assert.equal(all(html,n=>hasClass(n,'site-collection-add')).length,1);
 handlers.get('Add Item')({stopPropagation(){}});assert.equal(changed.items.length,1);
 html=editor(List,{...props,max:1},{items:[{title:'First'}]});
 assert.equal(all(html,n=>hasClass(n,'site-collection-add')).length,0);
});

 test('new column templates use the shared element type while saved aliases remain accepted',()=>{
 innerOptions=[];
 const flowProps={name:'content',grid:12,allow:['core/list'],children:[h(Cols,{name:'first',key:'first'},h(Text,{name:'copy'})),h(Cols,{name:'second',key:'second'},h(Text,{name:'body'}))]};
 const field={name:'content',...Drag.field(flowProps)};
 editor(Drag,flowProps,{});
 const flow=innerOptions.find(options=>options.template?.length===2);
 assert.deepEqual(flow.template.map(column=>column[2][0][0]),['site/example-element','site/example-element']);
 registerFlowColumn({name:'site/example'},field);
 render(h(registered.edit,{attributes:{palette:'first'},setAttributes:()=>{},clientId:'column'}));
 assert.deepEqual(innerOptions.at(-1).allowedBlocks,['site/example-element','site/example-first-element','site/example-second-element','core/list']);
 });
