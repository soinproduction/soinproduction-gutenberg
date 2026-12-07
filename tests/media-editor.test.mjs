import {nativeControls} from './native-controls.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {buildSync} from 'esbuild';
const require=createRequire(import.meta.url),React=require('react'),h=React.createElement,{renderToStaticMarkup:render}=require('react-dom/server');
const oldWp=globalThis.wp;let uploads=[],changed;
const files={7:{id:7,source_url:'https://assets.example.test/video.webm',mime_type:'video/webm',site_video_defaults:{controls:true,poster_id:8}},8:{id:8,source_url:'https://assets.example.test/poster.jpg',mime_type:'image/jpeg'},9:{id:9,url:'https://assets.example.test/image.jpg',mime:'image/jpeg'}};
globalThis.wp={data:{useSelect:fn=>fn(()=>({getMedia:id=>files[id]??null})),dispatch:()=>({invalidateResolution(){}})},components:{...nativeControls,Button:({children,label,icon,isDestructive,variant,...p})=>h('button',p,icon,children),TextControl:({label,value})=>h('label',null,label,h('input',{value:value??'',readOnly:true})),ToggleControl:({label,checked})=>h('label',null,h('input',{type:'checkbox',checked,readOnly:true}),label)},blockEditor:{MediaUploadCheck:({children})=>children,MediaUpload:p=>{uploads.push(p);return p.render({open(){}});}}};
const output=buildSync({stdin:{contents:"export {MediaEditor} from './core/media/universal/editor';export {editorMediaIds,editorMediaValue,editorMediaDefaultPosterIds} from './core/media/universal/editor-value';",resolveDir:process.cwd(),loader:'tsx'},bundle:true,write:false,format:'cjs',platform:'node',packages:'external',jsx:'automatic'});const m={exports:{}};new Function('module','exports','require',output.outputFiles[0].text)(m,m.exports,require);const{MediaEditor,editorMediaIds,editorMediaValue,editorMediaDefaultPosterIds}=m.exports;
test.after(()=>globalThis.wp=oldWp);
test('attachment-only editor values resolve media and inherited posters without mutating stored data',()=>{
 const value={kind:'sp-media',attachment_id:7,source:'library',display:'popup',inherit_playback:true,inherit_poster:true,keep:'unchanged'};const before=structuredClone(value),resolved=editorMediaValue(value,files);
 assert.equal(resolved.url,files[7].source_url);assert.equal(resolved.media_type,'video');assert.equal(resolved.library_defaults.poster_url,files[8].source_url);assert.equal(resolved.display,'popup');assert.equal(resolved.keep,'unchanged');assert.deepEqual(value,before);assert.deepEqual(editorMediaDefaultPosterIds(files),[8]);
});
test('responsive media references and external sources preserve their IDs, custom poster and player preferences',()=>{
 const value={kind:'sp-media',desktop:{source:'library',attachment_id:7,poster_id:8,inherit_poster:false,controls:false},mobile:{source:'vimeo',attachment_id:999,url:'https://vimeo.com/123456789',poster_id:9,display:'popup',muted:true}};
 assert.deepEqual(editorMediaIds(value),[7,8,9]);const resolved=editorMediaValue(value,files);assert.equal(resolved.desktop.controls,false);assert.equal(resolved.desktop.poster_url,files[8].source_url);assert.equal(resolved.mobile.url,value.mobile.url);assert.equal(resolved.mobile.poster_url,files[9].url);assert.equal(resolved.mobile.muted,true);
});
test('empty panel uses the shared labeled action without duplicate headings or a disabled delete button',()=>{
 uploads=[];const html=render(h(MediaEditor,{label:'Media field',onChange:v=>changed=v}));assert.match(html,/aria-label="Media field"/);assert.doesNotMatch(html,/sp-media-control-heading|From Media Library|Remove media/);assert.match(html,/aria-label="Select media"/);assert.match(html,/>Source</);assert.match(html,/>Open</);assert.deepEqual(uploads[0].allowedTypes,['image','video']);
});
test('reopening a file stored only by ID keeps the sidebar preview and the inert canvas cover visible',()=>{
 uploads=[];const value={kind:'sp-media',attachment_id:7,poster_id:8,inherit_poster:false,inherit_playback:false,controls:false,loop:true};const html=render(h(MediaEditor,{value,onChange:v=>changed=v}));assert.match(html,/src="https:\/\/assets.example.test\/video.webm"/);assert.match(html,/Replace media/);assert.match(html,/Remove media/);
 const preview=render(h(MediaEditor,{value,previewOnly:true,className:'existing-layout',onChange(){}}));assert.match(preview,/src="https:\/\/assets.example.test\/poster.jpg"/);assert.match(preview,/sp-media-editor-preview/);assert.match(preview,/existing-layout/);assert.doesNotMatch(preview,/sp-media-control|<video|<iframe/);
 uploads[0].onSelect({id:7,url:files[7].source_url,type:'video',mime:'video/webm'});assert.equal(changed.controls,false);assert.equal(changed.loop,true);assert.equal(changed.inherit_playback,false);assert.equal(changed.poster_id,8);
});
