# Hosting and private files

Keep backups outside the WordPress DocumentRoot. Do not deploy Git, IDE state, reference archives or dependency caches. `build/` is public runtime output; `frontend/` is private application source even when Next serves its `public/` assets on another origin.

Apache installations must enable `mod_rewrite` and `AllowOverride FileInfo` (or `All`). The exported theme `.htaccess` blocks its source, boilerplate, docs, deployment snippets and dot directories independently of the WordPress root. The private frontend also contains its own authorization rule. Keep site-level restrictions outside WordPress's generated `.htaccess` markers. A theme cannot protect arbitrary backups placed elsewhere under the site root: put them outside DocumentRoot.

For Nginx, include `deploy/nginx-private.conf` in the site's `server {}` before generic regex/PHP/static locations. Adjust its URL prefix if WordPress is installed in a subdirectory. `.htaccess` is not an Nginx control. Validate the complete configuration with `nginx -t` before reload.

After deployment, verify anonymous GET/HEAD requests to `.git/config`, `frontend/package.json`, `frontend/src/lib/cms.ts`, `frontend/.env.local` and any former backup URL return 403 or 404. Verify `build/editor.js`, published uploads and the CMS API still work. Use HEAD for environment files and archives; do not download secrets as a test.

The public `/site/v1/site` API excludes editor catalogues and contains modal summaries rather than full modal documents. `/site/v1/editor/site` requires `edit_posts`, a logged-in WordPress session and the REST nonce; its response is private/no-store. Never proxy that endpoint into a shared public cache.

`CMS_REVALIDATE_SECONDS` controls Next's public site/page/SEO data cache (default 30 seconds, range 0–86400; 0 disables it). Content edits become visible within that interval. Preview documents, preview site settings, editor data, modal requests and the live route resolver bypass this cache. Public requests do not forward visitor cookies. If immediate publication is required, set the lifetime to 0 until a signed invalidation integration is configured.

Run `npm run test:cms` against the configured live CMS after installation, and `npm run test:routes` after a production build. The first checks the actual resolver, record identity and anonymous editor denial; fixture-only routing tests do not replace it.
