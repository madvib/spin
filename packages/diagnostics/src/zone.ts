/** Two-zone authoring model: host templates vs. components/design system. */

import { isAbsolute, relative, resolve } from "node:path";
import { COMPONENTS_DIR, PRIMITIVES_DIR, PROJECT_DIR } from "@spinjs/server/project/facts";
import { cachedIntegration } from "@spinjs/server/project/integration";

export type FileZone = "component" | "host";
export type UtilitiesPolicy = "*" | readonly string[];

const DEFAULT_UTILITIES_POLICY: readonly string[] = ["layout", "spacing"];

const DEFAULT_COMPONENTS_DIR = COMPONENTS_DIR;
const DEFAULT_PRIMITIVES_DIR = `${PROJECT_DIR}/${PRIMITIVES_DIR}`;

function hasRoot(root: string | undefined): root is string {
  return root !== undefined && root !== "";
}

/** Whether a project file belongs to component styling (`componentsDir` / `primitivesDir`) or host markup. */
export function resolveFileZone(
  root: string | undefined,
  filename: string | undefined,
): FileZone {
  if (!hasRoot(root) || filename === undefined || filename === "" || filename.startsWith("<")) {
    return "host";
  }
  const absFile = resolve(filename);
  const loaded = cachedIntegration(root)?.integration;
  const rawDirs = [
    ...(loaded?.componentsDirs ?? []),
    loaded?.componentsDir ?? DEFAULT_COMPONENTS_DIR,
    ...(loaded?.primitivesDirs ?? []),
    loaded?.primitivesDir ?? DEFAULT_PRIMITIVES_DIR,
  ];
  for (const dir of rawDirs) {
    const absDir = isAbsolute(dir) ? resolve(dir) : resolve(root, dir);
    const rel = relative(absDir, absFile).replace(/\\/g, "/");
    if (rel === "" || (!rel.startsWith("..") && !isAbsolute(rel))) return "component";
  }
  return "host";
}

/** The project's allowed utility tiers (`"*"` for all, or an array of tier names). */
export function projectUtilitiesPolicy(root: string | undefined): UtilitiesPolicy {
  if (!hasRoot(root)) return "*";
  const utilities: unknown = cachedIntegration(root)?.integration.utilities;
  if (utilities === undefined) return "*";
  if (utilities === "*" || utilities === "all") return "*";
  if (utilities === "layout") return DEFAULT_UTILITIES_POLICY;
  if (Array.isArray(utilities)) {
    const tiers: string[] = [];
    for (const value of utilities) {
      if (typeof value !== "string") return DEFAULT_UTILITIES_POLICY;
      tiers.push(value);
    }
    return tiers;
  }
  return DEFAULT_UTILITIES_POLICY;
}
