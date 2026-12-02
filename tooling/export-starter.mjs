import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';

const packageRoot=fileURLToPath(new URL('..',import.meta.url));
const read=file=>JSON.parse(fs.readFileSync(file,'utf8'));
const json=(file,value)=>fs.writeFileSync(file,JSON.stringify(value,null,2)+'\n');
const inside=(parent,child)=>child===parent||child.startsWith(parent+path.sep);

/** Export the package-owned neutral starter; never collect files from the running site. */
export function exportStarter(project,destination){
 if(!destination)throw new Error('Pass a new destination directory.');
 const root=path.resolve(project),out=path.resolve(destination);
 if(inside(root,out)||inside(out,root)||inside(packageRoot,out)||inside(out,packageRoot))throw new Error('Export outside the project and Kit package.');
 if(fs.existsSync(out))throw new Error('Destination already exists; nothing was overwritten.');
 const metadata=read(path.join(packageRoot,'package.json'));
 const filename=`${metadata.name}-${metadata.version}.tgz`;
 const scratch=fs.mkdtempSync(path.join(os.tmpdir(),'kit-starter-pack-'));
 try{
  const frontend=fs.existsSync(path.join(root,'frontend/package.json'))?path.join(root,'frontend'):root;
  const local=path.join(frontend,'packages',filename);
  let archive=local;
  if(!fs.existsSync(archive)){
   const packed=execFileSync('npm',['pack','--ignore-scripts','--silent','--pack-destination',scratch],{cwd:packageRoot,encoding:'utf8',env:{...process.env,npm_config_cache:path.join(scratch,'cache'),npm_config_update_notifier:'false'}}).trim().split('\n').at(-1);
   archive=path.join(scratch,packed);
  }
  const templates=path.join(packageRoot,'starter/templates');
  const copyTemplates=(input,output)=>{fs.mkdirSync(output,{recursive:true});for(const entry of fs.readdirSync(input,{withFileTypes:true})){const source=path.join(input,entry.name),target=path.join(output,entry.name==='gitignore.template'?'.gitignore':entry.name);if(entry.isDirectory())copyTemplates(source,target);else fs.copyFileSync(source,target);}};
  copyTemplates(templates,out);
  const packages=path.join(out,'frontend/packages');fs.mkdirSync(packages,{recursive:true});
  fs.copyFileSync(archive,path.join(packages,filename));
  const pkg=read(path.join(out,'frontend/package.json'));
  pkg.dependencies[metadata.name]='file:packages/'+filename;
  json(path.join(out,'frontend/package.json'),pkg);
  const lock=read(path.join(packageRoot,'starter/package-lock.template.json'));
  lock.name=pkg.name;lock.packages['']={name:pkg.name,dependencies:pkg.dependencies,devDependencies:pkg.devDependencies};
  const dependency=lock.packages['node_modules/'+metadata.name];
  Object.assign(dependency,{version:metadata.version,resolved:'file:packages/'+filename,integrity:'sha512-'+createHash('sha512').update(fs.readFileSync(archive)).digest('base64'),dependencies:metadata.dependencies,peerDependencies:metadata.peerDependencies,peerDependenciesMeta:metadata.peerDependenciesMeta});
  json(path.join(out,'frontend/package-lock.json'),lock);
  const hashes={};
  const visit=folder=>{for(const entry of fs.readdirSync(folder,{withFileTypes:true}).sort((a,b)=>a.name.localeCompare(b.name))){const file=path.join(folder,entry.name);if(entry.isDirectory())visit(file);else hashes[path.relative(out,file).split(path.sep).join('/')]=createHash('sha256').update(fs.readFileSync(file)).digest('hex');}};
  visit(out);
  json(path.join(out,'kit.lock.json'),{schemaVersion:1,kit:{name:metadata.name,version:metadata.version},starterMap:'node_modules/'+metadata.name+'/starter/map.json',files:hashes});
  return out;
 }catch(error){fs.rmSync(out,{recursive:true,force:true});throw error;}
 finally{fs.rmSync(scratch,{recursive:true,force:true});}
}
