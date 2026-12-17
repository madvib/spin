import { resolve } from "node:path";
import { build } from "vite";
import solid from "vite-plugin-solid";
import { spin } from "@spinjs/dev/plugin";
import { kit } from "@spinjs/kit/design-system";

const studio = resolve(import.meta.dirname, "..");

const bundle = await build({
  root: studio,
  configFile: false,
  publicDir: false,
  logLevel: "error",
  resolve: { conditions: ["browser", "production", "module"] },
  define: { "process.env.NODE_ENV": JSON.stringify("production") },
  plugins: [
    spin.vite({
      studio: false,
      themes: kit().themes,
      content: {
        filesystem: [
          "src/workbench/**/*.{tsx,ts}",
          "spin/components/{inspect-tools,color-picker-inline}.spin",
        ],
      },
    }),
    solid(),
  ],
  build: {
    write: true,
    outDir: "dist/workbench",
    emptyOutDir: true,
    lib: {
      entry: resolve(studio, "src/workbench/entry.tsx"),
      formats: ["es"],
      fileName: () => "workbench.js",
      cssFileName: "workbench",
    },
  },
});

for (const result of [bundle].flat()) {
  if (!("output" in result)) continue;
  for (const entry of result.output) console.log(`dist/workbench/${entry.fileName}`);
}
