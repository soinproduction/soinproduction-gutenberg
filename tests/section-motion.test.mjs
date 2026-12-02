import test from 'node:test';
import assert from 'node:assert/strict';
import {buildSync} from 'esbuild';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),m={exports:{}};
const output=buildSync({stdin:{contents:"export {mountSectionMotion} from './core/ui/section-motion';export {Section} from './components/section';export {FieldScope} from './core/fields/render';",resolveDir:process.cwd(),loader:'tsx'},bundle:true,write:false,platform:'node',format:'cjs',packages:'external',jsx:'automatic'});
new Function('module','exports','require',output.outputFiles[0].text)(m,m.exports,require);
const {mountSectionMotion,Section,FieldScope}=m.exports,h=require('react').createElement,render=require('react-dom/server').renderToStaticMarkup;
function fixture({reduced=false,animate=true,fallback=true,targets=2}={}){
 const timers=new Map();let nextTimer=0;
 const created=[],observers=[],listeners=new Map(),preference={matches:reduced,addEventListener(k,fn){listeners.set(k,fn)},removeEventListener(k){listeners.delete(k)}};let mutation;
 const doc={defaultView:null};
 const node=(top=1200)=>{const classes=new Set(),attrs=new Map([['data-motion','paused']]);return{top,ownerDocument:doc,classes,attrs,contains(n){return n===this},handlers:new Map(),addEventListener(k,fn){this.handlers.set(k,fn)},removeEventListener(k){this.handlers.delete(k)},dispatchEvent(e){this.handlers.get(e.type)?.(e)},classList:{add:k=>classes.add(k),remove:k=>classes.delete(k),contains:k=>classes.has(k)},hasAttribute:k=>attrs.has(k),getAttribute:k=>attrs.get(k)??null,setAttribute:(k,v)=>attrs.set(k,v),getBoundingClientRect(){return{top:this.top}},closest:()=>root,animate(frames,options){const a={frames,options,paused:false,played:false,cancelled:false,pause(){this.paused=true},play(){this.played=true},cancel(){this.cancelled=true}};created.push(a);return a;}}};
 const win={setTimeout(fn,delay){const id=++nextTimer;timers.set(id,{fn,delay});return id;},clearTimeout(id){timers.delete(id)},innerHeight:800,matchMedia:()=>preference,getComputedStyle:()=>({opacity:'.7',getPropertyValue:()=> '100ms'}),MutationObserver:class{constructor(fn){mutation=fn}observe(){}disconnect(){this.closed=true}},IntersectionObserver:class{constructor(fn,options){this.callback=fn;this.options=options;this.nodes=new Set();observers.push(this)}observe(n){this.nodes.add(n)}unobserve(n){this.nodes.delete(n)}disconnect(){this.nodes.clear()}}};doc.defaultView=win;
 const root=node(1200);root.nodes=Array.from({length:targets},()=>node());root.columns=[];root.contains=n=>root.columns.includes(n);root.querySelectorAll=selector=>selector==='.site-flow-column'?root.columns:root.nodes;
 const cleanup=mountSectionMotion(root,{animate,fallbackToRoot:fallback});
 return{root,node,created,observers,preference,listeners,timers,cleanup,mutate:()=>mutation(),reduce(value){preference.matches=value;listeners.get('change')?.()},enter(n){observers.at(-1).callback([{target:n,isIntersecting:true}])}};
}
test('Section motion is explicit and has visible SSR markup without extra wrappers',()=>{
 const html=render(h(Section,{motion:true},h('h2',null,'Visible content')));assert.match(html,/^<section[^>]*data-section-motion="reveal"/);assert.match(html,/>Visible content</);assert.doesNotMatch(html,/opacity|transform|motion-enabled/);
 assert.doesNotMatch(render(h(Section,null,'Static')),/data-section-motion/);
 const editor=render(h(FieldScope,{schema:[],value:{},site:{},edit:()=>null},h(Section,{motion:true},'Editable')));assert.doesNotMatch(editor,/data-section-motion/);assert.match(editor,/Editable/);
});
test('offscreen groups wait, reveal once, preserve authored opacity and clean up',()=>{
 const f=fixture(),n=f.root.nodes[0];assert.equal(f.created.length,4);assert.ok(f.created.every(a=>a.paused));assert.equal(n.getAttribute('data-motion'),'paused');
 assert.equal(f.created[0].options.delay,100);assert.equal(f.created[0].options.composite,'add');assert.deepEqual(f.created[1].frames[1],{offset:1});assert.equal(f.created[1].options.fill,'backwards');
 f.enter(n);assert.ok(n.classes.has('is-visible'));assert.ok(f.created.slice(0,2).every(a=>a.played));f.mutate();assert.equal(f.created.length,4);
 f.cleanup();assert.ok(f.created.every(a=>a.cancelled));assert.equal(f.listeners.size,0);assert.ok(!f.root.classes.has('motion-enabled'));
});
test('content already on screen is never hidden, including dynamically inserted targets',()=>{
 const f=fixture({targets:0});f.cleanup();const g=fixture({targets:0,fallback:false});const n=g.node(100);g.root.nodes=[n];g.mutate();assert.equal(g.created.length,0);assert.ok(n.classes.has('is-visible'));g.cleanup();
});
test('same-count replacement is discovered while moving an existing portal target does not replay it',()=>{
 const f=fixture({targets:1}),old=f.root.nodes[0];f.enter(old);f.mutate();assert.equal(f.created.length,2);
 const fresh=f.node();f.root.nodes=[fresh];f.mutate();assert.equal(f.created.length,4);assert.ok(f.created.slice(0,2).every(a=>a.cancelled));assert.ok(!fresh.classes.has('is-visible'));f.cleanup();
});
test('reduced motion cancels pending and playing effects and leaves all groups visible',()=>{
 const f=fixture();f.enter(f.root.nodes[0]);f.reduce(true);assert.ok(f.created.every(a=>a.cancelled));assert.ok(f.root.nodes.every(n=>n.classes.has('is-visible')));f.reduce(false);assert.equal(f.created.length,4);f.cleanup();
 const reduced=fixture({reduced:true});assert.equal(reduced.created.length,0);assert.ok(reduced.root.nodes.every(n=>n.classes.has('is-visible')));reduced.cleanup();
});
test('unmarked sections use one whole-section reveal and unsupported browsers keep content visible',()=>{
 const f=fixture({targets:0});assert.equal(f.created.length,2);assert.ok(f.observers[0].nodes.has(f.root));f.enter(f.root);f.cleanup();
 const root={ownerDocument:{defaultView:{}}};assert.doesNotThrow(()=>mountSectionMotion(root)());
 const n=fixture({targets:0,fallback:false});const node=n.node();node.animate=undefined;n.root.nodes=[node];n.mutate();assert.equal(n.created.length,0);assert.ok(node.classes.has('is-visible'));n.cleanup();
});
test('the existing class-based useMotion path does not introduce Web Animations',()=>{
 const f=fixture({animate:false,fallback:false});assert.equal(f.created.length,0);assert.equal(f.observers[0].options.threshold,.08);f.enter(f.root.nodes[0]);assert.ok(f.root.nodes[0].classes.has('is-visible'));f.cleanup();
});

test('unmarked column layouts reveal independent columns without changing their markup or replaying portals',()=>{
 const f=fixture({targets:0,fallback:false});f.cleanup();const g=fixture({targets:0});
 const a=g.node(),b=g.node(),nested=g.node();nested.parentElement={closest:()=>a};g.root.columns=[a,b,nested];g.mutate();
 assert.equal(g.observers[0].options.threshold,.08);assert.ok(g.observers[0].nodes.has(a));assert.ok(g.observers[0].nodes.has(b));assert.ok(!g.observers[0].nodes.has(nested));assert.ok(!g.observers[0].nodes.has(g.root));
 g.enter(a);assert.ok(a.classes.has('is-visible'));assert.ok(!b.classes.has('is-visible'));
 const count=g.created.length;g.root.columns=[b,a,nested];g.mutate();assert.equal(g.created.length,count);g.cleanup();
});


test('collection layout reveals finish pending section effects without replaying other targets',()=>{
 const f=fixture(),card=f.root.nodes[0],other=f.root.nodes[1];
 f.root.dispatchEvent({type:'site:layout-reveal',target:card});
 assert.ok(card.classes.has('is-visible'));assert.ok(!other.classes.has('is-visible'));
 assert.ok(f.created.slice(0,2).every(a=>a.cancelled));assert.ok(!f.observers[0].nodes.has(card));
 const count=f.created.length;f.mutate();assert.equal(f.created.length,count);
 f.cleanup();assert.equal(f.root.handlers.size,0);
});


test('a revealed group is released even when the browser never delivers animation finish',()=>{
 const f=fixture({targets:1}),n=f.root.nodes[0];
 assert.equal(f.timers.size,0);f.enter(n);assert.equal(f.timers.size,1);
 const deadline=[...f.timers.values()][0];assert.equal(deadline.delay,1250);
 deadline.fn();assert.ok(f.created.every(a=>a.cancelled));assert.equal(f.timers.size,0);
 const count=f.created.length;f.mutate();assert.equal(f.created.length,count);f.cleanup();
});
test('natural completion and cleanup clear pending release deadlines',()=>{
 const f=fixture({targets:1});f.enter(f.root.nodes[0]);
 f.created.forEach(a=>a.onfinish());assert.equal(f.timers.size,0);f.cleanup();
 const g=fixture({targets:1});g.enter(g.root.nodes[0]);g.cleanup();assert.equal(g.timers.size,0);
});
