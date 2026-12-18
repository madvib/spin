/**
 * Invariant: the project owns where its files are; a missing themes
 * directory is an empty project, not an error.
 */

import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, isAbsolute, join, resolve } from "node:path";
import { parseDefinitions } from "@spinjs/spinnaret";
import type { ParsedDef } from "@spinjs/spinnaret";
import { cachedIntegration } from "@spinjs/server/project/integration";
import {
  findProjectRoot,
  findProjectRootIn,
  themeTextsIn,
  themeTextsInAt,
} from "@spinjs/server/project/sync";
import { PROJECT_DIR } from "@spinjs/server/project/facts";
import type { ThemeDocument } from "@spinjs/theme";

export { findProjectRoot, findProjectRootIn };

const PRIMITIVE_FILE_SUFFIX = ".primitive.ts";
const DEFAULT_PRIMITIVES_DIR = join(PROJECT_DIR, "primitives");
const LIB_PRIMITIVES_DIR = join("lib", "primitives");

/** The tree the tool runs in, read once: the walk never climbs above it. */
let ceiling: string | undefined;

/**
 * Invariant: the root walk stops at the tool's cwd, so a checkout named
 * `spin` cannot read its parent as a project.
 */
export function projectRootFor(filename: string): string | undefined {
  ceiling ??= resolve(process.cwd());
  const file = typeof filename === "string" ? filename : "";
  return findProjectRootIn(dirname(resolve(file)), ceiling);
}

/** Themes parsed from texts; one unparseable file costs only itself. */
function themesFromTexts(texts: Record<string, string>): Record<string, ThemeDocument> {
  const out: Record<string, ThemeDocument> = {};
  if (texts === null || typeof texts !== "object") return out;
  for (const [name, text] of Object.entries(texts)) {
    try {
      out[name] = JSON.parse(text) as ThemeDocument;
    } catch {
      continue;
    }
  }
  return out;
}

/** The project's own themes, by name. */
export function readProjectThemes(
  root: string,
): Record<string, ThemeDocument> {
  if (typeof root !== "string" || root === "") return {};
  try {
    return themesFromTexts(themeTextsIn(root));
  } catch {
    return {};
  }
}

/** The themes a themes directory holds, by name. */
export function readProjectThemesAt(
  themesPath: string,
): Record<string, ThemeDocument> {
  if (typeof themesPath !== "string" || themesPath === "") return {};
  try {
    return themesFromTexts(themeTextsInAt(themesPath));
  } catch {
    return {};
  }
}

/** Add `base` and each `base--axis-value` class a variants map produces. */
function addVariantClasses(
  out: Set<string>,
  base: string,
  variants: Record<string, Record<string, unknown>> | undefined,
): void {
  out.add(base);
  for (const [axis, values] of Object.entries(variants ?? {})) {
    for (const value of Object.keys(values ?? {})) out.add(`${base}--${axis}-${value}`);
  }
}

/**
 * Invariant: primitive classes come from `*.primitive.ts` definitions in
 * the integration's dirs; an unparseable definition contributes nothing.
 */
export function projectPrimitiveClasses(root: string): Set<string> {
  const out = new Set<string>();
  if (typeof root !== "string" || root === "") return out;
  const loaded = cachedIntegration(root)?.integration;
  const rawDirs = [
    ...(Array.isArray(loaded?.primitivesDirs) ? loaded.primitivesDirs : []),
    loaded?.primitivesDir ?? DEFAULT_PRIMITIVES_DIR,
    ...(existsSync(join(root, LIB_PRIMITIVES_DIR)) ? [LIB_PRIMITIVES_DIR] : []),
  ];
  for (const dir of rawDirs) {
    if (typeof dir !== "string" || dir === "") continue;
    const abs = isAbsolute(dir) ? dir : resolve(root, dir);
    let entries: { name: string; isFile(): boolean }[];
    try {
      entries = readdirSync(abs, { withFileTypes: true })
        .filter((entry) => entry.isFile() && entry.name.endsWith(PRIMITIVE_FILE_SUFFIX));
    } catch {
      continue;
    }
    for (const entry of entries) {
      let source: string;
      try {
        source = readFileSync(join(abs, entry.name), "utf8");
      } catch {
        continue;
      }
      let defs: ParsedDef[];
      try {
        defs = parseDefinitions(source, undefined, entry.name).defs;
      } catch {
        continue;
      }
      for (const parsed of defs ?? []) {
        if (typeof parsed?.name !== "string" || parsed.name === "") continue;
        if (parsed.kind === "primitive") {
          addVariantClasses(out, parsed.name, parsed.def?.variants);
        } else {
          for (const [slot, slotDef] of Object.entries(parsed.def?.slots ?? {})) {
            addVariantClasses(out, `${parsed.name}__${slot}`, slotDef?.variants);
          }
        }
      }
    }
  }
  return out;
}
