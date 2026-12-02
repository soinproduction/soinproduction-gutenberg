import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import postcss from 'postcss';
import themeConfig from './theme-config.cjs';
const require = createRequire(import.meta.url);
const literal = value => Array.isArray(value) ? '['+value.map(literal).join(',')+']' : value !== null && typeof value === 'object' ? '{'+Object.entries(value).filter(([,item])=>item!==undefined).map(([key,item])=>key+':'+literal(item)).join(',')+'}' : JSON.stringify(value);
const kebab = value => value.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
/** One theme supplies WordPress presets, CSS variables, Tailwind and local Next fonts. */
export function syncTheme(root = process.cwd()) {
  const {settings = {}, kit = {}} = themeConfig.readTheme(root);
  const variables = new Map(), bindings = new Map(), rules = [];
  const write = (name, contents) => {
    const file = path.join(root, 'kit/generated', name);
    fs.mkdirSync(path.dirname(file), {recursive:true});
    if (!fs.existsSync(file) || fs.readFileSync(file,'utf8') !== contents) fs.writeFileSync(file, contents);
  };
  for (const [kind, presets, property, namespace, cssProperties] of [
    ['color', settings.color?.palette ?? [], 'color', 'color', ['color','background-color','border-color']],
    ['font-family', settings.typography?.fontFamilies ?? [], 'fontFamily', 'font', ['font-family']],
    ['font-size', settings.typography?.fontSizes ?? [], 'size', 'text', ['font-size']],
    ['spacing', settings.spacing?.spacingSizes ?? [], 'size', 'spacing-preset', []],
  ]) for (const preset of presets) {
    const name = `--wp--preset--${kind}--${preset.slug}`;
    variables.set(name, preset[property]);
    bindings.set(`--${namespace}-${preset.slug}`, `var(${name})`);
    for (const prop of cssProperties) rules.push(`.has-${preset.slug}-${prop} { ${prop}: var(${name}) !important; }`);
  }
  function custom(group, prefix, keys = []) {
    for (const [key, value] of Object.entries(group)) {
      if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(key)) throw new Error(`Use kebab-case theme token names: ${key}`);
      const name = `${prefix}--${kebab(key)}`, names = [...keys,key];
      if (value !== null && typeof value === 'object' && !Array.isArray(value)) custom(value,name,names);
      else if (typeof value === 'string' || typeof value === 'number') {
        variables.set(name,value);
        if (['color','radius','spacing','tracking','shadow','blur','background-image','container'].includes(names[0])) bindings.set('--'+names.join('-'),`var(${name})`);
        if (names[0] === 'leading') {
          bindings.set('--leading-'+names.slice(1).join('-'),`var(${name})`);
          if ((settings.typography?.fontSizes ?? []).some(preset=>preset.slug===names.slice(1).join('-'))) bindings.set('--text-'+names.slice(1).join('-')+'--line-height',`var(${name})`);
        }
      }
    }
  }
  custom(settings.custom ?? {}, '--wp--custom');
  for (const [alias, slug] of Object.entries(kit.tailwind?.fonts ?? {})) {
    if (!/^[a-z][a-z0-9-]*$/.test(alias) || !(settings.typography?.fontFamilies ?? []).some(font=>font.slug===slug)) throw new Error('Unknown theme font alias: '+alias);
    bindings.set('--font-'+alias,`var(--wp--preset--font-family--${slug})`);
  }
  if (settings.custom?.radius?.default !== undefined) bindings.set('--radius','var(--wp--custom--radius--default)');
  if (settings.custom?.layout?.['spacing-step']) bindings.set('--spacing','var(--wp--custom--layout--spacing-step)');
  if (settings.custom?.layout?.container) bindings.set('--container-7xl','var(--wp--custom--layout--container)');
  const rootFontSize = kit.rootFontSize ?? 10;
  const initial = postcss.parse(fs.readFileSync(require.resolve('tailwindcss/theme.css'),'utf8'));
  // Configure the initial upstream theme; never maintain a second table of Tailwind defaults.
  initial.walkDecls(decl => {
    if (bindings.has(decl.prop)) { decl.remove(); return; }
    if (!decl.prop.startsWith('--breakpoint-')) decl.value = decl.value.replace(/(-?(?:\d*\.)?\d+)rem\b/g, (_,value)=>`${Number((Number(value)*16/rootFontSize).toFixed(8))}rem`);
  });
  const configured = postcss.atRule({name:'theme',params:'inline'});
  for (const [prop,value] of bindings) configured.append({prop,value});
  initial.append(configured);
  write('tailwind-theme.css','/* Generated initial Tailwind theme from theme.json. */\n'+initial.toString()+'\n');
  const declarations = [...variables].map(([name,value])=>`  ${name}: ${value};`).join('\n');
  const responsiveRules=[];
  for (const [breakpoint,groups] of Object.entries(kit.responsive?.tokens ?? {})) {
    const threshold=kit.responsive.breakpoints[breakpoint];
    if (!Number.isFinite(threshold)) throw new Error('Unknown responsive token breakpoint: '+breakpoint);
    const declarations=[];
    const flatten=(group,prefix)=>Object.entries(group).forEach(([key,value])=>{
      if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(key)) throw new Error('Invalid responsive token: '+key);
      if (value !== null && typeof value==='object') flatten(value,prefix+'--'+key);
      else declarations.push(prefix+'--'+key+': '+value+';');
    });
    flatten(groups,'--wp--custom');
    responsiveRules.push(`@media (width >= ${threshold/16}rem) { :root { ${declarations.join(' ')} } }`);
  }
  write('theme.css',`/* Generated from theme.json. Do not edit. */\n:root {\n${declarations}\n}\n@layer base { html { font-size: ${rootFontSize/16*100}%; } }\n${rules.join('\n')}\n${responsiveRules.join('\n')}\n`);
  const fonts = [];
  for (const font of settings.typography?.fontFamilies ?? []) for (const face of font.fontFace ?? []) {
    const sources = (face.src ?? []).filter(src=>typeof src==='string');
    if (!sources.length || sources.some(src=>!src.startsWith('file:./build/'))) throw new Error('theme.json fontFace.src must use local file:./build/ paths');
    const src = sources.map(value=>{
      const file = path.resolve(root,'public',value.slice('file:./build/'.length));
      if (!file.startsWith(path.resolve(root,'public')+path.sep) || !fs.existsSync(file)) throw new Error('Missing or unsafe local theme font: '+value);
      return {path:path.relative(path.join(root,'kit/generated'),file).split(path.sep).join('/'),weight:face.fontWeight,style:face.fontStyle ?? 'normal'};
    });
    fonts.push({src,display:face.fontDisplay ?? 'swap',variable:'--font-local-'+font.slug,declarations:[{prop:'font-family',value:face.fontFamily}]});
  }
  write('fonts.ts',fonts.length ? "import localFont from 'next/font/local';\n"+fonts.map((config,i)=>`const font${i}=localFont(${literal(config)});`).join('\n')+`\nexport const fontClassName=[${fonts.map((_,i)=>`font${i}.variable`).join(',')}].join(' ');\n` : "export const fontClassName = '';\n");
  write('theme.json', JSON.stringify({fontStylesheet:null,language:kit.language ?? 'en'},null,2)+'\n');
}
