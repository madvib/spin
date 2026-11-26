# Spin

Spin creates a design system, then turns it into styled HTML, atomic utilities, and portable interactive components with the build checks that keep them consistent.

> **Public Alpha · 0.3.0** — Spin includes a theme engine, HTML primitives, layout utilities, and 38 interactive components under the MIT license. Expect API and token refinements before 1.0.

## Why Spin

Most teams do not need another component library. They need their colors, typography, spacing, element defaults, and interactive behavior to agree.

That agreement is hard to maintain when a utility framework, a widget kit, and a theme file each make part of the decision. Spin replaces that handoff with one design contract:

- **Design system** — Colors, typography, spacing, radii, shadows, motion, and element defaults in one source of truth.
- **Studio** — The visual workbench where designers shape that contract against real UI.
- **Primitives and utilities** — Semantic HTML and page layout that spend the resolved theme.
- **Interactive components** — Portable behavior styled by the same design vocabulary.
- **Production build and checks** — Compilation and verification that keep generated UI inside the contract.

Start in Studio if you are shaping the design. Start with the Quickstart if you want to build a screen. Coding agents spend the same contract.

## Quickstart

Run these commands in an existing Vite + React project:

```sh
npm install -D @spinjs/dev
npm install @spinjs/components
npx spin init
```

Answer the initializer's prompts for your brand and design language, and accept the detected Vite setup. `spin init` creates or updates:

- `vite.config.ts` with `spin.vite()` already wired. Do not add the plugin again.
- `spin.ts`, `spin/index.ts`, and `spin/manifest.gen.ts` to select and load your local design system.
- `spin/<brand>/` with `brand.json` and `tokens.json`, plus `spin/styles.css`.
- `.mcp.json` for optional agent tooling.
- `src/spin-components.d.ts` when `src/` exists; builds refresh these generated types.

The initializer may also add a linter config or an optional agent skill based on your answers. Edit your app files and the token overrides in `spin/<brand>/tokens.json` when you want code-level control. Leave the generated manifest, declarations, and plugin wiring alone.

Start the dev server and open Studio to shape the brand visually against real components. You can keep the generated defaults and continue without editing JSON.

Add the virtual stylesheet once in `src/main.tsx`:

```tsx
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "spin/styles.css";
import App from "./App.tsx";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
```

Replace `src/App.tsx` with a small screen. React uses `className`:

```tsx
export default function App() {
  return (
    <main className="mx-auto flex max-w-xl flex-col gap-6 p-8">
      <div className="flex flex-col gap-2">
        <h1>Create a release</h1>
        <p className="text-muted">
          Name the release, then hand it to your deploy pipeline.
        </p>
      </div>
      <label className="flex flex-col gap-2">
        Release name
        <input defaultValue="Autumn launch" />
      </label>
      <div className="flex justify-end gap-3">
        <button type="button" className="secondary">Save draft</button>
        <button type="button" className="primary">Create release</button>
      </div>
    </main>
  );
}
```

Run the normal Vite commands:

```sh
npm run dev
npm run build
```

The dev server reports classes your theme cannot produce. The production build fails on them, so fix the reported file and class before shipping.

## Packages

| Package | Install as | Description |
| --- | --- | --- |
| [`@spinjs/dev`](packages/dev) | `devDependency` | Bundler plugins, UnoCSS preset, theme compiler, Studio, CLI (`spin`), LSP, lints, and MCP server. |
| [`@spinjs/components`](packages/components) | `dependency` | Headless statechart machines, client runtime, and React, Solid, Vue, Svelte, and DOM adapters. |

## Repository layout

- `packages/dev` & `packages/components` — The two published npm packages (`packages/{theme,preset,diagnostics,server,build}` are internal workspace layers bundled into `@spinjs/dev`).
- `apps/studio` — Visual brand and theme editor.
- `apps/docs` — Documentation site, component catalog, and 5-framework interactive Playground.
- `apps/reference` — Visual regression and contract reference app.

## Local development

Requires [Bun](https://bun.sh) (`>= 1.3`).

```sh
bun install
bun run dev:docs     # Start docs site + Playground locally
bun run dev          # Start standalone Studio + API daemon
bun run check        # Typecheck all packages/apps + run Spin lints
bun run test         # Run unit and integration test suites
bun run build:dist   # Build publishable dist/ bundles and verify export maps
```

## License

[MIT](LICENSE)
