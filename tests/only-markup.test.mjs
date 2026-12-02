import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createRequire} from 'node:module';
import {execFileSync} from 'node:child_process';
import {buildSync} from 'esbuild';
import ts from 'typescript';
import {connectOnlyMarkup} from '../tooling/jsx-only.mjs';

const require=createRequire(import.meta.url),root=process.cwd();
const {createElement:h}=require('react'),{renderToStaticMarkup:render}=require('react-dom/server');
function compile(contents,{development=false,blueprint=false}={}) {
 const output=buildSync({stdin:{contents,resolveDir:root,loader:'tsx'},bundle:true,write:false,platform:'node',format:'cjs',packages:'external',jsx:'automatic',jsxDev:development,jsxImportSource:root,
  ...(blueprint?{alias:{'@kit':path.join(root,'adapters/wordpress/blueprint.ts')}}:{})});
 const module={exports:{}};new Function('module','exports','require',output.outputFiles[0].text)(module,module.exports,require);return module.exports;
}
const markup=`<main><div only="admin" className="editor-shell"><span>Shared</span><section only="front" id="public-shell"><b>Nested</b></section></div><a only="front" href="/example"><em>Link label</em></a><i>Normal</i></main>`;
const source=`export {FieldScope} from './core/fields/render';export function Example(){return ${markup};}`;

test('production and development JSX unwrap only the opposite native tag, retaining children and order',()=>{
 for(const development of [false,true]){
  const {FieldScope,Example}=compile(source,{development});
  const view=edit=>render(h(FieldScope,{schema:[],value:{},site:{},...(edit?{edit:()=>null}:{})},h(Example)));
  assert.equal(view(false),'<main><span>Shared</span><section id="public-shell"><b>Nested</b></section><a href="/example"><em>Link label</em></a><i>Normal</i></main>');
  assert.equal(view(true),'<main><div class="editor-shell"><span>Shared</span><b>Nested</b></div><em>Link label</em><i>Normal</i></main>');
 }
});

test('the runtime also handles custom child components, SVG tags, empty and void native elements',()=>{
 const {FieldScope,Example}=compile(`export {FieldScope} from './core/fields/render';function Child(){return <aside only="admin"><strong>Child</strong></aside>;}export function Example(){return <><Child/><svg><g only="front"><path d="M0 0"/></g></svg><input only="admin" name="local"/><div only="front"/></>;}`);
 const view=edit=>render(h(FieldScope,{schema:[],value:{},...(edit?{edit:()=>null}:{})},h(Example)));
 assert.equal(view(false),'<strong>Child</strong><svg><g><path d="M0 0"></path></g></svg><div></div>');
 assert.equal(view(true),'<aside><strong>Child</strong></aside><svg><path d="M0 0"></path></svg><input name="local"/>');
});

test('keys, refs, events and untouched native elements preserve standard React semantics',()=>{
 const {example,plain,handle,ref}=compile(`const handle=()=>{},ref={current:null};export {handle,ref};export const example=<button key="action" only="front" ref={ref} onClick={handle}>Action</button>;export const plain=<div key="normal" data-test="keep">Plain</div>;`);
 assert.equal(example.key,'action');assert.equal(example.props.elementProps.ref,ref);assert.equal(example.props.elementProps.onClick,handle);
 assert.equal(plain.type,'div');assert.equal(plain.key,'normal');assert.equal(plain.props['data-test'],'keep');
 assert.equal(render(example),'<button>Action</button>');
});

test('native wrappers do not change collected field definitions or stored values',()=>{
 const {definition}=compile(`import {section} from './schema';import {Text} from './components/text';export const definition=section({slug:'example',title:'Example'},()=> <div only="admin"><Text name="title"/><section only="front"><Text name="description"/></section></div>);`);
 assert.deepEqual(definition.schema.map(field=>field.name),['title','description']);
});

test('portable blueprints retain native only tags and PHP matches React frontend output',()=>{
 const {definition}=compile(`import {section} from '@kit';export const definition=section({slug:'example',title:'Example'},()=>${markup});`,{blueprint:true});
 assert.equal(definition.static,true);assert.equal(definition.template[0].children[0].type,'div');assert.equal(definition.template[0].children[0].props.only,'admin');
 const folder=fs.mkdtempSync(path.join(os.tmpdir(),'kit-only-php-'));
 try {
  fs.mkdirSync(path.join(folder,'adapters/wordpress'),{recursive:true});fs.mkdirSync(path.join(folder,'generated'));
  fs.copyFileSync('adapters/wordpress/renderer.php',path.join(folder,'adapters/wordpress/renderer.php'));
  fs.writeFileSync(path.join(folder,'generated/connections.php'),'<?php return [];');
  const data=Buffer.from(JSON.stringify(definition.template)).toString('base64');
  fs.writeFileSync(path.join(folder,'check.php'),`<?php define('ABSPATH','/');function esc_attr($v){return htmlspecialchars((string)$v,ENT_QUOTES,'UTF-8');}function esc_html($v){return htmlspecialchars((string)$v,ENT_QUOTES,'UTF-8');}require __DIR__.'/adapters/wordpress/renderer.php';echo SiteTheme\\Rendering\\nodes(json_decode(base64_decode('${data}'),true),[]);`);
  const {Example}=compile(source);assert.equal(execFileSync(process.env.PHP_BINARY??'php',[path.join(folder,'check.php')],{encoding:'utf8'}),render(h(Example)));
 }finally{fs.rmSync(folder,{recursive:true,force:true});}
});

test('TypeScript accepts only admin/front on HTML and SVG while retaining normal prop checking',()=>{
 const folder=fs.mkdtempSync(path.join(os.tmpdir(),'kit-only-types-')),file=path.join(folder,'example.tsx');
 try {
  fs.writeFileSync(file,'export const valid=<div only="admin"><svg only="front"/></div>; export const invalid=<div only="other"/>;');
  const program=ts.createProgram([file],{jsx:ts.JsxEmit.ReactJSX,jsxImportSource:root,strict:true,noEmit:true,skipLibCheck:true,module:ts.ModuleKind.ESNext,moduleResolution:ts.ModuleResolutionKind.Bundler,target:ts.ScriptTarget.ES2020});
  const errors=ts.getPreEmitDiagnostics(program).filter(d=>d.file?.fileName===file);
  assert.equal(errors.length,1,ts.formatDiagnosticsWithColorAndContext(errors,{getCanonicalFileName:f=>f,getCurrentDirectory:()=>root,getNewLine:()=> '\n'}));
  assert.match(ts.flattenDiagnosticMessageText(errors[0].messageText,' '),/other.*not assignable/);
 }finally{fs.rmSync(folder,{recursive:true,force:true});}
});

test('project connection is opt-in, idempotent and preserves unrelated compiler settings',()=>{
 const folder=fs.mkdtempSync(path.join(os.tmpdir(),'kit-only-config-'));
 try {
  const file=path.join(folder,'tsconfig.json'),config=path.join(folder,'theme.json');
  const initial={compilerOptions:{strict:true,paths:{'@kit/*':['./kit/*']}}};fs.writeFileSync(file,JSON.stringify(initial));fs.writeFileSync(config,'{}');
  connectOnlyMarkup(folder);assert.deepEqual(JSON.parse(fs.readFileSync(file)),initial);
  fs.writeFileSync(config,'{"kit":{"jsxOnly":true}}');connectOnlyMarkup(folder);
  const connected=fs.readFileSync(file,'utf8');assert.deepEqual(JSON.parse(connected),{compilerOptions:{...initial.compilerOptions,jsxImportSource:'@kit'}});
  connectOnlyMarkup(folder);assert.equal(fs.readFileSync(file,'utf8'),connected);
  fs.writeFileSync(file,JSON.stringify({compilerOptions:{jsxImportSource:'another-runtime'}}));
  assert.throws(()=>connectOnlyMarkup(folder),/cannot replace/);assert.equal(JSON.parse(fs.readFileSync(file)).compilerOptions.jsxImportSource,'another-runtime');
 }finally{fs.rmSync(folder,{recursive:true,force:true});}
});
