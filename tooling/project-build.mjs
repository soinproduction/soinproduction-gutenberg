import {spawnSync} from 'node:child_process';
import {createRequire} from 'node:module';
import path from 'node:path';
import {prepareProject} from './prepare-project.mjs';
import {renderMode} from './dev.mjs';
export function buildProject(root,args=[]){prepareProject(root);const require=createRequire(path.join(root,'package.json'));for(const command of [[path.join(root,'kit/tooling/build-editor.mjs')],renderMode(root)==='wordpress'?[path.join(root,'kit/tooling/build-wordpress.mjs')]:[require.resolve('next/dist/bin/next'),'build',...args]]){const result=spawnSync(process.execPath,command,{cwd:root,stdio:'inherit'});if(result.status!==0)throw new Error('Project build failed');}}
