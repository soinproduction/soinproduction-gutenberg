import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {prepareProject} from './prepare-project.mjs';
const packageRoot=fileURLToPath(new URL('..',import.meta.url));
export function checkProject(root,kind='unit'){
 prepareProject(root);
 const folder=path.join(packageRoot,'host/checks');
 const files=kind==='unit'?fs.readdirSync(folder).filter(f=>f.endsWith('.test.mjs')).map(f=>path.join(folder,f)):[path.join(folder,kind==='routes'?'routes.integration.mjs':'cms.integration.mjs')];
 if(kind==='unit'&&fs.existsSync(path.join(root,'tests')))for(const f of fs.readdirSync(path.join(root,'tests')))if(f.endsWith('.test.mjs'))files.push(path.join(root,'tests',f));
 const args=[...(kind==='cms'?['--env-file-if-exists=.env.local']:[]),...(kind==='unit'?['--test']:[]),...files];
 const result=spawnSync(process.execPath,args,{cwd:root,stdio:'inherit'});if(result.status!==0)throw new Error('Project checks failed');
}
