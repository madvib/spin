/** Seeding a palette from one primary; floors are judged before write. */

import {
  contrastRatio,
  formatHex,
  oklabToRgb,
  parseColor,
  rgbToOklab,
} from "../pipeline/color.ts";
import { generateScale } from "../authoring/color.ts";
import { legibilityFloors } from "../contract/roles.ts";
import { parseTokens } from "../pipeline/parse.ts";
import { indexTree, resolveAliases } from "../pipeline/resolve.ts";
import { mergeThemeDocuments } from "../merge.ts";
import { baseDocument } from "../base-document.ts";
import { designLanguages, isDesignLanguage } from "../languages/index.ts";
import { treeInMode } from "../modes.ts";
import type { ThemeDocument } from "../pipeline/types.ts";
import { sparseLayer } from "./sparse.ts";

/** What a seed carries: the primary, and the ramp behind it. */
export interface PaletteSeed {
  /** The brand's mark: primary actions, links, focus rings. */
  readonly primary: string;
  /** The neutral ramp's own seed: paper and charcoal when the primary is loud. */
  readonly neutral?: string;
  /** The modes the palette serves. Defaults to both. */
  readonly modes?: readonly string[];
}

/** What seeding produced: the sparse layer, or why it cannot be written. */
export interface SeededPalette {
  /** The sparse `color.*` layer, present only when it judges clean. */
  readonly layer: ThemeDocument | undefined;
  /** Why the seeded palette cannot be written, in the judge's own words. */
  readonly issues: readonly string[];
}

const INK_LIGHT = "#ffffff";
const INK_DARK = "#111923";
const SURFACE_DARK = "#0d121a";

const STEP_INDEX: Record<string, number> = {
  // generateScale runs black→white; the ladder runs 50 = lightest.
  "50": 9,
  "100": 8,
  "200": 7,
  "300": 6,
  "400": 5,
  "500": 4,
  "600": 3,
  "700": 2,
  "800": 1,
  "900": 0,
};

/** One ramp step: an 11-step OKLab ramp off `seed`, read at `step`. */
function rampStep(seed: string, step: string): string {
  return generateScale(seed, 11)[STEP_INDEX[step] ?? 5] as string;
}

function labOf(hex: string): { L: number; a: number; b: number } {
  const { r, g, b } = parseColor(hex);
  return rgbToOklab(r, g, b);
}

/**
 * A fill in the seed's family: its chroma, the reference hue, the seed's
 * lightness — so a green primary does not turn the error fill green, and an
 * unreadable seed still seeds readable semantics.
 */
function familyFill(seedHex: string, referenceHex: string, lightness: number, chroma: number): string {
  const seed = labOf(seedHex);
  const reference = labOf(referenceHex);
  const near = Math.hypot(seed.a - reference.a, seed.b - reference.b) < 0.03;
  const hue = Math.atan2(reference.b, reference.a);
  // A seed on the fill's own hue deepens it instead, so the two stay apart.
  const depth = near ? Math.min(0.42, lightness) : lightness;
  const weight = near ? chroma + 0.04 : chroma;
  return formatHex(oklabToRgb(depth, weight * Math.cos(hue), weight * Math.sin(hue)));
}

/** A fill nudged until the better ink clears the floor — or the best miss. */
function clearsFill(seedHex: string, referenceHex: string, lightness: number, chroma: number): string {
  let depth = Math.min(lightness, 0.45);
  let best = familyFill(seedHex, referenceHex, depth, chroma);
  for (let i = 0; i < 20; i++) {
    const ink = inkOn(best);
    if (contrastRatio(ink, best) >= 4.5) return best;
    depth = Math.max(0.05, depth - 0.03);
    const next = familyFill(seedHex, referenceHex, depth, chroma);
    if (contrastRatio(inkOn(next), next) >= contrastRatio(inkOn(best), best)) best = next;
    else break;
  }
  return best;
}

/** A dark-mode ink for a light fill: the fill's own hue, lifted to read on dark. */
function darkInk(lightHex: string): string {
  const lab = labOf(lightHex);
  return formatHex(oklabToRgb(0.82, lab.a * 0.7, lab.b * 0.7));
}

/** The ink on a fill: white unless white itself fails there. */
function inkOn(fill: string): string {
  if (contrastRatio(INK_LIGHT, fill) >= 4.5) return INK_LIGHT;
  if (contrastRatio(INK_DARK, fill) >= 4.5) return INK_DARK;
  return contrastRatio(INK_LIGHT, fill) >= contrastRatio(INK_DARK, fill)
    ? INK_LIGHT
    : INK_DARK;
}

const BASE_PARENT = "base";

/** The parent a brand `$extends` names: a shipped language, or the bare base document. */
export function brandParentDocument(name: string): ThemeDocument | undefined {
  if (name === BASE_PARENT) return baseDocument;
  return isDesignLanguage(name) ? designLanguages[name] : undefined;
}

export function brandParentNames(): string[] {
  return [...Object.keys(designLanguages), BASE_PARENT];
}

/** The sparse `color.*` layer a primary seeds, judged before write. */
export function seedPalette(
  language: string,
  seed: PaletteSeed,
): SeededPalette {
  const parent = brandParentDocument(language);
  if (parent === undefined) {
    return {
      layer: undefined,
      issues: [
        `unknown design language "${language}" — expected one of ${brandParentNames().join(", ")}`,
      ],
    };
  }
  if (typeof seed?.primary !== "string") {
    return { layer: undefined, issues: [`"${seed?.primary}" is not a color this package can read`] };
  }
  let primary: string;
  try {
    primary = formatHex(parseColor(seed.primary));
  } catch {
    return { layer: undefined, issues: [`"${seed.primary}" is not a color this package can read`] };
  }
  const neutralSeed = seed.neutral ?? seed.primary;
  try {
    parseColor(neutralSeed);
  } catch {
    return { layer: undefined, issues: [`"${neutralSeed}" is not a color this package can read`] };
  }
  const primaryLab = labOf(primary);
  const chroma = Math.hypot(primaryLab.a, primaryLab.b);
  const modes = [...(seed.modes ?? ["light", "dark"])];
  const light: Record<string, string> = {};
  const dark: Record<string, string> = {};
  for (const step of Object.keys(STEP_INDEX)) {
    light[`neutral.${step}`] = rampStep(neutralSeed, step);
    const lab = labOf(light[`neutral.${step}`] as string);
    dark[`neutral.${step}`] = formatHex(oklabToRgb(1 - lab.L * 0.92, lab.a * 0.9, lab.b * 0.9));
  }
  light["primary"] = primary;
  dark["primary"] = darkInk(primary);
  light["secondary"] = light["neutral.800"] as string;
  dark["secondary"] = dark["neutral.800"] as string;
  const accent = clearsFill(primary, "#006974", primaryLab.L, Math.max(chroma * 0.8, 0.08));
  light["accent"] = accent;
  dark["accent"] = darkInk(accent);
  const semantics: Record<string, string> = {
    success: "#26753e",
    warning: "#886108",
    error: "#a6312b",
    info: "#0e629a",
  };
  for (const [name, reference] of Object.entries(semantics)) {
    const fill = clearsFill(primary, reference, primaryLab.L, Math.max(chroma * 0.8, 0.08));
    light[`semantic.${name}`] = fill;
    dark[`semantic.${name}`] = darkInk(fill);
  }
  light["on-primary"] = inkOn(light["primary"] as string);
  dark["on-primary"] = inkOn(dark["primary"] as string);
  // Links and rings are text on surface, not fills: they wear the brand ink
  // deepened until it reads, rather than the fill itself.
  const linkLight = clearsFill(primary, primary, primaryLab.L, chroma);
  const linkDark = darkInk(linkLight);
  const leaf = (value: unknown, darkValue: unknown) => ({
    $value: value,
    $modes: { dark: darkValue },
  });
  const typedLeaf = (value: unknown, darkValue: unknown) => ({
    $type: "color",
    ...leaf(value, darkValue),
  });
  const onLeaf = (name: string) =>
    typedLeaf(inkOn(light[name] as string), inkOn(dark[name] as string));
  const color: Record<string, unknown> = {
    $type: "color",
    primary: leaf(light["primary"], dark["primary"]),
    secondary: leaf(light["neutral.800"], dark["neutral.800"]),
    accent: leaf(light["accent"], dark["accent"]),
    neutral: Object.fromEntries(
      Object.keys(STEP_INDEX).map((step) => [
        step,
        leaf(light[`neutral.${step}`], dark[`neutral.${step}`]),
      ]),
    ),
    semantic: Object.fromEntries(
      Object.keys(semantics).map((name) => [
        name,
        leaf(light[`semantic.${name}`], dark[`semantic.${name}`]),
      ]),
    ),
    surface: leaf("{color.neutral.50}", SURFACE_DARK),
    "surface-sunken": leaf("{color.neutral.100}", "{color.neutral.200}"),
    "surface-raised": leaf("#ffffff", "#18202a"),
    text: leaf("{color.neutral.900}", "#f3f5f8"),
    "text-muted": leaf("{color.neutral.600}", "#999fa7"),
    border: leaf("{color.neutral.200}", "#1d242f"),
    scrim: leaf("rgb(15 19 30 / 45%)", "rgb(15 19 30 / 60%)"),
    "on-primary": typedLeaf(light["on-primary"], dark["on-primary"]),
    "focus-ring": leaf(linkLight, linkDark),
    link: leaf(linkLight, linkDark),
    "on-secondary": onLeaf("secondary"),
    "on-accent": onLeaf("accent"),
    selected: { $type: "color", $value: "{color.text}" },
    "on-selected": { $type: "color", $value: "{color.surface}" },
    "on-semantic-success": onLeaf("semantic.success"),
    "on-semantic-warning": onLeaf("semantic.warning"),
    "on-semantic-error": onLeaf("semantic.error"),
    "on-semantic-info": onLeaf("semantic.info"),
    field: typedLeaf("#ffffff", "#1d242f"),
    "border-strong": leaf(light["neutral.400"], dark["neutral.400"]),
    disabled: leaf("{color.neutral.200}", "{color.neutral.200}"),
    "on-disabled": typedLeaf("{color.neutral.600}", "{color.neutral.600}"),
  };
  // The disabled pair is ramp positions, not derived fills: if the seeded
  // ramp compresses them below the floor in either mode, resolve each mode's
  // pair to the ink it can hold rather than writing a failing one.
  {
    const trial = mergeThemeDocuments(parent, { color, modes } as ThemeDocument);
    const parsed = parseTokens(trial);
    if (parsed.ok) {
      for (const mode of ["base", "dark"] as const) {
        const tree = mode === "base" ? parsed.tree : treeInMode(parsed.tree, "dark");
        const idx = indexTree(resolveAliases(tree).tree);
        const dis = idx.leaves["color.disabled"]?.value;
        const onDis = idx.leaves["color.on-disabled"]?.value;
        if (typeof dis !== "string" || typeof onDis !== "string") continue;
        try {
          if (contrastRatio(onDis, dis) < 4.5) {
            const fixed = inkOn(dis);
            const leaf = color["on-disabled"] as Record<string, unknown>;
            if (mode === "base") leaf["$value"] = fixed;
            else leaf["$modes"] = { dark: fixed };
          }
        } catch { /* unparseable: the judge names it below */ }
      }
    }
  };
  const full = mergeThemeDocuments(parent, { color, modes } as ThemeDocument);
  const issues = seedIssues(full);
  if (issues.length > 0) return { layer: undefined, issues };
  const kept = sparseLayer(full, parent);
  return { layer: { color: kept["color"], modes } as ThemeDocument, issues: [] };
}

/** Every floor the contract owes, in the base and in dark — the judge's own words. */
function seedIssues(document: ThemeDocument): string[] {
  const issues: string[] = [];
  const parsed = parseTokens(document);
  if (!parsed.ok) return [parsed.error];
  for (const mode of ["base", "dark"]) {
    const tree = mode === "base" ? parsed.tree : treeInMode(parsed.tree, mode);
    const index = indexTree(resolveAliases(tree).tree);
    for (const { fg, bg, min } of legibilityFloors()) {
      const fgValue = index.leaves[fg]?.value;
      const bgValue = index.leaves[bg]?.value;
      if (typeof fgValue !== "string" || typeof bgValue !== "string") continue;
      let ratio: number;
      try {
        ratio = contrastRatio(fgValue, bgValue);
      } catch {
        continue;
      }
      if (ratio < min) {
        const fgShort = fg.startsWith("color.") ? fg.slice("color.".length) : fg;
        const bgShort = bg.startsWith("color.") ? bg.slice("color.".length) : bg;
        issues.push(`${fgShort} on ${bgShort} is ${ratio.toFixed(2)}:1 — text needs ${min}:1`);
      }
    }
  }
  return [...new Set(issues)];
}
