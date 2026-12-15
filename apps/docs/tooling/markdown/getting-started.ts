import { adoption } from "../../src/pages/docs/getting-started/adoption.ts";
import { GETTING_STARTED_SNIPPETS as samples } from "../../src/pages/docs/getting-started/getting-started.snippets.ts";

const code = (lang: string, source: string) => `\`\`\`${lang}\n${source}\n\`\`\``;

export function buildGettingStartedMarkdown(routePath: string): string | undefined {
  switch (routePath) {
    case "/docs/getting-started/paths":
      return adoption.map((step) => `## ${step.title}\n\n${step.text}`).join("\n\n");
    case "/docs/getting-started/quickstart":
      return [
        "## Start with Vite",
        "Use Node.js 22.12 or newer. For plain TypeScript, start in a new directory:",
        code("bash", samples.setup),
        "For React, start in a fresh Vite React 19 TypeScript app instead. Run the following from the app root in either case:",
        code("bash", `${samples.install}\n${samples.initAcme}`),
        "The brand name determines the generated `acme-ui` imports. The prefix determines the custom element tag. `acme-ui` is not an npm package.",
        "## Plain TypeScript",
        "Create `index.html`:",
        code("html", samples.vanillaHtml),
        "Create `src/main.ts`:",
        code("ts", samples.vanillaScreen),
        "## React 19",
        "Replace `src/main.tsx`:",
        code("tsx", samples.reactEntry),
        "Replace `src/App.tsx`:",
        code("tsx", samples.reactScreen),
        "## Add the fruit picker",
        "Run `npm run dev`. Change the order name and reset it to Weekly fruit box. Then stop the server and copy the select into `spin/components/select/basic.spin`:",
        code("bash", samples.selectCopy),
        "For plain TypeScript, replace `src/main.ts`:",
        code("ts", samples.vanillaSelectScreen),
        "For React, add this import before rendering in `src/main.tsx`:",
        code("ts", samples.componentsEntry),
        "Replace `src/App.tsx`:",
        code("tsx", samples.selectScreen),
        "Restart `npm run dev`, choose Banana and check the current pick. Open Studio to preview a different primary color. To test the build check, change the button tone to `primray`, run `npm run build`, then restore `primary` and build again.",
      ].join("\n\n");
    case "/docs/getting-started/install":
      return [
        "## Install",
        code("bash", `${samples.install}\nnpx spin init`),
        "The initializer adds the plugin. Import the stylesheet once in the app entry, using your brand name in place of `acme` or your configured `specifierPrefix` in place of `acme-ui`:",
        code("ts", samples.entry),
        "## Manual configuration",
        "If you skipped the initializer, select a built-in brand in `spin.ts` and import `minimal-ui/styles.css` for this example:",
        code("ts", samples.baseIntegration),
        "Add one plugin to your existing bundler setup. Keep the rest of your TypeScript and CSS configuration. For Bun and esbuild, pass the exported plugins to your build function.",
        ...(["vite", "rspack", "webpack", "rollup", "rolldown", "esbuild", "bun"] as const).map(
          (name) => `### ${name}\n\n${code("ts", samples[name])}`,
        ),
        "Run your dev server or build to generate `src/spin-components.d.ts`. Edit `spin.ts` and your brand’s token files, not the generated declarations or manifest.",
      ].join("\n\n");
  }
}
