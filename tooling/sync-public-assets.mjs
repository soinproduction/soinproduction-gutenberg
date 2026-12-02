import fs from 'node:fs';
import path from 'node:path';

/** Public files bypass CMS routing, including extensionless files. */
export function syncPublicAssets(root = process.cwd()) {
  const directory = path.join(root, 'public');
  const files = [];
  const visit = (folder) => {
    if (!fs.existsSync(folder)) return;
    for (const entry of fs.readdirSync(folder, { withFileTypes: true })) {
      const file = path.join(folder, entry.name);
      if (entry.isDirectory()) visit(file);
      else if (entry.isFile() && !['.DS_Store', 'Thumbs.db'].includes(entry.name))
        files.push('/' + path.relative(directory, file).split(path.sep).join('/'));
    }
  };
  visit(directory);
  files.sort();
  const target = path.join(root, 'kit/generated/public-assets.json');
  const content = JSON.stringify({ files }, null, 2) + '\n';
  fs.mkdirSync(path.dirname(target), { recursive: true });
  if (!fs.existsSync(target) || fs.readFileSync(target, 'utf8') !== content)
    fs.writeFileSync(target, content);
}
