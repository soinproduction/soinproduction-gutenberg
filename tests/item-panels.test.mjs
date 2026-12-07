import {nativeControls} from './native-controls.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {buildSync} from 'esbuild';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),React=require('react'),h=React.createElement,{renderToStaticMarkup:render}=require('react-dom/server');
const oldWp=globalThis.wp;let inputs=[],panels=[],next;
globalThis.wp={components:{...nativeControls,Button:({children,role,...props})=>h('button',{role,'aria-checked':props['aria-checked']},children),PanelBody:p=>{panels.push(p);return h(p.title==='Heading settings'?'div':'section',{'data-panel':p.title},p.children);},TextControl:p=>{inputs.push(p);return h('input',{'aria-label':p.label,value:p.value??'',readOnly:true});},ComboboxControl:()=>null,Dropdown:()=>null},blockEditor:{MediaUpload:()=>null,MediaUploadCheck:()=>null,useBlockProps:p=>p,InspectorControls:({children})=>children,RichText:p=>{inputs.push(p);return h(p.tagName,{'data-placeholder':p.placeholder,dangerouslySetInnerHTML:{__html:p.value??''}});}}};
const output=buildSync({stdin:{contents:"export {List} from './components/list';export {Heading} from './components/heading';export {Text} from './components/text';export {Link} from './components/link';export {collectFields} from './schema';export {SchemaEditor} from './core/fields/editor';export {HeadingSettingsControl} from './components/heading/editor';",resolveDir:process.cwd(),loader:'tsx'},bundle:true,write:false,platform:'node',format:'cjs',packages:'external',jsx:'automatic'});
const m={exports:{}};new Function('module','exports','require',output.outputFiles[0].text)(m,m.exports,require);
const {List,Heading,Text,Link,collectFields,SchemaEditor,HeadingSettingsControl}=m.exports;
const Media=Object.assign(()=>null,{field:()=>({type:'custom',settings:true,control:'test-media',label:'Picture'})});
const row=h('article',null,h(Media,{name:'picture'}),h(Heading,{name:'title',label:'Title',level:3,textStyle:'h4'}),h(Text,{name:'description',label:'Description'}),h(Link,{name:'action',label:'Link'}));
const Component=()=>h(List,{name:'cards',label:'Cards'},row);
const fields=collectFields(h(List,{name:'cards',label:'Cards'},row));
const data={cards:[{picture:{url:'/first.svg'},title:'First',description:'First body',action:{text:'See how',url:'/first/',keep:true},__headings:{title:{tag:'h5'}},keep:'first'}, {picture:{url:'/second.svg'},title:'Second',description:'Second body',action:{text:'Next',url:'/second/'},keep:'second'}]};
function editor(testRow=row){inputs=[];panels=[];next=undefined;return render(h(SchemaEditor,{schema:collectFields(h(List,{name:'cards',label:'Cards'},testRow)),data,site:{},Component:()=>h(List,{name:'cards',label:'Cards'},testRow),onChange:v=>next=v,extensions:{'heading-settings':HeadingSettingsControl,'test-media':({controls,value,setValue})=>controls?h('button',{'data-media':value.url,onClick:()=>setValue({url:'/new.svg'})},'Picture'):null}}));}
test.after(()=>globalThis.wp=oldWp);
test('grouped List inspector includes picture, heading, description and link in markup order',()=>{
 const html=editor();
 for(const item of ['Item 1','Item 2']){const start=html.indexOf(`data-panel="${item}"`),end=html.indexOf('</section>',start),panel=html.slice(start,end);assert.ok(start>=0);let last=-1;for(const name of ['picture','title','description','action']){const index=panel.indexOf(`data-field-name="${name}"`);assert.ok(index>last,`${item}: ${name}`);last=index;}}
 assert.deepEqual(panels.filter(p=>p.title!=='Heading settings').map(p=>p.title),['Item 1','Item 2']);assert.equal((html.match(/site-item-heading-settings/g)??[]).length,2);
 assert.match(html,/<option value="h5" selected="">H5/);
});
test('sidebar rich text edits update just their row and retain media, link and heading choices',()=>{
 editor();const title=inputs.find(p=>p.tagName==='div'&&p.value==='Second');assert.ok(title);title.onChange('Updated title');assert.deepEqual(next.cards,{cards:[data.cards[0],{...data.cards[1],title:'Updated title'}]}.cards);
 editor();inputs.find(p=>p.tagName==='div'&&p.value==='First body').onChange('Updated body');assert.deepEqual(next.cards,{cards:[{...data.cards[0],description:'Updated body'},data.cards[1]]}.cards);
});
test('row link edits preserve caption, media, heading metadata and sibling rows',()=>{
 editor();inputs.find(p=>p.label==='URL'&&p.value==='/first/').onChange('/updated/');assert.deepEqual(next.cards,{cards:[{...data.cards[0],action:{...data.cards[0].action,url:'/updated/',modalId:0,linkId:0}},data.cards[1]]}.cards);
});

test('order rearranges sidebar controls while retaining canvas markup and row data',()=>{
 const priorities={picture:40,title:30,description:-20,action:-10};
 const orderedRow=React.cloneElement(row,{},React.Children.map(row.props.children,child=>React.cloneElement(child,{order:priorities[child.props.name]})));
 const html=editor(orderedRow),start=html.indexOf('data-panel="Item 1"'),end=html.indexOf('</section>',start),panel=html.slice(start,end);
 assert.deepEqual([...panel.matchAll(/data-field-name="([^"]+)"/g)].map(m=>m[1]),['description','action','title','picture']);
 const article=html.slice(html.indexOf('<article>'),html.indexOf('</article>'));
 assert.ok(article.indexOf('First</h5>')<article.indexOf('First body'));
 assert.ok(article.indexOf('First body')<article.indexOf('See how'));
 assert.equal(next,undefined);
 inputs.find(p=>p.label==='URL'&&p.value==='/first/').onChange('/ordered/');
 assert.deepEqual(next.cards[0],{...data.cards[0],action:{...data.cards[0].action,url:'/ordered/',modalId:0,linkId:0}});
 assert.deepEqual(next.cards[1],data.cards[1]);
});
