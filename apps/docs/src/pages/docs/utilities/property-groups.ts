import { describeRecipeCatalog, FAMILIES } from "@spinjs/spinnaret/catalog";
import { propsFor, RECIPE_SECTIONS } from "@spinjs/spinnaret/organization";

export type InlinePart =
  | string
  | { readonly code: string }
  | { readonly href: string; readonly label: string };

export interface PropertyGroup {
  readonly id: string;
  readonly title: string;
  readonly blurb: readonly InlinePart[];
  readonly properties: readonly string[];
}

export interface StyleControl {
  readonly name: string;
  readonly description: readonly InlinePart[];
  readonly example: string;
  readonly keywords: readonly string[];
}

export function inlineMarkdown(parts: readonly InlinePart[]): string {
  return parts
    .map((part) =>
      typeof part === "string"
        ? part
        : "code" in part
          ? `\`${part.code}\``
          : `[${part.label}](${part.href})`
    )
    .join("");
}

export function normalizeCatalogQuery(query: string): string {
  return query.trim().toLowerCase().replace(/[\s_-]+/g, "");
}

export function plainInline(parts: readonly InlinePart[]): string {
  return parts
    .map((part) => typeof part === "string" ? part : "code" in part ? part.code : part.label)
    .join("");
}

const EDITORIAL: Readonly<
  Record<string, { readonly title: string; readonly blurb: readonly InlinePart[] }>
> = {
  colors: {
    title: "Color, backgrounds & media",
    blurb: [
      "Text and icon color, fills, strokes, background paint, image fitting and rendering. Color values read ",
      { code: "color.*" },
      " tokens; gradients accept ",
      { code: "linearGradient()" },
      " and ",
      { code: "radialGradient()" },
      ".",
    ],
  },
  layout: {
    title: "Layout",
    blurb: ["Display, position, inset, overflow, stacking, flex and grid containers."],
  },
  sizing: {
    title: "Sizing",
    blurb: [
      "Width, height, min and max bounds, logical sizes and aspect ratio. Use spacing tokens, helpers such as ",
      { code: "rem()" },
      " and ",
      { code: "pct()" },
      ", or keywords such as ",
      { code: '"full"' },
      ".",
    ],
  },
  spacing: {
    title: "Spacing",
    blurb: [
      "Padding, margin, scroll margins, border spacing and scrollbar width. Most length values use ",
      { code: "spacing.*" },
      " tokens, so a density facet updates them together.",
    ],
  },
  typography: {
    title: "Typography",
    blurb: [
      "Font properties, alignment, decoration, wrapping and list styles. Use ",
      { code: "textStyle" },
      " for a complete named role; set individual properties here to override one aspect.",
    ],
  },
  borders: {
    title: "Borders, outlines & radius",
    blurb: [
      "Stroke width, style and color, outlines, and corner radii. Values read ",
      { code: "border.*" },
      ", ",
      { code: "color.*" },
      " and ",
      { code: "radius.*" },
      " tokens.",
    ],
  },
  effects: {
    title: "Effects & interaction",
    blurb: [
      "Shadows, opacity, filters, masks and clipping, plus cursor, pointer, selection, appearance, generated content and table layout. Shadow values read ",
      { code: "shadow.*" },
      " tokens.",
    ],
  },
  motion: {
    title: "Motion",
    blurb: [
      "Transforms, transitions and keyframe animations. Durations and easings read ",
      { code: "motion.duration.*" },
      " and ",
      { code: "motion.easing.*" },
      " tokens.",
    ],
  },
};

export const propertyGroups: readonly PropertyGroup[] = RECIPE_SECTIONS.map((section) => {
  const editorial = EDITORIAL[section.id];
  return {
    id: section.id,
    title: editorial?.title ?? section.title,
    blurb: editorial?.blurb ?? [section.blurb],
    properties: [...propsFor(section, FAMILIES), ...(section.controls ?? [])],
  };
});

export const PROPERTY_NOTES: Readonly<Record<string, readonly InlinePart[]>> = {
  content: [
    "Only valid inside a pseudo-element state: ",
    { code: "before" },
    ", ",
    { code: "after" },
    ", ",
    { code: "marker" },
    " or ",
    { code: "selection" },
    ".",
  ],
};

export const STATE_KEYS: readonly string[] = [...describeRecipeCatalog({}).states].sort();

export const CATALOG_INTRO: readonly InlinePart[] = [
  "Most keys are CSS properties written in camelCase. For a design decision, pass a theme token — such as ",
  { code: "padding: tokens.spacing[4]" },
  " or ",
  { code: "backgroundColor: tokens.color.surface_raised" },
  " — rather than a literal. Use keywords or helpers such as ",
  { code: "rem()" },
  " for other values. ",
  { href: "/docs/utilities/overview", label: "Styling with ui()" },
  " explains the styling model; ",
  { href: "/docs/theme/reference", label: "Token Reference" },
  " lists token names.",
];

export const STYLE_CONTROLS_INTRO: readonly InlinePart[] = [
  "Two keys shape a call rather than setting one CSS property.",
];

export const STYLE_CONTROLS: readonly StyleControl[] = [
  {
    name: "textStyle",
    description: [
      "Named type style from your design system. Sets font family, size, weight, letter spacing and line height together; accepts a style name or a responsive map. See ",
      { href: "/docs/theme/reference#styles", label: "Named type styles" },
      ".",
    ],
    example: 'textStyle: "body"',
    keywords: ["font", "type", "typography", "style", "named style", "text style", "control"],
  },
  {
    name: "states",
    description: [
      "Nested declarations for interaction and element states. Each state accepts any style property or ",
      { code: "textStyle" },
      ". See ",
      { href: "/docs/utilities/overview#conditions", label: "Choosing conditions" },
      ".",
    ],
    example: "states: { hover: { color: tokens.color.primary } }",
    keywords: ["state", "condition", "interaction", "pseudo", "control", ...STATE_KEYS],
  },
];

export const RESPONSIVE_NOTE: readonly InlinePart[] = [
  "Any style property or ",
  { code: "textStyle" },
  " also accepts a responsive map. ",
  { code: "base" },
  " applies at every width; a breakpoint key such as ",
  { code: "md" },
  " adds a rule from that breakpoint, and ",
  { code: "max-md" },
  " applies below it. Prefix keys with ",
  { code: "@" },
  " (",
  { code: "@md" },
  " or ",
  { code: "@sidebar.lg" },
  ") to query a container instead of the viewport. See ",
  { href: "/docs/utilities/layout", label: "Layout" },
  ".",
];

export const PRIMITIVE_ONLY_NOTE: readonly InlinePart[] = [
  "Three related keys — ",
  { code: "nest" },
  ", ",
  { code: "vars" },
  " and ",
  { code: "at" },
  " — belong in primitive definitions, not ",
  { code: "ui()" },
  " calls. See ",
  { href: "/docs/primitives/using", label: "Using primitives" },
  ".",
];
