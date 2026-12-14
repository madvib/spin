/**
 * The themes this app serves: the shipped languages, forked by same-named
 * files in `spin/` (a project file replaces the language, or adds a theme).
 * The picker and the montage read this one list.
 */

import { designLanguages, MODES, themeModes } from "@spinjs/theme";

// A file that does not parse is skipped, matching the plugin's reading of
// the same directory: a half-written theme must not lose the rest.
function readProjectSources(): Record<string, string> {
  try {
    return import.meta.glob<string>("../spin/*.json", {
      eager: true,
      query: "?raw",
      import: "default",
    });
  } catch {
    // Outside vite `import.meta.glob` is not a function: the app serves the
    // languages alone, which is what the tests assert against.
    return {};
  }
}

const PROJECT_SOURCES = readProjectSources();

/** The project's own themes, by name. */
const PROJECT_THEMES: Record<string, Record<string, unknown>> = Object.fromEntries(
  Object.entries(PROJECT_SOURCES).flatMap(([path, text]) => {
    const name =
      path
        .split("/")
        .pop()
        ?.replace(/\.json$/, "") ?? path;
    try {
      const parsed: unknown = JSON.parse(text);
      // A theme document is a JSON object; anything else is not a theme.
      return typeof parsed === "object" && parsed !== null && !Array.isArray(parsed)
        ? [[name, Object.fromEntries(Object.entries(parsed))]]
        : [];
    } catch {
      return [];
    }
  }),
);

// A project's file wins over the language of the same name, mirroring the
// plugin's layering so these are the themes the stylesheet carries.
const SERVED: Record<string, Record<string, unknown>> = {
  ...designLanguages,
  ...PROJECT_THEMES,
};

/** The themes the app serves, by name. */
export const THEMES: readonly string[] = Object.keys(SERVED);

/** The documents by name; the kit's theme state reads this map. */
export const themeDocuments: Readonly<Record<string, unknown>> = SERVED;

/** A theme's document, or undefined when the name is not one of ours. */
export function themeDocument(name: string): Record<string, unknown> | undefined {
  return SERVED[name];
}

/** One rendering: `mode` is the block the page reads, `label` what the reader sees. */
export interface Rendering {
  /** The `data-mode` the theme's own block is scoped to. */
  readonly mode: string;
  /** The mode the reader SEES, which is what the label says. */
  readonly label: string;
}

/**
 * The renderings a theme serves, in `MODES` order (light first). A theme
 * declaring no mode has one base rendering, labelled by the mode it serves.
 */
export function renderingsFor(name: string): readonly Rendering[] {
  const doc = themeDocument(name);
  if (doc === undefined) return [];
  const served = MODES.filter((mode) => themeModes(doc).includes(mode));
  if (served.length === 0) return [{ mode: "base", label: "base" }];
  return served.map((mode) => ({ mode, label: mode }));
}

/**
 * Whether any loaded stylesheet carries a block for this theme. Read from
 * the stylesheets, not the theme document: the theme is what is in question.
 */
export function themeIsServed(name: string): boolean {
  const selector = `[data-theme="${name}"]`;
  // Layers nest, so the scan recurses into grouping rules.
  const carries = (rules: CSSRuleList): boolean =>
    Array.from(rules).some((rule) => {
      if (rule instanceof CSSStyleRule) return rule.selectorText.includes(selector);
      if (
        rule instanceof CSSLayerBlockRule ||
        rule instanceof CSSMediaRule ||
        rule instanceof CSSSupportsRule
      ) {
        return carries(rule.cssRules);
      }
      return false;
    });
  let rules = 0;
  for (const sheet of Array.from(document.styleSheets)) {
    let sheetRules: CSSRuleList;
    try {
      sheetRules = sheet.cssRules;
    } catch {
      continue;
    }
    rules += sheetRules.length;
    if (carries(sheetRules)) return true;
  }
  // No sheet has landed yet: absence here proves nothing, so the theme is
  // shown (unstyled) rather than declared unserved.
  return rules === 0;
}
