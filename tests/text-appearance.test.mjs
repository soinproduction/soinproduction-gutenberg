import test from 'node:test';import assert from 'node:assert/strict';import {buildSync}from'esbuild';import{createRequire}from'node:module';import{execFileSync}from'node:child_process';import fs from'node:fs';import os from'node:os';import path from'node:path';
const require=createRequire(import.meta.url),m={exports:{}};
let fontSizeControls=[];const jsx=require('react/jsx-runtime');const capture=make=>(type,props,key)=>{if(props.role==='radiogroup'&&props['aria-label']==='Text size')fontSizeControls.push(props);return make(type,props,key);};
const code=buildSync({stdin:{contents:"export {configureEditor} from './core/editor/environment';export {Text} from './components/text';export {Icon} from './components/icon';export * from './core/fields/appearance';export {FieldScope,renderField} from './core/fields/render';export {ContentProvider} from './core/content/context';export {Palette,TextAppearanceControl,IconAppearanceControl} from './core/editor/appearance';export {elementCatalog,elementVariations} from './host/editor/element-catalog';",resolveDir:process.cwd()},bundle:true,write:false,platform:'node',format:'cjs',packages:'external',jsx:'automatic'}).outputFiles[0].text;
new Function('module','exports','require',code)(m,m.exports,id=>id==='react/jsx-runtime'?{...jsx,jsx:capture(jsx.jsx),jsxs:capture(jsx.jsxs)}:require(id));
const{configureEditor,Text,Icon,FieldScope,ContentProvider,renderField,appearanceColor,updateAppearance,Palette,TextAppearanceControl,IconAppearanceControl,elementCatalog,elementVariations}=m.exports;
const{createElement:h}=require('react'),render=require('react-dom/server').renderToStaticMarkup;
function view(data,props={},scope={}){return render(h(FieldScope,{schema:[{name:'description',...Text.field(props)}],value:data,site:{},...scope},h(Text,{name:'description',...props})));}
test('Text preserves its string content and section classes until appearance is configured',()=>{
 assert.equal(view({description:'Existing <strong>copy</strong>'},{className:'body'}),'<p class="body">Existing <strong>copy</strong></p>');
 const source={description:'Keep',other:'Sibling',__headings:{title:{tag:'h3'}},__textStyles:{other:{color:'muted'}}};
 const next=updateAppearance(source,'__textStyles','description',{color:'accent',decoration:'line',decorationColor:'muted'});
 assert.deepEqual(source.__textStyles,{other:{color:'muted'}});assert.equal(next.description,'Keep');assert.deepEqual(next.__headings,source.__headings);
 assert.deepEqual(updateAppearance(next,'__textStyles','description',{}),source);
 const html=view(next);assert.match(html,/site-text-decoration/);assert.match(html,/color:var\(--wp--preset--color--accent\)/);assert.match(html,/background-color:var\(--wp--preset--color--muted\)/);
 assert.doesNotMatch(view({...next,__textStyles:{description:{decoration:'none'}}},{decoration:'line'}),/site-text-decoration/);
});
test('text and icon colors are independent and icon choice remains in its original field',()=>{
 const source={eyebrow:'Label',eyebrowIcon:'symbol',__textStyles:{eyebrow:{color:'muted'}}};
 const next=updateAppearance(source,'__iconColors','eyebrowIcon','accent');assert.equal(next.eyebrowIcon,'symbol');assert.deepEqual(next.__textStyles,source.__textStyles);
 const site={icons:[{value:'symbol',label:'Symbol',set:'Example',svg:'<svg viewBox="0 0 1 1"><path d="M0 0h1v1z"/></svg>'}]};
 const html=render(h(ContentProvider,{site},h(FieldScope,{schema:[{name:'eyebrowIcon',...Icon.field({})}],value:next,site},h(Icon,{name:'eyebrowIcon'}))));
 assert.match(html,/color:var\(--wp--preset--color--accent\)/);assert.match(html,/mask-image/);
 assert.deepEqual(updateAppearance(next,'__iconColors','eyebrowIcon',''),source);
 for(const invalid of ['red;display:none','url(example)','var(--bad)','<style>'])assert.equal(appearanceColor(invalid),undefined);
});
test('editor updates appearance metadata rather than replacing text and field data',()=>{
 let control,next;const data={description:'Keep <em>markup</em>',other:42};
 view(data,{decoration:'line',decorationColor:'accent'},{onChange:v=>next=v,edit:p=>{if(p.field.control==='text-appearance'){control=p;return null;}return renderField(p.field,p.value,{},p);}});
 control.setValue({color:'muted',decoration:'none'});assert.deepEqual(next,{...data,__textStyles:{description:{color:'muted',decoration:'none'}}});
});
test('appearance controls use the configured palette, keep legacy decoration out of the palette UI and expose independent icon color',()=>{
 const old=globalThis.wp,colors=[{slug:'accent',name:'Accent',color:'#ff6600'},{slug:'muted',name:'Muted',color:'#777777'}];let palettes=[],select,next;
 globalThis.wp={blockEditor:{useSettings:()=>[colors],InspectorControls:({children})=>children},components:{Dropdown:({renderContent})=>renderContent(),PanelBody:({children})=>children,ColorPalette:p=>{palettes.push(p);return null;},SelectControl:p=>{select=p;return null;},Button:({children})=>h('button',null,children)}};
 try{
  const control=TextAppearanceControl({field:{label:'Description'},value:{color:'muted',decoration:'line'},setValue:v=>next=v}).props.children.props;
  render(h(Palette,{label:'Text color',value:control.value,onChange:control.onChange}));
  assert.equal(palettes[0].value,'#777777');assert.equal(palettes[0].disableCustomColors,true);assert.equal(select,undefined);palettes[0].onChange('#ff6600');assert.equal(next.color,'accent');assert.equal(next.decoration,'line');
  palettes=[];const icon=IconAppearanceControl({field:{label:'Icon'},value:'accent',setValue:v=>next=v}).props.children.props;render(h(Palette,{label:'Icon color',value:icon.value,onChange:icon.onChange}));assert.equal(palettes[0].value,'#ff6600');palettes[0].onChange(undefined);assert.equal(next,'');
  assert.equal(render(h(TextAppearanceControl,{field:{label:'Row'},options:{itemPanel:true},setValue:()=>{}})),'');
 }finally{globalThis.wp=old;}
});
test('one insertion choice is kept for shared semantic elements without discarding stored namespaces',()=>{
 const optional={key:'main:description',label:'Description',componentKind:'text',initial:false},active={...optional,key:'aside:description',initial:true};
 const title={key:'main:title',label:'Heading',componentKind:'heading'},cta={...optional,key:'footer:cta',label:'Call to action'};
 const input=[optional,title,active,cta];assert.deepEqual(elementCatalog(input),[active,title,cta]);assert.equal(input.length,4);assert.equal(input[0].key,'main:description');
 assert.equal(elementCatalog([{...active,componentKind:'text'},{...active,componentKind:'heading'}]).length,2);
});
test('portable PHP Text keeps the same colors, default line and stored opt-out as React',()=>{
 const temp=fs.mkdtempSync(path.join(os.tmpdir(),'kit-text-appearance-'));
 try{
  fs.mkdirSync(path.join(temp,'adapters/wordpress'),{recursive:true});fs.mkdirSync(path.join(temp,'generated'));fs.copyFileSync('adapters/wordpress/renderer.php',path.join(temp,'adapters/wordpress/renderer.php'));fs.writeFileSync(path.join(temp,'generated/connections.php'),'<?php return [];');
  const cases=[{props:{'aria-hidden':true,className:'ornament'},data:{description:'Decoration'}},{props:{'aria-hidden':false,className:'content'},data:{description:'Content'}},{props:{'aria-hidden':'true',decoration:'line',className:'ornament'},data:{description:'Ornament'}},{props:{fontSize:'body',className:'body'},data:{description:'Preset'}},{props:{fontSize:'body',className:'custom'},data:{description:'Override',__textStyles:{description:{fontSize:'caption',color:'accent'}}}},{props:{fontSize:'body',className:'body'},data:{description:'Invalid',__textStyles:{description:{fontSize:'bad;display:none'}}}},{props:{className:'body'},data:{description:'Plain'}},{props:{decoration:'line',decorationColor:'accent',className:'body'},data:{description:'Offer'}},{props:{decoration:'line',className:'body'},data:{description:'Custom',__textStyles:{description:{color:'muted',decoration:'none'}}}},{props:{className:'body'},data:{description:'Both',__textStyles:{description:{color:'muted',decoration:'line',decorationColor:'accent'}}}}];
  fs.writeFileSync(path.join(temp,'cases.json'),JSON.stringify(cases));
  const php=`namespace SiteTheme\\Rendering;define('ABSPATH','/');function esc_attr($v){return htmlspecialchars((string)$v,ENT_QUOTES);}function wp_kses_post($v){return $v;}require 'adapters/wordpress/renderer.php';$cases=json_decode(file_get_contents('cases.json'),true);echo json_encode(array_map(fn($c)=>node(['type'=>'Text','props'=>array_merge(['name'=>'description'],$c['props'])],['data'=>$c['data'],'site'=>[]]),$cases));`;
  const output=JSON.parse(execFileSync('php',['-r',php],{cwd:temp,encoding:'utf8'}));cases.forEach((c,i)=>assert.equal(output[i],view(c.data,c.props)));
 }finally{fs.rmSync(temp,{recursive:true,force:true});}
});

test('wrapping a Text in section layout markup does not duplicate its insertion choice',()=>{
 const fields=[{name:'description',...Text.field({label:'Description'})}];
 const direct={key:'main:description',label:'Description',componentKind:'text',fields,initial:false};
 const wrapped={...direct,key:'aside:description',componentKind:'group:richText:p',initial:true};
 assert.deepEqual(elementCatalog([direct,wrapped]),[wrapped]);
});

test('hidden duplicate variations retain existing element names and labels',()=>{
 const elements=[{key:'main:description',label:'Description',componentKind:'text',initial:false},{key:'aside:description',label:'Description',componentKind:'text',initial:true}];
 const variants=elementVariations(elements);assert.equal(variants.length,2);assert.deepEqual(variants[0].scope,[]);assert.equal(variants[0].title,'Description');assert.deepEqual(variants[0].isActive,['element']);assert.equal(variants[0].isDefault,false);assert.deepEqual(variants[1].scope,['inserter']);assert.equal(variants[1].isDefault,true);assert.ok(elementVariations(elements,false).every(v=>v.scope.length===0));
});

test('color reset uses the shared label action and retains unrelated appearance settings',()=>{
 const old=globalThis.wp,buttons=[],palettes=[];let next;
 globalThis.wp={blockEditor:{useSettings:()=>[[{slug:'accent',name:'Accent',color:'#ff6600'}]],InspectorControls:({children})=>children},components:{Dropdown:({renderContent})=>renderContent(),PanelBody:({children})=>children,ColorPalette:p=>{palettes.push(p);return null;},Button:p=>{buttons.push(p);return h('button',null,p.children);}}};
 try{
  const control=TextAppearanceControl({field:{label:'Description'},value:{color:'accent',decoration:'line'},setValue:v=>next=v}).props.children.props;
  const html=render(h(Palette,{label:'Text color',value:control.value,onChange:control.onChange}));
  assert.equal(buttons.length,1);assert.equal(buttons[0].children,'Reset');assert.equal(buttons[0]['aria-label'],'Reset text color to default');assert.equal(buttons[0].disabled,false);assert.equal(palettes[0].clearable,false);assert.doesNotMatch(html,/Reset appearance|Clear/);
  buttons[0].onClick();assert.deepEqual(next,{color:'',decoration:'line'});
  buttons.length=0;render(h(Palette,{label:'Icon color',value:'',onChange:()=>{}}));assert.equal(buttons[0].disabled,true);
 }finally{globalThis.wp=old;}
});


test('color palettes stay unmounted until the field-label action is opened',()=>{
 const old=globalThis.wp,toggles=[],palettes=[];let changed=false;
 globalThis.wp={blockEditor:{InspectorControls:({children})=>children,useSettings:()=>[[]]},components:{
  Dropdown:({renderToggle})=>renderToggle({isOpen:false,onToggle:()=>{}}),
  Button:p=>{toggles.push(p);return h('button',{'aria-label':p['aria-label'],'aria-expanded':p['aria-expanded']},p.children);},
  ColorPalette:p=>{palettes.push(p);return null;}
 }};
 try{
  const html=render(h(TextAppearanceControl,{field:{label:'Heading'},value:{color:'accent'},setValue:()=>{changed=true;}}));
  assert.equal(palettes.length,0);assert.equal(toggles.length,1);assert.equal(toggles[0]['aria-label'],'Heading color settings');assert.equal(toggles[0]['aria-expanded'],false);assert.equal(toggles[0]['aria-pressed'],true);assert.equal(changed,false);assert.doesNotMatch(html,/<fieldset|>Reset</);
  toggles.length=0;render(h(TextAppearanceControl,{field:{label:'Description'},controls:true,options:{labelOnly:true},setValue:()=>{}}));
  assert.equal(toggles[0]['aria-pressed'],false);assert.equal(palettes.length,0);
 }finally{globalThis.wp=old;}
});


test('Text size uses theme presets while default classes and saved rich text remain intact',()=>{
 const data={description:'Keep <em>rich text</em>',other:42,__textStyles:{other:{color:'accent'}}};
 const next=updateAppearance(data,'__textStyles','description',{fontSize:'caption',color:'muted',decoration:'line'});
 assert.equal(next.description,data.description);assert.deepEqual(next.__textStyles.other,data.__textStyles.other);
 assert.match(view(next,{className:'existing-body'}),/font-size:var\(--wp--preset--font-size--caption\)/);
 const reset=updateAppearance(next,'__textStyles','description',{...next.__textStyles.description,fontSize:undefined});
 assert.deepEqual(reset.__textStyles.description,{color:'muted',decoration:'line'});
 assert.doesNotMatch(view(reset),/font-size:/);assert.match(view(data,{fontSize:'body'}),/font-size:var\(--wp--preset--font-size--body\)/);
 for(const fontSize of ['14px','body;display:none','url(x)','var(--bad)','<style>'])assert.doesNotMatch(view({...data,__textStyles:{description:{fontSize}}}),/font-size:/);
});


test('Text size inspector uses current theme presets and changes only its own appearance setting',()=>{
 const old=globalThis.wp,buttons=[];let next;fontSizeControls=[];
 globalThis.wp={blockEditor:{InspectorControls:({children})=>children,useSettings:()=>[{default:[{slug:'body',name:'Default body'}],theme:[{slug:'body',name:'Body copy'},{slug:'caption',name:'Caption'},{slug:'bad;css',name:'Invalid'}]}]},components:{PanelBody:({children})=>children,Button:p=>{buttons.push(p);return h('button',null,p.children);}}};
 const value={fontSize:'body',color:'accent',decoration:'line'};
 try{
  const html=render(h(TextAppearanceControl,{field:{label:'Text'},value,setValue:v=>next=v,options:{fontSize:true}}));
  assert.match(html,/Text size/);assert.equal(fontSizeControls.length,1);
  const options=fontSizeControls[0].children.map(x=>x.props);
  assert.deepEqual(options.map(x=>x['data-text-size']),['','body','caption']);
  assert.equal(options[1].children,'Body copy');assert.equal(options[1]['aria-checked'],true);assert.equal(options[1].tabIndex,0);
  options[2].onClick();assert.deepEqual(next,{...value,fontSize:'caption'});
  buttons.find(b=>b['aria-label']==='Reset text size to section default').onClick();
  assert.deepEqual(next,{...value,fontSize:undefined});assert.equal(value.fontSize,'body');
 }finally{globalThis.wp=old;}
});


test('projects can restrict Text sizes without removing theme typography tokens or saved overrides',()=>{
 const old=globalThis.wp;fontSizeControls=[];
 globalThis.wp={blockEditor:{InspectorControls:({children})=>children,useSettings:()=>[[{slug:'caption',name:'Caption'},{slug:'body',name:'Body'},{slug:'large',name:'Large'},{slug:'display',name:'Display'}]]},components:{PanelBody:({children})=>children,Button:p=>h('button',null,p.children)}};
 let next;const value={fontSize:'body',color:'accent'};
 configureEditor({textSizes:{caption:'Small','':'Default',large:'Large',missing:'Unavailable'}});
 try{
  render(h(TextAppearanceControl,{field:{label:'Text'},value,setValue:v=>next=v,options:{fontSize:true}}));
  const options=fontSizeControls[0].children.map(x=>x.props);
  assert.deepEqual(options.filter(x=>!x.disabled).map(x=>[x['data-text-size'],x.children]),[['caption','Small'],['','Default'],['large','Large']]);
  const legacy=options.find(x=>x.disabled);assert.equal(legacy.children,'Current: Body');assert.equal(legacy['aria-checked'],true);assert.equal(legacy.tabIndex,-1);
  options.find(x=>x['data-text-size']==='').onClick();assert.deepEqual(next,{fontSize:undefined,color:'accent'});assert.equal(value.fontSize,'body');
 }finally{configureEditor({textSizes:undefined});globalThis.wp=old;}
});


test('Text keeps size tiles and collapsed color together, with keyboard selection and independent resets',()=>{
 const old=globalThis.wp,panels=[],buttons=[];fontSizeControls=[];let next,focused,prevented=0;
 const value={color:'accent',decoration:'line'};
 globalThis.wp={blockEditor:{InspectorControls:({children})=>children,useSettings:()=>[[{slug:'small',name:'Small'},{slug:'large',name:'Large'}]]},components:{PanelBody:p=>{panels.push(p);return h('section',null,p.children);},Button:p=>{buttons.push(p);return h('button',{'data-text-size':p['data-text-size'],'aria-label':p['aria-label'],'aria-expanded':p['aria-expanded']},p.children);}}};
 configureEditor({textSizes:{small:'Small','':'Default',large:'Large'}});
 try{
  const html=render(h(TextAppearanceControl,{field:{label:'Text'},value,setValue:v=>next=v,options:{fontSize:true}}));
  assert.equal(panels.length,1);assert.equal(panels[0].title,'Text');
  render(h(TextAppearanceControl,{field:{label:'Quote'},value,setValue:v=>next=v,options:{fontSize:true}}));assert.equal(panels.at(-1).title,'Quote');
  render(h(TextAppearanceControl,{field:{label:'Attribution'},value,setValue:v=>next=v,options:{fontSize:true}}));assert.equal(panels.at(-1).title,'Attribution');
  fontSizeControls.splice(1);
  assert.ok(html.indexOf('site-text-size-setting')<html.indexOf('site-text-color-setting'));
  assert.doesNotMatch(html,/site-field-appearance-panel|site-select|<select|<fieldset class="site-field-color/);
  assert.equal(buttons.find(x=>x['aria-label']==='Text color settings')['aria-expanded'],false);
  const group=fontSizeControls[0],options=group.children.map(x=>x.props);assert.deepEqual(options.map(x=>x.tabIndex),[-1,0,-1]);
  const navigate=(key,current)=>group.onKeyDown({key,target:{closest:()=>({dataset:{textSize:current}})},preventDefault(){prevented++},currentTarget:{querySelectorAll:()=>options.map((_,i)=>({focus(){focused=i}}))}});
  navigate('ArrowRight','');assert.deepEqual(next,{...value,fontSize:'large'});assert.equal(focused,2);
  navigate('ArrowRight','large');assert.equal(next.fontSize,'small');assert.equal(focused,0);
  navigate('End','small');assert.equal(next.fontSize,'large');navigate('Home','large');assert.equal(next.fontSize,'small');
  assert.equal(prevented,4);navigate('Tab','small');assert.equal(prevented,4);
  options[1].onClick();assert.deepEqual(next,{...value,fontSize:undefined});
  const css=fs.readFileSync('admin-ui/editor.css','utf8');assert.match(css,/\.site-text-size-options>\.components-button\{[^}]*text-transform:uppercase/);assert.match(css,/\.site-text-color-setting>span\{[^}]*text-transform:uppercase/);
 }finally{configureEditor({textSizes:undefined});globalThis.wp=old;}
});

test('a fixed global Text scale selects the authored default and resets only an explicit override',()=>{
 const old=globalThis.wp,buttons=[];let next;
 globalThis.wp={blockEditor:{InspectorControls:({children})=>children,useSettings:()=>[[{slug:'small',name:'Small'},{slug:'medium',name:'Medium'},{slug:'large',name:'Large'},{slug:'extra',name:'Extra'},{slug:'display',name:'Display'}]]},components:{PanelBody:p=>p.children,Button:p=>{buttons.push(p);return h('button',null,p.children);}}};
 configureEditor({textSizes:{small:'14',medium:'18',large:'22',extra:'24',display:'28'}});
 const inspect=(value,defaultSize)=>{buttons.length=0;fontSizeControls=[];render(h(TextAppearanceControl,{field:{label:'Text'},value,setValue:v=>next=v,options:{fontSize:true,defaults:{fontSize:defaultSize}}}));return fontSizeControls[0].children.map(x=>x.props);};
 try{
  const initial={color:'accent'};let choices=inspect(initial,'medium');
  assert.deepEqual(choices.map(x=>x.children),['14','18','22','24','28']);assert.deepEqual(choices.map(x=>x['aria-checked']),[false,true,false,false,false]);
  assert.equal(fontSizeControls[0].style.gridTemplateColumns,'repeat(5, minmax(0, 1fr))');
  assert.equal(buttons.find(x=>x['aria-label']==='Reset text size to section default').disabled,true);
  choices[0].onClick();assert.deepEqual(next,{...initial,fontSize:'small'});
  choices=inspect(next,'medium');assert.deepEqual(choices.map(x=>x['aria-checked']),[true,false,false,false,false]);
  const reset=buttons.find(x=>x['aria-label']==='Reset text size to section default');assert.equal(reset.disabled,false);reset.onClick();assert.deepEqual(next,{color:'accent',fontSize:undefined});
  choices=inspect(next,'medium');assert.deepEqual(choices.map(x=>x['aria-checked']),[false,true,false,false,false]);
  choices=inspect({},'small');assert.deepEqual(choices.map(x=>x['aria-checked']),[true,false,false,false,false]);
  assert.deepEqual(initial,{color:'accent'});
 }finally{configureEditor({textSizes:undefined});globalThis.wp=old;}
});


test('decorative Text can be hidden from assistive technology without hiding editor settings or visible copy',()=>{
 assert.equal(view({description:'01'},{'aria-hidden':true}),'<p aria-hidden="true">01</p>');
 assert.match(view({description:'Content'},{'aria-hidden':false}),/aria-hidden="false"/);
 assert.doesNotMatch(view({description:'Content'}),/aria-hidden/);
 const html=view({description:'Ornament'},{decoration:'line','aria-hidden':true});assert.match(html,/^<div[^>]*aria-hidden="true"/);
});
