import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import {execFileSync} from 'node:child_process';
import test from 'node:test';import assert from 'node:assert/strict';import {buildSync} from 'esbuild';import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),m={exports:{}};const o=buildSync({stdin:{contents:"export {Drag} from './components/drag';export {Cols} from './components/cols';export {Records} from './components/records';export {RecordContent} from './core/fields/render';export {FieldScope} from './core/fields/render';export {ContentProvider} from './core/content/context';export {collectFields} from './schema';",resolveDir:process.cwd(),loader:'tsx'},bundle:true,write:false,platform:'node',format:'cjs',packages:'external',jsx:'automatic'});new Function('module','exports','require',o.outputFiles[0].text)(m,m.exports,require);const {Drag,Cols,Records,RecordContent,FieldScope,ContentProvider,collectFields}=m.exports;const {createElement:h}=require('react'),{renderToStaticMarkup:render}=require('react-dom/server');
test('record content inside native columns keeps the host renderer and its stored block metadata',()=>{
 const markup=h(Drag,{name:'content',grid:12},h(Cols,{name:'cards',span:12},h(Records,{name:'items',type:'item'},h(RecordContent,{field:'body'}))));const schema=collectFields(markup);const body=[{name:'core/button',attrs:{metadata:{marker:'preserved'}},innerBlocks:[],html:'<a>Fallback</a>'}],site={items:[{id:1,title:'Item',body}]};const blocks=[{name:'site/example-column',attrs:{palette:'cards'},innerBlocks:[{name:'site/example-element',attrs:{element:'cards:items',data:{items:[1]}},innerBlocks:[]}]}];let received;
 const Content=props=>{received=props;return h('span',{'data-custom-renderer':true},'Rendered by host');};
 const html=render(h(ContentProvider,{site,innerBlocks:blocks},h(FieldScope,{schema,value:{},site,Content},markup)));
 assert.match(html,/Rendered by host/);assert.equal(received.blocks[0].attrs.metadata.marker,'preserved');assert.doesNotMatch(html,/Fallback/);
});

test('column gap override renders only on its owning area without replacing row gaps or content',()=>{
 // A named element is required by Drag; use the same small Records field as the existing renderer case.
 const build=()=>h(Drag,{name:'body',grid:12,gap:1.6,className:'gap-y-8'},h(Cols,{name:'main'},h(Records,{name:'items',type:'item'},h('span',null,'Item'))));
 const view=data=>render(h(ContentProvider,{site:{},innerBlocks:[]},h(FieldScope,{schema:collectFields(build()),value:data,site:{}},build())));
 const baseline=view({});assert.doesNotMatch(baseline,/column-gap:/);assert.match(baseline,/--site-flow-gap:1.6rem/);
 const selected=view({__drag:{body:{columnGap:'24px'}}});assert.match(selected,/column-gap:min\(24px,/);assert.match(selected,/gap-y-8/);assert.match(selected,/--site-flow-gap:1.6rem/);
 assert.equal(view({__drag:{other:{columnGap:'24px'}}}),baseline);assert.equal(view({__drag:{body:{columnGap:'bad'}}}),baseline);
});


test('portable PHP renders the same optional column gap and ignores unsafe values',()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'kit-column-gap-'));
 try{
  fs.mkdirSync(path.join(root,'adapters/wordpress'),{recursive:true});fs.mkdirSync(path.join(root,'generated'));
  fs.copyFileSync('adapters/wordpress/renderer.php',path.join(root,'adapters/wordpress/renderer.php'));fs.writeFileSync(path.join(root,'generated/connections.php'),'<?php return [];');
  const cases=[null,'0px','24px','1.5rem','2px;color:red'];
  const encoded=Buffer.from(JSON.stringify(cases)).toString('base64');
  fs.writeFileSync(path.join(root,'test.php'),`<?php define('ABSPATH','/');function esc_attr($v){return htmlspecialchars((string)$v,ENT_QUOTES,'UTF-8');}require __DIR__.'/adapters/wordpress/renderer.php';$cases=json_decode(base64_decode('${encoded}'),true);$node=['type'=>'Drag','props'=>['name'=>'body','grid'=>12,'gap'=>1.6],'children'=>[['type'=>'Cols','props'=>['name'=>'main'],'children'=>[]]]];echo json_encode(array_map(fn($gap)=>SiteTheme\\Rendering\\node($node,['data'=>['__drag'=>['body'=>['columnGap'=>$gap]]],'blocks'=>[]]),$cases));`);
  const actual=JSON.parse(execFileSync('php',[path.join(root,'test.php')],{encoding:'utf8'}));
  assert.doesNotMatch(actual[0],/column-gap:/);assert.match(actual[1],/column-gap:min\(0px,/);assert.match(actual[2],/column-gap:min\(24px,/);assert.match(actual[3],/column-gap:min\(1.5rem,/);assert.equal(actual[4],actual[0]);
 }finally{fs.rmSync(root,{recursive:true,force:true});}
});
