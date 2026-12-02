import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import postcss from 'postcss';
import tailwind from '@tailwindcss/postcss';
import config from '../tooling/theme-config.cjs';
import bp from '../tooling/breakpoints.cjs';
import {syncTheme} from '../tooling/sync-theme.mjs';
import {renderMode} from '../tooling/dev.mjs';

function fixture(run){
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'kit-one-theme-')),frontend=path.join(root,'frontend');
 fs.mkdirSync(path.join(frontend,'kit/generated'),{recursive:true});
 const theme={version:3,settings:{color:{palette:[{slug:'brand',color:'#123456'}]},typography:{fontSizes:[{slug:'hero',size:'7.2rem'}]},custom:{color:{foreground:'#111'},leading:{hero:1.08}}},kit:{render:'wordpress',rootFontSize:10,language:'uk',modules:['icons'],responsive:{breakpoints:{phone:480,wide:1024},layoutIgnore:[],media:{columns:'wide'},tokens:{wide:{leading:{hero:1}}}}}};
 const file=path.join(root,'theme.json'),write=()=>fs.writeFileSync(file,JSON.stringify(theme));write();
 try{return run({root,frontend,theme,file,write});}finally{fs.rmSync(root,{recursive:true,force:true});}
}
test('one theme drives Node and PHP configuration without modifying it',()=>fixture(({root,frontend,theme,file})=>{
 const before=fs.readFileSync(file,'utf8');
 assert.deepEqual(config.readTheme(frontend),theme);assert.deepEqual(config.readTheme(root),theme);
 assert.equal(renderMode(frontend),'wordpress');assert.deepEqual(bp.load(file),theme.kit.responsive);
 const php=`define('ABSPATH','/');function get_theme_file_path($name){return ${JSON.stringify(root)}.'/'.$name;}require ${JSON.stringify(path.resolve('wordpress/breakpoints.php'))};echo json_encode([SiteTheme\\kit_config(),SiteTheme\\breakpoints()]);`;
 const [phpConfig,phpBreakpoints]=JSON.parse(execFileSync('php',['-r',php],{encoding:'utf8'}));
 assert.deepEqual(phpConfig,theme.kit);assert.deepEqual(phpBreakpoints,theme.kit.responsive.breakpoints);
 syncTheme(frontend);assert.equal(fs.readFileSync(file,'utf8'),before);
 assert.match(fs.readFileSync(path.join(frontend,'kit/generated/theme.css'),'utf8'),/width >= 64rem/);
}));
test('the initial Tailwind theme calibrates defaults and shares semantic presets',async()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'kit-theme-css-')),frontend=path.join(root,'frontend');
 fs.mkdirSync(frontend);const file=path.join(root,'theme.json');
 try{
  for(const [rootFontSize,spacing] of [[10,'0.4rem'],[16,'0.25rem']]){
   fs.writeFileSync(file,JSON.stringify({kit:{rootFontSize},settings:{typography:{fontSizes:[{slug:'hero',size:'7.2rem'}]},custom:{color:{brand:'#123456'}}}}));
   syncTheme(frontend);
   const initial=fs.readFileSync(path.join(frontend,'kit/generated/tailwind-theme.css'),'utf8');
   assert.match(initial,new RegExp('--spacing: '+spacing.replace('.','\\.')));
   assert.match(initial,/--breakpoint-sm: 40rem/); // Media rem always follows browser defaults.
   assert.match(initial,/--text-hero:\s*var\(--wp--preset--font-size--hero\)/);
   const css=`@layer theme, utilities; @import ${JSON.stringify(path.join(frontend,'kit/generated/tailwind-theme.css'))} layer(theme); @import "tailwindcss/utilities.css" source(none); @source inline("p-4 text-hero bg-brand");`;
   const result=await postcss([tailwind()]).process(css,{from:path.resolve('theme-test.css')});
   assert.match(result.css,/padding:/);assert.match(result.css,/--wp--preset--font-size--hero/);assert.match(result.css,/--wp--custom--color--brand/);
  }
 }finally{fs.rmSync(root,{recursive:true,force:true});}
});
test('local font loaders derive solely from WordPress fontFace declarations',()=>fixture(({frontend,theme,write})=>{
 fs.mkdirSync(path.join(frontend,'public/assets/fonts'),{recursive:true});fs.writeFileSync(path.join(frontend,'public/assets/fonts/body.woff2'),'fixture');
 theme.settings.typography.fontFamilies=[{slug:'body',fontFamily:'Body',fontFace:[{fontFamily:'Body',fontWeight:'100 900',src:['file:./build/assets/fonts/body.woff2']}]}];
 theme.kit.tailwind={fonts:{sans:'body'}};write();syncTheme(frontend);
 const source=fs.readFileSync(path.join(frontend,'kit/generated/fonts.ts'),'utf8');
 assert.match(source,/next\/font\/local/);assert.match(source,/\.\.\/\.\.\/public\/assets\/fonts\/body.woff2/);assert.match(source,/100 900/);
 theme.settings.typography.fontFamilies[0].fontFace[0].src=['https://example.com/font.woff2'];write();assert.throws(()=>syncTheme(frontend),/local/);
}));
test('invalid theme settings fail before producing runtime assets',()=>fixture(({frontend,theme,write})=>{
 for(const patch of [{rootFontSize:0},{render:'other'},{modules:'icons'}]){
  const old={...theme.kit};Object.assign(theme.kit,patch);write();assert.throws(()=>config.readTheme(frontend),/theme.json/);theme.kit=old;
 }
 theme.kit.responsive.tokens={missing:{leading:{hero:1}}};write();assert.throws(()=>syncTheme(frontend),/Unknown responsive/);
}));


test('the neutral starter local font declarations refer to shipped assets',()=>{
 const root=path.resolve('starter/templates'),theme=JSON.parse(fs.readFileSync(path.join(root,'theme.json'),'utf8'));
 for(const font of theme.settings.typography.fontFamilies) for(const face of font.fontFace){
  assert.ok(font.fontFamily.includes(face.fontFamily));
  for(const src of face.src) assert.ok(fs.existsSync(path.join(root,'frontend/public',src.slice('file:./build/'.length))),src);
 }
});
