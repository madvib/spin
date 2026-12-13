import { createUnplugin, type UnpluginOptions } from "unplugin";
import { createRequire } from "node:module";
import { spinComponentsStage } from "@spinjs/build";
import { installNativeOxcParser } from "@spinjs/spinnaret/node-parser";
import { spinStylesheetStage } from "./stylesheet-stage.ts";
import type { SpinPluginOptions } from "./project-sources.ts";

installNativeOxcParser();

/**
 * The single plugin a spin app wires: `spin.vite()`.
 *
 * One call, two stages: the `.spin → define()` components transform and the
 * stylesheet + dev chrome. Both run `pre`: the transform must claim `.spin`
 * before the bundler parses it, and the stylesheet stage must claim a relative
 * `../spin/styles.css` before Vite's core resolver turns it into a raw CSS
 * import. They stay separate because they own different files, not phases.
 *
 * The components stage is present only when `@spinjs/runtime` is
 * installed: a preset-only app (React, Solid, raw CSS) wires the same
 * plugin and gets the stylesheet without the transform. This try-resolve
 * is the composition root's single detection point — nothing else in
 * the tree asks what is installed.
 */
export const spin = createUnplugin<SpinPluginOptions | undefined, true>(
  (options = {}, meta) => {
    const stages: UnpluginOptions[] = [];
    let hasComponents = true;
    if (import.meta.url.startsWith("file:")) {
      try {
        createRequire(import.meta.url).resolve("@spinjs/runtime/compiler");
      } catch {
        hasComponents = false;
      }
    }
    if (hasComponents) {
      stages.push(
        spinComponentsStage({
          prefix: options.prefix,
          specifierPrefix: options.specifierPrefix,
          physicalComponents: meta.framework === "webpack" || meta.framework === "rspack",
        }),
      );
    }
    stages.push(spinStylesheetStage({ ...options, componentsStage: hasComponents }));
    return stages;
  },
);
