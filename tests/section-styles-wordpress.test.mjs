import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';

const php=process.env.PHP_BINARY??'php';
test('WordPress enqueues only page, synced block and layout section styles before rendering', {skip:spawnSync(php,['-v']).error?'PHP unavailable':false},()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'kit-section-wp-'));
 try{
  const directory=path.join(root,'build/wordpress/sections');fs.mkdirSync(directory,{recursive:true});
  const manifest={version:1,sections:{}};
  for(const slug of ['page','layout','synced','unused']){manifest.sections['site/'+slug]={file:slug+'-123abc.css'};fs.writeFileSync(path.join(directory,slug+'-123abc.css'),'h2{}');}
  fs.writeFileSync(path.join(root,'build/wordpress/section-styles.json'),JSON.stringify(manifest));
  const fixture=path.join(root,'check.php');
  fs.writeFileSync(fixture,`<?php
namespace { define('ABSPATH', __DIR__); class WP_Post {function __construct(public string $post_content){}}
function get_template_directory(){return __DIR__;}
function get_template_directory_uri(){return 'https://example.test/theme';}
function parse_blocks($value){return json_decode($value,true);}
function get_post($id){return new WP_Post(json_encode([['blockName'=>'site/synced'],['blockName'=>'core/block','attrs'=>['ref'=>$id]]]));}
function wp_enqueue_style($handle,$href,$deps,$version){$GLOBALS['styles'][]=[$handle,$href,$version];}
}
namespace SiteTheme {function wordpress_site(){return ['header'=>[['name'=>'site/layout']], 'footer'=>[['name'=>'site/layout']]];}}
namespace { require ${JSON.stringify(path.resolve('wordpress/rendering/section-styles.php'))};
$wp_query=(object)['posts'=>[new WP_Post(json_encode([['blockName'=>'core/group','innerBlocks'=>[['blockName'=>'site/page'],['blockName'=>'core/block','attrs'=>['ref'=>9]],['blockName'=>'site/page']]]]))]];
\\SiteTheme\\enqueue_section_styles(); echo json_encode($GLOBALS['styles']);}
`);
  const result=spawnSync(php,[fixture],{encoding:'utf8'});assert.equal(result.status,0,result.stderr);
  const styles=JSON.parse(result.stdout);assert.equal(styles.length,3);
  assert.deepEqual(styles.map(row=>row[1].split('/').at(-1)).sort(),['layout-123abc.css','page-123abc.css','synced-123abc.css']);
  assert.ok(styles.every(row=>row[2]===null));
 }finally{fs.rmSync(root,{recursive:true,force:true});}
});
