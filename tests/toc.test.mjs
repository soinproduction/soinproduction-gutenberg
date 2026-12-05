import test from 'node:test';
import assert from 'node:assert/strict';
import { buildSync } from 'esbuild';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
const require = createRequire(import.meta.url), module = { exports: {} };
const output = buildSync({ stdin: { contents: `export {Toc,Heading,Text,Section,Drag,Cols,section} from './index';
export {defineModule} from './core/modules/define-module';
export {sectionOutline,outlineLevels} from './core/content/outline';
export {headingAnchor,updateHeadingSettings} from './components/heading/model';
export {registerHeadingAnchor,writeHeadingAnchor,subscribeHeadingAnchors} from './core/editor/heading-anchors';`, resolveDir: process.cwd(), loader: 'tsx' }, bundle: true, write: false, platform: 'node', format: 'cjs', packages: 'external', jsx: 'automatic' });
new Function('module','exports','require',output.outputFiles[0].text)(module,module.exports,require);
const {Toc,Heading,Text,Section,Drag,Cols,section,defineModule,sectionOutline,outlineLevels,headingAnchor,updateHeadingSettings,registerHeadingAnchor,writeHeadingAnchor,subscribeHeadingAnchors}=module.exports;
const {createElement:h}=require('react'),{renderToStaticMarkup:render}=require('react-dom/server');
const definition = section({slug:'reading',title:'Reading'},()=>h(Section,null,
 h(Drag,{name:'content',grid:12},
  h(Cols,{name:'nav',span:3},h(Toc,{name:'contents',levels:[2,3],listClassName:'links',linkClassName:'link'})),
  h(Cols,{name:'body',span:8},h(Heading,{name:'heading',level:2}),h(Text,{name:'text'})))));
const View=defineModule(definition).View;
const column=(children,palette='body')=>({name:'site/reading-column',attrs:{palette},innerBlocks:children});
const heading=(text,anchor,tag='h2',style)=>({name:'site/reading-element',attrs:{element:'body:heading',data:{heading:text,__headings:{heading:{tag,anchor,textStyle:style}}}}});
const toc={name:'site/reading-element',attrs:{element:'nav:contents',data:{contents:'On this page'}}};
const blocks=[column([toc],'nav'),column([heading('First <em>chapter</em>','first'),heading('Nested &amp; specific','nested','h3'),heading('Visual title only','visual','p','h2'),heading('Deep','deep','h4')])];

test('TOC is present in initial server HTML and points at real semantic heading anchors in native Cols',()=>{
 const html=render(h(View,{data:{},site:{},blocks}));
 assert.match(html,/<nav[^>]*data-site-toc=""[^>]*aria-label="On this page"/);
 assert.deepEqual([...html.matchAll(/<a[^>]*href="([^"]+)"[^>]*>(.*?)<\/a>/g)].map(m=>[m[1],m[2]]),[['#first','First chapter'],['#nested','Nested &amp; specific']]);
 assert.match(html,/<h2 id="first">First <em>chapter<\/em><\/h2>/);
 assert.match(html,/<h3 id="nested">Nested &amp; specific<\/h3>/);
 assert.match(html,/<p id="visual" class="h2">Visual title only<\/p>/);
});
test('native column reorder changes the outline order without changing any stored anchor',()=>{
 const source={schema:definition.schema,data:{},blocks:[column([toc],'nav'),column([blocks[1].innerBlocks[1],blocks[1].innerBlocks[0]])]};
 assert.deepEqual(sectionOutline(source).map(e=>e.id),['nested','first']);
 const changed={...source,blocks:structuredClone(source.blocks)};changed.blocks[1].innerBlocks[0].attrs.data.heading='Renamed chapter';
 assert.deepEqual(sectionOutline(changed).map(e=>e.id),['nested','first']);
 assert.equal(sectionOutline(changed)[0].text,'Renamed chapter');
});
test('empty headings, duplicate anchors, visual paragraph styles and invalid levels cannot create broken links',()=>{
 const source={schema:definition.schema,data:{},blocks:[column([toc],'nav'),column([heading('','empty'),heading('One','same'),heading('Duplicate','same'),heading('Only style','not-heading','span','h2')])]};
 assert.deepEqual(sectionOutline(source),[{id:'same',text:'One',level:2}]);
 assert.deepEqual(outlineLevels([0,7,2,2,3]),[2,3]);assert.deepEqual(outlineLevels([]),[2,3]);
 const html=render(h(View,{data:{},site:{},blocks:[column([toc],'nav'),column([])]}));assert.match(html,/<nav[^>]*hidden=""/);assert(!html.includes('href="#'));
});
test('anchors support non-Latin titles and remain ordinary isolated heading metadata',()=>{
 assert.equal(headingAnchor(' ##План зйомки '),'План-зйомки');
 const source={heading:'Keep <em>text</em>',sibling:'Keep',__headings:{sibling:{tag:'h4'}}};
 const next=updateHeadingSettings(source,'heading',{anchor:' plan & details '});
 assert.equal(next.__headings.heading.anchor,'plan-details');assert.equal(next.heading,source.heading);assert.deepEqual(next.__headings.sibling,source.__headings.sibling);
 assert.deepEqual(updateHeadingSettings(next,'heading',{anchor:''}),source);
});
test('editor anchor callbacks retain the correct native field and release stale/unmounted registrations',()=>{
 const changes=[],notifications=[],off=subscribeHeadingAnchors(()=>notifications.push(true));
 const old=registerHeadingAnchor('first',value=>changes.push(['old',value]));
 const latest=registerHeadingAnchor('first',value=>changes.push(['first',value]));old();
 const second=registerHeadingAnchor('second',value=>changes.push(['second',value]));
 assert(writeHeadingAnchor('first','one'));assert(writeHeadingAnchor('second','two'));
 assert.deepEqual(changes,[['first','one'],['second','two']]);assert.equal(notifications.length,3);
 latest();second();off();assert.equal(writeHeadingAnchor('first','unused'),false);assert.equal(writeHeadingAnchor('second','unused'),false);
});
test('portable PHP outlines match native Cols order, semantic tags, saved anchors and nested heading rows',()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'kit-toc-'));
 try{
  fs.mkdirSync(path.join(root,'adapters/wordpress'),{recursive:true});fs.mkdirSync(path.join(root,'generated'));
  fs.copyFileSync('adapters/wordpress/renderer.php',path.join(root,'adapters/wordpress/renderer.php'));fs.writeFileSync(path.join(root,'generated/connections.php'),'<?php return [];');
  const template=[{type:'Drag',props:{name:'content'},children:[{type:'Cols',props:{name:'body'},children:[{type:'Heading',props:{name:'heading',level:2}}]}]}];
  const encoded=Buffer.from(JSON.stringify({template,blocks})).toString('base64');
  fs.writeFileSync(path.join(root,'test.php'),`<?php define('ABSPATH','/');require __DIR__.'/adapters/wordpress/renderer.php';$case=json_decode(base64_decode('${encoded}'),true);echo json_encode(SiteTheme\\Rendering\\section_outline($case['template'],['data'=>[],'blocks'=>$case['blocks']]));`);
  const actual=JSON.parse(execFileSync('php',[path.join(root,'test.php')],{encoding:'utf8'}));
  assert.deepEqual(actual,sectionOutline({schema:definition.schema,data:{},blocks}));
 }finally{fs.rmSync(root,{recursive:true,force:true});}
});
