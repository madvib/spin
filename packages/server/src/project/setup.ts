/**
 * Studio-first setup: inspect a selected location without running it, preview
 * the proposed design, plan every file and install, and apply that plan once.
 * Only this module's node: imports reach disk; inspection never executes
 * project code.
 */

import { parseSync } from "oxc-parser";
import * as v from "valibot";
import {
  MINIMAL_ICONS,
  PH_ICONS,
  TABLER_ICONS,
  baseDocument,
  brandParentNames,
  designLanguages,
  generateThemeCss,
  generateTokens,
  isDesignLanguage,
  mergeThemeDocuments,
  parseTokens,
  seedPalette,
  stripTokenTypes,
  suggestionFaces,
  themeModes,
  typeSuggestions,
  validateTheme,
  valuesInMode,
  type ThemeDocument,
} from "@spinjs/theme";
import {
  documentDefaults,
  fontFaces,
  fontIntegrityDigestHex,
  readFonts,
} from "@spinjs/theme/base";
import { PRIMITIVE_SOURCES } from "@spinjs/primitives/primitive-sources";
import {
  DESIGN_SYSTEM_ENTRY_FILES,
  INTEGRATION_FILES,
  MANIFEST_GEN_FILENAME,
  MANIFEST_GEN_JS_FILENAME,
  PRIMITIVES_DIR,
  PROJECT_DIR,
  STYLES_FILENAME,
  TOKENS_FILENAME,
  defaultPrefix,
} from "./facts.ts";
import { configScaffoldText } from "./config-text.ts";
import { isSpecifierPrefix, rewriteShippedSpecifiers } from "./integration.ts";
import {
  defaultStylesCss,
  primitiveIndexContent,
  shippedExportName,
  shippedPrimitiveNames,
} from "./primitives.ts";
import { tagForProjectFile } from "@spinjs/spin/compiler";
import { resolveIncludes } from "@spinjs/spin/compiler";
import {
  ESLINT_CONFIG_FILES,
  OXLINT_CONFIG,
  SPIN_ESLINT_CONFIG,
  SPIN_OXLINT_RULES,
  detectLinter,
  manifestName,
  readEntries,
  readManifestAt,
  readTextFile,
  withSpinOxlint,
} from "./service.ts";
import { brandIconDeclarations, brandTokenModule } from "./brand-types.ts";
import {
  declaredProjectFrameworks,
  renderComponentsDts,
  type ComponentDtsEntry,
} from "./components.ts";
import { loadProjectBrand } from "./brand.ts";
import { loadBrandMap } from "./brand-icons.ts";
import { projectSkillStatus, planProjectSkills, resolveSkillDir, skillRefusalMessage } from "./skill.ts";
import {
  generateDesignSystemManifest,
  renderDesignSystemManifest,
  writeDesignSystemManifest,
  type ManifestBrandLayout,
  type ManifestLayout,
} from "./design-system.ts";
import { clearIntegrationCache } from "./integration.ts";
import {
  peekSetupReview,
  registerSetupReview,
  takeSetupReview,
  type StoredReview,
} from "./setup-session.ts";
import type {
  SetupApplyInput,
  SetupApplyOutput,
  SetupChoices,
  SetupDesign,
  SetupInspect,
  SetupInspectInput,
  SetupManualStep,
  SetupPlan,
  SetupPlanInput,
  SetupPlannedFile,
  SetupPreviewInput,
} from "./schema.ts";
import {
  SetupApplyInputSchema,
  SetupChoicesSchema,
  SetupInspectInputSchema,
  SetupPlanInputSchema,
  SetupPreviewInputSchema,
} from "./schema.ts";

const PACKAGE_JSON = "package.json";
const MODULE_EXT = /\.(?:[cm]?[jt]s|[jt]sx)$/;
const KNOWN_TOOLS = [
  "vite",
  "rspack",
  "@rspack/core",
  "@rspack/cli",
  "webpack",
  "webpack-cli",
  "rollup",
  "rolldown",
  "esbuild",
  "typescript",
  "oxlint",
  "eslint",
  "react",
  "react-dom",
  "solid-js",
  "@solidjs/web",
  "svelte",
  "vue",
  "next",
  "nuxt",
  "astro",
  "@sveltejs/kit",
  "remix",
  "@remix-run/dev",
  "@spinjs/dev",
  "@spinjs/spin",
  "@spinjs/theme",
  "@spinjs/primitives",
  "@spinjs/spinnaret",
] as const;
const FRAMEWORK_MANAGED = [
  "next",
  "nuxt",
  "astro",
  "@sveltejs/kit",
  "remix",
  "@remix-run/dev",
  "@solidjs/start",
  "solid-start",
  "@builder.io/qwik",
  "gatsby",
] as const;
const BUNDLER_METHOD: Record<string, string> = {
  vite: "vite",
  rspack: "rspack",
  webpack: "webpack",
  rollup: "rollup",
  rolldown: "rolldown",
  esbuild: "esbuild",
  bun: "bun",
};
const OXLINT_RANGE = "^1.85.0";
const ESLINT_RANGE = "^9.0.0";
const LOCKFILE_MANAGERS: ReadonlyArray<readonly [string, string]> = [
  ["package-lock.json", "npm"],
  ["npm-shrinkwrap.json", "npm"],
  ["pnpm-lock.yaml", "pnpm"],
  ["yarn.lock", "yarn"],
  ["bun.lock", "bun"],
  ["bun.lockb", "bun"],
];
const MANAGER_COMMANDS: Record<string, readonly string[]> = {
  npm: ["npm", "install", "--ignore-scripts", "--no-audit", "--no-fund"],
  pnpm: ["pnpm", "install", "--ignore-scripts"],
  yarn: ["yarn", "install", "--ignore-scripts"],
  bun: ["bun", "install", "--ignore-scripts"],
};

interface FileCache {
  readonly text: Map<string, string | null>;
  readonly manifest: Map<string, Record<string, unknown> | null>;
  readonly entries: Map<string, string[] | null>;
}

type AnyCache = FileCache | InspectCache;

function newCache(): FileCache {
  return { text: new Map(), manifest: new Map(), entries: new Map() };
}

function unwrapCache(cache: AnyCache): FileCache {
  return "files" in cache ? cache.files : cache;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function posix(path: string): string {
  return path.replace(/\\/g, "/");
}

function jsonText(value: unknown): string {
  return `${JSON.stringify(value, null, 2)}\n`;
}

function shellQuote(arg: string): string {
  return /^[A-Za-z0-9_./:@%+=,-]+$/.test(arg) ? arg : JSON.stringify(arg);
}

function shellDisplay(argv: readonly string[]): string {
  return argv.map(shellQuote).join(" ");
}

async function statSafe(path: string): Promise<{ isDirectory: boolean; isFile: boolean; isSymbolicLink: boolean } | null> {
  const { lstat, stat } = await import("node:fs/promises");
  try {
    const l = await lstat(path);
    if (l.isSymbolicLink()) {
      try {
        const s = await stat(path);
        return { isDirectory: s.isDirectory(), isFile: s.isFile(), isSymbolicLink: true };
      } catch {
        return { isDirectory: false, isFile: false, isSymbolicLink: true };
      }
    }
    return { isDirectory: l.isDirectory(), isFile: l.isFile(), isSymbolicLink: false };
  } catch {
    return null;
  }
}

async function readText(cache: AnyCache, path: string): Promise<string | null> {
  const store = unwrapCache(cache);
  const hit = store.text.get(path);
  if (hit !== undefined) return hit;
  const text = await readTextFile(path);
  const value = text ?? null;
  store.text.set(path, value);
  return value;
}

async function readManifest(cache: AnyCache, dir: string): Promise<Record<string, unknown> | null> {
  const store = unwrapCache(cache);
  const hit = store.manifest.get(dir);
  if (hit !== undefined) return hit;
  const manifest = await readManifestAt(dir);
  const value = manifest ?? null;
  store.manifest.set(dir, value);
  return value;
}

async function entriesOf(cache: AnyCache, dir: string): Promise<string[] | null> {
  const store = unwrapCache(cache);
  const hit = store.entries.get(dir);
  if (hit !== undefined) return hit;
  const listed = await readEntries(dir);
  const value = listed ?? null;
  store.entries.set(dir, value);
  return value;
}

/** Canonicalize an existing or planned path through its nearest existing ancestor. */
async function canonicalPath(path: string): Promise<string> {
  const { dirname, join, resolve } = await import("node:path");
  const { realpath } = await import("node:fs/promises");
  const abs = resolve(path);
  const tail: string[] = [];
  let current = abs;
  for (;;) {
    try {
      const real = await realpath(current);
      return tail.length === 0 ? real : join(real, ...tail.reverse());
    } catch {
      const parent = dirname(current);
      if (parent === current) return abs;
      tail.push(current.slice(parent.length).replace(/^[/\\]+/, ""));
      current = parent;
    }
  }
}

function within(parent: string, child: string): boolean {
  const rel = child.slice(parent.length);
  return child === parent || (rel.startsWith("/") || rel.startsWith("\\"));
}

function resolveTarget(root: string, path: string | undefined): { launch: string; target: string; displayPath: string } {
  const { isAbsolute, relative, resolve } = process.getBuiltinModule("node:path") as typeof import("node:path");
  const launch = resolve(root);
  const abs = path === undefined || path.trim() === ""
    ? launch
    : isAbsolute(path)
      ? resolve(path)
      : resolve(launch, path);
  const displayPath = posix(relative(launch, abs) || ".");
  return { launch, target: abs, displayPath };
}

function packageNameOfDir(dir: string): string {
  const base = dir.split(/[/\\]/).filter(Boolean).at(-1) ?? "app";
  return defaultPrefix(base) === "app" ? "app" : defaultPrefix(base);
}

function parseJsonRecord(text: string | null): Record<string, unknown> | null {
  if (text === null) return null;
  try {
    const parsed: unknown = JSON.parse(text);
    return isRecord(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

/* ------------------------------------------------------------ design -- */

function primaryOf(document: ThemeDocument, mode: "light" | "dark"): string {
  const parsed = parseTokens(document);
  if (!parsed.ok) return "";
  const value = valuesInMode(parsed.tree, mode).get("color.primary");
  return typeof value === "string" ? value : value === undefined ? "" : String(value);
}

interface ComposedSetup {
  readonly design: SetupDesign;
  readonly full: ThemeDocument | undefined;
  readonly layer: ThemeDocument;
  readonly layerText: string;
  readonly brandJsonText: string;
}

function sanitizeFace(value: string | undefined): string | undefined {
  if (value === undefined) return undefined;
  const trimmed = value.trim();
  return trimmed === "" ? undefined : trimmed;
}

function composeSetupDesign(choices: SetupChoices): ComposedSetup {
  const issues: SetupDesign["issues"][number][] = [];
  const brand = choices.brand.trim();
  const system = choices.system.trim();
  let parentName = "base";
  let parentDoc: ThemeDocument | undefined = baseDocument;
  if (!/^[a-z0-9][a-z0-9-]*$/i.test(brand)) {
    issues.push({ path: "brand", message: `"${brand}" is not a brand name (letters, digits, dashes).` });
  }
  if (!isSpecifierPrefix(system)) {
    issues.push({
      path: "system",
      message: `"${system}" is not an import name — use a package name such as orbit or @acme/orbit.`,
    });
  }
  if (choices.preset !== null) {
    if (!isDesignLanguage(choices.preset)) {
      issues.push({
        path: "preset",
        message: `unknown design language "${choices.preset}" — expected one of ${brandParentNames().join(", ")}`,
      });
      parentDoc = undefined;
      parentName = choices.preset;
    } else {
      parentName = choices.preset;
      parentDoc = designLanguages[choices.preset] as ThemeDocument;
    }
  }
  const layer: Record<string, unknown> = { $extends: parentName, modes: ["light", "dark"] };
  if (parentDoc !== undefined) {
    const color = choices.color;
    const primary = color?.primary?.trim();
    const neutral = color?.neutral?.trim();
    if ((primary !== undefined && primary !== "") || (neutral !== undefined && neutral !== "")) {
      const seedPrimary = primary && primary !== ""
        ? primary
        : primaryOf(parentDoc, "light") || "#333333";
      const seeded = seedPalette(parentName, {
        primary: seedPrimary,
        ...(neutral && neutral !== "" ? { neutral } : {}),
        modes: ["light", "dark"],
      });
      if (seeded.layer === undefined) {
        for (const message of seeded.issues) {
          const path = /color|#[0-9a-f]|rgb|parse/i.test(message) ? "color.primary" : "color";
          issues.push({ path, message });
        }
      } else {
        const seededColor = seeded.layer["color"];
        if (isRecord(seededColor)) layer["color"] = structuredClone(seededColor);
      }
    }
    const type = choices.type;
    if (type !== undefined) {
      const fontFamily: Record<string, unknown> = {};
      const layerFonts: unknown[] = [];
      const addDeclaredFont = (role: string, candidate: unknown): void => {
        if (candidate === undefined) return;
        const parsed = readFonts({
          $extensions: { spin: { fonts: [candidate] } },
        });
        if (parsed.issues.length > 0 || parsed.fonts.length !== 1) {
          issues.push({
            path: `type.${role}.font`,
            message: parsed.issues[0]?.message ?? "not a font declaration",
          });
          return;
        }
        layerFonts.push(parsed.fonts[0]);
      };
      const faceOf = (choice: unknown): { stack?: string; font?: unknown } => {
        if (typeof choice === "string") return { stack: sanitizeFace(choice) };
        if (isRecord(choice) && typeof choice["stack"] === "string") {
          return { stack: sanitizeFace(choice["stack"]), font: choice["font"] };
        }
        return {};
      };
      const applyFace = (
        choice: unknown,
        role: string,
        roles: readonly string[],
      ): void => {
        const { stack, font } = faceOf(choice);
        addDeclaredFont(role, font);
        if (stack !== undefined) {
          for (const key of roles) fontFamily[key] = { $value: stack };
        }
      };
      if (type.suggestion !== undefined && type.suggestion.trim() !== "") {
        const suggestions = typeSuggestions();
        const picked = suggestions.find((entry) => entry.language === type.suggestion);
        if (picked === undefined) {
          issues.push({
            path: "type.suggestion",
            message: `unknown type suggestion "${type.suggestion}" — expected one of ${suggestions.map((entry) => entry.language).join(", ")}`,
          });
        } else {
          Object.assign(fontFamily, structuredClone(suggestionFaces(picked)));
          const pickedDoc = designLanguages[picked.language as keyof typeof designLanguages];
          if (pickedDoc !== undefined) {
            for (const font of readFonts(pickedDoc as Record<string, unknown>).fonts) {
              layerFonts.push(font);
            }
          }
        }
      }
      applyFace(type.display, "display", ["heading", "display"]);
      applyFace(type.body, "body", ["sans", "body"]);
      applyFace(type.mono, "mono", ["mono"]);
      if (Object.keys(fontFamily).length > 0) {
        layer["font"] = { family: fontFamily };
      }
      if (layerFonts.length > 0) {
        const extensions = isRecord(layer["$extensions"]) ? layer["$extensions"] : {};
        const spin = isRecord(extensions["spin"]) ? extensions["spin"] : {};
        layer["$extensions"] = {
          ...extensions,
          spin: {
            ...spin,
            fonts: layerFonts,
          },
        };
      }
    }
  }
  const brandDoc: Record<string, unknown> = { name: brand };
  if (choices.description !== undefined && choices.description.trim() !== "") {
    brandDoc["description"] = choices.description.trim();
  }
  const iconCollection = choices.type?.icons?.trim();
  const stroke = choices.type?.stroke?.trim();
  if ((iconCollection !== undefined && iconCollection !== "") || (stroke !== undefined && stroke !== "")) {
    brandDoc["icons"] = {
      ...(iconCollection && iconCollection !== "" ? { collection: iconCollection } : {}),
      ...(stroke && stroke !== "" ? { stroke } : {}),
    };
  }
  const brandJsonText = jsonText(brandDoc);
  const layerText = jsonText(layer);
  const previewName = brand === "" ? "setup-preview" : brand;
  let full: ThemeDocument | undefined;
  let text = "";
  let css = "";
  let error: string | null = null;
  let valid = issues.length === 0;
  if (parentDoc !== undefined) {
    const merged = mergeThemeDocuments(parentDoc, layer as ThemeDocument);
    full = merged;
    text = jsonText(merged);
    if (issues.length === 0) {
      const report = validateTheme(merged);
      for (const issue of report.issues) issues.push({ path: issue.path, message: issue.message });
      valid = report.valid && report.issues.length === 0;
    } else {
      valid = false;
    }
    const parsed = parseTokens(merged);
    if (!parsed.ok) {
      error = parsed.error;
      valid = false;
      if (!issues.some((issue) => issue.message === parsed.error)) {
        issues.push({ path: "", message: parsed.error });
      }
    } else {
      const fonts = readFonts(merged as Record<string, unknown>);
      const fontCss = fontFaces(fonts, {
        url: (font) => {
          const digest = fontIntegrityDigestHex(font.source.integrity);
          return digest === null ? undefined : `/spin-fonts/${digest}.woff2`;
        },
      });
      css =
        `@layer theme{${documentDefaults()}${generateThemeCss(
          { [previewName]: parsed.tree },
          {
            modes: { [previewName]: themeModes(merged) },
          },
        )}}` + fontCss;
    }
  } else {
    valid = false;
    error = issues[0]?.message ?? "the selected preset could not be read";
  }
  const lightPrimary = full === undefined ? "" : primaryOf(full, "light");
  const darkPrimary = full === undefined ? "" : primaryOf(full, "dark") || lightPrimary;
  const design: SetupDesign = {
    brand,
    system,
    name: previewName,
    text,
    layer: layerText,
    brandJson: brandJsonText,
    modes: ["light", "dark"],
    primary: { light: lightPrimary, dark: darkPrimary },
    valid,
    issues,
    css,
    error,
  };
  return { design, full, layer: layer as ThemeDocument, layerText, brandJsonText };
}

export function previewSetup(input: SetupPreviewInput): SetupDesign {
  const parsed = v.parse(SetupPreviewInputSchema, input);
  return composeSetupDesign(parsed.choices).design;
}

/* -------------------------------------------------------- inspect -- */

interface InspectCache {
  readonly files: FileCache;
  readonly lockfiles: Map<string, string[]>;
}

async function readJsonFile(cache: AnyCache, path: string): Promise<unknown> {
  const text = await readText(cache, path);
  if (text === null) return undefined;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return undefined;
  }
}

async function checkFile(cache: AnyCache, path: string): Promise<boolean> {
  return (await statSafe(path))?.isFile === true;
}

async function checkDir(cache: AnyCache, path: string): Promise<boolean> {
  return (await statSafe(path))?.isDirectory === true;
}

function dependencyTables(manifest: Record<string, unknown> | null): {
  dependencies: Record<string, unknown>;
  devDependencies: Record<string, unknown>;
  peerDependencies: Record<string, unknown>;
  all: Record<string, unknown>;
} {
  const table = (key: string): Record<string, unknown> => {
    const value = manifest?.[key];
    return isRecord(value) ? value : {};
  };
  const dependencies = table("dependencies");
  const devDependencies = table("devDependencies");
  const peerDependencies = table("peerDependencies");
  return {
    dependencies,
    devDependencies,
    peerDependencies,
    all: { ...peerDependencies, ...devDependencies, ...dependencies },
  };
}

function manifestScripts(manifest: Record<string, unknown> | null): Record<string, string> {
  const scripts = manifest?.["scripts"];
  if (!isRecord(scripts)) return {};
  const out: Record<string, string> = {};
  for (const [name, value] of Object.entries(scripts)) {
    if (typeof value === "string") out[name] = value;
  }
  return out;
}

function packageManagerFromField(manifest: Record<string, unknown> | null): string | null {
  const value = manifest?.["packageManager"];
  if (typeof value !== "string") return null;
  const name = value.split("@")[0];
  return name === "npm" || name === "pnpm" || name === "yarn" || name === "bun" ? name : null;
}

async function workspaceManifestAt(cache: AnyCache, dir: string): Promise<Record<string, unknown> | null> {
  return await readManifest(cache, dir);
}

function workspacePatterns(manifest: Record<string, unknown> | null): string[] {
  const field = manifest?.["workspaces"];
  if (Array.isArray(field)) return field.filter((entry): entry is string => typeof entry === "string");
  if (isRecord(field) && Array.isArray(field["packages"])) {
    return field["packages"].filter((entry): entry is string => typeof entry === "string");
  }
  return [];
}

function pnpmWorkspacePatterns(text: string | null): string[] {
  if (text === null) return [];
  const patterns: string[] = [];
  let inPackages = false;
  for (const line of text.split(/\r?\n/)) {
    if (/^packages\s*:/.test(line)) {
      inPackages = true;
      continue;
    }
    if (inPackages) {
      if (/^\S/.test(line) && !line.trimStart().startsWith("-")) break;
      const match = /^\s*-\s*["']?([^"'\s]+)["']?/.exec(line);
      if (match?.[1] !== undefined) patterns.push(match[1]);
    }
  }
  return patterns;
}

function patternMatches(pattern: string, rel: string): boolean {
  const clean = pattern.replace(/^\.\//, "").replace(/\/+$/, "");
  const target = rel.replace(/^\.\//, "").replace(/\/+$/, "");
  if (clean === target) return true;
  if (!clean.includes("*")) return false;
  const regexSource = clean
    .split("**")
    .map((part) =>
      part
        .split("*")
        .map((piece) => piece.replace(/[.+?^${}()|[\]\\]/g, "\\$&"))
        .join("[^/]+"),
    )
    .join(".*");
  return new RegExp(`^${regexSource}$`).test(target);
}

async function memberDirs(cache: AnyCache, root: string, patterns: readonly string[]): Promise<string[]> {
  const { join } = await import("node:path");
  const out: string[] = [];
  for (const raw of patterns) {
    if (raw.startsWith("!")) continue;
    const clean = raw.replace(/^\.\//, "").replace(/\/+$/, "");
    if (!clean.includes("*")) {
      const manifest = await readManifest(cache, join(root, clean));
      if (manifest !== null) out.push(posix(clean));
      continue;
    }
    const star = clean.indexOf("*");
    const base = clean.slice(0, star).replace(/\/+$/, "");
    const dir = join(root, base);
    const listed = (await entriesOf(cache, dir)) ?? [];
    for (const entry of listed) {
      const rel = base === "" ? entry : `${base}/${entry}`;
      if (!patternMatches(clean, rel)) continue;
      const manifest = await readManifest(cache, join(root, rel));
      if (manifest !== null) out.push(posix(rel));
    }
  }
  return [...new Set(out)].sort();
}

async function findWorkspace(
  cache: AnyCache,
  launch: string,
  target: string,
): Promise<{
  detected: boolean;
  root: string | null;
  members: string[];
  patterns: string[];
  membership: "root" | "member" | "new" | "outside";
}> {
  const { dirname, relative, resolve } = await import("node:path");
  let workspaceRoot: string | null = null;
  let patterns: string[] = [];
  let current = launch;
  for (let depth = 0; depth < 10; depth++) {
    const manifest = await workspaceManifestAt(cache, current);
    const fromManifest = workspacePatterns(manifest);
    const pnpmText = await readText(cache, resolve(current, "pnpm-workspace.yaml"));
    const fromPnpm = pnpmWorkspacePatterns(pnpmText);
    if (fromManifest.length > 0 || fromPnpm.length > 0) {
      workspaceRoot = current;
      patterns = fromManifest.length > 0 ? fromManifest : fromPnpm;
      break;
    }
    const parent = dirname(current);
    if (parent === current) break;
    current = parent;
  }
  if (workspaceRoot === null) {
    return { detected: false, root: null, members: [], patterns: [], membership: "outside" };
  }
  const members = await memberDirs(cache, workspaceRoot, patterns);
  const rel = posix(relative(workspaceRoot, target));
  if (target === workspaceRoot) {
    return { detected: true, root: workspaceRoot, members, patterns, membership: "root" };
  }
  if (rel.startsWith("..") || resolve(workspaceRoot, rel) !== target) {
    return { detected: true, root: workspaceRoot, members, patterns, membership: "outside" };
  }
  if (members.includes(rel)) {
    return { detected: true, root: workspaceRoot, members, patterns, membership: "member" };
  }
  const existsDir = (await statSafe(target))?.isDirectory === true;
  if (!existsDir) {
    const wouldMatch = patterns.some((pattern) => !pattern.startsWith("!") && patternMatches(pattern, rel));
    return {
      detected: true,
      root: workspaceRoot,
      members,
      patterns,
      membership: wouldMatch ? "member" : "new",
    };
  }
  return { detected: true, root: workspaceRoot, members, patterns, membership: "outside" };
}

function toolchainVersion(): string {
  const { createRequire } = process.getBuiltinModule("node:module") as typeof import("node:module");
  for (const name of ["@spinjs/dev/package.json", "@spinjs/spin/package.json"]) {
    try {
      const path = createRequire(import.meta.url).resolve(name);
      const text = process.getBuiltinModule("node:fs").readFileSync(path, "utf8");
      const parsed: unknown = JSON.parse(text);
      if (isRecord(parsed) && typeof parsed["version"] === "string") return parsed["version"];
    } catch {
      // Not resolvable from this bundle: try the next package.
    }
  }
  return "latest";
}

async function resolvedVersion(cache: AnyCache, roots: readonly string[], name: string): Promise<string | null> {
  const { join } = await import("node:path");
  for (const root of roots) {
    const manifest = await readJsonFile(cache, join(root, "node_modules", name, "package.json"));
    if (isRecord(manifest) && typeof manifest["version"] === "string") return manifest["version"];
  }
  return null;
}

function managerEvidence(
  lockfileManagers: readonly { file: string; manager: string }[],
  packageManager: string | null,
  packageManagerSource: string | null,
): {
  detected: "npm" | "pnpm" | "yarn" | "bun" | null;
  lockfiles: string[];
  conflicting: string[];
  suggested: "npm" | "pnpm" | "yarn" | "bun" | "unknown";
  evidence: string[];
} {
  const lockfiles = lockfileManagers.map((entry) => entry.file);
  const managers = new Set(lockfileManagers.map((entry) => entry.manager));
  if (packageManager !== null) managers.add(packageManager);
  const evidence = [
    ...lockfileManagers.map((entry) => `${entry.file} (${entry.manager})`),
    ...(packageManager !== null ? [`packageManager: ${packageManager}${packageManagerSource === null ? "" : ` (${packageManagerSource})`}`] : []),
  ];
  if (managers.size > 1) {
    return {
      detected: null,
      lockfiles,
      conflicting: [...managers],
      suggested: "unknown",
      evidence,
    };
  }
  const only = [...managers][0];
  if (only === "npm" || only === "pnpm" || only === "yarn" || only === "bun") {
    return { detected: only, lockfiles, conflicting: [], suggested: only, evidence };
  }
  return {
    detected: null,
    lockfiles,
    conflicting: [],
    suggested: "npm",
    evidence: [...evidence, "no lockfile or packageManager field; npm is the default"],
  };
}

interface ConfigAnalysis {
  readonly wired: boolean;
  readonly pluginCall: string | null;
  readonly spinBinding: string | null;
  readonly legacy: boolean;
  readonly error: string | null;
}

interface AstNode {
  readonly type?: string;
  readonly start?: number;
  readonly end?: number;
  readonly [key: string]: unknown;
}

function astRecord(node: unknown): AstNode | undefined {
  return isRecord(node) ? (node as AstNode) : undefined;
}

function astString(node: unknown, key: string): string | undefined {
  const record = astRecord(node);
  const value = record?.[key];
  return typeof value === "string" ? value : undefined;
}

function astArray(node: unknown, key: string): readonly unknown[] {
  const record = astRecord(node);
  const value = record?.[key];
  return Array.isArray(value) ? value : [];
}

function astNodes(node: unknown): readonly AstNode[] {
  if (Array.isArray(node)) return node.map(astRecord).filter((entry): entry is AstNode => entry !== undefined);
  return [];
}

function identifierName(node: unknown): string | undefined {
  const record = astRecord(node);
  if (record === undefined) return undefined;
  return record.type === "Identifier" && typeof record.name === "string" ? record.name : undefined;
}

function walkAst(node: unknown, visit: (entry: AstNode) => void, depth = 0): void {
  if (depth > 60 || node === null || typeof node !== "object") return;
  if (Array.isArray(node)) {
    for (const item of node) walkAst(item, visit, depth + 1);
    return;
  }
  const record = node as Record<string, unknown>;
  const entry = astRecord(record);
  if (entry !== undefined && typeof entry.type === "string") visit(entry);
  for (const [key, value] of Object.entries(record)) {
    if (key === "start" || key === "end" || key === "type") continue;
    walkAst(value, visit, depth + 1);
  }
}

function spinImportOf(
  program: AstNode | undefined,
): { bindings: Map<string, string>; importEnd: number | null } {
  const bindings = new Map<string, string>();
  let importEnd: number | null = null;
  for (const statement of astNodes(program?.body)) {
    if (statement.type === "ImportDeclaration") {
      const end = typeof statement.end === "number" ? statement.end : null;
      if (end !== null) importEnd = importEnd === null ? end : Math.max(importEnd, end);
      const source = astRecord(statement.source);
      const specifier = typeof source?.value === "string" ? source.value : "";
      if (
        specifier !== "@spinjs/dev/plugin" &&
        specifier !== "@spinjs/dev" &&
        specifier !== "@spinjs/config"
      ) {
        continue;
      }
      for (const raw of astArray(statement, "specifiers")) {
        const spec = astRecord(raw);
        if (spec?.type !== "ImportSpecifier") continue;
        const imported = identifierName(spec.imported);
        const local = identifierName(spec.local);
        if (local === undefined) continue;
        if (imported === "spin" || imported === "default") bindings.set(local, specifier);
      }
    }
  }
  return { bindings, importEnd };
}

function pluginCallsIn(program: unknown, bindings: ReadonlyMap<string, string>): Array<{ binding: string; method: string; start: number; end: number }> {
  const found: Array<{ binding: string; method: string; start: number; end: number }> = [];
  walkAst(program, (node) => {
    if (node.type !== "CallExpression") return;
    const callee = astRecord(node.callee);
    if (callee?.type !== "MemberExpression") return;
    const object = identifierName(callee.object);
    const property = identifierName(callee.property);
    if (object === undefined || property === undefined) return;
    if (!Object.hasOwn(BUNDLER_METHOD, property)) return;
    if (!bindings.has(object)) return;
    if (typeof node.start !== "number" || typeof node.end !== "number") return;
    found.push({ binding: object, method: property, start: node.start, end: node.end });
  });
  return found;
}

function parseSource(file: string, source: string): { program: AstNode | undefined; errors: string[] } {
  const parsed = parseSync(file, source, { sourceType: "module" }) as unknown;
  const record = isRecord(parsed) ? parsed : {};
  const errorsRaw = record["errors"];
  const errors: string[] = [];
  if (Array.isArray(errorsRaw)) {
    for (const error of errorsRaw) {
      if (isRecord(error) && typeof error["message"] === "string") errors.push(error["message"]);
    }
  }
  const program = astRecord(record["program"]);
  return { program, errors };
}

function analyzeConfigSource(file: string, source: string): ConfigAnalysis {
  const { program, errors } = parseSource(file, source);
  if (errors.length > 0 || program === undefined) {
    return {
      wired: false,
      pluginCall: null,
      spinBinding: null,
      legacy: false,
      error: `cannot parse ${file}: ${errors[0] ?? "not a module"}`,
    };
  }
  const { bindings } = spinImportOf(program);
  const calls = pluginCallsIn(program, bindings);
  if (calls.length > 0) {
    const call = calls[0]!;
    return {
      wired: true,
      pluginCall: `${call.binding}.${call.method}()`,
      spinBinding: call.binding,
      legacy: false,
      error: null,
    };
  }
  const bodyText = source;
  const legacyCall = /\bspin\s*\(/.test(bodyText) || /@spinjs\/config/.test(bodyText);
  const hasCjs = /\bmodule\.exports\b|\brequire\s*\(/.test(bodyText);
  if (hasCjs && !legacyCall) {
    return {
      wired: false,
      pluginCall: null,
      spinBinding: null,
      legacy: false,
      error: "CommonJS config cannot be wired automatically; add the Spin plugin manually.",
    };
  }
  if (legacyCall) {
    return { wired: true, pluginCall: null, spinBinding: null, legacy: true, error: null };
  }
  const spinBinding = [...bindings.keys()][0] ?? null;
  return { wired: false, pluginCall: null, spinBinding, legacy: false, error: null };
}

interface ConfigFileInfo {
  readonly file: string;
  readonly bundler: string;
  readonly analysis: ConfigAnalysis;
}

async function configFilesIn(cache: AnyCache, target: string): Promise<ConfigFileInfo[]> {
  const { join } = await import("node:path");
  const entries = (await entriesOf(cache, target)) ?? [];
  const out: ConfigFileInfo[] = [];
  for (const entry of entries) {
    if (!MODULE_EXT.test(entry)) continue;
    let bundler: string | undefined;
    if (entry.startsWith("vite.config.")) bundler = "vite";
    else if (entry.startsWith("rspack.config.")) bundler = "rspack";
    else if (entry.startsWith("webpack.config.")) bundler = "webpack";
    else if (entry.startsWith("rollup.config.")) bundler = "rollup";
    else if (entry.startsWith("rolldown.config.")) bundler = "rolldown";
    else if (entry.startsWith("spin.config.")) bundler = "spin-config";
    else if (entry.startsWith("esbuild.config.")) bundler = "esbuild";
    else if (entry.startsWith("uno.config.")) bundler = "uno";
    if (bundler === undefined) continue;
    const source = (await readText(cache, join(target, entry))) ?? "";
    const analysis = analyzeConfigSource(entry, source);
    out.push({ file: entry, bundler, analysis });
  }
  return out.sort((a, b) => (a.file < b.file ? -1 : 1));
}

interface ScriptEvidence {
  readonly bundlers: Map<string, { evidence: string[]; configPath?: string; active: boolean }>;
  readonly frameworks: string[];
}

function scriptEvidence(scripts: Record<string, string>, deps: Record<string, unknown>): ScriptEvidence {
  const bundlers = new Map<string, { evidence: string[]; configPath?: string; active: boolean }>();
  const add = (name: string, evidence: string, configPath?: string): void => {
    const held = bundlers.get(name) ?? { evidence: [], active: true };
    held.evidence.push(evidence);
    if (configPath !== undefined && held.configPath === undefined) held.configPath = configPath;
    bundlers.set(name, held);
  };
  for (const [name, command] of Object.entries(scripts)) {
    const configMatch = /(?:--config|-c)\s+([^\s"']+)/.exec(command);
    const configPath = configMatch?.[1];
    if (/\bvite\b/.test(command)) add("vite", `script ${name}: ${command}`, configPath);
    if (/\brspack\b/.test(command)) add("rspack", `script ${name}: ${command}`, configPath);
    if (/\bwebpack\b/.test(command)) add("webpack", `script ${name}: ${command}`, configPath);
    if (/\brollup\b/.test(command)) add("rollup", `script ${name}: ${command}`, configPath);
    if (/\brolldown\b/.test(command)) add("rolldown", `script ${name}: ${command}`, configPath);
    if (/\besbuild\b/.test(command)) add("esbuild", `script ${name}: ${command}`, configPath);
    if (/\bbun\s+build\b/.test(command)) add("bun", `script ${name}: ${command}`, configPath);
  }
  const frameworks: string[] = [];
  for (const framework of FRAMEWORK_MANAGED) {
    const inDeps = Object.hasOwn(deps, framework);
    const inScript = Object.values(scripts).some((command) => command.includes(framework));
    if (inDeps) {
      frameworks.push(framework);
    } else if (inScript) {
      frameworks.push(framework);
      const held = bundlers.get(framework) ?? { evidence: [], active: true };
      held.evidence.push(`script uses ${framework}`);
      bundlers.set(framework, held);
    }
  }
  return { bundlers, frameworks };
}

function scriptReferencedFiles(scripts: Record<string, string>): string[] {
  const files: string[] = [];
  for (const command of Object.values(scripts)) {
    for (const part of command.split(/\s+/)) {
      const cleaned = part.replace(/^["']|["']$/g, "");
      if (/\.(?:[cm]?[jt]s|[jt]sx)$/.test(cleaned) && !cleaned.startsWith("-")) {
        if (!files.includes(cleaned)) files.push(cleaned);
      }
    }
  }
  return files;
}

function buildScriptEvidence(file: string, source: string): {
  usesBunBuild: boolean;
  usesEsbuild: boolean;
  consumesSpinConfig: boolean;
} {
  const { program, errors } = parseSource(file, source);
  if (errors.length > 0 || program === undefined) {
    return {
      usesBunBuild: /\bBun\.build\s*\(/.test(source),
      usesEsbuild: /\besbuild\b/.test(source) || /\bbuild\s*\(/.test(source),
      consumesSpinConfig: false,
    };
  }
  const { bindings } = spinImportOf(program);
  void bindings;
  const spinConfigBindings = new Set<string>();
  const esbuildBindings = new Set<string>();
  for (const statement of astNodes(program?.body)) {
    if (statement.type !== "ImportDeclaration") continue;
    const sourceRecord = astRecord(statement.source);
    const specifier = typeof sourceRecord?.value === "string" ? sourceRecord.value : "";
    for (const raw of astArray(statement, "specifiers")) {
      const spec = astRecord(raw);
      if (spec === undefined) continue;
      const local = identifierName(spec.local);
      if (local === undefined) continue;
      if (specifier.includes("spin.config")) spinConfigBindings.add(local);
      if (specifier === "esbuild") esbuildBindings.add(local);
    }
  }
  let usesBunBuild = false;
  let usesEsbuild = false;
  let consumesSpinConfig = false;
  walkAst(program, (node) => {
    if (node.type !== "CallExpression") return;
    const callee = astRecord(node.callee);
    const object = identifierName(callee?.object);
    const property = identifierName(callee?.property);
    const name = identifierName(callee);
    if (object === "Bun" && property === "build") usesBunBuild = true;
    if (object !== undefined && esbuildBindings.has(object) && property === "build") usesEsbuild = true;
    if (name === "build" && esbuildBindings.size > 0) usesEsbuild = true;
    if (object === "esbuild" && property === "build") usesEsbuild = true;
    if ((object === "Bun" && property === "build") || property === "build" || name === "build") {
      for (const arg of astArray(node, "arguments")) {
        const argRecord = astRecord(arg);
        if (argRecord?.type !== "ObjectExpression") continue;
        for (const prop of astArray(argRecord, "properties")) {
          const propRecord = astRecord(prop);
          if (propRecord === undefined) continue;
          const key = identifierName(propRecord.key) ?? astString(propRecord, "name");
          const value = propRecord.value;
          const valueName = identifierName(value);
          if (
            key === "plugins" &&
            valueName !== undefined &&
            (spinConfigBindings.has(valueName) || valueName === "plugins")
          ) {
            consumesSpinConfig = true;
          }
          if (propRecord.shorthand === true && valueName !== undefined && spinConfigBindings.has(valueName)) {
            consumesSpinConfig = true;
          }
        }
      }
    }
  });
  if (!consumesSpinConfig) {
    // A script that imports spin.config and passes `plugins` also counts.
    const importedPlugins = /import\s*\{[^}]*\bplugins\b[^}]*\}\s*from\s*["'][^"']*spin\.config[^"']*["']/.test(source);
    if (importedPlugins && /\bplugins\b/.test(source.replace(/import[^;]+;/g, ""))) consumesSpinConfig = true;
  }
  return { usesBunBuild, usesEsbuild, consumesSpinConfig };
}

interface BrowserAnalysis {
  readonly entries: Array<{ html: string; script: string | null; exists: boolean }>;
  readonly entry: string | null;
  readonly multiple: boolean;
  readonly ssr: boolean;
  readonly stylesheetImport: { file: string; specifier: string } | null;
  readonly stylesheetImportable: boolean;
  readonly reason: string | null;
}

async function htmlFilesIn(cache: AnyCache, root: string): Promise<string[]> {
  const { join, relative } = await import("node:path");
  const found: string[] = [];
  const skip = new Set(["node_modules", "dist", "build", "out", "coverage", ".git", ".next", ".nuxt"]);
  const walk = async (dir: string, depth: number): Promise<void> => {
    if (depth > 4) return;
    const listed = await entriesOf(cache, dir);
    if (listed === null) return;
    for (const entry of listed) {
      if (entry.startsWith(".") || skip.has(entry)) continue;
      const full = join(dir, entry);
      const info = await statSafe(full);
      if (info === null) continue;
      if (info.isDirectory) await walk(full, depth + 1);
      else if (info.isFile && entry.endsWith(".html")) found.push(posix(relative(root, full)));
    }
  };
  await walk(root, 0);
  return found.sort();
}

function htmlModuleScripts(html: string): Array<{ src: string | null; type: string | null }> {
  const out: Array<{ src: string | null; type: string | null }> = [];
  for (const match of html.matchAll(/<script\b([^>]*)>/gi)) {
    const attrs = match[1] ?? "";
    const typeMatch = /\btype\s*=\s*["']?([^"'\s>]+)/i.exec(attrs);
    const srcMatch = /\bsrc\s*=\s*(["'])([^"']+)\1/i.exec(attrs) ?? /\bsrc\s*=\s*([^\s>]+)/i.exec(attrs);
    const type = typeMatch?.[1]?.toLowerCase() ?? null;
    const src = srcMatch?.[2] ?? srcMatch?.[1] ?? null;
    out.push({ src, type });
  }
  return out;
}

async function analyzeBrowser(
  cache: AnyCache,
  root: string,
  frameworks: readonly string[],
  scripts: Record<string, string>,
): Promise<BrowserAnalysis> {
  const { join, resolve, dirname } = await import("node:path");
  const entries: Array<{ html: string; script: string | null; exists: boolean }> = [];
  for (const html of await htmlFilesIn(cache, root)) {
    const text = (await readText(cache, join(root, html))) ?? "";
    const moduleScripts = htmlModuleScripts(text).filter((entry) => entry.type === "module");
    if (moduleScripts.length === 0) continue;
    for (const script of moduleScripts) {
      if (script.src === null) {
        entries.push({ html, script: null, exists: true });
        continue;
      }
      const abs = script.src.startsWith("/")
        ? resolve(root, script.src.slice(1))
        : resolve(root, dirname(html), script.src);
      const rel = posix(resolve(root, abs).slice(resolve(root).length).replace(/^[/\\]/, ""));
      const info = await statSafe(abs);
      entries.push({
        html,
        script: rel === "" ? script.src : rel,
        exists: info?.isFile === true && MODULE_EXT.test(rel),
      });
    }
  }
  const real = entries.filter((entry) => entry.script !== null && entry.exists);
  const uniqueScripts = [...new Set(real.map((entry) => entry.script!))];
  const multiple = uniqueScripts.length > 1;
  const entry = uniqueScripts.length === 1 ? uniqueScripts[0]! : null;
  let stylesheetImport: { file: string; specifier: string } | null = null;
  let importable = false;
  for (const script of uniqueScripts) {
    const source = await readText(cache, join(root, script));
    if (source === null) continue;
    const { program, errors } = parseSource(script, source);
    if (errors.length > 0 || program === undefined) continue;
    let addable = true;
    for (const statement of astNodes(program?.body)) {
      if (statement.type === "ImportDeclaration") {
        const sourceRecord = astRecord(statement.source);
        const specifier = typeof sourceRecord?.value === "string" ? sourceRecord.value : "";
        if (/\.css($|\?)/.test(specifier) && stylesheetImport === null) {
          stylesheetImport = { file: script, specifier };
        }
      }
    }
    if (entry !== null && script === entry) importable = addable;
  }
  const serverFiles: boolean[] = [];
  for (const file of ["src/server.ts", "src/server.tsx", "server.ts", "src/entry-server.ts"]) {
    serverFiles.push(await checkFile(cache, join(root, file)));
  }
  const ssr =
    frameworks.length > 0 ||
    serverFiles.some(Boolean) ||
    Object.values(scripts).some((command) => /\b(?:next|nuxt|astro|svelte-kit|remix)\b/.test(command));
  let reason: string | null = null;
  if (uniqueScripts.length === 0) reason = "No HTML module script entry was found.";
  else if (multiple) reason = `Multiple browser entries were found (${uniqueScripts.join(", ")}); choose one.`;
  else if (!importable) reason = "The browser entry could not be read as an ES module.";
  return {
    entries,
    entry,
    multiple,
    ssr,
    stylesheetImport,
    stylesheetImportable: importable,
    reason,
  };
}

async function analyzeLinter(cache: AnyCache, root: string, deps: Record<string, unknown>): Promise<SetupInspect["linter"]> {
  const { join } = await import("node:path");
  const names = (await entriesOf(cache, root)) ?? [];
  const oxlintFile = names.includes(OXLINT_CONFIG) ? OXLINT_CONFIG : null;
  const eslintFile = ESLINT_CONFIG_FILES.find((file) => names.includes(file)) ?? null;
  const installed: Array<"oxlint" | "eslint"> = [];
  for (const kind of ["oxlint", "eslint"] as const) {
    if (Object.hasOwn(deps, kind)) installed.push(kind);
  }
  const detectedKind = oxlintFile !== null ? "oxlint" : eslintFile !== null ? "eslint" : await detectLinter(root) ?? null;
  const conflicts: string[] = [];
  if (oxlintFile !== null && eslintFile !== null) {
    conflicts.push(`both ${oxlintFile} and ${eslintFile} are present; choose one linter`);
  }
  let config: SetupInspect["linter"]["config"] = null;
  if (oxlintFile !== null) {
    const problems: string[] = [];
    const record = parseJsonRecord(await readText(cache, join(root, oxlintFile)));
    if (record === null) {
      problems.push(".oxlintrc.json is not strict JSON; merge the Spin plugin and rules by hand.");
    } else {
      if ("jsPlugins" in record && !Array.isArray(record["jsPlugins"])) {
        problems.push(".oxlintrc.json jsPlugins must be an array.");
      }
      if ("rules" in record && !isRecord(record["rules"])) {
        problems.push(".oxlintrc.json rules must be an object.");
      }
    }
    config = {
      file: oxlintFile,
      kind: "oxlint",
      compatible: problems.length === 0,
      problems,
    };
  } else if (eslintFile !== null) {
    config = {
      file: eslintFile,
      kind: "eslint",
      compatible: true,
      problems: ["existing ESLint config is preserved; add the Spin preset by hand."],
    };
  }
  const available: Array<"oxlint" | "eslint"> = [];
  if (config !== null || Object.hasOwn(deps, "oxlint")) available.push("oxlint");
  if ((config !== null && config.kind === "eslint") || Object.hasOwn(deps, "eslint")) available.push("eslint");
  return {
    available,
    installed,
    detected: detectedKind === "oxlint" || detectedKind === "eslint" ? detectedKind : null,
    config,
    conflicts,
  };
}

function mcpExpectedEntry(binaryPath: string): Record<string, unknown> {
  return { command: binaryPath, args: ["mcp"] };
}

function expectedMcpEntry(inspect: {
  target: string;
  workspace: { detected: boolean; root: string | null; membership: string };
}): Record<string, unknown> {
  const { join } = process.getBuiltinModule("node:path") as typeof import("node:path");
  const root = inspect.workspace.detected && inspect.workspace.root !== null && inspect.workspace.membership !== "outside"
    ? inspect.workspace.root
    : inspect.target;
  return mcpExpectedEntry(join(root, "node_modules", ".bin", "spin"));
}

async function analyzeMcp(
  cache: AnyCache,
  target: string,
  expected: Record<string, unknown>,
): Promise<SetupInspect["mcp"]> {
  const { join } = await import("node:path");
  const path = join(target, ".mcp.json");
  const text = await readText(cache, path);
  if (text === null) {
    return {
      file: ".mcp.json",
      present: false,
      configured: false,
      conflicting: false,
      problem: null,
    };
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return {
      file: ".mcp.json",
      present: true,
      configured: false,
      conflicting: true,
      problem: ".mcp.json is not strict JSON; merge the Spin server entry by hand.",
    };
  }
  if (!isRecord(parsed)) {
    return {
      file: ".mcp.json",
      present: true,
      configured: false,
      conflicting: true,
      problem: ".mcp.json must be a JSON object.",
    };
  }
  const servers = parsed["mcpServers"];
  if (servers !== undefined && !isRecord(servers)) {
    return {
      file: ".mcp.json",
      present: true,
      configured: false,
      conflicting: true,
      problem: ".mcp.json mcpServers must be an object of server entries.",
    };
  }
  const spinEntry = isRecord(servers) ? servers["spin"] : undefined;
  const matches =
    isRecord(spinEntry) &&
    spinEntry["command"] === expected["command"] &&
    Array.isArray(spinEntry["args"]) &&
    JSON.stringify(spinEntry["args"]) === JSON.stringify(expected["args"]);
  return {
    file: ".mcp.json",
    present: true,
    configured: matches,
    conflicting: spinEntry !== undefined && !matches,
    ...(spinEntry === undefined ? {} : { entry: spinEntry }),
    problem:
      spinEntry !== undefined && !matches
        ? ".mcp.json already names a spin server with a different command; the plan updates only that entry."
        : null,
  };
}

interface SpinScan {
  readonly configured: boolean;
  readonly partial: boolean;
  readonly themes: string[];
  readonly integrationFile: string | null;
  readonly identity: string | null;
  readonly conflicts: string[];
}

async function scanSpin(cache: AnyCache, target: string): Promise<SpinScan> {
  const { join } = await import("node:path");
  const spinDir = join(target, PROJECT_DIR);
  const spinInfo = await statSafe(spinDir);
  const conflicts: string[] = [];
  if (spinInfo?.isFile === true) {
    conflicts.push("spin is a file, not a directory");
    return {
      configured: false,
      partial: true,
      themes: [],
      integrationFile: null,
      identity: null,
      conflicts,
    };
  }
  const themes: string[] = [];
  if (spinInfo?.isDirectory === true) {
    const listed = (await entriesOf(cache, spinDir)) ?? [];
    for (const entry of listed) {
      const dir = join(spinDir, entry);
      if (!(await checkDir(cache, dir))) continue;
      if (!(await checkFile(cache, join(dir, TOKENS_FILENAME)))) continue;
      const text = await readText(cache, join(dir, TOKENS_FILENAME));
      const parsed = parseJsonRecord(text);
      if (parsed === null) {
        conflicts.push(`${PROJECT_DIR}/${entry}/${TOKENS_FILENAME} is not a JSON object`);
        continue;
      }
      themes.push(entry);
    }
    themes.sort();
  }
  let integrationFile: string | null = null;
  let identity: string | null = null;
  const identityOf = (label: string, text: string): string | null => {
    const parsed = parseSource(label, text);
    let found: string | null = null;
    if (parsed.program !== undefined) {
      walkAst(parsed.program, (node) => {
        if (found !== null) return;
        if (node.type !== "Property") return;
        const key = identifierName(node.key) ?? astString(node, "name");
        if (key !== "specifierPrefix") return;
        const value = astRecord(node.value);
        if (typeof value?.value === "string" && isSpecifierPrefix(value.value)) found = value.value;
      });
    }
    return found;
  };
  for (const file of INTEGRATION_FILES) {
    const text = await readText(cache, join(target, file));
    if (text === null) continue;
    integrationFile = file;
    identity = identityOf(file, text);
    break;
  }
  const manifestText =
    (await readText(cache, join(target, PROJECT_DIR, MANIFEST_GEN_FILENAME))) ??
    (await readText(cache, join(target, PROJECT_DIR, MANIFEST_GEN_JS_FILENAME)));
  if (integrationFile === null) {
    for (const entry of DESIGN_SYSTEM_ENTRY_FILES) {
      if (!entry.startsWith("index.")) continue;
      const text = await readText(cache, join(target, PROJECT_DIR, entry));
      if (text === null) continue;
      const recognized =
        manifestText !== null ||
        (text.includes("@spinjs/dev/design-system") && text.includes("createDesignSystem"));
      if (!recognized) continue;
      integrationFile = `${PROJECT_DIR}/${entry}`;
      break;
    }
  }
  if (identity === null && manifestText !== null) {
    identity = identityOf(`spin/${MANIFEST_GEN_FILENAME}`, manifestText);
  }
  const configured = integrationFile !== null && themes.length > 0;
  const partial = !configured && (spinInfo?.isDirectory === true || integrationFile !== null);
  return {
    configured,
    partial,
    themes,
    integrationFile,
    identity,
    conflicts,
  };
}

/** Read the shipped catalog from the installed packages, never the project. */
async function shippedRoots(roots: readonly (string | null | undefined)[]): Promise<string[]> {
  const { createRequire } = process.getBuiltinModule("node:module") as typeof import("node:module");
  const { fileURLToPath } = process.getBuiltinModule("node:url") as typeof import("node:url");
  const { dirname, join } = await import("node:path");
  const { stat } = await import("node:fs/promises");
  const candidates: string[] = [];
  const add = (root: string): void => {
    if (root !== "" && !candidates.includes(root)) candidates.push(root);
  };
  const resolveSpin = (from: string): void => {
    try {
      add(dirname(createRequire(from).resolve("@spinjs/spin")));
    } catch {
      // Try the next evidence root.
    }
  };
  resolveSpin(import.meta.url);
  for (const root of roots) {
    if (root === null || root === undefined || root === "") continue;
    resolveSpin(join(root, "package.json"));
    add(join(root, "spin-examples"));
  }
  let dir = dirname(fileURLToPath(import.meta.url));
  for (let depth = 0; depth < 8; depth++) {
    add(join(dir, "spin-examples"));
    add(join(dir, "dist", "spin-examples"));
    const parent = dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  const existing: string[] = [];
  for (const root of candidates) {
    try {
      if ((await stat(root)).isDirectory()) existing.push(root);
    } catch {
      // Not this root.
    }
  }
  return existing;
}

async function shippedCatalog(
  roots: readonly (string | null | undefined)[] = [],
): Promise<SetupInspect["catalog"]> {
  const { readdir } = await import("node:fs/promises");
  const { join } = await import("node:path");
  const components: Array<{ name: string; examples: string[] }> = [];
  for (const root of await shippedRoots(roots)) {
    const dirs = await readdir(root, { withFileTypes: true }).catch(() => []);
    for (const dir of dirs) {
      if (!dir.isDirectory() || dir.name.includes(".") || dir.name === "shared") continue;
      const examplesDir = join(root, dir.name, "examples");
      const files = await readdir(examplesDir).catch(() => [] as string[]);
      const examples = files
        .filter((file) => file.endsWith(".spin"))
        .map((file) => file.slice(0, -".spin".length))
        .sort();
      if (examples.length === 0) continue;
      const name = dir.name.startsWith("spin-") ? dir.name.slice("spin-".length) : dir.name;
      if (!components.some((entry) => entry.name === name)) components.push({ name, examples });
    }
    if (components.length > 0) break;
  }
  return {
    primitives: shippedPrimitiveNames(),
    components: components.sort((a, b) => (a.name < b.name ? -1 : 1)),
    languages: Object.keys(designLanguages),
  };
}

async function installCommandFor(
  manager: SetupInspect["packageManager"]["suggested"] | SetupChoices["packageManager"] | null,
  cwd: string,
): Promise<{ packageManager: "npm" | "pnpm" | "yarn" | "bun"; argv: string[]; display: string; cwd: string } | null> {
  if (manager === "unknown" || manager === undefined || manager === null) return null;
  if (!["npm", "pnpm", "yarn", "bun"].includes(manager)) return null;
  const argv = [...MANAGER_COMMANDS[manager]!];
  return { packageManager: manager, argv, display: shellDisplay(argv), cwd };
}

function lockfileImpactFor(manager: "npm" | "pnpm" | "yarn" | "bun", cwd: string, workspace: boolean): string {
  const file =
    manager === "npm" ? "package-lock.json" : manager === "pnpm" ? "pnpm-lock.yaml" : manager === "yarn" ? "yarn.lock" : "bun.lock";
  return `${workspace ? "Updates the workspace lockfile" : "Updates"} ${file} in ${cwd}.`;
}

async function inspectInternal(
  input: SetupInspectInput,
  cache: InspectCache,
): Promise<SetupInspect> {
  const { join, relative } = await import("node:path");
  const rawRoot = input.root ?? process.cwd();
  const resolved = resolveTarget(rawRoot, input.path);
  const launch = await canonicalPath(resolved.launch);
  const target = await canonicalPath(resolved.target);
  const warnings: string[] = [];
  const conflicts: string[] = [];
  const targetInfo = await statSafe(target);
  const exists = targetInfo !== null;
  if (targetInfo?.isFile === true) conflicts.push("the selected location is a file, not a directory");
  const workspaceScan = await findWorkspace(cache, launch, target);
  if (workspaceScan.membership === "outside") {
    if (workspaceScan.detected && workspaceScan.root !== null) {
      if (!within(workspaceScan.root, target)) {
        conflicts.push(`the selected location is outside the workspace at ${workspaceScan.root}`);
      }
    } else if (!within(launch, target)) {
      conflicts.push(`the selected location is outside ${launch}`);
    }
  }
  const manifest = exists ? await readManifest(cache, target) : null;
  const packageName = manifestName(manifest ?? undefined) ?? null;
  const scripts = manifestScripts(manifest);
  const deps = dependencyTables(manifest);
  const workspaceRootManifest =
    workspaceScan.root !== null && workspaceScan.root !== target
      ? await readManifest(cache, workspaceScan.root)
      : null;
  const workspaceDeps = dependencyTables(workspaceRootManifest);
  const allDeps = { ...workspaceDeps.all, ...deps.all };
  const nodeRoots = [target, ...(workspaceScan.root !== null && workspaceScan.root !== target ? [workspaceScan.root] : []), launch];

  const lockfileManagers: Array<{ file: string; manager: string }> = [];
  const managerDirs = [target, ...(workspaceScan.root !== null && workspaceScan.root !== target ? [workspaceScan.root] : []), launch].filter(
    (dir, index, all) => all.indexOf(dir) === index,
  );
  for (const dir of managerDirs) {
    const listed = (await entriesOf(cache, dir)) ?? [];
    for (const [file, manager] of LOCKFILE_MANAGERS) {
      if (listed.includes(file)) {
        const rel = posix(relative(launch, join(dir, file))) || file;
        if (!lockfileManagers.some((entry) => entry.file === rel)) lockfileManagers.push({ file: rel, manager });
      }
    }
  }
  const manager = managerEvidence(
    lockfileManagers,
    packageManagerFromField(manifest) ?? packageManagerFromField(workspaceRootManifest),
    manifest?.["packageManager"] !== undefined ? PACKAGE_JSON : workspaceRootManifest?.["packageManager"] !== undefined ? `${posix(relative(launch, workspaceScan.root ?? ".\\"))}/package.json` : null,
  );

  const declared: Record<string, string> = {};
  const resolvedVersions: Record<string, string> = {};
  const missing: string[] = [];
  for (const name of KNOWN_TOOLS) {
    const raw = allDeps[name];
    if (typeof raw === "string") declared[name] = raw;
    const version = await resolvedVersion(cache, nodeRoots, name);
    if (version !== null) resolvedVersions[name] = version;
  }
  const localSpin = resolvedVersions["@spinjs/dev"] !== undefined;
  const version = toolchainVersion();
  const installTargetExists = manifest !== null;
  const needsSpinPackages =
    manifest !== null &&
    (deps.all["@spinjs/dev"] === undefined || deps.all["@spinjs/spin"] === undefined);
  const needsInstall =
    (needsSpinPackages && (!localSpin || resolvedVersions["@spinjs/spin"] === undefined)) ||
    (installTargetExists && !localSpin && manifest === null);
  const installPackages: SetupInspect["install"]["packages"] = [];
  if (!installTargetExists || deps.all["@spinjs/dev"] === undefined) {
    installPackages.push({
      name: "@spinjs/dev",
      range: version,
      reason: "the Spin toolchain, plugin, and CLI",
      present: localSpin,
    });
  }
  if (!installTargetExists || deps.all["@spinjs/spin"] === undefined) {
    installPackages.push({
      name: "@spinjs/spin",
      range: version,
      reason: "the runtime and compiler for Spin utilities and components",
      present: resolvedVersions["@spinjs/spin"] !== undefined,
    });
  }
  const installCwd = workspaceScan.detected && workspaceScan.root !== null && workspaceScan.membership === "member"
    ? workspaceScan.root
    : target;
  const suggestedManager = manager.suggested === "unknown" ? null : manager.suggested;
  const installCommand = await installCommandFor(suggestedManager, installCwd);
  if (!localSpin) {
    warnings.push("Spin is running from a temporary launcher; add @spinjs/dev to this project for local builds and MCP.");
  }
  const installEvidence: SetupInspect["install"] = {
    needed: needsInstall,
    packages: installPackages,
    command: needsInstall ? installCommand : null,
    lockfileImpact:
      suggestedManager === null
        ? "Choose a package manager before installing."
        : lockfileImpactFor(suggestedManager, installCwd, workspaceScan.detected && workspaceScan.root === installCwd),
  };

  const configFiles = await configFilesIn(cache, target);
  const scriptInfo = scriptEvidence(scripts, allDeps);
  const bundlerMap = new Map<string, { evidence: string[]; configFiles: string[]; wired: boolean; pluginCall: string | null; active: boolean }>();
  const ensureBundler = (name: string) => {
    const held = bundlerMap.get(name) ?? { evidence: [], configFiles: [], wired: false, pluginCall: null, active: false };
    bundlerMap.set(name, held);
    return held;
  };
  for (const config of configFiles) {
    let name = config.bundler;
    if (name === "spin-config") {
      const method = config.analysis.pluginCall?.split(".")[1]?.replace("()", "");
      name = method === "bun" ? "bun" : method === "esbuild" ? "esbuild" : "esbuild";
    }
    if (name === "uno") {
      warnings.push(`${config.file} is an UnoCSS config; add the Spin plugin manually.`);
      continue;
    }
    const held = ensureBundler(name);
    held.configFiles.push(config.file);
    held.evidence.push(config.file);
    held.active = true;
    if (config.analysis.wired) {
      held.wired = true;
      held.pluginCall = config.analysis.pluginCall;
    }
    if (config.analysis.error !== null) held.evidence.push(config.analysis.error);
  }
  for (const [name, evidence] of scriptInfo.bundlers) {
    if (name === "esbuild" || name === "bun") {
      // A script naming esbuild/bun build is build-host evidence, not necessarily a Spin config.
      const held = ensureBundler(name);
      held.active = true;
      held.evidence.push(...evidence.evidence);
    } else {
      const held = ensureBundler(name);
      held.active = true;
      held.evidence.push(...evidence.evidence);
    }
  }
  const buildFiles = new Set<string>();
  const listedRoot = (await entriesOf(cache, target)) ?? [];
  for (const candidate of ["build.ts", "build.mts", "build.mjs", "build.js", "scripts/build.ts", "scripts/build.mjs", "scripts/build.js"]) {
    if (listedRoot.includes(candidate) || (candidate.includes("/") && (await checkFile(cache, join(target, candidate))))) {
      buildFiles.add(candidate);
    }
  }
  for (const file of scriptReferencedFiles(scripts)) {
    if (await checkFile(cache, join(target, file))) buildFiles.add(file);
  }
  for (const file of buildFiles) {
    const source = (await readText(cache, join(target, file))) ?? "";
    const evidence = buildScriptEvidence(file, source);
    if (evidence.usesBunBuild) {
      const held = ensureBundler("bun");
      held.active = true;
      held.evidence.push(`${file} calls Bun.build`);
    }
    if (evidence.usesEsbuild) {
      const held = ensureBundler("esbuild");
      held.active = true;
      held.evidence.push(`${file} calls esbuild`);
    }
  }
  for (const config of configFiles) {
    if (config.bundler === "spin-config") {
      const source = (await readText(cache, join(target, config.file))) ?? "";
      if (/spin\.[bB]un\s*\(|["']bun["']/.test(source)) ensureBundler("bun").evidence.push(`${config.file} names bun`);
      else if (/spin\.esbuild\s*\(|esbuild/.test(source)) ensureBundler("esbuild").evidence.push(`${config.file} names esbuild`);
    }
  }
  for (const name of ["vite", "rspack", "webpack", "rollup", "rolldown", "esbuild", "bun"]) {
    const depName = name === "rspack" ? "@rspack/core" : name;
    if (allDeps[name] !== undefined || allDeps[depName] !== undefined) {
      const held = ensureBundler(name);
      held.evidence.push(`dependency ${depName}${allDeps[depName] !== undefined ? `@${String(allDeps[depName])}` : ""}`);
    }
  }
  const bundlers: SetupInspect["bundlers"] = [...bundlerMap.entries()]
    .map(([name, held]) => ({
      name,
      evidence: [...new Set(held.evidence)],
      configFiles: [...new Set(held.configFiles)],
      wired: held.wired,
      pluginCall: held.pluginCall,
      active: held.active,
    }))
    .sort((a, b) => (a.name < b.name ? -1 : 1));
  const activeBundlers = bundlers.filter((entry) => entry.active && entry.name !== "esbuild" && entry.name !== "bun");
  const buildScriptBundlers = bundlers.filter((entry) => entry.active && (entry.name === "esbuild" || entry.name === "bun"));
  const activeNames = [...new Set([...activeBundlers, ...buildScriptBundlers].map((entry) => entry.name))];
  const dependencyOnly = bundlers.filter((entry) => !entry.active).map((entry) => entry.name);
  const frameworks = scriptInfo.frameworks.filter((name) => FRAMEWORK_MANAGED.includes(name as (typeof FRAMEWORK_MANAGED)[number]));
  let host: SetupInspect["host"];
  if (frameworks.length > 0) {
    host = {
      name: frameworks[0]!,
      evidence: frameworks.map((name) => `dependency/script names ${name}`),
      supported: false,
      manual: true,
      reason: `${frameworks[0]} manages the build; add the Spin plugin and stylesheet manually.`,
      choices: activeNames,
    };
    conflicts.push(`framework-managed host ${frameworks[0]} needs manual wiring`);
  } else if (activeNames.length > 1) {
    host = {
      name: null,
      evidence: bundlers.filter((entry) => activeNames.includes(entry.name)).flatMap((entry) => entry.evidence),
      supported: true,
      manual: true,
      reason: `multiple build hosts detected (${activeNames.join(", ")}); choose one`,
      choices: activeNames,
    };
    conflicts.push(`multiple build hosts detected (${activeNames.join(", ")}); choose one`);
  } else if (activeNames.length === 1) {
    const name = activeNames[0]!;
    const held = bundlers.find((entry) => entry.name === name)!;
    host = {
      name,
      evidence: held.evidence,
      supported: true,
      manual: false,
      reason: null,
      choices: [name],
    };
  } else if (dependencyOnly.length > 0) {
    host = {
      name: null,
      evidence: bundlers.filter((entry) => dependencyOnly.includes(entry.name)).flatMap((entry) => entry.evidence),
      supported: true,
      manual: true,
      reason: `dependency evidence only (${dependencyOnly.join(", ")}); choose a host or wire it manually`,
      choices: dependencyOnly,
    };
    warnings.push("A bundler dependency is present without an active config or build script; choose a host or configure manually.");
  } else {
    host = {
      name: null,
      evidence: [],
      supported: false,
      manual: true,
      reason: "No supported build config or build script was found; wire Spin manually.",
      choices: [],
    };
  }

  const browserRaw = await analyzeBrowser(cache, target, frameworks, scripts);
  const browser: SetupInspect["browser"] = {
    entries: browserRaw.entries,
    entry: browserRaw.entry,
    multiple: browserRaw.multiple,
    ssr: browserRaw.ssr,
    stylesheetImport: browserRaw.stylesheetImport,
    stylesheetImportable: browserRaw.stylesheetImportable,
    reason: browserRaw.reason,
  };

  const linter = await analyzeLinter(cache, target, allDeps);
  const skillsRaw = await projectSkillStatus(target);
  const suggestedSkillHome = skillsRaw.dirs.find((entry) => entry.general)?.dir ?? ".agents/skills";
  const skills: SetupInspect["skills"] = { homes: skillsRaw.dirs, suggestedDir: suggestedSkillHome };
  const spin = await scanSpin(cache, target);
  const expectedMcp = expectedMcpEntry({
    target,
    workspace: { detected: workspaceScan.detected, root: workspaceScan.root, membership: workspaceScan.membership },
  });
  const mcp = await analyzeMcp(cache, target, expectedMcp);
  const catalog = await shippedCatalog([target, workspaceScan.root, launch, rawRoot]);
  const openable = spin.configured;
  const membership = workspaceScan.detected
    ? workspaceScan.membership
    : target === launch
      ? "root"
      : !exists && within(launch, target)
        ? "new"
        : "outside";
  const workspace = {
    detected: workspaceScan.detected,
    root: workspaceScan.root,
    members: workspaceScan.members,
    membership,
  };
  const packageInfo: SetupInspect["package"] = {
    manifestPath: exists ? (await checkFile(cache, join(target, PACKAGE_JSON))) ? PACKAGE_JSON : null : null,
    name: packageName,
    scripts,
  };
  return {
    root: launch,
    path: resolved.displayPath,
    target,
    exists,
    workspace,
    package: packageInfo,
    spin,
    packageManager: manager,
    tools: {
      declared,
      resolved: resolvedVersions,
      missing: missing.length > 0 ? missing : KNOWN_TOOLS.filter((name) => declared[name] !== undefined && resolvedVersions[name] === undefined),
      launcher: { local: localSpin, temporary: !localSpin },
    },
    install: installEvidence,
    bundlers,
    host,
    browser,
    linter,
    skills,
    mcp,
    frameworks,
    catalog,
    conflicts: [...new Set([...conflicts, ...spin.conflicts, ...linter.conflicts])],
    warnings: [...new Set(warnings)],
    openable,
  };
}

export async function inspectSetup(input: SetupInspectInput): Promise<SetupInspect> {
  const parsed = v.parse(SetupInspectInputSchema, input);
  return await inspectInternal(parsed, { files: newCache(), lockfiles: new Map() });
}

/* --------------------------------------------------------- wiring -- */

interface ConfigWireResult {
  readonly status: "wired" | "updated" | "manual";
  readonly text?: string;
  readonly reason?: string;
  readonly pluginCall?: string;
}

function objectEndInsertion(source: string, objectStart: number, objectEnd: number, property: string): string {
  const inside = source.slice(objectStart + 1, objectEnd - 1);
  const trimmed = inside.trimEnd();
  const separator = trimmed === "" || trimmed.endsWith(",") ? "" : ",";
  return `${separator}\n  ${property},\n`;
}

function wireConfigSource(file: string, source: string, bundler: string): ConfigWireResult {
  const analysis = analyzeConfigSource(file, source);
  if (analysis.error !== null) {
    return { status: "manual", reason: analysis.error };
  }
  if (analysis.wired) {
    if (analysis.pluginCall !== null) {
      const method = analysis.pluginCall.split(".")[1]?.replace("()", "");
      if (method !== undefined && method !== BUNDLER_METHOD[bundler]) {
        return {
          status: "manual",
          reason: `${file} already calls ${analysis.pluginCall}; change it to spin.${BUNDLER_METHOD[bundler]}() or remove it first.`,
        };
      }
    }
    return { status: "wired" };
  }
  if (/\bmodule\.exports\b|\brequire\s*\(/.test(source)) {
    return {
      status: "manual",
      reason: `${file} is a CommonJS module; convert it to ESM or add the Spin plugin by hand.`,
    };
  }
  const { program, errors } = parseSource(file, source);
  if (errors.length > 0 || program === undefined) {
    return { status: "manual", reason: `cannot parse ${file}: ${errors[0] ?? "not a module"}` };
  }
  const { bindings, importEnd } = spinImportOf(program);
  const existingBinding = [...bindings.keys()][0];
  const binding = existingBinding ?? "spin";
  const call = `${binding}.${BUNDLER_METHOD[bundler]}()`;
  let insertion: { start: number; end: number; text: string } | undefined;
  const esbuildStyle = bundler === "esbuild" || bundler === "bun";
  if (esbuildStyle) {
    let pluginsArray: AstNode | undefined;
    for (const statement of astNodes(program?.body)) {
      if (statement.type !== "ExportNamedDeclaration") continue;
      const declaration = astRecord(statement.declaration);
      if (declaration?.type !== "VariableDeclaration") continue;
      for (const raw of astArray(declaration, "declarations")) {
        const declarator = astRecord(raw);
        if (declarator === undefined) continue;
        const id = identifierName(declarator.id);
        if (id !== "plugins") continue;
        const init = astRecord(declarator.init);
        if (init?.type === "ArrayExpression") pluginsArray = init;
        else return { status: "manual", reason: `${file} exports plugins that are not an array literal.` };
      }
    }
    if (pluginsArray === undefined) {
      return {
        status: "manual",
        reason: `${file} does not export a top-level \`plugins\` array; add one by hand.`,
      };
    }
    if (typeof pluginsArray.start !== "number" || typeof pluginsArray.end !== "number") {
      return { status: "manual", reason: `cannot locate the plugins array in ${file}.` };
    }
    const elements = astArray(pluginsArray, "elements");
    const charBefore = source.slice(pluginsArray.start, pluginsArray.end - 1).trimEnd();
    const separator = elements.length === 0 || charBefore.endsWith(",") ? "" : ", ";
    insertion = {
      start: pluginsArray.end - 1,
      end: pluginsArray.end - 1,
      text: `${separator}${call}`,
    };
  } else {
    let objectNode: AstNode | undefined;
    for (const statement of astNodes(program?.body)) {
      if (statement.type !== "ExportDefaultDeclaration") continue;
      let declaration = astRecord(statement.declaration);
      if (declaration?.type === "CallExpression") {
        const callee = identifierName(declaration.callee);
        if (callee !== "defineConfig") {
          return { status: "manual", reason: `${file} default export is a call this plan cannot edit safely.` };
        }
        const arg = astRecord(astArray(declaration, "arguments")[0]);
        if (arg?.type !== "ObjectExpression") {
          return { status: "manual", reason: `${file} uses a dynamic config function; wire the plugin by hand.` };
        }
        objectNode = arg;
      } else if (declaration?.type === "ObjectExpression") {
        objectNode = declaration;
      } else if (declaration?.type === "Identifier") {
        const id = identifierName(declaration);
        for (const other of astNodes(program?.body)) {
          if (other.type !== "VariableDeclaration") continue;
          for (const raw of astArray(other, "declarations")) {
            const declarator = astRecord(raw);
            if (declarator === undefined || identifierName(declarator.id) !== id) continue;
            const init = astRecord(declarator.init);
            if (init?.type === "ObjectExpression") objectNode = init;
          }
        }
        if (objectNode === undefined) {
          return { status: "manual", reason: `${file} default export could not be bound to an object literal.` };
        }
      } else {
        return { status: "manual", reason: `${file} default export is not an object literal.` };
      }
    }
    if (objectNode === undefined) {
      return { status: "manual", reason: `${file} has no default export object to wire.` };
    }
    if (typeof objectNode.start !== "number" || typeof objectNode.end !== "number") {
      return { status: "manual", reason: `cannot locate the config object in ${file}.` };
    }
    let pluginsProperty: AstNode | undefined;
    for (const raw of astArray(objectNode, "properties")) {
      const property = astRecord(raw);
      if (property?.type !== "Property") {
        if (property?.type === "SpreadElement") continue;
        continue;
      }
      const key = identifierName(property.key) ?? astString(property, "name");
      if (key === "plugins") pluginsProperty = property;
    }
    if (pluginsProperty !== undefined) {
      const value = astRecord(pluginsProperty.value);
      if (value?.type !== "ArrayExpression") {
        return {
          status: "manual",
          reason: `${file} holds plugins in a value this plan cannot edit as a literal array.`,
        };
      }
      if (typeof value.start !== "number" || typeof value.end !== "number") {
        return { status: "manual", reason: `cannot locate the plugins array in ${file}.` };
      }
      const elements = astArray(value, "elements");
      const inside = source.slice(value.start, value.end - 1).trimEnd();
      const separator = elements.length === 0 || inside.endsWith(",") ? "" : ", ";
      insertion = {
        start: value.end - 1,
        end: value.end - 1,
        text: `${separator}${call}`,
      };
    } else {
      insertion = {
        start: objectNode.end - 1,
        end: objectNode.end - 1,
        text: objectEndInsertion(source, objectNode.start, objectNode.end, `plugins: [${call}]`),
      };
    }
  }
  const edits: Array<{ start: number; end: number; text: string }> = [];
  if (existingBinding === undefined) {
    if (importEnd !== null) {
      edits.push({
        start: importEnd,
        end: importEnd,
        text: `\nimport { spin } from "@spinjs/dev/plugin";`,
      });
    } else {
      edits.push({ start: 0, end: 0, text: `import { spin } from "@spinjs/dev/plugin";\n` });
    }
  }
  if (insertion !== undefined) edits.push(insertion);
  edits.sort((a, b) => b.start - a.start);
  let text = source;
  for (const edit of edits) {
    text = text.slice(0, edit.start) + edit.text + text.slice(edit.end);
  }
  return { status: "updated", text, pluginCall: call };
}

interface StylesheetWireResult {
  readonly status: "present" | "addable" | "manual";
  readonly specifier: string;
  readonly text?: string;
  readonly reason?: string;
}

function planStylesheetImport(source: string, file: string, prefix: string): StylesheetWireResult {
  const specifier = `${prefix}/styles.css`;
  const { program, errors } = parseSource(file, source);
  if (errors.length > 0 || program === undefined) {
    return { status: "manual", specifier, reason: `cannot parse ${file}: ${errors[0] ?? "not an ES module"}` };
  }
  const statements = astNodes(program?.body);
  let directiveEnd: number | null = null;
  let lastCssEnd: number | null = null;
  for (const statement of statements) {
    if (statement.type === "ExpressionStatement") {
      const directive = statement.directive;
      const expr = astRecord(statement.expression);
      if (typeof directive === "string" || (expr?.type === "Literal" && typeof expr.value === "string")) {
        if (directiveEnd === null && typeof statement.end === "number") directiveEnd = statement.end;
        continue;
      }
    }
    if (statement.type === "ImportDeclaration") {
      const sourceRecord = astRecord(statement.source);
      const imported = typeof sourceRecord?.value === "string" ? sourceRecord.value : "";
      if (imported === specifier) return { status: "present", specifier };
      if (/\.css($|\?)/.test(imported) && typeof statement.end === "number") {
        lastCssEnd = statement.end;
      }
    }
  }
  const insertion = lastCssEnd ?? directiveEnd ?? 0;
  const text =
    insertion === 0
      ? `import ${JSON.stringify(specifier)};\n${source}`
      : `${source.slice(0, insertion)}\nimport ${JSON.stringify(specifier)};${source.slice(insertion)}`;
  return { status: "addable", specifier, text };
}

/* ----------------------------------------------------- plan files -- */

function isPlanPathSafe(path: string): boolean {
  if (path === "" || path.startsWith("/") || path.startsWith("\\")) return false;
  const parts = path.replace(/\\/g, "/").split("/");
  return parts.every((part) => part !== "" && part !== "." && part !== "..");
}

function lineDiff(path: string, before: string | null, after: string): string {
  if (before === after) return "";
  const oldLines = before === null ? [] : before.replace(/\n$/, "").split("\n");
  const newLines = after.replace(/\n$/, "").split("\n");
  const header = before === null ? `--- /dev/null\n+++ b/${path}\n` : `--- a/${path}\n+++ b/${path}\n`;
  const n = oldLines.length;
  const m = newLines.length;
  if (n * m > 250_000) {
    return `${header}@@ -1,${n} +1,${m} @@\n-${oldLines.join("\n-")}\n+${newLines.join("\n+")}\n`;
  }
  const table: number[][] = Array.from({ length: n + 1 }, () => Array.from({ length: m + 1 }, () => 0));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      table[i]![j] = oldLines[i] === newLines[j] ? 1 + table[i + 1]![j + 1]! : Math.max(table[i + 1]![j]!, table[i]![j + 1]!);
    }
  }
  const ops: Array<{ kind: " " | "+" | "-"; line: string }> = [];
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (oldLines[i] === newLines[j]) {
      ops.push({ kind: " ", line: oldLines[i]! });
      i++;
      j++;
    } else if (table[i + 1]![j]! >= table[i]![j + 1]!) {
      ops.push({ kind: "-", line: oldLines[i]! });
      i++;
    } else {
      ops.push({ kind: "+", line: newLines[j]! });
      j++;
    }
  }
  while (i < n) ops.push({ kind: "-", line: oldLines[i++]! });
  while (j < m) ops.push({ kind: "+", line: newLines[j++]! });
  const context = 3;
  const changed = ops.map((op, index) => (op.kind !== " " ? index : -1)).filter((index) => index >= 0);
  if (changed.length === 0) return "";
  const ranges: Array<[number, number]> = [];
  for (const index of changed) {
    const start = Math.max(0, index - context);
    const end = Math.min(ops.length - 1, index + context);
    const last = ranges.at(-1);
    if (last !== undefined && start <= last[1] + 1) last[1] = Math.max(last[1], end);
    else ranges.push([start, end]);
  }
  const out: string[] = [header.trimEnd()];
  let oldLine = 1;
  let newLine = 1;
  let cursor = 0;
  for (const [start, end] of ranges) {
    while (cursor < start) {
      const op = ops[cursor]!;
      if (op.kind !== "+") oldLine++;
      if (op.kind !== "-") newLine++;
      cursor++;
    }
    const slice = ops.slice(start, end + 1);
    const oldCount = slice.filter((op) => op.kind !== "+").length;
    const newCount = slice.filter((op) => op.kind !== "-").length;
    out.push(`@@ -${oldLine},${oldCount} +${newLine},${newCount} @@`);
    for (const op of slice) out.push(`${op.kind}${op.line}`);
    cursor = end + 1;
  }
  return `${out.join("\n")}\n`;
}

async function manifestFromDisk(
  cache: AnyCache,
  target: string,
): Promise<Record<string, ManifestBrandLayout>> {
  const { join } = await import("node:path");
  const spinDir = join(target, PROJECT_DIR);
  const dirs = (await entriesOf(cache, spinDir)) ?? [];
  const brands: Record<string, ManifestBrandLayout> = {};
  for (const brand of [...dirs].sort()) {
    const brandDir = join(spinDir, brand);
    if (!(await checkDir(cache, brandDir))) continue;
    if (!(await checkFile(cache, join(brandDir, TOKENS_FILENAME)))) continue;
    let collection: string | undefined;
    const brandDoc = await readJsonFile(cache, join(brandDir, "brand.json"));
    if (isRecord(brandDoc) && isRecord(brandDoc["icons"]) && typeof brandDoc["icons"]["collection"] === "string") {
      collection = brandDoc["icons"]["collection"] as string;
    }
    const files = (await entriesOf(cache, join(brandDir, "themes"))) ?? [];
    const palettes = files.filter((file) => file.endsWith(".palette.json")).map((file) => file.slice(0, -".palette.json".length));
    const spacings = files.filter((file) => file.endsWith(".spacing.json")).map((file) => file.slice(0, -".spacing.json".length));
    brands[brand] = {
      tokens: true,
      ...(collection === undefined ? {} : { collection }),
      palettes,
      spacings,
    };
  }
  return brands;
}

function includeCovers(include: readonly string[], relPath: string): boolean {
  const rel = relPath.replace(/^\.\//, "");
  for (const raw of include) {
    if (raw.startsWith("!")) continue;
    const pattern = raw.replace(/^\.\//, "");
    if (pattern === "." || pattern === "**" || pattern === "**/*" || pattern === "*") {
      if (pattern === "*") continue;
      return true;
    }
    const regexText = pattern
      .replace(/[.+?^${}()|[\]\\]/g, "\\$&")
      .replace(/\*\*\//g, "(?:.*/)?")
      .replace(/\*\*/g, ".*")
      .replace(/\*/g, "[^/]*");
    if (new RegExp(`^${regexText}$`).test(rel)) return true;
    if (rel === pattern || rel.startsWith(`${pattern}/`)) return true;
  }
  return false;
}

function iconStyleNames(): string[] {
  return [...new Set([...TABLER_ICONS.styles, ...PH_ICONS.styles])];
}

function exampleImportRewrite(html: string): string {
  return html.replace(
    /from\s+(["'])\.\.\/[^"']+\.(?:presentation|machine|platform)\.(?:ts|js)\1/g,
    'from "@spinjs/spin/machines"',
  );
}

async function shippedExample(
  component: string,
  example: string,
  roots: readonly (string | null | undefined)[] = [],
): Promise<{ source: string; example: string; resolvedName: string } | null> {
  const { readdir, readFile } = await import("node:fs/promises");
  const { join } = await import("node:path");
  for (const root of await shippedRoots(roots)) {
    try {
      const dirs = await readdir(root, { withFileTypes: true });
      let dirName: string | undefined;
      for (const dir of dirs) {
        if (!dir.isDirectory()) continue;
        const name = dir.name.startsWith("spin-") ? dir.name.slice("spin-".length) : dir.name;
        if (name === component) {
          dirName = dir.name;
          break;
        }
      }
      if (dirName === undefined) continue;
      const examplesDir = join(root, dirName, "examples");
      const files = (await readdir(examplesDir).catch(() => [] as string[])).filter((file) => file.endsWith(".spin")).sort();
      const stems = files.map((file) => file.slice(0, -".spin".length));
      const picked = stems.includes(example) ? example : stems.includes("basic") ? "basic" : stems[0];
      if (picked === undefined) continue;
      const raw = await readFile(join(examplesDir, `${picked}.spin`), "utf8");
      const html = await resolveIncludes(raw, `${dirName}/examples/${picked}.spin`, async (rel) => {
        if (!rel.startsWith(`${dirName}/examples/`)) throw new Error(`include ${rel} escapes ${dirName}/examples/`);
        return await readFile(join(root, rel), "utf8");
      });
      return { source: html, example: picked, resolvedName: component };
    } catch {
      // Try the next shipped source.
    }
  }
  return null;
}

function packageManifestFiles(options: {
  system: string;
  brand: string;
  design: SetupDesign;
  full: ThemeDocument | undefined;
  prefix: string | undefined;
  primitiveNames: readonly string[] | undefined;
  hasStyles: boolean;
  hasComponents: boolean;
  hasPrimitives: boolean;
}): Map<string, string> {
  const files = new Map<string, string>();
  const { system, design, full } = options;
  const prefix = options.prefix;
  const createOptions = prefix === undefined ? "" : `, { prefix: ${JSON.stringify(prefix)} }`;
  if (!design.valid && full === undefined) return files;
  const parsed = design.valid || full !== undefined ? (full === undefined ? undefined : parseTokens(full)) : undefined;
  let tokensJs = "export const tokens = {};\n";
  let tokensDts = "export declare const tokens: Record<string, never>;\n";
  if (parsed?.ok === true) {
    const source = generateTokens(parsed.tree);
    const marker = "export const tokens: Tokens = {";
    const at = source.indexOf(marker);
    const head = at >= 0 ? source.slice(0, at) : "";
    tokensDts = `${head}export declare const tokens: Tokens;\n`;
    tokensJs = `// Generated by Spin. Do not edit.\n${stripTokenTypes(source)}`;
  }
  const collection = design.brandJson.includes('"collection"')
    ? (parseJsonRecord(design.brandJson)?.["icons"] as Record<string, unknown> | undefined)?.["collection"]
    : undefined;
  void collection;
  const iconNames = new Set<string>(Object.keys(MINIMAL_ICONS.icons));
  const styles = iconStyleNames();
  let defaultStyle: string = MINIMAL_ICONS.style;
  const brandRecord = parseJsonRecord(design.brandJson);
  if (isRecord(brandRecord?.["icons"]) && typeof brandRecord["icons"]["stroke"] === "string") {
    defaultStyle = brandRecord["icons"]["stroke"] as string;
  }
  const iconsJs = [
    `import { icon as baseIcon } from "@spinjs/spin";`,
    ``,
    `/** Brand icons by semantic name. */`,
    `export function icon(name, opts = {}) {`,
    `  return baseIcon(name, { style: ${JSON.stringify(defaultStyle)}, ...opts });`,
    `}`,
    ``,
  ].join("\n");
  const iconDts = [
    `export type IconName = ${[...iconNames].sort().map((name) => JSON.stringify(name)).join(" | ") || "never"};`,
    `export type IconStyle = ${styles.map((style) => JSON.stringify(style)).join(" | ") || "never"};`,
    `export declare function icon(name: IconName, opts?: { style?: IconStyle; size?: string }): string;`,
    "",
  ].join("\n");
  const primitiveNames = options.primitiveNames ?? shippedPrimitiveNames();
  const bindings = [...new Set(primitiveNames)]
    .filter((name) => PRIMITIVE_SOURCES[name] !== undefined)
    .map((name) => ({ name, binding: shippedExportName(name, PRIMITIVE_SOURCES[name]!) }))
    .sort((a, b) => (a.name < b.name ? -1 : 1));
  const primitivesJs = bindings.length === 0
    ? "export {};\n"
    : `// Generated by Spin. Do not edit.\n${bindings.map(({ binding }) => `export { ${binding} } from "@spinjs/spin/primitives";`).join("\n")}\n`;
  const primitivesDts = bindings.length === 0
    ? "export {};\n"
    : `${bindings.map(({ binding }) => `export declare const ${binding}: typeof import("@spinjs/spin/primitives").${binding};`).join("\n")}\n`;
  const indexJs = [
    `import { createDesignSystem } from "@spinjs/dev/design-system";`,
    `import manifest from "./spin/manifest.gen.js";`,
    ``,
    `export default createDesignSystem(manifest${createOptions});`,
    ``,
  ].join("\n");
  const ambientDts = [
    `declare module ${JSON.stringify(`${system}/styles.css`)};`,
    `declare module ${JSON.stringify(`${system}/components`)};`,
    "",
  ].join("\n");
  const indexDts = [
    `/// <reference path="./ambient.d.ts" />`,
    `import type { DesignSystem } from "@spinjs/dev/design-system";`,
    ``,
    `declare const designSystem: DesignSystem;`,
    `export default designSystem;`,
    "",
  ].join("\n");
  files.set("index.js", indexJs);
  files.set("index.d.ts", indexDts);
  files.set("ambient.d.ts", ambientDts);
  files.set("tokens.js", tokensJs);
  files.set("tokens.d.ts", tokensDts);
  files.set("icons.js", iconsJs);
  files.set("icons.d.ts", iconDts);
  if (options.hasPrimitives) {
    files.set("primitives.js", primitivesJs);
    files.set("primitives.d.ts", primitivesDts);
  }
  void system;
  void options.brand;
  void options.hasStyles;
  void options.hasComponents;
  return files;
}

function tsconfigText(options: {
  system: string;
  include: readonly string[];
  hasPrimitives: boolean;
}): string {
  return jsonText({
    compilerOptions: {
      target: "ES2023",
      module: "ESNext",
      moduleResolution: "bundler",
      allowImportingTsExtensions: true,
      strict: true,
      skipLibCheck: true,
      noEmit: true,
      ...(options.hasPrimitives
        ? { paths: { [`${options.system}/primitives`]: [`./${PROJECT_DIR}/${PRIMITIVES_DIR}/index.ts`] } }
        : {}),
    },
    include: [...options.include],
  });
}

/** Update only the brand option in an existing generated app spin.ts, preserving options. */
function mergeAppSpinTs(text: string, brand: string): string | null {
  const { program, errors } = parseSource("spin.ts", text);
  if (errors.length > 0 || program === undefined) return null;
  let obj: AstNode | undefined;
  walkAst(program, (node) => {
    if (obj !== undefined || node.type !== "CallExpression") return;
    const callee = astRecord(node.callee);
    if (identifierName(callee) !== "designSystem") return;
    const arg = astRecord(astNodes(node["arguments"])[0]);
    if (arg?.type === "ObjectExpression") obj = arg;
  });
  if (obj === undefined) return null;
  const properties = astNodes(obj["properties"]);
  for (const property of properties) {
    if (property.type !== "Property") continue;
    const key = identifierName(property.key) ?? astString(property.key, "value");
    if (key !== "brand") continue;
    const value = astRecord(property.value);
    if (typeof value?.start !== "number" || typeof value.end !== "number") return null;
    return `${text.slice(0, value.start)}${JSON.stringify(brand)}${text.slice(value.end)}`;
  }
  if (typeof obj.start !== "number") return null;
  const at = obj.start + 1;
  return `${text.slice(0, at)}\n  brand: ${JSON.stringify(brand)},${text.slice(at)}`;
}

/** Build the plan without touching disk. */
export async function planSetup(input: SetupPlanInput): Promise<SetupPlan> {
  const parsedInput = v.parse(SetupPlanInputSchema, input);
  const choices = v.parse(SetupChoicesSchema, parsedInput.choices);
  const cache: InspectCache = { files: newCache(), lockfiles: new Map() };
  const inspect = await inspectInternal({ root: parsedInput.root, path: parsedInput.path }, cache);
  const { join, relative, dirname } = await import("node:path");
  const target = inspect.target;
  const conflicts: string[] = [];
  const warnings: string[] = [];
  const manual: SetupManualStep[] = [];
  const files: SetupPlannedFile[] = [];
  const composed = composeSetupDesign(choices);
  const design = composed.design;
  const system = design.system;
  const brand = design.brand;
  const spinDir = join(target, PROJECT_DIR);
  const brandDirRel = `${PROJECT_DIR}/${brand}`;
  if (!design.valid) warnings.push("The design has validation issues; fix them before applying.");

  if (inspect.spin.configured) {
    conflicts.push("this location already has a configured Spin design system; open it in Studio instead.");
  }
  const targetInfo = await statSafe(target);
  if (targetInfo?.isFile === true) conflicts.push("the selected location is a file, not a directory");
  if (!inspect.exists) {
    let ancestor = dirname(target);
    for (;;) {
      const info = await statSafe(ancestor);
      if (info !== null) {
        if (!info.isDirectory) conflicts.push(`the selected location sits under a file: ${ancestor}`);
        break;
      }
      const next = dirname(ancestor);
      if (next === ancestor) break;
      ancestor = next;
    }
  }
  const workspaceRoot = inspect.workspace.detected ? inspect.workspace.root : null;
  const workspaceMemberPath =
    workspaceRoot !== null && inspect.workspace.membership !== "outside"
      ? !within(workspaceRoot, target)
        ? false
        : true
      : false;
  if (workspaceRoot !== null && inspect.workspace.membership === "outside" && !within(workspaceRoot, target)) {
    conflicts.push(`the selected location is outside the workspace at ${workspaceRoot}`);
  } else if (workspaceRoot === null && !within(inspect.root, target)) {
    conflicts.push(`the selected location is outside ${inspect.root}`);
  }
  const existingManifest = await readManifest(cache, target);
  const deps = dependencyTables(existingManifest);
  const existingManifestText = await readText(cache, join(target, PACKAGE_JSON));
  if (existingManifest === null && existingManifestText !== null) {
    conflicts.push("package.json is not a JSON object; fix it before applying.");
  }
  if (existingManifestText === null) {
    // A missing manifest is planned, not read.
  }
  if (choices.mode === "app") {
    if (existingManifest !== null && manifestName(existingManifest ?? undefined) === system) {
      conflicts.push(`the design system name "${system}" collides with the app package name; choose another name.`);
    }
    if (Object.hasOwn(deps.all, system)) {
      conflicts.push(`the design system name "${system}" collides with an existing dependency.`);
    }
  } else {
    if (existingManifest !== null) {
      const heldName = manifestName(existingManifest ?? undefined);
      if (heldName !== undefined && heldName !== system) {
        conflicts.push(`this package is named "${heldName}"; keep that name or choose a new package location.`);
      }
      if (existingManifest["type"] !== undefined && existingManifest["type"] !== "module") {
        conflicts.push(`this package declares type "${String(existingManifest["type"])}"; ESM exports need "type": "module".`);
      }
      const exportsField = existingManifest["exports"];
      if (exportsField !== undefined && !isRecord(exportsField)) {
        conflicts.push("package.json exports must be an object so Spin can merge them safely.");
      }
    }
  }
  if (inspect.spin.conflicts.length > 0) conflicts.push(...inspect.spin.conflicts);
  if (inspect.bundlers.some((entry) => entry.configFiles.some((file) => file === "spin.config.ts")) && choices.mode === "app" && inspect.spin.partial && inspect.spin.conflicts.length === 0) {
    // Partial existing spin/ work: preserve; conflicts were reported above.
  }

  for (const issue of design.issues) {
    if (issue.path === "brand" || issue.path === "system" || issue.path === "preset" || issue.path.startsWith("color") || issue.path.startsWith("type")) {
      if (issue.path !== "brand" && issue.path !== "system") {
        conflicts.push(`${issue.path}: ${issue.message}`);
      } else {
        conflicts.push(issue.message);
      }
    }
  }

  const designLayerText = composed.layerText;
  const brandJsonText = composed.brandJsonText;
  const full = composed.full;

  // Existing brand collisions.
  const existingBrandTokens = await readText(cache, join(target, brandDirRel, TOKENS_FILENAME));
  const existingBrandJson = await readText(cache, join(target, brandDirRel, "brand.json"));
  const existingSpinDirInfo = await statSafe(spinDir);
  if (existingSpinDirInfo?.isFile === true) conflicts.push("spin is a file, not a directory");
  if (existingBrandTokens !== null || existingBrandJson !== null) {
    conflicts.push(`a brand named "${brand}" already exists under ${brandDirRel}.`);
  }

  const plannedFiles = new Map<string, { text: string; summary: string }>();
  const planAdd = (rel: string, text: string, summary: string, original?: string | null): void => {
    const before = original === undefined ? null : original;
    if (before === text) return;
    const held = plannedFiles.get(rel);
    if (held !== undefined) {
      if (held.text !== text) conflicts.push(`two proposed changes disagree about ${rel}`);
      return;
    }
    plannedFiles.set(rel, { text, summary });
  };
  const readOriginal = async (rel: string): Promise<string | null> => await readText(cache, join(target, rel));
  const planFile = async (
    rel: string,
    text: string,
    summary: string,
    mode: "create" | "update" = "create",
  ): Promise<void> => {
    if (!isPlanPathSafe(rel)) {
      conflicts.push(`unsafe proposed path: ${rel}`);
      return;
    }
    const original = await readOriginal(rel);
    if (mode === "create" && original !== null && original !== text) {
      conflicts.push(
        `${rel} already exists; refusing to overwrite it. Merge or remove it, then plan again.`,
      );
      return;
    }
    planAdd(rel, text, summary, original);
  };

  // Core design-system source.
  await planFile(`${brandDirRel}/${TOKENS_FILENAME}`, designLayerText, `write the ${brand} tokens`);
  await planFile(`${brandDirRel}/brand.json`, brandJsonText, `write the ${brand} definition`);
  const stylesPath = `${PROJECT_DIR}/${STYLES_FILENAME}`;
  const existingStyles = await readOriginal(stylesPath);
  if (existingStyles === null) {
    await planFile(stylesPath, defaultStylesCss(), "create the project stylesheet");
  }
  const primitiveSelection: readonly string[] | undefined =
    choices.primitives === undefined
      ? undefined
      : choices.primitives.explicit
        ? choices.primitives.names
        : shippedPrimitiveNames();
  if (primitiveSelection !== undefined) {
    const planned = primitiveIndexContent(primitiveSelection);
    if (planned.error !== null || planned.text === null) {
      conflicts.push(planned.error ?? "primitive selection is invalid");
    } else {
      await planFile(`${PROJECT_DIR}/${PRIMITIVES_DIR}/index.ts`, planned.text, "write the primitive selection", "update");
    }
  }
  const hasPrimitiveIndex =
    primitiveSelection !== undefined
      ? true
      : (await checkFile(cache, join(target, PROJECT_DIR, PRIMITIVES_DIR, "index.ts")));

  // Chosen component recipes.
  const selectedComponents: Array<{ component: string; example: string }> = [];
  const componentChoices = choices.components ?? [];
  for (const raw of componentChoices) {
    const [componentPart, examplePart] = raw.split("/");
    const component = componentPart?.trim() ?? "";
    if (component === "") continue;
    if (!inspect.catalog.components.some((entry) => entry.name === component)) {
      conflicts.push(`unknown component recipe "${raw}"`);
      continue;
    }
    const found = await shippedExample(component, examplePart?.trim() || "basic", [
      target,
      workspaceRoot,
      inspect.root,
      process.cwd(),
    ]);
    if (found === null) {
      conflicts.push(`component recipe "${raw}" has no example`);
      continue;
    }
    const rel = `${PROJECT_DIR}/components/${component}/${found.example}.spin`;
    const content = rewriteShippedSpecifiers(exampleImportRewrite(found.source), [system]);
    const existing = await readOriginal(rel);
    if (existing !== null) {
      if (existing === content) continue;
      warnings.push(`existing component ${rel} kept; move it before copying the ${component} example.`);
      selectedComponents.push({ component, example: found.example });
      continue;
    }
    await planFile(rel, content, `add the ${component}/${found.example} component recipe`);
    selectedComponents.push({ component, example: found.example });
  }
  const existingComponentDir = await checkDir(cache, join(target, PROJECT_DIR, "components"));
  const hasComponents = selectedComponents.length > 0 || existingComponentDir;

  // Manifest and design-system entry.
  const packageNameForPrefix =
    existingManifest !== null
      ? manifestName(existingManifest ?? undefined)
      : choices.mode === "package"
        ? system
        : packageNameOfDir(target);
  const derivedPrefix = defaultPrefix(packageNameForPrefix);
  const componentPrefix = derivedPrefix === "app" ? undefined : derivedPrefix;
  const indexOptions = componentPrefix === undefined ? "" : `, { prefix: ${JSON.stringify(componentPrefix)} }`;
  const spinIndexText = [
    `import { createDesignSystem } from "@spinjs/dev/design-system";`,
    `import manifest from "./${MANIFEST_GEN_FILENAME}";`,
    ``,
    `export default createDesignSystem(manifest${indexOptions});`,
    "",
  ].join("\n");
  const existingSpinIndex = await readOriginal(`${PROJECT_DIR}/index.ts`);
  if (existingSpinIndex !== null && existingSpinIndex !== spinIndexText) {
    if (existingSpinIndex.includes("createDesignSystem")) {
      await planFile(`${PROJECT_DIR}/index.ts`, spinIndexText, "update the generated design-system entry", "update");
    } else {
      conflicts.push(`${PROJECT_DIR}/index.ts already exists and is not generated; keep it or merge manually.`);
    }
  } else if (existingSpinIndex === null) {
    await planFile(`${PROJECT_DIR}/index.ts`, spinIndexText, "create the design-system entry");
  }
  const spinTsText = [
    `import designSystem from "./${PROJECT_DIR}/index.ts";`,
    ``,
    `export default designSystem({`,
    `  brand: ${JSON.stringify(brand)},`,
    `});`,
    "",
  ].join("\n");
  if (choices.mode === "app") {
    const existingSpinTs = await readOriginal(`${INTEGRATION_FILES[0]!}`);
    if (existingSpinTs !== null && existingSpinTs !== spinTsText) {
      const merged = mergeAppSpinTs(existingSpinTs, brand);
      if (merged !== null) {
        if (merged !== existingSpinTs) {
          await planFile(`${INTEGRATION_FILES[0]!}`, merged, `select ${brand} while preserving existing config`, "update");
        }
      } else if (existingSpinTs.includes("./spin/index") || existingSpinTs.includes("designSystem({")) {
        conflicts.push(`${INTEGRATION_FILES[0]} could not be parsed safely; keep it or merge the brand option manually.`);
      } else {
        conflicts.push(`${INTEGRATION_FILES[0]} already exists and is not generated; keep it or merge manually.`);
      }
    } else if (existingSpinTs === null) {
      await planFile(`${INTEGRATION_FILES[0]!}`, spinTsText, `create spin.ts selecting ${brand}`);
    }
    const generatedDts = [
      "src/spin-components.d.ts",
      "src/spin-icons.d.ts",
      "src/spin-virtual-modules.d.ts",
    ];
    const existingGitignore = await readOriginal(".gitignore");
    if (existingGitignore === null) {
      await planFile(".gitignore", `${generatedDts.join("\n")}\n`, "ignore generated Spin declarations");
    } else {
      const present = new Set(existingGitignore.split("\n").map((line) => line.trim()));
      const missing = generatedDts.filter((entry) => !present.has(entry));
      if (missing.length > 0) {
        const base = existingGitignore.endsWith("\n") ? existingGitignore : `${existingGitignore}\n`;
        await planFile(".gitignore", `${base}${missing.join("\n")}\n`, "ignore generated Spin declarations", "update");
      }
    }
  }

  const manifestBrands = await manifestFromDisk(cache, target);
  const brandDocParsed = parseJsonRecord(brandJsonText);
  const iconsParsed = brandDocParsed !== null && isRecord(brandDocParsed["icons"]) ? brandDocParsed["icons"] : undefined;
  const plannedCollection = iconsParsed !== undefined && typeof iconsParsed["collection"] === "string"
    ? iconsParsed["collection"]
    : undefined;
  const priorBrandLayout = manifestBrands[brand];
  manifestBrands[brand] = {
    tokens: true,
    ...(plannedCollection === undefined ? {} : { collection: plannedCollection }),
    palettes: priorBrandLayout?.palettes ?? [],
    spacings: priorBrandLayout?.spacings ?? [],
  };
  const hasStyles = true;
  const hasPrimitives = hasPrimitiveIndex || primitiveSelection !== undefined;
  const manifestLayout: ManifestLayout = {
    brands: manifestBrands,
    styles: hasStyles,
    components: hasComponents,
    primitives: hasPrimitives,
    specifierPrefix: system,
  };
  const manifestTs = renderDesignSystemManifest(manifestLayout);
  await planFile(`${PROJECT_DIR}/${MANIFEST_GEN_FILENAME}`, manifestTs, "generate the design-system manifest", "update");

  // Declarations.
  let existingThemes: Record<string, ThemeDocument> = {};
  try {
    const facets = await loadProjectBrand(target, PROJECT_DIR);
    existingThemes = { ...facets.themes };
  } catch {
    existingThemes = {};
  }
  const themesForTypes: Record<string, ThemeDocument> = { ...existingThemes, ...(full === undefined ? {} : { [brand]: full }) };
  const tokenModule = brandTokenModule(themesForTypes, [system]);
  const ambientTokens = tokenModule?.dts ?? "";
  const iconNames = new Set<string>(Object.keys(MINIMAL_ICONS.icons));
  for (const existingBrand of Object.keys(existingThemes)) {
    try {
      const map = await loadBrandMap(spinDir, existingBrand, MINIMAL_ICONS);
      for (const name of Object.keys(map.icons)) iconNames.add(name);
    } catch {
      // Existing icon map unreadable: keep the starter set.
    }
  }
  const ambientIcons = brandIconDeclarations([system], iconNames, iconStyleNames());
  if (ambientTokens !== "") await planFile(`${PROJECT_DIR}/tokens.d.ts`, ambientTokens, "generate theme token declarations", "update");
  if (ambientIcons !== "") await planFile(`${PROJECT_DIR}/icons.d.ts`, ambientIcons, "generate icon declarations", "update");

  const srcDirInfo = await statSafe(join(target, "src"));
  const chosenEntry = choices.wiring?.entry?.trim();
  const entryRelative =
    chosenEntry !== undefined && chosenEntry !== ""
      ? posix(chosenEntry)
      : inspect.browser.entry;
  const entryUnderSrc = entryRelative !== null && (entryRelative.startsWith("src/") || entryRelative === "src");
  const declarationDir =
    srcDirInfo?.isDirectory === true || entryUnderSrc
      ? "src"
      : hasComponents
        ? `${PROJECT_DIR}/components`
        : PROJECT_DIR;
  const declName = declarationDir === `${PROJECT_DIR}/components` ? "components.d.ts" : "spin-components.d.ts";
  const virtualName = "spin-virtual-modules.d.ts";
  const declRel = `${declarationDir}/${declName}`;
  const virtualRel = `${declarationDir}/${virtualName}`;
  const relativeFromDeclToSpin = (file: string): string => {
    const rel = posix(relative(join(target, declarationDir), join(target, PROJECT_DIR, file)));
    return rel.startsWith(".") ? rel : `./${rel}`;
  };
  const primitiveExports = (primitiveSelection ?? shippedPrimitiveNames())
    .filter((name) => PRIMITIVE_SOURCES[name] !== undefined)
    .map((name) => ({ binding: shippedExportName(name, PRIMITIVE_SOURCES[name]!) }));
  const virtualLines = ["// Generated by spin. Do not edit."];
  virtualLines.push(`declare module ${JSON.stringify(`${system}/styles.css`)};`);
  virtualLines.push(`declare module ${JSON.stringify(`${system}/components`)};`);
  virtualLines.push(`declare module ${JSON.stringify(`${system}/primitives`)} {`);
  for (const { binding } of primitiveExports) {
    virtualLines.push(`  export const ${binding}: typeof import("@spinjs/spin/primitives").${binding};`);
  }
  virtualLines.push("}");
  virtualLines.push('declare module "*.spin";');
  virtualLines.push("");
  const componentEntries: ComponentDtsEntry[] = [];
  const existingComponentsDirRel = `${PROJECT_DIR}/components`;
  for (const item of selectedComponents) {
    const fileRel = `${existingComponentsDirRel}/${item.component}/${item.example}.spin`;
    const tag = tagForProjectFile(
      join(target, fileRel),
      join(target, existingComponentsDirRel),
      componentPrefix ?? "app",
    );
    componentEntries.push({ tag, bindings: [] });
  }
  const componentBody = renderComponentsDts(
    componentEntries,
    inspect.frameworks.length > 0 ? (await declaredProjectFrameworks(target)) : undefined,
  );
  const componentsDtsText = [
    `/// <reference path="./${virtualName}" />`,
    `/// <reference path="${relativeFromDeclToSpin("tokens.d.ts")}" />`,
    `/// <reference path="${relativeFromDeclToSpin("icons.d.ts")}" />`,
    componentBody,
  ].join("\n");
  if (ambientTokens !== "" || ambientIcons !== "") {
    await planFile(virtualRel, virtualLines.join("\n"), "declare the design-system modules", "update");
    await planFile(declRel, componentsDtsText, "generate component declarations", "update");
  }
  if (choices.mode === "app") {
    const tsconfigExisting = await readOriginal("tsconfig.json");
    if (tsconfigExisting === null) {
      const sourceDir =
        entryRelative !== null
          ? dirname(entryRelative) === "."
            ? "."
            : posix(dirname(entryRelative))
          : srcDirInfo?.isDirectory === true
            ? "src"
            : ".";
      const include = [...new Set([sourceDir, `${PROJECT_DIR}/**/*.d.ts`])];
      await planFile(
        "tsconfig.json",
        tsconfigText({ system, include, hasPrimitives }),
        "create tsconfig.json including the generated declarations",
      );
    } else {
      const tsconfig = parseJsonRecord(tsconfigExisting);
      if (tsconfig === null) {
        manual.push({
          title: "Include Spin declarations in tsconfig.json",
          detail: "tsconfig.json could not be parsed; add the generated declaration directory manually.",
          path: "tsconfig.json",
          code: `"include": [${JSON.stringify(declarationDir)}, ${JSON.stringify(`${PROJECT_DIR}/**/*.d.ts`)}]`,
          required: true,
        });
      } else {
        const filesField = Array.isArray(tsconfig["files"]) ? tsconfig["files"].filter((f): f is string => typeof f === "string") : undefined;
        const includeField = Array.isArray(tsconfig["include"]) ? tsconfig["include"].filter((f): f is string => typeof f === "string") : undefined;
        const covered = includeField !== undefined
          ? includeCovers(includeField, declRel) || includeCovers(includeField, `${PROJECT_DIR}/tokens.d.ts`)
          : filesField !== undefined
            ? filesField.includes(declRel)
            : true;
        if (!covered) {
          manual.push({
            title: "Include Spin declarations in tsconfig.json",
            detail: `Add ${declRel} (or ${declarationDir} and ${PROJECT_DIR}/**/*.d.ts) to tsconfig.json include.`,
            path: "tsconfig.json",
            code: `"include": [${JSON.stringify(declarationDir)}, ${JSON.stringify(`${PROJECT_DIR}/**/*.d.ts`)}]`,
            required: true,
          });
        }
      }
    }
  }

  // Package-mode root export and runnable assets.
  if (choices.mode === "package") {
    const packageFiles = packageManifestFiles({
      system,
      brand,
      design,
      full,
      prefix: componentPrefix,
      primitiveNames: hasPrimitives ? (primitiveSelection ?? shippedPrimitiveNames()) : [],
      hasStyles,
      hasComponents,
      hasPrimitives,
    });
    for (const [rel, text] of packageFiles) {
      await planFile(rel, text, `ship ${rel} from the package root`, "update");
    }
    const manifestJs = renderDesignSystemManifest({ ...manifestLayout, javascript: true });
    await planFile(`${PROJECT_DIR}/manifest.gen.js`, manifestJs, "ship the runnable manifest", "update");
  }

  /* ---- dependency additions ---- */
  const depAdditions: Array<{ name: string; range: string; field: "dependencies" | "devDependencies" | "peerDependencies"; reason: string }> = [];
  const addDep = (
    name: string,
    range: string,
    field: "dependencies" | "devDependencies" | "peerDependencies",
    reason: string,
  ): void => {
    if (deps[field][name] !== undefined) return;
    if (choices.mode === "app" && deps.all[name] !== undefined) return;
    if (
      choices.mode === "package" &&
      field === "devDependencies" &&
      deps.dependencies[name] !== undefined
    ) {
      return;
    }
    if (depAdditions.some((entry) => entry.name === name && entry.field === field)) return;
    depAdditions.push({ name, range, field, reason });
  };
  const version = toolchainVersion();
  if (choices.mode === "app") {
    addDep("@spinjs/spin", version, "dependencies", selectedComponents.length > 0 ? "runtime, compiler, and selected component recipes" : "runtime and compiler for Spin styles");
    addDep("@spinjs/dev", version, "devDependencies", "the Spin build plugin, CLI, linter rules, and MCP server");
  } else {
    addDep("@spinjs/dev", "*", "peerDependencies", "running the design system and its tooling");
    addDep("@spinjs/spin", "*", "peerDependencies", "runtime primitives and components");
    addDep("@spinjs/dev", version, "devDependencies", "the local Spin toolchain, CLI, and MCP server");
    addDep("@spinjs/spin", version, "devDependencies", "runtime primitives and components for local development");
  }

  /* ---- linter ---- */
  const linter = choices.linter ?? "none";
  if (linter === "oxlint") {
    const held = inspect.linter.config;
    if (held !== null && held.kind === "oxlint" && !held.compatible) {
      manual.push({
        title: "Merge the Spin rules into .oxlintrc.json",
        detail: held.problems.join(" "),
        path: held.file,
        code: jsonText({ jsPlugins: ["@spinjs/dev/diagnostics"], rules: SPIN_OXLINT_RULES }),
        required: true,
      });
    } else {
      const existingOx = parseJsonRecord(await readOriginal(OXLINT_CONFIG));
      if (existingOx === null && (await readOriginal(OXLINT_CONFIG)) !== null) {
        manual.push({
          title: "Merge the Spin rules into .oxlintrc.json",
          detail: ".oxlintrc.json is not strict JSON; keep the file and add the Spin plugin and rules manually.",
          path: OXLINT_CONFIG,
          code: jsonText({ jsPlugins: ["@spinjs/dev/diagnostics"], rules: SPIN_OXLINT_RULES }),
          required: true,
        });
      } else {
        const next = jsonText(withSpinOxlint(existingOx ?? {}));
        await planFile(OXLINT_CONFIG, next, existingOx === null ? "create the oxlint config with Spin rules" : "add Spin's plugin and rules to .oxlintrc.json", "update");
      }
    }
    const oxlintVersion = inspect.tools.resolved["oxlint"] ?? OXLINT_RANGE;
    addDep("oxlint", oxlintVersion, "devDependencies", "run the Spin lint rules");
  } else if (linter === "eslint") {
    const eslintConfigFile = ESLINT_CONFIG_FILES.find((file) => (inspect.linter.config?.kind === "eslint" && inspect.linter.config.file === file)) ?? null;
    if (eslintConfigFile !== null) {
      manual.push({
        title: `Add the Spin preset to ${eslintConfigFile}`,
        detail: "The existing ESLint configuration is preserved; extend it with Spin's recommended config and keep local rules.",
        path: eslintConfigFile,
        code: `import spin from "@spinjs/dev/eslint";\n\nexport default [\n  ...spin.configs.recommended,\n  // your existing config\n];`,
        required: true,
      });
    } else {
      await planFile("eslint.config.mjs", SPIN_ESLINT_CONFIG, "create the ESLint config with the Spin preset");
    }
    const eslintVersion = inspect.tools.resolved["eslint"] ?? ESLINT_RANGE;
    addDep("eslint", eslintVersion, "devDependencies", "run the Spin lint rules");
  }

  /* ---- package.json ---- */
  const manifestToWrite = async (): Promise<string | null> => {
    const base: Record<string, unknown> = existingManifest === null ? {} : structuredClone(existingManifest);
    if (existingManifest === null) {
      if (choices.mode === "app") {
        let name = packageNameOfDir(target);
        if (name === system) name = `${system}-app`;
        base["name"] = name;
        base["private"] = true;
      } else {
        base["name"] = system;
        base["version"] = "0.1.0";
      }
      base["type"] = "module";
    }
    if (choices.mode === "package") {
      if (base["name"] === undefined) base["name"] = system;
      if (base["type"] === undefined) base["type"] = "module";
      const exportsField = isRecord(base["exports"]) ? { ...base["exports"] } : {};
      const desired: Record<string, unknown> = {
        ".": { types: "./index.d.ts", default: "./index.js" },
        "./styles.css": `./${PROJECT_DIR}/${STYLES_FILENAME}`,
        "./tokens": { types: "./tokens.d.ts", default: "./tokens.js" },
        "./icons": { types: "./icons.d.ts", default: "./icons.js" },
      };
      if (hasPrimitives) desired["./primitives"] = { types: "./primitives.d.ts", default: "./primitives.js" };
      for (const [subpath, value] of Object.entries(desired)) {
        const existingValue = exportsField[subpath];
        if (existingValue !== undefined) {
          if (JSON.stringify(existingValue) !== JSON.stringify(value)) {
            const existingDefault = isRecord(existingValue) ? existingValue["default"] : existingValue;
            const wantedDefault = isRecord(value) ? value["default"] : value;
            if (String(existingDefault) !== String(wantedDefault)) {
              conflicts.push(`package.json export "${subpath}" is already defined differently; merge it manually.`);
            }
          }
          continue;
        }
        exportsField[subpath] = value;
      }
      base["exports"] = exportsField;
    }
    for (const entry of depAdditions) {
      const held = base[entry.field];
      const table: Record<string, unknown> = isRecord(held) ? { ...held } : {};
      if (table[entry.name] === undefined) table[entry.name] = entry.range;
      base[entry.field] = table;
    }
    if (choices.mode === "package") {
      const peerMeta = isRecord(base["peerDependenciesMeta"]) ? { ...base["peerDependenciesMeta"] } : {};
      for (const name of ["@spinjs/dev", "@spinjs/spin"]) {
        const table = isRecord(base["peerDependencies"]) ? base["peerDependencies"] : {};
        if (table[name] !== undefined) {
          const meta = isRecord(peerMeta[name]) ? { ...(peerMeta[name] as Record<string, unknown>) } : {};
          if (meta["optional"] === undefined) meta["optional"] = true;
          peerMeta[name] = meta;
        }
      }
      if (Object.keys(peerMeta).length > 0) base["peerDependenciesMeta"] = peerMeta;
    }
    const next = jsonText(base);
    if (existingManifestText === next) return null;
    return next;
  };
  const manifestNext = await manifestToWrite();
  if (manifestNext !== null) {
    const touchedFields = depAdditions.map((entry) => entry.name);
    const summary =
      existingManifest === null
        ? `create ${PACKAGE_JSON}${touchedFields.length > 0 ? ` adding ${touchedFields.join(", ")}` : ""}`
        : touchedFields.length > 0
          ? `add ${touchedFields.join(", ")} to ${PACKAGE_JSON}${choices.mode === "package" ? " and merge exports" : ""}`
          : `update ${PACKAGE_JSON} exports for the package`;
    await planFile(PACKAGE_JSON, manifestNext, summary, "update");
  }

  /* ---- build host wiring ---- */
  if (choices.mode === "app") {

    const requestedHost = choices.wiring?.bundler?.trim();
    const hostName = inspect.host.name;
    const frameworks = inspect.frameworks;
    const manualHost = requestedHost === "manual";
    let chosenHost: string | undefined;
    if (!manualHost) {
      if (requestedHost !== undefined && requestedHost !== "") {
        if (!Object.hasOwn(BUNDLER_METHOD, requestedHost)) {
          conflicts.push(`unknown build host "${requestedHost}" — choose one of ${Object.keys(BUNDLER_METHOD).join(", ")} or manual.`);
        } else {
          chosenHost = requestedHost;
        }
      } else if (hostName !== null && inspect.host.supported && !inspect.host.manual) {
        chosenHost = hostName;
      } else if (inspect.host.manual && inspect.host.choices.length > 1) {
        conflicts.push(`multiple build hosts detected (${inspect.host.choices.join(", ")}); choose one or manual setup.`);
      }
    }
    const frameworkManaged = frameworks.length > 0 || (hostName !== null && FRAMEWORK_MANAGED.includes(hostName as (typeof FRAMEWORK_MANAGED)[number]));
    if (frameworkManaged) {
      manual.push({
        title: `Wire Spin into the ${hostName ?? "framework"} build`,
        detail: `${hostName ?? "The framework"} manages the build; add the Spin plugin and stylesheet through its own configuration.`,
        code: `import { spin } from "@spinjs/dev/plugin";\n\n// add the Spin plugin for the framework's bundler and import ${JSON.stringify(`${system}/styles.css`)} in the browser entry`,
        required: true,
      });
      chosenHost = undefined;
    } else if (manualHost) {
      manual.push({
        title: "Wire the Spin plugin into your build",
        detail: "Manual setup selected: add the Spin plugin to your build configuration.",
        code: `import { spin } from "@spinjs/dev/plugin";\n\n// add spin.<bundler>() to the build config's plugins`,
        required: true,
      });
    } else if (chosenHost === undefined) {
      if (inspect.host.manual && inspect.host.choices.length > 1) {
        // conflict already reported; no duplicate manual step.
      } else {
        const snippet = inspect.host.choices[0] !== undefined && Object.hasOwn(BUNDLER_METHOD, inspect.host.choices[0]!)
          ? configScaffoldText(inspect.host.choices[0]!).text
          : undefined;
        manual.push({
          title: "Wire the Spin plugin into your build",
          detail: inspect.host.reason ?? "No supported build host was found; wire the Spin plugin manually.",
          code: snippet,
          required: true,
        });
      }
    }
    if (chosenHost !== undefined && Object.hasOwn(BUNDLER_METHOD, chosenHost)) {
      const bundler = chosenHost;
      const method = BUNDLER_METHOD[bundler]!;
      const isScriptHost = bundler === "esbuild" || bundler === "bun";
      const existingBundler = inspect.bundlers.find((entry) => entry.name === bundler);
      const configCandidates = existingBundler?.configFiles ?? [];
      let configFile: string | null = null;
      let configSource: string | null = null;
      let configIsNew = false;
      if (configCandidates.length > 1) {
        conflicts.push(`multiple ${bundler} config files were found (${configCandidates.join(", ")}); merge them first.`);
      } else if (configCandidates.length === 1) {
        configFile = configCandidates[0]!;
        configSource = await readOriginal(configFile);
      } else if (!isScriptHost) {
        const active = existingBundler?.active === true || requestedHost === bundler;
        if (active) {
          const scripts = inspect.package.scripts;
          let explicitPath: string | undefined;
          for (const command of Object.values(scripts)) {
            const match = /(?:--config|-c)\s+([^\s"']+)/.exec(command);
            if (match?.[1] !== undefined && command.includes(bundler)) {
              explicitPath = match[1];
              break;
            }
          }
          const scaffold = configScaffoldText(bundler);
          const name = explicitPath ?? scaffold.filename;
          const existingPath = await readOriginal(name);
          if (existingPath === null) {
            configFile = name;
            configSource = scaffold.text;
            configIsNew = true;
          } else {
            configFile = name;
            configSource = existingPath;
          }
        } else {
          manual.push({
            title: `Add a ${bundler} config that uses the Spin plugin`,
            detail: `A ${bundler} dependency is present without an active config or build script; create or update the config with the Spin plugin.`,
            code: configScaffoldText(bundler).text,
            required: true,
          });
        }
      } else if (isScriptHost) {
        const scaffold = configScaffoldText(bundler);
        configFile = scaffold.filename;
        const existingConfig = await readOriginal(configFile);
        if (existingConfig === null) {
          configSource = scaffold.text;
          configIsNew = true;
        } else {
          configSource = existingConfig;
        }
      }
      if (configFile !== null && configSource !== null) {
        if (configIsNew) {
          await planFile(configFile, configSource, `create ${configFile} wiring spin.${method}()`);
        } else {
          const result = wireConfigSource(configFile, configSource, bundler);
          if (result.status === "updated" && result.text !== undefined) {
            await planFile(configFile, result.text, `add spin.${method}() to ${configFile}`, "update");
          } else if (result.status === "manual") {
            manual.push({
              title: `Wire spin.${method}() into ${configFile}`,
              detail: result.reason ?? "The existing config cannot be edited safely.",
              path: configFile,
              code: configScaffoldText(bundler).text,
              required: true,
            });
          }
        }
        if (isScriptHost) {
          const buildConsumes = await (async () => {
            const scripts = inspect.package.scripts;
            const candidates = new Set<string>([
              "build.ts",
              "build.mts",
              "build.mjs",
              "build.js",
              "scripts/build.ts",
              "scripts/build.mjs",
              "scripts/build.js",
              ...scriptReferencedFiles(scripts),
            ]);
            for (const candidate of candidates) {
              const source = await readOriginal(candidate);
              if (source === null) continue;
              if (buildScriptEvidence(candidate, source).consumesSpinConfig) return true;
            }
            return false;
          })();
          if (!buildConsumes) {
            const code =
              bundler === "bun"
                ? `import { plugins } from "./spin.config.ts";\n\nawait Bun.build({\n  entrypoints: ["./src/main.ts"],\n  outdir: "./dist",\n  plugins,\n});`
                : `import { plugins } from "./spin.config.ts";\n\nawait build({\n  entryPoints: ["src/main.ts"],\n  bundle: true,\n  plugins,\n});`;
            manual.push({
              title: `Make the ${bundler} build consume spin.config.ts`,
              detail: `Import the exported plugins array and pass it to ${bundler === "bun" ? "Bun.build" : "esbuild build"}.`,
              path: configFile,
              code,
              required: true,
            });
          }
        }
      }
    }


  }
  /* ---- stylesheet import ---- */
  const stylesheetMode = choices.wiring?.stylesheet ?? "auto";
  if (choices.mode === "app") {
    if (stylesheetMode === "manual") {
      manual.push({
        title: `Import ${system}/styles.css`,
        detail: "Add the design system stylesheet to your browser entry.",
        code: `import ${JSON.stringify(`${system}/styles.css`)};`,
        required: true,
      });
    } else if (stylesheetMode === "auto") {
      if (inspectedEntryInvalid(inspect, chosenEntry)) {
        // conflict added below
      } else if (entryRelative === null) {
        if (inspect.browser.multiple) {
          conflicts.push(
            `multiple browser entries were found (${inspect.browser.entries
              .filter((entry) => entry.script !== null && entry.exists)
              .map((entry) => entry.script)
              .join(", ")}); choose the entry that loads your global styles.`,
          );
        } else {
          manual.push({
            title: `Import ${system}/styles.css`,
            detail: inspect.browser.reason ?? "No browser entry was found; add the stylesheet import to the entry that loads your app.",
            code: `import ${JSON.stringify(`${system}/styles.css`)};`,
            required: true,
          });
        }
      } else if (inspect.browser.ssr) {
        manual.push({
          title: `Import ${system}/styles.css in the browser entry`,
          detail: "The project looks server-rendered; add the stylesheet import in the client entry.",
          path: entryRelative,
          code: `import ${JSON.stringify(`${system}/styles.css`)};`,
          required: true,
        });
      } else {
        const source = await readOriginal(entryRelative);
        if (source === null) {
          conflicts.push(`the chosen browser entry ${entryRelative} was not found.`);
        } else {
          const wired = planStylesheetImport(source, entryRelative, system);
          if (wired.status === "addable" && wired.text !== undefined) {
            await planFile(entryRelative, wired.text, `import ${wired.specifier} in ${entryRelative}`, "update");
          } else if (wired.status === "manual") {
            manual.push({
              title: `Import ${system}/styles.css`,
              detail: wired.reason ?? "The browser entry cannot be edited safely.",
              path: entryRelative,
              code: `import ${JSON.stringify(specifierOfStylesheet(system))};`,
              required: true,
            });
          }
        }
      }
    }
  }
  function inspectedEntryInvalid(_inspect: SetupInspect, chosen: string | undefined): boolean {
    if (chosen === undefined || chosen.trim() === "") return false;
    const wanted = posix(chosen.trim());
    const found = inspect.browser.entries.some((entry) => entry.script === wanted && entry.exists);
    if (!found) conflicts.push(`the browser entry "${chosen}" was not found.`);
    return !found;
  }

  /* ---- MCP ---- */
  if (choices.mcp === true) {
    const installRootForMcp =
      workspaceRoot !== null && (inspect.workspace.membership === "member" || inspect.workspace.membership === "root")
        ? workspaceRoot
        : workspaceMemberPath && workspaceRoot !== null && inspect.workspace.membership !== "new"
          ? workspaceRoot
          : target;
    const expected = mcpExpectedEntry(join(installRootForMcp, "node_modules", ".bin", "spin"));
    if (inspect.mcp.present && inspect.mcp.problem !== null && inspect.mcp.problem.includes("mcpServers")) {
      manual.push({
        title: "Add the spin server to .mcp.json",
        detail: inspect.mcp.problem,
        path: ".mcp.json",
        code: jsonText({ mcpServers: { spin: expected } }),
        required: true,
      });
    } else if (inspect.mcp.present && inspect.mcp.problem !== null && inspect.mcp.problem.includes("not strict JSON")) {
      manual.push({
        title: "Add the spin server to .mcp.json",
        detail: inspect.mcp.problem,
        path: ".mcp.json",
        code: jsonText({ mcpServers: { spin: expected } }),
        required: true,
      });
    } else if (inspect.mcp.present && inspect.mcp.problem !== null && inspect.mcp.problem.includes("must be a JSON object")) {
      manual.push({
        title: "Add the spin server to .mcp.json",
        detail: inspect.mcp.problem,
        path: ".mcp.json",
        code: jsonText({ mcpServers: { spin: expected } }),
        required: true,
      });
    } else {
      const originalText = await readOriginal(".mcp.json");
      const parsedMcp = parseJsonRecord(originalText);
      if (originalText !== null && parsedMcp === null) {
        manual.push({
          title: "Add the spin server to .mcp.json",
          detail: ".mcp.json is not strict JSON; merge the spin server entry by hand.",
          path: ".mcp.json",
          code: jsonText({ mcpServers: { spin: expected } }),
          required: true,
        });
      } else {
        const next = parsedMcp === null ? { mcpServers: { spin: expected } } : structuredClone(parsedMcp);
        const servers = isRecord(next["mcpServers"]) ? { ...next["mcpServers"] } : {};
        servers["spin"] = expected;
        next["mcpServers"] = servers;
        const text = jsonText(next);
        if (text !== originalText) {
          await planFile(
            ".mcp.json",
            text,
            originalText === null ? "create .mcp.json with the project-local Spin server" : "merge only the Spin entry in .mcp.json",
            "update",
          );
        }
      }
    }
  }

  /* ---- skills ---- */
  if (choices.skill === true) {
    const skillDir = choices.skillDir?.trim() || inspect.skills.suggestedDir || ".agents/skills";
    const brandSkill = choices.brandSkill === true;
    const tokensDoc = parseJsonRecord(designLayerText) ?? {};
    const componentNames = selectedComponents.map((item) => `${item.component}/${item.example}`);
    const resolvedSkillDir = await resolveSkillDir(target, skillDir);
    if ("error" in resolvedSkillDir) {
      conflicts.push(`skills: ${resolvedSkillDir.error}`);
    } else {
      const status = await projectSkillStatus(target, skillDir);
      const entry = status.dirs.find((candidate) => candidate.dir === resolvedSkillDir.relative);
      if (
        entry !== undefined &&
        (entry.state === "modified" || entry.state === "unrecognized" || entry.state === "newer")
      ) {
        conflicts.push(`skills: ${skillRefusalMessage(entry)}`);
      } else {
        const plannedSkills = await planProjectSkills({
          root: target,
          skillDir,
          general: true,
          brandSkill,
          brandDir: brandDirRel,
          brand,
          prefix: system,
          brandFacts: {
            brand,
            brandDir: brandDirRel,
            language: choices.preset ?? "base",
            modes: ["light", "dark"],
            ...(choices.type?.icons !== undefined && choices.type.icons.trim() !== ""
              ? { collection: choices.type.icons.trim() }
              : {}),
            ...(choices.type?.stroke !== undefined && choices.type.stroke.trim() !== ""
              ? { stroke: choices.type.stroke.trim() }
              : {}),
            tokensDoc,
            componentNames,
            componentsDir: `${PROJECT_DIR}/components`,
          },
        });
        if (plannedSkills.error !== null) {
          conflicts.push(`skills: ${plannedSkills.error}`);
        } else {
          const managedPrefix = `${resolvedSkillDir.relative}/spin/`;
          for (const entryFile of plannedSkills.files) {
            const original = await readOriginal(entryFile.relative);
            if (
              !entryFile.relative.startsWith(managedPrefix) &&
              original !== null &&
              original !== entryFile.content
            ) {
              conflicts.push(
                `${entryFile.relative} already exists and is not managed by Spin; keep it or remove it before generating the brand skill.`,
              );
              continue;
            }
            await planFile(entryFile.relative, entryFile.content, `write the project skill ${entryFile.relative}`, "update");
          }
        }
      }
    }
  }

  /* ---- install ---- */
  const managerCandidate =
    choices.packageManager !== undefined && choices.packageManager !== "unknown"
      ? choices.packageManager
      : inspect.packageManager.suggested;
  let installAction: SetupPlan["install"] = null;
  const installableAdditions = depAdditions.filter((entry) => entry.field !== "peerDependencies");
  const additionsMissing = installableAdditions.filter(
    (entry) => inspect.tools.resolved[entry.name] === undefined,
  );
  const unresolvedNeeded =
    additionsMissing.length > 0 ||
    (linter !== "none" && inspect.tools.resolved[linter] === undefined) ||
    (choices.mode === "app" &&
      (inspect.tools.resolved["@spinjs/dev"] === undefined ||
        inspect.tools.resolved["@spinjs/spin"] === undefined)) ||
    (choices.mode === "package" &&
      (inspect.tools.resolved["@spinjs/dev"] === undefined ||
        inspect.tools.resolved["@spinjs/spin"] === undefined)) ||
    (choices.mode === "app" &&
      choices.components !== undefined &&
      choices.components.length > 0 &&
      inspect.tools.resolved["@spinjs/spin"] === undefined);
  if (unresolvedNeeded) {
    if (managerCandidate === "unknown") {
      conflicts.push("package-manager evidence conflicts; choose npm, pnpm, yarn, or bun before applying.");
    } else {
      const installCwd =
        workspaceRoot !== null && (inspect.workspace.membership === "member" || inspect.workspace.membership === "root")
          ? workspaceRoot
          : workspaceMemberPath && workspaceRoot !== null && inspect.workspace.membership === "new"
            ? workspaceRoot
            : target;
      const command = await installCommandFor(managerCandidate, installCwd);
      if (command !== null) {
        if (inspect.packageManager.conflicting.length > 0 && inspect.packageManager.suggested !== managerCandidate) {
          warnings.push(`using ${managerCandidate}; other manager evidence is present (${inspect.packageManager.conflicting.join(", ")}).`);
        }
        const packages = depAdditions
          .filter((entry) => entry.field !== "peerDependencies")
          .map((entry) => ({
            name: entry.name,
            range: entry.range,
            reason: entry.reason,
            present: inspect.tools.resolved[entry.name] !== undefined,
          }));
        if (packages.length === 0 && (choices.mode === "app" || choices.mode === "package")) {
          for (const name of ["@spinjs/dev", "@spinjs/spin"] as const) {
            if (inspect.tools.resolved[name] !== undefined) continue;
            const declaredRange = deps.all[name];
            packages.push({
              name,
              range: typeof declaredRange === "string" ? declaredRange : toolchainVersion(),
              reason: name === "@spinjs/dev" ? "the Spin toolchain, plugin, and CLI" : "runtime and compiler for Spin styles",
              present: false,
            });
          }
        }
        if (choices.mode === "app" && selectedComponents.length > 0 && !packages.some((entry) => entry.name === "@spinjs/spin")) {
          const declaredRange = deps.all["@spinjs/spin"];
          packages.push({
            name: "@spinjs/spin",
            range: typeof declaredRange === "string" ? declaredRange : version,
            reason: "component runtime and compiler for the selected recipes",
            present: inspect.tools.resolved["@spinjs/spin"] !== undefined,
          });
        }
        installAction = {
          packageManager: managerCandidate,
          argv: command.argv,
          display: command.display,
          cwd: installCwd,
          packages,
          lifecycle:
            "Lifecycle scripts are disabled for this install (--ignore-scripts). Run any project-specific postinstall or build scripts yourself afterwards.",
          lockfileImpact: lockfileImpactFor(
            managerCandidate,
            installCwd,
            workspaceRoot !== null && installCwd === workspaceRoot,
          ),
        };
        if (choices.install === "manual") {
          manual.push({
            title: "Install the added dependencies",
            detail: `Run the installer in ${installCwd}; package-manager side effects are not rolled back.`,
            code: command.display,
            required: true,
          });
        }
      }
    }
  }

  /* ---- emit planned files and stale risk checks ---- */
  for (const [rel, entry] of plannedFiles) {
    if (!isPlanPathSafe(rel)) {
      conflicts.push(`unsafe proposed path: ${rel}`);
      continue;
    }
    const original = await readOriginal(rel);
    if (original === entry.text) continue;
    const abs = join(target, rel);
    const parts = rel.split("/");
    let prefix = target;
    let unsafe = false;
    for (const part of parts) {
      prefix = join(prefix, part);
      const info = await statSafe(prefix);
      if (info?.isSymbolicLink === true) {
        unsafe = true;
        break;
      }
    }
    if (unsafe) {
      conflicts.push(`${rel} crosses a symbolic link; choose a real path or resolve the link manually.`);
      continue;
    }
    void abs;
    files.push({
      path: rel,
      action: original === null ? "create" : "update",
      original,
      text: entry.text,
      diff: lineDiff(rel, original, entry.text),
      summary: entry.summary,
    });
  }
  files.sort((a, b) => (a.path < b.path ? -1 : 1));
  const nonPeerAdditions = depAdditions.filter((entry) => entry.field !== "peerDependencies");
  const dependencyVersions: Record<string, string> = {
    ...inspect.tools.resolved,
    ...Object.fromEntries(
      (nonPeerAdditions.length > 0 ? nonPeerAdditions : depAdditions).map((entry) => [entry.name, entry.range]),
    ),
  };
  const reviewId = await (async () => {
    const { randomBytes } = await import("node:crypto");
    return randomBytes(16).toString("base64url");
  })();
  const canApply = conflicts.length === 0 && design.valid;
  const plan: SetupPlan = {
    reviewId,
    root: inspect.root,
    path: inspect.path,
    target,
    mode: choices.mode,
    design,
    files,
    install: installAction,
    manual,
    warnings: [...new Set(warnings)],
    conflicts: [...new Set(conflicts)],
    canApply,
    dependencyVersions,
    source: "setup",
  };
  const review: StoredReview = {
    id: reviewId,
    capability: "",
    root: inspect.root,
    target,
    choices,
    plan,
    consumed: false,
  };
  registerSetupReview(review);
  return plan;
}

function specifierOfStylesheet(prefix: string): string {
  return `${prefix}/styles.css`;
}

/* -------------------------------------------------------- apply -- */

async function atomicWrite(path: string, text: string): Promise<void> {
  const { mkdir, rename, rm, writeFile } = await import("node:fs/promises");
  const { dirname } = await import("node:path");
  await mkdir(dirname(path), { recursive: true });
  const temp = `${path}.spin-setup-${process.pid}-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  try {
    await writeFile(temp, text, "utf8");
    await rename(temp, path);
  } catch (error) {
    await rm(temp, { force: true }).catch(() => undefined);
    throw error;
  }
}

async function runInstall(argv: readonly string[], cwd: string): Promise<{ ok: boolean; output: string }> {
  const { spawn } = await import("node:child_process");
  return await new Promise((resolve) => {
    let output = "";
    const child = spawn(argv[0]!, argv.slice(1), {
      cwd,
      shell: false,
      env: { ...process.env, npm_config_ignore_scripts: "true" },
      stdio: ["ignore", "pipe", "pipe"],
    });
    const append = (chunk: unknown): void => {
      if (output.length > 8000) return;
      output += String(chunk);
    };
    child.stdout?.on("data", append);
    child.stderr?.on("data", append);
    child.on("error", (error) => {
      resolve({ ok: false, output: `${output}\n${errorMessage(error)}`.trim() });
    });
    child.on("close", (code) => {
      resolve({ ok: code === 0, output: output.slice(-8000).trim() });
    });
  });
}

export async function applySetup(input: SetupApplyInput): Promise<SetupApplyOutput> {
  const parsed = v.parse(SetupApplyInputSchema, input);
  const review = takeSetupReview(parsed.reviewId);
  if (review === undefined) {
    return {
      status: "stale",
      root: "",
      target: "",
      written: [],
      installed: null,
      manual: [],
      error: "This review is no longer available or was already applied; create a new review.",
      openUrl: "/studio/",
    };
  }
  const { plan, target, choices } = review;
  const { join } = await import("node:path");
  const canonical = await canonicalPath(target);
  if (canonical !== plan.target) {
    return {
      status: "stale",
      root: plan.root,
      target: canonical,
      written: [],
      installed: null,
      manual: [],
      error: "The target location moved since the plan was reviewed; inspect it again.",
      openUrl: "/studio/",
    };
  }
  const cache: InspectCache = { files: newCache(), lockfiles: new Map() };
  for (const file of plan.files) {
    if (!isPlanPathSafe(file.path)) {
      return {
        status: "error",
        root: plan.root,
        target: plan.target,
        written: [],
        installed: null,
        manual: [],
        error: `unsafe path in plan: ${file.path}`,
        openUrl: "/studio/",
      };
    }
    const current = await readText(cache, join(plan.target, file.path));
    const expected = file.original;
    if (expected === null ? current !== null : current !== expected) {
      return {
        status: "stale",
        root: plan.root,
        target: plan.target,
        written: [],
        installed: null,
        manual: [],
        error: `${file.path} changed since the plan was reviewed; inspect again.`,
        openUrl: "/studio/",
      };
    }
    const parts = file.path.split("/");
    let prefix = plan.target;
    for (const part of parts) {
      prefix = join(prefix, part);
      const info = await statSafe(prefix);
      if (info?.isSymbolicLink === true) {
        return {
          status: "error",
          root: plan.root,
          target: plan.target,
          written: [],
          installed: null,
          manual: [],
          error: `${file.path} crosses a symbolic link; nothing was written.`,
          openUrl: "/studio/",
        };
      }
    }
  }
  const written: string[] = [];
  for (const file of plan.files) {
    try {
      await atomicWrite(join(plan.target, file.path), file.text);
      written.push(file.path);
    } catch (error) {
      return {
        status: "error",
        root: plan.root,
        target: plan.target,
        written,
        installed: null,
        manual: plan.manual,
        error: `Could not write ${file.path}: ${errorMessage(error)}. Earlier files remain written.`,
        openUrl: "/studio/",
      };
    }
  }
  let installed: SetupApplyOutput["installed"] = null;
  let installFailed = false;
  const install = plan.install;
  if (install !== null && choices.install !== "manual") {
    const result = await runInstall(install.argv, install.cwd);
    installed = { ok: result.ok, command: install.argv, output: result.output };
    if (!result.ok) {
      installFailed = true;
      return {
        status: "error",
        root: plan.root,
        target: plan.target,
        written,
        installed,
        manual: [
          ...plan.manual,
          {
            title: "Retry the package installation",
            detail: `The install failed after the files were written. Package-manager changes may be partial; rerun the command in ${install.cwd}.`,
            code: install.display,
            required: true,
          },
        ],
        error: `Install failed (${install.display}): ${result.output || "no output"}. Files were written; fix and retry the install.`,
        openUrl: "/studio/",
      };
    }
  }
  // Recheck the source files the plan wrote; package managers should leave them intact.
  for (const file of plan.files) {
    if (file.path === PACKAGE_JSON) continue;
    const current = await readTextFile(join(plan.target, file.path));
    if (current !== undefined && current !== null && current !== file.text) {
      return {
        status: "error",
        root: plan.root,
        target: plan.target,
        written,
        installed,
        manual: plan.manual,
        error: `${file.path} changed during installation; inspect it before continuing.`,
        openUrl: "/studio/",
      };
    }
  }
  try {
    const spinDir = join(plan.target, PROJECT_DIR);
    const regenerated = await generateDesignSystemManifest(spinDir, plan.design.system);
    if (regenerated !== plan.files.find((file) => file.path === `${PROJECT_DIR}/${MANIFEST_GEN_FILENAME}`)?.text) {
      await atomicWrite(join(spinDir, MANIFEST_GEN_FILENAME), regenerated);
      const rel = `${PROJECT_DIR}/${MANIFEST_GEN_FILENAME}`;
      if (!written.includes(rel)) written.push(rel);
    }
    if (choices.mode === "package") {
      await writeDesignSystemManifest(spinDir, plan.design.system);
    }
  } catch {
    // The manifest was planned and written; regeneration is best-effort.
  }
  clearIntegrationCache(plan.target);
  const status: SetupApplyOutput["status"] =
    installFailed
      ? "error"
      : plan.manual.some((step) => step.required) || (choices.install === "manual" && plan.install !== null)
        ? "action_required"
        : "applied";
  return {
    status,
    root: plan.root,
    target: plan.target,
    written,
    installed,
    manual: plan.manual,
    error: installFailed ? "installation failed" : null,
    openUrl: "/studio/",
  };
}

export async function openSetup(input: {
  readonly root?: string;
  readonly path?: string;
  readonly reviewId?: string;
}): Promise<{ url: string; root: string }> {
  const cache: InspectCache = { files: newCache(), lockfiles: new Map() };
  if (input.reviewId !== undefined) {
    const review = peekSetupReview(input.reviewId);
    if (review === undefined) throw new Error("this setup review was not found");
    if (!review.consumed) throw new Error("apply the reviewed plan before opening Studio");
    const spin = await scanSpin(cache, review.target);
    if (!spin.configured) throw new Error("the reviewed location does not hold a configured Spin design system");
    return { url: "/studio/", root: review.target };
  }
  const inspect = await inspectInternal({ root: input.root, path: input.path }, cache);
  const target = await canonicalPath(inspect.target);
  const spin = await scanSpin(cache, target);
  if (!spin.configured) throw new Error("this location does not hold a configured Spin design system");
  return { url: "/studio/", root: target };
}

export async function previewSetupDraft(input: SetupPreviewInput): Promise<SetupDesign> {
  return previewSetup(input);
}
