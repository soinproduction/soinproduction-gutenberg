import {writeTheme, mergeTheme, themePath} from './theme-fixture.mjs';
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
 put('theme.json', mergeTheme(path.join(root,'theme.json'), {breakpoints:{mobile:480},media:{columns:'mobile'},layoutIgnore:[]}, 'responsive'));
 put('theme.json', mergeTheme(path.join(root,'theme.json'), {modules:[]}, 'kit'));
 return {root,put};
}

test('an empty host generates usable registries without placeholder block folders or Booking',()=>{
 const {root}=host();try{
  prepareProject(root);
  assert.ok(fs.existsSync(path.join(root,'kit/generated/registry.ts')));
  assert.doesNotMatch(fs.readFileSync(path.join(root,'kit/generated/registry.ts'),'utf8'),/modules\/booking/);
  assert.match(fs.readFileSync(path.join(root,'kit/generated/sections.ts'),'utf8'),/ReturnType/);
  assert.equal(fs.existsSync(path.join(root,'src/blocks/elements')),false);
 }finally{fs.rmSync(root,{recursive:true,force:true});}
});

test('optional module blocks disconnect on the same preparation pass',()=>{
 const {root,put}=host();try{
  put('theme.json', mergeTheme(path.join(root,'theme.json'), {modules:['booking']}, 'kit'));prepareProject(root);
  assert.match(fs.readFileSync(path.join(root,'kit/generated/registry.ts'),'utf8'),/modules\/booking/);
  put('theme.json', mergeTheme(path.join(root,'theme.json'), {modules:[]}, 'kit'));prepareProject(root);
  assert.doesNotMatch(fs.readFileSync(path.join(root,'kit/generated/registry.ts'),'utf8'),/modules\/booking/);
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
