import { createUnplugin, type UnpluginOptions } from "unplugin";
import { createRequire } from "node:module";
import { spinComponentsStage } from "@spinjs/build";
import { installNativeOxcParser } from "@spinjs/spinnaret/node-parser";
import { spinStylesheetStage } from "./stylesheet-stage.ts";
import type { SpinPluginOptions } from "./project-sources.ts";

installNativeOxcParser();

export const spin = createUnplugin<SpinPluginOptions | undefined, true>(
  (options = {}, meta) => {
    const opts = options ?? {};
    const stages: UnpluginOptions[] = [];
    let hasComponents = true;
    if (import.meta.url.startsWith("file:")) {
      try {
        createRequire(import.meta.url).resolve("@spinjs/spin/compiler");
      } catch {
        hasComponents = false;
      }
    }
    if (hasComponents) {
      stages.push(
        spinComponentsStage({
          prefix: opts.prefix,
          specifierPrefix: opts.specifierPrefix,
          stylesheetStage: true,
          ...(opts.inspection?.module === undefined
            ? {}
            : { inspectionModule: opts.inspection.module }),
          physicalComponents: meta?.framework === "webpack" || meta?.framework === "rspack",
        }),
      );
    }
    stages.push(spinStylesheetStage({ ...opts, componentsStage: hasComponents }, meta?.framework));
    return stages;
  },
);
