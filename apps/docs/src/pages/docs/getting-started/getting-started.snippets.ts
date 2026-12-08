/**
 * Code snippets for the Getting Started subgroup (`/docs/getting-started/*`).
 */
export const GETTING_STARTED_SNIPPETS = {
  install: `npm install -D @spinjs/dev\nnpm install @spinjs/components`,
  init: `npx spin init`,
  projectTree: `vite.config.ts
spin.ts
spin/index.ts
spin/manifest.gen.ts
spin/<brand>/tokens.json
spin/styles.css
.mcp.json`,
  systemFlow: `Theme values: colors, fonts, spacing
  ↓
CSS variables, utility classes, and styles for HTML elements
  ↓
Your app and interactive components`,
  reactEntry: `import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "spin/styles.css";
import App from "./App.tsx";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);`,
  reactScreen: `export default function App() {
  return (
    <main className="mx-auto flex max-w-xl flex-col gap-6 p-8">
      <div className="flex flex-col gap-2">
        <h1>Order fruit delivery</h1>
        <p className="text-muted">
          Name the order, then add it to the weekly run.
        </p>
      </div>
      <label className="flex flex-col gap-2">
        Order name
        <input defaultValue="Weekly fruit box" />
      </label>
      <div className="flex justify-end gap-3">
        <button type="button" className="button-secondary">Save draft</button>
        <button type="button" className="button-primary">Add to run</button>
      </div>
    </main>
  );
}`,
  build: `npm run build`,
  utilitiesOnlyStyles: `@import "@spinjs/dev/reset.css";
@import "@spinjs/dev/theme.css";
@import "@spinjs/dev/utilities.css";`,
  selectivePrimitiveStyles: `@import "@spinjs/dev/reset.css";
@import "@spinjs/dev/theme.css";
@import "@spinjs/dev/primitives/button.css";
@import "@spinjs/dev/primitives/badge.css";
@import "@spinjs/dev/utilities.css";`,
  classPrimitiveMarkup: `<button type="button" className={button({ tone: "primary" })}>
  Save change
</button>`,
  sharedPatterns: `import { Row, Stack } from "@spinjs/spinnaret/runtime";
import { tokens } from "@spinjs/theme/tokens";

const stack = Stack({ gap: tokens.spacing[4] });
const row = Row({ align: "center", gap: tokens.spacing[4] });
const split = Row({ align: "center", justify: "between", gap: tokens.spacing[4] });`,
  copyComponent: `npx spin component copy combobox basic`,
  initAcme: `npx spin init --prefix acme`,
  scaffold: `npm create vite@latest fruit-run -- --template react-ts
cd fruit-run
npm install`,
  componentsEntry: `import "spin/components";`,
  selectCopy: `npx spin component copy select basic`,
  selectScreen: `import { useState } from "react";

const fruits = [
  { value: "apple", label: "Apple" },
  { value: "banana", label: "Banana" },
  { value: "cherry", label: "Cherry" },
];

export default function App() {
  const [value, setValue] = useState<string[]>(["apple"]);
  const current = fruits.find((fruit) => fruit.value === value[0]);

  return (
    <main className="mx-auto flex max-w-xl flex-col gap-6 p-8">
      <div className="flex flex-col gap-2">
        <h1>Order fruit delivery</h1>
        <p className="text-muted">
          {current ? \`Current pick: \${current.label}.\` : "Nothing picked yet."}
        </p>
      </div>
      <label className="flex flex-col gap-2">
        Order name
        <input defaultValue="Weekly fruit box" />
      </label>
      <acme-select-basic
        items={fruits}
        value={value}
        onvalue-change={(event) => setValue(event.detail.value)}
      />
      <div className="flex justify-end gap-3">
        <button type="button" className="button-secondary">Save draft</button>
        <button type="button" className="button-primary">Add to run</button>
      </div>
    </main>
  );
}`,
  migrationScope: `import designSystem from "./spin/index.ts";

export default designSystem({
  include: ["src/checkout/**", "src/account/**", "!src/account/legacy/**"],
});`,
  partBags: `<button {...s.Trigger({ base: button({ tone: "secondary" }), open: ui({ backgroundColor: tokens.color.surface_raised }) })}>
  Options
</button>`,
  studioServe: `npx spin studio`,
  vite: `import { spin } from "@spinjs/dev";

export default {
  plugins: [spin.vite()],
};`,
  entry: `import "spin/styles.css";`,
  declareCss: `// Auto-generated in src/spin-components.d.ts by the bundler plugin
declare module "spin/styles.css";
declare module "spin/components";`,
  baseIntegration: `import spin from "@spinjs/dev/design-system";

export default spin({
  brand: "editorial",
  utilities: ["layout", "spacing"],
});`,
  customDsManifest: `// spin/index.ts (your spin/ dir or design-system package)
import { createDesignSystem } from "@spinjs/dev/design-system";
import manifest from "./manifest.gen.ts";

export default createDesignSystem(manifest);`,
  customDsIntegration: `// spin.ts (app root)
import designSystem from "@acme/design"; // or "./spin/index.ts"

export default designSystem({
  brand: "acme",
  utilities: ["layout", "spacing"],
  include: ["src/**", "!src/legacy/**"],
});`,
  dsExtends: `// spin/index.ts — extend another design system
import { createDesignSystem } from "@spinjs/dev/design-system";
import base from "@acme/base-design";
import manifest from "./manifest.gen.ts";

export default createDesignSystem(manifest, {
  extends: base,
  prefix: "acme",
});`,
  includeNegation: `// spin.ts — govern new app code, leave legacy files alone
import designSystem from "@acme/design";

export default designSystem({
  include: ["!src/legacy/**"],
});`,
  studio: `import { spin } from "@spinjs/dev";

export default {
  plugins: [spin.vite({ studio: false })],
};`,
  rollup: `import { spin } from "@spinjs/dev";

export default {
  plugins: [spin.rollup()],
};`,
  rspack: `import { defineConfig } from "@rspack/cli";
import { spin } from "@spinjs/dev";

export default defineConfig({
  plugins: [spin.rspack()],
});`,
  webpack: `import { spin } from "@spinjs/dev";

export default {
  plugins: [spin.webpack()],
};`,
  rolldown: `import { defineConfig } from "rolldown";
import { spin } from "@spinjs/dev";

export default defineConfig({
  plugins: [spin.rolldown()],
});`,
  esbuild: `import { spin } from "@spinjs/dev";

export const plugins = [spin.esbuild()];`,
  bun: `import { spin } from "@spinjs/dev";

export const plugins = [spin.bun()];`,
  unocss: `import { readFileSync } from "node:fs";
import { defineConfig } from "unocss";
import { spinPreset } from "@spinjs/dev/preset";

const brandTheme = JSON.parse(
  readFileSync(new URL("./spin/acme/tokens.json", import.meta.url), "utf8"),
);

export default defineConfig({
  presets: [spinPreset({ themes: { acme: brandTheme } })],
});`,
  viteOptions: `spin.vite({
  config: "./spin.ts",
  // presets: [presetIcons()], // compose extra UnoCSS presets
  icons: true,
  content: { filesystem: ["src/**/*.{ts,tsx,html}"] },
  // safelist: true, // only for catalog-driven specimens that name classes as data
  studio: true,
});`,
  firstMarkup: `<card class="max-w-md">
  <card-header>
    <card-title>Team workspace</card-title>
    <card-description>Invite collaborators and manage deploy keys.</card-description>
  </card-header>
  <card-content>
    <label>
      Workspace name
      <input type="text" placeholder="Acme Engineering" />
    </label>
  </card-content>
  <card-footer class="justify-end gap-2">
    <button type="button" class={button({ tone: "ghost" })}>Cancel</button>
    <button type="button" class={button({ tone: "primary" })}>Create workspace</button>
  </card-footer>
</card>`,
  dev: `npm run dev`,
  mcpConfig: `{
  "mcpServers": {
    "spin": {
      "command": "npx",
      "args": ["spin", "mcp"]
    }
  }
}`,
} as const;
