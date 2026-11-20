/**
 * The project's facts: the marks that make a directory a project, and the
 * files a project is made of.
 *
 * These are facts about a PROJECT, so they live here rather than in the
 * daemon that serves one. A host that wants to know where a project's themes
 * are asks this package; it does not keep its own copy of the answer.
 */

import { designLanguages, isDesignLanguage } from "@spinjs/theme";
import { configScaffoldText } from "./config-text.ts";

/**
 * The directory a project's themes live in, relative to its root.
 *
 * `spin/` rather than `themes/` because the name is the marker: a directory
 * called `spin` at a project root is a claim, and no dependency has one. A
 * `themes/` directory is ambiguous — libraries ship those, unrelated
 * subdirectories have that name, and a scanner that trusts it finds projects
 * that are not projects.
 */
export const PROJECT_DIR = "spin";

export const COMPONENTS_DIR = "spin/components";

/** Root-level integration module filenames, checked in priority order. */
export const INTEGRATION_FILES: readonly string[] = [
  "spin.ts",
  "spin.mts",
  "spin.js",
  "spin.mjs",
];

export const MANIFEST_GEN_FILENAME = "manifest.gen.ts";

/** Design-system entrypoint filenames allowed directly inside `spin/`. */
export const DESIGN_SYSTEM_ENTRY_FILES: readonly string[] = [
  "index.ts",
  "index.mts",
  "index.js",
  "index.mjs",
  MANIFEST_GEN_FILENAME,
];

export function defaultPrefix(packageName?: string): string {
  let base = packageName ?? "";
  const slash = base.lastIndexOf("/");
  if (slash >= 0) base = base.slice(slash + 1);
  let out = base.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  if (out === "" || out === "workspace") out = "app";
  return out;
}

/**
 * The directory a project's saved icons live in, under its own.
 *
 * Inside the project's directory and beside its themes, under a name of
 * their own: the themes listing reads that directory for documents, and a
 * directory of icons sitting among them would be one more thing there that
 * is not a theme. A library is a list of documents too, and it gets its
 * own drawer.
 */
export const ICONS_DIR = "icons";

/**
 * The file a project's own configuration lives in, under its directory.
 *
 * Project facts the plugin options cannot express: the brand, the
 * components directory, the lint strictness, the icon collection. Unknown
 * keys are ignored, and a file that does not parse counts as absent — a
 * half written config must not cost the reader the themes the project has.
 */
export const CONFIG_FILENAME = "config.json";

/**
 * The file a project's own compositions live in, under its themes directory.
 *
 * Each shortcut's name and the classes it expands to, as JSON — the one
 * table the build compiles and the lint judges. A file that does not
 * parse counts as unreadable: the lint stands down rather than guessing,
 * and the build refuses rather than compiling half a table.
 */
export const SHORTCUTS_FILENAME = "shortcuts.json";

export const STYLES_FILENAME = "styles.css";
export const PRIMITIVES_FILENAME = "primitives.json";
export const PRIMITIVES_DIR = "primitives";

/**
 * The file a project's build configuration is written to.
 *
 * The one name `spin init` writes, and the one the report looks for when it
 * says whether a project is wired.
 */
export const UNO_FILENAME = "uno.config.ts";

/**
 * The build configurations a project may keep.
 *
 * The uno configs come first: they are where the preset is wired, and the
 * report asks about them. A project that builds with vite keeps the same
 * declaration in `vite.config.ts`, and a project that keeps its build in its
 * own module says so in `spin.config.ts`. All of them carry the same
 * declaration, so all of them are read.
 */
export const CONFIG_FILES: readonly string[] = [
  "uno.config.ts",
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

/**
 * Whether a text is an uno config that applies spin.
 *
 * Two entry points wire spin, and both count: the encapsulated form
 * (`@spinjs/config`, `spin()`) that `spin init` writes, and the raw form
 * (`@spinjs/preset`, `spinPreset()`) that the escape hatch uses.
 * A detector that knew only one would report a correctly wired project
 * as unwired — which is how this bug shipped, caught by the init test.
 */
export function isWired(text: string): boolean {
  return /@spinjs\/dev|@spinjs\/config|spin\s*\(|spin\.(?:vite|rspack|webpack|rollup|rolldown|esbuild|bun)\s*\(|@spinjs\/preset|spinPreset/.test(
    text,
  );
}

/**
 * The `spin/` directory contents, by design language.
 *
 * `spin init` is a composer: it writes what each piece knows how to write.
 * Keeping the mapping here — rather than inside either package — is what lets
 * a project gain a file later (a `.gitignore`, an entry point) without the
 * theme package learning what a project is.
 *
 * Keys are paths under the themes directory: a brand is a directory, and
 * the brand's identity file is the tokens layer it names first.
 */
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
  const config = configScaffoldText(options.bundler ?? "vite", {
    themesDir: options.themesDir,
  });
  return {
    [`${options.name}/tokens.json`]: options.vendor === true
      ? themeText(options.language)
      : JSON.stringify({ $extends: options.language, modes: ["light", "dark"] }, null, 2) + "\n",
    [config.filename]: config.text,
  };
}

/**
 * A design language as the text written for it.
 *
 * A known language resolves against the shipped registry; anything else
 * throws naming the valid design languages, so `init` never writes a
 * document it does not know.
 */
function themeText(language: string): string {
  if (!isDesignLanguage(language)) {
    throw new Error(
      `unknown design language "${language}" — expected one of ${Object.keys(designLanguages).join(", ")}`,
    );
  }
  return JSON.stringify(designLanguages[language], null, 2) + "\n";
}
