import {nativeControls} from './native-controls.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import {execFileSync} from 'node:child_process';
import {buildSync} from 'esbuild';import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),React=require('react'),{renderToStaticMarkup:render}=require('react-dom/server'),{parseDocument,DomUtils}=require('htmlparser2'),h=React.createElement;
let rich,keyboard,next,controls=[];const oldWp=globalThis.wp;
globalThis.wp={components:{...nativeControls,Button:({children,label,isDestructive,...p})=>h('button',{'aria-label':label,...p},children),PanelBody:({children})=>children,TextControl:p=>{controls.push(p);return null;},ComboboxControl:()=>null,Dropdown:()=>null},blockEditor:{useBlockProps:p=>p,InspectorControls:({children})=>children,RichText:p=>{rich=p;return h(p.tagName,{'aria-label':p['aria-label'],dangerouslySetInnerHTML:{__html:p.value??''}});}}};
const out=buildSync({stdin:{contents:"export {Link} from './components/link';export {FieldScope} from './core/fields/render';export {ContentProvider} from './core/content/context';export {SchemaEditor} from './core/fields/editor';export * as Blueprint from './adapters/wordpress/blueprint';",resolveDir:process.cwd(),loader:'tsx'},bundle:true,write:false,platform:'node',format:'cjs',packages:'external',jsx:'automatic'});
const jsx=require('react/jsx-runtime'),capture=make=>(type,p,key)=>{if(typeof type==='string'&&p.className?.includes('site-inline-link'))keyboard=p.onKeyDownCapture;return make(type,p,key);};
const m={exports:{}};new Function('module','exports','require',out.outputFiles[0].text)(m,m.exports,id=>id==='react/jsx-runtime'?{...jsx,jsx:capture(jsx.jsx),jsxs:capture(jsx.jsxs)}:require(id));
const {Link,FieldScope,ContentProvider,SchemaEditor,Blueprint}=m.exports;
const all=(html,p)=>DomUtils.findAll(p,parseDocument(html).children),cls=(n,c)=>n.type==='tag'&&(n.attribs.class??'').split(' ').includes(c);
const props={name:'action',label:'Industry link',className:'card-link'};
const value={text:'See <strong>how</strong>',url:'/industry/',style:'outline',linkTarget:'_blank',rel:'noopener',keep:'value'};
const view=(value,extra={},site={})=>render(h(ContentProvider,{site},h(FieldScope,{schema:[{name:'action',...Link.field({...props,...extra})}],value:{action:value},site},h(Link,{...props,...extra}))));
const editor=value=>{controls=[];next=undefined;return render(h(SchemaEditor,{schema:[{name:'action',...Link.field(props)}],data:{action:value},site:{},Component:()=>h(Link,props),onChange:v=>next=v}));};
test.after(()=>{globalThis.wp=oldWp;});
test('Link retains a Button link value and renders one plain anchor without button styling',()=>{
 const copy=structuredClone(value),html=view(value),a=all(html,n=>n.name==='a')[0];
 assert.equal(a.attribs.class,'site-link card-link');assert.equal(a.attribs.href,'/industry/');assert.equal(a.attribs.target,'_blank');assert.equal(a.attribs.rel,'noopener');
 assert.equal(all(html,n=>n.name==='a').length,1);assert.doesNotMatch(html,/btn-primary|site-text-link|is-style-studio/);assert.match(html,/<strong>how<\/strong>/);assert.deepEqual(value,copy);
 assert.equal(view({...value,text:''}),'');
});
test('Link resolves stored record IDs and supports a section icon without changing saved data',()=>{
 const icon={value:'custom:test:arrow',label:'Arrow',set:'Test',svg:'<svg xmlns="http://www.w3.org/2000/svg"><path d="M0 0L1 1"/></svg>'};
 const html=view({...value,linkId:7},{icon:icon.value},{services:[{id:7,url:'/current/'}],icons:[icon]});
 assert.match(html,/href="\/current\/"/);assert.match(html,/site-button-icon-after/);
 assert.doesNotMatch(view({...value,icon:''},{icon:icon.value},{icons:[icon]}),/site-button-label/);
});
test('canvas uses the same plain surface and edits only the existing caption',()=>{
 const html=editor(value);assert.equal(all(html,n=>cls(n,'site-inline-link')).length,1);assert.doesNotMatch(html,/btn-primary|site-editor-button|site-text-link/);
 assert.equal(rich.value,value.text);assert.equal(rich['aria-label'],'Industry link');assert.ok(!rich.allowedFormats.includes('core/link'));
 rich.onChange('Changed');assert.deepEqual(next.action,{...value,text:'Changed'});
 assert.ok(controls.some(c=>c.label==='Link text'));assert.ok(!controls.some(c=>c.label==='Button text'));
});
test('link destination controls and keyboard removal preserve caption and other fields',()=>{
 editor({...value,linkId:7,modalId:9});
 keyboard({ctrlKey:true,key:'k',shiftKey:true,preventDefault(){},stopPropagation(){}});
 assert.deepEqual(next.action,{...value,linkId:0,modalId:0,url:''});
 editor(value);controls.find(c=>c.label==='URL').onChange('/new/');assert.deepEqual(next.action,{...value,url:'/new/',modalId:0,linkId:0});
});
test('portable blueprint recognizes Link and PHP preserves plain anchor semantics',()=>{
 const definition=Blueprint.section({slug:'test',title:'Test'},()=>h(Blueprint.Section,null,h(Blueprint.Link,props)));
 assert.equal(definition.static,true);assert.equal(definition.template[0].children[0].type,'Link');
 const temp=fs.mkdtempSync(path.join(os.tmpdir(),'kit-plain-link-'));
 try{
  fs.mkdirSync(temp+'/adapters/wordpress',{recursive:true});fs.mkdirSync(temp+'/generated');fs.copyFileSync('adapters/wordpress/renderer.php',temp+'/adapters/wordpress/renderer.php');fs.writeFileSync(temp+'/generated/connections.php','<?php return [];');
  const encoded=Buffer.from(JSON.stringify({value,props})).toString('base64');
  fs.writeFileSync(temp+'/test.php',`<?php define('ABSPATH','/');function esc_attr($v){return htmlspecialchars((string)$v,ENT_QUOTES,'UTF-8');}function esc_url($v){return $v;}function wp_kses_post($v){return $v;}require __DIR__.'/adapters/wordpress/renderer.php';$c=json_decode(base64_decode('${encoded}'),true);echo SiteTheme\\Rendering\\node(['type'=>'Link','props'=>$c['props']],['data'=>['action'=>$c['value']]]);`);
  const php=execFileSync('php',[temp+'/test.php'],{encoding:'utf8'}),a=all(php,n=>n.name==='a')[0],react=all(view(value),n=>n.name==='a')[0];
  assert.deepEqual(a.attribs,react.attribs);assert.equal(DomUtils.getInnerHTML(a),DomUtils.getInnerHTML(react));
 }finally{fs.rmSync(temp,{recursive:true,force:true});}
});
