import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {publishSectionPreviews} from '../tooling/section-previews.mjs';
test('preview follows a stable metadata slug after a section folder move, with a legacy alias',()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'kit-section-preview-'));
 try{
  const folder=path.join(root,'src/sections/section-catalogue');fs.mkdirSync(folder,{recursive:true});
  fs.writeFileSync(path.join(folder,'section.json'),JSON.stringify({slug:'catalogue'}));fs.writeFileSync(path.join(folder,'preview.webp'),'actual-preview-bytes');
  const output=path.join(root,'build');publishSectionPreviews(root,output);
  for(const name of ['catalogue','section-catalogue'])assert.equal(fs.readFileSync(path.join(output,'previews/sections',name+'.webp'),'utf8'),'actual-preview-bytes');
 }finally{fs.rmSync(root,{recursive:true,force:true});}
});
test('preview output rejects metadata path traversal',()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'kit-section-preview-'));
 try{
  const folder=path.join(root,'src/sections/section-example');fs.mkdirSync(folder,{recursive:true});fs.writeFileSync(path.join(folder,'section.json'),JSON.stringify({slug:'../outside'}));
  assert.throws(()=>publishSectionPreviews(root,path.join(root,'build')),/Invalid section preview slug/);
 }finally{fs.rmSync(root,{recursive:true,force:true});}
});
