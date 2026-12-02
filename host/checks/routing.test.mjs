import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { buildSync } from 'esbuild';
import { syncPublicAssets } from '../../tooling/sync-public-assets.mjs';

const require = createRequire(import.meta.url);
const { NextRequest } = require('next/server');
const { unstable_doesMiddlewareMatch: matches } = require('next/experimental/testing/server');
const output = buildSync({
  stdin: {
    contents:
      "export {createPageProxy} from './kit/host/routing/page-proxy';export {config} from './proxy';",
    resolveDir: process.cwd(),
    loader: 'ts',
  },
  bundle: true,
  write: false,
  platform: 'node',
  format: 'cjs',
  packages: 'external',
  tsconfig: 'tsconfig.json',
});
const module = { exports: {} };
new Function('module', 'exports', 'require', output.outputFiles[0].text)(
  module,
  module.exports,
  require
);
const { createPageProxy, config } = module.exports;
const request = (url = '/unknown', options = {}) =>
  new NextRequest('http://site.test' + url, options);

test('missing CMS paths rewrite to visible error route with HTTP 404, noindex and no negative cache', async () => {
  let call;
  const proxy = createPageProxy({
    assets: [],
    wordpressUrl: () => 'http://cms.test/wordpress',
    fetch: async (url, options) => {
      call = { url: new URL(url), options };
      return new Response(null, { status: 404, headers: { 'X-Site-Page': 'missing' } });
    },
  });
  for (const method of ['GET', 'HEAD']) {
    const response = await proxy(request('/unknown/nested?query=1', { method }));
    assert.equal(response.status, 404);
    assert.equal(new URL(response.headers.get('x-middleware-rewrite')).pathname, '/404');
    assert.equal(new URL(response.headers.get('x-middleware-rewrite')).search, '?query=1');
    assert.equal(response.headers.get('x-robots-tag'), 'noindex');
    assert.equal(response.headers.get('cache-control'), 'no-store');
    assert.equal(call.options.method, 'HEAD');
    assert.equal(call.options.cache, 'no-store');
    assert.equal(call.url.pathname, '/wordpress/wp-json/site/v1/resolve');
    assert.equal(call.url.searchParams.get('path'), '/unknown/nested');
  }
});
test('published pages pass through and upstream failures never become false 404s', async () => {
  for (const lookup of [
    async () => new Response(null, { status: 200, headers: { 'X-Site-Page': 'found' } }),
    async () => new Response(null, { status: 404 }),
    async () => new Response(null, { status: 503 }),
    async () => {
      throw new Error('offline');
    },
  ]) {
    const proxy = createPageProxy({
      assets: [],
      wordpressUrl: () => 'http://cms.test',
      fetch: lookup,
    });
    const response = await proxy(request('/existing'));
    assert.equal(response.headers.get('x-middleware-next'), '1');
    assert.equal(response.headers.get('x-middleware-rewrite'), null);
  }
});
test('public files and mutations do not perform CMS lookup; direct error route remains 404', async () => {
  let calls = 0;
  const proxy = createPageProxy({
    assets: ['/logo.svg', '/asset without extension'],
    wordpressUrl: () => 'http://cms.test',
    fetch: async () => {
      calls++;
      throw new Error('unexpected lookup');
    },
  });
  for (const req of [
    request('/logo.svg'),
    request('/asset%20without%20extension'),
    request('/existing', { method: 'POST' }),
  ])
    assert.equal((await proxy(req)).headers.get('x-middleware-next'), '1');
  const direct = await proxy(request('/404'));
  assert.equal(direct.status, 404);
  assert.equal(
    direct.headers.get('x-middleware-rewrite'),
    null,
    'never rewrite the error route to itself'
  );
  assert.equal(calls, 0);
});
test('proxy matcher leaves APIs, Next assets and SEO documents to their own handlers', () => {
  for (const url of [
    '/api/forms/1',
    '/_next/static/file.js',
    '/robots.txt',
    '/sitemap.xml',
    '/sitemap_index.xml',
    '/post-sitemap2.xml',
    '/post-sitemap.xsl',
  ])
    assert.equal(matches({ config, nextConfig: {}, url }), false, url);
  for (const url of [
    '/',
    '/missing',
    '/nested/missing',
    '/apiculture',
    '/favicon.ico',
    '/404',
    '/preview/1',
  ])
    assert.equal(matches({ config, nextConfig: {}, url }), true, url);
});
test('public asset manifest discovers new files and removes deleted files automatically', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'site-assets-'));
  try {
    fs.mkdirSync(path.join(root, 'public/.well-known'), { recursive: true });
    fs.writeFileSync(path.join(root, 'public/.well-known/security.txt'), 'fixture');
    fs.writeFileSync(path.join(root, 'public/asset without extension'), 'fixture');
    syncPublicAssets(root);
    const manifest = path.join(root, 'kit/generated/public-assets.json');
    assert.deepEqual(JSON.parse(fs.readFileSync(manifest)).files, [
      '/.well-known/security.txt',
      '/asset without extension',
    ]);
    fs.unlinkSync(path.join(root, 'public/asset without extension'));
    syncPublicAssets(root);
    assert.deepEqual(JSON.parse(fs.readFileSync(manifest)).files, ['/.well-known/security.txt']);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
test('PHP resolver follows published/password visibility and never serializes page content', () => {
  const file = path.resolve('kit/wordpress/host.php');
  const code = `namespace {define('ABSPATH','/');class WP_REST_Server{const READABLE='GET';}class WP_REST_Request{function __construct(public $path){}function get_param($name){return $this->path;}}class WP_REST_Response{public $headers=[];function __construct(public $data,public $status){}function header($name,$value){$this->headers[$name]=$value;}}function add_filter(){}function add_action($name,$callback){if($name==='rest_api_init')$callback();}function register_rest_route($namespace,$route,$args){$GLOBALS['resolver']=$args['callback'];}} namespace SiteTheme {function resolve_public_page($path){return match($path){'published'=>(object)['post_status'=>'publish','post_password'=>''],'protected'=>(object)['post_status'=>'publish','post_password'=>'private'],'draft'=>(object)['post_status'=>'draft','post_password'=>''],default=>null};}} namespace {require ${JSON.stringify(
    file
  )};$result=[];foreach(['published','protected','draft','missing'] as $path){$response=($GLOBALS['resolver'])(new WP_REST_Request($path));$result[$path]=[$response->status,$response->data,$response->headers];}echo json_encode($result);}`;
  const results = JSON.parse(execFileSync('php', ['-r', code], { encoding: 'utf8' }));
  for (const [key, [status, data, headers]] of Object.entries(results)) {
    assert.equal(status, key === 'published' ? 200 : 404);
    assert.deepEqual(data, { exists: key === 'published' });
    assert.equal(headers['X-Site-Page'], key === 'published' ? 'found' : 'missing');
    assert.equal(headers['Cache-Control'], 'no-store');
  }
});

test('invalid or unavailable previews render 404 while valid signed-preview responses pass through', async () => {
  const token = {
    id: '7',
    expires: Math.floor(Date.now() / 1000) + 300,
    signature: 'fixture-signature',
  };
  const cookie = 'site_preview=' + encodeURIComponent(JSON.stringify(token));
  for (const [req, lookup, status] of [
    [
      request('/preview/7'),
      async () => {
        throw new Error('must not fetch');
      },
      404,
    ],
    [
      request('/preview/7', {
        headers: {
          cookie: 'site_preview=' + encodeURIComponent(JSON.stringify({ ...token, expires: 1 })),
        },
      }),
      async () => {
        throw new Error('must not fetch');
      },
      404,
    ],
    [
      request('/preview/7', { headers: { cookie } }),
      async () => new Response(null, { status: 403 }),
      404,
    ],
    [
      request('/preview/7', { headers: { cookie } }),
      async () => Response.json({ code: 'not_found' }, { status: 404 }),
      404,
    ],
    [
      request('/preview/7', { headers: { cookie } }),
      async () => new Response(null, { status: 200 }),
      200,
    ],
  ]) {
    const proxy = createPageProxy({
      assets: [],
      wordpressUrl: () => 'http://cms.test',
      fetch: lookup,
    });
    assert.equal((await proxy(req)).status, status);
  }
});
