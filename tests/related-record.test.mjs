import test from 'node:test';
import assert from 'node:assert/strict';
import {buildSync} from 'esbuild';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),module={exports:{}};
const out=buildSync({stdin:{contents:"export {useRelatedRecord,FieldScope,Relationship} from './core/fields/render';",resolveDir:process.cwd(),loader:'tsx'},bundle:true,write:false,platform:'node',format:'cjs',packages:'external',jsx:'automatic'});
new Function('module','exports','require',out.outputFiles[0].text)(module,module.exports,require);
const{createElement:h}=require('react'),{renderToStaticMarkup}=require('react-dom/server');
const{useRelatedRecord,FieldScope,Relationship}=module.exports;
function Detail(){const record=useRelatedRecord();return h('p',null,record.detail);}
test('related-record API reads linked and manual card data in selected order',()=>{
 const html=renderToStaticMarkup(h(FieldScope,{schema:[{name:'cards',type:'relationship',postType:'item',manual:true}],value:{cards:[{id:'manual-1',manual:true,detail:'Manual detail'},2]},site:{items:[{id:2,title:'Linked',detail:'Linked detail'}]}},h(Relationship,{name:'cards'},h(Detail))));
 assert.match(html,/Manual detail/);assert.match(html,/Linked detail/);assert.ok(html.indexOf('Manual detail')<html.indexOf('Linked detail'));
});


test('record render functions receive selected data and preserve Record child context',()=>{
 const html=renderToStaticMarkup(h(FieldScope,{schema:[{name:'cards',type:'relationship',postType:'item'}],value:{cards:[2,1]},site:{items:[{id:1,detail:'First'},{id:2,detail:'Second'}]}},h(Relationship,{name:'cards'},record=>h('article',{'data-id':record.id,'data-index':record.index},h(Detail)))));
 assert.match(html,/<article data-id="2" data-index="0"><p>Second<\/p><\/article>/);
 assert.ok(html.indexOf('Second')<html.indexOf('First'));
});

test('record render functions provide a safe empty editor add-tile shape',()=>{
 let shape;
 const html=renderToStaticMarkup(h(FieldScope,{schema:[{name:'cards',type:'relationship',postType:'item'}],value:{cards:[]},site:{},edit:props=>{shape=props.options.shape;return shape;}},h(Relationship,{name:'cards'},record=>h('article',null,record.title||'Empty'))));
 assert.ok(shape);assert.match(html,/>Empty<\/article>/);
});
