#!/usr/bin/env node
import path from "node:path";
import { existsSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { prepareProject } from "./prepare-project.mjs";
import { projectRoot } from "./block-paths.mjs";

const command = process.argv[2] ?? "help";
const input = process.argv.slice(3);
const args = [];
let root = process.cwd();
const postTypeOptions = {};
const stringFlags = new Map([
  ['--block', 'block'], ['--label', 'label'], ['--plural-label', 'pluralLabel'],
  ['--rewrite', 'rewrite'], ['--taxonomies', 'taxonomies'],
]);

for (let i = 0; i < input.length; i++) {
  if (input[i] === "--project") {
    if (!input[i + 1]) throw new Error("--project needs a path");
    root = input[++i];
  } else if (input[i].startsWith("--project=")) {
    root = input[i].slice(10);
  } else if (stringFlags.has(input[i].split('=')[0])) {
    const [flag] = input[i].split('=');
    const value = input[i] === flag ? input[++i] : input[i].slice(flag.length + 1);
    if (!value || value.startsWith('--')) throw new Error(flag + ' needs a value');
    const key = stringFlags.get(flag);
    postTypeOptions[key] = key === 'taxonomies' ? value.split(',').map(item => item.trim()).filter(Boolean) : value;
  } else {
    args.push(input[i]);
  }
}

root = path.resolve(root);
const noBuild = args.includes("--no-build");
const positional = args.filter((value) => !value.startsWith("--"));

if (command === "init") {
  const { initTheme } = await import("./init-theme.mjs");
  const result = initTheme(root, { force: args.includes("--force") });
  console.log(`Initialized theme in ${result.themeRoot} (kit ${result.prepared.version})`);
  if (result.created.length) {
    console.log("Created:\n  " + result.created.join("\n  "));
  }
} else if (command === "export" || command === "export:boilerplate") {
  const {exportStarter}=await import('./export-starter.mjs');console.log(exportStarter(root,positional[0]));
} else if (command === "build") {
  const {buildProject}=await import('./project-build.mjs');buildProject(projectRoot(root),args);
} else if (command === "clean") {
  const {cleanProject}=await import('./clean-project.mjs');cleanProject(projectRoot(root));
} else if (["check","check:routes","check:cms"].includes(command)) {
  const {checkProject}=await import('./check-project.mjs');checkProject(projectRoot(root),command==='check'?'unit':command.split(':')[1]);
} else if (command === "prepare") {
  const result = prepareProject(root, { force: args.includes("--force") });
  console.log(`Prepared kit ${result.version} in ${result.directory}`);
} else if (command === "dev" || command === "start") {
  const { runDev, runStart } = await import("./dev.mjs");
  await (command === "dev" ? runDev : runStart)({ root, args });
} else if (["build:editor", "build:wordpress", "build:booking"].includes(command)) {
  prepareProject(root);
  process.chdir(root);
  await import(pathToFileURL(path.join(root, "kit/tooling/" + command.replace(":", "-") + ".mjs")).href);
} else if (
  command === "create:post-type" ||
  (command === "create" && (positional[0] === "post-type" || positional[0] === "cpt"))
) {
  const slug = command === "create" ? positional[1] : positional[0];
  const { createPostType } = await import("./create-post-type.mjs");
  if (args.includes('--public') && args.includes('--private')) throw new Error('Choose --public or --private.');
  let options = {
    ...postTypeOptions,
    public: args.includes('--public') ? true : args.includes('--private') ? false : undefined,
    archive: args.includes('--archive'),
    collection: args.includes("--collection"),
    force: args.includes("--force"),
  };
  const hasFlags = args.some(value => value.startsWith('--')) || Object.keys(postTypeOptions).length > 0;
  if (slug && !hasFlags && process.stdin.isTTY && process.stdout.isTTY) {
    const { promptPostType } = await import('./post-type-wizard.mjs');
    const normalized = slug.trim().toLowerCase().replaceAll('-', '_');
    if (!/^[a-z][a-z0-9_]{0,19}$/.test(normalized)) {
      throw new Error('Use a post type slug of 1–20 characters: lowercase letters, digits and underscores.');
    }
    const themeRoot = path.basename(root) === 'frontend' ? path.dirname(root) : root;
    const existing = existsSync(path.join(themeRoot, 'inc/post-types', normalized + '.php'));
    const answers = await promptPostType(normalized, { existing });
    if (!answers) {
      console.log('Создание отменено.');
      process.exit(0);
    }
    options = answers;
  }
  const result = createPostType(root, slug, options);
  console.log(`Created post type "${result.slug}" in ${result.file}`);
  if (result.cardDirectory) console.log(`Created ${result.blockName} in ${result.cardDirectory}`);
  if (result.isCollection) console.log(`Use <Records name="${result.pluralKey}" type="${result.slug}">…</Records>`);
} else if (command === "create" || command === "new" || ["create:component", "create:section", "create:layout", "new:component", "new:section"].includes(command)) {
  root = projectRoot(root);
  const kind = ["create", "new"].includes(command) ? positional[0] : command.split(":")[1];
  const slug = ["create", "new"].includes(command) ? positional[1] : positional[0];
  if (!["component", "section", "layout"].includes(kind) || (command === "new" && kind === "layout")) {
    throw new Error('Use create component, create section or create layout.');
  }
  let result;
  if (kind === 'component' && !args.includes('--schema')) {
    const {createComponent} = await import('./create-component.mjs');
    result = createComponent(root, slug);
  } else {
    prepareProject(root);
    result = kind === 'section' && !args.includes('--schema')
      ? (await import('./create-section.mjs')).createSection(root, slug, {build: !noBuild})
      : (await import('./create-module.mjs')).createModule(root, kind, slug, {build: !noBuild});
  }
  console.log(`Created ${result.name}\n${result.directory}`);
} else if (command === "render" || command === "render:module") {
  root = projectRoot(root);
  prepareProject(root);
  const { renderModule } = await import("./render-module.mjs");
  const output = renderModule(root, positional[0], {
    build: !noBuild,
    force: args.includes("--force"),
    stdout: args.includes("--stdout")
  });
  console.log(output);
} else {
  console.log(`Usage: soinproduction-kit COMMAND [--project PATH]

  init [--force]                                         Scaffold a new WordPress theme + kit config
  prepare [--force]                                      Sync kit runtime into frontend/kit
  dev [Next options]                                     Dynamic port and optional editor watcher
  start [Next options]                                   Dynamic production port
  create post-type SLUG [--collection] [--block NAME]    Register CPT and scaffold a card for collections
    No flags starts the wizard in a terminal. --no-interactive uses defaults.
    [--public|--private] [--archive] [--rewrite SLUG]
    [--label NAME] [--plural-label NAME] [--taxonomies category,post_tag]
  create component NAME                                 Shared JSX in src/components/NAME/component.tsx
  create section NAME [--no-build]                       Declarative Kit section
  create layout NAME [--no-build]
  new section NAME [--no-build]                          Alias of create section
  new component NAME                                    Alias of create component
  create section NAME --schema [--no-build]              Explicit legacy schema block
  create component NAME --schema [--no-build]            Explicit legacy schema component
  render NAME [--stdout|--force] [--no-build]
  build:editor | build:wordpress | build:booking`);
  if (command !== "help") process.exitCode = 1;
}
