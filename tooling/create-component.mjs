import fs from 'node:fs';
import path from 'node:path';
import {projectRoot} from './block-paths.mjs';

/** A project component is shared JSX, not a separately registered Gutenberg block. */
export function createComponent(project, slug) {
  const root = projectRoot(project);
  if (!/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(slug ?? '')) {
    throw new Error('Use a lowercase name, for example quote-card.');
  }
  const directory = path.join(root, 'src/components', slug);
  if (fs.existsSync(directory)) throw new Error(`Component ${slug} already exists; nothing was overwritten.`);
  const name = slug.split('-').map(word => word[0].toUpperCase() + word.slice(1)).join('');
  const title = slug.replaceAll('-', ' ').replace(/^./, letter => letter.toUpperCase());
  fs.mkdirSync(path.dirname(directory), {recursive: true});
  fs.mkdirSync(directory);
  try {
    fs.writeFileSync(path.join(directory, 'component.tsx'), `import type {ComponentPropsWithoutRef} from 'react';

export type ${name}Props = ComponentPropsWithoutRef<'p'>;

export default function ${name}({children = '${title}', className = '', ...props}: ${name}Props) {
  return <p {...props} className={\`text-base leading-relaxed \${className}\`}>{children}</p>;
}
`, {flag: 'wx'});
  } catch (error) {
    fs.rmSync(directory, {recursive: true, force: true});
    throw error;
  }
  return {name, directory};
}
