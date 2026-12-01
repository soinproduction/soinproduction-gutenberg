import test from 'node:test';
import assert from 'node:assert/strict';
import {buildSync} from 'esbuild';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),module={exports:{}};
const out=buildSync({entryPoints:['core/ui/record-selection.ts'],bundle:true,write:false,platform:'node',format:'cjs',packages:'external'});
new Function('module','exports','require',out.outputFiles[0].text)(module,module.exports,require);
const {mountRecordSelection}=module.exports;
function fixture(editor=false){
 const events=()=>({listeners:new Map(),addEventListener(name,cb){this.listeners.set(name,cb);},removeEventListener(name){this.listeners.delete(name);}});
 const element=()=>({...events(),attrs:{},dataset:{},setAttribute(k,v){this.attrs[k]=v;},removeAttribute(k){delete this.attrs[k];},dispatchEvent(event){this.listeners.get(event.type)?.(event);}});
 const timers=new Map(),animations=[],intersections=[];let serial=0,mutation;
 const reduced={...events(),matches:false};
 const win={...events(),innerWidth:1280,matchMedia:()=>reduced,setTimeout(callback,ms){const id=++serial;timers.set(id,{callback,ms});return id;},clearTimeout(id){timers.delete(id);},CustomEvent:class{constructor(type){this.type=type;}},MutationObserver:class{constructor(cb){mutation=cb;}observe(){}disconnect(){}},IntersectionObserver:class{constructor(cb){this.cb=cb;this.targets=[];intersections.push(this);}observe(target){this.targets.push(target);}disconnect(){this.targets=[];}}};
 const doc={...events(),defaultView:win,hidden:false,documentElement:{getAttribute:()=>null}};
 const root={...element(),ownerDocument:doc,id:'records-example'};
 const rows=Array.from({length:3},()=>{
  const row={...element(),closest:selector=>selector==='[data-records-selectable]'?root:null,replays:0};row.addEventListener('kit:record-replay',()=>row.replays++);
  const trigger={...element(),closest(selector){if(selector==='[data-record-trigger]')return this;if(selector==='[data-record-item]')return row;return this.editing?{}:null;}};
  const content=element(),fill={animate(frames,options){const animation={frames,options,cancel(){this.cancelled=true;}};animations.push(animation);return animation;}};
  const track={hidden:true,querySelector:()=>fill};
  row.trigger=trigger;row.content=content;row.track=track;
  row.querySelector=selector=>selector==='[data-record-trigger]'?trigger:selector==='[data-record-content]'?content:selector==='[data-record-progress]'?track:null;
  return row;
 });
 root.rows=rows;root.querySelectorAll=()=>root.rows;root.contains=target=>target===root||root.rows.some(row=>target===row||target===row.trigger||target===row.content);
 const cleanup=mountRecordSelection(root,{selectable:'tablet',autoplay:5200,hoverPreview:true},{tablet:1024},editor);
 const emit=(target,name,event={})=>target.listeners.get(name)?.(event);
 return {root,rows,doc,win,reduced,timers,animations,cleanup,emit,visible(value){intersections.find(io=>io.targets.includes(root)).cb([{isIntersecting:value,target:root}]);},tick(){const [id,timer]=[...timers][0];timers.delete(id);timer.callback();},mutate(){mutation();},cardVisible(row){intersections.find(io=>io.targets.includes(row)).cb([{isIntersecting:true,target:row}]);}};
}
test('plain cards select one content panel and advance with matching progress in view',()=>{
 const f=fixture();assert.deepEqual(f.rows.map(row=>row.content.hidden),[false,true,true]);assert.equal(f.timers.size,0);
 f.visible(true);assert.equal([...f.timers.values()][0].ms,5200);assert.equal(f.animations.at(-1).options.duration,5200);
 f.tick();assert.deepEqual(f.rows.map(row=>row.content.hidden),[true,false,true]);assert.equal(f.rows[1].replays,1);assert.equal(f.rows[1].trigger.attrs['aria-expanded'],'true');
 f.visible(false);assert.equal(f.timers.size,0);assert.equal(f.rows[1].track.hidden,true);f.cleanup();
});
test('hover preview, clicking to pin and keyboard focus retain existing playback behavior',()=>{
 const f=fixture();f.visible(true);f.emit(f.root,'pointerenter',{pointerType:'mouse'});assert.equal(f.timers.size,0);
 f.emit(f.root,'pointerover',{pointerType:'mouse',target:f.rows[2].trigger});assert.equal(f.rows[2].content.hidden,false);
 f.emit(f.root,'click',{target:f.rows[1].trigger});assert.equal(f.rows[1].content.hidden,false);
 f.emit(f.root,'pointerover',{pointerType:'mouse',target:f.rows[0].trigger});assert.equal(f.rows[0].content.hidden,false);
 f.emit(f.root,'pointerleave');assert.equal(f.rows[1].content.hidden,false);assert.equal(f.timers.size,0);f.cleanup();
 const k=fixture();k.visible(true);k.emit(k.root,'focusin',{target:k.rows[2].trigger});assert.equal(k.rows[2].content.hidden,false);assert.equal(k.timers.size,0);
 k.emit(k.root,'focusout',{relatedTarget:null});assert.equal(k.timers.size,1);k.cleanup();
});
test('phones display every card and replay visible pictures once, preserving desktop selection',()=>{
 const f=fixture();f.visible(true);f.tick();f.win.innerWidth=390;f.emit(f.win,'resize');
 assert.ok(f.rows.every(row=>!row.content.hidden));assert.equal(f.timers.size,0);assert.equal(f.root.dataset.recordsMode,'static');
 f.cardVisible(f.rows[2]);f.cardVisible(f.rows[2]);assert.equal(f.rows[2].replays,1);
 f.win.innerWidth=1280;f.emit(f.win,'resize');assert.deepEqual(f.rows.map(row=>row.content.hidden),[true,false,true]);f.cleanup();
});
test('editor, reduced motion, visibility and editable text never trigger automatic playback',()=>{
 const e=fixture(true);e.visible(true);assert.equal(e.timers.size,0);e.rows[2].trigger.editing=true;e.emit(e.root,'click',{target:e.rows[2].trigger});assert.equal(e.rows[0].content.hidden,false);e.cleanup();
 const f=fixture();f.visible(true);f.reduced.matches=true;f.emit(f.reduced,'change');assert.equal(f.timers.size,0);
 f.reduced.matches=false;f.emit(f.reduced,'change');assert.equal(f.timers.size,1);f.doc.hidden=true;f.emit(f.doc,'visibilitychange');assert.equal(f.timers.size,0);f.cleanup();
 assert.equal(f.root.listeners.size,0);assert.equal(f.doc.listeners.size,0);assert.ok(f.rows.every(row=>!row.content.hidden));
});
test('editing or removing cards keeps selection valid without adding navigation markup',()=>{
 const f=fixture();f.emit(f.root,'click',{target:f.rows[1].trigger});f.root.rows=[f.rows[0],f.rows[2]];f.mutate();
 assert.equal(f.rows[0].content.hidden,false);assert.equal(f.root.rows.length,2);f.visible(true);assert.equal(f.timers.size,1);f.cleanup();
});
