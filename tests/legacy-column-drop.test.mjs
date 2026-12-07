import test from 'node:test';
import assert from 'node:assert/strict';
import {buildSync} from 'esbuild';
const m={exports:{}};
new Function('module','exports',buildSync({entryPoints:['components/drag/legacy-drop.ts'],bundle:true,write:false,format:'cjs',platform:'node'}).outputFiles[0].text)(m,m.exports);
const {legacyColumnDrop}=m.exports;
function fixture({source='left',target='right',ids=['old'],order=['one','two'],names={old:'site/example-old-element'},locked=false,allowed=true,types=['site/example-old-element']}={}){
 const calls=[];
 const store={getDraggedBlockClientIds:()=>ids,getBlockName:id=>names[id]??'site/example-element',getBlockRootClientId:()=>source,canMoveBlocks:()=>!locked,canInsertBlockType:()=>allowed,getBlockParents:()=>['section'],getBlockOrder:()=>order};
 const actions=Object.fromEntries(['moveBlocksToPosition','showInsertionPoint','hideInsertionPoint','stopDraggingBlocks'].map(name=>[name,(...args)=>calls.push([name,...args])]));
 const event={clientY:25,preventDefault(){this.prevented=true;},stopPropagation(){this.stopped=true;},dataTransfer:{getData:()=>JSON.stringify({type:'block',srcClientIds:ids})},currentTarget:{ownerDocument:{getElementById:id=>({getBoundingClientRect:()=>({top:order.indexOf(id.slice(6))*100,height:50})})}}};
 return {calls,event,handlers:legacyColumnDrop(target,types,{select:()=>store,dispatch:()=>actions})};
}
test('hidden legacy blocks transfer between columns using native actions without replacing their data',()=>{
 const f=fixture();f.handlers.onDragOverCapture(f.event);assert.equal(f.event.dataTransfer.dropEffect,'move');assert.deepEqual(f.calls[0],['showInsertionPoint','right',1]);
 f.handlers.onDropCapture(f.event);assert.equal(f.event.prevented,true);assert.deepEqual(f.calls.slice(1),[['moveBlocksToPosition',['old'],'left','right',1],['hideInsertionPoint'],['stopDraggingBlocks']]);
});
test('same-column drops adjust the index for one or several dragged blocks',()=>{
 for(const ids of [['old'],['old','other']]){
  const f=fixture({source:'right',ids,order:[...ids,'one','two']});f.event.clientY=1000;f.handlers.onDropCapture(f.event);
  assert.deepEqual(f.calls[0],['moveBlocksToPosition',ids,'right','right',2]);
 }
 const f=fixture({source:'right',order:['one','old','two']});f.event.clientY=0;f.handlers.onDropCapture(f.event);assert.equal(f.calls[0][4],0);
});
test('empty columns accept legacy blocks at the first index',()=>{const f=fixture({order:[]});f.handlers.onDropCapture(f.event);assert.equal(f.calls[0][4],0);});
test('locks and insertion constraints reject a legacy drop',()=>{
 for(const options of [{locked:true},{allowed:false},{target:'old'}]){const f=fixture(options);f.handlers.onDragOverCapture(f.event);f.handlers.onDropCapture(f.event);assert.deepEqual(f.calls,[]);assert.equal(f.event.prevented,undefined);}
});
test('current blocks, unrelated types, files and malformed transfers retain native drop handling',()=>{
 for(const names of [{old:'site/example-element'},{old:'core/list'},{old:'other/old-element'}]){const f=fixture({names});f.handlers.onDragOverCapture(f.event);f.handlers.onDropCapture(f.event);assert.deepEqual(f.calls,[]);}
 for(const transfer of ['', '{', JSON.stringify({type:'inserter',srcClientIds:['old']}),JSON.stringify({type:'block',srcClientIds:[]})]){const f=fixture();f.event.dataTransfer.getData=()=>transfer;f.handlers.onDropCapture(f.event);assert.deepEqual(f.calls,[]);}
});

test('explicitly allowed current and native children use exact boundaries without a second bubbling drop',()=>{
 for(const name of ['site/example-element','core/list','core/separator']){
  const f=fixture({names:{old:name},types:[name]});f.event.clientY=0;f.handlers.onDropCapture(f.event);
  assert.deepEqual(f.calls[0],['moveBlocksToPosition',['old'],'left','right',0]);assert.equal(f.event.stopped,true);
 }
});
