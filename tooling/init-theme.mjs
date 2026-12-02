import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {exportStarter} from './export-starter.mjs';
import {prepareProject} from './prepare-project.mjs';

export function initTheme(projectRoot,{force=false}={}){const themeRoot=path.basename(projectRoot)==='frontend'?path.dirname(projectRoot):projectRoot;const frontendRoot=path.join(themeRoot,'frontend');const created=[];const scratch=fs.mkdtempSync(path.join(os.tmpdir(),'kit-init-'));const source=path.join(scratch,'starter');exportStarter(projectRoot,source);try{function visit(folder){for(const item of fs.readdirSync(folder,{withFileTypes:true})){const input=path.join(folder,item.name);if(item.isDirectory()){visit(input);continue;}const name=path.relative(source,input),target=path.join(themeRoot,name);if(fs.existsSync(target)&&!force)continue;fs.mkdirSync(path.dirname(target),{recursive:true});fs.copyFileSync(input,target);created.push(name);}}visit(source);return {themeRoot,frontendRoot,created,prepared:prepareProject(frontendRoot)};}finally{fs.rmSync(scratch,{recursive:true,force:true});}}
