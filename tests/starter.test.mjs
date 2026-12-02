import {writeTheme, mergeTheme, themePath} from './theme-fixture.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {exportStarter} from '../tooling/export-starter.mjs';

test('starter export excludes running site code and secrets and can be exported again unchanged',()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'kit-starter-contract-'));
 try{
  const project=path.join(root,'site'),first=path.join(root,'first'),second=path.join(root,'second');
  fs.mkdirSync(path.join(project,'frontend/src/sections/section-private'),{recursive:true});
  fs.writeFileSync(path.join(project,'frontend/package.json'), '{}');
  fs.writeFileSync(path.join(project,'frontend/.env.local'),'PRIVATE_VALUE=must-not-export');
  fs.writeFileSync(path.join(project,'frontend/src/sections/section-private/section.tsx'),'private authored component');
  exportStarter(project,first);exportStarter(first,second);
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(first,'kit.lock.json'))),JSON.parse(fs.readFileSync(path.join(second,'kit.lock.json'))));
  for(const name of ['boilerplate','frontend/scripts','frontend/tests','frontend/src/lib','frontend/src/site','frontend/src/blocks','frontend/.env.local','frontend/src/sections/section-private'])assert.equal(fs.existsSync(path.join(first,name)),false,name);
  assert.ok(fs.existsSync(path.join(first,'.gitignore')));assert.ok(fs.existsSync(path.join(first,'frontend/.gitignore')));
  assert.match(fs.readFileSync(path.join(first,'frontend/app/[[...path]]/page.tsx'),'utf8'),/@kit\/host\/next\/page/);
  assert.throws(()=>exportStarter(project,first),/already exists/);
  assert.throws(()=>exportStarter(project,path.join(project,'inside')),/outside/);
 }finally{fs.rmSync(root,{recursive:true,force:true});}
});
