import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {createRequire} from 'node:module';
import {buildSync} from 'esbuild';

const output=buildSync({stdin:{contents:"export {getModules} from './kit/generated/registry';export {getEditorModules} from './kit/generated/editor-registry';export {BlockList} from './kit/host/rendering/block-list';export {NotFoundView} from './kit/host/system/not-found';",resolveDir:process.cwd(),loader:'tsx'},bundle:true,write:false,platform:'node',format:'cjs',packages:'external',jsx:'automatic',tsconfig:'tsconfig.json'});
const require=createRequire(import.meta.url),module={exports:{}};
new Function('module','exports','require','wp',output.outputFiles[0].text)(module,module.exports,require,{components:{},blockEditor:{},hooks:{addFilter(){}},blocks:{registerBlockType(){}}});
const {getModules,getEditorModules,BlockList,NotFoundView}=module.exports;
const {createElement}=require('react'),{renderToStaticMarkup}=require('react-dom/server');

test('frontend and editor agree on registered project modules',()=>{
 const modules=getModules().map(module=>module.name).sort();
 assert.equal(new Set(modules).size,modules.length);
 assert.deepEqual(getEditorModules().map(module=>module.definition.name).sort(),modules);
});
test('native CMS content still renders with no custom modules',()=>{
 const html=renderToStaticMarkup(createElement(BlockList,{site:{},blocks:[{name:'core/paragraph',attrs:{},html:'<p>Native content</p>'},{name:'core/button',attrs:{text:'Contact',url:'/contact/'}}]}));
 assert.match(html,/<p[^>]*>Native content<\/p>/);
 assert.match(html,/href="\/contact\/"/);
});
test('the system 404 has an accessible heading and home link without a CMS request',()=>{
 const html=renderToStaticMarkup(createElement(NotFoundView));
 assert.match(html,/<h1[^>]*>Page not found<\/h1>/);
 assert.match(html,/<a[^>]*href="\/"[^>]*>Back to home<\/a>/);
});
test('PHP autoloader discovers new nested files once and ignores non-PHP files',()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'kit-php-autoload-'));
 try {
  fs.mkdirSync(path.join(root,'post-types/nested'),{recursive:true});
  fs.writeFileSync(path.join(root,'post-types/a.php'),"<?php $GLOBALS['loaded'][]='a';");
  fs.writeFileSync(path.join(root,'post-types/nested/b.php'),"<?php $GLOBALS['loaded'][]='b';");
  fs.writeFileSync(path.join(root,'post-types/ignore.txt'),'not PHP');
  const file=path.resolve('kit/wordpress/project-autoload.php');
  const code=`define('ABSPATH','/');$GLOBALS['loaded']=[];require ${JSON.stringify(file)};SiteTheme\\autoload_project_files(${JSON.stringify(root)});SiteTheme\\autoload_project_files(${JSON.stringify(root)});echo json_encode($GLOBALS['loaded']);`;
  assert.deepEqual(JSON.parse(execFileSync('php',['-r',code],{encoding:'utf8'})),['a','b']);
 }finally{fs.rmSync(root,{recursive:true,force:true});}
});
test('only the selected shared utility modules are active',()=>{
 const connections=JSON.parse(fs.readFileSync('kit/generated/connections.json','utf8'));
 const configured=JSON.parse(fs.readFileSync('../theme.json','utf8')).kit.modules??[];
 assert.equal(new Set(connections.modules).size,connections.modules.length);
 for(const name of configured)assert.ok(connections.modules.includes(name),name+' was not connected');

});
