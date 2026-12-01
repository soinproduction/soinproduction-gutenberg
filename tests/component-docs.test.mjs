import test from 'node:test';import assert from 'node:assert/strict';import{execFileSync}from'node:child_process';
import{jsxProps}from'../docs/props.js';import{entries,propRows,examples}from'../docs/catalog.js';
test('reference matches all public component signatures and documents every accepted prop',()=>{
 execFileSync(process.execPath,['tooling/build-doc-props.mjs','--check'],{stdio:'pipe'});
 assert.deepEqual([...entries.map(e=>e[1])].sort(),Object.keys(jsxProps).sort());
 for(const name of Object.keys(jsxProps)){
  const rows=propRows(name),props=[...new Set(jsxProps[name].flat().map(p=>p[0]))];
  assert.deepEqual(rows.map(r=>r[0]).sort(),props.sort(),name);
  assert.ok(rows.some(r=>r[0]==='order'),`${name}: order`);
  for(const row of rows)assert.ok(row[3]&&row[3]!=='—',`${name}.${row[0]}: description`);
  assert.ok(examples[name],`${name}: example`);
 }
});
