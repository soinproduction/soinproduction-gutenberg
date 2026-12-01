import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {execFileSync} from 'node:child_process';
import {prepareProject} from '../tooling/prepare-project.mjs';

function host() {
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'kit-empty-host-'));
 const put=(name,value)=>{const file=path.join(root,name);fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,typeof value==='string'?value:JSON.stringify(value));};
 put('tsconfig.json',{compilerOptions:{paths:{'@kit':['./kit/index.tsx'],'@kit/*':['./kit/*']}}});
 put('config/breakpoints.json',{breakpoints:{mobile:480},media:{columns:'mobile'},layoutIgnore:[]});
 put('kit.config.json',{modules:[]});
 return {root,put};
}

test('an empty host generates usable registries without placeholder block folders or Booking',()=>{
 const {root}=host();try{
  prepareProject(root);
  assert.ok(fs.existsSync(path.join(root,'src/blocks/registry.ts')));
  assert.doesNotMatch(fs.readFileSync(path.join(root,'src/blocks/registry.ts'),'utf8'),/modules\/booking/);
  assert.match(fs.readFileSync(path.join(root,'src/sections/index.generated.ts'),'utf8'),/ReturnType/);
  assert.equal(fs.existsSync(path.join(root,'src/blocks/elements')),false);
 }finally{fs.rmSync(root,{recursive:true,force:true});}
});

test('optional module blocks disconnect on the same preparation pass',()=>{
 const {root,put}=host();try{
  put('kit.config.json',{modules:['booking']});prepareProject(root);
  assert.match(fs.readFileSync(path.join(root,'src/blocks/registry.ts'),'utf8'),/modules\/booking/);
  put('kit.config.json',{modules:[]});prepareProject(root);
  assert.doesNotMatch(fs.readFileSync(path.join(root,'src/blocks/registry.ts'),'utf8'),/modules\/booking/);
  assert.equal(JSON.parse(fs.readFileSync(path.join(root,'kit/generated/connections.json'))).modules.includes('booking'),false);
 }finally{fs.rmSync(root,{recursive:true,force:true});}
});

test('generated editor imports cannot reactivate a removed component',()=>{
 const {root,put}=host();try{
  put('src/view.tsx',"import {Background} from '@kit'; export const View=()=> <Background/>;");prepareProject(root);
  assert.ok(JSON.parse(fs.readFileSync(path.join(root,'kit/generated/connections.json'))).components.includes('background'));
  put('src/view.tsx',"import {componentControls} from '@kit/generated/editor'; export const controls=componentControls;");
  for(let i=0;i<2;i++){
   prepareProject(root);
   assert.equal(JSON.parse(fs.readFileSync(path.join(root,'kit/generated/connections.json'))).components.includes('background'),false);
  }
 }finally{fs.rmSync(root,{recursive:true,force:true});}
});

test('collection configuration can disable legacy collections while omission preserves defaults',()=>{
 for(const enabled of [null,[]]){
  const code=`namespace SiteTheme; define('ABSPATH','/'); $callbacks=[]; $types=[]; function add_action($name,$callback,...$args){if($name==='init')$GLOBALS['callbacks'][]=$callback;} function add_filter(...$args){} function register_post_type($type,$args){$GLOBALS['types'][]=$type;} function kit_config(){return ${enabled===null?'[]':"['collections'=>[]]"};} require 'wordpress/post-types/collections.php'; foreach($callbacks as $callback)$callback(); echo json_encode($types);`;
  assert.deepEqual(JSON.parse(execFileSync('php',['-r',code],{encoding:'utf8'})),enabled===null?['faq','review']:[]);
 }
});
