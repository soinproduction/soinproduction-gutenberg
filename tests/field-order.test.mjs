import test from 'node:test';
import assert from 'node:assert/strict';
import {buildSync} from 'esbuild';
import{createRequire}from'node:module';
const require=createRequire(import.meta.url),m={exports:{}};
const out=buildSync({stdin:{contents:"export * from './core/fields/order';export {collectFields} from './schema';export {Text} from './components/text';export {Heading} from './components/heading';export {Choice} from './components/choice';export {List} from './components/list';",resolveDir:process.cwd(),loader:'tsx'},bundle:true,write:false,platform:'node',format:'cjs',packages:'external',jsx:'automatic'});
new Function('module','exports','require',out.outputFiles[0].text)(m,m.exports,require);
const {orderedFields,fieldOrder,collectFields,Text,Heading,Choice,List}=m.exports,{createElement:h}=require('react');
test('finite priorities sort stably without mutating schema; omitted and invalid priorities are zero',()=>{
 const schema=[{name:'plain'},{name:'last',order:20},{name:'first',order:-10},{name:'tie',order:0},{name:'invalid',order:NaN}];
 assert.deepEqual(orderedFields(schema).map(f=>f.name),['first','plain','tie','invalid','last']);assert.equal(schema[0].name,'plain');
 for(const value of [undefined,null,'-10',Infinity,-Infinity,NaN])assert.equal(fieldOrder(value),0);
});
test('markup and descriptors keep priorities separate from values, initial rows and display settings',()=>{
 const schema=collectFields(h('section',null,h(Heading,{name:'title',order:30}),h(Choice,{name:'layout',label:'Layout',choices:{grid:'Grid'},order:-10}),h(List,{name:'rows',order:10,displaySettings:true},h(Text,{name:'body',order:4}))));
 assert.deepEqual(schema.map(f=>f.name),['title','layout','rows','rowsDisplay']);assert.deepEqual(schema.map(f=>f.order),[30,-10,10,10]);assert.equal(schema[2].fields[0].order,4);assert.equal(Text.field({order:-3}).order,-3);
 assert.equal(collectFields(h(Text,{name:'plain'}))[0].order,undefined);
});
