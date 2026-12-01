import test from 'node:test';
import assert from 'node:assert/strict';
import {buildSync} from 'esbuild';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),module={exports:{}};
const out=buildSync({entryPoints:['core/ui/disclosure.tsx'],bundle:true,write:false,platform:'node',format:'cjs',packages:'external',jsx:'automatic'});
new Function('module','exports','require',out.outputFiles[0].text)(module,module.exports,require);
const {disclosureItems}=module.exports;
test('nested disclosures retain separate rows through arbitrary field wrappers',()=>{
 const outer={},inner={};
 const row=owner=>({closest:selector=>{assert.ok(['[data-disclosure-mode]','[aria-hidden="true"]'].includes(selector));return selector==='[data-disclosure-mode]'?owner:null;}});
 const tabA=row(outer),tabB=row(outer),serviceA=row(inner),serviceB=row(inner);
 outer.querySelectorAll=()=>[tabA,serviceA,serviceB,tabB];
 inner.querySelectorAll=()=>[serviceA,serviceB];
 assert.deepEqual(disclosureItems(outer),[tabA,tabB]);
 assert.deepEqual(disclosureItems(inner),[serviceA,serviceB]);
});

test('tab navigation excludes the hidden template used by the manual add button',()=>{
 const root={};
 const row=hidden=>({closest:selector=>selector==='[data-disclosure-mode]'?root:(hidden?{}:null)});
 const real=row(false),preview=row(true);root.querySelectorAll=()=>[real,preview];
 assert.deepEqual(disclosureItems(root),[real]);
});
