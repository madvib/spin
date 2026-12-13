/**
 * The bundler's virtual modules, served under `bun test`.
 *
 * Outside vite the plugin's resolveId/load never runs, so specs the
 * bundler serves (`spin/icons`, `spin/tokens`) resolve here to the same
 * implementations the virtuals wrap. This is host wiring, not a double:
 * the runtime is what the virtual evaluates to. `spin/tokens` is rebuilt
 * here from the importer's own project themes (integration over disk
 * brands, reverse-merge first-brand-wins) exactly as the stylesheet
 * stage merges them, so tests read the tokens the app paints with.
 */
import { plugin } from "bun";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";

plugin({
  name: "spin-virtuals",
  setup(build) {
    build.module("spin/icons", async () => {
      const runtime = await import("@spinjs/spinnaret/runtime");
      return { exports: { icon: runtime.icon }, loader: "object" };
    });
    build.module("spin/tokens", async () => {
      // Module factories receive no importer, and bun test loads one
      // instance per process: the consumer here is Studio's lib tests,
      // so the virtual serves the Studio project's tokens (resolved from
      // this file's location). Other apps' tokens arrive through their
      // bundler plugins in builds and e2e, never through bun test.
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
  const { loadProjectBrand } = await import("@spinjs/server/project");
  const { loadSpinIntegration, cachedIntegration } = await import("@spinjs/server/project");
  const { expandExtends, generateTokens, mergeThemeDocuments, parseTokens, stripTokenTypes } =
    await import("@spinjs/theme");
  const disk = await loadProjectBrand(root).catch(() => undefined);
  await loadSpinIntegration(root).catch(() => undefined);
  const loaded = cachedIntegration(root);
  const moduleIntegration =
    loaded !== undefined && (loaded.source === "module" || loaded.source === "explicit")
      ? loaded.integration
      : undefined;
  const themes = { ...moduleIntegration?.themes, ...(disk?.themes ?? {}) };
  if (Object.keys(themes).length === 0) return undefined;
  let merged: Parameters<typeof mergeThemeDocuments>[0] = {};
  for (const name of Object.keys(themes).reverse()) {
    merged = mergeThemeDocuments(merged, expandExtends(themes[name] as never));
  }
  const parsed = parseTokens(merged as never);
  if (!parsed.ok) return undefined;
  const contents = stripTokenTypes(generateTokens(parsed.tree));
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
