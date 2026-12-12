/**
 * The bundler's virtual modules, served under `bun test`.
 *
 * Outside vite the plugin's resolveId/load never runs, so specs the
 * bundler serves (`spin/icons`) resolve here to the same implementations
 * the virtuals wrap. This is host wiring, not a double: the runtime is
 * what the virtual evaluates to.
 */
import { plugin } from "bun";

plugin({
  name: "spin-virtuals",
  setup(build) {
    build.module("spin/icons", async () => {
      const runtime = await import("@spinjs/spinnaret/runtime");
      return { exports: { icon: runtime.icon }, loader: "object" };
    });
  },
});

plugin({
  name: "spin-solid-browser",
  setup(build) {
    build.onResolve({ filter: /^solid-js$/ }, (args) => {
      if (!args.importer.includes("adapters.test") && !args.importer.endsWith("solid/solid.ts")) {
        return undefined;
      }
      return {
        path: new URL(
          "../packages/components/node_modules/solid-js/dist/dev.js",
          import.meta.url,
        ).pathname,
      };
    });
  },
});
