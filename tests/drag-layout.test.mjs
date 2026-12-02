import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {buildSync} from 'esbuild';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),m={exports:{}};
const result=buildSync({entryPoints:['components/drag/layout.ts'],bundle:true,write:false,platform:'node',format:'cjs'});
new Function('module','exports','require',result.outputFiles[0].text)(m,m.exports,require);
const {flowBreakpoint,flowColumnLayout,flowTracks}=m.exports;
const breakpoints={phone:400,compact:600,wide:900,large:1200},names=Object.keys(breakpoints);
test('automatic canvas range uses the same independent boundaries as published CSS',()=>{
 for(const [width,expected] of [[320,'phone'],[399,'phone'],[400,'phone'],[599,'phone'],[600,'compact'],[899,'compact'],[900,'wide'],[1199,'wide'],[1200,'large'],[1800,'large']])assert.equal(flowBreakpoint(width,breakpoints,names),expected);
});
test('saved placements and alignment remain present in the responsive preview',()=>{
 const column={start:2,span:5,responsive:{compact:{start:2,span:2,horizontalAlign:'center'},wide:{start:7,span:4,verticalAlign:'bottom'}}};
 const layout=flowColumnLayout(12,column,{},2,'wide',names,3);
 assert.equal(layout.style['--site-col-default-span'],'5');assert.equal(layout.style['--site-col-compact-span'],'2');assert.equal(layout.style['--site-col-wide-start'],'7');
 assert.ok(layout.classes.includes('site-align-h-compact'));assert.equal(layout.style['--site-align-wide-vertical'],'flex-end');
 assert.equal(flowTracks(12,3,'wide',names,flowBreakpoint(700,breakpoints,names)),3);
 assert.equal(flowTracks(12,3,'wide',names,flowBreakpoint(1000,breakpoints,names)),12);
 const base=flowColumnLayout(12,{...column,responsive:{}},{},2,'wide',names,3);assert.deepEqual(base.classes,['site-col-at-default']);
});
test('published styles include column alignment and full-row narrow fallback for ordinary and portal columns',()=>{
 const css=fs.readFileSync('styles/columns.css','utf8');
 assert.match(fs.readFileSync('host/styles.css','utf8'),/styles\/columns\.css/);
 assert.match(css,/site-sync-column-host > \.site-flow-column/);assert.match(css,/grid-column: 1 \/ -1/);assert.match(css,/gap: var\(--site-flow-gap, 3\.2rem\)/);
 assert.match(css,/data-vertical-align="bottom".*justify-content:flex-end/);assert.match(css,/data-horizontal-align="right".*align-items:flex-end/);
 assert.ok(!css.includes('site-flow-resize'));assert.ok(!css.includes('data-drop-side'));
});
