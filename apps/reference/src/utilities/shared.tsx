/**
 * The utilities side: one live specimen per `ui()` value, with the theme's
 * own tokens. Text styles derive from the served themes (see
 * `specimens.codegen.ts`); counts derive from the data rendered.
 */

import { For, Show } from "solid-js";
import type { JSX } from "solid-js";
import { RECIPE_SECTIONS } from "@spinjs/spinnaret/organization";
import { animate, cx, neg, pct, rem, translateX, ui, vh } from "@spinjs/spinnaret/runtime";
import { button } from "minimal-ui/primitives";
import { tokens } from "minimal-ui/tokens";
import {
  indexTree,
  parseTokens,
  resolveAliases,
} from "@spinjs/theme";
import { THEMES, themeDocuments } from "../themes.ts";
import { STYLES } from "../specimens.gen.ts";
import type { Specimen } from "../specimens.gen.ts";

// A swatch names each theme's painted hex: aliases resolved, then the leaf.
// A token a theme does not restate keeps its base value.

export const INDEXES = (() => {
  const out = new Map<string, Record<string, string>>();
  for (const name of THEMES) {
    const doc = themeDocuments[name];
    if (doc === undefined) continue;
    const parsed = parseTokens(doc);
    if (!parsed.ok) continue;
    const leaves = indexTree(resolveAliases(parsed.tree).tree).leaves;
    const values: Record<string, string> = {};
    for (const leaf of Object.values(leaves)) {
      if (typeof leaf.value !== "string") continue;
      values[leaf.path.join(".")] = leaf.value;
    }
    out.set(name, values);
  }
  return out;
})();

/** The served themes that paint colors: swatches compare what paints, not what names. */
export const PAINTED_THEMES: readonly string[] = THEMES.filter(
  (name) => INDEXES.get(name)?.["color.surface"] !== undefined,
);

/** One token's painted value per served theme, light mode. Missing reads as a dash, never a crash. */
export function valuesFor(path: string): Readonly<Record<string, string>> {
  const out: Record<string, string> = {};
  for (const name of PAINTED_THEMES) {
    out[name] = INDEXES.get(name)?.[path] ?? "—";
  }
  return out;
}

// Page furniture: headings, prose, panels, rails.

export const PAGE_HEAD = ui({
  marginBottom: tokens.spacing[8],
  display: "flex",
  alignItems: "start",
  justifyContent: "between",
  gap: tokens.spacing[4],
});
export const KIND = ui({ textStyle: "code", color: tokens.color.text_muted });
export const BADGE = ui({
  flexShrink: 0,
  borderRadius: tokens.radius.lg,
  borderWidth: tokens.border.width,
  borderStyle: "solid",
  borderColor: tokens.color.border,
  backgroundColor: tokens.color.surface_raised,
  paddingInline: tokens.spacing[2],
  paddingBlock: tokens.spacing[1],
  textStyle: "code",
  color: tokens.color.text_muted,
});
export const SECTION = ui({ marginBottom: tokens.spacing[8] });
export const SUBHEAD = ui({
  marginTop: tokens.spacing[8],
  marginBottom: tokens.spacing[2],
  textTransform: "none",
  states: { first: { marginTop: 0 } },
});
export const PROSE = ui({ maxWidth: tokens.breakpoint.md, color: tokens.color.text_muted });
export const LEAD = ui({
  marginBottom: tokens.spacing[8],
  maxWidth: tokens.breakpoint.md,
  color: tokens.color.text_muted,
});
export const FAMILY_DEMO = ui({
  display: "flex",
  flexWrap: "wrap",
  alignItems: "start",
  gap: tokens.spacing[4],
  borderRadius: tokens.radius.lg,
  borderWidth: tokens.border.width,
  borderStyle: "solid",
  borderColor: tokens.color.border,
  backgroundColor: tokens.color.surface_raised,
  padding: tokens.spacing[4],
});
export const LEGEND = ui({
  marginTop: tokens.spacing[2],
  textStyle: "code",
  color: tokens.color.text_muted,
});
export const RAIL_WRAP = ui({
  marginTop: tokens.spacing[4],
  display: "flex",
  flexWrap: "wrap",
  alignItems: "start",
  gap: tokens.spacing[2],
});
export const NOTE_BOX = ui({
  marginTop: tokens.spacing[4],
  maxWidth: tokens.breakpoint.md,
  borderRadius: tokens.radius.md,
  borderWidth: tokens.border.width,
  borderStyle: "solid",
  borderColor: tokens.color.border,
  backgroundColor: tokens.color.surface_raised,
  padding: tokens.spacing[4],
  color: tokens.color.text_muted,
});
export const SWATCH_GRID = ui({
  marginTop: tokens.spacing[4],
  display: "grid",
  gridTemplateColumns: { base: 1, md: 2, xl: 4 },
  gap: tokens.spacing[2],
});
export const TITLE = ui({ textStyle: "title" });

/** The page heading every section carries. */
export function PageHead(props: { title: string; sub: string; badge: string }) {
  return (
    <header class={PAGE_HEAD}>
      <div>
        <h2 class={TITLE}>{props.title}</h2>
        <div class={KIND}>{props.sub}</div>
      </div>
      <span class={BADGE}>{props.badge}</span>
    </header>
  );
}

/** One family within a section: its heading, its prose, its specimens. */
export function Family(props: { title: string; blurb: string; children: JSX.Element }) {
  return (
    <section class={SECTION}>
      <h3 class={SUBHEAD}>{props.title}</h3>
      <p class={PROSE}>{props.blurb}</p>
      {props.children}
    </section>
  );
}

// Samples take rendered class strings; the ui() calls live with the
// specimens, where their arguments are literals the stylesheet can read.

export const BOX = ui({
  position: "relative",
  height: tokens.spacing[16],
  width: "1/3",
  flexShrink: 0,
  borderRadius: tokens.radius.sm,
  borderWidth: tokens.border.width,
  borderStyle: "solid",
  borderColor: tokens.color.border,
  backgroundColor: tokens.color.surface_raised,
  padding: tokens.spacing[1],
});
export const TALL = ui({
  position: "relative",
  height: tokens.spacing[16],
  width: "1/4",
  flexShrink: 0,
  borderRadius: tokens.radius.sm,
  borderWidth: tokens.border.width,
  borderStyle: "solid",
  borderColor: tokens.color.border,
  backgroundColor: tokens.color.surface_raised,
  padding: tokens.spacing[1],
});
export const TALLFLEX = `${TALL} ${ui({ display: "flex" })}`;
// Full figure width, growing with the run: a fixed height would clip prose.
export const PROSEBOX = ui({
  position: "relative",
  width: "full",
  minHeight: tokens.spacing[16],
  flexShrink: 0,
  borderRadius: tokens.radius.sm,
  borderWidth: tokens.border.width,
  borderStyle: "solid",
  borderColor: tokens.color.border,
  backgroundColor: tokens.color.surface_raised,
  padding: tokens.spacing[1],
});

/** Three distinct fills, so which item is which is never a guess. */
export const FILL = [
  ui({ backgroundColor: tokens.color.surface_sunken }),
  ui({ backgroundColor: tokens.color.primary, color: tokens.color.on_primary }),
  ui({ backgroundColor: tokens.color.secondary, color: tokens.color.on_secondary }),
] as const;

export const TILE = ui({
  display: "block",
  flexShrink: 0,
  borderRadius: tokens.radius.sm,
});

export const TILE_SIZE = ui({ height: tokens.spacing[4], width: tokens.spacing[8] });

/** Three items, because one item cannot show a distribution. */
