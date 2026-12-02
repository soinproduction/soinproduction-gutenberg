import fs from 'node:fs';
import path from 'node:path';
export function themePath(file){return path.basename(path.dirname(file))==='frontend'?path.resolve(file,'../../theme.json'):file;}
export function mergeTheme(file,value,kind='kit'){
 file=themePath(file);
 const theme=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):{};
 const config=typeof value==='string'?JSON.parse(value):value;
 return JSON.stringify({...theme,kit:{...theme.kit,...(kind==='responsive'?{responsive:config}:config)}});
}
export function writeTheme(file,value,kind='kit'){fs.writeFileSync(themePath(file),mergeTheme(file,value,kind));}
