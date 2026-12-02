import {writeTheme, mergeTheme, themePath} from './theme-fixture.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import {execFileSync} from 'node:child_process';
test('public CLI generates every module type in a project without theme-specific tools',()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'kit-generators-'));
 const cli=path.resolve('tooling/cli.mjs');
 try{
 fs.mkdirSync(path.join(root,'config'));writeTheme(path.join(root,'theme.json'), JSON.stringify({layoutIgnore:[],breakpoints:{mobile:576,tablet:1024},media:{mobile:'mobile',desktop:'tablet',columns:'tablet'}}), 'responsive');
 fs.writeFileSync(path.join(root,'package.json'),'{}');
 writeTheme(path.join(root,'theme.json'), JSON.stringify({modules:[]}), 'kit');
 fs.writeFileSync(path.join(root,'tsconfig.json'),JSON.stringify({compilerOptions:{baseUrl:'.',paths:{'@kit':['kit/index.tsx'],'@kit/*':['kit/*']}}}));
 fs.symlinkSync(path.resolve('node_modules'),path.join(root,'node_modules'),'dir');
 const run=(...args)=>execFileSync(process.execPath,[cli,...args,'--project',root],{encoding:'utf8'});
 for(const kind of ['layout']){
 run('create',kind,'test-'+kind,'--no-build');
 const group={component:'elements',section:'sections',layout:'layout'}[kind];
 assert.ok(fs.existsSync(path.join(root,'src/blocks',group,'test-'+kind,'component.tsx')));
 }
 for(const [command,name] of [['create','article-list'],['new','section-declarative'],['create:section','alias-section'],['new:section','alias-new']]){
 const args=command.includes(':')?[command,name,'--no-build']:[command,'section',name,'--no-build'];run(...args);
 const slug=name.replace(/^section-/,''),folder=path.join(root,'src/sections','section-'+slug);
 assert.deepEqual(fs.readdirSync(folder).sort(),['preview.webp','section.json','section.tsx','styles.css']);
 const meta=JSON.parse(fs.readFileSync(path.join(folder,'section.json')));assert.equal(meta.slug,slug);assert.equal(meta.preview,true);
 const image=fs.readFileSync(path.join(folder,'preview.webp'));assert.equal(image.toString('ascii',0,4),'RIFF');assert.equal(image.toString('ascii',8,12),'WEBP');
 assert.match(fs.readFileSync(path.join(folder,'section.tsx'),'utf8'),/<Section motion className="mx-auto max-w-7xl px-gutter py-section-standard"/);
 assert.doesNotMatch(fs.readFileSync(path.join(folder,'section.tsx'),'utf8'),/<(?:Drag|Cols|div)\b/);
 assert.match(fs.readFileSync(path.join(root,'kit/generated/sections.ts'),'utf8'),new RegExp('section-'+slug+'/section'));
 assert.throws(()=>run('create','section',slug,'--no-build'));
 assert.throws(()=>run('create','component',slug,'--schema','--no-build'));
 run('create','component',slug,'--no-build');
 assert.ok(fs.existsSync(path.join(root,'src/components',slug,'component.tsx')));
 }
 run('create','section','legacy','--schema','--no-build');assert.ok(fs.existsSync(path.join(root,'src/blocks/sections/legacy/schema.ts')));

 run('create','component','legacy-card','--schema','--no-build');
 run('render','legacy-card','--no-build');
 assert.throws(()=>run('create','component','legacy-card','--schema','--no-build'));
 assert.ok(fs.existsSync(path.join(root,'kit/adapters/next/runtime.php')));
 }finally{fs.rmSync(root,{recursive:true,force:true});}
});

test('CPT CLI connects a collection to WordPress, the card registry and Records', async () => {
  const theme = fs.mkdtempSync(path.join(os.tmpdir(), 'kit-post-types-'));
  const root = path.join(theme, 'frontend');
  const cli = path.resolve('tooling/cli.mjs');
  try {
    fs.mkdirSync(path.join(theme, 'inc'), {recursive: true});
    fs.mkdirSync(root);
    writeTheme(path.join(root, 'theme.json'), '{}', 'kit');
    fs.writeFileSync(path.join(theme, 'inc/bootstrap.php'), "<?php\nrequire_once __DIR__ . '/existing.php';\n");
    fs.writeFileSync(path.join(theme, 'inc/existing.php'), '<?php');
    const run = (...args) => execFileSync(process.execPath, [cli, ...args, '--project', theme], {encoding: 'utf8'});
    run('create', 'post-type', 'case_study', '--collection', '--block', 'site/study-card',
      '--label', "Client's case study", '--plural-label', 'Case studies', '--taxonomies=category,post_tag');
    const card = path.join(root, 'src/blocks/elements/study-card');
    for (const file of ['schema.ts', 'editor.tsx', 'component.tsx', 'register.php']) {
      assert.ok(fs.existsSync(path.join(card, file)));
    }
    assert.match(fs.readFileSync(path.join(root, 'kit/generated/editor-registry.ts'), 'utf8'), /study-card\/editor/);
    assert.match(fs.readFileSync(path.join(root, 'kit/generated/blocks.php'), 'utf8'), /study-card\/register.php/);
    assert.deepEqual(JSON.parse(fs.readFileSync(themePath(path.join(root, 'theme.json')), 'utf8')).kit.postTypes, ['case_study']);

    // Exercise the real PHP loader and export using a fixture record, without a WordPress database.
    const fixture = path.join(theme, 'fixture.php');
    fs.writeFileSync(fixture, `<?php
namespace SiteTheme;
define('ABSPATH', __DIR__);
function add_action($hook, $callback, $priority = 10) { if ($priority === 9) $callback(); }
function add_filter($hook, $callback) { if ($hook === 'site_public_data') $GLOBALS['export'] = $callback; }
function register_post_type($type, $args) { $GLOBALS['registration'] = [$type, $args]; }
function published($type) { return [(object)['ID'=>42,'post_content'=>'card','post_title'=>'Test card','post_name'=>'test-card','post_password'=>'','post_type'=>'case_study','post_excerpt'=>'']]; }
function blocks($content) { return [['name'=>'site/study-card','attrs'=>['data'=>['description'=>'Saved text','image'=>['url'=>'/card.jpg','alt'=>'Cover']]]]]; }
function is_post_type_viewable($type) { return false; }
function get_post_meta(...$args) { return []; }
function get_object_taxonomies(...$args) { return []; }
require ${JSON.stringify(path.resolve('wordpress/post-types/collections.php'))};
require __DIR__ . '/inc/bootstrap.php';
echo json_encode([$GLOBALS['registration'], ($GLOBALS['export'])([])]);
`);
    const [[type, registration], site] = JSON.parse(execFileSync('php', [fixture], {encoding: 'utf8'}));
    assert.equal(type, 'case_study');
    assert.equal(registration.public, false);
    assert.equal(registration.labels.singular_name, "Client's case study");
    assert.deepEqual(registration.taxonomies, ['category', 'post_tag']);
    assert.deepEqual(registration.template, [['site/study-card', []]]);
    const {transformSync} = await import('esbuild');
    const source = fs.readFileSync('core/fields/records.ts', 'utf8');
    const compiled = transformSync(source, {loader: 'ts', format: 'esm'}).code;
    const {relationshipRecords} = await import('data:text/javascript,' + encodeURIComponent(compiled));
    const selection = fs.readFileSync('core/relationships/selection.ts', 'utf8');
    const selectionJs = transformSync(selection, {loader: 'ts', format: 'esm'}).code;
    const {selectedRecords} = await import('data:text/javascript,' + encodeURIComponent(selectionJs));
    const options = relationshipRecords({postType: 'case_study'}, site);
    const [record] = selectedRecords([42], options);
    assert.equal(record.description, 'Saved text');
    assert.equal(record.image, '/card.jpg');
    assert.equal(record.alt, 'Cover');

    run('create:post-type', 'project', '--public', '--archive', '--rewrite=work');
    const project = fs.readFileSync(path.join(theme, 'inc/post-types/project.php'), 'utf8');
    assert.match(project, /'has_archive' => true/);
    assert.match(project, /'slug' => 'work'/);
  } finally {
    fs.rmSync(theme, {recursive: true, force: true});
  }
});

test('creation commands given a theme path write only into its frontend workspace',()=>{
 const theme=fs.mkdtempSync(path.join(os.tmpdir(),'kit-create-root-')),root=path.join(theme,'frontend'),cli=path.resolve('tooling/cli.mjs');
 try{
 fs.mkdirSync(path.join(root,'config'),{recursive:true});writeTheme(path.join(root,'theme.json'), JSON.stringify({layoutIgnore:[],breakpoints:{mobile:576,tablet:1024},media:{mobile:'mobile',desktop:'tablet',columns:'tablet'}}), 'responsive');
 fs.writeFileSync(path.join(root,'package.json'),'{}');writeTheme(path.join(root,'theme.json'), JSON.stringify({modules:[]}), 'kit');fs.writeFileSync(path.join(root,'tsconfig.json'),JSON.stringify({compilerOptions:{baseUrl:'.',paths:{'@kit':['kit/index.tsx'],'@kit/*':['kit/*']}}}));
 fs.symlinkSync(path.resolve('node_modules'),path.join(root,'node_modules'),'dir');
 for(const [kind,name] of [['section','example'],['component','card'],['layout','frame']])execFileSync(process.execPath,[cli,'create',kind,name,'--no-build','--project',theme],{cwd:theme,stdio:'pipe'});
 assert.ok(fs.existsSync(path.join(root,'src/sections/section-example/section.tsx')));
 assert.ok(fs.existsSync(path.join(root,'src/components/card/component.tsx')));
 assert.ok(fs.existsSync(path.join(root,'src/blocks/layout/frame/component.tsx')));
 assert.equal(fs.existsSync(path.join(theme,'src')),false);assert.equal(fs.existsSync(path.join(theme,'kit')),false);
 assert.throws(()=>execFileSync(process.execPath,[cli,'create','section','../outside','--no-build','--project',theme],{stdio:'pipe'}));
 }finally{fs.rmSync(theme,{recursive:true,force:true});}
});


test('component aliases create only reusable JSX without preparing Kit or mutating existing blocks',async()=>{
 const theme=fs.mkdtempSync(path.join(os.tmpdir(),'kit-jsx-component-')),root=path.join(theme,'frontend');
 const cli=path.resolve('tooling/cli.mjs');
 try {
  fs.mkdirSync(root);writeTheme(path.join(root,'theme.json'), '{}', 'kit');
  const legacy=path.join(root,'src/blocks/elements/kept/schema.ts');
  fs.mkdirSync(path.dirname(legacy),{recursive:true});fs.writeFileSync(legacy,'// existing authored schema');
  const registry=path.join(root,'src/blocks/registry.ts');fs.writeFileSync(registry,'// existing generated registry');
  for(const [route,slug] of [['create','quote-card'],['new','status-label'],['create:component','alias-card'],['new:component','alias-label']]){
   const args=route.includes(':')?[route,slug]:[route,'component',slug];
   execFileSync(process.execPath,[cli,...args,'--project',theme],{cwd:theme,stdio:'pipe'});
   const folder=path.join(root,'src/components',slug);
   assert.deepEqual(fs.readdirSync(folder),['component.tsx']);
   const source=fs.readFileSync(path.join(folder,'component.tsx'),'utf8');
   assert.doesNotMatch(source,/use client|@kit|schema|register|<div|<section/);
   assert.match(source,/text-base leading-relaxed/);
  }
  assert.equal(fs.existsSync(path.join(root,'kit')),false);
  assert.equal(fs.existsSync(path.join(theme,'src')),false);
  assert.equal(fs.readFileSync(legacy,'utf8'),'// existing authored schema');
  assert.equal(fs.readFileSync(registry,'utf8'),'// existing generated registry');
  const component=path.join(root,'src/components/quote-card/component.tsx'),before=fs.readFileSync(component,'utf8');
  for(const slug of ['quote-card','../escape','BadName','bad_name']){
   assert.throws(()=>execFileSync(process.execPath,[cli,'create:component',slug,'--project',theme],{stdio:'pipe'}));
  }
  assert.equal(fs.readFileSync(component,'utf8'),before);
  const {buildSync}=await import('esbuild'),{createRequire}=await import('node:module');
  const require=createRequire(import.meta.url),module={exports:{}};
  const code=buildSync({entryPoints:[component],bundle:true,write:false,platform:'node',format:'cjs',jsx:'automatic',packages:'external'}).outputFiles[0].text;
  new Function('module','exports','require',code)(module,module.exports,require);
  const {createElement}=require('react'),{renderToStaticMarkup}=require('react-dom/server');
  const html=renderToStaticMarkup(createElement(module.exports.default,{'data-check':'shared',className:'font-semibold'},'Authored content'));
  assert.equal(html,'<p data-check="shared" class="text-base leading-relaxed font-semibold">Authored content</p>');
 } finally {fs.rmSync(theme,{recursive:true,force:true});}
});
