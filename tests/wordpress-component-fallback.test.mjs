import test from 'node:test';
import assert from 'node:assert/strict';
import {buildSync} from 'esbuild';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),module={exports:{}};
const code=buildSync({entryPoints:['adapters/wordpress/blueprint.ts'],bundle:true,write:false,platform:'node',format:'cjs',packages:'external'}).outputFiles[0].text;
new Function('module','exports','require',code)(module,module.exports,require);
const {section,Text}=module.exports;
const {createElement:h}=require('react');
test('stateful components keep plain children as a non-static PHP fallback',()=>{
 function Interactive(){throw new Error('must not execute hooks during blueprint extraction');}
 const definition=section({slug:'example',title:'Example'},()=>h(Interactive,{onChange:()=>{}},h(Text,{name:'title'})));
 assert.equal(definition.static,false);
 assert.equal(definition.template[0].type,'ClientComponent');
 assert.deepEqual(definition.template[0].props,{});
 assert.equal(definition.template[0].children[0].type,'Text');
 assert.equal(definition.template[0].children[0].props.name,'title');
});
test('callbacks on native markup still require an interactive component',()=>{
 assert.throws(()=>section({slug:'example'},()=>h('button',{onClick:()=>{}})),/cannot be serialized/);
});


test('record render functions defer to the browser island without executing during extraction',()=>{
 const definition=section({slug:'example'},()=>h(module.exports.Records,{name:'items',type:'item'},()=>{throw Error('requires record context');}));
 assert.equal(definition.static,false);
 assert.deepEqual(definition.template,[{type:'ClientComponent',props:{},children:[]}]);
});

test('Archive exports compile to the existing WordPress island without evaluating record callbacks',()=>{
 for(const name of ['Archive','ArchiveFilters','ArchiveSortControl','ArchiveSearch','ArchiveStatus','ArchiveResults','ArchiveReset','ArchivePagination']) assert.equal(typeof module.exports[name],'function',name);
 const definition=section({slug:'archive'},()=>h(module.exports.Archive,{name:'archive',type:'entry'},h(module.exports.ArchiveFilters),h(module.exports.ArchiveResults,{name:'items'},h(module.exports.Records,{name:'items',type:'entry'},()=>{throw Error('requires runtime collection');})),h(module.exports.ArchivePagination)));
 assert.equal(definition.static,false);assert.equal(definition.template[0].type,'ClientComponent');
});
