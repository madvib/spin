import { resolve } from "node:path";
import { defineConfig } from "vite";
import solid from "vite-plugin-solid";
import presetIcons from "@unocss/preset-icons";
import { spin } from "@spinjs/dev/vite";

import lucide from "@iconify-json/lucide/icons.json" with { type: "json" };
import { jibeIsolation, jibeStudio } from "./tooling/plugins/jibe.ts";
import { markdownForAgents } from "./tooling/plugins/markdown-for-agents.ts";

const here = import.meta.dirname!;
const STUDIO_ROOT = resolve(here, "../studio/dist");

export default defineConfig({
  resolve: {
    alias: {
      "@spinjs/kit": resolve(here, "../../internal/kit/src/index.ts"),
    },
  },
  plugins: [
    jibeIsolation(),
    jibeStudio({ docsRoot: here, studioRoot: STUDIO_ROOT }),
    solid(),
    markdownForAgents(),
    spin.vite({
      studio: false,
      // The docs render the element gallery from data: machine examples and
      // the taxonomy arrive as modules, not markup, so the toolchain's
      // example content is scanned with the app's own sources.
      examples: true,
      // The docs' design system arrives through `spin.ts`.
      // The docs' own compositions live in `spin/shortcuts.json` beside
      // the brands: the build compiles them and the lint judges them from
      // the one table.
      presets: [
        presetIcons({
          extraProperties: { display: "inline-block", "vertical-align": "middle" },
          collections: { lucide } as never,
        }),
      ],
      content: {
        filesystem: [
          resolve(here, "src/**/*.{tsx,ts}"),
          resolve(here, "spin/components/**/*.spin"),
          resolve(here, "../../internal/kit/src/**/*.{tsx,ts}"),
        ],
        pipeline: {
          include: [/\.(tsx?|spin|html)($|\?)/],
        },
      },
    }),
  ],
});
