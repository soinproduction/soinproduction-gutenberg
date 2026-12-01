import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {syncSections} from './sync-sections.mjs';
import {projectRoot, listBlocks} from './block-paths.mjs';
// A neutral starter image, replaced by the section's own preview when authored.
const preview = Buffer.from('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', 'base64');
export function createSection(project, name, {build = true} = {}) {
 const root = projectRoot(project);
 if (!/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(name ?? '')) throw new Error('Use a lowercase name, for example article-list.');
 const slug = name.replace(/^section-/, ''), folder = 'section-' + slug;
 if (!slug) throw new Error('A section needs a name after section-.');
 const directory = path.join(root, 'src/sections', folder);
 const sectionBase = path.join(root, 'src/sections');
 const collisions = fs.existsSync(sectionBase) ? fs.readdirSync(sectionBase, {withFileTypes:true}).filter(e=>e.isDirectory()).some(e=>{
  const file=path.join(sectionBase,e.name,'section.json');
  return fs.existsSync(file) && JSON.parse(fs.readFileSync(file,'utf8')).slug === slug;
 }) : false;
 if (fs.existsSync(directory) || collisions || listBlocks(root).some(b=>{
  const file=path.join(b.directory,'register.php');
  return fs.existsSync(file) && new RegExp("['\"]name['\"]\\s*=>\\s*['\"]site/"+slug+"['\"]").test(fs.readFileSync(file,'utf8'));
 })) throw new Error(`Section site/${slug} already exists; nothing was overwritten.`);
 const title = slug.replace(/-/g, ' ').replace(/^./, c=>c.toUpperCase());
 const generated = ['src/sections/index.generated.ts','src/sections/styles.generated.css','src/blocks/registry.ts','src/blocks/editor-registry.ts','src/blocks/styles.generated.css','kit/generated/blocks.php'];
 const previous = new Map(generated.map(file=>[path.join(root,file),fs.existsSync(path.join(root,file))?fs.readFileSync(path.join(root,file)):null]));
 fs.mkdirSync(directory, {recursive:true});
 try {
  fs.writeFileSync(path.join(directory,'section.json'), JSON.stringify({slug,title,icon:'layout',preview:true},null,2)+'\n');
  fs.writeFileSync(path.join(directory,'section.tsx'), `import {Section, Heading, Text, section} from '@kit';
import meta from './section.json';

export default section(meta, () => (
  <Section className="mx-auto max-w-7xl px-gutter py-section-standard">
    <Heading name="heading" label="Title" className="text-section-title" />
    <Text name="description" label="Description" className="mt-preset-20" />
  </Section>
));
`);
  fs.writeFileSync(path.join(directory,'styles.css'), '/* Tailwind classes belong in section.tsx. Reserve CSS for motion or unsupported details. */\n');
  fs.writeFileSync(path.join(directory,'preview.webp'), preview);
  syncSections(root);
  if (build) execFileSync(process.execPath,[path.join(root,'kit/tooling/build-editor.mjs')],{cwd:root,stdio:'inherit'});
 } catch (error) {
  fs.rmSync(directory,{recursive:true,force:true});
  for (const [file, content] of previous) {if(content===null)fs.rmSync(file,{force:true});else {fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,content);}}
  throw error;
 }
 return {directory, name:'site/'+slug};
}
if(process.argv[1] && path.resolve(process.argv[1])===fileURLToPath(import.meta.url)) console.log(createSection(process.cwd(),process.argv[2]).directory);
