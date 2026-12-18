import { resolve } from "node:path";
import { defineConfig } from "vite";
import solid from "vite-plugin-solid";
import { spin } from "@spinjs/dev/plugin";

const here = import.meta.dirname!;

/**
 * `spin.vite` is the whole toolchain: it globs, generates, and carries the
 * specifier table — no app keeps a copy of the resolution. The reference
 * renders the toolchain's example content that ordinary apps never ship.
 */

export default defineConfig({
  server: {
    // The visual harness writes screenshots under visual/out; watching
    // them reloads the page mid-measurement (destroyed contexts).
    watch: { ignored: ["**/visual/out/**"] },
  },
  plugins: [
    solid(),
    spin.vite({
      examples: true,
      // The reference renders every language, forked by `spin/<brand/>`
      // at this root — the same files the studio edits — so a theme
      // change in the studio re-themes this app. Languages arrive
      // through `spin.ts`, never by silent merge.
      // Example modules carry the tokens (App → primitives registry →
      // package examples). Filesystem scanning reads them directly; the
      // pipeline include admits plain .ts because examples are data
      // modules, not components.
      content: {
        filesystem: [
          resolve(here, "src/**/*.{tsx,ts}"),
        ],
        pipeline: {
          include: [
            /\.(tsx?|spin|html)($|\?)/,
          ],
        },
      },
    }),
  ],
});
