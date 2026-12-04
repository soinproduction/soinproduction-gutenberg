import test from 'node:test';
import assert from 'node:assert/strict';
import {buildSync} from 'esbuild';
import {createRequire} from 'node:module';
const require = createRequire(import.meta.url), module = {exports: {}};
const output = buildSync({stdin: {contents: "export {registerPageCanvas} from './host/editor/page-canvas';", resolveDir: process.cwd(), loader: 'tsx'}, bundle: true, write: false, platform: 'node', format: 'cjs', packages: 'external', jsx: 'automatic'});
new Function('module', 'exports', 'require', output.outputFiles[0].text)(module, module.exports, require);
const {registerPageCanvas} = module.exports;
const {createElement: h} = require('react'), {renderToStaticMarkup: render} = require('react-dom/server');

function fixture(type, title, hasPanel = true) {
  let plugin, control;
  const edits = [], state = {type, title, content: 'Existing blocks'};
  const original = globalThis.wp;
  const wpFixture = {
    plugins: {registerPlugin: (_name, value) => { plugin = value; }},
    data: {
      useSelect: callback => callback(() => ({getCurrentPostType: () => state.type, getEditedPostAttribute: key => state[key]})),
      dispatch: store => { assert.equal(store, 'core/editor'); return {editPost: patch => { edits.push(patch); Object.assign(state, patch); }}; },
    },
    editor: hasPanel ? {PluginPostStatusInfo: props => h('aside', null, props.children)} : {},
    components: {TextControl: props => { control = props; return h('input', {'aria-label': props.label, value: props.value, readOnly: true}); }},
  };
  globalThis.wp = wpFixture;
  try {
    registerPageCanvas(() => null);
    const html = render(h(plugin.render));
    return {html, control, edits, state, change: value => {
      globalThis.wp = wpFixture;
      try { control.onChange(value); } finally { globalThis.wp = original; }
    }};
  } finally { globalThis.wp = original; }
}

test('page title remains accessible in the aside before site preview data loads', () => {
  const result = fixture('page', 'Studio & ideas');
  assert.match(result.html, /<aside>/);
  assert.doesNotMatch(result.html, /<button/);
  assert.match(result.html, /aria-label="Page title"/);
  assert.equal(result.control.value, 'Studio & ideas');
  assert.deepEqual(result.edits, []);
  result.change('Updated page name');
  assert.deepEqual(result.edits, [{title: 'Updated page name'}]);
  assert.equal(result.state.content, 'Existing blocks');
});
test('page title relocation does not add a duplicate control to other post types', () => {
  assert.equal(fixture('post', 'Article').html, '');
});
test('older editor builds without the document metadata slot retain the native title fallback', () => {
  assert.equal(fixture('page', 'Studio', false).html, '');
});
