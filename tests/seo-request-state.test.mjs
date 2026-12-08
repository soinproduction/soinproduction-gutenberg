import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';

test('headless reparsing does not inherit a REST rewrite match and leaves ordinary routing untouched', () => {
  const result = JSON.parse(execFileSync('php', ['-r', String.raw`
    namespace SiteTheme;
    define('ABSPATH', '/');
    $filters=[];
    function add_filter($name,$callback,$priority=10,$accepted=1){$GLOBALS['filters'][$name][$priority][]=[$callback,$accepted];}
    function add_action(...$args){add_filter(...$args);}
    function apply_filters($name,$value,...$args){
      $groups=$GLOBALS['filters'][$name]??[];ksort($groups);
      foreach($groups as$callbacks)foreach($callbacks as[$callback,$accepted])$value=$callback(...array_slice([$value,...$args],0,$accepted));
      return $value;
    }
    require 'wordpress/seo.php';
    $request=new class {
      public $route='/rankmath/v1/getHead';
      public function get_route(){return $this->route;}
      public function get_param($name){return 'https://cms.example/?collection-page=2';}
    };
    $wp=(object)['matched_rule'=>'wp-json/(.*)','matched_query'=>'rest_route=/head'];
    apply_filters('do_parse_request',true,$wp);
    $ordinary=clone $wp;
    apply_filters('rest_request_before_callbacks',null,[],$request);
    $skip=apply_filters('do_parse_request',false,$wp);
    $skipped=clone $wp;
    $parse=apply_filters('do_parse_request',true,$wp);
    // WP only defines local rewrite query/matches after a new match. The old rule must be gone.
    $unmatchedTargetCanContinue=$wp->matched_rule==='';
    $headless=clone $wp;
    $wp->matched_rule='new/target';$wp->matched_query='p=42';
    apply_filters('do_parse_request',true,$wp);
    $second=clone $wp;
    apply_filters('rest_request_after_callbacks',null,[],$request);
    $wp->matched_rule='ordinary/page';$wp->matched_query='page_id=12';
    apply_filters('do_parse_request',true,$wp);
    $after=clone $wp;
    $request->route='/other/v1/resource';
    apply_filters('rest_request_before_callbacks',null,[],$request);
    apply_filters('do_parse_request',true,$wp);
    $other=clone $wp;
    echo json_encode(compact('ordinary','skip','skipped','parse','unmatchedTargetCanContinue','headless','second','after','other'));
  `], {encoding:'utf8'}));
  const rest={matched_rule:'wp-json/(.*)',matched_query:'rest_route=/head'};
  assert.deepEqual(result.ordinary,rest);
  assert.equal(result.skip,false);
  assert.deepEqual(result.skipped,rest);
  assert.equal(result.parse,true);
  assert.equal(result.unmatchedTargetCanContinue,true);
  assert.deepEqual(result.headless,{matched_rule:'',matched_query:''});
  assert.deepEqual(result.second,result.headless);
  const ordinary={matched_rule:'ordinary/page',matched_query:'page_id=12'};
  assert.deepEqual(result.after,ordinary);
  assert.deepEqual(result.other,ordinary);
});
