// Recipes catalog: the descriptive index over props, primitives, and themes.
// Families group properties for readers (skill, docs, MCP) — they are NOT
// a generatable vocabulary, because recipes has no string utilities to name.
// Node-side: imports every shipped definition.
import { GROUP_STATE_PREFIX, STATE_PSEUDO } from "./compiler.ts";
import { closest } from "./diagnostics.ts";
import { KEYFRAME_NAMES } from "./keyframes.ts";
import type { CssProp, Primitive, StateKey } from "./schema.ts";
import type { SlotPrimitiveDef } from "./slots.ts";
import { loadTheme } from "./theme.ts";
import { primitiveDefinitions } from "@spinjs/primitives/definitions";
import {
  cssVarName,
  designLanguages,
  indexTree,
  parseTokens,
  resolveAliases,
} from "@spinjs/theme";

export { closest };

/** What a property does to an element: placement, paint, or type scale. Zones gate on it. */
export type PropTier = "layout" | "skin" | "structure";

export interface RecipeFamily {
  readonly id: string;
  readonly tier: PropTier;
  readonly props: CssProp[];
  readonly scales?: string[];
}

export interface RecipeComponentToken {
  readonly path: string;
  readonly type: string;
  readonly value: string;
}

export interface RecipePrimitiveSummary {
  readonly name: string;
  /** Every declared selection, `axis: value` — the calls an author can make. */
  readonly variants: string[];
  readonly slots?: string[];
  /** Every `--*` name the definition spends, sorted. Composite members included. */
  readonly reads: string[];
  /** The `<name>.*` tokens a brand states, resolved from the default theme. */
  readonly component: RecipeComponentToken[];
}

export interface RecipePatternSummary {
  readonly name: string;
  readonly props: string[];
}

export interface RecipeCatalog {
  readonly families: RecipeFamily[];
  readonly primitives: RecipePrimitiveSummary[];
  readonly states: StateKey[];
  readonly breakpoints: Record<string, string>;
  readonly keyframes: string[];
  readonly patterns: RecipePatternSummary[];
}

export const FAMILIES: RecipeFamily[] = [
  {
    id: "layout",
    tier: "layout",
    props: [
      "display",
      "position",
      "containerType",
      "containerName",
      "contain",
      "contentVisibility",
      "top",
      "right",
      "bottom",
      "left",
      "inset",
      "insetInline",
      "insetBlock",
      "insetBlockStart",
      "insetBlockEnd",
      "insetInlineStart",
      "insetInlineEnd",
      "zIndex",
      "boxSizing",
      "overflow",
      "scrollbarGutter",
      "overflowX",
      "overflowY",
      "overflowWrap",
      "scrollSnapType",
      "scrollSnapAlign",
      "scrollBehavior",
      "overscrollBehavior",
      "visibility",
      "anchorName",
      "positionAnchor",
      "positionArea",
      "interpolateSize",
    ],
    scales: ["spacing", "z-index"],
  },
  {
    id: "flexbox",
    tier: "layout",
    props: [
      "flexDirection",
      "flexWrap",
      "flex",
      "flexGrow",
      "flexBasis",
      "flexShrink",
      "justifyContent",
      "alignItems",
      "alignSelf",
      "alignContent",
      "placeItems",
      "placeContent",
      "justifyItems",
      "justifySelf",
      "gap",
      "rowGap",
      "columnGap",
      "order",
    ],
    scales: ["spacing"],
  },
  {
    id: "grid",
    tier: "layout",
    props: [
      "gridTemplateColumns",
      "gridTemplateRows",
      "gridColumn",
      "gridRow",
      "gridAutoColumns",
      "gridAutoRows",
      "gridAutoFlow",
    ],
  },
  {
    id: "spacing",
    tier: "layout",
    props: [
      "margin",
      "marginInline",
      "marginBlock",
      "marginTop",
      "marginRight",
      "marginBottom",
      "marginLeft",
      "marginBlockStart",
      "marginBlockEnd",
      "marginInlineStart",
      "marginInlineEnd",
      "padding",
      "paddingInline",
      "paddingBlock",
      "paddingTop",
      "paddingRight",
      "paddingBottom",
      "paddingLeft",
      "paddingBlockStart",
      "paddingBlockEnd",
      "paddingInlineStart",
      "paddingInlineEnd",
      "scrollMargin",
      "scrollMarginTop",
      "scrollbarWidth",
      "borderSpacing",
    ],
    scales: ["spacing"],
  },
  {
    id: "sizing",
    tier: "layout",
    props: [
      "width",
      "height",
      "minWidth",
      "maxWidth",
      "minHeight",
      "maxHeight",
      "blockSize",
      "inlineSize",
      "minInlineSize",
      "aspectRatio",
    ],
    scales: ["spacing"],
  },
  {
    id: "typography",
    tier: "structure",
    props: [
      "fontFamily",
      "fontSize",
      "fontWeight",
      "fontStyle",
      "lineHeight",
      "letterSpacing",
      "textAlign",
      "textDecoration",
      "textDecorationLine",
      "textDecorationColor",
      "textDecorationThickness",
      "textUnderlineOffset",
      "textTransform",
      "whiteSpace",
      "verticalAlign",
      "fontVariantNumeric",
      "fontStretch",
      "textBoxTrim",
      "textOverflow",
      "wordBreak",
      "listStyleType",
      "writingMode",
    ],
    scales: ["font"],
  },
  { id: "color", tier: "skin", props: ["color", "backgroundColor", "fill", "stroke"], scales: ["color"] },
  {
    id: "borders",
    tier: "skin",
    props: [
      "border",
      "borderTop",
      "borderRight",
      "borderBottom",
      "borderLeft",
      "borderInlineStart",
      "borderInlineEnd",
      "borderBlockStart",
      "borderBlockEnd",
      "borderWidth",
      "borderTopWidth",
      "borderBottomWidth",
      "borderLeftWidth",
      "borderRightWidth",
      "borderInlineStartWidth",
      "borderInlineEndWidth",
      "borderInlineWidth",
      "borderStyle",
      "borderTopStyle",
      "borderBottomStyle",
      "borderLeftStyle",
      "borderRightStyle",
      "borderTopColor",
      "borderBottomColor",
      "borderLeftColor",
      "borderRightColor",
      "borderColor",
      "borderInlineStartColor",
      "borderInlineEndColor",
      "borderBlockStartColor",
      "borderCollapse",
      "outline",
      "outlineWidth",
      "outlineStyle",
      "outlineColor",
      "outlineOffset",
    ],
    scales: ["border", "color"],
  },
  {
    id: "radius",
    tier: "skin",
    props: [
      "borderRadius",
      "borderStartStartRadius",
      "borderStartEndRadius",
      "borderEndStartRadius",
      "borderEndEndRadius",
    ],
    scales: ["radius"],
  },
  {
    id: "backgrounds",
    tier: "skin",
    props: [
      "backgroundImage",
      "backgroundSize",
      "backgroundRepeat",
      "backgroundClip",
      "backgroundPosition",
      "objectFit",
      "objectPosition",
    ],
    scales: ["color"],
  },
  {
    id: "effects",
    tier: "skin",
    props: [
      "boxShadow",
      "backdropFilter",
      "WebkitBackdropFilter",
      "filter",
      "mixBlendMode",
      "maskImage",
      "maskSize",
      "maskRepeat",
      "maskPosition",
      "opacity",
      "clipPath",
      "isolation",
    ],
    scales: ["shadow", "opacity", "color"],
  },
  {
    id: "transforms",
    tier: "skin",
    props: ["transform", "transformOrigin", "rotate", "scale", "translate", "perspective", "willChange"],
    scales: ["spacing"],
  },
  {
    id: "transitions",
    tier: "skin",
    props: [
      "transition",
      "transitionProperty",
      "transitionDuration",
      "transitionTimingFunction",
      "transitionDelay",
      "transitionBehavior",
    ],
    scales: ["motion"],
  },
  {
    id: "animation",
    tier: "skin",
    props: [
      "animation",
      "animationName",
      "animationDuration",
      "animationTimingFunction",
      "animationDelay",
      "animationIterationCount",
      "animationDirection",
      "animationFillMode",
      "animationPlayState",
    ],
    scales: ["motion"],
  },
  {
    id: "interactivity",
    tier: "skin",
    props: [
      "cursor",
      "pointerEvents",
      "userSelect",
      "touchAction",
      "resize",
      "appearance",
      "MozAppearance",
      "WebkitAppearance",
      "WebkitTapHighlightColor",
    ],
  },
  { id: "other", tier: "skin", props: ["content", "tableLayout"] },
];

/** The tier of every catalogued property, derived from the families. */
export const PROP_TIERS: ReadonlyMap<string, PropTier> = new Map(
  FAMILIES.flatMap((family) => family.props.map((prop) => [prop, family.tier] as const)),
);

/** The tier a typed-call property paints at, or undefined outside the catalog. */
export function tierOfProp(prop: string): PropTier | undefined {
  return PROP_TIERS.get(prop);
}



/**
 * The properties whose values the theme owns: every property of the
 * token-value families (spacing, typography, color, borders, radius,
 * backgrounds, effects), minus runtime geometry (inset positioning is
 * state, legal inline anywhere) and keyword-valued members (font style,
 * opacity, filters, background composition) whose values are not tokens.
 * Diagnostics imports this set for the handwritten-token lint; the
 * catalog is the only place the classification lives.
 */
const THEME_VALUE_FAMILIES: ReadonlySet<string> = new Set([
  "spacing",
  "typography",
  "color",
  "borders",
  "radius",
  "backgrounds",
  "effects",
]);
const NOT_THEME_VALUE: ReadonlySet<string> = new Set([
  "fontStyle",
  "opacity",
  "filter",
  "backdropFilter",
  "backgroundImage",
  "backgroundPosition",
  "backgroundRepeat",
  "backgroundSize",
  "backgroundAttachment",
  "backgroundClip",
  "backgroundOrigin",
]);
const GEOMETRY_PROP = /^(?:top|right|bottom|left|inset)/;
const kebab = (prop: string): string =>
  prop.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);

/** Kebab-case names of the theme-owned properties, plus CSS-text shorthands. */
export const THEME_STYLE_PROPERTIES: ReadonlySet<string> = new Set([
  ...FAMILIES.filter((family) => THEME_VALUE_FAMILIES.has(family.id)).flatMap(
    (family) =>
      family.props
        .map((prop) => kebab(prop))
        .filter(
          (name, index) =>
            !NOT_THEME_VALUE.has(family.props[index]!) && !GEOMETRY_PROP.test(name),
        ),
  ),
  "background",
  "border",
  "border-width",
  "border-style",
  "font",
]);

/** Every `{token}` path a definition spends, walking decls uniformly. */
function tokenRefsOf(value: unknown, out: Set<string>): void {
  if (Array.isArray(value)) {
    for (const item of value) tokenRefsOf(item, out);
    return;
  }
  if (typeof value !== "object" || value === null) return;
  const record = value as Record<string, unknown>;
  if (typeof record.token === "string") {
    out.add(record.token);
    return;
  }
  for (const item of Object.values(record)) tokenRefsOf(item, out);
}

/** The default theme's resolved leaves by dotted path, read once. */
let minimalByPath: Map<string, { type: string; value: string }> | undefined;
function defaultLeaves(): Map<string, { type: string; value: string }> {
  if (minimalByPath === undefined) {
    minimalByPath = new Map();
    const parsed = parseTokens(designLanguages.minimal);
    if (parsed.ok) {
      for (
        const leaf of Object.values(indexTree(resolveAliases(parsed.tree).tree).leaves)
      ) {
        if (leaf.value === undefined || leaf.value === null) continue;
        minimalByPath.set(leaf.path.join("."), {
          type: String(leaf.type),
          value: String(leaf.value),
        });
      }
    }
  }
  return minimalByPath;
}

/** Every declared `axis: value` selection, unioned across slots. */
export function variantSelections(def: Primitive | SlotPrimitiveDef): string[] {
  const defs: Primitive[] = "slots" in def
    ? Object.values(def.slots as Record<string, Primitive>)
    : [def];
  const out = new Set<string>();
  for (const single of defs) {
    for (const [axis, values] of Object.entries(single.variants ?? {})) {
      for (const value of Object.keys(values)) out.add(`${axis}: ${value}`);
    }
  }
  return [...out].sort();
}

/** A definition's reads and component tokens, from its token refs. */
function summarizePrimitive(
  name: string,
  def: Primitive | SlotPrimitiveDef,
): Pick<RecipePrimitiveSummary, "reads" | "component"> {
  const refs = new Set<string>();
  tokenRefsOf(def as unknown, refs);
  const leaves = defaultLeaves();
  const reads = [...new Set([...refs].map((ref) => cssVarName(ref.split("."))))].sort();
  const component = [...refs]
    .filter((ref) => ref.startsWith(`${name}.`))
    .map((ref) => {
      const leaf = leaves.get(ref);
      return leaf === undefined ? undefined : { path: ref, ...leaf };
    })
    .filter((entry) => entry !== undefined)
    .sort((a, b) => (a.path < b.path ? -1 : 1));
  return { reads, component };
}

const BOX_PROPS = [
  "display",
  "direction",
  "gap",
  "align",
  "justify",
  "padding",
  "width",
  "maxWidth",
  "marginInline",
  "textAlign",
  "flex",
  "minWidth",
  "columns",
  "rows",
  "wrap",
];

const PATTERNS: RecipePatternSummary[] = [
  { name: "Box", props: [...BOX_PROPS] },
  { name: "Stack", props: [...BOX_PROPS] },
  { name: "Row", props: BOX_PROPS.filter((p) => p !== "direction") },
  { name: "Grid", props: [...BOX_PROPS] },
];

export function describeRecipeCatalog(
  themeDocuments: Record<string, unknown>,
): RecipeCatalog {
  const breakpoints: Record<string, string> = {};
  for (const doc of Object.values(themeDocuments)) {
    for (const [key, value] of Object.entries(loadTheme(doc).breakpoints())) {
      breakpoints[key] ??= value;
    }
  }
  return {
    families: FAMILIES,
    primitives: primitiveDefinitions().map(({ name, def }) => {
      const summary = summarizePrimitive(name, def);
      const variants = variantSelections(def);
      if ("slots" in def) {
        const slots = def.slots as Record<string, Primitive>;
        return {
          name,
          variants,
          slots: Object.keys(slots),
          ...summary,
        };
      }
      return { name, variants, ...summary };
    }),
    states: [...Object.keys(STATE_PSEUDO), ...Object.keys(GROUP_STATE_PREFIX)] as StateKey[],
    breakpoints,
    keyframes: [...KEYFRAME_NAMES],
    patterns: PATTERNS,
  };
}
