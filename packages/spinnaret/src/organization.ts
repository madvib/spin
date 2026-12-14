// Invariant: grouping is authored here; membership is derived — a section
// names catalog family ids, and an unclaimed family stays visible as an orphan.
import type { CssProp } from "./schema.ts";

/** A section of the reference: what a reader is looking for. */
export interface RecipeSection {
  /** The URL segment. Stable, because it is a link. */
  readonly id: string;
  /** The heading. */
  readonly title: string;
  /** What this covers, in one line, for someone scanning the rail. */
  readonly blurb: string;
  /** The catalog families it draws from. Order is preserved. */
  readonly families: readonly string[];
  /** Demo kind (box/swatch/text/stack). Unvalidated here; the RPC schema holds the closed set. */
  readonly sample?: string;
}

/** The reference's sections, in reading order. */
export const RECIPE_SECTIONS: readonly RecipeSection[] = [
  {
    id: "colors",
    title: "Colors",
    blurb: "The palette and the roles built on it. One fill, several properties.",
    families: ["color", "backgrounds"],
    sample: "swatch",
  },
  {
    id: "layout",
    title: "Layout",
    blurb: "Display, position, and the flex and grid containers.",
    families: ["layout", "flexbox", "grid"],
    sample: "stack",
  },
  {
    id: "sizing",
    title: "Sizing",
    blurb: "Width, height, min and max — including the measure.",
    families: ["sizing"],
    sample: "box",
  },
  {
    id: "spacing",
    title: "Spacing",
    blurb: "Padding, margin, and scroll margins.",
    families: ["spacing"],
    sample: "box",
  },
  {
    id: "typography",
    title: "Typography",
    blurb: "Named styles, alignment, decoration and case.",
    families: ["typography"],
    sample: "text",
  },
  {
    id: "borders",
    title: "Borders & radius",
    blurb: "Edges and corners.",
    families: ["borders", "radius"],
    sample: "box",
  },
  {
    id: "effects",
    title: "Effects",
    blurb: "Shadows, opacity, pointer behavior, and the outliers.",
    families: ["effects", "interactivity", "other"],
    sample: "box",
  },
  {
    id: "motion",
    title: "Motion",
    blurb: "What moves, and for how long.",
    families: ["transforms", "transitions", "animation"],
    sample: "box",
  },
];

/** Every catalog family this organization claims, for the orphan check. */
export function claimedFamilies(): Set<string> {
  return new Set(RECIPE_SECTIONS.flatMap((s) => [...s.families]));
}

/** The section a catalog family belongs to, or undefined if none claims it. */
export function sectionForFamily(family: string): RecipeSection | undefined {
  return RECIPE_SECTIONS.find((s) => s.families.includes(family));
}

/** The props a section draws, in catalog order. */
export function propsFor(
  section: RecipeSection,
  catalog: ReadonlyArray<{ id: string; props: readonly CssProp[] }>,
): string[] {
  const out: string[] = [];
  for (const family of section.families) {
    const found = catalog.find((entry) => entry.id === family);
    if (found === undefined) continue;
    out.push(...found.props);
  }
  return out;
}
