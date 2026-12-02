# @spinjs/dev

The Spin toolchain: design-system compiler, bundler plugins, theme engine, Studio, CLI, project API, diagnostics, LSP, MCP server, and shipped agent skill. A devDependency—it builds your app but never ships in the browser bundle.

```sh
npm install -D @spinjs/dev
npm install @spinjs/components
npx spin init
```

`spin init` detects the bundler, creates the first brand, writes `spin.ts` and the design-system entry, creates `spin/styles.css`, and scaffolds optional lint, MCP, and skill configuration.

For a manual Vite setup:

```ts
import { spin } from "@spinjs/dev";

export default {
  plugins: [spin.vite()],
};
```

The same options work through `spin.vite()`, `spin.rspack()`, `spin.webpack()`, `spin.rollup()`, `spin.rolldown()`, `spin.esbuild()`, and `spin.bun()`. The existing `@spinjs/dev/vite` entry remains an alias for the same plugin.

## Studio and the design system

Studio is the visual workbench for shaping the design system against real UI:

```bash
npx spin studio
```

Vite mounts Studio beside the app automatically. Standalone mode serves the same workbench and project API for other bundlers or no bundler at all.

The design-system contract lives in `spin.ts` and the brand files it selects. The bundler config is tool wiring; it does not hold visual decisions.

## The CLI

```text
spin init        scaffold a project and its first brand
spin studio      open the standalone workbench
spin brand       list, analyze, or rename brands
spin component   list, inspect, or copy machine components
spin primitive   list, expand, copy, diff, or update CSS primitives
spin skill install  install the project agent skill
spin mcp         run the coding-agent server over stdio
spin lsp         run the language server over stdio
```

## Build gate and diagnostics

Production builds reject classes the design system cannot produce. Oxlint, ESLint, the LSP, Studio diagnostics, and MCP findings expose the same project facts earlier in the workflow.

`spin/closed-vocabulary` reports vocabulary problems earlier. The other rules check redundant classes, theme overrides, semantic elements, paired inks, and handwritten theme values; they do not define the build gate. Generated oxlint and recommended ESLint settings enable most of these checks as errors. Configure their severities for your project.

## MCP and skill

The MCP server exposes `component`, `utility`, `icon`, `findings`, `issues`, and the Studio-only `brand_draft` tool. Read-only resources include `spin://project`, `spin://themes/{name}`, `spin://findings`, and `spin://issues`.

The shipped skill teaches agents to work from the design system, prefer primitives, compose with atomic utilities, copy components instead of hand-rolling behavior, and finish with the production build.

## Subpaths

- `@spinjs/dev` — the plugin entry for all seven bundler shapes; `/vite` remains an alias.
- `@spinjs/dev/preset` and `/preset/css` — the UnoCSS preset and CSS helpers.
- `@spinjs/dev/elements` and framework variants — custom-element declarations.
- `@spinjs/dev/theme` and `/theme/base` — token parsing, validation, languages, and facets.
- `@spinjs/dev/design-system` — the built-in design system and `createDesignSystem`.
- `@spinjs/dev/diagnostics` — the shared diagnostics engine and rule metadata.
- `@spinjs/dev/eslint` — the ESLint flat-config plugin.
- `@spinjs/dev/cli` — the command runner and argument parser.
- `@spinjs/dev/api` and `/api/client` — project procedures and typed client.
- `@spinjs/dev/mcp` — the coding-agent server.
- `@spinjs/dev/lsp` — the language server.
- `@spinjs/dev/skill` and `/skill/authoring` — the shipped skill and reference generation.
- `@spinjs/dev/compositions` — project composition shapes.
- `@spinjs/dev/examples` — component example recipes.
