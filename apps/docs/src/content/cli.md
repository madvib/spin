Run `npx spin --help` for the full usage text. The CLI scaffolds projects (`spin init`), inspects and copies brands, components, and CSS primitives, installs agent skills, and starts Studio and the MCP and LSP servers over stdio. Project scope lives in `spin.ts`; the bundler plugin in the app config accepts the same `SpinPluginOptions` object from `@spinjs/dev` for every supported bundler.

## Commands

```text
spin init        scaffold a project and its first brand
spin studio      open the standalone workbench
spin brand       list, analyze, or rename brands
spin component   list, inspect, or copy machine components
spin primitive   list, expand, copy, diff, or update CSS primitives
spin skill       install or refresh agent skills in an existing project
spin mcp         run the coding-agent server over stdio
spin lsp         run the language server over stdio
```

Exit codes: `0` when clean or warnings only, `1` on validation or lint errors, and `2` on invalid arguments or unreadable files.

### `spin init`

Flags: `--root`, `--name`, `--language`, `--bundler`, `--prefix`, `--linter oxlint|eslint|none`, `--skill`, `--skill-dir`, `--brand-skill`, `--no-skill`, `--vendor`, `--from`, `--url`, `-y / --yes`.

The initializer writes the bundler wiring, `spin.ts`, `spin/index.ts`, `spin/manifest.gen.ts`, `spin/<brand>/`, `spin/styles.css`, `.mcp.json`, and optional lint or skill config. Generated manifests and declarations are not hand-edited.

### `spin studio`

Flags: `--root`, `--port` (default `7463`), `--host` (default `127.0.0.1`).

### `spin brand`

Actions: `list`, `analyze`, `rename`. Flags: `--root`, `--url`, `--format text|json`, `--contract[=a,b]`, `--migrate`.

### `spin component`

Actions: `list`, `contract`, `copy`. Flags: `--root`, `--url`, `--format text|json`.

### `spin primitive`

Actions: `list`, `expand`, `copy`, `diff`, `update`. Flags: `--root`, `--url`, `--format text|json`.

### `spin skill`

Run `spin skill install` to install the current Spin skill and its references in
`.agents/skills/spin/` without reinitializing the project. Repeating the command
replaces those files with the current package's versions. Use `--skill-dir` to
choose another project-relative skills directory, and `--brand-skill` to also
generate a snapshot of the project's brand. Flags: `--root`, `--url`,
`--skill-dir`, `--brand-skill`.

If a requested brand skill cannot be generated, the command reports an error;
the general skill may already have been installed.

### `spin mcp`

Flags: `--root`, `--url`.

### `spin lsp`

Flags: `--root`.

## SpinPluginOptions

Every bundler plugin accepts the same options object from `@spinjs/dev`. The existing `@spinjs/dev/vite` entry remains an alias:

- `config` — explicit integration value or module path; omitted, discover `spin.ts`.
- `themes` — explicit theme documents served instead of the integration's brand layer.
- `presets` — additional UnoCSS presets.
- `icons` — register the shipped Iconify preset and offline collections. Default `true`.
- `shortcuts` — legacy overlay for function-based shortcuts. Prefer pattern calls (`Stack`/`Row`/`Box`/`Grid`); static JSON compositions were removed.
- `content` — filesystem globs and pipeline include/exclude filters.
- `strictClasses` — fail production builds on classes the project cannot produce. Default `true`.
- `safelist` — emit the full utility catalog for classes named only as data. Default `false`.
- `examples` — scan the toolchain's example and taxonomy modules as content. Default `false`; gallery apps pass `true`.
- `studio` — mount Studio and its API. Default `true`.
- `mount` — override the Studio mount.
- `apiBase` — override the API address injected into the launcher.
- `studioUrl` — load Studio from a separate dev server.
- `launcher` — inject the floating launcher. Default `true`.
- `prefix` — custom-element prefix for compiled project components.

Name repeated layouts with pattern calls — `Stack`, `Row`, `Box`, `Grid` from `@spinjs/spinnaret/runtime`. The bundler `shortcuts` option remains only for legacy function-based shortcuts.

## Published subpaths

### @spinjs/dev

- Package root — plugin entry for all supported bundlers; `/vite` remains an alias.
- `/preset`, `/preset/css`, `/preset/elements` — preset, CSS helpers, and types.
- `/elements`, `/elements/solid`, `/elements/solid2`, and the other framework variants — custom-element declarations.
- `/theme`, `/theme/base` — token engine and base reference.
- `/design-system` — built-in system and `createDesignSystem`.
- `/diagnostics`, `/eslint` — diagnostics engine and ESLint plugin.
- `/cli`, `/mcp`, `/lsp` — command, agent server, and language server.
- `/api`, `/api/client` — project procedures and typed client.
- `/skill`, `/skill/authoring` — shipped skill and reference generation.
- `/compositions`, `/examples` — project compositions and component examples.

### @spinjs/components

- `/<name>` — individual machine and controller definitions.
- `/react`, `/solid`, `/vue`, `/svelte`, `/controller` — host controller adapters.
- `/runtime`, `/fsm`, `/props` — reactive runtime, statecharts, and prop helpers.
- `/load`, `/actions` — load directive and action registry.
- `/testing`, `/compiler`, `/examples` — test helpers, `.spin` transform, and the example catalog.
