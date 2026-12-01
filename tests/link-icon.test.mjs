import test from 'node:test';
import assert from 'node:assert/strict';
import {buildSync} from 'esbuild';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),module={exports:{}};
const out=buildSync({stdin:{contents:"export {FieldScope,Relationship,RecordLink} from './core/fields/render';export {ContentContext} from './core/content/context';",resolveDir:process.cwd(),loader:'tsx'},bundle:true,write:false,format:'cjs',platform:'node',packages:'external',jsx:'automatic'});
new Function('module','exports','require',out.outputFiles[0].text)(module,module.exports,require);
const {FieldScope,Relationship,RecordLink,ContentContext}=module.exports;
const {createElement:h}=require('react'),{renderToStaticMarkup}=require('react-dom/server');
test('record links use the configured catalogue SVG instead of a text arrow',()=>{
 const icons=[{value:'arrow',label:'Arrow',set:'Example',svg:'<svg viewBox="0 0 24 24"><path d="m9 5 7 7-7 7"/></svg>'}];
 const html=renderToStaticMarkup(h(ContentContext.Provider,{value:{site:{icons}}},h(FieldScope,{schema:[{name:'cards',type:'relationship',postType:'post'}],value:{cards:[1]},site:{posts:[{id:1,title:'Example',url:'/example/'}]}},h(Relationship,{name:'cards'},h(RecordLink,{icon:'arrow'},'View example')))));
 assert.match(html,/site-button-icon-after/);assert.match(html,/--site-button-icon/);assert.match(html,/href="\/example\/"/);assert.ok(!html.includes('›'));
});
