export const GETTING_STARTED_SNIPPETS = {
  install: `npm install -D @spinjs/dev
npm install @spinjs/runtime`,
  entry: `import "acme-ui/styles.css";`,
  initAcme: `npx spin init --yes --name acme --prefix acme --bundler vite --linter none`,
  skillInstall: `npx spin skill install`,
  mcpJson: `{
  "mcpServers": {
    "spin": { "command": "npx", "args": ["spin", "mcp"] }
  }
}`,
  agentPrompt: `Set up Spin in this project:
1. Install @spinjs/dev as a dev dependency and
   @spinjs/runtime as a dependency.
2. Run \`spin init\` (directory layout, my existing bundler)
   and keep its generated files.
3. Import my brand stylesheet once in the entry file
   (e.g. "acme-ui/styles.css" — use the prefix init chose).
4. Style with ui() and primitives from my brand package
   (e.g. acme-ui/primitives and acme-ui/tokens). No raw CSS,
   no hardcoded hex values, no class-name assembly.
5. Verify with the production build and fix any Spin
   errors it reports.`,
  vite: `import { spin } from "@spinjs/dev/plugin";

export default {
  plugins: [spin.vite()],
};`,
  baseIntegration: `import spin from "@spinjs/dev/design-system";

export default spin({ brand: "minimal" });`,
  rollup: `import { spin } from "@spinjs/dev/plugin";

export default {
  plugins: [spin.rollup()],
};`,
  rspack: `import { defineConfig } from "@rspack/cli";
import { spin } from "@spinjs/dev/plugin";

export default defineConfig({
  plugins: [spin.rspack()],
});`,
  webpack: `import { spin } from "@spinjs/dev/plugin";

export default {
  plugins: [spin.webpack()],
};`,
  rolldown: `import { defineConfig } from "rolldown";
import { spin } from "@spinjs/dev/plugin";

export default defineConfig({
  plugins: [spin.rolldown()],
});`,
  esbuild: `import { spin } from "@spinjs/dev/plugin";

export const plugins = [spin.esbuild()];`,
  bun: `import { spin } from "@spinjs/dev/plugin";

export const plugins = [spin.bun()];`,
  studioServe: `npx spin studio`,
  viteOptions: `import { spin } from "@spinjs/dev/plugin";

export default {
  plugins: [spin.vite({ studio: false })],
};`,
} as const;
