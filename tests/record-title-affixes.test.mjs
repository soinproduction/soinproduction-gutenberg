import test from 'node:test';
import assert from 'node:assert/strict';
import {buildSync} from 'esbuild';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),module={exports:{}};
const out=buildSync({stdin:{contents:"export {FieldScope,Relationship,RecordTitle} from './core/fields/render';export {ContentContext} from './core/content/context';export * from './core/fields/record-title';",resolveDir:process.cwd(),loader:'tsx'},bundle:true,write:false,format:'cjs',platform:'node',packages:'external',jsx:'automatic'});
const initialWp=globalThis.wp;globalThis.wp={components:{},blockEditor:{}};
new Function('module','exports','require',out.outputFiles[0].text)(module,module.exports,require);
globalThis.wp=initialWp;
const {FieldScope,Relationship,RecordTitle,ContentContext,splitRecordTitleLabel}=module.exports;
const {createElement:h}=require('react'),{renderToStaticMarkup}=require('react-dom/server');
function render(props={},manual=false,edit){
 return renderToStaticMarkup(h(FieldScope,{schema:[{name:'cards',type:'relationship',postType:'post'}],value:{cards:manual?[{id:'local',manual:true,title:'Example'}]:[1]},site:{posts:[{id:1,title:'Example'}]},edit},h(Relationship,{name:'cards'},h(RecordTitle,{as:'span',...props}))));
}
test('record title affixes preserve exact spacing and can be empty or omitted',()=>{
 assert.match(render({beforeText:'View ',afterText:' →'}),/<span>View Example →<\/span>/);
 assert.match(render({beforeText:'',afterText:''}),/<span>Example<\/span>/);
 assert.match(render(),/<span>Example<\/span>/);
 assert.match(render({beforeText:'<b>'}),/&lt;b&gt;Example/);
});
test('manual label has one editor and deleting the prefix leaves the bound title unchanged',()=>{
 const schema=[{name:'cards',type:'relationship',postType:'post'}];
 let data={cards:[{id:'local',manual:true,title:'<strong>Example</strong>'}],keep:'same'},next,control;
 const edit=props=>{if(props.field.type==='richText')control=props;return null;};
 const children=h(Relationship,{name:'cards'},h(RecordTitle,{name:'link',as:'span',beforeText:'View ',afterText:'!'}));
 const draw=()=>renderToStaticMarkup(h(FieldScope,{schema,value:data,site:{},edit,onChange:value=>{next=value;}},children));
 draw();assert.equal(control.value,'View <strong>Example</strong>!');
 control.setValue('<strong>Example</strong>!');data=next;
 assert.equal(data.cards[0].title,'<strong>Example</strong>');assert.equal(data.__recordTitles.link.beforeText,'');assert.equal(data.keep,'same');
 draw();control.setValue('<strong>Example updated</strong>!');data=next;
 assert.equal(data.cards[0].title,'<strong>Example updated</strong>');assert.equal(data.__recordTitles.link.afterText,'!');
 draw();control.setValue('<strong>Example updated</strong>');data=JSON.parse(JSON.stringify(next));draw();
 assert.equal(control.value,'<strong>Example updated</strong>');assert.equal(data.__recordTitles.link.afterText,'');
});
test('linked labels keep their post IDs and source title while allowing a local caption override',()=>{
 const schema=[{name:'cards',type:'relationship',postType:'post'}],site={posts:[{id:1,title:'Example'}]};
 let control,next;const data={cards:[1],__recordTitles:{other:{beforeText:'Other '}}};
 const child=h(Relationship,{name:'cards'},h(RecordTitle,{name:'link',as:'span',beforeText:'View ',afterText:''}));
 renderToStaticMarkup(h(FieldScope,{schema,value:data,site,edit:props=>{if(props.field.type==='richText')control=props;return null;},onChange:value=>{next=value;}},child));
 control.setValue('View Custom label');
 assert.deepEqual(next.cards,[1]);assert.equal(site.posts[0].title,'Example');assert.equal(next.__recordTitles.other.beforeText,'Other ');
 const html=renderToStaticMarkup(h(FieldScope,{schema,value:next,site},child));assert.match(html,/View Custom label/);
});

test('one text surface preserves affix boundaries for edits, entities, formatting and suffix insertions',()=>{
 const split=(before,title,after,next)=>{const {beforeText,title:caption,afterText}=splitRecordTitleLabel(before,title,after,next);return {beforeText,title:caption,afterText};};
 assert.deepEqual(split('View ','test','','test'),{beforeText:'',title:'test',afterText:''});
 assert.deepEqual(split('View ','test','','View tests'),{beforeText:'View ',title:'tests',afterText:''});
 assert.deepEqual(split('View ','test',' now','View test right now'),{beforeText:'View ',title:'test',afterText:' right now'});
 assert.deepEqual(split('View ','test',' now','View test now!'),{beforeText:'View ',title:'test',afterText:' now!'});
 assert.equal(splitRecordTitleLabel('View ','test','','<strong>View test</strong>').beforeHtml,'<strong>View </strong>');
 assert.deepEqual(split('View ','test','','<strong>View test</strong>'),{beforeText:'View ',title:'<strong>test</strong>',afterText:''});
 assert.deepEqual(split('View ','A &amp; B','','A &amp; B'),{beforeText:'',title:'A &amp; B',afterText:''});
 assert.deepEqual(split('View ','test','',''),{beforeText:'',title:'',afterText:''});
 assert.deepEqual(split('','test','','View test'),{beforeText:'View ',title:'test',afterText:''});
});
