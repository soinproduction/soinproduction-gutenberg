# Boilerplate extraction map

The npm package owns starter/map.json and starter/templates. The project has no copied template tree or host runtime to maintain. kit.lock.json records an exported baseline with SHA-256 hashes and the pinned package version.

| Owner | Files | Change policy |
| --- | --- | --- |
| KIT | host runtime, wordpress infrastructure, tooling, generic checks | Change the canonical package, test and update the pinned dependency. |
| Project | src/sections, src/components, src/styles, theme.json, config, public and inc | Author the site here; export never collects these files from a running site. |
| Framework | app routes, proxy, functions.php, index.php | Minimal Kit bindings; add project-specific behavior only when needed. |
| Generated | kit/generated, managed kit, node_modules, build, .next | Recreate with install/connect/build. |
| Deployment | Server rules and external backups | Install for the actual server; a theme cannot enforce root Nginx configuration. |

## Data and runtime invariants

- WordPress owns record identity and registered taxonomies. `record.id/type/slug/url/title/excerpt/taxonomies` is shared with the unsaved editor context. Project relationship fields remain saved project fields.
- Saved link IDs are resolved only for links used by serialized blocks/records. Frontend links use those resolved URLs without requiring the private editor catalogue. Custom data providers containing Kit link values can call `hydrate_record_links` before exporting them.
- The public site envelope contains public content. Link catalogues belong to the authenticated editor endpoint. Preview and editor responses are never shared-cache entries.
- The host validates CMS responses before rendering. A missing record ID must fail at that boundary instead of silently producing an empty related-record list.
- Kit editing is enabled only for its host documents and explicitly configured `postTypes`; do not automatically attach it to every plugin REST post type.
- One `/resolve` handler returns the expected status and `X-Site-Page` header. Check initial 404 HTML against the actual CMS, not only a fixture.
- The global shell contains no page-specific observers. Modal runtime loads conditionally. New section behavior belongs beside the section and must clean up subscriptions. The editor registry may contain all authored sections; revisit public per-section chunking when real sections are added and measure the emitted bundle.
- Public data caching has a bounded configurable lifetime. Preview uses fresh document and site data. A site requiring immediate public edits must disable that cache or install signed invalidation.
- Secrets, Git metadata and archives must be inaccessible over HTTP. Backups live outside DocumentRoot. Apache rules and Nginx includes have different installation requirements.

## Extract and verify

1. Run npm test, npm run typecheck, npm run build, npm run build:wordpress, npm run test:routes and npm run test:cms from frontend.
2. Run npm run export:boilerplate -- /absolute/new-directory outside the theme.
3. Run npm ci in the exported frontend, then checks and builds. The local package archive and matching lock are included; no unpublished registry release is required.
4. Export the result again and compare kit.lock.json. The exporter uses package-owned templates and ignores current project content, credentials and generated output.
5. Before updating a populated consumer, inspect local changes and preserve or upstream dependency patches. Keep backups outside DocumentRoot. Never seed or rewrite stored content during requests.
