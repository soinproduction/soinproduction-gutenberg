import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';

function php(code) {
  return JSON.parse(execFileSync('php', ['-r', "namespace SiteTheme; define('ABSPATH', '/'); " + code], {encoding: 'utf8'}));
}

test('the base site API works without project functions, collections or optional modules', () => {
  const {data, queries, options} = php(`
    const SITE_PART_POST_TYPE = 'site_part';
    $actions=[]; $routes=[]; $queries=[]; $options=[];
    function add_action($hook,$callback,...$args){$GLOBALS['actions'][$hook][]=$callback;}
    function add_filter(...$args){}
    function register_rest_route($namespace,$path,$route){$GLOBALS['routes'][$path]=$route;}
    function published($type){$GLOBALS['queries'][]=$type;return $type==='page'?[(object)['ID'=>7,'post_title'=>'Home','post_password'=>'']]:[];}
    function get_bloginfo($name){return $name;}
    function has_site_icon(){return true;}
    function get_site_icon_url($size){return '/icon-'.$size.'.png';}
    function archive_pages(){return [];}
    function modal_record($post){return [];}
    function get_option($key,$default=null){$GLOBALS['options'][]=$key;return $key==='page_on_front'?7:$default;}
    function public_path($path){return $path;}
    function get_permalink($post){return '/page/';}
    function apply_filters($hook,$data){$data['resources']=[['id'=>42]];$data['settings']=['label'=>'Configured'];return $data;}
    require 'wordpress/api/content.php';
    foreach($actions['rest_api_init'] as $callback)$callback();
    $data=($routes['/site']['callback'])();
    echo json_encode(compact('data','queries','options'));
  `);
  assert.deepEqual(queries, ['site_part', 'site_modal', 'page']);
  assert.deepEqual(options.sort(), ['page_on_front', 'site_media_map']);
  assert.deepEqual(data.resources, [{id:42}]);
  assert.deepEqual(data.settings, {label:'Configured'});
  assert.equal(data.meta.icons.icon[0].sizes, '32x32');
  for (const key of ['services','faqs','reviews','posts','tariffs','forms','icons','bookingModalId','notFound'])
    assert.equal(Object.hasOwn(data,key),false,key);
});

test('collection records require an explicit block and preserve arbitrary saved fields', () => {
  const {records,required} = php(`
    function published($type){return [
      (object)['ID'=>10,'post_title'=>'Resource','post_name'=>'resource','post_password'=>'','post_content'=>'','post_type'=>'resource','post_excerpt'=>''],
      (object)['ID'=>11,'post_title'=>'Private','post_name'=>'private','post_password'=>'secret','post_content'=>'','post_type'=>'resource','post_excerpt'=>'']
    ];}
    function blocks($content){return [
      ['name'=>'site/other-card','attrs'=>['data'=>['description'=>'Wrong block']]],
      ['name'=>'site/resource-data','attrs'=>['data'=>['description'=>'Saved text','image'=>['url'=>'/image.jpg','alt'=>'Cover']]]]
    ];}
    function is_post_type_viewable($type){return false;}
    function get_post_meta(...$args){return [];}
    function get_object_taxonomies(...$args){return [];}
    require 'wordpress/post-types/collections.php';
    $records=collection_records('resource','site/resource-data');
    $required=(new \\ReflectionFunction(__NAMESPACE__.'\\collection_records'))->getNumberOfRequiredParameters();
    echo json_encode(compact('records','required'));
  `);
  assert.equal(required,2);
  assert.equal(records.length,1);
  assert.equal(records[0].description,'Saved text');
  assert.equal(records[0].image,'/image.jpg');
  assert.equal(records[0].alt,'Cover');
  assert.equal(records[0].extraBlocks[0].name,'site/other-card');
  assert.equal(Object.hasOwn(records[0],'author'),false);
  assert.equal(Object.hasOwn(records[0],'question'),false);
});

test('the editor connects configured post types and actual blocks without project block names', () => {
  const result = php(`
    const SITE_PART_POST_TYPE='site_part'; $filters=[];
    function add_action(...$args){}
    function add_filter($hook,$callback,...$args){$GLOBALS['filters'][$hook]=$callback;}
    function kit_config(){return ['postTypes'=>['resource']];}
    function apply_filters($hook,$data){return ['resource','location'];}
    function component_modules(){return [['name'=>'site/resource-card']];}
    function section_modules(){return [];}
    require 'wordpress/editor.php';
    $context=(object)['post'=>(object)['post_type'=>'resource']];
    $allowed=($filters['allowed_block_types_all'])(true,$context);
    $other=($filters['allowed_block_types_all'])(false,(object)['post'=>(object)['post_type'=>'external']]);
    echo json_encode(['types'=>editor_post_types(),'allowed'=>$allowed,'other'=>$other]);
  `);
  assert.deepEqual(result.types,['page','post','site_part','site_modal','resource','location']);
  assert.deepEqual(result.allowed.filter(name=>name.startsWith('site/')),['site/resource-card']);
  assert.equal(result.other,false);
});

test('browser payload preserves explicitly exported project arrays without guessing collection dependencies', () => {
  const result = php(`
    function add_action(...$args){}
    function add_filter(...$args){}
    function wordpress_site(){return ['resources'=>[['id'=>1]],'customList'=>[['id'=>2]],'icons'=>[['value'=>'used'],['value'=>'unused']],'settings'=>['icon'=>'used']];}
    function get_posts($args){return [];}
    function is_404(){return false;}
    function wp_json_encode($value){return json_encode($value);}
    require 'wordpress/rendering/performance.php';
    echo json_encode(wordpress_browser_site());
  `);
  assert.deepEqual(result.resources,[{id:1}]);
  assert.deepEqual(result.customList,[{id:2}]);
  assert.deepEqual(result.icons,[{value:'used'}]);
});
