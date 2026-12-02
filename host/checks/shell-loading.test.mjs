import test from 'node:test';
import assert from 'node:assert/strict';
import {build,buildSync} from 'esbuild';
import {createRequire} from 'node:module';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
const require=createRequire(import.meta.url);

test('modal runtime remains a separate asynchronous chunk',()=>{
  const result=buildSync({entryPoints:['kit/host/modals/shell.tsx'],bundle:true,write:false,outdir:'/tmp/shell-check',format:'esm',platform:'browser',splitting:true,metafile:true,packages:'external',tsconfig:'tsconfig.json'});
  const outputs=result.metafile.outputs;
  const entry=Object.entries(outputs).find(([,value])=>value.entryPoint==='kit/host/modals/shell.tsx');
  assert.ok(entry);
  const pending=[entry[0]],seen=new Set(),inputs=new Set();
  while(pending.length){const key=pending.pop();if(seen.has(key))continue;seen.add(key);const value=outputs[key];for(const name of Object.keys(value.inputs))inputs.add(name);for(const dependency of value.imports)if(dependency.kind!=='dynamic-import'&&!dependency.external&&outputs[dependency.path])pending.push(dependency.path);}
  assert.ok(![...inputs].some(name=>name.endsWith('/modals/modal-shell.tsx')));
  assert.ok(Object.values(outputs).some(value=>value.entryPoint==='kit/host/modals/modal-shell.tsx'));
});
test('an empty modal catalogue renders complete content without an asynchronous fallback',()=>{
  const result=buildSync({entryPoints:['kit/host/modals/shell.tsx'],bundle:true,write:false,format:'cjs',platform:'node',packages:'external',tsconfig:'tsconfig.json'});
  const module={exports:{}};new Function('module','exports','require',result.outputFiles[0].text)(module,module.exports,require);
  const {createElement}=require('react'),{renderToStaticMarkup}=require('react-dom/server');
  const html=renderToStaticMarkup(createElement(module.exports.SiteShell,{site:{meta:{title:'Example'},header:[],footer:[],media:{},pages:[],modals:[]}},createElement('h1',null,'Authored page')));
  assert.match(html,/<main><h1>Authored page<\/h1><\/main>/);
  assert.doesNotMatch(html,/Switched to client rendering|Loading|role="dialog"/);
});

test('nested block rendering inherits the page record and preserves explicit record overrides',async()=>{
  const temp=fs.mkdtempSync(path.join(os.tmpdir(),'block-record-'));
  try {
    const registry=path.join(temp,'registry.ts');
    fs.writeFileSync(registry,"import {createElement} from 'react';export function getModules(){return [{name:'site/record-probe',View:({record})=>createElement('p',null,String(record.id))}];}");
    const code=(await build({stdin:{contents:"export {BlockList} from './kit/host/rendering/block-list';export {ContentProvider} from '@kit/core/content/context';",resolveDir:process.cwd(),loader:'tsx'},bundle:true,write:false,format:'cjs',platform:'node',packages:'external',tsconfig:'tsconfig.json',plugins:[{name:'fixture-registry',setup(builder){builder.onResolve({filter:/generated\/registry(?:\.js)?$/},()=>({path:registry}));}}]})).outputFiles[0].text;
    const module={exports:{}};new Function('module','exports','require',code)(module,module.exports,require);
    const {createElement}=require('react'),{renderToStaticMarkup}=require('react-dom/server');
    const {BlockList,ContentProvider}=module.exports;
    const props={site:{},blocks:[{name:'site/record-probe',attrs:{}}]};
    const render=record=>renderToStaticMarkup(createElement(ContentProvider,{record:{id:42}},createElement(BlockList,{...props,...(record?{record}: {})})));
    assert.equal(render(),'<p>42</p>');
    assert.equal(render({id:10}),'<p>10</p>');
  }finally{fs.rmSync(temp,{recursive:true,force:true});}
});
