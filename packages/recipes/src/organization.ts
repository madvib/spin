// The recipe organization: reader-intent sections over the catalog families.
//
// The catalog's families are which DECLARATION GROUP a prop belongs to, an
// implementation fact. A reader asking "what colors are there" does not know
// or care whether `backgroundColor` lives in `color` and `objectFit` in
// `backgrounds`. So the reference is organized by INTENT, and this is the
// single declaration of that: the MCP utility tool, the studio reference,
// and the docs render these sections rather than re-deriving them.
//
// Authored, like the preset organization it replaces: the grouping is a
// DECISION. What is derived is the membership — `families` names catalog
// family ids, so a section cannot reference a family that stopped existing,
// and a family nothing claims is visible rather than silently orphaned.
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
  /**
   * How a member of this section is DEMONSTRATED.
   *
   * The same four demo kinds the preset reference used — box, swatch, text,
   * stack — because the honest sample for a color is still a swatch and the
   * honest sample for layout is still adjacency. Unvalidated here: the RPC
   * output schema holds the closed set.
   */
  readonly sample?: string;
}

/**
 * The reference's sections, in reading order.
 *
 * Colors are ONE section rather than two. `color` and `backgrounds` are the
 * same palette reaching several properties, and a reader asking "what colors
 * are there" should get one answer, not two lists that overlap. Motion is one
 * section for the same reason: transforms, transitions, and animation answer
 * "what moves" together. `other` rides with effects: `content` and
 * `tableLayout` fit nowhere, and a two-prop section would be noise.
 */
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
