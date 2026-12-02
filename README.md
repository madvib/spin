# Spin

Spin styles native HTML elements, adds utility classes for page layout, and provides 38 interactive components. Colors, typefaces, spacing, and element defaults live in a theme, which you can also edit visually in Studio. Classes the build can statically find but the theme cannot produce are reported while you work and fail the production build.

> **Public Alpha · 0.3.0** — Spin includes a theme engine, HTML primitives, layout utilities, and 38 interactive components under the MIT license. Expect API and token refinements before 1.0.

Docs: [spinjs.pages.dev](https://spinjs.pages.dev/) — start with the [Quickstart](https://spinjs.pages.dev/docs/getting-started/quickstart). Try the [live demo](https://spinjs.pages.dev/playground) (no signup).

## When to use Spin

Use Spin when you are building a web app and want:

- **Plain HTML that looks right** — Write `<button>`, `<input>`, `<dialog>`, or `<table>` directly. Their default styles come from your theme, without a wrapper component.
- **Interactive controls you can edit** — Copy a select, menu, dialog, tabs, or one of the other components into your project and edit its markup. Each one works with React, Solid, Vue, Svelte, or plain HTML.
- **One place for visual decisions** — Change a color, font, or spacing value in the theme and every element, utility class, and component that uses it updates. Run Studio alongside the dev server to edit the same theme files through a visual interface; the hosted Studio on the docs site is a demo.
- **Mistakes caught early** — A class the build can statically find but your theme cannot produce is flagged in the dev server and fails `npm run build`, so typos and off-scale values in your markup are caught before they ship. (Classes assembled at runtime cannot be checked this way.)

## Quickstart

Run these commands in an existing Vite + React project:

```sh
npm install -D @spinjs/dev
npm install @spinjs/components
npx spin init
```

Answer the initializer's prompts for your brand and design language, and accept the detected Vite setup. `spin init` creates or updates:

- `vite.config.ts` with `spin.vite()` already wired. Do not add the plugin again.
- `spin.ts` with your project scope (the same options object the bundler plugin accepts), plus generated `spin/index.ts` and `spin/manifest.gen.ts` that load your local design system — leave the generated files alone.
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
