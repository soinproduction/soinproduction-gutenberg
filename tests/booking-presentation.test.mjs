import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);

test('booking blocks inherit modal tariff/layout while explicit widget props take priority', async () => {
  const result = await build({
    stdin: { contents: "export {Component} from './modules/booking/blocks/form/component'; export {ModalPresentationContext} from './modules/modals/context';", resolveDir: process.cwd(), loader: 'tsx' },
    bundle: true, write: false, platform: 'node', format: 'cjs', packages: 'external',
    plugins: [{ name: 'booking-widget-probe', setup(builder) {
      builder.onResolve({ filter: /frontend\/widget(?:\.js)?$/ }, () => ({ path: 'widget', namespace: 'probe' }));
      builder.onLoad({ filter: /.*/, namespace: 'probe' }, () => ({ contents: "import {createElement} from 'react';export function BookingWidget(props){return createElement('output',{'data-layout':props.variant,'data-plan':props.initialPlan??'default'});}", loader: 'js', resolveDir: process.cwd() }));
    } }],
  });
  const module = { exports: {} };
  new Function('module', 'exports', 'require', result.outputFiles[0].text)(module, module.exports, require);
  const { createElement } = require('react');
  const { renderToStaticMarkup } = require('react-dom/server');
  const { Component, ModalPresentationContext } = module.exports;
  const render = (presentation, props) => renderToStaticMarkup(createElement(ModalPresentationContext.Provider, { value: presentation }, createElement(Component, props)));
  assert.match(render({ inModal: false }), /data-layout="inline" data-plan="default"/);
  assert.match(render({ inModal: true, plan: 'fixed-session' }), /data-layout="modal" data-plan="fixed-session"/);
  assert.match(render({ inModal: true, plan: 'fixed-session' }, { variant: 'section', initialPlan: 'flexible-session' }), /data-layout="section" data-plan="flexible-session"/);
});
