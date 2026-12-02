import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {syncTheme} from './sync-theme.mjs';
import {syncPublicAssets} from './sync-public-assets.mjs';
const require=createRequire(import.meta.url),bp=require('./breakpoints.cjs'),config=require('./theme-config.cjs');
export function syncHost(root){const out=path.join(root,'kit/generated');fs.mkdirSync(out,{recursive:true});syncPublicAssets(root);syncTheme(root);fs.writeFileSync(path.join(out,'breakpoints.css'),bp.css(bp.load(config.themeFile(root)))+'\n');}
