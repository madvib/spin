export const GETTING_STARTED_SNIPPETS = {
  install: `npm install -D @spinjs/dev
npm install @spinjs/spin`,
  entry: `import "@<your-design-system>/styles.css";`,
  vite: `import { spin } from "@spinjs/dev/plugin";

export default {
  plugins: [spin.vite()],
};`,
  baseIntegration: `import designSystem from "./spin/index.ts";

export default designSystem({ brand: "your-brand" });`,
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
  esbuild: `import { build } from "esbuild";
import { spin } from "@spinjs/dev/plugin";

await build({
  entryPoints: ["src/main.ts"],
  bundle: true,
  outdir: "dist",
  plugins: [spin.esbuild()],
});`,
  bun: `import { spin } from "@spinjs/dev/plugin";

await Bun.build({
  entrypoints: ["./src/main.ts"],
  outdir: "./dist",
  target: "browser",
  plugins: [spin.bun()],
});`,
  viteOptions: `import { spin } from "@spinjs/dev/plugin";

export default {
  plugins: [spin.vite({ studio: false })],
};`,
} as const;

const samples = GETTING_STARTED_SNIPPETS;

function code(file: string, source: string, lang = "ts"): string {
  return `\`\`\`${lang} title="${file}"\n${source}\n\`\`\``;
}

const scriptNote = `Use your own entry point and output directory. If Studio created \`spin.config.ts\`, import its \`plugins\` array and pass it to the build instead of adding Spin again. With a JavaScript entry, link the emitted CSS from your HTML as well as loading the script.`;

export const bundlers = [
  {
    id: "vite",
    name: "Vite",
    text: `${code("vite.config.ts", samples.vite)}

Vite handles the CSS import. During development the plugin also serves Studio by default. Use \`spin.vite({ studio: false })\` to run the app without Studio.`,
  },
  {
    id: "rspack",
    name: "Rspack",
    text: `${code("rspack.config.ts", samples.rspack)}

Keep your Rspack rules for TypeScript and CSS. The generated stylesheet goes through the same CSS handling as other imports in your app.`,
  },
  {
    id: "webpack",
    name: "webpack",
    text: `${code("webpack.config.mjs", samples.webpack)}

Your webpack rules must handle the generated stylesheet. If you use \`css-loader\`, pair it with a loader that puts the styles on the page or extracts a stylesheet your page loads.`,
  },
  {
    id: "rollup",
    name: "Rollup",
    text: `${code("rollup.config.mjs", samples.rollup)}

Keep your plugins for package resolution, TypeScript and CSS. Put Spin before the CSS plugin so it can supply the stylesheet that plugin processes.`,
  },
  {
    id: "rolldown",
    name: "Rolldown",
    text: `${code("rolldown.config.ts", samples.rolldown)}

Keep your CSS handler and match Rolldown’s \`moduleTypes\` setting for \`.css\` to its output. For example, a plugin that transforms CSS into JavaScript needs \`moduleTypes: { ".css": "js" }\`.`,
  },
  { id: "esbuild", name: "esbuild", text: `${code("build.ts", samples.esbuild)}\n\n${scriptNote}` },
  { id: "bun", name: "Bun", text: `${code("build.ts", samples.bun)}\n\n${scriptNote}` },
];

export const setup = [
  {
    id: "packages",
    title: "Install Spin in the app",
    text: `The plugin reads your design system and the styles you use in your source code. It generates a stylesheet that your app imports like any other CSS file.

If you used the [Quickstart](/docs/getting-started/quickstart), follow **Action required** in Studio and skip the steps it already completed. For a manual setup, install the build tools as a development dependency and the UI library as an app dependency:

${code("Terminal", samples.install, "bash")}`,
  },
  {
    id: "wire",
    title: "Add the plugin to your build",
    text: `Choose the tool that bundles your browser app, regardless of which package manager you use. Add Spin to its existing plugins. Keep your framework configuration, entry points and output settings.`,
    bundlers,
  },
  {
    id: "integration",
    title: "Choose a design system in spin.ts",
    text: `The bundler configuration loads the plugin. At the app root, \`spin.ts\` imports your design system and selects one of its brands.

If Studio created \`spin.ts\`, keep it. For a [local design system](/docs/getting-started/design-systems) in \`spin/\`, the file looks like this:

${code("spin.ts", samples.baseIntegration)}

Replace \`your-brand\` with the name of your brand’s directory under \`spin/\`. If you [share a design system across apps](/docs/getting-started/design-systems#share-the-system-across-apps), import its package instead of \`./spin/index.ts\`.

By default, Spin checks the whole project and rejects direct imports of ordinary project CSS in checked paths. If you’re migrating one screen, [set \`include\` in spin.ts](/docs/getting-started/paths#build) to keep legacy stylesheets outside those checks.`,
  },
  {
    id: "entry",
    title: "Load the stylesheet once",
    text: `Import the generated stylesheet where your app loads global CSS. Replace \`@<your-design-system>\` with your design system’s import name.

${code("src/main.ts", samples.entry)}

The import stays the same when you switch brands in \`spin.ts\` or change the design language a brand extends.`,
  },
  {
    id: "verify",
    title: "Check the production build",
    text: `Run your usual build and serve its output. Inspect an element styled with \`ui()\` in the browser. Its generated class should have a matching CSS rule in the Styles panel.

If the build can’t resolve \`styles.css\`, check that the build runs the plugin and the import matches the design system in \`spin.ts\`. If the class is present but its rule is missing, check that the page loads the CSS your bundler emitted. For errors in the style call itself, see [Build checks & lints](/docs/tooling/lints).`,
  },
];
