import {nativeControls} from './native-controls.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {buildSync} from 'esbuild';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),React=require('react'),{renderToStaticMarkup:render}=require('react-dom/server'),{parseDocument,DomUtils}=require('htmlparser2');
const oldWp=globalThis.wp;let uploads=[];
globalThis.wp={components:{...nativeControls,Button:({children,label,isDestructive,...p})=>React.createElement('button',p,children)},blockEditor:{MediaUploadCheck:({children})=>children,MediaUpload:p=>{uploads.push(p);return p.render({open(){}});}},data:{useSelect:fn=>fn(()=>({getMedia:()=>null}))}};
const m={exports:{}};
const output=buildSync({stdin:{contents:"export {BackgroundCanvas} from './components/background/editor/canvas';export {MediaSelectAction} from './core/editor/media-select-action';",resolveDir:process.cwd(),loader:'tsx'},bundle:true,write:false,format:'cjs',platform:'node',packages:'external',jsx:'automatic'});
new Function('module','exports','require',output.outputFiles[0].text)(m,m.exports,require);
const {BackgroundCanvas,MediaSelectAction}=m.exports,h=React.createElement;
const all=(html,p)=>DomUtils.findAll(p,parseDocument(html).children),cls=(n,c)=>n.type==='tag'&&(n.attribs.class??'').split(' ').includes(c);
test.after(()=>{globalThis.wp=oldWp;});
test('empty background canvas keeps a compact labeled action without a large frame',()=>{
 for(const type of ['image','video']){
  const html=render(h(BackgroundCanvas,{value:{type},selected:true,className:'block h-custom w-full',onChange(){}}));
  assert.equal(all(html,n=>cls(n,'site-background-empty')).length,0);
  assert.equal(all(html,n=>cls(n,'site-background-tools')).length,1);
  const button=all(html,n=>cls(n,'is-compact'))[0];assert.ok(button);assert.equal(button.attribs['aria-label'],'Select '+type);
  assert.equal(all(html,n=>cls(n,'site-record-add-frame')).length,0);
  assert.doesNotMatch(html,/From Media Library/);
  assert.deepEqual(uploads.at(-1).allowedTypes,[type]);
 }
});
test('selected files retain preview and compact replace/remove controls',()=>{
 for(const type of ['image','video']){
  const html=render(h(BackgroundCanvas,{value:{type,[type]:'/media/file'},selected:true,className:'media-size',onChange(){}}));
  assert.equal(all(html,n=>cls(n,'site-background-empty')).length,0);
  assert.equal(all(html,n=>cls(n,'site-background-tools')).length,1);
  assert.equal(all(html,n=>cls(n,'is-replace')).length,1);
  assert.equal(all(html,n=>cls(n,'site-record-add-frame')).length,0);
  assert.equal(all(html,n=>n.type==='tag'&&n.attribs['aria-label']==='Remove '+type).length,1);
 }
});
test('sidebar selector and deselected canvas retain their existing behavior',()=>{
 const html=render(h(MediaSelectAction,{kind:'video',onClick(){}}));
 assert.equal(all(html,n=>cls(n,'is-framed')).length,0);assert.match(html,/Select video/);assert.doesNotMatch(html,/From Media Library/);
 assert.equal(render(h(BackgroundCanvas,{value:{type:'video'},selected:false,onChange(){}})),'');
});
