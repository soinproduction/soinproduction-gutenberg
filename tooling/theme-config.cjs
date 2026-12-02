const fs = require('node:fs');
const path = require('node:path');
/** Accept the theme root or its frontend workspace. There is one project configuration. */
function themeFile(root = process.cwd()) {
  root = path.resolve(root);
  const own = path.join(root, 'theme.json');
  return fs.existsSync(own) ? own : path.resolve(root, '../theme.json');
}
function readTheme(root = process.cwd()) {
  const file = themeFile(root);
  if (!fs.existsSync(file)) return {};
  const theme = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (!theme || typeof theme !== 'object' || Array.isArray(theme)) throw new Error('theme.json must be an object');
  const config = theme.kit ?? {};
  if (!config || typeof config !== 'object' || Array.isArray(config)) throw new Error('theme.json: kit must be an object');
  if (config.render !== undefined && !['next', 'wordpress'].includes(config.render)) throw new Error('theme.json: kit.render must be next or wordpress');
  for (const key of ['modules', 'postTypes']) if (config[key] !== undefined && (!Array.isArray(config[key]) || config[key].some(value => typeof value !== 'string'))) throw new Error('theme.json: kit.' + key + ' must be an array of strings');
  const rootFontSize = config.rootFontSize ?? 10;
  if (!Number.isFinite(rootFontSize) || rootFontSize <= 0 || rootFontSize > 32) throw new Error('theme.json: kit.rootFontSize must be a number between 0 and 32');
  return theme;
}
module.exports = {themeFile, readTheme, kitConfig: root => readTheme(root).kit ?? {}};
