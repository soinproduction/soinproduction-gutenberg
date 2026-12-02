import assert from 'node:assert/strict';
import {buildSync} from 'esbuild';
const origin=process.env.WORDPRESS_URL?.replace(/\/$/,'');
if(!origin)throw new Error('Configure WORDPRESS_URL before running live CMS checks.');
const compiled=buildSync({entryPoints:['kit/host/cms/contract.ts'],bundle:true,write:false,platform:'node',format:'cjs',tsconfig:'tsconfig.json'}).outputFiles[0].text;
const module={exports:{}};new Function('module','exports',compiled)(module,module.exports);
const {parseSite,parsePage}=module.exports;
const request=(route,options={})=>fetch(origin+'/wp-json/site/v1/'+route,{...options,redirect:'error',signal:AbortSignal.timeout(15000)});
let checks=0;
const siteResponse=await request('site');assert.equal(siteResponse.status,200);
const site=parseSite(await siteResponse.json());assert.equal(Object.hasOwn(site,'linkRecords'),false);checks++;
const pageResponse=await request('page?path=');assert.equal(pageResponse.status,200);
const page=parsePage(await pageResponse.json());assert.equal(page.id,page.record.id);assert.equal(page.type,page.record.type);checks++;
for(const method of ['GET','HEAD']){
  const existing=await request('resolve?path=/',{method});assert.equal(existing.status,200);assert.equal(existing.headers.get('x-site-page'),'found');checks++;
  const missing=await request('resolve?path=/__cms_contract_missing_'+Date.now(),{method});assert.equal(missing.status,404);assert.equal(missing.headers.get('x-site-page'),'missing');assert.equal(missing.headers.get('cache-control'),'no-store');checks++;
}
const editor=await request('editor/site');assert.ok([401,403].includes(editor.status),'Anonymous editor catalogue was exposed');checks++;
console.log(JSON.stringify({checks,status:'passed',publicSiteBytes:Number(siteResponse.headers.get('content-length'))||null,recordContext:'id/type/taxonomies present',editor:'anonymous access denied'}));
