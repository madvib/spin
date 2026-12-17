/** The marks that make a directory a project, and the files it is made of. */

import { designLanguages, isDesignLanguage } from "@spinjs/theme";
import { configScaffoldText } from "./config-text.ts";
export { isWired } from "./config-text.ts";

/** The directory a project's themes live in, relative to its root. */
export const PROJECT_DIR = "spin";

export const COMPONENTS_DIR = `${PROJECT_DIR}/components`;

const MODULE_EXTENSIONS = ["ts", "mts", "js", "mjs"] as const;

/** Root-level integration module filenames, checked in priority order. */
export const INTEGRATION_FILES: readonly string[] = MODULE_EXTENSIONS.map(
  (extension) => `${PROJECT_DIR}.${extension}`,
);

export const MANIFEST_GEN_FILENAME = "manifest.gen.ts";
export const MANIFEST_GEN_JS_FILENAME = "manifest.gen.js";

/** Design-system entrypoint filenames allowed directly inside `spin/`. */
export const DESIGN_SYSTEM_ENTRY_FILES: readonly string[] = [
  ...MODULE_EXTENSIONS.map((extension) => `index.${extension}`),
  MANIFEST_GEN_FILENAME,
  MANIFEST_GEN_JS_FILENAME,
];

export function defaultPrefix(packageName?: string): string {
  let base = packageName ?? "";
  const slash = base.lastIndexOf("/");
  if (slash >= 0) base = base.slice(slash + 1);
  let out = base.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  if (out === "" || out === "workspace") out = "app";
  return out;
}

/** The directory a project's saved icons live in, under its own. */
export const ICONS_DIR = "icons";

export const STYLES_FILENAME = "styles.css";
export const TOKENS_FILENAME = "tokens.json";
export const PRIMITIVES_DIR = "primitives";

/** Legacy Uno config filename; detection still reads it via `CONFIG_FILES`. */
export const UNO_FILENAME = "uno.config.ts";

/** Build configuration filenames a project may keep; all are read for wiring. */
export const CONFIG_FILES: readonly string[] = [
  UNO_FILENAME,
  "uno.config.js",
  "uno.config.mjs",
  "vite.config.ts",
  "vite.config.js",
  "vite.config.mjs",
  "rspack.config.ts",
  "rspack.config.js",
  "webpack.config.js",
  "webpack.config.mjs",
  "rollup.config.js",
  "rollup.config.mjs",
  "rolldown.config.ts",
  "spin.config.ts",
  "spin.config.js",
  "spin.config.mjs",
];

/** Files `spin init` writes under the themes directory, by design language. */
export function initFiles(
  options: {
    readonly name: string;
    readonly language: string;
    readonly bundler?: string;
    readonly themesDir?: string;
    /** Write the design language's full JSON instead of a sparse `$extends` layer. */
    readonly vendor?: boolean;
  },
): Record<string, string> {
  const files: Record<string, string> = {
    [`${options.name}/${TOKENS_FILENAME}`]: options.vendor === true
      ? themeText(options.language)
      : JSON.stringify({ $extends: options.language, modes: ["light", "dark"] }, null, 2) + "\n",
  };
  if (options.bundler !== undefined) {
    const config = configScaffoldText(options.bundler, {
      themesDir: options.themesDir,
    });
    files[config.filename] = config.text;
  }
  return files;
}

/** A known design language as JSON text; unknown names throw. */
function themeText(language: string): string {
  if (!isDesignLanguage(language)) {
    throw new Error(
      `unknown design language "${language}" — expected one of ${Object.keys(designLanguages).join(", ")}`,
    );
  }
  return JSON.stringify(designLanguages[language], null, 2) + "\n";
}
