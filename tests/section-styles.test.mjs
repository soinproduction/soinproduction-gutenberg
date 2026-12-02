import {writeTheme, mergeTheme, themePath} from './theme-fixture.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {syncSectionStyles,isolateSectionCss,sectionEditorCss,publishSectionStyles} from '../tooling/section-styles.mjs';

function fixture(run){
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'kit-section-css-'));
 const put=(file,contents)=>{fs.mkdirSync(path.dirname(path.join(root,file)),{recursive:true});fs.writeFileSync(path.join(root,file),contents);};
 put('theme.json', mergeTheme(path.join(root,'theme.json'), JSON.stringify({sectionStyles:'isolated'}), 'kit'));
 put('theme.json', mergeTheme(path.join(root,'theme.json'), JSON.stringify({breakpoints:{mobile:576,tablet:1024},media:{columns:'tablet'}}), 'responsive'));
 const section=(slug,css)=>{const base='src/sections/section-'+slug+'/';put(base+'section.json',JSON.stringify({slug}));put(base+'styles.css',css);return 'section-'+slug;};
 const manifest=()=>JSON.parse(fs.readFileSync(path.join(root,'kit/generated/section-styles.json'),'utf8')).sections;
 try{run({root,put,section,manifest});}finally{fs.rmSync(root,{recursive:true,force:true});}
}

test('ownership guards target elements and pseudo-elements without changing selector specificity',()=>{
 const tree=isolateSectionCss('html[data-motion="paused"] .card, h2, img::before {color:red} @keyframes reveal {from{opacity:0}}','site/example');
 const rules=[];tree.walkRules(rule=>rules.push(rule.selector));
 assert.match(rules[0],/^html\[data-motion="paused"\] \.card:where\(/);
 assert.match(rules[0],/h2:where\(\[data-site-section="site\/example"\]/);
 assert.match(rules[0],/\):{2}before/);
 assert.equal(rules[1],'from');
});

test('sections emit separate hashed files, local assets and isolated animation names',()=>fixture(({root,put,section,manifest})=>{
 const a=section('alpha','@import "./detail.css"; @theme inline { --animate-alpha: reveal 700ms ease; @keyframes reveal {from{opacity:0}} }');
 put('src/sections/section-alpha/detail.css','h2 {padding:20px; background:url("./art.svg")} @media (--site-up-tablet){img{opacity:.5}}');
 put('src/sections/section-alpha/art.svg','<svg/>');
 const b=section('beta','@keyframes reveal {from{opacity:.2}} h2{animation:reveal 1s}');
 const global=syncSectionStyles(root,[a,b]),assets=manifest();
 assert.equal(Object.keys(assets).length,2);
 assert.match(global,/--animate-alpha: section-alpha-\w+-reveal/);
 assert.doesNotMatch(global,/@keyframes|h2|url\(/);
 const alpha=fs.readFileSync(path.join(root,'public/kit/sections',assets['site/alpha'].file),'utf8');
 const beta=fs.readFileSync(path.join(root,'public/kit/sections',assets['site/beta'].file),'utf8');
 assert.match(alpha,/padding:2rem/);assert.match(alpha,/width >= 64rem/);
 assert.match(alpha,/section-alpha-\w+-reveal/);assert.match(beta,/section-beta-\w+-reveal/);
 assert.doesNotMatch(alpha,/site\/beta/);assert.doesNotMatch(beta,/site\/alpha/);
 const output=path.join(root,'build'),editor=sectionEditorCss(root,output);
 assert.match(editor,/url\("\.\/sections\/assets\//);
 for(const asset of Object.values(assets))for(const file of [asset.file,...asset.assets])assert.ok(fs.existsSync(path.join(output,'sections',file)));
 assert.equal(syncSectionStyles(root,[a,b]),global);assert.deepEqual(manifest(),assets);
 put('src/sections/section-beta/styles.css','h2{color:blue}');syncSectionStyles(root,[a,b]);
 assert.equal(manifest()['site/alpha'].file,assets['site/alpha'].file);assert.notEqual(manifest()['site/beta'].file,assets['site/beta'].file);
 syncSectionStyles(root,[b]);assert.deepEqual(Object.keys(manifest()),['site/beta']);
 publishSectionStyles(root,path.join(root,'wordpress'));
 assert.equal(Object.keys(JSON.parse(fs.readFileSync(path.join(root,'wordpress/section-styles.json'),'utf8')).sections).length,1);
}));

test('legacy projects keep global section imports and do not emit per-section CSS',()=>fixture(({root,put,section,manifest})=>{
 const folder=section('example','h2{color:red}');put('theme.json', mergeTheme(path.join(root,'theme.json'), '{"sectionStyles":"global"}', 'kit'));
 assert.equal(syncSectionStyles(root,[folder]),null);assert.deepEqual(manifest(),{});
 assert.equal(sectionEditorCss(root,path.join(root,'build')),'');
 assert.equal(fs.existsSync(path.join(root,'public/kit/sections')),false);
}));

test('global directives and duplicate theme tokens fail rather than leak into neighboring sections',()=>fixture(({root,section})=>{
 let a=section('alpha','@font-face{font-family:example;src:url(/font.woff2)}');
 assert.throws(()=>syncSectionStyles(root,[a]),/belongs in shared styles/);
 a=section('alpha','@theme inline{--animate-shared:one 1s}');const b=section('beta','@theme inline{--animate-shared:two 1s}');
 assert.throws(()=>syncSectionStyles(root,[a,b]),/Duplicate section theme token/);
}));
