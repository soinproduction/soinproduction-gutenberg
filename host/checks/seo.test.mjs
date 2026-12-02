import test from 'node:test';
import assert from 'node:assert/strict';
import {parseRankMathHead,publicSeoUrl,seoQueryString} from 'soinproduction-gutenberg/host/seo/parse';
const cms='https://cms.test',site='https://public.test';
test('Rank Math owns absolute titles, descriptions, robots and canonical',()=>{
 const {metadata}=parseRankMathHead('<title>SEO &amp; title</title><meta name="description" content="Saved description"><meta name="robots" content="index, follow, max-image-preview:large"><link rel="canonical" href="https://cms.test/services/photo">',cms,site);
 assert.deepEqual(metadata.title,{absolute:'SEO & title'});assert.equal(metadata.description,'Saved description');assert.equal(metadata.alternates.canonical,'https://public.test/services/photo');assert.deepEqual(metadata.robots,{index:true,follow:true,'max-image-preview':'large'});
});
test('noindex does not invent canonical or schema suppressed by Rank Math',()=>{
 const {metadata,schemas}=parseRankMathHead('<meta name="robots" content="noindex, nofollow">',cms,site);
 assert.deepEqual(metadata.robots,{index:false,follow:false});assert.equal(metadata.alternates.canonical,undefined);assert.deepEqual(schemas,[]);
});
test('external canonical and media stay intact; site/schema URLs use public origin',()=>{
 assert.equal(publicSeoUrl('https://other.test/preferred',cms,site),'https://other.test/preferred');assert.equal(publicSeoUrl('https://cms.test/wp-content/uploads/a.webp',cms,site),'https://cms.test/wp-content/uploads/a.webp');assert.equal(publicSeoUrl('//cms.test/main-sitemap.xsl',cms,site),'https://public.test/main-sitemap.xsl');assert.equal(publicSeoUrl('Organization',cms,site),'Organization');
 const {schemas}=parseRankMathHead('<script type="application/ld+json">{"@type":"Organization","url":"https://cms.test/","logo":{"url":"https://cms.test/wp-content/uploads/logo.svg"}}</script>',cms,site);
 assert.equal(schemas[0]['@type'],'Organization');assert.equal(schemas[0].url,'https://public.test/');assert.equal(schemas[0].logo.url,'https://cms.test/wp-content/uploads/logo.svg');
});
test('Open Graph images, Twitter values and additional plugin tags are preserved',()=>{
 const {metadata,extras}=parseRankMathHead('<meta property="og:title" content="Social"><meta property="og:url" content="https://cms.test/page"><meta property="og:image" content="https://cms.test/wp-content/a.webp"><meta property="og:image:width" content="1200"><meta property="og:updated_time" content="2026-10-28"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:label1" content="Reading time">',cms,site);
 assert.equal(metadata.openGraph.title,'Social');assert.equal(metadata.openGraph.url,'https://public.test/page');assert.equal(metadata.openGraph.images[0].width,1200);assert.equal(metadata.twitter.card,'summary_large_image');assert.deepEqual(metadata.other['twitter:label1'],['Reading time']);assert.deepEqual(extras,[{property:'og:updated_time',content:'2026-10-28'}]);
});
test('malformed schema is ignored without injecting arbitrary head markup',()=>{
 const {schemas,metadata}=parseRankMathHead('<script>alert(1)</script><script type="application/ld+json">broken</script><title>Valid title</title>',cms,site);assert.deepEqual(schemas,[]);assert.deepEqual(metadata.title,{absolute:'Valid title'});
});

test('SEO query transport is deterministic, preserves repeated values and cannot change the target path',()=>{
 const query={tag:['a,b','c'],page:'2',unused:undefined,search:'a & b'};
 const encoded=seoQueryString(query),params=new URLSearchParams(encoded);
 assert.deepEqual(params.getAll('tag'),['a,b','c']);assert.equal(params.get('search'),'a & b');assert.equal(params.get('page'),'2');assert(!params.has('unused'));
 assert.equal(encoded,seoQueryString({search:'a & b',page:'2',tag:['a,b','c']}));assert.equal(seoQueryString(),'');
 const target=new URL('/journal','https://cms.test');target.search=seoQueryString({next:'https://other.test/path'});assert.equal(target.origin,'https://cms.test');assert.equal(target.pathname,'/journal');
});
