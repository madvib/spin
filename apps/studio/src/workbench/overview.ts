/**
 * Overview data derived from the document being edited. A chip's hex must
 * agree with its paint: resolution composes `valuesInMode` + `aliasTarget`
 * (mode-aware; `resolveAliases` alone ignores modes).
 */

/** Fallback inks when no on-colour is declared. */
const FALLBACK_TEXT = "#111111";
const FALLBACK_WHITE = "#ffffff";
/** Seed colour when the theme declares none. */
const DEFAULT_SEED = "#1c62c2";

import { aliasTarget, contrastRatio, themeModes, toHex, valuesInMode } from "@spinjs/theme";
import type { TokenTree } from "@spinjs/theme";
import { ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "studio-ui/tokens";
import { analyzeTheme, declaredModes } from "./theme.ts";
import { groupTokens, toPx } from "./tokens.ts";
import type { TokenRow } from "./tokens.ts";

/** `paint` is the readable name; `chipPaintClass` maps it to the compiled class. */
interface ChipSpec {
  readonly path: string;
  readonly paint: string;
  readonly label: string;
}

export interface Chip extends ChipSpec {
  /** The value resolved for the mode being shown. */
  readonly value: string;
  /** The ink that reads on the value: the paired on-colour, or the higher-contrast of text and white. */
  readonly ink: string;
}

/** The roles an author checks first, in the order a palette reads. */
const PALETTE: readonly ChipSpec[] = [
  { path: "color.primary", paint: "bg-primary", label: "Primary" },
  { path: "color.secondary", paint: "bg-secondary", label: "Secondary" },
  { path: "color.accent", paint: "bg-accent", label: "Accent" },
  { path: "color.link", paint: "bg-link", label: "Link" },
  {
    path: "color.semantic.success",
    paint: "bg-semantic-success",
    label: "Success",
  },
  {
    path: "color.semantic.warning",
    paint: "bg-semantic-warning",
    label: "Warning",
  },
  { path: "color.semantic.error", paint: "bg-semantic-error", label: "Error" },
  {
    path: "color.semantic.info",
    paint: "bg-semantic-info",
    label: "Info",
  },
];

/** The depth ladder in reading order, not theme order: do these separate? */
const SURFACE_STEPS: readonly ChipSpec[] = [
  {
    path: "color.surface-sunken",
    paint: "bg-surface-sunken",
    label: "Sunken",
  },
  { path: "color.surface", paint: "bg-surface", label: "Page" },
  {
    path: "color.surface-raised",
    paint: "bg-surface-raised",
    label: "Raised",
  },
];

/** Chip paint → compiled class; paints stay named here so the scanner reads these call sites. */
const CHIP_PAINT: Record<string, string> = {
  "bg-primary": ui({ backgroundColor: tokens.color.primary }),
  "bg-secondary": ui({ backgroundColor: tokens.color.secondary }),
  "bg-accent": ui({ backgroundColor: tokens.color.accent }),
  "bg-link": ui({ backgroundColor: tokens.color.link }),
  "bg-semantic-success": ui({ backgroundColor: tokens.color.semantic.success }),
  "bg-semantic-warning": ui({ backgroundColor: tokens.color.semantic.warning }),
  "bg-semantic-error": ui({ backgroundColor: tokens.color.semantic.error }),
  "bg-semantic-info": ui({ backgroundColor: tokens.color.semantic.info }),
  "bg-surface": ui({ backgroundColor: tokens.color.surface }),
  "bg-surface-raised": ui({ backgroundColor: tokens.color.surface_raised }),
  "bg-surface-sunken": ui({ backgroundColor: tokens.color.surface_sunken }),
};

/** The class a chip paint wears. Unknown paints render unfilled. */
export function chipPaintClass(paint: string): string {
  return CHIP_PAINT[paint] ?? "";
}

/** One face slot the overview can draw, when the theme declares it. */
export interface Face {
  readonly slot: string;
  readonly paint: string;
  readonly role: string;
  /** The stack the theme spends on this slot, as authored. */
  readonly stack: string;
}

/** The face slots in display order; a slot the theme omits is not shown. */
const FACE_SLOTS: readonly Omit<Face, "stack">[] = [
  {
    slot: "heading",
    paint: "heading",
    role: "Headings, and anything that leads",
  },
  { slot: "body", paint: "body", role: "Paragraphs, and UI copy" },
  { slot: "sans", paint: "body", role: "The default face" },
  { slot: "serif", paint: "quote", role: "Long-form editorial text" },
  {
    slot: "mono",
    paint: "code",
    role: "Code, identifiers, tabular figures",
  },
];

/** What a token is worth in a mode, references followed. Undefined on a loop. */
export function tokenValue(tree: TokenTree, mode: string, path: string): string | undefined {
  const effective = valuesInMode(tree, mode);
  const seen = new Set<string>();
  let cursor = path;
  for (;;) {
    if (seen.has(cursor)) return undefined;
    seen.add(cursor);
    const raw = effective.get(cursor);
    if (raw === undefined) return undefined;
    const value =
      typeof raw === "string" || typeof raw === "number" ? String(raw) : JSON.stringify(raw);
    const target = aliasTarget(value);
    if (target === null) return value;
    cursor = target;
  }
}

/** The theme's acting colour in the shown mode, as a resolved value (data, not a utility). */
export function actingColour(tree: TokenTree, mode: string): string | undefined {
  return tokenValue(tree, mode, "color.primary");
}

/** Pairing of a colour role to its on-colour role in the theme contract. */
const INK_FOR: Readonly<Record<string, string>> = {
  "color.primary": "color.on-primary",
  "color.secondary": "color.on-secondary",
  "color.accent": "color.on-accent",
  "color.semantic.success": "color.on-semantic-success",
  "color.semantic.warning": "color.on-semantic-warning",
  "color.semantic.error": "color.on-semantic-error",
  "color.semantic.info": "color.on-semantic-info",
};

/** The tree `text` parses to; undefined when it does not parse. */
function treeOf(text: string): TokenTree | undefined {
  return analyzeTheme(text).tree;
}

/** Whether `value` is a colour the contrast math can read; anything else abstains. */
function isColour(value: string): boolean {
  return toHex(value) !== undefined;
}

/** The candidate ink contrasting most on `value`; ties keep the earlier candidate. */
function bestInk(candidates: readonly string[], value: string): string {
  let best = candidates[0] ?? FALLBACK_WHITE;
  let bestRatio = contrastRatio(best, value);
  for (const candidate of candidates.slice(1)) {
    const ratio = contrastRatio(candidate, value);
    if (Number.isFinite(ratio) && ratio > bestRatio) {
      best = candidate;
      bestRatio = ratio;
    }
  }
  return best;
}

/** The specs this theme declares, each with the value it is worth now. A spec whose value is not a colour is skipped. */
function resolve(text: string, mode: string, specs: readonly ChipSpec[]): Chip[] {
  const tree = treeOf(text);
  if (tree === undefined) return [];
  const out: Chip[] = [];
  for (const spec of specs) {
    const value = tokenValue(tree, mode, spec.path);
    if (value === undefined || !isColour(value)) continue;
    const inkPath = INK_FOR[spec.path];
    let ink = inkPath === undefined ? undefined : tokenValue(tree, mode, inkPath);
    if (ink === undefined || !isColour(ink)) {
      const candidates = [
        tokenValue(tree, mode, "color.text"),
        FALLBACK_WHITE,
        FALLBACK_TEXT,
      ].filter((candidate): candidate is string =>
        candidate !== undefined && isColour(candidate)
      );
      ink = bestInk(candidates, value);
    }
    out.push({ ...spec, value, ink });
  }
  return out;
}

/** The palette rows this theme declares, in palette order. */
export function paletteChips(text: string, mode: string): Chip[] {
  return resolve(text, mode, PALETTE);
}

/** One mode's worth of the curated palette, as a summary strip shows it. */
export interface SwatchGroup {
  readonly mode: string;
  readonly chips: readonly Chip[];
}

/** One palette per declared mode; chips carry resolved values (a utility paints only the active theme). Unparseable text yields []. */
export function summarySwatches(text: string): SwatchGroup[] {
  let declared: readonly string[];
  try {
    declared = themeModes(JSON.parse(text) as Record<string, unknown>);
  } catch {
    return [];
  }
  // No `modes` field: the base values still get a strip, under `light`.
  const modes: readonly string[] = declared.length > 0 ? declared : ["light"];
  return modes.map((mode) => ({ mode, chips: paletteChips(text, mode) }));
}

/** The surface ladder this theme declares, from the page down. */
export function surfaceSteps(text: string, mode: string): Chip[] {
  return resolve(text, mode, SURFACE_STEPS);
}

/** How many steps of a long scale a card shows. */
const STEPS_PER_CARD = 3;

/** The spacing scale sampled to its ends and its middle; zero is dropped. */
export function spaceSteps(text: string, mode: string): TokenRow[] {
  const tree = treeOf(text);
  if (tree === undefined) return [];
  const scale = groupTokens(tree, [["spacing"]], mode).filter((row) => (toPx(row.value) ?? 0) > 0);
  if (scale.length <= STEPS_PER_CARD) return scale;
  const first = scale[0];
  const middle = scale[Math.floor(scale.length / 2)];
  const last = scale[scale.length - 1];
  return [first, middle, last].filter((row): row is TokenRow => row !== undefined);
}

/** The utility a duration row plays: `motion.duration.base` → `duration-base`. */
export function durationUtility(path: string): string {
  return `duration-${path.split(".").slice(2).join("-")}`;
}

/** What one element of the vocabulary looks like, as the RPC sends it. */
interface ExampleSource {
  readonly name: string;
  readonly examples?: {
    readonly note: string;
    readonly rows: readonly { readonly name: string; readonly html: string }[];
  };
}

export interface ElementSample {
  readonly component: string;
  readonly row: { readonly name: string; readonly html: string };
}

/** How many elements the card samples. */
const ELEMENT_SAMPLES = 3;

/** One row from each of the first few components that have examples to give. */
export function elementSamples(components: readonly ExampleSource[]): ElementSample[] {
  const out: ElementSample[] = [];
  for (const component of components) {
    const row = component.examples?.rows[0];
    if (row === undefined) continue;
    out.push({ component: component.name, row });
    if (out.length >= ELEMENT_SAMPLES) break;
  }
  return out;
}

/** The faces this theme declares, leading with the display face. */
export function faceSpecimens(text: string, mode: string): Face[] {
  const tree = treeOf(text);
  if (tree === undefined) return [];
  const out: Face[] = [];
  for (const slot of FACE_SLOTS) {
    const stack = tokenValue(tree, mode, `font.family.${slot.slot}`);
    if (stack !== undefined) out.push({ ...slot, stack });
  }
  return out;
}

/** One row in a theme card's menu. */
export interface CardMenuItem {
  value: string;
  label: string;
}

/** Build the menu items for a theme card. Pure: callers resolve seed text. */
export function themeCardMenuItems(
  summary: { name: string; file: string | null; dirty: boolean },
  text: string,
  activeName: string,
  confirmingName: string | null,
): CardMenuItem[] {
  const hasLight = declaredModes(text).includes("light");
  const hasDark = declaredModes(text).includes("dark");
  const list: CardMenuItem[] = [];
  list.push({ value: "reload", label: "Reload" });
  if (hasLight && hasDark) list.push({ value: "remove-light", label: "Remove light mode" });
  else if (!hasLight) list.push({ value: "add-light", label: "Add light mode" });
  if (hasDark && hasLight) list.push({ value: "remove-dark", label: "Remove dark mode" });
  else if (!hasDark) list.push({ value: "add-dark", label: "Add dark mode" });
  list.push({ value: "duplicate", label: "Duplicate" });
  if (summary.dirty) list.push({ value: "discard", label: "Discard changes" });
  if (summary.name !== activeName && summary.file !== null)
    list.push({
      value: "delete",
      label: confirmingName === summary.name ? "Confirm delete?" : "Delete",
    });
  return list;
}

export function seedToken(text: string, path: string, fallback = ""): string {
  try {
    const tree = treeOf(text);
    if (tree === undefined) return fallback;
    const mode = declaredModes(text)[0] ?? "light";
    return tokenValue(tree, mode, path) ?? fallback;
  } catch {
    return fallback;
  }
}

export interface SeedTokens {
  primary: string;
  secondary: string;
  accent: string;
  bodyFont: string;
  headingFont: string;
}

export function seedTokens(text: string): SeedTokens {
  let primary = DEFAULT_SEED;
  let secondary = DEFAULT_SEED;
  let accent = DEFAULT_SEED;
  let bodyFont = "";
  let headingFont = "";
  try {
    const tree = treeOf(text);
    if (tree !== undefined) {
      const colour = (path: string): string | undefined => {
        const value = tokenValue(tree, "light", path);
        return value !== undefined && isColour(value) ? value : undefined;
      };
      primary = colour("color.primary") ?? DEFAULT_SEED;
      secondary = colour("color.secondary") ?? primary;
      accent = colour("color.accent") ?? primary;
      bodyFont = tokenValue(tree, "light", "font.family.body") ?? "";
      headingFont = tokenValue(tree, "light", "font.family.heading") ?? bodyFont;
    }
  } catch {
    primary = DEFAULT_SEED;
    secondary = primary;
    accent = primary;
    bodyFont = "";
    headingFont = "";
  }
  return { primary, secondary, accent, bodyFont, headingFont };
}
