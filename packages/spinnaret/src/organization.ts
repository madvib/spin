// Invariant: grouping is authored here; membership is derived — a section
// names catalog family ids, and an unclaimed family stays visible as an orphan.
import type { CssProp } from "./schema.ts";

export const RECIPE_CALL_CONTROLS = ["textStyle", "states"] as const;
export type RecipeCallControl = (typeof RECIPE_CALL_CONTROLS)[number];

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
  /** Call controls exposed in this section in addition to its CSS properties. */
  readonly controls?: readonly RecipeCallControl[];
  /** Demo kind (box/swatch/text/stack). Unvalidated here; the RPC schema holds the closed set. */
  readonly sample?: string;
}

/** The reference's sections, in reading order. */
export const RECIPE_SECTIONS: readonly RecipeSection[] = [
  {
    id: "colors",
    title: "Colors",
    blurb: "Text, fill, stroke, accent, and background color.",
    families: ["color"],
    sample: "swatch",
  },
  {
    id: "layout",
    title: "Layout",
    blurb: "Display, positioning, overflow, anchors, flex and grid layout, and table layout.",
    families: ["layout", "flexbox", "grid", "tables"],
    sample: "stack",
  },
  {
    id: "sizing",
    title: "Sizing",
    blurb: "Width, height, min and max, block and inline sizes, and aspect ratio.",
    families: ["sizing"],
    sample: "box",
  },
  {
    id: "spacing",
    title: "Spacing",
    blurb: "Padding, margin, scroll margins, scrollbar width, and border spacing.",
    families: ["spacing"],
    sample: "box",
  },
  {
    id: "typography",
    title: "Typography",
    blurb:
      "Named styles via textStyle, font settings, wrapping, decoration, alignment, and generated content in ::before, ::after, ::marker, and ::selection states.",
    families: ["typography", "content"],
    controls: ["textStyle"],
    sample: "text",
  },
  {
    id: "borders",
    title: "Borders & radius",
    blurb: "Borders, outlines, and corners.",
    families: ["borders", "radius"],
    sample: "box",
  },
  {
    id: "effects",
    title: "Effects, backgrounds & interaction",
    blurb:
      "Background images and layers, image fit and rendering, shadows, filters, masks, opacity, clipping, and pointer or appearance controls.",
    families: ["effects", "backgrounds", "interactivity"],
    sample: "box",
  },
  {
    id: "motion",
    title: "Motion",
    blurb: "Transforms, transitions, and animation.",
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
