import fs from 'node:fs';
import path from 'node:path';

/** Publish the metadata slug used by section(), retaining folder URLs as compatibility aliases. */
export function publishSectionPreviews(root, output) {
 const directory=path.join(root,'src/sections');if(!fs.existsSync(directory))return [];
 const published=[];
 for(const entry of fs.readdirSync(directory,{withFileTypes:true})){
  if(!entry.isDirectory()||!entry.name.startsWith('section-'))continue;
  const folder=path.join(directory,entry.name),metaFile=path.join(folder,'section.json');
  const meta=fs.existsSync(metaFile)?JSON.parse(fs.readFileSync(metaFile,'utf8')):{};
  const slug=meta.slug??entry.name;
  if(!/^[a-z0-9][a-z0-9-]*$/.test(slug))throw new Error('Invalid section preview slug: '+slug);
  for(const extension of ['webp','png','jpg','jpeg','svg']){
   const source=path.join(folder,'preview.'+extension);if(!fs.existsSync(source))continue;
   const target=path.join(output,'previews/sections');fs.mkdirSync(target,{recursive:true});
   for(const name of new Set([slug,entry.name])){
    const file=path.join(target,name+'.'+extension);fs.copyFileSync(source,file);published.push(file);
   }
  }
 }
 return published;
}
