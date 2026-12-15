import { adoption } from "../../src/pages/docs/getting-started/adoption.ts";
import { GETTING_STARTED_SNIPPETS as samples } from "../../src/pages/docs/getting-started/getting-started.snippets.ts";

const code = (lang: string, source: string) => `\`\`\`${lang}\n${source}\n\`\`\``;

export function buildGettingStartedMarkdown(routePath: string): string | undefined {
  switch (routePath) {
    case "/docs/getting-started/paths":
      return adoption.map((step) => `## ${step.title}\n\n${step.text}`).join("\n\n");
    case "/docs/getting-started/quickstart":
      return [
        "## Start with spin init",
        "`spin init` is the easy way in. Interactive init opens a Studio wizard that asks three things: which bundler you use (detected from your project), whether your design system lives in this app or in its own shared package, and which design language to start from. Design languages are starting brands — token files you can replace or extend anytime, not a brand you are locked into. The command below makes the same choices non-interactively:",
        code("bash", samples.initAcme),
        "The brand name determines the generated `acme-ui` imports. The prefix determines the custom element tag. `acme-ui` is not an npm package — Spin provides it from the files init creates.",
        "## Package or directory",
        "Directory (the default) keeps the design system inside this app, in a `spin/` folder, imported as `acme-ui/…`. Package publishes the design system as its own npm package shared across apps, imported by that package's name. The generated modules are the same either way; switching later means moving the `spin/` folder into a package — no screen rewrites.",
        "## Install the two packages",
        "`@spinjs/dev` is build-time only: the bundler plugin, the `spin` CLI, and Studio. `@spinjs/runtime` is the regular dependency your app imports — `ui()`, primitives, and the component runtime.",
        code("bash", samples.install),
        "## Wire your bundler and entry",
        "Add the Spin plugin to your bundler config. With Vite:",
        code("ts", samples.vite),
        "Rollup, Rspack, Webpack, Rolldown, esbuild, and Bun each take the same `spin.<bundler>()` call — see Bundler Setup for every bundler's wiring. Init also leaves a `spin.ts` at the project root; it selects your brand and points at the design system. Your tokens live in `spin/acme/tokens.json`. Import the generated stylesheet once in your entry:",
        code("ts", samples.entry),
        "## Works with your framework",
        "React, Vue, Solid, and Svelte have tested integrations. Anything else that renders HTML and custom elements (Lit, Marko, Riot, plain JavaScript) works the same way: Spin styles ordinary elements, and interactive components register as web components your framework renders like any other element.",
        "## Set up your coding agent",
        "Install the project skill so your agent knows Spin's vocabulary and rules instead of guessing:",
        code("bash", samples.skillInstall),
        "Init also writes an `.mcp.json` wiring the Spin MCP server, so the agent can look up your brand's real tokens, primitives, and components instead of inventing them:",
        code("json", samples.mcpJson),
        "Or hand your agent this prompt and let it do the wiring:",
        code("text", samples.agentPrompt),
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
