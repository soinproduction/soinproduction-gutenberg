# Ownership and project structure

KIT owns reusable infrastructure: host/cms, host/editor, host/rendering, host/modals, host/media, host/routing, host/seo, host/system, host/next, wordpress and tooling. Changes to these implementations belong in the canonical package repository, never in a consumer's kit or node_modules.

The project owns src/sections, src/components, src/styles, theme.json, language/metadata, configuration, public assets and inc business integrations. Next app/proxy and WordPress functions/index files are thin framework bindings. A project's custom routes and layout remain editable.

npm run connect materializes the installed package in frontend/kit and regenerates connections under kit/generated. No generated registry, CSS manifest or synchronization script belongs in authored src. build, .next and node_modules are reproducible output.

Use theme.json → kit to enable modules and postTypes. Extension ports: editor.extensions, editor.entry, editor.styles, adapters.contentRenderer, adapters.editorAdapter and adapters.shell. New project behavior uses these ports; reusable capabilities change the package. Core API has no project post types or contact-option assumptions.

Starter ownership is recorded in node_modules/soinproduction-gutenberg/starter/map.json. Its neutral templates live only in the package. Export never collects the running site's source. Root kit.lock.json records the exported baseline and package identity; preserve project changes when updating consumers. Read BOILERPLATE.md, AUTHORING.md and HOSTING.md beside this document.

All theme configuration belongs in theme.json: WordPress settings/styles and the kit namespace. Do not add kit.config.json, render.config.json, breakpoint configuration files, handwritten theme-bindings.css or rem-scale.css. Kit generates the initial Tailwind theme from upstream defaults plus theme tokens, calibrates it with kit.rootFontSize, and generates Next local font loaders from fontFace.
