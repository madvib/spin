/**
 * The project's operations: every answer a project root can give.
 * Invariant: the root is named per call, and `node:` imports stay dynamic
 * so the browser bundle never reaches the disk.
 */

import type { ProjectConfiguration } from "./types.ts";
import { authoringWriteError } from "./ownership.ts";
import { configScaffoldText, wireConfigText } from "./config-text.ts";
import { writeProjectComponentsDts } from "./components.ts";
import { defaultStylesCss, seedPrimitiveReexports, shippedPrimitiveNames } from "./primitives.ts";
import {
  COMPONENTS_DIR,
  CONFIG_FILES,
  defaultPrefix,
  DESIGN_SYSTEM_ENTRY_FILES,
  initFiles,
  INTEGRATION_FILES,
  isWired,
  MANIFEST_GEN_FILENAME,
  PROJECT_DIR,
  STYLES_FILENAME,
} from "./facts.ts";
import { listIcons, readIcon, removeIcon, writeIcon } from "./icons.ts";
import { installProjectSkills, KNOWN_SKILL_DIRS, resolveSkillDir } from "./skill.ts";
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

const TOKENS_FILENAME = "tokens.json";
const PACKAGE_JSON = "package.json";
export const OXLINT_CONFIG = ".oxlintrc.json";
export const ESLINT_CONFIG_FILES = [
  "eslint.config.js",
  "eslint.config.mjs",
  "eslint.config.cjs",
  "eslint.config.ts",
] as const;
const DEFAULT_SKILL_DIR: string = KNOWN_SKILL_DIRS[0];
const ENTRY_FILENAME = INTEGRATION_FILES[0];
const INDEX_FILENAME = DESIGN_SYSTEM_ENTRY_FILES[0];

/** Invariant: a `\/` or `.`/`..` name never escapes the themes directory. */
function unsafeName(name: string): boolean {
  return name === "" || name === "." || name === ".." || /[/\\\0]/.test(name);
}

function brandOnlyError(name: string, brand: Record<string, unknown>): string | null {
  return brand[name] === undefined
    ? null
    : `Brand theme '${name}' is read-only here; save as a local theme to fork it.`;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Directory entries, or undefined when unreadable. */
export async function readEntries(path: string): Promise<string[] | undefined> {
  const { readdir } = await import("node:fs/promises");
  try {
    return await readdir(path);
  } catch {
    return undefined;
  }
}

/** File text, or undefined when unreadable. */
export async function readTextFile(path: string): Promise<string | undefined> {
  const { readFile } = await import("node:fs/promises");
  try {
    return await readFile(path, "utf8");
  } catch {
    return undefined;
  }
}

/** Parsed manifest object, or undefined when unreadable, malformed, or not an object. */
export async function readManifestAt(dir: string): Promise<Record<string, unknown> | undefined> {
  const { join } = await import("node:path");
  const text = await readTextFile(join(dir, PACKAGE_JSON));
  if (text === undefined) return undefined;
  try {
    const parsed: unknown = JSON.parse(text);
    return isRecord(parsed) ? parsed : undefined;
  } catch {
    return undefined;
  }
}

export function manifestDeps(
  manifest: Record<string, unknown> | undefined,
): Record<string, unknown> {
  return {
    ...(isRecord(manifest?.dependencies) ? manifest.dependencies : {}),
    ...(isRecord(manifest?.devDependencies) ? manifest.devDependencies : {}),
  };
}

export function manifestName(manifest: Record<string, unknown> | undefined): string | undefined {
  const name = manifest?.name;
  return typeof name === "string" && name.length > 0 ? name : undefined;
}

/** A document as the JSON text written for it. */
function jsonText(document: unknown): string {
  return JSON.stringify(document, null, 2) + "\n";
}

/** Invariant: a failed write never truncates the file it replaces. */
let writeCounter = 0;
async function writeTextAtomic(path: string, text: string): Promise<void> {
  const { rename, rm, writeFile } = await import("node:fs/promises");
  const tmp = `${path}.spin-tmp-${Date.now()}-${++writeCounter}`;
  try {
    await writeFile(tmp, text, "utf8");
    await rename(tmp, path);
  } catch (error) {
    await rm(tmp, { force: true }).catch(() => {});
    throw error;
  }
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function byName(a: { readonly name: string }, b: { readonly name: string }): number {
  return a.name < b.name ? -1 : a.name > b.name ? 1 : 0;
}

/**
 * The rules an oxlint scaffold carries, all on error.
 * `closed-vocabulary` is an editor-speed echo of the build's hard gate.
 */
export const SPIN_OXLINT_RULES: Record<string, string> = {
  "spin/closed-vocabulary": "error",
  "spin/no-handwritten-tokens": "error",
};

/** The linter a root already uses, by its config files then its deps; nothing found is `undefined`. */
export async function detectLinter(root: string): Promise<"oxlint" | "eslint" | undefined> {
  const names = await readEntries(root);
  if (names === undefined) return undefined;
  if (names.includes(OXLINT_CONFIG)) return "oxlint";
  if (ESLINT_CONFIG_FILES.some((file) => names.includes(file))) return "eslint";
  const deps = manifestDeps(await readManifestAt(root));
  if ("oxlint" in deps) return "oxlint";
  if ("eslint" in deps) return "eslint";
  return undefined;
}

/** Existing oxlint config keys survive; only missing spin plugin/rules are added. */
export function withSpinOxlint(existing: unknown): Record<string, unknown> {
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
export const SPIN_ESLINT_CONFIG = `import spin from "@spinjs/dev/eslint";

export default [...spin.configs.recommended];
`;

async function readOxlintConfig(root: string): Promise<unknown> {
  const { readFile } = await import("node:fs/promises");
  const { join } = await import("node:path");
  let text: string;
  try {
    text = await readFile(join(root, OXLINT_CONFIG), "utf8");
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

/** Invariant: an existing eslint config is never rewritten; the skill lands only when asked. */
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
  const { join } = await import("node:path");
  if (options.linter === "oxlint") {
    const existing = await readOxlintConfig(root);
    await writeTextAtomic(join(root, OXLINT_CONFIG), jsonText(withSpinOxlint(existing)));
  } else if (options.linter === "eslint") {
    const names = await readEntries(root);
    const hasConfig =
      names !== undefined && ESLINT_CONFIG_FILES.some((file) => names.includes(file));
    if (!hasConfig) {
      await writeTextAtomic(join(root, ESLINT_CONFIG_FILES[1]), SPIN_ESLINT_CONFIG);
    }
  }
  if (options.skill) {
    const installed = await installProjectSkills({
      root,
      skillDir: options.skillDir ?? DEFAULT_SKILL_DIR,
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
/** Only an explicit or `spin.ts` integration contributes a brand layer; an embedded project has none. */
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
  if (
    !existsSync(join(spinDir, INDEX_FILENAME)) &&
    !existsSync(join(spinDir, MANIFEST_GEN_FILENAME))
  )
    return;
  // Disk-bound modules: static imports would pull node: into the browser bundle.
  const { writeDesignSystemManifest } = await import("./design-system.ts");
  await writeDesignSystemManifest(spinDir);
  const { writeProjectBrandTypes } = await import("./brand-types.ts");
  await writeProjectBrandTypes(root);
}

/** Invariant: a name is served only when `<dir>/<name>/tokens.json` is there. */
async function themeFile(dir: string, name: string): Promise<string | null> {
  if (unsafeName(name)) return null;
  const { join } = await import("node:path");
  const { stat } = await import("node:fs/promises");
  const brand = join(dir, name, TOKENS_FILENAME);
  try {
    if ((await stat(join(dir, name))).isDirectory() && (await exists(brand))) {
      return brand;
    }
  } catch {
    // No brand by that name.
  }
  return null;
}

/** The nearest enclosing package name, walking up at most three levels. */
async function packageNameNear(dir: string): Promise<string | undefined> {
  const { dirname, resolve } = await import("node:path");
  let current = resolve(dir);
  for (let depth = 0; depth < 3; depth++) {
    const name = manifestName(await readManifestAt(current));
    if (name !== undefined) return name;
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
            if ((await stat(full)).isDirectory() && existsSync(join(full, TOKENS_FILENAME))) {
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
  const wiredName = CONFIG_FILES.find((name) => existsSync(join(root, name)));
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
      return (
        rel === ".." ||
        rel.startsWith("../") ||
        isAbsolute(rel) ||
        `/${rel}/`.includes("/node_modules/")
      );
    })();
  const isConsumer = loaded !== undefined && loaded.source !== "embedded" && dsOutsideRoot;
  const role: "design-system" | "consumer" = isConsumer ? "consumer" : "design-system";
  const integrationFile =
    loaded?.file !== null && loaded?.file !== undefined
      ? (() => {
          const rel = relative(absRoot, loaded.file).replace(/\\/g, "/");
          return rel === ".." || rel.startsWith("../") || isAbsolute(rel) ? null : rel;
        })()
      : null;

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

export const currentProject = detectProject;
export async function findExistingConfigFile(
  root: string,
  bundler: string,
): Promise<string | null> {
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
                : `${bundler}.config`;
  const exts = [".ts", ".mts", ".js", ".mjs", ".cjs"];
  for (const ext of exts) {
    const path = join(root, `${base}${ext}`);
    if (await exists(path)) return path;
  }
  return null;
}

export async function initProject(options: InitProjectOptions): Promise<WriteResult> {
  const { mkdir, readFile } = await import("node:fs/promises");
  const { join } = await import("node:path");
  // Disk-bound module: a static import would pull node: into the browser bundle.
  const { writeDesignSystemManifest } = await import("./design-system.ts");
  try {
    if (unsafeName(options.name)) {
      return { error: `invalid brand name '${options.name}'` };
    }
    const bundler = options.bundler ?? (await detectBundler(options.root));
    const manual: string[] = [];
    const linter = options.linter ?? (await detectLinter(options.root)) ?? "none";
    if (linter === "oxlint") await readOxlintConfig(options.root);
    if (options.skill === true) {
      const skillDir = await resolveSkillDir(
        options.root,
        options.skillDir ?? DEFAULT_SKILL_DIR,
      );
      if ("error" in skillDir) throw new Error(skillDir.error);
    }
    const themesDir = options.themesDir ?? PROJECT_DIR;
    const componentsDir = options.componentsDir ?? COMPONENTS_DIR;
    let prefix = options.prefix;
    if (prefix === undefined) {
      const derived = defaultPrefix(manifestName(await readManifestAt(options.root)));
      if (derived !== "app") prefix = derived;
    }
    const existing = bundler === undefined ? null : await findExistingConfigFile(options.root, bundler);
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
    // Invariant: `create` runs before any stub exists to collide with.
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
        await writeTextAtomic(file, text);
      }
    }
    const stylesPath = join(dir, STYLES_FILENAME);
    if (!(await exists(stylesPath))) {
      await writeTextAtomic(stylesPath, defaultStylesCss());
    }
    const seeded = await seedPrimitiveReexports(
      options.root,
      options.primitives ?? shippedPrimitiveNames(),
      themesDir,
    );
    if (seeded.error !== null) return seeded;
    await writeDesignSystemManifest(spinDir, options.specifierPrefix);
    const indexFile = join(spinDir, INDEX_FILENAME);
    if (!(await exists(indexFile))) {
      const prefixArg = prefix === undefined ? "" : `, { prefix: ${JSON.stringify(prefix)} }`;
      await writeTextAtomic(
        indexFile,
        `import { createDesignSystem } from "@spinjs/dev/design-system";\nimport manifest from "./${MANIFEST_GEN_FILENAME}";\n\nexport default createDesignSystem(manifest${prefixArg});\n`,
      );
    }
    const entryFile = join(options.root, ENTRY_FILENAME);
    if (!(await exists(entryFile))) {
      await writeTextAtomic(
        entryFile,
        `import designSystem from "./${PROJECT_DIR}/${INDEX_FILENAME}";\n\nexport default designSystem({\n  brand: ${JSON.stringify(options.name)},\n});\n`,
      );
    }
    // Brand module types live in generated declarations under the themes
    // dir; without a tsconfig including them, every <brand>-ui import is
    // an editor error. Scaffold one only when the project has none.
    const tsconfigPath = join(options.root, "tsconfig.json");
    if (!(await exists(tsconfigPath))) {
      const dsPrefix = options.specifierPrefix ?? `${options.name}-ui`;
      await writeTextAtomic(
        tsconfigPath,
        jsonText({
          compilerOptions: {
            target: "ES2023",
            module: "ESNext",
            moduleResolution: "bundler",
            allowImportingTsExtensions: true,
            strict: true,
            skipLibCheck: true,
            noEmit: true,
            ...(bundler === "vite" ? { types: ["vite/client"] } : {}),
            paths: {
              [`${dsPrefix}/primitives`]: [`./${themesDir}/primitives/index.ts`],
            },
          },
          // Declarations only under the themes dir: the generated entry and
          // manifest are runtime config, not app code to typecheck.
          include: ["src", `${themesDir}/**/*.d.ts`],
        }),
      );
    }
    if (bundler === undefined) {
      manual.push(
        "No supported build config was found. Add the Spin plugin to your build configuration and import the project stylesheet; no bundler config was invented.",
      );
    } else if (existing !== null) {
      if (!isWired(existingText!)) {
        await writeTextAtomic(existing, wireConfigText(existingText!, bundler));
      }
    } else {
      const scaffold = configScaffoldText(bundler);
      await writeTextAtomic(join(options.root, scaffold.filename), scaffold.text);
    }
    const mcpPath = join(options.root, ".mcp.json");
    if (!(await exists(mcpPath))) {
      const { constants, accessSync } = await import("node:fs");
      const { dirname, resolve } = await import("node:path");
      let binaryRoot = resolve(options.root);
      let binary: string | null = null;
      for (let depth = 0; depth < 6; depth++) {
        const candidate = join(binaryRoot, "node_modules", ".bin", "spin");
        try {
          accessSync(candidate, constants.X_OK);
          binary = candidate;
          break;
        } catch {
          // Not an executable here; inspect the enclosing workspace.
        }
        const parent = dirname(binaryRoot);
        if (parent === binaryRoot) break;
        binaryRoot = parent;
      }
      if (binary !== null) {
        await writeTextAtomic(
          mcpPath,
          jsonText({ mcpServers: { spin: { command: binary, args: ["mcp"] } } }),
        );
      } else {
        manual.push(
          "No local spin executable was found for .mcp.json; after installing @spinjs/dev, add {\"mcpServers\":{\"spin\":{\"command\":\"<path-to-spin>\",\"args\":[\"mcp\"]}}} manually.",
        );
      }
    }
    await scaffoldLinterAndSkill(options.root, {
      linter,
      skill: options.skill === true,
      ...(options.skillDir === undefined ? {} : { skillDir: options.skillDir }),
      ...(options.brandSkill === undefined ? {} : { brandSkill: options.brandSkill }),
      brandDir: `${themesDir}/${options.name}`,
    });
    if (options.from === undefined && options.vendor !== true) {
      const stamped = await setBrandDesignLanguage(
        options.root,
        options.name,
        options.language,
        themesDir,
      );
      if (stamped.error !== null) return stamped;
    }
    // After the brand's theme exists: the declaration writer reads it for
    // the token and icon modules a src-only consumer imports.
    await writeProjectComponentsDts(
      options.root,
      {
        componentsDir,
        ...(prefix === undefined ? {} : { prefix }),
      },
      { onlyIfSrcExists: true },
    );
    return { error: null, ...(manual.length > 0 ? { manual } : {}) };
  } catch (err) {
    return { error: errorMessage(err) };
  }
}

/** The bundler a project builds with, by its config files, scripts, then its deps; nothing found is `undefined`. */
export async function detectBundler(root: string): Promise<string | undefined> {
  const names = await readEntries(root);
  if (names !== undefined) {
    for (const [file, bundler] of [
      ["vite.config.", "vite"],
      ["rspack.config.", "rspack"],
      ["webpack.config.", "webpack"],
      ["rolldown.config.", "rolldown"],
      ["rollup.config.", "rollup"],
    ] as const) {
      if (names.some((name) => name.startsWith(file))) return bundler;
    }
    if (names.some((name) => name.startsWith("spin.config."))) {
      const { join } = await import("node:path");
      for (const name of names.filter((entry) => entry.startsWith("spin.config."))) {
        const text = (await readTextFile(join(root, name))) ?? "";
        if (/spin\.bun\s*\(/.test(text) || /"bun"|'bun'/.test(text)) return "bun";
        if (/spin\.esbuild\s*\(/.test(text) || /esbuild/.test(text)) return "esbuild";
      }
    }
  }
  const manifest = await readManifestAt(root);
  const scripts = manifest?.["scripts"];
  if (typeof scripts === "object" && scripts !== null && !Array.isArray(scripts)) {
    for (const value of Object.values(scripts)) {
      if (typeof value !== "string") continue;
      if (/\bvite\b/.test(value)) return "vite";
      if (/\brspack\b/.test(value)) return "rspack";
      if (/\bwebpack\b/.test(value)) return "webpack";
      if (/\brollup\b/.test(value)) return "rollup";
      if (/\brolldown\b/.test(value)) return "rolldown";
      if (/\bbun\s+build\b/.test(value)) return "bun";
      if (/\besbuild\b/.test(value)) return "esbuild";
    }
  }
  const deps = manifestDeps(manifest);
  if ("vite" in deps) return "vite";
  if ("@rspack/core" in deps) return "rspack";
  if ("webpack" in deps) return "webpack";
  if ("rolldown" in deps) return "rolldown";
  if ("rollup" in deps) return "rollup";
  if ("esbuild" in deps) return "esbuild";
  return undefined;
}

/** Invariant: never loads a build config module; answers from the declared integration only. */
export async function readConfiguration(root: string): Promise<ProjectConfiguration> {
  const { isAbsolute, relative, resolve } = await import("node:path");
  const { loadSpinIntegration } = await import("./integration.ts");
  const absRoot = resolve(root);
  const loaded = await loadSpinIntegration(root);
  const integration = loaded.integration;
  const inside = (value: string | undefined): string | undefined => {
    if (value === undefined || value === "") return undefined;
    const abs = isAbsolute(value) ? value : resolve(absRoot, value);
    const rel = relative(absRoot, abs).replace(/\\/g, "/");
    if (rel === "" || rel === ".." || rel.startsWith("../") || isAbsolute(rel)) return undefined;
    if (`/${abs.replace(/\\/g, "/")}/`.includes("/node_modules/")) return undefined;
    return rel;
  };
  const themesDir = inside(integration.dsRoot) ?? PROJECT_DIR;
  const declared = integration.componentsDir ?? COMPONENTS_DIR;
  const componentsDir =
    inside(declared) ?? (isAbsolute(declared) ? COMPONENTS_DIR : declared.replace(/\\/g, "/"));
  return {
    themesDir,
    componentsDir,
    prefix: integration.prefix ?? null,
  };
}

/** One brand directory per local theme; un-forked brands read from the brand layer. */
export async function listThemes(root: string): Promise<ProjectTheme[]> {
  const { basename, join } = await import("node:path");
  const { path: dir, file, display } = await themesDirOf(root);
  let entries: string[];
  if (file) {
    entries = basename(dir).endsWith(".json") ? [basename(dir)] : [];
  } else {
    entries = (await readEntries(dir)) ?? [];
  }
  const themes: ProjectTheme[] = [];
  for (const entry of entries.sort()) {
    const stem = entry.endsWith(".json") ? entry.slice(0, -".json".length) : entry;
    if (stem.endsWith(".palette") || stem.endsWith(".spacing")) continue;
    const resolved = file ? join(dir, entry) : await themeFile(dir, stem);
    if (resolved === null) continue;
    const text = await readTextFile(file ? dir : resolved);
    if (text === undefined) continue;
    themes.push({
      name: stem,
      text,
      file: file ? `${display}/${entry}` : join(display, entry, TOKENS_FILENAME),
      origin: "local",
    });
  }
  const forked = new Set(themes.map((theme) => theme.name));
  const brand = await brandLayer(root);
  for (const [name, document] of Object.entries(brand)) {
    if (forked.has(name)) continue;
    themes.push({ name, text: jsonText(document), file: null, origin: "brand" });
  }
  return themes.sort(byName);
}

/** Served from the loader, which already files facets under their axis, shape-checked. */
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
  return out.sort(byName);
}

/** The project's own file first, then the brand layer for a theme it has not forked. */
export async function readTheme(
  root: string,
  name: string,
): Promise<{ readonly text: string | null }> {
  const { path: dir, file } = await themesDirOf(root);
  const { basename } = await import("node:path");
  if (file) {
    if (basename(dir, ".json") === name) {
      const text = await readTextFile(dir);
      if (text !== undefined) return { text };
    }
  } else if (!unsafeName(name)) {
    const resolved = await themeFile(dir, name);
    if (resolved !== null) {
      const text = await readTextFile(resolved);
      if (text !== undefined) return { text };
    }
  }
  const document = (await brandLayer(root))[name];
  return { text: document === undefined ? null : jsonText(document) };
}

/** Invariant: the themes directory is created on first write; a brand-only name is refused, never silently forked. */
export async function writeTheme(root: string, name: string, text: string): Promise<WriteResult> {
  const { path: dir, file, display } = await themesDirOf(root);
  const { mkdir } = await import("node:fs/promises");
  const { join } = await import("node:path");
  if (unsafeName(name)) return { error: `invalid theme name '${name}'` };
  const blocked = await authoringWriteError(root).catch((error) => errorMessage(error));
  if (blocked !== null) return { error: blocked };
  if (file) {
    return { error: `cannot write into '${display}': it names one file` };
  }
  if ((await themeFile(dir, name)) === null) {
    const refused = brandOnlyError(name, await brandLayer(root));
    if (refused !== null) return { error: refused };
  }
  try {
    await mkdir(dir, { recursive: true });
    const resolved = (await themeFile(dir, name)) ?? join(dir, name, TOKENS_FILENAME);
    await mkdir(join(dir, name), { recursive: true });
    await writeTextAtomic(resolved, text);
    await refreshDesignSystemManifest(root);
    return { error: null };
  } catch (err) {
    return { error: errorMessage(err) };
  }
}

/** Invariant: shape-checked before write; an invalid facet is refused naming its file. */
export async function createFacet(
  root: string,
  name: string,
  base: string,
  kind: "palette" | "spacing",
  tokens: Record<string, unknown>,
): Promise<WriteResult> {
  const { path: dir, file, display } = await themesDirOf(root);
  const { mkdir } = await import("node:fs/promises");
  const { join } = await import("node:path");
  if (unsafeName(name)) return { error: `invalid facet name '${name}'` };
  const blocked = await authoringWriteError(root).catch((error) => errorMessage(error));
  if (blocked !== null) return { error: blocked };
  if (file) {
    return { error: `cannot write into '${display}': it names one file` };
  }
  if (unsafeName(base)) return { error: `invalid brand name '${base}'` };
  const { validatePaletteFacet, validateSpacingFacet } = await import("@spinjs/theme");
  const { composeBrand } = await import("./brand.ts");
  try {
    const local = await themeFile(dir, base);
    if (local === null) {
      return { error: brandOnlyError(base, await brandLayer(root)) ?? `Unknown brand '${base}'.` };
    }
    const baseDoc = await composeBrand(join(dir, base), dir);
    if (baseDoc === undefined) return { error: `Cannot read brand '${base}'.` };
    const report = kind === "palette"
      ? validatePaletteFacet(tokens, baseDoc)
      : validateSpacingFacet(tokens, baseDoc);
    if (!report.valid) {
      const details =
        report.error ?? report.issues.map((issue) => `${issue.path}: ${issue.message}`).join("; ");
      return { error: `spin: facet "${name}.${kind}.json" is invalid: ${details}` };
    }
    const target = join(dir, base, "themes");
    await mkdir(target, { recursive: true });
    await writeTextAtomic(join(target, `${name}.${kind}.json`), jsonText(tokens));
    await refreshDesignSystemManifest(root);
    return { error: null };
  } catch (err) {
    return { error: errorMessage(err) };
  }
}

/** Invariant: a brand-only name is refused, not reported missing. */
export async function removeTheme(root: string, name: string): Promise<WriteResult> {
  const { path: dir, file, display } = await themesDirOf(root);
  const { rm } = await import("node:fs/promises");
  const { join } = await import("node:path");
  if (unsafeName(name)) return { error: `invalid theme name '${name}'` };
  const blocked = await authoringWriteError(root).catch((error) => errorMessage(error));
  if (blocked !== null) return { error: blocked };
  if (file) {
    return { error: `cannot remove from '${display}': it names one file` };
  }
  if ((await themeFile(dir, name)) === null) {
    const refused = brandOnlyError(name, await brandLayer(root));
    if (refused !== null) return { error: refused };
  }
  const themeDir = join(dir, name);
  try {
    const { readdir } = await import("node:fs/promises");
    const entries = await readdir(themeDir);
    const foreign = entries.filter((entry) => entry !== TOKENS_FILENAME).sort();
    if (foreign.length > 0) {
      return {
        error: `theme '${name}' contains files Studio does not own (${foreign.join(", ")}); remove or move them before deleting the theme.`,
      };
    }
    await rm(themeDir, { recursive: true });
    await refreshDesignSystemManifest(root);
    return { error: null };
  } catch (err) {
    return { error: errorMessage(err) };
  }
}

/** Invariant: a copy never overwrites an existing theme; a brand source is the explicit fork. */
export async function copyTheme(root: string, from: string, to: string): Promise<WriteResult> {
  const { path: dir, file, display } = await themesDirOf(root);
  const { mkdir } = await import("node:fs/promises");
  const { join } = await import("node:path");
  if (unsafeName(from)) return { error: `invalid theme name '${from}'` };
  if (unsafeName(to)) return { error: `invalid theme name '${to}'` };
  const blocked = await authoringWriteError(root).catch((error) => errorMessage(error));
  if (blocked !== null) return { error: blocked };
  if (file) {
    return { error: `cannot copy into '${display}': it names one file` };
  }
  try {
    const source = (await themeFile(dir, from)) ?? join(dir, from, TOKENS_FILENAME);
    let text = await readTextFile(source);
    if (text === undefined) {
      const document = (await brandLayer(root))[from];
      if (document === undefined) {
        throw new Error(`no theme named ${from}`);
      }
      text = jsonText(document);
    }
    await mkdir(dir, { recursive: true });
    if ((await themeFile(dir, to)) !== null) {
      return { error: `a theme named ${to} already exists` };
    }
    await mkdir(join(dir, to), { recursive: true });
    await writeTextAtomic(join(dir, to, TOKENS_FILENAME), text);
    await refreshDesignSystemManifest(root);
    return { error: null };
  } catch (err) {
    return { error: errorMessage(err) };
  }
}

/** Configured prefix, else the manifest-derived one; null when the root names neither. */
export async function prefixOf(root: string): Promise<string | null> {
  const configured = (await readConfiguration(root)).prefix;
  if (configured !== null && configured.length > 0) return configured;
  const name = manifestName(await readManifestAt(root));
  if (name === undefined) return null;
  const derived = defaultPrefix(name);
  return derived === "app" ? null : derived;
}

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
