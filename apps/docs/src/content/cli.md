Run `npx spin --help` from your app’s root. Most commands accept `--root <directory>` when you’re working from another folder. The CLI returns `0` on success, `1` for a reported error and `2` when it can’t read your request.

## Commands

| Task | Command |
| --- | --- |
| Add Spin to an app | `npx spin init` |
| Open the theme editor | `npx spin studio` |
| Inspect a theme | `npx spin brand analyze acme` |
| Find a control | `npx spin component list` |
| View a select’s properties, methods and events | `npx spin component contract select` |
| Add a select to your app | `npx spin component copy select basic` |
| Find native element styles | `npx spin primitive list` |
| Customize the button | `npx spin primitive copy button` |
| Check icon usage | `npx spin icons audit` |
| Refresh agent instructions | `npx spin skill install --brand-skill` |

### spin init

Run once in the project root. The initializer sets up a brand, adds the bundler plugin, writes `spin.ts` and creates the files under `spin/`. Use `--yes` to accept defaults without prompts.

- `--name acme` names the brand. Its default import name is `acme-ui`. The default brand is `default`.
- `--prefix acme` names custom elements, for example `<acme-select-basic>`. Without it, Spin derives the prefix from your package name, falling back to `app`.
- `--specifier-prefix @acme/ds` changes the import name instead of the tag name.
- `--language` chooses `minimal` (default), `editorial`, `material`, `neobrutalist`, `neumorphic`, `glassmorphic` or `cyberpunk`. Use `--from` to start from an existing brand instead. `--vendor` copies the whole starting theme instead of just your overrides.
- `--bundler` chooses `vite`, `rspack`, `webpack`, `rollup`, `rolldown`, `esbuild` or `bun`. `--linter` chooses `oxlint`, `eslint` or `none`.
- `--primitives` accepts `all`, `none` or comma-separated names. `--skill`, `--no-skill`, `--skill-dir` and `--brand-skill` control [agent instructions](/docs/tooling/mcp).

### spin studio

The standalone editor listens on `127.0.0.1:7463` by default. Use `--host` or `--port` to change the address.

### spin brand

Use `list`, `analyze` or `rename`. Analyze a named brand or omit the name for all brands. `--contract` compares scale keys; `--migrate` lists missing steps and their neighbors when comparing. It doesn’t edit the files for you.

### spin component and spin primitive

`component` supports `list`, `contract` and `copy`. The default copy location is `spin/components/`. `primitive` supports `list` and `copy`. The copy goes in `spin/primitives/` and takes precedence over the built-in definition. Use `--format json` for scripts, or `--format text` for the terminal.

### spin skill install

Refresh the instructions without reinitializing the project. `--skill-dir` changes the parent directory from `.agents/skills`. `--brand-skill` adds a separate description of the project’s brand.

### spin mcp and spin lsp

Your agent client starts `spin mcp`; your editor starts `spin lsp`. Both use standard input and output. For commands that support `--url`, supply the server address to connect to an existing Studio project instead of opening it separately.

## Plugin options

Import `{ spin }` from `@spinjs/dev/plugin`. Choose your [bundler](/docs/getting-started/install), for example `spin.vite({ studio: false })`. Most projects only need `spin.vite()` and a `spin.ts` file.

- `config` selects the project configuration or its path. `themes` provides explicit theme documents.
- `content` controls which source files the plugin scans. `strictClasses` defaults to `true` and makes unknown classes fail a production build. `examples` includes the example sources when building a gallery.
- `studio` and `launcher` control the Vite editor and its launcher. `mount`, `apiBase` and `studioUrl` customize how you serve Studio.
- `prefix` changes the element prefix. `specifierPrefix` changes the generated imports.

## Package imports

Choose `@spinjs/dev/plugin` for bundlers, `@spinjs/dev/design-system` for shared configuration, `@spinjs/dev/theme` for token processing, `@spinjs/dev/diagnostics` for oxlint and `@spinjs/dev/eslint` for ESLint.

In the app, use `@spinjs/runtime` for `ui`, `cx`, layout patterns and actions. Inside `.spin` files use a component subpath such as `@spinjs/runtime/select`. Get primitives, tokens, icons, styles and component registration from the generated brand imports, such as `acme-ui/primitives`.
