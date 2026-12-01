import test from 'node:test';
import assert from 'node:assert/strict';
import {buildSync} from 'esbuild';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url), module={exports:{}};
const out=buildSync({stdin:{contents:"export {Categories} from './components/categories/index';export {FieldScope,RecordTitle} from './core/fields/render';export {relationshipRecords} from './core/fields/records';export {collectFields} from './schema/index';export {validateFields} from './core/fields/schema';",resolveDir:process.cwd(),loader:'tsx'},bundle:true,write:false,format:'cjs',platform:'node',packages:'external',jsx:'automatic'});
new Function('module','exports','require',out.outputFiles[0].text)(module,module.exports,require);
const {Categories,FieldScope,RecordTitle,relationshipRecords,collectFields,validateFields}=module.exports;
const {createElement:h}=require('react'),{renderToStaticMarkup}=require('react-dom/server');
const schema=collectFields(h(Categories,{name:'tabs',taxonomy:'genre',manual:true,mode:'tabs'},h(RecordTitle,{as:'span'})));
const site={taxonomies:{genre:[{id:1,name:'First',description:'First description',slug:'first'},{id:2,title:'Second'}],other:[{id:9,title:'Other taxonomy'}]},posts:[{id:1,title:'Unrelated post'}]};
test('Categories discovers a taxonomy relationship with optional local tabs',()=>{
 assert.equal(schema[0].taxonomy,'genre');assert.equal(schema[0].manual,true);assert.equal(schema[0].type,'relationship');
 assert.equal(schema[0].controlOptions.manualLabel,'Add custom tab');validateFields(schema);
 assert.throws(()=>validateFields([{...schema[0],taxonomy:'../bad'}]),/Unsupported taxonomy/);
 assert.equal(Categories.field({taxonomy:'genre'}).manual,undefined);
});
test('category source follows the requested taxonomy and does not invent archive links',()=>{
 const records=relationshipRecords(schema[0],site);
 assert.deepEqual(records.map(r=>r.title),['First','Second']);assert.equal(records[0].excerpt,'First description');assert.equal(records[0].url,'');
 assert.deepEqual(relationshipRecords({...schema[0],taxonomy:'missing'},site),[]);
 assert.equal(relationshipRecords({name:'posts',type:'relationship',postType:'post'},site)[0].title,'Unrelated post');
});
test('linked categories and manual tabs share the template and preserve chosen order',()=>{
 const value={tabs:[2,{id:'manual-tab',manual:true,title:'Custom'},1,2,999]};
 const html=renderToStaticMarkup(h(FieldScope,{schema,value,site},h(Categories,{name:'tabs',taxonomy:'genre',manual:true,className:'contents'},h(RecordTitle,{as:'span'}))));
 assert.ok(html.indexOf('Second')<html.indexOf('Custom'));assert.ok(html.indexOf('Custom')<html.indexOf('First'));
 assert.equal((html.match(/Second/g)||[]).length,1);assert.ok(!html.includes('Other taxonomy'));
});
test('editing a local tab changes its stored title without changing linked term IDs',()=>{
 const value={tabs:[2,{id:'manual-tab',manual:true,title:'Custom'}]};let editTitle,next;
 const edit=props=>{if(props.field.type==='richText')editTitle=props.setValue;return null;};
 renderToStaticMarkup(h(FieldScope,{schema,value,site,edit,onChange:value=>{next=value;}},h(Categories,{name:'tabs',taxonomy:'genre',manual:true,mode:'tabs'},h(RecordTitle,{as:'span'}))));
 assert.equal(typeof editTitle,'function');editTitle('Renamed');
 assert.equal(next.tabs[0],2);assert.equal(next.tabs[1].title,'Renamed');assert.equal(next.tabs[1].id,'manual-tab');
 assert.equal(site.taxonomies.genre[1].title,'Second');
});
test('tabs mode renders one editable row without disclosure headings or panels',()=>{
 const value={tabs:[1,{id:'manual-tab',manual:true,title:'Local'}]};
 const html=renderToStaticMarkup(h(FieldScope,{schema,value,site},h(Categories,{name:'tabs',taxonomy:'genre',manual:true,mode:'tabs'},h(RecordTitle,{as:'span'}))));
 assert.equal((html.match(/role="tab"/g)||[]).length,2);assert.equal((html.match(/role="tablist"/g)||[]).length,1);
 assert.ok(!html.includes('<details'));assert.ok(!html.includes('<summary'));assert.ok(html.includes('aria-selected="true"'));
});
