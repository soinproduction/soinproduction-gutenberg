import fs from 'node:fs';
import path from 'node:path';
export function cleanProject(root=process.cwd()) {
const runtime=path.join(root,'build/next-server.json');
if(fs.existsSync(runtime)) {
  const {pid}=JSON.parse(fs.readFileSync(runtime,'utf8'));
  if(Number.isInteger(pid)) {
    let active=false;try{process.kill(pid,0);active=true;}catch(error){if(error.code==='EPERM')active=true;}
    if(active)throw new Error('Stop the project dev server before cleaning generated output.');
  }
}
for(const name of ['.next','build','tsconfig.tsbuildinfo','next-env.d.ts'])fs.rmSync(path.join(root,name),{recursive:true,force:true});
fs.rmSync(path.resolve(root,'../build'),{recursive:true,force:true});
console.log('Generated build output removed. npm run connect restores connection files.');

}
