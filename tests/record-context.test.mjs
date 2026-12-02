import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';

test('documents and linked cards carry canonical identity, taxonomies and saved relationships', () => {
  const code=String.raw`namespace SiteTheme;
    define('ABSPATH','/');
    function get_post_meta(...$args){return $GLOBALS['metadata'] ?? ['id'=>999,'related_resources'=>[42]];}
    function get_object_taxonomies(...$args){return ['topic'=>(object)['public'=>true,'show_in_rest'=>true],'hidden'=>(object)['public'=>false,'show_in_rest'=>false]];}
    function wp_get_object_terms($id,$taxonomy,$args){return ['3',7];}
    function is_wp_error($value){return false;}
    function is_post_type_viewable($type){return true;}
    function get_permalink($post){return '/resources/example';}
    function public_path($url){return $url;}
    function archive_pages(){return [];}
    function wp_strip_all_tags($text){return strip_tags($text);}
    function get_the_date(...$args){return '2026-12-01';}
    function parse_blocks(...$args){return [];}
    require 'wordpress/documents.php';
    $post=(object)['ID'=>10,'post_type'=>'resource','post_name'=>'example','post_title'=>'Example','post_excerpt'=>'Text','post_content'=>''];
    $record=record_context($post);$document=document($post);
    $GLOBALS['metadata']='';$empty=record_context($post);
    echo json_encode(compact('record','document','empty'));
  `;
  const {record,document,empty}=JSON.parse(execFileSync('php',['-r',code],{encoding:'utf8'}));
  assert.equal(record.id,10);
  assert.equal(record.type,'resource');
  assert.deepEqual(record.taxonomies,{topic:[3,7]});
  assert.deepEqual(record.related_resources,[42]);
  assert.deepEqual(document.record,record);
  assert.equal(document.id,record.id);
  assert.equal(Object.hasOwn(empty,'0'),false);
});

test('editor catalogue is permission gated, private and absent from the public site response', () => {
  const code=String.raw`namespace SiteTheme;
    define('ABSPATH','/');const SITE_PART_POST_TYPE='site_part';
    class RestResponse {public array $headers=[];function __construct(public $data){} function header($key,$value){$this->headers[$key]=$value;}}
    class_alias(__NAMESPACE__.'\RestResponse','WP_REST_Response');
    $routes=[];$can=false;
    function add_action($hook,$callback,...$args){if($hook==='rest_api_init')$callback();}
    function add_filter(...$args){}
    function register_rest_route($namespace,$path,$args){$GLOBALS['routes'][$path]=$args;}
    function current_user_can($cap){return $GLOBALS['can']&&$cap==='edit_posts';}
    function published(...$args){return [];}
    function modal_record(...$args){return [];}
    function get_bloginfo($key){return $key;}
    function has_site_icon(){return false;}
    function archive_pages(){return [];}
    function get_option($key,$default=null){return $default;}
    function apply_filters($hook,$data){return $hook==='site_editor_data'?['linkRecords'=>[['id'=>10]]]:$data;}
    require 'wordpress/api/content.php';
    $public=public_site_data();$permission=$routes['/editor/site']['permission_callback'];$anonymous=$permission();$can=true;$authorized=$permission();$editor=($routes['/editor/site']['callback'])();
    echo json_encode(['public'=>$public,'anonymous'=>$anonymous,'authorized'=>$authorized,'editor'=>$editor]);
  `;
  const result=JSON.parse(execFileSync('php',['-r',code],{encoding:'utf8'}));
  assert.equal(result.anonymous,false);
  assert.equal(result.authorized,true);
  assert.equal(Object.hasOwn(result.public,'linkRecords'),false);
  assert.deepEqual(result.editor.data.linkRecords,[{id:10}]);
  assert.equal(result.editor.headers['Cache-Control'],'private, no-store');
});
