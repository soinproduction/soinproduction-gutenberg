import {nativeControls} from './native-controls.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {buildSync} from 'esbuild';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),module={exports:{}};
const out=buildSync({stdin:{contents:"export {FieldScope,Relationship,RecordLink,RecordTitle,useRecordLink} from './core/fields/render';export * from './core/fields/record-link';export {SchemaEditor} from './core/fields/editor';export {RecordLinkFormat,registerRecordLinkFormat} from './core/editor/record-link-format';",resolveDir:process.cwd(),loader:'tsx'},bundle:true,write:false,platform:'node',format:'cjs',packages:'external',jsx:'automatic'});
const originalWp=globalThis.wp;globalThis.wp={components:{...nativeControls,},blockEditor:{}};
new Function('module','exports','require',out.outputFiles[0].text)(module,module.exports,require);globalThis.wp=originalWp;
const {FieldScope,Relationship,RecordLink,RecordTitle,useRecordLink,recordLinkUrl,withoutRecordLinks,SchemaEditor,RecordLinkFormat,registerRecordLinkFormat}=module.exports;
const {createElement:h}=require('react'),{renderToStaticMarkup}=require('react-dom/server');
const schema=[{name:'cards',type:'relationship',postType:'post'}];
const manual={id:'local',manual:true,title:'<a href="/old/"><strong>Example</strong></a>',url:''};
test('legacy title links provide a safe whole-record URL without discarding formatting',()=>{
 assert.equal(recordLinkUrl(manual),'/old/');assert.equal(withoutRecordLinks(manual.title),'<strong>Example</strong>');
 assert.equal(recordLinkUrl({...manual,url:'/explicit/'}),'/explicit/');
 assert.equal(recordLinkUrl({...manual,title:'<a href="javascript:alert(1)">Bad</a>'}),'');
 assert.equal(withoutRecordLinks('A <a href="/one/"><em>B</em> C</a> D'),'A <em>B</em> C D');
});
test('RecordLink renders one anchor around prefix, title and suffix including legacy inline links',()=>{
 const html=renderToStaticMarkup(h(FieldScope,{schema,value:{cards:[manual]},site:{}},h(Relationship,{name:'cards'},h(RecordLink,null,h(RecordTitle,{as:'span',beforeText:'View ',afterText:' now'})))));
 assert.equal((html.match(/<a\b/g)||[]).length,1);assert.match(html,/<a href="\/old\/">.*View .*Example.* now.*<\/a>/);
});
test('whole-link editing changes URL and unwraps legacy title links, preserving selection and other fields',()=>{
 let link,next;const Capture=()=>{link=useRecordLink();return null;};
 const value={cards:[manual],keep:'same'};
 renderToStaticMarkup(h(FieldScope,{schema,value,site:{},edit:()=>null,onChange:value=>{next=value;}},h(Relationship,{name:'cards'},h(RecordLink,null,h(Capture)))));
 link.setUrl('/new/');assert.equal(next.cards[0].url,'/new/');assert.equal(next.cards[0].title,'<strong>Example</strong>');assert.equal(next.keep,'same');
 link.setUrl('');assert.equal(recordLinkUrl(next.cards[0]),'');assert.equal(next.cards[0].title,'<strong>Example</strong>');
});
test('editor uses the whole-link format on prefix, manual title and suffix without core inline links',()=>{
 const original=globalThis.wp,inputs=[];
 const passthrough=({children})=>children;
 globalThis.wp={blockEditor:{useBlockProps:props=>props,InspectorControls:passthrough,RichText:props=>{inputs.push(props);return h(props.tagName,{dangerouslySetInnerHTML:{__html:props.value??''}});}},components:{...nativeControls,PanelBody:passthrough,Button:props=>h('button',null,props.children),TextControl:()=>null}};
 const Component=()=>h(Relationship,{name:'cards'},h(RecordLink,null,h(RecordTitle,{as:'span',name:'link',beforeText:'View ',afterText:''})));
 try{
  renderToStaticMarkup(h(SchemaEditor,{schema,Component,data:{cards:[manual]},onChange:()=>{}}));
  const title=inputs.find(input=>input.value==='View <strong>Example</strong>');assert.ok(title);
  assert.ok(title.allowedFormats.includes('site/record-link'));assert.ok(!title.allowedFormats.includes('core/link'));
  assert.equal(inputs.length,1);assert.ok(!title.value.includes('<a '));
 }finally{globalThis.wp=original;}
});
test('link toolbar reports the whole record URL and removing via shortcut updates the record',()=>{
 const original=globalThis.wp,shortcuts=[];let button,next;
 globalThis.wp={blockEditor:{RichTextToolbarButton:props=>{button=props;return null;},RichTextShortcut:props=>{shortcuts.push(props);return null;}}};
 try{
  renderToStaticMarkup(h(FieldScope,{schema,value:{cards:[manual]},site:{},edit:()=>null,onChange:value=>{next=value;}},h(Relationship,{name:'cards'},h(RecordLink,null,h(RecordLinkFormat)))));
  assert.equal(button.name,'link');assert.equal(button.isActive,true);shortcuts.find(shortcut=>shortcut.type==='primaryShift').onUse();assert.equal(recordLinkUrl(next.cards[0]),'');
 }finally{globalThis.wp=original;}
});

test('registration uses the real WordPress public API and does not stop editor boot',()=>{
 const original=globalThis.wp,formats=new Map();let calls=0;
 globalThis.wp={richText:{registerFormatType:(name,settings)=>{calls++;formats.set(name,settings);}},data:{select:name=>{assert.equal(name,'core/rich-text');return {getFormatType:name=>formats.get(name)};}}};
 try{
  assert.equal(globalThis.wp.richText.getFormatType,undefined);
  assert.doesNotThrow(()=>registerRecordLinkFormat());assert.equal(calls,1);assert.equal(formats.get('site/record-link').edit,RecordLinkFormat);
  registerRecordLinkFormat();assert.equal(calls,1);
 }finally{globalThis.wp=original;}
});
