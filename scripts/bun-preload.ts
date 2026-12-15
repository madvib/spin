/** Studio’s generated imports under bun test, where the Vite plugin does not run. */
import { plugin } from "bun";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";

plugin({
  name: "spin-virtuals",
  setup(build) {
    build.module("studio-ui/icons", async () => {
      const runtime = await import("@spinjs/spinnaret/runtime");
      return { exports: { icon: runtime.icon }, loader: "object" };
    });
    build.module("studio-ui/tokens", async () => {
      const studioRoot = join(dirname(import.meta.path), "..", "apps", "studio");
      const contents = await tokensModuleFor(studioRoot);
      const tokens =
        contents === undefined
          ? {}
          : new Function(`${contents.replace("export const tokens =", "return")}`)();
      return { exports: { tokens }, loader: "object" as const };
    });
  },
});

const tokensByRoot = new Map<string, string>();

async function tokensModuleFor(root: string): Promise<string | undefined> {
  const cached = tokensByRoot.get(root);
  if (cached !== undefined) return cached;
  const { brandTokenModule, loadProjectBrand, loadSpinIntegration } = await import("@spinjs/server/project");
  const { stripTokenTypes } = await import("@spinjs/theme");
  const { integration } = await loadSpinIntegration(root);
  const disk = await loadProjectBrand(root);
  const tokens = brandTokenModule({ ...integration.themes, ...disk.themes }, []);
  if (tokens === undefined) return undefined;
  const contents = stripTokenTypes(tokens.source);
  tokensByRoot.set(root, contents);
  return contents;
}

plugin({
  name: "spin-solid-browser",
  setup(build) {
    build.onResolve({ filter: /^solid-js$/ }, (args) => {
      if (!args.importer.includes("adapters.test") && !args.importer.endsWith("solid/solid.ts")) {
        return undefined;
      }
      return {
        path: new URL(
          "../packages/runtime/node_modules/solid-js/dist/dev.js",
          import.meta.url,
        ).pathname,
      };
    });
  },
});
