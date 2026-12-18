export const RESERVED_KEYS = [
  {
    name: "$extends",
    badge: "design language",
    description:
      'Names the design language this document extends, such as "minimal". Tokens the document does not state are inherited.',
  },
  {
    name: "modes",
    badge: "string[]",
    description:
      'Mode names the theme serves, such as ["light", "dark"]. A served mode without overrides uses the base values.',
  },
  {
    name: "$value",
    badge: "required on token leaves",
    description:
      "Base token value: a literal, composite object, or an alias such as {color.primary}.",
  },
  {
    name: "$type",
    badge: "inherited or on leaf",
    description:
      "One of the supported token types listed below. Declared on a parent group or on an individual leaf.",
  },
  {
    name: "$modes",
    badge: "{ light?, dark? }",
    description:
      "Per-mode overrides for color, shadow and focus tokens. Each key is a mode name; the value follows the token's shape.",
  },
  {
    name: "$description",
    badge: "optional",
    description: "Human-readable note on the document, a group or a token leaf.",
  },
  {
    name: "$extensions",
    badge: "optional metadata",
    description:
      "Tooling metadata; for example, $extensions.spin.fonts declares web fonts for the build.",
  },
  {
    name: "$deprecated",
    badge: "boolean | string",
    description:
      "Marks a token as deprecated while keeping its CSS variable emitted for existing styles.",
  },
] as const;

export const TYPE_DESCRIPTIONS: Readonly<Record<string, string>> = {
  color: "Color value: hex, rgb()/hsl()/oklch(), or a CSS named color.",
  dimension: "Length with a px or rem unit (0 may be unitless).",
  fontFamily: "Font family name or an ordered fallback array of family names.",
  fontWeight: "Numeric weight (100–900) or weight keyword.",
  duration: "Time value with an ms or s unit (for example 150ms).",
  cubicBezier: "Four-number [x1, y1, x2, y2] array or a CSS easing string.",
  number: "Unitless number (line height, opacity, z-index).",
  boolean: "Boolean flag emitted to CSS as 1 or 0.",
  strokeStyle: "Stroke style keyword such as solid, dashed or dotted.",
  border: "Composite border value (structured object or CSS border shorthand).",
  transition: "Structured transition object.",
  shadow: "Shadow value (structured layers or a CSS box-shadow string).",
  gradient: "Linear or radial gradient definition.",
  typography: "Composite typography tuple or an alias to a named type style.",
  textTransform: "CSS text-transform keyword (none, uppercase, lowercase, capitalize).",
  calc: "Calculated value derived from other theme tokens.",
};

export const GROUP_DESCRIPTIONS: Readonly<Record<string, string>> = {
  color:
    "Surfaces, inks, primary/secondary/accent actions, semantic status pairs and borders, plus raw palette ramps.",
  font: "Font families, named text styles and the sizes, weights, letter spacing and line heights they use.",
  focus: "Keyboard focus ring width and offset.",
  spacing: "Spatial scale consumed by padding, margin, gap, sizing and inset utilities.",
  radius: "Corner radius steps and role-specific radii.",
  shadow: "Elevation shadow roles for controls and surfaces.",
  surface: "Backdrop blur radius for translucent surfaces and overlays.",
  border: "Stroke widths and composite border tokens.",
  opacity: "Named opacity steps for disabled controls, overlays and decorative layers.",
  motion: "Transition durations and easing curves.",
  breakpoint: "Viewport widths where responsive rules change.",
  "z-index": "Stacking layers for dropdowns, modals, toasts and other overlays.",
  icon: "Icon size steps consumed by icon utilities.",
  avatar: "Avatar edge-size steps.",
  button: "Button hover-lift and active displacement tokens.",
  checkbox: "Checkbox depth, checked edge color and shadow.",
  switch: "Switch geometry, checked edge color and shadow.",
  card: "Card padding and default width.",
  scrollbar: "Scrollbar thickness and thumb color.",
  badge: "Badge edge thickness.",
  height: "Minimum control heights calculated from type, padding and border.",
  element: "Typography roles for document elements: which named type style each element reads.",
  link: "Link underline thickness and offset.",
};

export interface RoleFamily {
  readonly id: string;
  readonly title: string;
  readonly match: (path: string) => boolean;
}

export const ROLE_FAMILIES: readonly RoleFamily[] = [
  {
    id: "roles-surfaces-inks",
    title: "Surfaces & Inks",
    match: (path) =>
      path === "color.text" ||
      path === "color.text-muted" ||
      path === "color.surface" ||
      path === "color.surface-raised" ||
      path === "color.link",
  },
  {
    id: "roles-actions",
    title: "Primary, Secondary & Accent",
    match: (path) =>
      path === "color.primary" ||
      path === "color.on-primary" ||
      path === "color.secondary" ||
      path === "color.on-secondary" ||
      path === "color.accent" ||
      path === "color.on-accent",
  },
  {
    id: "roles-semantic",
    title: "Semantic Status",
    match: (path) =>
      path.startsWith("color.semantic.") || path.startsWith("color.on-semantic-"),
  },
  {
    id: "roles-states-borders",
    title: "Interactive States & Borders",
    match: (path) =>
      path === "color.border" ||
      path === "color.border-control" ||
      path === "color.selected" ||
      path === "color.on-selected" ||
      path === "color.disabled" ||
      path === "color.on-disabled" ||
      path === "color.focus-ring",
  },
  {
    id: "roles-typography-focus",
    title: "Typography & Focus Geometry",
    match: (path) =>
      path === "font.family.sans" ||
      path === "focus.width" ||
      path === "focus.offset",
  },
];
