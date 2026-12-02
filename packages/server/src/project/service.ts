/**
 * The project's operations: every answer a project root can give.
 *
 * Every operation takes the root it is about. There is no global here, and no
 * bound root: a process that serves many projects resolves the root per call,
 * and an operation never reads one that was not named.
 *
 * The filesystem is reached through dynamic imports. The daemon's client is
 * bundled for the browser, and a `node:` import at the top of this module
 * would follow it into a bundle that must never touch a disk.
 */

import type { ProjectConfiguration } from "./types.ts";
import { configScaffoldText, wireConfigText } from "./config-text.ts";
import { writeProjectComponentsDts } from "./components.ts";
import { defaultStylesCss } from "./primitives.ts";
import {
  COMPONENTS_DIR,
  CONFIG_FILES,
  defaultPrefix,
  initFiles,
  isWired,
  PRIMITIVES_FILENAME,
  PROJECT_DIR,
  SHORTCUTS_FILENAME,
  STYLES_FILENAME,
} from "./facts.ts";
import { listIcons, readIcon, removeIcon, writeIcon } from "./icons.ts";
import { installProjectSkills, resolveSkillDir } from "./skill.ts";
import {
  copyBrandDirectory,
  createBrand,
  getBrand,
  renameBrand,
  setBrandDesignLanguage,
  setBrandPalette,
  setBrandType,
} from "./brand-service.ts";
import type {
  InitProjectOptions,
  ProjectDesignSystem,
  ProjectFacet,
  ProjectReport,
  ProjectTheme,
  WriteResult,
} from "./schema.ts";

/**
 * The rules an oxlint scaffold carries, all on error.
 *
 * `closed-vocabulary` is a foundation mirror: an editor-speed echo of the
 * build's hard gate. Removing it from lint config leaves build safety intact.
 */
const SPIN_OXLINT_RULES: Record<string, string> = {
  "spin/closed-vocabulary": "error",
  "spin/no-redundant-class": "error",
  "spin/prefer-theme-value": "error",
  "spin/no-unpaired-ink": "error",
  "spin/no-handwritten-tokens": "error",
};

/**
 * The linter a root already uses, by its config files then its deps.
 *
 * A `.oxlintrc.json` on disk wins: it is the config the project runs.
 * Otherwise the manifest's dependencies say what the project installs.
 * Nothing found answers `undefined` — the caller, not the probe, decides
 * the default — so a greenfield temp dir never invents a linter.
 */
export async function detectLinter(root: string): Promise<"oxlint" | "eslint" | undefined> {
  const { readdir, readFile } = await import("node:fs/promises");
  const { join } = await import("node:path");
  try {
    const names = await readdir(root);
    if (names.includes(".oxlintrc.json")) return "oxlint";
    if (
      names.some(
        (name) =>
          name === "eslint.config.js" ||
          name === "eslint.config.mjs" ||
          name === "eslint.config.cjs" ||
          name === "eslint.config.ts",
      )
    ) {
      return "eslint";
    }
    let manifest: {
      dependencies?: Record<string, string>;
      devDependencies?: Record<string, string>;
    };
    try {
      manifest = JSON.parse(await readFile(join(root, "package.json"), "utf8"));
    } catch {
      return undefined;
    }
    const deps = { ...manifest.dependencies, ...manifest.devDependencies };
    if ("oxlint" in deps) return "oxlint";
    if ("eslint" in deps) return "eslint";
  } catch {
    // Unreadable root: the caller decides the default.
  }
  return undefined;
}

/**
 * The `.oxlintrc.json` a fresh project keeps: what it had, plus the spin
 * plugin and the spin rules. Existing keys survive — a configured rule
 * override stays the author's, never the scaffold's.
 */
function withSpinOxlint(existing: unknown): Record<string, unknown> {
  const config =
    typeof existing === "object" && existing !== null && !Array.isArray(existing)
      ? { ...(existing as Record<string, unknown>) }
      : {};
  const plugins: unknown[] = Array.isArray(config["jsPlugins"]) ? [...config["jsPlugins"]] : [];
  const installed = plugins.some((entry) =>
    entry === "@spinjs/dev/diagnostics" ||
    (typeof entry === "object" && entry !== null && "specifier" in entry &&
      entry.specifier === "@spinjs/dev/diagnostics"),
  );
  if (!installed) plugins.push("@spinjs/dev/diagnostics");
  config["jsPlugins"] = plugins;
  const rules =
    typeof config["rules"] === "object" &&
    config["rules"] !== null &&
    !Array.isArray(config["rules"])
      ? { ...(config["rules"] as Record<string, unknown>) }
      : {};
  for (const [rule, severity] of Object.entries(SPIN_OXLINT_RULES)) {
    if (!(rule in rules)) rules[rule] = severity;
  }
  config["rules"] = rules;
  return config;
}

/** The `eslint.config.mjs` a fresh project keeps: the spin preset. */
const SPIN_ESLINT_CONFIG = `import spin from "@spinjs/dev/eslint";

export default [...spin.configs.recommended];
`;

async function readOxlintConfig(root: string): Promise<unknown> {
  const { readFile } = await import("node:fs/promises");
  const { join } = await import("node:path");
  let text: string;
  try {
    text = await readFile(join(root, ".oxlintrc.json"), "utf8");
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") return undefined;
    throw new Error("Cannot read .oxlintrc.json; fix its permissions before running spin init.", { cause: error });
  }
  let config: unknown;
  try {
    config = JSON.parse(text);
  } catch (error) {
    throw new Error("Cannot merge .oxlintrc.json; use strict JSON or configure the Spin plugin manually.", { cause: error });
  }
  if (typeof config !== "object" || config === null || Array.isArray(config)) {
    throw new Error("Cannot merge .oxlintrc.json; the config must be a JSON object.");
  }
  if ("jsPlugins" in config && !Array.isArray(config.jsPlugins)) {
    throw new Error("Cannot merge .oxlintrc.json; jsPlugins must be an array.");
  }
  if ("rules" in config && (typeof config.rules !== "object" || config.rules === null || Array.isArray(config.rules))) {
    throw new Error("Cannot merge .oxlintrc.json; rules must be an object.");
  }
  return config;
}

/**
 * Scaffolds the linter config and the project skill a fresh project keeps.
 * Linter files land only for the effective linter; an existing eslint
 * config is never rewritten. The skill lands only when asked.
 */
async function scaffoldLinterAndSkill(
  root: string,
  options: {
    linter: "oxlint" | "eslint" | "none";
    skill: boolean;
    skillDir?: string;
    brandSkill?: boolean;
    brandDir: string;
  },
): Promise<void> {
  const { readdir, writeFile } = await import("node:fs/promises");
  const { join } = await import("node:path");
  if (options.linter === "oxlint") {
    const path = join(root, ".oxlintrc.json");
    const existing = await readOxlintConfig(root);
    await writeFile(path, JSON.stringify(withSpinOxlint(existing), null, 2) + "\n", "utf8");
  } else if (options.linter === "eslint") {
    const names = await readdir(root).catch(() => [] as string[]);
    const hasConfig = names.some(
      (name) =>
        name === "eslint.config.js" ||
        name === "eslint.config.mjs" ||
        name === "eslint.config.cjs" ||
        name === "eslint.config.ts",
    );
    if (!hasConfig) {
      await writeFile(join(root, "eslint.config.mjs"), SPIN_ESLINT_CONFIG, "utf8");
    }
  }
  if (options.skill) {
    const installed = await installProjectSkills({
      root,
      skillDir: options.skillDir ?? ".agents/skills",
      general: true,
      brandSkill: options.brandSkill === true,
      brandDir: options.brandDir,
    });
    if (installed.error !== null) throw new Error(installed.error);
  }
}

/** The project's configured themes directory, resolved to the filesystem. */
async function themesDirOf(
  root: string,
): Promise<{ path: string; file: boolean; display: string }> {
  const { resolveProjectDir } = await import("./resolve-dir.ts");
  let value = PROJECT_DIR;
  try {
    value = (await readConfiguration(root)).themesDir || PROJECT_DIR;
  } catch {
    value = PROJECT_DIR;
  }
  const resolved = await resolveProjectDir(root, value, "themes");
  return { ...resolved, display: value };
}
/** The build configs — the ones where spin may be wired. */
const BUILD_CONFIGS: readonly string[] = CONFIG_FILES;

/**
 * The brand layer a project builds on: the integration it declares.
 *
 * Only an explicit or `spin.ts` integration contributes a brand layer;
 * the local disk forks it by name, matching the plugin. An embedded
 * project serves its own disk themes and has no separate brand above it.
 */
async function brandLayer(root: string): Promise<Record<string, unknown>> {
  const { loadSpinIntegration, cachedIntegration } = await import("./integration.ts");
  await loadSpinIntegration(root);
  const loaded = cachedIntegration(root);
  if (
    loaded === undefined ||
    (loaded.source !== "module" && loaded.source !== "explicit") ||
    Object.keys(loaded.integration.themes).length === 0
  ) {
    return {};
  }
  return { ...loaded.integration.themes };
}

/** A theme document as the text written for it. */
function themeJson(document: unknown): string {
  return JSON.stringify(document, null, 2) + "\n";
}

/** Whether a path is there. */
async function exists(path: string): Promise<boolean> {
  const { access } = await import("node:fs/promises");
  try {
    await access(path);
    return true;
  } catch {
    return false;
  }
}

/** Brand mutations keep the generated manifest in step with the code that declares them. */
async function refreshDesignSystemManifest(root: string): Promise<void> {
  const { existsSync } = await import("node:fs");
  const { join } = await import("node:path");
  const spinDir = join(root, PROJECT_DIR);
  if (!existsSync(join(spinDir, "index.ts")) && !existsSync(join(spinDir, "manifest.gen.ts")))
    return;
  // Disk-bound module: a static import would pull node: into the browser bundle.
  const { writeDesignSystemManifest } = await import("./design-system.ts");
  await writeDesignSystemManifest(spinDir);
}

/**
 * The file a theme name reads and writes: the brand directory's tokens.
 *
 * Only brand directories serve themes: a name is served when
 * `spin/<name>/tokens.json` is there, and nothing else is.
 */
async function themeFile(dir: string, name: string): Promise<string | null> {
  const { join } = await import("node:path");
  const { stat } = await import("node:fs/promises");
  const brand = join(dir, name, "tokens.json");
  try {
    if ((await stat(join(dir, name))).isDirectory() && (await exists(brand))) {
      return brand;
    }
  } catch {
    // No brand by that name.
  }
  return null;
}

/**
 * What a root holds: the project's report.
 *
 * One walk, because `detect` and `current` differ only in which root they
 * examine, and a second copy of this walk would be a second place for the
 * notions of "has spin", "has uno", "is wired" to drift.
 *
 * The uno config is where the preset is wired, so it answers the other half
 * of "is this a spin project" without being the mark of one: a project can
 * hold themes it has not wired up yet.
 */
async function packageNameNear(dir: string): Promise<string | undefined> {
  const { readFile } = await import("node:fs/promises");
  const { dirname, join, resolve } = await import("node:path");
  let current = resolve(dir);
  for (let depth = 0; depth < 3; depth++) {
    try {
      const pkg = JSON.parse(await readFile(join(current, "package.json"), "utf8")) as {
        name?: unknown;
      };
      if (typeof pkg.name === "string" && pkg.name.length > 0) return pkg.name;
    } catch {
      // Walk up one level (e.g. `<pkg>/spin` -> `<pkg>/package.json`).
    }
    const parent = dirname(current);
    if (parent === current) break;
    current = parent;
  }
  return undefined;
}

export async function detectProject(root: string): Promise<ProjectReport> {
  const { readdir, readFile, stat } = await import("node:fs/promises");
  const { join, basename, isAbsolute, relative, resolve } = await import("node:path");
  const { existsSync } = await import("node:fs");
  const { findIntegrationFile, loadSpinIntegration } = await import("./integration.ts");
  const absRoot = resolve(root);
  const { path: here, file } = await themesDirOf(root);
  const hasSpinDir = existsSync(here);
  const integrationPath = findIntegrationFile(absRoot);
  const hasSpin = hasSpinDir || integrationPath !== null;
  let themes: string[] = [];
  if (hasSpinDir) {
    if (file) {
      themes = basename(here).endsWith(".json") ? [basename(here)] : [];
    } else {
      try {
        const entries = await readdir(here);
        const listed: string[] = [];
        for (const entry of entries) {
          // A brand directory reads as its name: the build serves the
          // composed layers under it, so the report names the brand.
          // Anything else the shape does not name is unlisted.
          try {
            const full = join(here, entry);
            if ((await stat(full)).isDirectory() && existsSync(join(full, "tokens.json"))) {
              listed.push(entry);
            }
          } catch {
            // Not a brand: unlisted, like an unreadable file.
          }
        }
        themes = listed.sort();
      } catch {
        themes = [];
      }
    }
  }
  const wiredName = BUILD_CONFIGS.find((name) => existsSync(join(root, name)));
  let wired = false;
  if (wiredName !== undefined) {
    try {
      const text = await readFile(join(root, wiredName), "utf8");
      wired = isWired(text);
    } catch {
      wired = false;
    }
  }

  const loaded = hasSpin ? await loadSpinIntegration(absRoot).catch(() => undefined) : undefined;
  const integration = loaded?.integration;
  const dsRoot =
    integration?.dsRoot !== undefined && integration.dsRoot !== ""
      ? resolve(absRoot, integration.dsRoot)
      : undefined;
  const dsOutsideRoot =
    dsRoot !== undefined &&
    (() => {
      const rel = relative(absRoot, dsRoot).replace(/\\/g, "/");
      return rel === ".." || rel.startsWith("../") || isAbsolute(rel);
    })();
  const isConsumer = loaded?.source === "module" && dsOutsideRoot;
  const role: "design-system" | "consumer" = isConsumer ? "consumer" : "design-system";
  const integrationFile =
    integrationPath === null ? null : relative(absRoot, integrationPath).replace(/\\/g, "/");

  let designSystem: ProjectDesignSystem | undefined;
  if (isConsumer && dsRoot !== undefined) {
    const name = (await packageNameNear(dsRoot)) ?? basename(dsRoot);
    designSystem = { name, root: dsRoot, external: true };
  } else if (hasSpin) {
    const localDsRoot = dsRoot ?? (hasSpinDir ? here : null);
    const usesBuiltinStarter =
      loaded?.source === "module" && dsRoot === undefined && themes.length === 0;
    const name = usesBuiltinStarter
      ? "@spinjs/dev/design-system"
      : ((await packageNameNear(absRoot)) ?? basename(absRoot));
    designSystem = { name, root: localDsRoot, external: false };
  }

  const policy = {
    ...(integration?.brand === undefined ? {} : { brand: integration.brand }),
    ...(integration?.utilities === undefined
      ? {}
      : {
          utilities: integration.utilities === "*" ? ("*" as const) : [...integration.utilities],
        }),
    ...(integration?.strictness === undefined ? {} : { strictness: integration.strictness }),
    ...(integration?.include === undefined ? {} : { include: [...integration.include] }),
    ...(integration?.prefix === undefined ? {} : { prefix: integration.prefix }),
  };

  return {
    root,
    spin: hasSpin,
    uno: wiredName !== undefined,
    wired,
    themes,
    topology: {
      role,
      writable: role === "design-system",
      integrationFile,
      ...(designSystem === undefined ? {} : { designSystem }),
      policy,
    },
  };
}

/**
 * The project a host serves.
 *
 * The same report {@link detectProject} gives: the difference is the root,
 * not the question. A host that serves one project asks about the root it
 * holds; a client that names a root asks about that one. One walk, so the
 * two cannot drift.
 */
export const currentProject = detectProject;

/**
 * Makes a project: the themes directory, a first theme, and the build
 * configuration that wires spin in.
 *
 * The composer, and it composes what each piece knows how to write: the
 * theme package makes a theme, the preset makes a config, and the project
 * decides where each of them lands.
 */
export async function findExistingConfigFile(
  root: string,
  bundler: string,
): Promise<string | null> {
  const { access } = await import("node:fs/promises");
  const { join } = await import("node:path");
  const base =
    bundler === "vite"
      ? "vite.config"
      : bundler === "rspack"
        ? "rspack.config"
        : bundler === "webpack"
          ? "webpack.config"
          : bundler === "rollup"
            ? "rollup.config"
            : bundler === "rolldown"
              ? "rolldown.config"
              : bundler === "esbuild" || bundler === "bun"
                ? "spin.config"
                : bundler === "unocss"
                  ? "uno.config"
                  : `${bundler}.config`;
  const exts = [".ts", ".mts", ".js", ".mjs", ".cjs"];
  for (const ext of exts) {
    const path = join(root, `${base}${ext}`);
    try {
      await access(path);
      return path;
    } catch {
      // Try the next extension.
    }
  }
  return null;
}

export async function initProject(options: InitProjectOptions): Promise<WriteResult> {
  const { mkdir, readFile, writeFile } = await import("node:fs/promises");
  const { join } = await import("node:path");
  // Disk-bound module: a static import would pull node: into the browser bundle.
  const { writeDesignSystemManifest } = await import("./design-system.ts");
  try {
    const bundler = options.bundler ?? "vite";
    const linter = options.linter ?? (await detectLinter(options.root)) ?? "none";
    if (linter === "oxlint") await readOxlintConfig(options.root);
    if (options.skill === true) {
      const skillDir = await resolveSkillDir(options.root, options.skillDir ?? ".agents/skills");
      if ("error" in skillDir) throw new Error(skillDir.error);
    }
    const themesDir = options.themesDir ?? PROJECT_DIR;
    const componentsDir = options.componentsDir ?? COMPONENTS_DIR;
    let prefix = options.prefix;
    if (prefix === undefined) {
      try {
        const manifest = JSON.parse(await readFile(join(options.root, "package.json"), "utf8"));
        const derived = defaultPrefix(manifest?.name);
        if (derived !== "app") prefix = derived;
      } catch {
        // No manifest or unreadable: leave prefix unset.
      }
    }
    if (bundler === "unocss") {
      return {
        error:
          "spin init wires the Spin plugin; it does not write a preset-only UnoCSS config. Add spinPreset to uno.config.ts yourself, or scaffold in a project without uno.config.",
      };
    }
    const existing = await findExistingConfigFile(options.root, bundler);
    const existingText = existing === null ? null : await readFile(existing, "utf8");
    if (
      existingText !== null &&
      (bundler === "webpack" || bundler === "rollup") &&
      /\brequire\s*\(|\bmodule\.exports\b/.test(existingText)
    ) {
      return {
        error:
          "spin init cannot wire a CommonJS webpack/rollup config; use an ESM config or add the plugin manually.",
      };
    }
    const dir = join(options.root, themesDir);
    await mkdir(dir, { recursive: true });
    const spinDir = join(options.root, PROJECT_DIR);
    await mkdir(spinDir, { recursive: true });
    // The brand leads: `create` first so no stub exists to collide with,
    // then the build files, then the design language stamps its `$extends`
    // over the identical stub the files step wrote.
    if (options.from !== undefined) {
      const { rm } = await import("node:fs/promises");
      const stubDir = join(dir, options.name);
      const created = await createBrand({
        root: options.root,
        name: options.name,
        themesDir,
      });
      if (created.error !== null) return created;
      await rm(stubDir, { recursive: true, force: true });
      const copied = await copyBrandDirectory(options.root, options.from, options.name, themesDir);
      if (copied.error !== null) return copied;
    } else {
      const created = await createBrand({
        root: options.root,
        name: options.name,
        themesDir,
      });
      if (created.error !== null) return created;
    }
    const files = initFiles({
      name: options.name,
      language: options.language,
      bundler,
      themesDir,
      vendor: options.vendor,
    });
    if (options.from === undefined) {
      const { dirname } = await import("node:path");
      for (const [rel, text] of Object.entries(files)) {
        // The build config scaffolds beside the themes directory, not in it.
        if (!rel.startsWith(`${options.name}/`)) continue;
        const file = join(dir, rel);
        await mkdir(dirname(file), { recursive: true });
        await writeFile(file, text, "utf8");
      }
    }
    const stylesPath = join(dir, STYLES_FILENAME);
    if (!(await exists(stylesPath))) {
      await writeFile(stylesPath, defaultStylesCss(), "utf8");
    }
    await writeDesignSystemManifest(spinDir);
    const indexFile = join(spinDir, "index.ts");
    if (!(await exists(indexFile))) {
      const prefixArg = prefix === undefined ? "" : `, { prefix: ${JSON.stringify(prefix)} }`;
      await writeFile(
        indexFile,
        `import { createDesignSystem } from "@spinjs/dev/design-system";\nimport manifest from "./manifest.gen.ts";\n\nexport default createDesignSystem(manifest${prefixArg});\n`,
        "utf8",
      );
    }
    const entryFile = join(options.root, "spin.ts");
    if (!(await exists(entryFile))) {
      await writeFile(
        entryFile,
        `import designSystem from "./spin/index.ts";\n\nexport default designSystem({\n  brand: ${JSON.stringify(options.name)},\n});\n`,
        "utf8",
      );
    }
    if (existing !== null) {
      if (!isWired(existingText!)) {
        await writeFile(existing, wireConfigText(existingText!, bundler), "utf8");
      }
    } else {
      const scaffold = configScaffoldText(bundler);
      await writeFile(join(options.root, scaffold.filename), scaffold.text, "utf8");
    }
    const mcpPath = join(options.root, ".mcp.json");
    if (!(await exists(mcpPath))) {
      await writeFile(
        mcpPath,
        JSON.stringify(
          {
            mcpServers: {
              spin: {
                command: "npx",
                args: ["spin", "mcp"],
              },
            },
          },
          null,
          2,
        ) + "\n",
        "utf8",
      );
    }
    await scaffoldLinterAndSkill(options.root, {
      linter,
      skill: options.skill === true,
      ...(options.skillDir === undefined ? {} : { skillDir: options.skillDir }),
      ...(options.brandSkill === undefined ? {} : { brandSkill: options.brandSkill }),
      brandDir: `${themesDir}/${options.name}`,
    });
    await writeProjectComponentsDts(
      options.root,
      {
        componentsDir,
        ...(prefix === undefined ? {} : { prefix }),
      },
      { onlyIfSrcExists: true },
    );
    if (options.from === undefined && options.vendor !== true) {
      const stamped = await setBrandDesignLanguage(
        options.root,
        options.name,
        options.language,
        themesDir,
      );
      if (stamped.error !== null) return stamped;
    }
    return { error: null };
  } catch (err) {
    return { error: err instanceof Error ? err.message : String(err) };
  }
}

/**
 * The bundler a project builds with, by its config files then its deps.
 *
 * A config file on disk wins: it is what the project runs. Otherwise the
 * manifest's dependencies say what the project installs. Nothing found is
 * `"vite"` — the default `init` writes.
 */
export async function detectBundler(root: string): Promise<string> {
  const { readdir, readFile } = await import("node:fs/promises");
  const { join } = await import("node:path");
  try {
    const names = await readdir(root);
    for (const [file, bundler] of [
      ["vite.config.", "vite"],
      ["rspack.config.", "rspack"],
      ["webpack.config.", "webpack"],
      ["rolldown.config.", "rolldown"],
      ["rollup.config.", "rollup"],
      ["uno.config.", "unocss"],
    ] as const) {
      if (names.some((name) => name.startsWith(file))) return bundler;
    }
    let manifest: {
      dependencies?: Record<string, string>;
      devDependencies?: Record<string, string>;
    };
    try {
      manifest = JSON.parse(await readFile(join(root, "package.json"), "utf8"));
    } catch {
      return "vite";
    }
    const deps = { ...manifest.dependencies, ...manifest.devDependencies };
    if ("vite" in deps) return "vite";
    if ("@rspack/core" in deps) return "rspack";
    if ("webpack" in deps) return "webpack";
    if ("rolldown" in deps) return "rolldown";
    if ("rollup" in deps) return "rollup";
    if ("esbuild" in deps) return "esbuild";
    if ("unocss" in deps) return "unocss";
  } catch {
    // Unreadable root: the default below.
  }
  return "vite";
}

/**
 * The local directories and prefix a project builds with.
 *
 * A build configuration is a module: loading one to answer a question about
 * a class would run a build. The integration the project declares — or the
 * `spin/` conventions when it declares none — is the one source of these
 * facts, shared by the build and every surface that reads the project.
 */
export async function readConfiguration(root: string): Promise<ProjectConfiguration> {
  const { isAbsolute, relative } = await import("node:path");
  const { loadSpinIntegration } = await import("./integration.ts");
  const loaded = await loadSpinIntegration(root);
  const declared = loaded.integration.componentsDir ?? COMPONENTS_DIR;
  // An embedded integration resolves its directory against the root; every
  // consumer joins this value to the root, so keep it project-relative.
  const componentsDir = (isAbsolute(declared) ? relative(root, declared) : declared).replace(
    /\\/g,
    "/",
  );
  return {
    themesDir: PROJECT_DIR,
    componentsDir,
    prefix: loaded.integration.prefix ?? null,
  };
}

/**
 * The themes a project holds: what the build serves.
 *
 * One brand directory each: a brand the project has not forked still reads
 * from the brand layer, and a fork replaces its entry rather than joining it.
 */
export async function listThemes(root: string): Promise<ProjectTheme[]> {
  const { readdir, readFile } = await import("node:fs/promises");
  const { basename, join } = await import("node:path");
  const { path: dir, file, display } = await themesDirOf(root);
  let entries: string[] = [];
  if (file) {
    entries = basename(dir).endsWith(".json") ? [basename(dir)] : [];
  } else {
    try {
      entries = await readdir(dir);
    } catch {
      entries = [];
    }
  }
  const themes: ProjectTheme[] = [];
  for (const entry of entries.sort()) {
    if (entry === SHORTCUTS_FILENAME || entry === PRIMITIVES_FILENAME) continue;
    // Only brand directories serve themes. Facet files and the project
    // files beside the brands are not themes and are skipped here.
    const stem = entry.endsWith(".json") ? entry.slice(0, -".json".length) : entry;
    if (stem.endsWith(".palette") || stem.endsWith(".spacing")) continue;
    const resolved = file ? join(dir, entry) : await themeFile(dir, stem);
    if (resolved === null) continue;
    let text: string;
    try {
      text = await readFile(file ? dir : resolved, "utf8");
    } catch {
      continue;
    }
    themes.push({
      name: stem,
      text,
      // Project-relative, so a path a developer sees never carries the
      // machine's filesystem layout: a screenshot, a log line, an issue
      // report. The daemon knows the root; the contract does not leak it.
      file: file ? `${display}/${entry}` : join(display, entry, "tokens.json"),
      origin: "local",
    });
  }
  const forked = new Set(themes.map((theme) => theme.name));
  const brand = await brandLayer(root);
  for (const [name, document] of Object.entries(brand)) {
    if (forked.has(name)) continue;
    themes.push({ name, text: themeJson(document), file: null, origin: "brand" });
  }
  return themes.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
}

/**
 * The facets a project holds: palette and spacing files composing over bases.
 *
 * Served from the loader, not the directory: `loadProjectBrand` already
 * files flat and brand-dir facets under their axis, shape-checked.
 */
export async function listFacets(root: string): Promise<ProjectFacet[]> {
  const { loadProjectBrand } = await import("./brand.ts");
  const { loadSpinIntegration, cachedIntegration } = await import("./integration.ts");
  await loadSpinIntegration(root);
  const loaded = cachedIntegration(root);
  const facets = await loadProjectBrand(root);
  const palettes = new Set<string>([
    ...Object.keys(loaded?.integration.palettes ?? {}),
    ...Object.keys(facets.palettes),
  ]);
  const spacings = new Set<string>([
    ...Object.keys(loaded?.integration.spacings ?? {}),
    ...Object.keys(facets.spacings),
  ]);
  const out: ProjectFacet[] = [
    ...[...palettes].map((name) => ({ name, kind: "palette" as const })),
    ...[...spacings].map((name) => ({ name, kind: "spacing" as const })),
  ];
  return out.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
}

/**
 * One theme, as the text it is written as.
 *
 * The project's own file first, then the brand layer: a project inherits the
 * brand rather than restating it, so a theme it has not forked still reads.
 */
export async function readTheme(
  root: string,
  name: string,
): Promise<{ readonly text: string | null }> {
  const { path: dir, file } = await themesDirOf(root);
  const { readFile } = await import("node:fs/promises");
  const { basename } = await import("node:path");
  try {
    if (file) {
      if (basename(dir, ".json") !== name) throw new Error("other theme");
      return { text: await readFile(dir, "utf8") };
    }
    const resolved = await themeFile(dir, name);
    if (resolved === null) throw new Error("no such theme");
    return { text: await readFile(resolved, "utf8") };
  } catch {
    const brand = await brandLayer(root);
    const document = brand[name];
    return { text: document === undefined ? null : themeJson(document) };
  }
}

/**
 * Writes one theme file.
 *
 * A write is also the first write for a project that has never held a theme:
 * the themes directory is created rather than demanded. The alternative
 * shipped for a while — an ENOENT in a dialog on a fresh checkout — was the
 * directory's absence surfacing as the writer's failure.
 *
 * A name that exists only in the brand layer is refused: the brand is
 * read-only here, and a save must not silently fork it. The fork is an
 * explicit copy, not a side effect of editing.
 */
export async function writeTheme(root: string, name: string, text: string): Promise<WriteResult> {
  const { path: dir, file, display } = await themesDirOf(root);
  const { mkdir, writeFile } = await import("node:fs/promises");
  const { join } = await import("node:path");
  if (file) {
    return { error: `cannot write into '${display}': it names one file` };
  }
  if ((await themeFile(dir, name)) === null) {
    const brand = await brandLayer(root);
    if (brand[name] !== undefined) {
      return {
        error: `Brand theme '${name}' is read-only here; save as a local theme to fork it.`,
      };
    }
  }
  try {
    await mkdir(dir, { recursive: true });
    const resolved = (await themeFile(dir, name)) ?? join(dir, name, "tokens.json");
    await mkdir(join(dir, name), { recursive: true });
    await writeFile(resolved, text, "utf8");
    await refreshDesignSystemManifest(root);
    return { error: null };
  } catch (err) {
    return { error: err instanceof Error ? err.message : String(err) };
  }
}

/**
 * Writes one facet file: `<name>.<kind>.json` beside the base it composes over.
 *
 * Shape-checked before write with the theme's own facet validators: a
 * palette carrying spacing keys (or the reverse) is refused naming the
 * file, the way the loader refuses it on read.
 */
export async function createFacet(
  root: string,
  name: string,
  base: string,
  kind: "palette" | "spacing",
  tokens: Record<string, unknown>,
): Promise<WriteResult> {
  const { path: dir, file, display } = await themesDirOf(root);
  const { mkdir, writeFile } = await import("node:fs/promises");
  const { join } = await import("node:path");
  if (file) {
    return { error: `cannot write into '${display}': it names one file` };
  }
  const { validatePaletteFacet, validateSpacingFacet } = await import("@spinjs/theme");
  const baseDoc = await (async () => {
    try {
      const { loadProjectBrand } = await import("./brand.ts");
      const facets = await loadProjectBrand(root);
      return facets.themes[base];
    } catch {
      return undefined;
    }
  })();
  const report =
    kind === "palette"
      ? validatePaletteFacet(
          tokens as Parameters<typeof validatePaletteFacet>[0],
          ...(baseDoc === undefined ? [] : [baseDoc as Parameters<typeof validatePaletteFacet>[1]]),
        )
      : validateSpacingFacet(
          tokens as Parameters<typeof validateSpacingFacet>[0],
          ...(baseDoc === undefined ? [] : [baseDoc as Parameters<typeof validateSpacingFacet>[1]]),
        );
  if (!report.valid) {
    const details =
      report.error ?? report.issues.map((issue) => `${issue.path}: ${issue.message}`).join("; ");
    return { error: `spin: facet "${name}.${kind}.json" is invalid: ${details}` };
  }
  try {
    await mkdir(dir, { recursive: true });
    const resolved = join(dir, `${name}.${kind}.json`);
    await writeFile(resolved, JSON.stringify(tokens, null, 2) + "\n", "utf8");
    return { error: null };
  } catch (err) {
    return { error: err instanceof Error ? err.message : String(err) };
  }
}
/**
 * Removes one theme file.
 *
 * A name that exists only in the brand layer is refused rather than
 * reported missing: there is no local file to remove, and the brand is
 * read-only here.
 */
export async function removeTheme(root: string, name: string): Promise<WriteResult> {
  const { path: dir, file, display } = await themesDirOf(root);
  const { rm } = await import("node:fs/promises");
  const { join } = await import("node:path");
  if (file) {
    return { error: `cannot remove from '${display}': it names one file` };
  }
  const resolved = await themeFile(dir, name);
  if (resolved === null) {
    const brand = await brandLayer(root);
    if (brand[name] !== undefined) {
      return {
        error: `Brand theme '${name}' is read-only here; save as a local theme to fork it.`,
      };
    }
  }
  try {
    // A brand directory goes whole: its layers are one theme.
    const target = join(dir, name);
    await rm(target, { recursive: true });
    await refreshDesignSystemManifest(root);
    return { error: null };
  } catch (err) {
    return { error: err instanceof Error ? err.message : String(err) };
  }
}

/**
 * Copies one theme to a new name.
 *
 * The copy is the text, so a fork copies byte for byte. A source the project
 * has not forked is a brand theme, and it answers for a name the project
 * never wrote — the copy is the explicit fork a write refuses to be.
 */
export async function copyTheme(root: string, from: string, to: string): Promise<WriteResult> {
  const { path: dir, file, display } = await themesDirOf(root);
  const { mkdir, readFile, writeFile } = await import("node:fs/promises");
  const { join } = await import("node:path");
  if (file) {
    return { error: `cannot copy into '${display}': it names one file` };
  }
  try {
    // Read first so a missing source is an error, not an empty file.
    // A brand source copies its identity file: the fork starts where the
    // brand's own tokens start, and the layers stay the brand's.
    const source = (await themeFile(dir, from)) ?? join(dir, from, "tokens.json");
    let text: string;
    try {
      text = await readFile(source, "utf8");
    } catch {
      const brand = await brandLayer(root);
      const document = brand[from];
      if (document === undefined) {
        throw new Error(`no theme named ${from}`);
      }
      text = themeJson(document);
    }
    await mkdir(dir, { recursive: true });
    // A copy never overwrites: the name is the author's, and a theme that
    // exists holds work someone saved. Writing over it would destroy that
    // work with no warning and no undo, so a taken name is an error the
    // studio can show. A brand-only target is the explicit fork a write
    // refuses to be: the copy lands as a brand directory of its own.
    if ((await themeFile(dir, to)) !== null) {
      return { error: `a theme named ${to} already exists` };
    }
    const target = join(dir, to, "tokens.json");
    await mkdir(join(dir, to), { recursive: true });
    await writeFile(target, text, "utf8");
    await refreshDesignSystemManifest(root);
    return { error: null };
  } catch (err) {
    return { error: err instanceof Error ? err.message : String(err) };
  }
}

/**
 * The moniker a project's component tags carry: its configured prefix, or
 * its package name when it never configured one. Null when the root names
 * neither — a caller that renders tags shows a wildcard there, never a
 * prefix it invented.
 */
export async function prefixOf(root: string): Promise<string | null> {
  const { readFile } = await import("node:fs/promises");
  const { join } = await import("node:path");
  const configured = (await readConfiguration(root)).prefix;
  if (configured !== null && configured.length > 0) return configured;
  try {
    const manifest = JSON.parse(await readFile(join(root, "package.json"), "utf8")) as {
      name?: unknown;
    };
    if (typeof manifest.name === "string" && manifest.name.length > 0) {
      const derived = defaultPrefix(manifest.name);
      if (derived !== "app") return derived;
    }
  } catch {
    // No manifest or unreadable: the root names nothing.
  }
  return null;
}

/**
 * The project's operations, as one surface.
 *
 * The api's procedures call these; a host that talks to a project directly
 * calls the same ones.
 */
export const projectService = {
  detect: detectProject,
  current: currentProject,
  init: initProject,
  brand: {
    create: createBrand,
    setDesignLanguage: setBrandDesignLanguage,
    setPalette: setBrandPalette,
    setType: setBrandType,
    get: getBrand,
    rename: renameBrand,
  },
  configuration: readConfiguration,
  themes: {
    list: listThemes,
    read: readTheme,
    write: writeTheme,
    remove: removeTheme,
    copy: copyTheme,
    createFacet,
    facets: listFacets,
  },
  icons: {
    list: listIcons,
    read: readIcon,
    write: writeIcon,
    remove: removeIcon,
  },
};
