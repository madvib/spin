import { resolve } from "node:path";
import { defineConfig } from "vite";
import solid from "vite-plugin-solid";
import presetIcons from "@unocss/preset-icons";
import { spin } from "@spinjs/dev/vite";

import lucide from "@iconify-json/lucide/icons.json" with { type: "json" };
const here = import.meta.dirname!;

/**
 * `spin.vite` is the whole toolchain: it globs, generates, and carries the
 * specifier table — no app keeps a copy of the resolution. The reference is
 * a catalog specimen: its pages choose utilities from the catalog and glyphs
 * from the taxonomy at runtime, so it opts into the catalog safelist and the
 * toolchain's example content that ordinary apps never ship.
 */

/**
 * The reference's own compositions live in `spin/shortcuts.json` beside
 * its brands: the build compiles them and the lint judges them from the
 * one table.
 */

export default defineConfig({
  plugins: [
    solid(),
    spin.vite({
      safelist: true,
      examples: true,
      // The reference renders every language, forked by `spin/<brand/>`
      // at this root — the same files the studio edits — so a theme
      // change in the studio re-themes this app. Languages arrive
      // through `spin.ts`, never by silent merge.
      presets: [
        presetIcons({
          extraProperties: { display: "inline-block", "vertical-align": "middle" },
          collections: { lucide } as never,
        }),
      ],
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
