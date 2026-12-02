import test from 'node:test';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import postcss from 'postcss';
import tailwind from '@tailwindcss/postcss';
import plugin from '../../tooling/breakpoints.cjs';
import {buildSync} from 'esbuild';
const file=path.resolve('../theme.json');
const config=plugin.load(file);
test('shared thresholds use only the configured breakpoint names',()=>{
 assert.equal(config.aliases,undefined);
 for(const [name,value] of Object.entries(config.breakpoints))assert.ok(plugin.css(config).includes(`for-${name}`)&&value>0);
});
test('generator rejects invalid or unordered config',()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'site-bp-'));
 try{const file=path.join(dir,'bad.json');for(const breakpoints of [{a:800,b:400},{a:0},{'Bad name':500}]){fs.writeFileSync(file,JSON.stringify({kit:{responsive:{...config,breakpoints}}}));assert.throws(()=>plugin.load(file));}}finally{fs.rmSync(dir,{recursive:true,force:true});}
});
test('one PostCSS pipeline emits named variants, shared CSS media rules',async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'site-bp-'));
 try{
  const fixture=path.join(dir,'breakpoints.json');fs.writeFileSync(fixture,JSON.stringify({kit:{responsive:{breakpoints:{mobile:576,'small-tablet':767,tablet:1024},media:{},layoutIgnore:[]}}}));
  const sample=plugin.load(fixture);
  const input=`@import "tailwindcss" source(none); ${plugin.css(sample)} @source inline("mobile:hidden for-tablet:grid for-small-tablet:flex"); @media (--site-up-small-tablet) { .test { display:block } }`;
  const result=await postcss([plugin({configPath:fixture,outputPath:path.join(dir,'generated.css')}),tailwind({optimize:true})]).process(input,{from:path.resolve('app/test-breakpoints.css')});
  assert.match(result.css,/@media not all and \(min-width:36rem\)/);assert.match(result.css,/min-width:64rem/);assert.match(result.css,/min-width:47.9375rem/);assert.doesNotMatch(result.css,/--site-up-small-tablet/);
  assert.ok(result.messages.some(message=>message.type==='dependency'&&message.file===fixture));
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});
test('portable JS helpers accept host values without importing the theme',()=>{
 const code=buildSync({entryPoints:['kit/core/responsive/breakpoints.ts'],bundle:true,platform:'node',format:'cjs',write:false}).outputFiles[0].text;
 const m={exports:{}};new Function('module','exports',code)(m,m.exports);
 const media=m.exports.createBreakpoints({tablet:1024,custom:'48rem'});
 assert.equal(media.up('tablet'),'(width >= 1024px)');assert.equal(media.down('custom'),'(width < 48rem)');assert.throws(()=>media.up('missing'));
});
test('PHP and JS adapters agree on shared boundaries',()=>{
 const names=Object.keys(config.breakpoints),first=names[0],last=names.at(-1);
 const script=`define('ABSPATH',true);require 'kit/wordpress/breakpoints.php';echo json_encode([SiteTheme\\breakpoints(),SiteTheme\\media_up('${last}'),SiteTheme\\media_down('${first}')]);`;
 const [values,up,down]=JSON.parse(execFileSync('php',['-r',script],{encoding:'utf8'}));
 assert.deepEqual(values,config.breakpoints);assert.equal(up,`(width >= ${config.breakpoints[last]/16}rem)`);assert.equal(down,`(width < ${config.breakpoints[first]/16}rem)`);
});

test('the smallest column layout also covers phones below the first breakpoint',()=>{
 const css=plugin.css(config);
 const names=Object.keys(config.breakpoints).filter(name=>!config.layoutIgnore.includes(name));
 if(names.length<2)return;
 const first=names[0],next=config.breakpoints[names[1]]/16;
 assert.ok(css.includes(`@media (width < ${next}rem) { .site-flow-drag.has-grid>.site-flow-column.site-col-at-${first}`));
});
