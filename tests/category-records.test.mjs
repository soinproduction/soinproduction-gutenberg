import test from 'node:test';
import assert from 'node:assert/strict';
import {buildSync} from 'esbuild';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),module={exports:{}};
const out=buildSync({stdin:{contents:"export {Categories} from './components/categories/index';export {Records} from './components/records/index';export {FieldScope,RecordTitle} from './core/fields/render';export {collectFields} from './schema/index';export * from './core/fields/category';export {RelationshipPicker} from './core/editor/relationship';export * as blueprint from './adapters/wordpress/blueprint';",resolveDir:process.cwd(),loader:'tsx'},bundle:true,write:false,platform:'node',format:'cjs',packages:'external',jsx:'automatic'});
new Function('module','exports','require',out.outputFiles[0].text)(module,module.exports,require);
const {Categories,Records,FieldScope,RecordTitle,collectFields,categoryContentKey,categoryContent,setCategoryContent,recordsForCategory,RelationshipPicker,blueprint}=module.exports;
const {createElement:h}=require('react'),{renderToStaticMarkup}=require('react-dom/server');
const a={id:1,taxonomy:'genre',title:'Alpha'},b={id:2,taxonomy:'genre',title:'Beta'},custom={id:'local',manual:true,taxonomy:'genre',title:'Custom'};
const site={taxonomies:{genre:[a,b]},posts:[{id:10,title:'Alpha post',genre:[1]},{id:20,title:'Beta post',genre:[2]},{id:30,title:'Shared post',genre:['1',2]},{id:40,title:'Untagged'}]};
const manual={id:'manual-card',manual:true,title:'Handwritten'};
const view=()=>h(Categories,{name:'tabs',taxonomy:'genre',manual:true,mode:'tabs',countField:'cards',countClassName:'record-count',tab:h(RecordTitle,{as:'span'})},h(Records,{name:'cards',type:'post',fromCategory:true,manual:true},h(RecordTitle)));
const schema=collectFields(view());
const value={tabs:[1,2,{id:'local',manual:true,title:'Custom'}],tabsContent:{[categoryContentKey(a)]:{cards:[10,20,manual]},[categoryContentKey(b)]:{cards:[20,30]},[categoryContentKey(custom)]:{cards:[10,manual]}}};
function render(data=value,edit,onChange){return renderToStaticMarkup(h(FieldScope,{schema,value:data,site,edit,onChange},view()));}
test('nested Records belongs to each category schema rather than to the section root',()=>{
 assert.equal(schema.length,1);assert.equal(schema[0].fields[0].name,'cards');assert.equal(schema[0].fields[0].postType,'post');assert.equal(schema[0].fields[0].controlOptions.fromCategory,true);
});
test('category filtering includes multi-category posts and manual tabs offer no linked posts',()=>{
 assert.deepEqual(recordsForCategory(site.posts,a).map(r=>r.id),[10,30]);assert.deepEqual(recordsForCategory(site.posts,b).map(r=>r.id),[20,30]);assert.deepEqual(recordsForCategory(site.posts,custom),[]);
});
test('public panels render only eligible selected records and manual cards',()=>{
 const html=render();assert.equal((html.match(/role="tabpanel"/g)||[]).length,3);
 const panels=html.split('role="tabpanel"').slice(1);
 assert.ok(panels[0].includes('Alpha post'));assert.ok(!panels[0].includes('Beta post'));assert.ok(panels[0].includes('Handwritten'));
 assert.ok(panels[1].includes('Beta post'));assert.ok(panels[1].includes('Shared post'));
 assert.ok(panels[2].includes('Handwritten'));assert.ok(!panels[2].includes('Alpha post'));
 assert.equal((html.match(/ hidden=""/g)||[]).length,2);
});
test('editing the active picker preserves every other tab, its title and its order',()=>{
 let picker,next;const edit=props=>{if(props.field.postType==='post')picker=props;return null;};render(value,edit,data=>{next=data;});
 assert.deepEqual(picker.site.posts.map(r=>r.id),[10,30]);assert.deepEqual(picker.value,value.tabsContent[categoryContentKey(a)].cards);
 picker.setValue([30,manual]);
 assert.deepEqual(categoryContent(next,'tabs',a).cards,[30,manual]);assert.deepEqual(categoryContent(next,'tabs',b),categoryContent(value,'tabs',b));assert.deepEqual(next.tabs,value.tabs);
});
test('only the active category mounts editor controls; custom tabs force manual-only Records',()=>{
 const calls=[];render({...value,tabs:[value.tabs[2],2,1]},props=>{if(props.field.postType==='post')calls.push(props);return null;});
 assert.equal(calls.length,1);assert.equal(calls[0].field.controlOptions.manualOnly,true);assert.equal(calls[0].field.manual,true);assert.deepEqual(calls[0].site.posts,[]);
});
test('stable content keys survive category reordering and local tab renaming',()=>{
 const next=setCategoryContent(value,'tabs',custom,{cards:[manual]});next.tabs=[{...value.tabs[2],title:'Renamed'},1,2];
 assert.deepEqual(categoryContent(next,'tabs',custom).cards,[manual]);assert.deepEqual(categoryContent(next,'tabs',a),categoryContent(value,'tabs',a));assert.equal(value.tabs[2].title,'Custom');
});
test('manual-only picker hides the available-post search',()=>{
 const html=renderToStaticMarkup(h(RelationshipPicker,{records:[],value:[],manualOnly:true,onChange:()=>{}}));
 assert.ok(!html.includes('Available</h4>'));assert.ok(!html.includes('type="search"'));assert.ok(html.includes('Add manual cards'));
});
test('WordPress blueprint serializes the tab template separately from its nested Records',()=>{
 const definition=blueprint.section({slug:'example'},()=>h(blueprint.Categories,{name:'tabs',taxonomy:'genre',mode:'tabs',tab:h(blueprint.RecordTitle,{as:'span'})},h(blueprint.Records,{name:'cards',type:'post',fromCategory:true,manual:true},h(blueprint.RecordTitle))));
 const node=JSON.parse(JSON.stringify(definition.template))[0];assert.equal(node.props.tab[0].type,'RecordTitle');assert.equal(node.children[0].type,'Records');assert.equal(node.children[0].props.fromCategory,true);
});

test('tab badges count selected eligible records including manual cards and zero',()=>{
 const counts=html=>[...html.matchAll(/class="record-count">(\d+)</g)].map(match=>Number(match[1]));
 assert.deepEqual(counts(render()),[2,2,1]);
 const next=setCategoryContent(value,'tabs',a,{cards:[10,10,'10',999,20,manual]});
 assert.deepEqual(counts(render(next)),[2,2,1]);
 assert.deepEqual(counts(render(setCategoryContent(next,'tabs',custom,{cards:[]}))),[2,2,0]);
 assert.deepEqual(counts(render({...value,tabs:[{...value.tabs[2],title:'Renamed'},2,1]})),[1,2,2]);
});
test('editor badges reflect changes from the active Records picker without storing counts',()=>{
 let picker,next;const edit=props=>{if(props.field.postType==='post')picker=props;return null;};
 render(value,edit,data=>{next=data;});picker.setValue([30]);
 assert.match(render(next,edit),/class="record-count">1<\/span>/);
 assert.equal(JSON.stringify(next).includes('record-count'),false);
});
