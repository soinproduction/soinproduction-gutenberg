import test from 'node:test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import {buildSync} from 'esbuild';
import {createRequire} from 'node:module';
import {execFileSync} from 'node:child_process';
const require=createRequire(import.meta.url);
const {createElement:h}=require('react'),{renderToStaticMarkup:render}=require('react-dom/server');
const source=buildSync({stdin:{contents:`export {buttonWidth,buttonWidthStyle} from './core/ui/button-width'; export {SiteButton} from './components/buttons/shared'; export {ContentButton} from './components/buttons/implementation/content';`,resolveDir:process.cwd(),loader:'tsx'},bundle:true,write:false,platform:'node',format:'cjs',packages:'external',jsx:'automatic'}).outputFiles[0].text;
const module={exports:{}};new Function('module','exports','require',source)(module,module.exports,require);
const {buttonWidth,buttonWidthStyle,SiteButton,ContentButton}=module.exports;
test('button percentages preserve stored numeric values and reject invalid widths',()=>{
 for(const value of [25,50,75,100,33.3,'50']) assert.equal(buttonWidth(value),Number(value));
 for(const value of [undefined,null,'',' ',0,-1,101,Infinity,NaN,true,[],{},'50%;color:red']) {
  assert.equal(buttonWidth(value),undefined);assert.equal(buttonWidthStyle(value),undefined);
 }
});
test('Button and Buttons carry the stored width to links and modal placeholders without changing targets',()=>{
 const link=render(h(SiteButton,{button:{text:'Visit',url:'/visit',width:50,style:'outline'}}));
 assert.match(link,/href="\/visit"/);assert.match(link,/width:calc\(50%/);assert.match(link,/flex-shrink:0/);
 assert.match(render(h(SiteButton,{button:{text:'Open',modalId:7,width:100}})),/<button disabled="" style="width:calc\(100%/);
 const auto=render(h(SiteButton,{button:{text:'Visit',url:'/visit'}}));assert.doesNotMatch(auto,/style=/);
 const fixed=render(h(ContentButton,{attributes:{text:'Visit',url:'/visit',width:50},fixedLayout:true}));assert.doesNotMatch(fixed,/style=/);
});
test('gap compensation fits percentage buttons in one row and PHP renders the same width contract',()=>{
 const css=buttonWidthStyle(50).width;assert.match(css,/1 - 0.5/);
 const gap=16,available=600;assert.equal((available*.5-(1-.5)*gap)*2+gap,available);
 const temp=fs.mkdtempSync(path.join(os.tmpdir(),'kit-button-width-'));
 try {
 fs.mkdirSync(path.join(temp,'adapters/wordpress'),{recursive:true});fs.mkdirSync(path.join(temp,'generated'));fs.copyFileSync('adapters/wordpress/renderer.php',path.join(temp,'adapters/wordpress/renderer.php'));fs.writeFileSync(path.join(temp,'generated/connections.php'),'<?php return [];');
 const result=execFileSync('php',['-r',`namespace SiteTheme\\Rendering;define('ABSPATH','/');require 'adapters/wordpress/renderer.php';echo json_encode(array_map(fn($v)=>button_width_style($v),[null,0,101,50,'50',100,'bad']));`],{encoding:'utf8',cwd:temp});
 const styles=JSON.parse(result);assert.deepEqual(styles.slice(0,3),[null,null,null]);assert.equal(styles[3],styles[4]);assert.ok(styles[3].includes(css));assert.match(styles[5],/width:calc\(100%/);assert.equal(styles[6],null);
 }finally{fs.rmSync(temp,{recursive:true,force:true});}
});
