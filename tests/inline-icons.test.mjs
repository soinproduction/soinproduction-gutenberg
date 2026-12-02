import test from 'node:test';
import assert from 'node:assert/strict';
import {buildSync} from 'esbuild';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),m={exports:{}};
globalThis.wp={components:{TextControl:()=>null},blockEditor:{},richText:{getActiveObject:v=>v.active??(v.start+1===v.end?v.replacements?.[v.start]:undefined),insertObject:(v,object,start,end)=>({v,object,start,end})}};
const code=buildSync({stdin:{contents:"export {insertInlineIcon,replaceInlineIcon,inlineIcons,registerInlineIcons,InlineIconEdit,inlineIconTarget} from './core/editor/inline-icon';export {richText} from './core/content/rich-text';export {htmlNodes} from './core/content/html';export {ContentProvider} from './core/content/context';",resolveDir:process.cwd()},bundle:true,write:false,platform:'node',format:'cjs',packages:'external',jsx:'automatic'}).outputFiles[0].text;
new Function('module','exports','require',code)(m,m.exports,require);
const{insertInlineIcon,replaceInlineIcon,inlineIcons,registerInlineIcons,InlineIconEdit,inlineIconTarget,richText,htmlNodes,ContentProvider}=m.exports;
const{createElement:h}=require('react'),render=require('react-dom/server').renderToStaticMarkup;
const site={icons:[{value:'example',label:'Example',set:'Generic',svg:'<svg viewBox="0 0 1 1"><path d="M0 0h1v1z"/></svg>'}]};
const icon='<img alt="" class="site-inline-icon" data-icon="example" data-icon-color="accent" aria-hidden="true">';
test('inline insertion preserves selected text and editing replaces only an icon object',()=>{
 const v={text:'Hello world',start:0,end:5};const inserted=insertInlineIcon(v,'example','accent');assert.equal(inserted.start,5);assert.equal(inserted.end,5);assert.equal(v.text,'Hello world');assert.equal(inserted.object.attributes.icon,'example');
 const edited=insertInlineIcon({...v,text:'\ufffcHello',start:0,end:1,active:{type:'site/inline-icon'}},'example');assert.equal(edited.start,0);assert.equal(edited.end,1);
 assert.equal(insertInlineIcon({text:'Hello'},'example').start,5);
});
test('native and Kit rich text resolve current catalogue icons with independent colors',()=>{
 for(const parse of[richText,htmlNodes]){
  const html=render(h(ContentProvider,{site},h('h2',null,parse('Before '+icon+' after'))));assert.match(html,/Before /);assert.match(html,/ after/);assert.match(html,/mask-image:url/);assert.match(html,/color:var\(--wp--preset--color--accent\)/);assert.match(html,/aria-hidden="true"/);
  assert.equal(render(h(ContentProvider,{site},h('p',null,parse(icon.replace('example','missing'))))),'<p></p>');
 }
});
test('inline text colors preserve WordPress palette presets and safe explicit colors',()=>{
 const renderText=s=>render(h('p',null,richText(s)));
 assert.equal(renderText('<span class="has-accent-color has-text-color">Copy</span>'),'<p><span style="color:var(--wp--preset--color--accent)">Copy</span></p>');
 assert.equal(renderText('<mark class="has-inline-color has-accent-color" style="background-color:rgba(0, 0, 0, 0)">Copy</mark>'),'<p><mark style="color:var(--wp--preset--color--accent);background-color:transparent">Copy</mark></p>');
 assert.equal(renderText('<span style="color:#123456">Copy</span>'),'<p><span style="color:#123456">Copy</span></p>');
 assert.equal(renderText('<span style="color:url(unsafe)">Copy</span>'),'<p><span>Copy</span></p>');
});

test('pinned replacement targets its explicit icon after the caret has moved or blurred',()=>{
 const first={type:'site/inline-icon',attributes:{icon:'one',color:'accent'}},second={type:'site/inline-icon',attributes:{icon:'two'}};
 const value={text:'a\ufffcb\ufffcc',start:5,end:5,replacements:[undefined,first,undefined,second,undefined]};
 assert.deepEqual(inlineIcons(value).map(i=>i.position),[1,3]);
 const result=replaceInlineIcon(value,1,'replacement','muted');assert.equal(result.start,1);assert.equal(result.end,2);assert.equal(result.object.attributes.icon,'replacement');assert.equal(result.object.attributes.color,'muted');assert.equal(value.replacements[3],second);
 const blurred=replaceInlineIcon({...value,start:undefined,end:undefined},3,'other');assert.equal(blurred.start,3);assert.equal(blurred.end,4);
 assert.equal(replaceInlineIcon(value,2,'invalid'),value);assert.equal(value.text,'a\ufffcb\ufffcc');
});

test('native lists keep their own icon UI without inline icon controls or library subscriptions',()=>{
 const old=globalThis.wp;let definition,blockName,loads=0;
 globalThis.wp={richText:{registerFormatType:(name,settings)=>definition=settings},data:{select:()=>({getFormatType:()=>undefined})},plugins:{registerPlugin:()=>{}},blockEditor:{useBlockEditContext:()=>({name:blockName}),BlockControls:({children})=>children},components:{ToolbarGroup:({children})=>children,Dropdown:()=>null,Button:()=>null}};
 try{
  registerInlineIcons(()=>{loads++;return site;});
  for(const name of ['core/list','core/list-item']){blockName=name;assert.equal(render(h(definition.edit,{value:{text:'List item',replacements:[]}})),'');}
  assert.equal(loads,0);
  blockName='core/heading';render(h(definition.edit,{value:{text:'Heading',replacements:[]}}));assert.equal(loads,1);
 }finally{globalThis.wp=old;}
});

test('each dropdown captures either the actual selected icon or a new insertion at the caret',()=>{
 const first={type:'site/inline-icon',attributes:{icon:'one',color:'accent'}},second={type:'site/inline-icon',attributes:{icon:'two',color:'muted'}};
 const value={text:'a\ufffcbc\ufffcz',replacements:[undefined,first,undefined,undefined,second,undefined]};
 for(const at of[0,1,2,3,4,5,6])assert.deepEqual(inlineIconTarget({...value,start:at,end:at}),{position:null,insertAt:at,color:''});
 assert.deepEqual(inlineIconTarget({...value,start:1,end:2}),{position:1,insertAt:2,color:'accent'});
 assert.deepEqual(inlineIconTarget({...value,start:4,end:5}),{position:4,insertAt:5,color:'muted'});
 assert.deepEqual(inlineIconTarget({...value,start:0,end:5}),{position:null,insertAt:5,color:''});
 const target=inlineIconTarget({...value,start:3,end:3});const inserted=insertInlineIcon({...value,start:target.insertAt,end:target.insertAt},'new');assert.equal(inserted.start,3);assert.equal(inserted.end,3);assert.equal(value.replacements[1],first);assert.equal(value.replacements[4],second);
});
