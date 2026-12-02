# Site project

Project code is in `frontend/src/sections`, `frontend/src/components`, `frontend/src/styles`, `theme.json` and `inc/`. Common runtime, registries, editor, CMS, routes and build tools belong to the pinned KIT package. Do not edit `frontend/kit` or `node_modules`.

From `frontend`, configure `.env.local` from `.env.example`, run `npm ci`, then `npm run dev`. `app/layout.tsx` owns document language/layout; other default app/proxy files are thin Next bindings. Override a page only when its content or behavior is project-specific.

Use `npm run new:section -- name`, `npm run new:component -- name` and `npm run new:post-type -- name`. Select modules and extension ports in `theme.json → kit`; business rules go in project PHP. No project collections or seed content are bundled.

`npm test`, `npm run typecheck`, `npm run build` and `npm run build:wordpress` use package-owned checks/tools. `npm run test:routes` checks a production build; `npm run test:cms` checks the configured live CMS. Add project tests under `frontend/tests` only when needed.

Read `frontend/kit/host/docs/AUTHORING.md` and `frontend/kit/host/docs/ARCHITECTURE.md`. The extraction ownership map is `frontend/node_modules/soinproduction-gutenberg/starter`, documented by `host/docs/BOILERPLATE.md`. `npm run export:boilerplate -- /absolute/new/directory` creates a neutral starter from KIT rather than copying this site. `kit.lock.json` records installed starter hashes; it is generated provenance.

Keep backups outside DocumentRoot. Apache uses the theme `.htaccess`; install the Nginx include from `deploy/nginx-private.conf` when hosting with Nginx. See the package's `host/docs/HOSTING.md`. Public CMS caching defaults to 30 seconds; preview/editor remain fresh.
