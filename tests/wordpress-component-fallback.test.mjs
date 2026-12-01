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
