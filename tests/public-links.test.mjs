import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {buildSync} from 'esbuild';
import {createRequire} from 'node:module';

test('CMS resolves only used record links and removes URLs for unpublished, protected or internal targets',()=>{
  const code=String.raw`namespace SiteTheme;define('ABSPATH','/');$queries=[];
    function get_post($id){$GLOBALS['queries'][]=$id;return (object)['ID'=>$id,'post_status'=>$id===22?'draft':'publish','post_password'=>$id===21?'secret':'','post_type'=>$id===23?'internal':'resource'];}
    function is_post_type_viewable($type){return $type!=='internal';}
    function get_permalink($post){return '/changed/'.$post->ID;}
    function public_path($url){return $url;}
    require 'wordpress/record-context.php';
    $input=['nested'=>array_map(fn($id)=>['text'=>'Action','linkId'=>$id,'url'=>'/stale'],[20,21,22,23]),'unrelated'=>['id'=>999]];
    $output=hydrate_record_links($input);echo json_encode(compact('output','queries'));
  `;
  const {output,queries}=JSON.parse(execFileSync('php',['-r',code],{encoding:'utf8'}));
  assert.deepEqual(output.nested.map(link=>link.url),['/changed/20','','','']);
  assert.deepEqual(output.nested.map(link=>link.linkId),[20,21,22,23]);
  assert.deepEqual(output.unrelated,{id:999});
  assert.deepEqual(queries,[20,21,22,23]);
});
test('frontend actions use the CMS-resolved URL without requiring an editor catalogue',()=>{
  const require=createRequire(import.meta.url),module={exports:{}};
  const code=buildSync({stdin:{contents:"export {actionUrl} from './core/fields/render';",resolveDir:process.cwd()},bundle:true,write:false,format:'cjs',platform:'node',packages:'external'}).outputFiles[0].text;
  new Function('module','exports','require',code)(module,module.exports,require);
  assert.equal(module.exports.actionUrl({linkId:20,url:'/changed/20'},{}),'/changed/20');
  assert.equal(module.exports.actionUrl({linkId:21,url:''},{}),'');
  assert.equal(module.exports.actionUrl({linkId:20,url:'/old'},{resources:[{id:20,url:'/current'}]}),'/current');
});
