import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import net from 'node:net';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { once } from 'node:events';

if (!fs.existsSync('.next/BUILD_ID'))
  throw new Error('Build Next first: npm run build -- --webpack');
const page = (title, blocks, id = 7) => ({
  id, slug: 'fixture', url: '/fixture', title, type: 'page', description: '', date: '2026-12-01', archive: null,
  record: {id,type:'page',slug:'fixture',url:'/fixture',title,excerpt:'',taxonomies:{}}, blocks,
});
const pages = new Map([
  [
    '',
    page('Routing fixture', [
      {
        name: 'core/heading',
        attrs: { level: 1, content: 'Routing fixture' },
        html: '<h1>Routing fixture</h1>',
      },
      {
        name: 'core/buttons',
        attrs: {},
        innerBlocks: [
          { name: 'core/button', attrs: { text: 'Open missing page', url: '/missing/from-link' } },
        ],
      },
    ]),
  ],
  [
    'existing/nested',
    page('Existing page', [
      { name: 'core/paragraph', attrs: {}, html: '<p>Existing page content</p>' },
    ]),
  ],
]);
let lookups = 0;
const cms = http.createServer((request, response) => {
  const url = new URL(request.url, 'http://cms.test');
  const slug = (url.searchParams.get('path') ?? '').replace(/^\/+|\/+$/g, '');
  const json = (status, data, headers = {}) => {
    response.writeHead(status, { 'Content-Type': 'application/json', ...headers });
    response.end(request.method === 'HEAD' ? '' : JSON.stringify(data));
  };
  if (url.pathname === '/wp-json/site/v1/resolve') {
    lookups++;
    if (slug === 'upstream-error') return json(503, { error: 'unavailable' });
    const exists = pages.has(slug);
    return json(
      exists ? 200 : 404,
      { exists },
      { 'X-Site-Page': exists ? 'found' : 'missing', 'Cache-Control': 'no-store' }
    );
  }
  const previewId = /^\/wp-json\/site\/v1\/preview\/(\d+)$/.exec(url.pathname)?.[1];
  if (previewId) {
    if (url.searchParams.get('signature') === 'denied')
      return json(403, { code: 'rest_forbidden' });
    return json(
      previewId === '7' ? 200 : 404,
      previewId === '7'
        ? {
            ...page('Private preview', [
              { name: 'core/paragraph', attrs: {}, html: '<p>Private preview content</p>' },
            ]),
            id: 7,
          }
        : { code: 'not_found' }
    );
  }
  if (url.pathname === '/wp-json/site/v1/site')
    return json(200, {
      meta: { title: 'Routing fixture' },
      settings: {},
      header: [],
      footer: [],
      modals: [],
      media: {},
      icons: [],
      pages: [],
    });
  if (url.pathname === '/wp-json/site/v1/page') {
    if (slug === 'upstream-error') return json(503, { error: 'unavailable' });
    return json(pages.has(slug) ? 200 : 404, pages.get(slug) ?? { code: 'not_found' });
  }
  return json(404, { code: 'rest_no_route' });
});
await new Promise((resolve) => cms.listen(0, '127.0.0.1', resolve));
const reservation = net.createServer();
await new Promise((resolve) => reservation.listen(0, '127.0.0.1', resolve));
const port = reservation.address().port;
await new Promise((resolve) => reservation.close(resolve));
const origin = `http://127.0.0.1:${port}`;
const standalone = path.resolve('.next/standalone');
fs.cpSync('.next/static', path.join(standalone, '.next/static'), { recursive: true });
if (fs.existsSync('public'))
  fs.cpSync('public', path.join(standalone, 'public'), { recursive: true });
const next = spawn(process.execPath, [path.join(standalone, 'server.js')], {
  cwd: process.cwd(),
  env: {
    ...process.env,
    HOSTNAME: '127.0.0.1',
    PORT: String(port),
    WORDPRESS_URL: `http://127.0.0.1:${cms.address().port}`,
    NEXT_PUBLIC_SITE_URL: origin,
    NEXT_TELEMETRY_DISABLED: '1',
  },
  stdio: ['ignore', 'pipe', 'pipe'],
});
let logs = '';
next.stdout.on('data', (chunk) => {
  logs += chunk;
});
next.stderr.on('data', (chunk) => {
  logs += chunk;
});
const fetchPage = async (route, options = {}) => {
  console.log('Request:', options.method ?? 'GET', route);
  const response = await fetch(origin + route, { ...options, signal: AbortSignal.timeout(15000) });
  console.log('Response:', response.status, route);
  return response;
};
let stopped = false;
async function stop() {
  if (stopped) return;
  stopped = true;
  if (next.exitCode === null && next.signalCode === null) {
    next.kill('SIGTERM');
    await once(next, 'exit');
  }
  await new Promise((resolve) => cms.close(resolve));
}
try {
  const deadline = Date.now() + 30000;
  while (true) {
    try {
      const response = await fetchPage('/');
      if (response.status === 200) break;
    } catch {}
    if (next.exitCode !== null || Date.now() > deadline)
      throw new Error('Test Next server did not start.\n' + logs);
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  let checks = 0;
  for (const route of ['/404', '/missing', '/missing/nested/path?campaign=test', '/missing.svg']) {
    const response = await fetchPage(route);
    const html = await response.text();
    assert.equal(response.status, 404, route);
    assert.equal(response.headers.get('location'), null, route);
    assert.equal(response.headers.get('x-robots-tag'), 'noindex', route);
    assert.equal(response.headers.get('cache-control'), 'no-store', route);
    assert.match(html, /<html[^>]*lang="[a-z]{2}(?:-[A-Za-z0-9]+)*"/);
    assert.match(html, /<h1[^>]*>Page not found<\/h1>/);
    assert.match(html, /<a[^>]*href="\/"[^>]*>Back to home<\/a>/);
    assert.match(html, /<meta[^>]*name="robots"[^>]*content="[^"]*noindex/);
    assert.doesNotMatch(html, /id="__next_error__"|rel="canonical"/);
    checks++;
  }
  const head = await fetchPage('/missing', { method: 'HEAD' });
  assert.equal(head.status, 404);
  assert.equal(await head.text(), '');
  assert.equal(head.headers.get('x-robots-tag'), 'noindex');
  checks++;
  const flight = await fetchPage('/missing/from-link', { headers: { RSC: '1' } });
  assert.equal(flight.status, 404);
  assert.match(flight.headers.get('content-type'), /text\/x-component/);
  assert.match(await flight.text(), /Page not found/);
  checks++;
  const existing = await fetchPage('/existing/nested');
  assert.equal(existing.status, 200);
  assert.match(await existing.text(), /Existing page content/);
  checks++;
  const home = await fetchPage('/');
  assert.equal(home.status, 200);
  const html = await home.text();
  assert.match(html, /Routing fixture/);
  checks++;
  const css = /<link[^>]*href="([^\"]+\.css(?:\?[^\"]*)?)"/.exec(html)?.[1];
  assert.ok(css, 'No compiled stylesheet in homepage');
  const beforeAsset = lookups;
  const asset = await fetchPage(css);
  assert.equal(asset.status, 200);
  assert.match(asset.headers.get('content-type'), /text\/css/);
  assert.equal(lookups, beforeAsset);
  checks++;
  for (const route of ['/preview/7', '/preview/invalid']) {
    const response = await fetchPage(route);
    assert.equal(response.status, 404);
    assert.match(await response.text(), /<h1[^>]*>Page not found<\/h1>/);
    checks++;
  }
  const cookie = (id, signature = 'fixture-signature') =>
    'site_preview=' +
    encodeURIComponent(
      JSON.stringify({ id, signature, expires: Math.floor(Date.now() / 1000) + 300 })
    );
  const preview = await fetchPage('/preview/7', { headers: { cookie: cookie('7') } });
  assert.equal(preview.status, 200);
  assert.match(await preview.text(), /Private preview content/);
  checks++;
  for (const [id, signature] of [
    ['999', 'fixture-signature'],
    ['7', 'denied'],
  ]) {
    const response = await fetchPage('/preview/' + id, {
      headers: { cookie: cookie(id, signature) },
    });
    assert.equal(response.status, 404);
    assert.match(await response.text(), /<h1[^>]*>Page not found<\/h1>/);
    checks++;
  }
  for (const method of ['GET', 'POST']) {
    const before = lookups;
    const response = await fetchPage('/api/no-such-route', { method });
    assert.equal(response.status, 404);
    assert.deepEqual(await response.json(), { error: 'Not found' });
    assert.equal(lookups, before);
    checks++;
  }
  const upstream = await fetchPage('/upstream-error');
  assert.equal(upstream.status, 500, 'A CMS outage must not be reported as missing content');
  checks++;
  console.log(JSON.stringify({ origin, checks, status: 'passed' }));
  if (process.env.ROUTING_TEST_KEEP_OPEN === '1') {
    console.log('Browser fixture remains available until this process is stopped.');
    await new Promise((resolve) => {
      process.once('SIGTERM', resolve);
      process.once('SIGINT', resolve);
    });
  }
} catch (error) {
  console.error(logs);
  throw error;
} finally {
  await stop();
}
