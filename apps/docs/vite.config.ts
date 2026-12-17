import { resolve } from "node:path";
import { defineConfig, type ConfigEnv, type UserConfig } from "vite";
import solid from "vite-plugin-solid";
import { spin } from "@spinjs/dev/plugin";

import { jibeIsolation, jibeStudio } from "./tooling/plugins/jibe.ts";
import { markdownForAgents } from "./tooling/plugins/markdown-for-agents.ts";

const here = import.meta.dirname!;
const STUDIO_ROOT = resolve(here, "../studio/dist");

export async function docsConfig({ command, mode }: ConfigEnv, inbox = here): Promise<UserConfig> {
  const local =
    command === "serve" && mode === "workbench"
      ? await (await import("../studio/tooling/workbench.ts")).workbench(here, inbox)
      : undefined;
  return {
    server: local && { host: "127.0.0.1", cors: false },
    resolve: {
      alias: [
        { find: /^@spinjs\/kit$/, replacement: resolve(here, "../../internal/kit/src/index.ts") },
        { find: /^@docs\/ui\/(.*)$/, replacement: resolve(here, "src/ui/$1") },
      ],
    },
    plugins: [
      ...(local
        ? [local.host]
        : [jibeIsolation(), jibeStudio({ docsRoot: here, studioRoot: STUDIO_ROOT })]),
      solid(),
      markdownForAgents(),
      spin.vite({
        studio: !!local,
        launcher: false,
        inspection: local?.inspection,
        mount: local?.mount,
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
            ...(local?.inspection.module ? [local.inspection.module] : []),
          ],
          pipeline: {
            include: [/\.(tsx?|spin|html)($|\?)/],
          },
        },
      }),
    ],
  };
}

export default defineConfig(docsConfig);
