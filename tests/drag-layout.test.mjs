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

test('column gap metadata accepts safe lengths, preserves other areas and resets to the authored default',()=>{
 const {flowColumnGap,flowGapKey,updateFlowColumnGap}=m.exports;
 for(const value of ['0px','24px','1.5rem','.5em','2%'])assert.equal(flowColumnGap(value),value);
 for(const value of [-1,'-2px','calc(2px)','url(x)','2px;color:red',{},'1.2.3rem'])assert.equal(flowColumnGap(value),undefined);
 assert.equal(flowColumnGap(0),'0px');assert.equal(flowGapKey('top','shared'),flowGapKey('bottom','shared'));assert.notEqual(flowGapKey('top'),flowGapKey('bottom'));
 const data={copy:'Keep',ids:[3,1],__drag:{other:{columnGap:'2rem'},body:{keep:true}}};
 const next=updateFlowColumnGap(data,'body','24px');assert.deepEqual(next,{...data,__drag:{...data.__drag,body:{keep:true,columnGap:'24px'}}});
 assert.deepEqual(updateFlowColumnGap(next,'body',''),data);assert.equal(updateFlowColumnGap(next,'body','-1px'),next);
 assert.deepEqual(updateFlowColumnGap(updateFlowColumnGap({copy:'Keep'},'body','0px'),'body',undefined),{copy:'Keep'});
});
