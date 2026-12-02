import themeConfig from './theme-config.cjs';
import fs from 'node:fs';
import path from 'node:path';

/** One project opt-in; other JSX runtimes and unconfigured consumers stay untouched. */
export function connectOnlyMarkup(root) {
  if (!themeConfig.kitConfig(root).jsxOnly) return;
  const file = path.join(root, 'tsconfig.json');
  const config = JSON.parse(fs.readFileSync(file, 'utf8'));
  const options = config.compilerOptions ??= {};
  const current = options.jsxImportSource;
  if (current && current !== 'react' && current !== '@kit')
    throw new Error(`jsxOnly cannot replace the configured JSX runtime "${current}". Keep it or explicitly connect the Kit runtime.`);
  if (current === '@kit') return;
  options.jsxImportSource = '@kit';
  fs.writeFileSync(file, JSON.stringify(config, null, 2) + '\n');
}
