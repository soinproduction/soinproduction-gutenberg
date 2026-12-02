import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import path from 'node:path';

test('configured administration locale covers admin/login/editor requests and preserves the public locale',()=>{
 const file=path.resolve('wordpress/admin/locale.php');
 const php=`namespace {define('ABSPATH','/');function add_filter($name,$callback){$GLOBALS['filter']=$callback;}function is_admin(){return $GLOBALS['admin']??false;}} namespace SiteTheme {function kit_config(){return $GLOBALS['config'];}} namespace {require ${JSON.stringify(file)};$results=[];foreach([[false,'index.php',[],['adminUi'=>['locale'=>'en_US']]],[true,'edit.php',[],['adminUi'=>['locale'=>'en_US']]],[false,'wp-login.php',[],['adminUi'=>['locale'=>'en_US']]],[false,'index.php',['_locale'=>'user'],['adminUi'=>['locale'=>'en_US']]],[true,'edit.php',[],[]],[true,'edit.php',[],['adminUi'=>['locale'=>false]]]] as [$admin,$pagenow,$query,$config]){$GLOBALS['admin']=$admin;$GLOBALS['pagenow']=$pagenow;$GLOBALS['config']=$config;$_GET=$query;$results[]=($GLOBALS['filter'])('de_DE');}echo json_encode($results);}`;
 assert.deepEqual(JSON.parse(execFileSync('php',['-r',php],{encoding:'utf8'})),['de_DE','en_US','en_US','en_US','de_DE','de_DE']);
});
