/**
 * Brand icon assists: completion over semantic names, diagnostics for
 * unknown ones, and the quick-fix that maps them.
 *
 * Names resolve through the project's brand maps over the starter set, so
 * completion proposes what `icon()` compiles and the diagnostic fires on
 * what it would reject. The fix writes the mapping line into the first
 * brand map (creating it beside the brand's theme when none exists),
 * guessing the glyph from installed data by exact then fuzzy match.
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Diagnostic } from "@spinjs/diagnostics";
import { iconGlyph, installedIconSets } from "@spinjs/server/procedures";
import { closest } from "@spinjs/spinnaret";
import type { BrandIconMap } from "@spinjs/server/project";

const STARTER_NAMES: readonly string[] = [
  "arrow-down",
  "arrow-left",
  "arrow-right",
  "arrow-up",
  "calendar",
  "check",
  "check-circle",
  "chevron-down",
  "chevron-left",
  "chevron-right",
  "chevron-up",
  "clock",
  "close",
  "copy",
  "dots",
  "download",
  "edit",
  "error",
  "external",
  "eye",
  "eye-off",
  "filter",
  "heart",
  "home",
  "info",
  "lock",
  "menu",
  "minus",
  "plus",
  "refresh",
  "search",
  "settings",
  "star",
  "sun",
  "moon",
  "trash",
  "upload",
  "user",
  "warning",
  "x-circle",
];

/** Brand directories under a project's `spin/`: themes or icon maps. */
export function projectBrands(root: string): readonly string[] {
  try {
    return readdirSync(join(root, "spin"), { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name)
      .sort();
  } catch {
    return [];
  }
}

/** Semantic names the project serves: starter plus every brand map. */
export function iconNamesFor(root: string): readonly string[] {
  const names = new Set<string>(STARTER_NAMES);
  for (const brand of projectBrands(root)) {
    try {
      const doc = JSON.parse(readFileSync(join(root, "spin", brand, "icons.json"), "utf8")) as {
        icons?: Record<string, unknown>;
      };
      for (const name of Object.keys(doc.icons ?? {})) names.add(name);
    } catch {
      // No map, or not JSON: the starter covers the brand.
    }
  }
  return [...names].sort();
}

/** The string under construction inside `icon("…")`, with its span. */
export function iconStringAt(
  row: string,
  character: number,
): { prefix: string; start: number } | undefined {
  const before = row.slice(0, character);
  const match = /icon\(\s*["']([^"']*)$/.exec(before);
  if (match === null || match.index === undefined) return undefined;
  const quote = match[0].includes('"') ? '"' : "'";
  return { prefix: match[1] ?? "", start: before.lastIndexOf(quote) + 1 };
}

const glyphIn = (set: string, glyph: string): boolean =>
  iconGlyph(set, glyph) !== undefined;

/** Guess a glyph ref for an unmapped name: exact, then fuzzy, across sets. */
export function guessGlyphRef(name: string): string | undefined {
  for (const set of installedIconSets()) {
    if (glyphIn(set, name)) return `${set}:${name}`;
  }
  const dashed = name.replace(/[_\s]+/g, "-");
  for (const set of installedIconSets()) {
    if (dashed !== name && glyphIn(set, dashed)) return `${set}:${dashed}`;
  }
  return undefined;
}

/** Unknown `icon()` names with add-to-map fixes. */
export function iconFindingsFor(path: string, text: string, root: string): Diagnostic[] {
  const known = new Set(iconNamesFor(root));
  const brands = projectBrands(root);
  const out: Diagnostic[] = [];
  for (const match of text.matchAll(/\bicon\(\s*["']([^"']+)["']/g)) {
    const name = match[1];
    if (name === undefined || known.has(name)) continue;
    const line = text.slice(0, match.index).split("\n").length;
    const column = match.index - (text.lastIndexOf("\n", match.index - 1) + 1) + 1;
    const alt = closest([...known], name);
    const brand = brands[0];
    out.push({
      file: path,
      line,
      column,
      ruleId: "spin/unknown-icon",
      messageId: "unknown",
      message: `Unknown icon "${name}".`,
      remedy: alt !== null
        ? `Did you mean "${alt}"?`
        : brand !== undefined
          ? `Map it: add "${name}" to ${brand}'s icons.json.`
          : `Add "${name}" to the brand's icons.json.`,
      severity: "error",
      ...(brand !== undefined ? addMapFix(root, brand, name) : {}),
    });
  }
  return out;
}

/**
 * The add-to-map fix: the brand map with the name added, rewritten whole.
 * The map is machine-managed (quick-fix and audit own it), so a full
 * rewrite is always valid JSON; the glyph guess resolves installed data,
 * and without one the name maps to itself and validation says so.
 */
function addMapFix(
  root: string,
  brand: string,
  name: string,
): { fix: { file: string; range: readonly [number, number]; text: string } } {
  const file = join(root, "spin", brand, "icons.json");
  const guess = guessGlyphRef(name) ?? name;
  let current: Record<string, unknown> = { $extends: "minimal", icons: {} };
  let length = 0;
  try {
    const text = readFileSync(file, "utf8");
    length = text.length;
    const parsed: unknown = JSON.parse(text);
    if (typeof parsed === "object" && parsed !== null && !Array.isArray(parsed)) {
      current = parsed as Record<string, unknown>;
    }
  } catch {
    // Missing or unparseable: the fix writes a fresh map.
  }
  const icons =
    typeof current["icons"] === "object" && current["icons"] !== null && !Array.isArray(current["icons"])
      ? { ...(current["icons"] as Record<string, unknown>) }
      : {};
  icons[name] = guess;
  const next = { ...current, icons };
  return {
    fix: {
      file,
      range: [0, length] as readonly [number, number],
      text: `${JSON.stringify(next, null, 2)}\n`,
    },
  };
}

export type { BrandIconMap };
