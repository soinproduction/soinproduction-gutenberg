import test from 'node:test';
import assert from 'node:assert/strict';
import {buildSync} from 'esbuild';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),module={exports:{}};
const out=buildSync({entryPoints:['core/ui/disclosure.tsx'],bundle:true,write:false,platform:'node',format:'cjs',packages:'external',jsx:'automatic'});
new Function('module','exports','require',out.outputFiles[0].text)(module,module.exports,require);
const {mountDisclosure,disclosureAutoplay,disclosureMode}=module.exports;
const settings={mode:'static',responsive:{tablet:'accordion'},firstOpen:true,icon:'',duration:0,autoplay:5200,autoplayAbove:'tablet',hoverPreview:true};
const breakpoints={mobile:576,tablet:1024};
function fixture(editor=false){
 const events=()=>({listeners:new Map(),addEventListener(name,callback){this.listeners.set(name,callback);},removeEventListener(name){this.listeners.delete(name);}});
 const element=()=>({...events(),dispatchEvent(event){this.listeners.get(event.type)?.(event);return true;},children:[],attrs:{},dataset:{},setAttribute(name,value){this.attrs[name]=value;},removeAttribute(name){delete this.attrs[name];},replaceChildren(...children){this.children=children;},remove(){this.removed=true;},contains(target){return this===target||this.children.includes(target);}});
 const timers=new Map(),animations=[];let serial=0,intersection;
 const reduced={...events(),matches:false};
 const win={...events(),innerWidth:1280,matchMedia:()=>reduced,setTimeout(callback,ms){const id=++serial;timers.set(id,{callback,ms});return id;},clearTimeout(id){timers.delete(id);},
  CustomEvent:class{constructor(type){this.type=type;}},
  MutationObserver:class{observe(){}disconnect(){this.closed=true;}},
  IntersectionObserver:class{constructor(callback){intersection=callback;}observe(){}disconnect(){this.closed=true;}}
 };
 const doc={...events(),defaultView:win,hidden:false,documentElement:{getAttribute:()=>null},createElement:()=>element()};
 const root={...element(),id:'group',ownerDocument:doc,prepend(nav){this.nav=nav;},querySelector(selector){return selector==='[data-disclosure-items]'?this.slot:null;}};root.slot=element();
 const rows=Array.from({length:3},(_,i)=>{
  const item={...element(),open:false,closest:selector=>selector==='[data-disclosure-mode]'?root:null};
  const summary={...element(),textContent:'Item '+i,parentElement:item,closest(selector){return selector==='summary'?this:null;}};
  const fill={animate(frames,options){const animation={frames,options,cancel(){this.cancelled=true;}};animations.push(animation);return animation;}};
  const track={...element(),hidden:true,closest:()=>root,querySelector:()=>fill};
  item.querySelector=selector=>selector==='summary'?summary:selector==='[data-disclosure-progress]'?track:null;item.summary=summary;item.track=track;
  return item;
 });
 root.rows=rows;root.querySelectorAll=selector=>selector==='details[data-disclosure-item]'?root.rows:selector==='[data-disclosure-progress]'?root.rows.map(r=>r.track):[];
 const cleanup=mountDisclosure(root,settings,breakpoints,editor);
 return {root,rows,doc,win,reduced,timers,animations,cleanup,visible(value){intersection([{isIntersecting:value}]);},emit(target,name,event={}){target.listeners.get(name)?.(event);},tick(){const [id,timer]=[...timers][0];timers.delete(id);timer.callback();}};
}
test('showcase starts only in view and advances at the same interval as its progress',()=>{
 const f=fixture();assert.equal(f.timers.size,0);f.visible(true);assert.equal(f.timers.size,1);assert.equal([...f.timers.values()][0].ms,5200);
 assert.equal(f.animations.at(-1).options.duration,5200);assert.deepEqual(f.rows.map(r=>r.open),[true,false,false]);
 f.tick();assert.deepEqual(f.rows.map(r=>r.open),[false,true,false]);assert.equal(f.rows[0].track.hidden,true);assert.equal(f.rows[1].track.hidden,false);
 f.visible(false);assert.equal(f.timers.size,0);assert.equal(f.rows[1].track.hidden,true);f.cleanup();
});
test('hover previews temporarily; a click pins a service and restores it after preview',()=>{
 const f=fixture();f.visible(true);f.emit(f.root,'pointerenter',{pointerType:'mouse'});assert.equal(f.timers.size,0);
 f.emit(f.root,'pointerover',{pointerType:'mouse',target:f.rows[2].summary});assert.equal(f.rows[2].open,true);
 f.emit(f.root,'pointerleave');assert.equal(f.timers.size,1);
 f.emit(f.root,'click',{target:f.rows[1].summary,preventDefault(){}});assert.equal(f.timers.size,0);assert.equal(f.rows[1].open,true);
 f.emit(f.root,'pointerover',{pointerType:'mouse',target:f.rows[0].summary});assert.equal(f.rows[0].open,true);
 f.emit(f.root,'pointerleave');assert.equal(f.rows[1].open,true);assert.equal(f.timers.size,0);f.cleanup();
});
test('hidden documents, reduced motion and keyboard focus pause automatic playback',()=>{
 const f=fixture();f.visible(true);f.doc.hidden=true;f.emit(f.doc,'visibilitychange');assert.equal(f.timers.size,0);
 f.doc.hidden=false;f.emit(f.doc,'visibilitychange');assert.equal(f.timers.size,1);
 f.reduced.matches=true;f.emit(f.reduced,'change');assert.equal(f.timers.size,0);f.reduced.matches=false;f.emit(f.reduced,'change');
 f.emit(f.root,'focusin',{target:f.rows[2].summary});assert.equal(f.rows[2].open,true);assert.equal(f.timers.size,0);
 f.emit(f.root,'focusout',{relatedTarget:null});assert.equal(f.timers.size,1);f.cleanup();assert.equal(f.timers.size,0);assert.equal(f.root.listeners.size,0);assert.equal(f.doc.listeners.size,0);assert.equal(f.root.nav.removed,true);
});
test('phones show all cards without autoplay; the desktop selection survives a resize',()=>{
 const f=fixture();f.visible(true);f.tick();assert.equal(f.rows[1].open,true);
 f.win.innerWidth=390;f.emit(f.win,'resize');assert.ok(f.rows.every(r=>r.open));assert.equal(f.timers.size,0);
 f.win.innerWidth=1280;f.emit(f.win,'resize');assert.deepEqual(f.rows.map(r=>r.open),[false,true,false]);f.cleanup();
});
test('Gutenberg never schedules autoplay and generic static mode resolves at small widths',()=>{
 const f=fixture(true);f.visible(true);assert.equal(f.timers.size,0);f.cleanup();assert.equal(disclosureMode(settings,390,breakpoints),'static');
 const state={editor:false,mode:'accordion',count:2,visible:true,reduced:false,hidden:false,held:false,focused:false,pinned:false,wide:true,paused:false};
 assert.equal(disclosureAutoplay(settings,state),true);for(const patch of [{count:1},{paused:true},{wide:false},{editor:true},{mode:'static'}])assert.equal(disclosureAutoplay(settings,{...state,...patch}),false);
});
