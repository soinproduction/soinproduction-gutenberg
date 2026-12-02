import test from 'node:test';
import assert from 'node:assert/strict';
import {buildSync} from 'esbuild';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const code=buildSync({entryPoints:['core/ui/collection-motion.tsx'],bundle:true,write:false,platform:'node',format:'cjs',packages:'external',jsx:'automatic'}).outputFiles[0].text;
function fixture(reduced=false){
 let plugin;const controllers=[],effects=[],listeners=new Map();
 const module={exports:{}};
 const mock=(_root,fn)=>{plugin=fn;const controller={destroyed:false,destroy(){this.destroyed=true}};controllers.push(controller);return controller};
 new Function('module','exports','require',code)(module,module.exports,id=>id==='@formkit/auto-animate'?mock:require(id));
 const preference={matches:reduced,addEventListener:(k,fn)=>listeners.set(k,fn),removeEventListener:k=>listeners.delete(k)};
 const win={matchMedia:()=>preference,getComputedStyle:()=>({transform:'matrix(1,0,0,1,3,0)',opacity:'.7'}),CustomEvent:class{constructor(type,options){this.type=type;this.bubbles=options.bubbles}},KeyframeEffect:class{constructor(el,frames,options){Object.assign(this,{el,frames,options});effects.push(this)}}};
 const node=()=>({attrs:new Map(),events:[],animate(){},ownerDocument:{defaultView:win},getAttribute(k){return this.attrs.get(k)??null},setAttribute(k,v){this.attrs.set(k,v)},removeAttribute(k){this.attrs.delete(k)},dispatchEvent(e){this.events.push(e)}});
 const root=node(),cleanup=module.exports.mountCollectionMotion(root);
 return {root,node,cleanup,controllers,effects,listeners,plugin:(...args)=>plugin(...args),reduce(value){preference.matches=value;listeners.get('change')?.()}};
}
test('collection motion leaves initial content alone, uses FLIP offsets and preserves authored transforms/opacity',()=>{
 const f=fixture(),card=f.node();assert.equal(f.effects.length,0);
 const move=f.plugin(card,'remain',{left:300,top:400},{left:100,top:200});
 assert.match(move.frames[0].transform,/200px, 200px/);assert.equal(move.options.composite,'add');
 for(const frame of move.frames)assert(!('width'in frame)&&!('height'in frame));
 const entry=f.plugin(card,'add',{left:0,top:0});assert.equal(entry.frames[0].opacity,0);assert.equal(entry.frames[1].opacity,'.7');assert.match(entry.frames[1].transform,/matrix/);
 assert.ok(card.events.every(e=>e.type==='site:layout-reveal'&&e.bubbles));
 const parent=f.plugin(f.root,'remain',{left:0,top:0},{left:0,top:0});assert.equal(parent.options.duration,0);f.cleanup();
});
test('exit cards are inert/hidden to assistive technology and restore authored attributes if reused',()=>{
 const f=fixture(),card=f.node();card.setAttribute('aria-hidden','false');
 f.plugin(card,'remove',{left:0,top:0});assert.equal(card.getAttribute('inert'),'');assert.equal(card.getAttribute('aria-hidden'),'true');
 f.plugin(card,'add',{left:0,top:0});assert.equal(card.getAttribute('inert'),null);assert.equal(card.getAttribute('aria-hidden'),'false');f.cleanup();
});
test('reduced-motion changes and unmount destroy observers/animations; unsupported browsers keep content',()=>{
 const f=fixture(true);assert.equal(f.controllers.length,0);f.reduce(false);assert.equal(f.controllers.length,1);f.reduce(true);assert.ok(f.controllers[0].destroyed);f.reduce(false);f.cleanup();assert.ok(f.controllers[1].destroyed);assert.equal(f.listeners.size,0);
 const module={exports:{}};new Function('module','exports','require',code)(module,module.exports,require);
 assert.doesNotThrow(()=>module.exports.mountCollectionMotion({ownerDocument:{defaultView:{}}})());
});
