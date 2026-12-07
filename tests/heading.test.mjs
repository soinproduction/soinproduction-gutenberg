import {nativeControls} from './native-controls.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {buildSync} from 'esbuild';
import {createRequire} from 'node:module';
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
const require=createRequire(import.meta.url),module={exports:{}};
const output=buildSync({stdin:{contents:"export {Heading} from './components/heading/index';export {HeadingSettingsControl} from './components/heading/editor';export {headingTags,headingStyles,resolveHeading,updateHeadingSettings} from './components/heading/model';export {FieldScope} from './core/fields/render';",resolveDir:process.cwd(),loader:'tsx'},bundle:true,write:false,platform:'node',format:'cjs',packages:'external',jsx:'automatic'});
new Function('module','exports','require',output.outputFiles[0].text)(module,module.exports,require);
const {Heading,HeadingSettingsControl,headingTags,headingStyles,resolveHeading,updateHeadingSettings,FieldScope}=module.exports;
const {createElement:h}=require('react'),{renderToStaticMarkup:render}=require('react-dom/server');
const view=(props,data,extra={})=>render(h(FieldScope,{schema:[{name:'title',...Heading.field(props)}],value:data,site:{},...extra},h(Heading,{name:'title',...props})));

test('Heading supports every semantic tag independently of all six visual classes',()=>{
 for(const tag of headingTags)for(const textStyle of headingStyles){
  assert.equal(view({tag,textStyle},{title:'Example'}),`<${tag} class="${textStyle}">Example</${tag}>`);
 }
});
test('Heading retains legacy string fields, levels and custom section classes by default',()=>{
 for(let level=1;level<=6;level++)assert.equal(view({level,className:'custom'},{title:'Existing'}),`<h${level} class="custom">Existing</h${level}>`);
 assert.deepEqual(Heading.field({label:'Title',level:1}),{type:'richText',tag:'h1',label:'Title',controlOptions:{textAppearanceDefaults:{},headingDefaults:{tag:'h1',textStyle:undefined}}});
 assert.equal(view({}, {title:'Existing'}),'<h2>Existing</h2>');
});
test('saved choices override defaults without affecting sibling headings or repeater rows',()=>{
 const props={level:2,textStyle:'h2'};
 assert.equal(view(props,{title:'First',__headings:{title:{tag:'h3',textStyle:'h1'},second:{tag:'h6',textStyle:'h4'}}}),'<h3 class="h1">First</h3>');
 assert.equal(view(props,{title:'Second',__headings:{title:{tag:'h5',textStyle:'h6'}}}),'<h5 class="h6">Second</h5>');
 assert.deepEqual(resolveHeading({tag:'script',textStyle:'h1 onclick=bad'},{tag:'h4',textStyle:'h3'}),{tag:'h4',textStyle:'h3'});
});
test('heading settings preserve text, other fields and other settings and can be reset',()=>{
 const source={title:'Keep the text',other:'Keep this too',__headings:{second:{tag:'h6'}}};
 const next=updateHeadingSettings(source,'title',{tag:'h3',textStyle:'h1'});
 assert.equal(next.title,source.title);assert.equal(next.other,source.other);
 assert.deepEqual(next.__headings,{second:{tag:'h6'},title:{tag:'h3',textStyle:'h1'}});
 assert.deepEqual(source.__headings,{second:{tag:'h6'}});
 assert.deepEqual(updateHeadingSettings(next,'title',{tag:'',textStyle:''}),source);
 assert.deepEqual(updateHeadingSettings({title:'Keep',__headings:{title:{tag:'h3'}}},'title',{tag:''}),{title:'Keep'});
});
test('the editor receives independent controls and writes settings without replacing rich text',()=>{
 let control,next;
 const data={title:'<em>Existing</em>',other:'Untouched'};
 view({tag:'h2',textStyle:'h1'},data,{onChange:value=>next=value,edit:props=>{
  if(props.field.control==='heading-settings'){control=props;return null;}
  return props.as ? h(props.as,{className:props.className},'Editor text') : null;
 }});
 assert.deepEqual(control.options.defaults,{tag:'h2',textStyle:'h1'});
 control.setValue({tag:'h3',textStyle:'h6'});
 assert.deepEqual(next,{...data,__headings:{title:{tag:'h3',textStyle:'h6'}}});
});
test('the portable PHP renderer matches React for tags, classes, saved overrides and invalid values',()=>{
 const cases=[];
 for(const tag of headingTags)for(const textStyle of headingStyles)cases.push({props:{name:'title',tag,textStyle,className:'layout'},data:{title:'Example <em>title</em>'}});
 for(const tag of ['p','span'])cases.push({props:{name:'title',level:2,textStyle:'h3',className:'layout'},data:{title:'Saved',__headings:{title:{tag,textStyle:'h1'}}}});
 cases.push({props:{name:'title',level:4,className:'layout'},data:{title:'Legacy'}});
 cases.push({props:{name:'title',tag:'h2',textStyle:'h3',className:'layout'},data:{title:'Saved',__headings:{title:{tag:'h6',textStyle:'h1'}}}});
 cases.push({props:{name:'title',tag:'h2',textStyle:'h3',className:'layout'},data:{title:'Invalid',__headings:{title:{tag:'script',textStyle:'invalid'}}}});
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'kit-heading-'));
 try{
  fs.mkdirSync(path.join(root,'adapters/wordpress'),{recursive:true});fs.mkdirSync(path.join(root,'generated'));
  fs.copyFileSync('adapters/wordpress/renderer.php',path.join(root,'adapters/wordpress/renderer.php'));
  fs.writeFileSync(path.join(root,'generated/connections.php'),'<?php return [];');
  const encoded=Buffer.from(JSON.stringify(cases)).toString('base64');
  fs.writeFileSync(path.join(root,'test.php'),`<?php define('ABSPATH','/');function esc_attr($v){return htmlspecialchars((string)$v,ENT_QUOTES,'UTF-8');}function wp_kses_post($v){return $v;}require __DIR__.'/adapters/wordpress/renderer.php';$cases=json_decode(base64_decode('${encoded}'),true);echo json_encode(array_map(fn($c)=>SiteTheme\\Rendering\\node(['type'=>'Heading','props'=>$c['props']],['data'=>$c['data']]),$cases));`);
  const actual=JSON.parse(execFileSync('php',[path.join(root,'test.php')],{encoding:'utf8'}));
  assert.deepEqual(actual,cases.map(({props,data})=>view(props,data)));
 }finally{fs.rmSync(root,{recursive:true,force:true});}
});


test('native heading controls keep tag and style independent and reset separately',()=>{
 const original=globalThis.wp,captured=[],selects=[],toggles=[];
 globalThis.wp={blockEditor:{InspectorControls:({children})=>children},components:{...nativeControls,TextControl:()=>null,PanelBody:({children})=>children,
 SelectControl:p=>{selects.push(p);return null;},__experimentalToggleGroupControl:p=>{toggles.push(p);return p.children;},
 Button:props=>{captured.push(props);return null;}}};
 try{
  let next;
  render(h(HeadingSettingsControl,{field:{label:'Title'},value:{tag:'h3',textStyle:'h1'},options:{defaults:{tag:'h1',textStyle:'h1'}},setValue:value=>next=value}));
  assert.equal(selects[0].value,'h3');assert.deepEqual(selects[0].options.map(o=>o.value),headingTags);
  assert.equal(toggles[0].value,'h1');assert.equal(toggles[0].isBlock,true);
  selects[0].onChange('h5');assert.deepEqual(next,{tag:'h5',textStyle:'h1'});
  toggles[0].onChange('h6');assert.deepEqual(next,{tag:'h3',textStyle:'h6'});
  captured.find(button=>button['aria-label']==='Reset heading style to section default').onClick();assert.deepEqual(next,{tag:'h3',textStyle:undefined});
  captured.find(button=>button['aria-label']==='Reset html tag to section default').onClick();assert.deepEqual(next,{tag:undefined,textStyle:'h1'});
 }finally{globalThis.wp=original;}
});

test('button resets clear persisted overrides through the Heading editor integration',()=>{
 const original=globalThis.wp,captured=[];
 globalThis.wp={blockEditor:{InspectorControls:({children})=>children,useSettings:()=>[[]]},components:{...nativeControls,TextControl:()=>null,ColorPalette:()=>null,PanelBody:({children})=>children,Button:props=>{captured.push(props);return h('button',null,props.children);}}};
 try{
  const data={title:'Keep the text',__headings:{title:{tag:'span',textStyle:'h2'},other:{tag:'h4'}}};
  let next;
  view({tag:'h1',textStyle:'h1'},data,{onChange:value=>next=value,edit:props=>props.field.control==='heading-settings'?h(HeadingSettingsControl,props):props.as?h(props.as,null,'Editor text'):null});
  captured.find(button=>button['aria-label']==='Reset heading style to section default').onClick();
  assert.deepEqual(next,{...data,__headings:{title:{tag:'span'},other:{tag:'h4'}}});
  assert.equal(view({tag:'h1',textStyle:'h1'},next),'<span class="h1">Keep the text</span>');
  captured.find(button=>button['aria-label']==='Reset html tag to section default').onClick();
  assert.deepEqual(next,{...data,__headings:{title:{textStyle:'h2'},other:{tag:'h4'}}});
  assert.equal(view({tag:'h1',textStyle:'h1'},next),'<h1 class="h2">Keep the text</h1>');
 }finally{globalThis.wp=original;}
});

test('unselected repeater headings do not add duplicate Inspector panels',()=>{
 assert.equal(render(h(HeadingSettingsControl,{field:{label:'Row heading'},options:{itemPanel:true,itemFocusKey:'row-0'},setValue:()=>{}})), '');
});


test('standalone Heading keeps its visible color palette with tag/style settings and preserves appearance metadata',()=>{
 const old=globalThis.wp,panels=[],palettes=[],controls=[];let next;
 const data={title:'Keep <em>this</em>',__headings:{title:{tag:'h3',textStyle:'h1'}},__textStyles:{title:{color:'accent',decoration:'line'},other:{color:'muted'}}};
 view({},data,{onChange:v=>next=v,edit:props=>{if(props.field.type==='custom')controls.push(props);return null;}});
 assert.equal(controls.length,1);assert.equal(controls[0].field.control,'heading-settings');
 globalThis.wp={blockEditor:{InspectorControls:({children})=>children,useSettings:()=>[[{slug:'accent',name:'Accent',color:'#ff6600'}]]},components:{...nativeControls,TextControl:()=>null,PanelBody:p=>{panels.push(p);return p.children;},Button:({children})=>h('button',null,children),ColorPalette:p=>{palettes.push(p);return h('div',null,'Visible palette');}}};
 try{
  const html=render(h(HeadingSettingsControl,controls[0]));assert.equal(panels.length,1);assert.equal(panels[0].title,'Heading');assert.match(html,/Visible palette/);assert.doesNotMatch(html,/site-appearance-toggle|site-appearance-disclosure/);
  assert.equal(palettes[0].value,'#ff6600');palettes[0].onChange(undefined);assert.deepEqual(next,{...data,__textStyles:{title:{decoration:'line'},other:{color:'muted'}}});
 }finally{globalThis.wp=old;}
});
