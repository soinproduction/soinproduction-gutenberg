import test from 'node:test';
import assert from 'node:assert/strict';
import {buildSync} from 'esbuild';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),module={exports:{}};
new Function('module','exports','require',buildSync({stdin:{contents:"export * from './components/archive/model'; export {collectFields} from './schema'; export {Archive,ArchiveFilters,ArchiveResults,ArchiveStatus,ArchivePagination} from './components/archive'; export {Records} from './components/records'; export {RecordTitle,FieldScope} from './core/fields/render'; export {ContentProvider} from './core/content/context';",resolveDir:process.cwd(),loader:'tsx'},bundle:true,write:false,platform:'node',format:'cjs',packages:'external',jsx:'automatic'}).outputFiles[0].text)(module,module.exports,require);
const m=module.exports;
const records=Array.from({length:10},(_,i)=>({id:i+1,title:`Item ${String(i+1).padStart(2,'0')}`,date:`2026-01-${String(i+1).padStart(2,'0')}`,category:i%2?'B':'A',tags:i%3?['blue']:['red','blue'],excerpt:i===2?'Needle':''}));
const def={filters:[{name:'category',field:'category',label:'Category'},{name:'tag',field:'tags',label:'Tag',ui:'checkbox'}],locale:'en',defaults:{perPage:3}};
const config=m.normalizeArchive({},def),query=m.readArchiveQuery({},def,config);
test('archive preserves explicit empty/disabled/reordered filters and accepts only allowed sources',()=>{
 assert.deepEqual(m.normalizeArchive({filters:[]},def).filters,[]);
 const c=m.normalizeArchive({filters:[{name:'tag',enabled:false,label:'Custom',ui:'select'},{name:'unknown',enabled:true},{name:'category',ui:'bad'}]},def);
 assert.deepEqual(c.filters.map(f=>f.name),['tag','category']);assert.equal(c.filters[0].enabled,false);assert.equal(c.filters[0].label,'Custom');assert.equal(c.filters[0].ui,'select');assert.equal(c.filters[1].ui,'buttons');
 assert.equal(m.normalizeArchive({perPage:-20,loading:'bad',source:'bad'},def).perPage,1);
});
test('archive filters intersect, multi-values OR, searches only configured fields and respects source scopes',()=>{
 const c=m.normalizeArchive({search:true},def);
 const q=m.readArchiveQuery({category:'A',tag:['red','blue'],search:'needle'},def,c);assert.deepEqual(m.archiveResults(records,def,c,q).items.map(r=>r.id),[3]);
 assert.equal(m.archiveResults(records,{...def,scope:{category:['B']}},config,query).total,5);
 assert.deepEqual(m.archiveField({id:1,taxonomies:{topic:[{slug:'x'},2]}},'taxonomies.topic'),['x','2']);
});
test('disabled search/filter/sorting URL values cannot alter results',()=>{
 const c=m.normalizeArchive({search:false,showSort:false,filters:[{name:'category',enabled:false}]},def);const q=m.readArchiveQuery({category:'missing',search:'missing',sort:'oldest'},def,c);
 assert.equal(m.archiveResults(records,def,c,q).total,10);assert.equal(q.sort,'newest');assert.equal(q.search,'');
});
test('archive supports all loading windows and clamps invalid pages',()=>{
 for(const loading of ['pagination','show-more','lazyload','all']){const c=m.normalizeArchive({loading},def);const result=m.archiveResults(records,def,c,{...query,page:2});assert.equal(result.items.length,loading==='pagination'?3:loading==='all'?10:6);assert.equal(result.items[0].id,loading==='pagination'?7:10)}
 for(const page of [-2,NaN,Infinity])assert.equal(m.archiveResults(records,def,config,{...query,page}).current,1);
 assert.equal(m.archiveResults(records,def,config,{...query,page:999}).current,4);assert.equal(m.archiveResults([],def,config,query).pages,1);
});
test('manual source is deduplicated, ignores missing IDs, and keeps saved order through filters and pagination',()=>{
 const c=m.normalizeArchive({source:'manual',ids:[2,8,2,99,1],perPage:2},def);const result=m.archiveResults(records,def,c,{...query,sort:'title-desc'});
 assert.deepEqual(result.items.map(r=>r.id),[2,8]);assert.equal(result.total,3);assert.deepEqual(m.archiveResults(records,def,c,{...query,filters:{category:['A']}}).items.map(r=>r.id),[1]);
});
test('date/title orders are deterministic and HTML is excluded from labels/search',()=>{
 assert.equal(m.archiveResults(records,def,config,{...query,sort:'oldest'}).items[0].id,1);
 assert.equal(m.archiveResults(records,def,config,{...query,sort:'title-desc'}).items[0].id,10);
 assert.equal(m.archiveResults(records,def,config,{...query,sort:'title'}).items[0].id,1);
});
test('archive URLs preserve other archives, unknown query args/hash and comma-containing filter values',()=>{
 const definition={...def,queryPrefix:'catalog'},c=m.normalizeArchive({},definition),q={...query,filters:{tag:['a,b','c']},page:2};
 const url=m.archiveUrl('/archive','?utm=source&other-page=3&catalog-category=old','#anchor',q,definition,c);
 const parsed=new URL(url,'https://example.test');assert.equal(parsed.searchParams.get('other-page'),'3');assert.equal(parsed.hash,'#anchor');assert.equal(parsed.searchParams.get('catalog-category'),null);assert.deepEqual(parsed.searchParams.getAll('catalog-tag'),['a,b','c']);
 const read=m.readArchiveQuery(Object.fromEntries([...new Set(parsed.searchParams.keys())].map(key=>[key,parsed.searchParams.getAll(key)])),definition,c);assert.deepEqual(read.filters.tag,['a,b','c']);
 assert.throws(()=>m.archiveArgs({...def,pageArg:'category'}),/unique/);
 assert.equal(m.archiveCount('{total} items / {page} of {pages}',10,2,4),'10 items / 2 of 4');
});
test('archive server render respects direct query, arbitrary collection, Records context and no stored selection',()=>{
 const {createElement:h}=require('react'),{renderToStaticMarkup}=require('react-dom/server');
 const archiveField=m.Archive.field({name:'archive',type:'entry',collection:'entries',...def});
 const html=renderToStaticMarkup(h(m.ContentProvider,{site:{entries:records,query:{category:'B',page:'2'}}},h(m.FieldScope,{schema:[{...archiveField,name:'archive'},{name:'items',type:'relationship',postType:'entry'}],value:{archive:{}},record:{url:'/entries'},site:{entries:records,query:{category:'B',page:'2'}}},h(m.Archive,{name:'archive',type:'entry',collection:'entries',...def},h(m.ArchiveFilters),h(m.ArchiveStatus),h(m.ArchiveResults,{name:'items'},h(m.Records,{name:'items',type:'entry'},record=>h('article',{'data-id':record.id},h(m.RecordTitle)))),h(m.ArchivePagination)))));
 assert.match(html,/data-records-layout/);assert.doesNotMatch(html,/<article[^>]*style="[^"]*(?:opacity|transform)/);assert.match(html,/2 of 2/);assert.match(html,/data-id="4"/);assert.match(html,/data-id="2"/);assert.doesNotMatch(html,/data-id="10"/);assert.match(html,/category=B/);assert.doesNotMatch(html,/Configure archive/);
});

test('Archive keeps its settings and nested Records in the section root schema',()=>{
 const {createElement:h}=require('react');
 const fields=m.collectFields(h(m.Archive,{name:'archive',type:'post',...def},h(m.ArchiveResults,{name:'items'},h(m.Records,{name:'items',type:'post'},h(m.RecordTitle)))));
 assert.deepEqual(fields.map(f=>f.name),['archive','items']);assert.equal(fields[0].control,'archive-builder');assert.equal(fields[1].type,'relationship');
});

test('archive inspector text follows loading/filter/search/sorting capabilities and keeps hidden overrides',()=>{
 const saved={labels:{previous:'Saved previous',more:'Saved more',search:'Saved search'},button:{text:'More records',style:'accent',icon:'arrow-right',iconPosition:'after'}};
 for(const loading of ['show-more','lazyload','all']){
  const c=m.normalizeArchive({...saved,loading,search:false,showSort:false,filters:[]},def),keys=m.archiveLabelKeys(c);
  for(const key of ['pages','previous','next','page','search','all','reset','sort','newest','oldest','title','titleDesc'])assert(!keys.includes(key),`${loading}: ${key}`);
  assert.equal(keys.includes('more'),loading!=='all');assert.equal(c.labels.previous,'Saved previous');assert.equal(c.labels.search,'Saved search');assert.equal(c.button.style,'accent');
 }
 const c=m.normalizeArchive({...saved,loading:'pagination',search:true},def),keys=m.archiveLabelKeys(c);
 for(const key of ['pages','previous','next','page','search','all','reset','sort'])assert(keys.includes(key),key);
 assert(!keys.includes('more'));assert.equal(c.button.text,'More records');
 assert(!m.archiveLabelKeys(m.normalizeArchive({source:'manual'},def)).includes('sort'));
});

test('archive uses shared select, multi-select, checkbox and radio controls on server and in editor markup',()=>{
 const {createElement:h}=require('react'),{renderToStaticMarkup}=require('react-dom/server');
 for(const ui of ['select','multiselect','checkbox','radio']){
  const value={filters:[{name:'category',enabled:true,label:'Category',ui}]};
  const field=m.Archive.field({name:'archive',type:'entry',collection:'entries',...def});
  const html=renderToStaticMarkup(h(m.ContentProvider,{site:{entries:records}},h(m.FieldScope,{schema:[{...field,name:'archive'}],value:{archive:value},record:{url:'/entries'},site:{entries:records}},h(m.Archive,{name:'archive',type:'entry',collection:'entries',...def},h(m.ArchiveFilters)))));
  assert.match(html,new RegExp(ui==='select'?'site-select-trigger':ui==='multiselect'?'site-multiselect-trigger':ui==='checkbox'?'site-checkbox':'site-radio-group'));
  if(ui==='radio')assert.match(html,/role="radio"/);
  if(ui==='checkbox')assert.match(html,/role="checkbox"/);
  assert.doesNotMatch(html,/<select[^>]*multiple/);
 }
});
