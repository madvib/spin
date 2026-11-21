/**
 * Code snippets for the Getting Started subgroup (`/docs/getting-started/*`).
 */
export const GETTING_STARTED_SNIPPETS = {
  install: `npm install -D @spinjs/dev\nnpm install @spinjs/components`,
  init: `npx spin init`,
  studioServe: `npx spin studio`,
  vite: `import { spin } from "@spinjs/dev/vite";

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
  studio: `import { spin } from "@spinjs/dev/vite";

export default {
  plugins: [spin.vite({ studio: false })],
};`,
  rollup: `import { spin } from "@spinjs/dev/vite";

export default {
  plugins: [spin.rollup()],
};`,
  rspack: `import { defineConfig } from "@rspack/cli";
import { spin } from "@spinjs/dev/vite";

export default defineConfig({
  plugins: [spin.rspack()],
});`,
  webpack: `import { spin } from "@spinjs/dev/vite";

export default {
  plugins: [spin.webpack()],
};`,
  rolldown: `import { defineConfig } from "rolldown";
import { spin } from "@spinjs/dev/vite";

export default defineConfig({
  plugins: [spin.rolldown()],
});`,
  esbuild: `import { spin } from "@spinjs/dev/vite";

export const plugins = [spin.esbuild()];`,
  bun: `import { spin } from "@spinjs/dev/vite";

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
  safelist: true,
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
    <button type="button" class="ghost">Cancel</button>
    <button type="button" class="primary">Create workspace</button>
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
