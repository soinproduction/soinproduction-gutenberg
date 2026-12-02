# Project development

- KIT owns common CMS/editor/rendering/routing/SEO/build infrastructure. Never edit `frontend/kit` or `node_modules`; make reusable changes in the canonical `soinproduction-gutenberg` package.
- Author sections and components in `frontend/src/sections` and `frontend/src/components`; design CSS is in `frontend/src/styles`, app/globals.css and theme.json. Keep shared JSX between Gutenberg and the site.
- Read `frontend/kit/host/docs/AUTHORING.md` and `ARCHITECTURE.md`. Use Kit primitives, Tailwind and theme tokens. Keep motion local and implement reduced motion.
- Project PHP belongs in inc subdirectories and uses WordPress hooks. Configure project postTypes/modules explicitly. Do not seed content during requests or overwrite stored relationships.
- Framework app/proxy files are thin bindings. Add project behavior only where needed. Use theme.json → kit extension ports instead of copying library implementations.
- Generated registries/manifests/styles live under kit/generated. Run npm run connect. Keep the pinned package and lock file.
- Export through the package CLI; consult host/docs/BOILERPLATE.md. Do not export secrets, references, runtime output or project content. Keep backups outside DocumentRoot.

- Fonts are local project assets with licenses; use next/font/local and theme.json fontFace. Do not add runtime font CDN dependencies.
- All administration UI and editor labels are English; authored frontend content keeps its chosen language. adminUi.locale configures WordPress administration without changing the public locale.

All theme configuration belongs in theme.json: WordPress settings/styles and the kit namespace. Do not add kit.config.json, render.config.json, breakpoint configuration files, handwritten theme-bindings.css or rem-scale.css. Kit generates the initial Tailwind theme from upstream defaults plus theme tokens, calibrates it with kit.rootFontSize, and generates Next local font loaders from fontFace.
