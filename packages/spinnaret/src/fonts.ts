import { resolveTheme, themeModes } from "@spinjs/theme";
import type { ThemeDocument } from "@spinjs/theme";
import {
  isManagedFont,
  managedFontKey,
  type FontDeclaration,
  type ManagedFontDeclaration,
} from "@spinjs/theme/base";

/** Split a CSS font-family list, respecting quotes, into family names. */
export function familiesInStack(stack: string): readonly string[] {
  const out: string[] = [];
  let token = "";
  let quote: string | null = null;
  const push = (): void => {
    const trimmed = token.trim();
    token = "";
    if (trimmed === "") return;
    const unquoted =
      (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
      (trimmed.startsWith("'") && trimmed.endsWith("'"))
        ? trimmed.slice(1, -1)
        : trimmed;
    if (unquoted !== "") out.push(unquoted);
  };
  for (const ch of stack) {
    if (quote !== null) {
      if (ch === quote) {
        quote = null;
        push();
      } else {
        token += ch;
      }
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      token = "";
      continue;
    }
    if (ch === ",") {
      push();
      continue;
    }
    token += ch;
  }
  push();
  return out;
}

function weightsOfValue(value: unknown): readonly string[] {
  if (typeof value === "number" && Number.isFinite(value)) return [String(value)];
  if (typeof value !== "string") return [];
  const found: string[] = [];
  for (const match of value.matchAll(/\b(\d{3})\b/g)) {
    const weight = Number(match[1]);
    if (weight >= 100 && weight <= 900) found.push(String(weight));
  }
  if (found.length === 0) {
    if (/\bbold\b/i.test(value)) found.push("700");
    else if (/\bnormal\b/i.test(value)) found.push("400");
  }
  return found;
}

function literalWeightsIn(css: string): readonly string[] {
  const found: string[] = [];
  for (const match of css.matchAll(/font-weight\s*:\s*([^;}]+)/gi)) {
    const raw = match[1]!.trim();
    if (/^\d{3}$/.test(raw)) found.push(raw);
    else if (/\bbold\b/i.test(raw)) found.push("700");
    else if (/\bnormal\b/i.test(raw)) found.push("400");
    else if (/^\d{3}\s+\d{3}$/.test(raw)) {
      const [a, b] = raw.split(/\s+/).map(Number);
      if (a !== undefined && b !== undefined) {
        for (let w = a; w <= b; w += 100) found.push(String(w));
      }
    }
  }
  return found;
}

function literalStylesIn(css: string): readonly string[] {
  const found = new Set<string>();
  for (const match of css.matchAll(/font-style\s*:\s*([^;}]+)/gi)) {
    const raw = match[1]!.trim().toLowerCase();
    if (raw === "italic" || raw === "oblique") found.add(raw);
  }
  return [...found];
}

function normalizeWeight(weight: string | undefined): string {
  return (weight ?? "400").trim();
}

function normalizeStyle(style: string | undefined): string {
  return (style ?? "normal").trim().toLowerCase();
}

function isWeightRange(weight: string): boolean {
  return /\s/.test(weight.trim());
}

function declarationWeightMatches(
  font: FontDeclaration,
  allowed: ReadonlySet<string>,
): boolean {
  const weight = normalizeWeight(font.weight);
  if (isWeightRange(weight)) return true;
  if (isManagedFont(font) && font.source.axes !== undefined && font.source.axes.length > 0) {
    return true;
  }
  if (allowed.size === 0) return true;
  return allowed.has(weight);
}

export interface ReachabilityInput {
  readonly document: ThemeDocument;
  readonly usedPaths: ReadonlySet<string>;
  readonly emittedCss: string;
}

/** The face declarations this theme actually reaches through emitted styles. */
export function reachableFontDeclaration(
  font: FontDeclaration,
  families: ReadonlySet<string>,
  allowedWeights: ReadonlySet<string>,
  allowedStyles: ReadonlySet<string>,
): boolean {
  if (!families.has(font.family)) return false;
  if (!allowedStyles.has(normalizeStyle(font.style))) return false;
  return declarationWeightMatches(font, allowedWeights);
}

export interface ThemeReachability {
  readonly families: ReadonlySet<string>;
  readonly declarationAllowed: (font: FontDeclaration) => boolean;
}

export function reachabilityFor(input: ReachabilityInput): ThemeReachability {
  const { document, usedPaths, emittedCss } = input;
  const modes = themeModes(document);
  const resolvedModes = (modes.length === 0 ? ["light"] : modes).map((mode) => {
    try {
      return resolveTheme(document, mode).values;
    } catch {
      return {} as Readonly<Record<string, unknown>>;
    }
  });

  const families = new Set<string>();
  const weightsByFamily = new Map<string, Set<string>>();
  const usedStyles = new Set<string>();
  const globalWeights = new Set<string>(literalWeightsIn(emittedCss));

  for (const path of usedPaths) {
    if (path.startsWith("font.weight.")) {
      for (const values of resolvedModes) {
        for (const weight of weightsOfValue(values[path])) globalWeights.add(weight);
      }
    }
    if (!path.startsWith("font.family.") && !path.startsWith("font.style.")) continue;
    if (path.startsWith("font.style.") && path.endsWith(".family")) {
      const styleName = path.split(".")[2];
      if (styleName !== undefined) usedStyles.add(styleName);
    }
    for (const values of resolvedModes) {
      const value = values[path];
      if (typeof value !== "string") continue;
      const named = familiesInStack(value);
      for (const family of named) {
        families.add(family);
        if (path.startsWith("font.style.")) {
          const styleName = path.split(".")[2];
          if (styleName !== undefined) {
            let set = weightsByFamily.get(family);
            if (set === undefined) {
              set = new Set<string>();
              weightsByFamily.set(family, set);
            }
            for (const weight of weightsOfValue(values[`font.style.${styleName}.weight`])) {
              set.add(weight);
            }
          }
        }
      }
    }
  }

  for (const values of resolvedModes) {
    for (const styleName of usedStyles) {
      const styleFamily = values[`font.style.${styleName}.family`];
      if (typeof styleFamily !== "string") continue;
      const named = familiesInStack(styleFamily);
      const styleWeights = weightsOfValue(values[`font.style.${styleName}.weight`]);
      for (const family of named) {
        let set = weightsByFamily.get(family);
        if (set === undefined) {
          set = new Set<string>();
          weightsByFamily.set(family, set);
        }
        for (const weight of styleWeights) set.add(weight);
      }
    }
  }

  const allowedStyles = new Set<string>(["normal", ...literalStylesIn(emittedCss)]);

  return {
    families,
    declarationAllowed: (font: FontDeclaration): boolean => {
      if (!families.has(font.family)) return false;
      if (!allowedStyles.has(normalizeStyle(font.style))) return false;
      const familyWeights = weightsByFamily.get(font.family);
      const allowed = new Set<string>(globalWeights);
      if (familyWeights !== undefined) for (const weight of familyWeights) allowed.add(weight);
      return declarationWeightMatches(font, allowed);
    },
  };
}

/** Cross-theme face identity: conflicting sources on one face are a build error. */
export function fontFaceSignature(font: FontDeclaration): string {
  const subset = isManagedFont(font) ? font.source.subset : "";
  return `${font.family}\0${normalizeWeight(font.weight)}\0${normalizeStyle(font.style)}\0${
    font.unicodeRange ?? ""
  }\0${subset}`;
}

export function fontSourceSignature(font: FontDeclaration): string {
  if (isManagedFont(font)) {
    const source = font.source;
    return `managed\0${source.provider}\0${source.id}\0${source.release}\0${source.subset}\0${
      source.file
    }\0${source.integrity}`;
  }
  return `raw\0${font.src}`;
}

export function uniqueManagedFonts(
  fonts: readonly FontDeclaration[],
): readonly ManagedFontDeclaration[] {
  const seen = new Set<string>();
  const out: ManagedFontDeclaration[] = [];
  for (const font of fonts) {
    if (!isManagedFont(font)) continue;
    const key = managedFontKey(font);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(font);
  }
  return out;
}
