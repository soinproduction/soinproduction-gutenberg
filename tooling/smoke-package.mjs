const writeTheme=(file,value,kind='kit')=>{const theme=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):{};fs.writeFileSync(file,JSON.stringify({...theme,kit:{...theme.kit,...(kind==='responsive'?{responsive:JSON.parse(value)}:JSON.parse(value))}}));};
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
const temporary=fs.mkdtempSync(path.join(os.tmpdir(),'kit-packed-'));
try{
 const root=process.cwd();
 const archive=execFileSync('npm',['pack','--ignore-scripts','--silent','--pack-destination',temporary],{cwd:root,encoding:'utf8'}).trim().split('\n').at(-1);
 const consumer=path.join(temporary,'consumer');fs.mkdirSync(consumer);
 fs.writeFileSync(path.join(consumer,'package.json'),JSON.stringify({name:'kit-smoke-consumer',version:'1.0.0',private:true,type:'module'}));
 execFileSync('npm',['install',path.join(temporary,archive),'--ignore-scripts','--no-audit','--no-fund'],{cwd:consumer,stdio:'pipe',env:{...process.env,npm_config_userconfig:os.devNull}});
 execFileSync(process.execPath,['--input-type=module','-e',"import {Background,Heading,Drag,SocialLinks} from 'soinproduction-gutenberg'; if([Background,Heading,Drag,SocialLinks].some(value=>typeof value!=='function'))throw new Error('Missing public exports');import {jsx} from 'soinproduction-gutenberg/jsx-runtime';import {renderToStaticMarkup} from 'react-dom/server';if(renderToStaticMarkup(jsx('div',{only:'admin',children:'Shared'}))!=='Shared')throw new Error('Broken public JSX runtime');"],{cwd:consumer,stdio:'pipe'});
 fs.writeFileSync(path.join(consumer,'only-types.tsx'),'<div only="admin"><svg only="front"/></div>;');
 execFileSync(process.execPath,['--input-type=module','-e',"import ts from 'typescript';const program=ts.createProgram(['only-types.tsx'],{jsx:ts.JsxEmit.ReactJSX,jsxImportSource:'soinproduction-gutenberg',module:ts.ModuleKind.ESNext,moduleResolution:ts.ModuleResolutionKind.Bundler,target:ts.ScriptTarget.ES2020,skipLibCheck:true,noEmit:true});const errors=ts.getPreEmitDiagnostics(program);if(errors.length)throw new Error(ts.formatDiagnosticsWithColorAndContext(errors,{getCanonicalFileName:f=>f,getCurrentDirectory:()=>process.cwd(),getNewLine:()=>String.fromCharCode(10)}));"],{cwd:consumer,stdio:'pipe'});
 fs.mkdirSync(path.join(consumer,'config'));fs.mkdirSync(path.join(consumer,'src/sections/section-example'),{recursive:true});
 fs.writeFileSync(path.join(consumer,'tsconfig.json'),JSON.stringify({compilerOptions:{paths:{'@kit':['./kit/index.tsx'],'@kit/*':['./kit/*']}}}));
 writeTheme(path.join(consumer,'theme.json'), JSON.stringify({modules:[]}), 'kit');
 writeTheme(path.join(consumer,'theme.json'), JSON.stringify({breakpoints:{mobile:480,tablet:768},media:{columns:'tablet'},layoutIgnore:[]}), 'responsive');
 fs.writeFileSync(path.join(consumer,'src/sections/section-example/section.json'),JSON.stringify({slug:'section-example',title:'Example'}));
 fs.writeFileSync(path.join(consumer,'src/sections/section-example/section.tsx'),"import {Background,Heading,Section,SocialLinks,section} from '@kit';export default section({slug:'example',title:'Example'},()=> <Section><Background name='background'/><Heading name='heading'/><SocialLinks/></Section>);");
 execFileSync(process.execPath,['node_modules/.bin/soinproduction-kit','prepare'],{cwd:consumer,stdio:'pipe'});
 if(!fs.existsSync(path.join(consumer,'kit/editor/root-sections.ts')))throw new Error('Missing prepared editor integration');
 if(!fs.existsSync(path.join(consumer,'node_modules/soinproduction-gutenberg/dist/editor/seo.js')))throw new Error('Missing compiled editor integration');
 const connections=JSON.parse(fs.readFileSync(path.join(consumer,'kit/generated/connections.json'),'utf8'));
 for (const component of ['background', 'social-links']) {
  if (!connections.components.includes(component)) throw new Error('Installed package did not connect ' + component);
 }
 execFileSync(process.execPath,['--input-type=module','-e',"import {buildSync} from 'esbuild';buildSync({entryPoints:['src/sections/section-example/section.tsx'],bundle:true,write:false,platform:'node',format:'esm',packages:'external',jsx:'automatic',tsconfig:'tsconfig.json'});"],{cwd:consumer,stdio:'pipe'});
 if(!fs.existsSync(path.join(consumer,'node_modules/soinproduction-gutenberg/dist/components/forms/server.php')))throw new Error('Missing packaged server files');
 const starter=path.join(temporary,'starter'),again=path.join(temporary,'starter-again');
 execFileSync(process.execPath,['node_modules/.bin/soinproduction-kit','export',starter],{cwd:consumer,stdio:'pipe'});
 for(const relative of ['.gitignore','frontend/.gitignore','frontend/.env.example','frontend/.htaccess','kit.lock.json'])if(!fs.existsSync(path.join(starter,relative)))throw new Error('Packed export omitted '+relative);
 fs.cpSync(path.join(consumer,'node_modules'),path.join(starter,'frontend/node_modules'),{recursive:true});
 execFileSync(process.execPath,['node_modules/.bin/soinproduction-kit','export',again],{cwd:path.join(starter,'frontend'),stdio:'pipe'});
 if(fs.readFileSync(path.join(starter,'kit.lock.json'),'utf8')!==fs.readFileSync(path.join(again,'kit.lock.json'),'utf8'))throw new Error('Packed starter export is not repeatable');
 console.log('Packed npm installation, public ESM exports, PHP assets and host preparation verified in a clean consumer.');
}catch(error){if(error.stdout)console.error(String(error.stdout));if(error.stderr)console.error(String(error.stderr));throw error;}finally{fs.rmSync(temporary,{recursive:true,force:true});}
