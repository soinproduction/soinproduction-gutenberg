import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import postcss from 'postcss';
import selectors from 'postcss-selector-parser';
import breakpoints from './breakpoints.cjs';
import remDimensions from './rem-css.cjs';

const hash=value=>createHash('sha256').update(value).digest('hex').slice(0,12);
const write=(file,value)=>{fs.mkdirSync(path.dirname(file),{recursive:true});if(!fs.existsSync(file)||fs.readFileSync(file,'utf8')!==value)fs.writeFileSync(file,value);};
export const isolatedSections=root=>{
 const file=path.join(root,'kit.config.json');
 return fs.existsSync(file)&&JSON.parse(fs.readFileSync(file,'utf8')).sectionStyles==='isolated';
};
const inKeyframes=rule=>{for(let parent=rule.parent;parent;parent=parent.parent)if(parent.type==='atrule'&&/keyframes$/.test(parent.name))return true;return false;};

/** Guard the subject, not its ancestors: html motion states and root selectors keep working. */
export function isolateSectionCss(css,name){
 const tree=postcss.parse(css),root=`[data-site-section=${JSON.stringify(name)}]`;
 const guard=selectors().astSync(`:where(${root}, ${root} *)`).first.first;
 tree.walkRules(rule=>{
  if(inKeyframes(rule))return;
  rule.selector=selectors(list=>list.each(selector=>{
   const nodes=selector.nodes;
   let start=0;nodes.forEach((node,index)=>{if(node.type==='combinator')start=index+1;});
   const pseudo=nodes.slice(start).find(node=>node.type==='pseudo'&&(/^::/.test(node.value)||/^:(before|after|first-line|first-letter)$/.test(node.value)));
   if(pseudo)selector.insertBefore(pseudo,guard.clone());else selector.append(guard.clone());
  })).processSync(rule.selector);
 });
 return tree;
}

function sourceTree(file,project,seen=new Set()){
 if(seen.has(file))throw new Error('Circular section CSS import: '+file);
 const next=new Set(seen).add(file),tree=postcss.parse(fs.readFileSync(file,'utf8'),{from:file});
 tree.walkAtRules('import',rule=>{
  const match=rule.params.match(/^(['"])([^'"]+)\1$/);
  if(!match||/^(?:https?:|\/\/)/.test(match[2]))throw rule.error('Section CSS imports must be quoted local files; put external styles in the shared entry.');
  const target=path.resolve(path.dirname(file),match[2]);
  if(!target.startsWith(project+path.sep))throw rule.error('Section CSS imports cannot escape the project.');
  rule.replaceWith(...sourceTree(target,project,next).nodes);
 });
 return tree;
}

/** Optional build-time CSS assets. Existing consumers keep their global styles by default. */
export function syncSectionStyles(project,folders){
 const directory=path.join(project,'src/sections'),manifest={version:1,sections:{}},themes=[];
 if(!isolatedSections(project)){
  write(path.join(directory,'styles.manifest.generated.json'),JSON.stringify(manifest,null,2)+'\n');
  return null;
 }
 const output=path.join(project,'public/kit/sections'),themeOwners=new Map();
 fs.mkdirSync(output,{recursive:true});
 fs.mkdirSync(path.join(project,'src/site/styles'),{recursive:true});
 for(const folder of folders){
  const file=path.join(directory,folder,'styles.css');if(!fs.existsSync(file))continue;
  const metadata=path.join(directory,folder,'section.json');
  const slug=(fs.existsSync(metadata)?JSON.parse(fs.readFileSync(metadata,'utf8')).slug:null)??folder.replace(/^section-/,'');
  if(!/^[a-z0-9][a-z0-9-]*$/.test(slug))throw new Error('Invalid section CSS slug: '+slug);
  const name='site/'+slug,tree=sourceTree(file,project),keyframes=new Map(),assets=new Set();
  tree.walkAtRules(rule=>{
   if(['apply','utility','font-face','property','source'].includes(rule.name))throw rule.error(`@${rule.name} belongs in shared styles; section CSS contains isolated presentation rules.`);
   if(/keyframes$/.test(rule.name))keyframes.set(rule.params,`section-${slug}-${hash(name)}-${rule.params}`);
  });
  tree.walkAtRules(rule=>{if(/keyframes$/.test(rule.name))rule.params=keyframes.get(rule.params);});
  tree.walkDecls(decl=>{
   if(/^(?:-webkit-)?animation(?:-name)?$/.test(decl.prop)||decl.prop.startsWith('--')){
    for(const [original,renamed] of keyframes){
     const escaped=original.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
     decl.value=decl.value.replace(new RegExp(`(^|[^a-zA-Z0-9_-])${escaped}(?=$|[^a-zA-Z0-9_-])`,'g'),(_,prefix)=>prefix+renamed);
    }
   }
   decl.value=decl.value.replace(/url\(\s*(['"]?)([^'"()]+)\1\s*\)/g,(all,_quote,url)=>{
    if(/^(?:[a-z]+:|\/|#)/i.test(url))return all;
    const [pathname]=url.split(/[?#]/),source=path.resolve(path.dirname(decl.source.input.file),decodeURIComponent(pathname));
    if(!source.startsWith(project+path.sep)||!fs.existsSync(source))throw decl.error('Missing or external local section asset: '+url);
    const bytes=fs.readFileSync(source),extension=path.extname(source).toLowerCase();
    if(!/^\.(?:png|jpe?g|webp|avif|gif|svg|woff2?)$/.test(extension))throw decl.error('Unsupported section asset: '+extension);
    const asset='assets/'+hash(bytes)+extension,target=path.join(output,asset);fs.mkdirSync(path.dirname(target),{recursive:true});
    if(!fs.existsSync(target))fs.writeFileSync(target,bytes);assets.add(asset);
    return `url(${JSON.stringify('./'+asset+url.slice(pathname.length))})`;
   });
  });
  tree.walkAtRules('theme',rule=>{
   const theme=rule.clone();theme.removeAll();
   for(const node of rule.nodes??[])if(node.type==='decl'){
    if(themeOwners.has(node.prop)&&themeOwners.get(node.prop)!==name)throw rule.error('Duplicate section theme token '+node.prop+'; use a section-specific name.');
    themeOwners.set(node.prop,name);theme.append(node.clone());
   }
   if(theme.nodes.length)themes.push(theme.toString());
   rule.replaceWith(...(rule.nodes??[]).filter(node=>node.type==='atrule'));
  });
  const compiled=postcss([breakpoints({configPath:path.join(project,'config/breakpoints.json'),outputPath:path.join(project,'src/site/styles/breakpoints.css')}),remDimensions()]).process(tree,{from:file}).css;
  const scoped=isolateSectionCss(compiled,name);
  scoped.walkComments(comment=>comment.remove());
  if(!scoped.nodes.length)continue;
  const css=scoped.toString(),filename=slug+'-'+hash(css)+'.css';
  write(path.join(output,filename),css+'\n');
  manifest.sections[name]={href:'/kit/sections/'+filename,file:filename,assets:[...assets]};
 }
 write(path.join(directory,'styles.manifest.generated.json'),JSON.stringify(manifest,null,2)+'\n');
 return '/* Generated section animation tokens; presentation loads per rendered section. */\n'+themes.join('\n')+'\n';
}

export function sectionEditorCss(project,output){
 if(!isolatedSections(project))return '';
 const manifest=JSON.parse(fs.readFileSync(path.join(project,'src/sections/styles.manifest.generated.json'),'utf8'));
 publishSectionStyles(project,output);
 return Object.values(manifest.sections).map(asset=>fs.readFileSync(path.join(project,'public/kit/sections',asset.file),'utf8').replaceAll('url("./assets/','url("./sections/assets/')).join('\n');
}
export function publishSectionStyles(project,output){
 if(!isolatedSections(project))return;
 const manifest=JSON.parse(fs.readFileSync(path.join(project,'src/sections/styles.manifest.generated.json'),'utf8'));
 fs.mkdirSync(path.join(output,'sections'),{recursive:true});
 for(const asset of Object.values(manifest.sections))for(const file of [asset.file,...asset.assets]){
  const target=path.join(output,'sections',file);fs.mkdirSync(path.dirname(target),{recursive:true});
  fs.copyFileSync(path.join(project,'public/kit/sections',file),target);
 }
 write(path.join(output,'section-styles.json'),JSON.stringify(manifest,null,2)+'\n');
}
