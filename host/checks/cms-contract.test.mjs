import test from 'node:test';
import assert from 'node:assert/strict';
import {buildSync} from 'esbuild';
import {createRequire} from 'node:module';

const require=createRequire(import.meta.url);
function bundle(contents) {
  const code=buildSync({stdin:{contents,resolveDir:process.cwd(),loader:'ts'},bundle:true,write:false,platform:'node',format:'cjs',packages:'external',tsconfig:'tsconfig.json'}).outputFiles[0].text;
  const module={exports:{}};
  new Function('module','exports','require',code)(module,module.exports,id=>id==='server-only'?{}:require(id));
  return module.exports;
}
const contract=bundle("export * from './kit/host/cms/contract';export * from './kit/host/cms/policy';export * from './kit/host/editor/record';");
const record=()=>({id:10,type:'resource',slug:'example',url:'/example',title:'Example',excerpt:'Text',taxonomies:{topic:[2]},related:[42]});
const page=()=>({id:10,type:'resource',slug:'example',url:'/example',title:'Example',description:'Text',date:'2026-12-01',archive:null,record:record(),blocks:[]});
const site=()=>({meta:{title:'Example'},header:[],footer:[],modals:[],media:[],pages:[]});

test('CMS contracts retain explicit relationships and reject missing or mismatched current record identity',()=>{
  assert.deepEqual(contract.parsePage(page()).record.related,[42]);
  for(const mutate of [p=>delete p.record.id,p=>p.record.id=11,p=>p.record.type='other',p=>p.record.taxonomies.topic=['2'],p=>p.blocks=[{name:'core/group',attrs:{},innerBlocks:[{name:4,attrs:{}}]}]]){
    const data=page();mutate(data);assert.throws(()=>contract.parsePage(data),/Invalid CMS response/);
  }
  const data=page();data.record.taxonomies=[];data.blocks=[{name:'core/paragraph',attrs:[],html:'<p>Native</p>'}];
  assert.deepEqual(contract.parsePage(data).record.taxonomies,{});
  assert.deepEqual(data.blocks[0].attrs,{});
});
test('public/editor envelopes validate nested content and normalize empty PHP maps',()=>{
  assert.deepEqual(contract.parseSite(site()).media,{});
  assert.throws(()=>contract.parseEditorSite(site()),/linkRecords/);
  const data={...site(),linkRecords:[{id:10,title:'Example',url:'/example',kind:'Resource',key:'resource:10'}]};
  assert.equal(contract.parseEditorSite(data).linkRecords[0].id,10);
  assert.equal(contract.parseSite({...site(),modals:[{id:10,title:'Dialog',slug:'dialog'}]}).modals[0].slug,'dialog');
  assert.throws(()=>contract.parseSite({...site(),media:{bad:{url:42}}}),/site.media/);
  assert.throws(()=>contract.parseSite({...site(),modals:[{id:10,title:'Broken',slug:'broken',blocks:'bad'}]}),/blocks/);
});
test('editor context uses current ID, REST taxonomy fields and unsaved relationship values',()=>{
  const values={title:'Unsaved',excerpt:'New',slug:'new',link:'/new',meta:{site_record:{id:999,related:[42]}},topics:[2,3]};
  const context=contract.editorRecordContext({getCurrentPostId:()=>10,getCurrentPostType:()=> 'resource',getEditedPostAttribute:key=>values[key]},[{slug:'topic',rest_base:'topics'}]);
  assert.deepEqual(context,{id:10,type:'resource',title:'Unsaved',excerpt:'New',slug:'new',url:'/new',related:[42],taxonomies:{topic:[2,3]}});
});
test('only public requests opt into a bounded cache; preview and modal requests stay no-store',async()=>{
  assert.deepEqual(contract.publicCmsPolicy('60'),{next:{revalidate:60,tags:['cms-public']}});
  assert.deepEqual(contract.publicCmsPolicy('0'),{cache:'no-store'});
  for(const value of ['-1','1.5','invalid','86401'])assert.throws(()=>contract.publicCmsPolicy(value),/CMS_REVALIDATE_SECONDS/);
  const api=bundle("export * from './kit/host/cms/server';");
  const original=globalThis.fetch,origin=process.env.WORDPRESS_URL,ttl=process.env.CMS_REVALIDATE_SECONDS;
  const calls=[];
  process.env.WORDPRESS_URL='https://cms.example';process.env.CMS_REVALIDATE_SECONDS='60';
  globalThis.fetch=async(url,options)=>{calls.push({url,options});return Response.json(url.includes('/modal/')?{id:10,title:'Modal',slug:'modal',blocks:[]}:url.endsWith('/site')?site():page());};
  try {
    await api.getPage('example');await api.getSite();await api.getPreview('preview/10?signature=signed');await api.getPreviewSite();await api.getModal('10');
    assert.deepEqual(calls.slice(0,2).map(c=>c.options.next.revalidate),[60,60]);
    assert.deepEqual(calls.slice(2).map(c=>c.options.cache),['no-store','no-store','no-store']);
    assert.ok(calls.slice(2).every(c=>c.options.next===undefined));
  }finally{
    globalThis.fetch=original;
    if(origin===undefined)delete process.env.WORDPRESS_URL;else process.env.WORDPRESS_URL=origin;
    if(ttl===undefined)delete process.env.CMS_REVALIDATE_SECONDS;else process.env.CMS_REVALIDATE_SECONDS=ttl;
  }
});
