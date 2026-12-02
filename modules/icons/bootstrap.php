<?php
namespace SpIcons;
defined('ABSPATH') || exit;
require_once __DIR__.'/library.php';
require_once __DIR__.'/admin.php';
require_once __DIR__.'/inline.php';
add_action('rest_api_init',function(){
    register_rest_route('sp-icons/v1','/library',[
        'methods'=>'GET','permission_callback'=>'__return_true','callback'=>fn()=>catalogue()
    ]);
});

add_filter('site_public_data', function (array $data): array {
    $data['icons'] = catalogue();
    return $data;
});
