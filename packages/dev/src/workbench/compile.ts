import { readdir, stat } from "node:fs/promises";
import { dirname, isAbsolute, join, relative, resolve } from "node:path";
import { type ContentMap, scanContent } from "@spinjs/build";
import { projectUtilitiesPolicy, resolveFileZone } from "@spinjs/diagnostics/strict";
import { createProjectCache, type TokenRead } from "@spinjs/spinnaret";
import {
  COMPONENTS_DIR,
  cachedIntegration,
  designSystemPrefixes,
  expandBraces,
  globToRegExp,
  isSpinScopedPath,
  loadProjectBrand,
  loadSpinIntegration,
  resolveProjectPrimitiveDirs,
  resolveThemes,
  splitIncludeGlobs,
} from "@spinjs/server/project";
import { projectThemes } from "../plugin/project-sources.ts";
import { compileRecipesSheet } from "../plugin/recipes-sheet.ts";
import type { WorkbenchSnapshot } from "./snapshot.ts";

/**
 * Compile a project's workbench snapshot without a dev server: the same
 * reads, themes, palettes and spacings the stylesheet stage publishes.
 *
 * The scan mirrors the stage's governed-content pass, narrowed to the
 * integration's include scope, component directories and primitive
 * directories. It is a standalone reimplementation of that prefix rather
 * than an extraction, so a running dev server keeps its cache and overlay
 * lifecycle untouched.
 */
export async function compileProjectSnapshot(root: string): Promise<WorkbenchSnapshot> {
  if (!(await hasDesignSystem(root))) {
    const nested = await discoverNestedDesignSystem(root);
    if (nested !== undefined) return compileAt(nested);
  }
  return compileAt(root);
}

async function exists(path: string): Promise<boolean> {
  return stat(path).then(() => true).catch(() => false);
}

async function hasDesignSystem(root: string): Promise<boolean> {
  return (await exists(join(root, "spin.ts"))) || (await exists(join(root, "spin")));
}

async function discoverNestedDesignSystem(root: string): Promise<string | undefined> {
  const packages = join(root, "packages");
  const entries = await readdir(packages, { withFileTypes: true }).catch(() => []);
  const names = entries.filter((entry) => entry.isDirectory()).map((entry) => entry.name).sort();
  for (const name of names) {
    const candidate = join(packages, name);
    if (
      (await exists(join(candidate, "spin.ts"))) ||
      (await exists(join(candidate, "spin")))
    ) {
      return candidate;
    }
  }
  return undefined;
}

async function compileAt(root: string): Promise<WorkbenchSnapshot> {
  await loadSpinIntegration(root);
  const loaded = cachedIntegration(root);
  const integration =
    loaded !== undefined && (loaded.source === "module" || loaded.source === "explicit")
      ? loaded.integration
      : undefined;
  const disk = await loadProjectBrand(root);
  const themes = resolveThemes(projectThemes({ ...integration?.themes }, disk.themes));
  const palettes = { ...integration?.palettes, ...disk.palettes };
  const spacings = { ...integration?.spacings, ...disk.spacings };
  const include = integration?.include;
  const declaredComponentsDir =
    integration?.componentsDir ??
    (integration?.dsRoot !== undefined ? join(integration.dsRoot, "components") : COMPONENTS_DIR);
  const componentsDir = (
    isAbsolute(declaredComponentsDir)
      ? relative(root, declaredComponentsDir)
      : declaredComponentsDir
  ).replace(/\\/g, "/");
  const primitiveDirs = await resolveProjectPrimitiveDirs(root);
  const governedDirs = [
    ...new Set(
      [...(integration?.componentsDirs ?? [componentsDir]), ...primitiveDirs]
        .map((raw) => {
          const value = raw.replace(/\\/g, "/").replace(/\/+$/, "");
          return (
            isAbsolute(value) || /^[A-Za-z]:\//.test(value)
              ? relative(root, value)
              : value.replace(/^\.\//, "")
          ).replace(/\\/g, "/");
        })
        .filter((dir) => dir !== "" && dir !== "."),
    ),
  ];
  const filesystem = [
    `${componentsDir}/**/*.{spin,ts,tsx}`,
    ...governedDirs.map((dir) => `${dir}/**/*.{spin,ts,tsx}`),
  ];
  const rootPosix = root
    .replace(/\\/g, "/")
    .replace(/\/$/, "")
    .replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const dsPrefix = governedDirs
    .filter((dir) => !dir.startsWith(".."))
    .map((dir) => dir.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
    .join("|");
  const configExclude = splitIncludeGlobs(include)
    .negatives.flatMap(expandBraces)
    .map(
      (glob) =>
        new RegExp(
          `^${dsPrefix === "" ? "" : `(?!${rootPosix}/(?:${dsPrefix})(/|$))`}${rootPosix}/${globToRegExp(glob).source.slice(1)}`,
        ),
    );
  const files: ContentMap = await scanContent(
    { filesystem, pipeline: { include: [], exclude: configExclude } },
    root,
    true,
  );
  const governed = (rel: string): boolean => {
    if (rel.startsWith("..")) return true;
    if (isSpinScopedPath(rel, { include })) return true;
    return governedDirs.some((dir) => rel === dir || rel.startsWith(`${dir}/`));
  };
  const recipesFiles: Record<string, string> = {};
  const order = new Map(primitiveDirs.map((dir, index) => [dir, index]));
  const definitions: { order: number; file: string; source: string }[] = [];
  for (const [path, text] of files) {
    const rel = relative(root, path).replace(/\\/g, "/");
    if (!governed(rel)) continue;
    const priority = path.endsWith(".primitive.ts") ? order.get(dirname(path)) : undefined;
    if (priority === undefined) recipesFiles[rel] = text;
    else definitions.push({ order: priority, file: rel, source: text });
  }
  definitions.sort(
    (a, b) => a.order - b.order || (a.file < b.file ? -1 : a.file > b.file ? 1 : 0),
  );
  for (const { file, source } of definitions) recipesFiles[file] = source;
  const reads: TokenRead[] = [];
  compileRecipesSheet({
    files: recipesFiles,
    onTokenRead: (read) => reads.push(read),
    themes,
    emitReset: true,
    specifierPrefix:
      integration === undefined
        ? []
        : integration.specifierPrefix !== undefined
          ? [integration.specifierPrefix]
          : designSystemPrefixes(integration),
    utilities: projectUtilitiesPolicy(root),
    hostFile: (file) => resolveFileZone(root, resolve(root, file)) === "host",
    cache: createProjectCache(),
  });
  return { reads, themes, palettes, spacings };
}
