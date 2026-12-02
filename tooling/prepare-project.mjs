import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {syncSections} from './sync-sections.mjs';
import {syncKit} from './sync-kit.mjs';
import {syncHost} from './sync-host.mjs';
import {syncBlocks} from './sync-blocks.mjs';
import {normalizeSourceImports} from './materialize-source.mjs';
import {connectOnlyMarkup} from './jsx-only.mjs';
export const packageRoot=path.resolve(fileURLToPath(new URL('..',import.meta.url)));
const hasFiles=folder=>fs.readdirSync(folder,{withFileTypes:true}).some(entry=>entry.isDirectory()?hasFiles(path.join(folder,entry.name)):true);

/** Keep watched source files stable; only refresh the source copy when the installed version changes. */
export function prepareProject(project=process.cwd(),{force=false}={}){
 const root=path.resolve(project),destination=path.join(root,'kit'),markerFile=path.join(destination,'.kit-package.json');
 const metadata=JSON.parse(fs.readFileSync(path.join(packageRoot,'package.json'),'utf8'));
 let marker;try{marker=JSON.parse(fs.readFileSync(markerFile,'utf8'));}catch{}
 const required=['jsx-runtime.ts','jsx-dev-runtime.ts','index.tsx','core/fields/render.tsx','editor/seo.ts','tooling/sync-sections.mjs','tooling/sync-kit.mjs','wordpress/bootstrap.php','host/editor/index.tsx'];
 const reusable=!force&&marker?.name===metadata.name&&marker?.version===metadata.version&&required.every(file=>fs.existsSync(path.join(destination,file)));
 if(!reusable&&destination!==packageRoot){
  if(fs.existsSync(destination)&&!marker&&hasFiles(destination))throw new Error('kit/ is authored source. Move it aside before preparing the npm-managed kit copy.');
  fs.mkdirSync(destination,{recursive:true});
  const folders=['components','editor','core','ui','admin-ui','modules','adapters','wordpress','hooks','styles','schema','shared','tooling','host'];
  for(const folder of folders){fs.rmSync(path.join(destination,folder),{recursive:true,force:true});fs.cpSync(path.join(packageRoot,folder),path.join(destination,folder),{recursive:true});}
  for(const file of ['index.tsx','jsx-runtime.ts','jsx-dev-runtime.ts','bootstrap.php'])fs.copyFileSync(path.join(packageRoot,file),path.join(destination,file));
  fs.mkdirSync(path.join(destination,'generated'),{recursive:true});
  for(const file of ["registry.ts", "editor-registry.ts", "sections.ts", "section-styles.json", "theme.json", "public-assets.json", "editor-config.json", "adapters.ts", "editor.ts"])fs.copyFileSync(path.join(packageRoot,'generated',file),path.join(destination,'generated',file));
  fs.writeFileSync(path.join(destination,'package.json'),JSON.stringify({private:true,type:'module',sideEffects:['**/*.css','**/editor/**','**/generated/editor-entry.tsx']}));
  normalizeSourceImports(destination);
  fs.writeFileSync(markerFile,JSON.stringify({name:metadata.name,version:metadata.version},null,2)+'\n');
 }
 connectOnlyMarkup(root);
 syncSections(root);syncKit(root,{directory:destination});syncBlocks(root);syncHost(root);
 return {root,directory:destination,version:metadata.version,refreshed:!reusable};
}
