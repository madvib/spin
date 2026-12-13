import { resolve } from "node:path";
import { defineConfig } from "vite";
import solid from "vite-plugin-solid";
import { spin } from "@spinjs/dev/plugin";

import { jibeIsolation, jibeStudio } from "./tooling/plugins/jibe.ts";
import { markdownForAgents } from "./tooling/plugins/markdown-for-agents.ts";

const here = import.meta.dirname!;
const STUDIO_ROOT = resolve(here, "../studio/dist");

export default defineConfig({
  resolve: {
    alias: [
      { find: /^@spinjs\/kit$/, replacement: resolve(here, "../../internal/kit/src/index.ts") },
      { find: /^@docs\/ui\/(.*)$/, replacement: resolve(here, "src/ui/$1") },
    ],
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
