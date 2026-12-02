import test from 'node:test';import assert from 'node:assert/strict';import {buildSync} from 'esbuild';import{createRequire}from'node:module';
const require=createRequire(import.meta.url),m={exports:{}};
const result=buildSync({stdin:{contents:"export * from './components/drag/sync-model';export {section} from './schema';export {Drag} from './components/drag';export {Cols} from './components/cols';export {Text} from './components/text';export {FieldScope} from './core/fields/render';export {ContentProvider} from './core/content/context';",resolveDir:process.cwd(),loader:'tsx'},bundle:true,write:false,platform:'node',format:'cjs',packages:'external',jsx:'automatic'});
new Function('module','exports','require',result.outputFiles[0].text)(m,m.exports,require);
const{syncDragFields,syncAreaFor,section,Drag,Cols,Text,FieldScope,ContentProvider}=m.exports,{createElement:h}=require('react'),render=require('react-dom/server').renderToStaticMarkup;
const config=(name,palette)=>({name,control:'kit-drag',type:'custom',label:name,elements:[{key:palette+':text',palette}],controlOptions:{sync:'layout',grid:12,mobileGrid:1,gap:'0rem',maxCol:2,palettes:[{name:palette,label:palette}]}});
test('sync shares definitions without copying fields and preserves the first native block namespace',()=>{
 const a=config('top','title'),b=config('bottom','action'),result=syncDragFields([a,b]);
 assert.equal(result[0].controlOptions.syncPrimary,true);assert.equal(result[1].controlOptions.syncPrimary,false);assert.deepEqual(result[0].elements.map(x=>x.key),['title:text','action:text']);assert.strictEqual(result[0].elements,result[1].elements);assert.deepEqual(result[0].controlOptions.palettes.map(x=>x.syncArea),['top','bottom']);assert.deepEqual(a.elements.map(x=>x.key),['title:text']);
});
test('ambiguous sync groups, duplicate columns and mismatched grids fail early',()=>{
 assert.throws(()=>syncDragFields([config('top','same'),config('bottom','same')]),/Duplicate/);
 const wrong=config('bottom','other');wrong.controlOptions.grid=18;assert.throws(()=>syncDragFields([config('top','one'),wrong]),/same grid/);
 const other=config('bottom','other');other.controlOptions.sync=false;assert.throws(()=>syncDragFields([config('top','one'),other]),/same sync/);
});
test('ordinary Drag definitions remain unchanged',()=>{const fields=[{name:'flow',control:'kit-drag',controlOptions:{grid:12}}];assert.strictEqual(syncDragFields(fields),fields);});
test('area routes use exact responsive ranges, default placement and safe fallback',()=>{
 const areas=[{name:'top'},{name:'bottom'}],bp={phone:400,tablet:800,desktop:1200},names=Object.keys(bp),column={syncArea:'bottom',responsive:{phone:{syncArea:'top'},desktop:{syncArea:'top'}}};
 assert.equal(syncAreaFor(column,{},areas,320,bp,names),'top');assert.equal(syncAreaFor(column,{},areas,900,bp,names),'bottom');assert.equal(syncAreaFor(column,{},areas,1300,bp,names),'top');assert.equal(syncAreaFor({syncArea:'removed'},{syncArea:'bottom'},areas,900,bp,names),'bottom');
});
test('SSR renders each stored column once in its declared default area with one content value',()=>{
 const definition=section({slug:'example',title:'Example'},()=>h('section',null,h(Drag,{name:'top',sync:'layout',grid:12,mobileGrid:1},h(Cols,{name:'title',span:12},h(Text,{name:'text'}))),h(Drag,{name:'bottom',sync:'layout',grid:12,mobileGrid:1},h(Cols,{name:'action',span:12},h(Text,{name:'text'})))));
 const blocks=[{name:'site/example-column',attrs:{palette:'title',syncId:'a',syncArea:'top'},innerBlocks:[{name:'site/example-title-element',attrs:{element:'title:text',data:{text:'A single title'}}}]},{name:'site/example-column',attrs:{palette:'action',syncId:'b',syncArea:'bottom'},innerBlocks:[{name:'site/example-action-element',attrs:{element:'action:text',data:{text:'A single action'}}}]}];
 const html=render(h(ContentProvider,{innerBlocks:blocks},h(FieldScope,{schema:definition.schema,value:{},site:{}},h(definition.Component))));
 assert.equal((html.match(/A single title/g)||[]).length,1);assert.equal((html.match(/A single action/g)||[]).length,1);assert.ok(html.indexOf('A single title')<html.indexOf('data-sync-area="bottom"'));assert.ok(html.indexOf('A single action')>html.indexOf('data-sync-area="bottom"'));
});

test('generated grid rules support stable portal hosts and full-row columns',()=>{
 const bp=require('../tooling/breakpoints.cjs');const css=bp.css({breakpoints:{phone:400,tablet:800},media:{columns:'tablet'},layoutIgnore:[]});
 assert.match(css,/has-grid>\.site-sync-column-host>\.site-flow-column\.site-col-at-tablet/);
 assert.match(css,/site-sync-column-host>\.site-flow-column\.is-full-row\{grid-column:1\/-1\}/);
});
