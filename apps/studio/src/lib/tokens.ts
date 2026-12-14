import {
  aliasTarget,
  cssVarName,
  indexTree,
  MODES,
  ownedStyleFields,
  ownedStyleNames,
  valuesInMode,
} from "@spinjs/theme";
import type { TokenTree } from "@spinjs/theme";
import { measure, scaleValue } from "./scale.ts";
import { ROUTES } from "./routes.ts";

export interface TokenRow {
  path: string;
  variable: string;
  value: string;
  /** The theme's declared type for this token, e.g. `color`, `dimension`. */
  type: string;
}

/** Types whose value is several parts, edited part by part — not one text field. */
export const COMPOSITE_TYPES = [
  "border",
  "transition",
  "gradient",
] as const;

/** A type whose value is more than one thing. */
export type CompositeType = (typeof COMPOSITE_TYPES)[number];

/** True when a declared type is one of the composites. */
export function isCompositeType(type: string): type is CompositeType {
  return (COMPOSITE_TYPES as readonly string[]).includes(type);
}

/** One stop of a gradient: a colour and where it sits. */
export interface GradientStop {
  readonly color: string;
  readonly position: string;
}

/** A composite's parts, as the theme spells them. */
export type Composite =
  | {
    readonly type: "border";
    readonly width: string;
    readonly style: string;
    readonly color: string;
  }
  | {
    readonly type: "transition";
    /** The property that moves, when the theme named one. */
    readonly property: string;
    readonly duration: string;
    readonly easing: string;
    /** The delay, when the theme wrote one. */
    readonly delay: string;
  }
  | {
    readonly type: "gradient";
    readonly direction: string;
    readonly stops: readonly GradientStop[];
  };

/** The line styles a border may be drawn in. */
export const STROKE_STYLES = [
  "solid",
  "dashed",
  "dotted",
  "double",
  "groove",
  "ridge",
  "inset",
  "outset",
  "none",
] as const;

/**
 * Split on separator characters at paren depth 0, so a function part like
 * `cubic-bezier(0.4, 0, 0.2, 1)` is never cut at its inner spaces/commas.
 * Always returns at least one (possibly empty) segment.
 */
function splitTopLevel(
  value: string,
  isSeparator: (ch: string) => boolean,
): string[] {
  const out: string[] = [];
  let depth = 0;
  let current = "";
  for (const ch of value) {
    if (ch === "(") depth += 1;
    if (ch === ")") depth -= 1;
    if (depth === 0 && isSeparator(ch)) {
      out.push(current);
      current = "";
      continue;
    }
    current += ch;
  }
  out.push(current);
  return out;
}

/** A value's parts, split on top-level whitespace. */
function parts(value: string): string[] {
  return splitTopLevel(value, (ch) => /\s/.test(ch)).filter((part) =>
    part !== ""
  );
}

/** A length: a number with a unit, or a bare zero. */
function isLength(token: string): boolean {
  return /^-?\d*\.?\d+(px|rem|em|%|vh|vw|ch|ex|pt|pc|cm|mm|in|q)?$/.test(
    token,
  ) && token !== "";
}

/** A time: a number with a time unit. */
function isTime(token: string): boolean {
  return /^-?\d*\.?\d+(ms|s)$/.test(token);
}

/** A timing function: a keyword, or a function. */
const EASING_KEYWORDS: Record<string, true> = {
  linear: true,
  ease: true,
  "ease-in": true,
  "ease-out": true,
  "ease-in-out": true,
  "step-start": true,
  "step-end": true,
};
function isEasing(token: string): boolean {
  return EASING_KEYWORDS[token] === true || token.includes("(");
}

/** A border's parts: CSS `border` shorthand — width, style, colour, in that order. */
function parseBorder(value: string): Composite {
  const tokens = parts(value);
  const width = tokens[0] ?? "";
  const style = tokens[1] !== undefined &&
      (STROKE_STYLES as readonly string[]).includes(tokens[1])
    ? tokens[1]
    : "";
  const color = (style === "" ? tokens.slice(1) : tokens.slice(2)).join(" ");
  return { type: "border", width, style, color };
}

/** A transition's parts: CSS `transition` shorthand — property, duration, easing, delay. */
function parseTransition(value: string): Composite {
  const tokens = parts(value);
  let property = "";
  let duration = "";
  let easing = "";
  let delay = "";
  for (const token of tokens) {
    if (duration === "" && isTime(token)) {
      duration = token;
      continue;
    }
    if (delay === "" && isTime(token)) {
      delay = token;
      continue;
    }
    if (easing === "" && isEasing(token)) {
      easing = token;
      continue;
    }
    property = property === "" ? token : `${property} ${token}`;
  }
  return { type: "transition", property, duration, easing, delay };
}

/** One stop: a colour, and where it sits. */
function parseStop(value: string): GradientStop {
  const tokens = parts(value);
  const last = tokens[tokens.length - 1];
  if (tokens.length > 1 && last !== undefined && isLength(last)) {
    return { color: tokens.slice(0, -1).join(" "), position: last };
  }
  return { color: value.trim(), position: "" };
}

/** A gradient's parts: first argument is the direction, the rest are stops. */
function parseGradient(value: string): Composite {
  const open = value.indexOf("(");
  const close = value.lastIndexOf(")");
  if (open === -1 || close === -1) {
    return { type: "gradient", direction: "", stops: [] };
  }
  const args = splitTopLevel(value.slice(open + 1, close), (ch) => ch === ",")
    .map((arg) => arg.trim());
  return {
    type: "gradient",
    direction: args[0] ?? "",
    stops: args.slice(1).map(parseStop),
  };
}

/** A composite's parts, read out of the theme's value; unknown types read as nothing. */
export function parseComposite(
  type: string,
  value: string,
): Composite | undefined {
  switch (type) {
    case "border":
      return parseBorder(value);
    case "transition":
      return parseTransition(value);
    case "gradient":
      return parseGradient(value);
    default:
      return undefined;
  }
}

/** A composite's parts, written back in the shape they were read in. */
export function formatComposite(composite: Composite): string {
  switch (composite.type) {
    case "border":
      return [composite.width, composite.style, composite.color]
        .filter((part) => part !== "")
        .join(" ");
    case "transition":
      return [
        composite.property,
        composite.duration,
        composite.easing,
        composite.delay,
      ]
        .filter((part) => part !== "")
        .join(" ");
    case "gradient": {
      const stops = composite.stops.map((stop) =>
        stop.position === "" ? stop.color : `${stop.color} ${stop.position}`
      );
      return `linear-gradient(${
        [composite.direction, ...stops].filter((part) => part !== "").join(", ")
      })`;
    }
  }
}

/**
 * One step of a theme's ladder.
 */
export interface LadderStep {
  /** The token's path, e.g. `font.size.3xl`. */
  readonly path: string;
  /** The step's own name, e.g. `3xl`. */
  readonly name: string;
  /** The value the theme holds for it, in the mode being shown. */
  readonly value: string;
}

/** Steps one level under `group`, valued in `mode`. */
function stepsUnder(
  tree: TokenTree,
  mode: string,
  group: string,
): readonly LadderStep[] {
  const prefix = group.split(".");
  const effective = valuesInMode(tree, mode);
  const out: LadderStep[] = [];
  for (const leaf of Object.values(indexTree(tree).leaves)) {
    if (leaf.path.length !== prefix.length + 1) continue;
    if (!prefix.every((segment, i) => leaf.path[i] === segment)) continue;
    const value = effective.get(leaf.path.join("."));
    if (value === undefined) continue;
    out.push({
      path: leaf.path.join("."),
      name: leaf.path[leaf.path.length - 1] ?? "",
      value: typeof value === "string" ? value : String(value),
    });
  }
  return out;
}

/** The theme's ladders the composite editors offer for each part. */
export interface CompositeLadders {
  readonly widths: readonly LadderStep[];
  readonly durations: readonly LadderStep[];
  readonly easings: readonly LadderStep[];
  /** The palette's roles. */
  readonly colors: readonly LadderStep[];
}

/** The widest border step name is `width`; stepped widths are `width-N`. */
const BORDER_WIDTH_STEP = "width";
function isBorderWidthStep(name: string): boolean {
  return name === BORDER_WIDTH_STEP || name.startsWith(`${BORDER_WIDTH_STEP}-`);
}

export function compositeLadders(
  tree: TokenTree,
  mode: string,
): CompositeLadders {
  return {
    widths: stepsUnder(tree, mode, "border").filter((step) =>
      isBorderWidthStep(step.name)
    ),
    durations: stepsUnder(tree, mode, "motion.duration"),
    easings: stepsUnder(tree, mode, "motion.easing"),
    colors: stepsUnder(tree, mode, "color"),
  };
}

function formatValue(value: unknown): string {
  if (typeof value === "string" || typeof value === "number") {
    return String(value);
  }
  return JSON.stringify(value);
}

/** Px per rem at the root font size. */
const ROOT_PX = 16;

/** A length in px; undefined for a value that is not a px/rem/em length. */
export function toPx(value: string): number | undefined {
  if (value.trim() === "0") return 0;
  const m = measure(value);
  if (m === undefined || m.kind !== "length") return undefined;
  if (m.unit === "px") return m.n;
  if (m.unit === "rem" || m.unit === "em") return m.n * ROOT_PX;
  return undefined;
}

/**
 * One ramp scaled by one factor. Unscalable or unchanged steps are no edit;
 * a non-positive factor throws.
 */
export function scaleRampEdits(
  steps: readonly { path: string; value: string }[],
  factor: number,
): StyleEdit[] {
  if (!Number.isFinite(factor) || factor <= 0) {
    throw new Error(`a ramp scales by a positive factor, got ${factor}`);
  }
  const out: StyleEdit[] = [];
  for (const step of steps) {
    const next = scaleValue(step.value, factor);
    if (next === undefined || next === step.value) continue;
    out.push({ path: step.path.split("."), value: next });
  }
  return out;
}

/** `border.width` is the bare hairline utility; `border.width-N` is `border-N`. */
export function borderUtilityOf(path: string | { path: string }): string {
  const p = typeof path === "string" ? path : path.path;
  const leaf = p.split(".").pop() ?? "";
  const step = leaf.startsWith(`${BORDER_WIDTH_STEP}-`)
    ? leaf.slice(BORDER_WIDTH_STEP.length + 1)
    : leaf;
  return leaf === BORDER_WIDTH_STEP ? "border" : `border-${step}`;
}

export function groupTokens(
  tree: TokenTree,
  prefixes: string[][],
  mode: string = MODES[0] as string,
): TokenRow[] {
  if (prefixes.length === 0) return [];
  const index = indexTree(tree);
  const effective = valuesInMode(tree, mode);
  return Object.values(index.leaves)
    .filter((leaf) =>
      prefixes.some((prefix) =>
        prefix.every((segment, i) => leaf.path[i] === segment)
      )
    )
    .map((leaf) => {
      const path = leaf.path.join(".");
      return {
        path,
        variable: cssVarName(leaf.path),
        value: formatValue(effective.get(path) ?? leaf.value),
        type: (leaf.type as string | undefined) ?? "",
      };
    });
}

/** Every custom property the theme declares, keyed by the variable it emits. */
export function tokenPathsByVar(
  tree: TokenTree,
): ReadonlyMap<string, string> {
  const out = new Map<string, string>();
  for (const leaf of Object.values(indexTree(tree).leaves)) {
    out.set(cssVarName(leaf.path), leaf.path.join("."));
  }
  return out;
}

/** The row for one exact leaf path in `mode`; a group path reads as nothing. */
export function tokenRowAt(
  tree: TokenTree,
  path: string,
  mode: string,
): TokenRow | undefined {
  return groupTokens(tree, [path.split(".")], mode).find((row) =>
    row.path === path
  );
}

/** Which editor route owns a token path; unowned paths answer the home route. */
export function editorRouteFor(path: string): string {
  const segments = path.split(".");
  const owned = ROUTES.find((route) =>
    "owns" in route &&
    route.owns.some((prefix) =>
      prefix.every((segment, i) => segments[i] === segment)
    )
  );
  return owned?.path ?? ROUTES[0].path;
}

/** One named style; owned styles first, in contract order, then document order. */
export interface StyleGroup {
  /** The style's name, as `type-<name>` spends it. */
  readonly name: string;
  /** True for an owned name the contract requires the theme to keep. */
  readonly owned: boolean;
  /** The tuple leaves the document holds, by field. */
  readonly fields: readonly TokenRow[];
}

/** The `font.style` group of a parsed document, when it is an object. */
function fontStyleOf(doc: Record<string, unknown>): Record<string, unknown> | undefined {
  const font = doc["font"];
  if (typeof font !== "object" || font === null) return undefined;
  const style = (font as Record<string, unknown>)["style"];
  return typeof style === "object" && style !== null
    ? style as Record<string, unknown>
    : undefined;
}

/** The style names the document holds under `font.style`, in order. */
export function declaredStyles(text: string): readonly string[] {
  let doc: Record<string, unknown>;
  try {
    doc = JSON.parse(text) as Record<string, unknown>;
  } catch {
    return [];
  }
  const style = fontStyleOf(doc);
  if (style === undefined) return [];
  return Object.keys(style).filter((key) => !key.startsWith("$"));
}

/** The styles a document holds, owned first. Membership is the document's, not the tree's. */
export function styleGroups(tree: TokenTree): StyleGroup[] {
  const owned = new Set(ownedStyleNames());
  const names = new Set<string>();
  for (const leaf of Object.values(indexTree(tree).leaves)) {
    if (leaf.path[0] === "font" && leaf.path[1] === "style") {
      const name = leaf.path[2];
      if (name !== undefined) names.add(name);
    }
  }
  const byName = new Map<string, TokenRow[]>();
  for (const row of groupTokens(tree, [["font", "style"]])) {
    const name = row.path.split(".")[2];
    if (name === undefined) continue;
    const held = byName.get(name);
    if (held === undefined) byName.set(name, [row]);
    else held.push(row);
  }
  const ordered = [
    ...ownedStyleNames().filter((name) =>
      names.has(name as string)
    ),
    ...[...names].filter((name) => !owned.has(name)),
  ];
  return ordered.map((name) => ({
    name,
    owned: owned.has(name),
    fields: byName.get(name) ?? [],
  }));
}

/** Why a style may not be trimmed, when it may not be. */
export function trimRefusal(text: string, name: string): string | undefined {
  if (ownedStyleNames().includes(name)) {
    return `“${name}” is an owned style every theme keeps — re-point the elements that read it, or restyle its tuple, but the name stays.`;
  }
  if (!declaredStyles(text).includes(name)) {
    return `“${name}” is not a style this theme declares.`;
  }
  return undefined;
}

/** Trim a custom style from the document, whole. */
export function trimStyle(text: string, name: string): string {
  const doc = JSON.parse(text) as Record<string, unknown>;
  const style = fontStyleOf(doc);
  if (style !== undefined) delete style[name];
  return JSON.stringify(doc, null, 2);
}

/** The DTCG type one tuple field carries. */
function tupleFieldType(field: string): string {
  if (field === "family") return "fontFamily";
  if (field === "weight") return "fontWeight";
  return "dimension";
}

/** A document with a custom style added, scaffolded from the body voice. */
export function styleEdits(text: string, name: string): string {
  if (name.trim().length === 0) {
    throw new Error("a style needs a name before it can be added");
  }
  if (declaredStyles(text).includes(name)) {
    throw new Error(`“${name}” is already a style this theme declares`);
  }
  const doc = JSON.parse(text) as Record<string, unknown>;
  const style = fontStyleOf(doc);
  const body = style?.["body"] as Record<string, unknown> | undefined;
  const added: Record<string, unknown> = {
    $description: `The ${name} voice.`,
  };
  for (const field of ownedStyleFields()) {
    const leaf = body?.[field] as Record<string, unknown> | undefined;
    const value = leaf?.["$value"];
    added[field] = {
      $type: tupleFieldType(field),
      $value: typeof value === "string" || typeof value === "number"
        ? value
        : field === "weight"
        ? "400"
        : field === "family"
        ? "system-ui, sans-serif"
        : "1rem",
    };
  }
  if (style === undefined) {
    throw new Error("this theme declares no font.style group to add to");
  }
  style[name] = added;
  return JSON.stringify(doc, null, 2);
}

/** The style `element.<element>.type` aliases; absent or non-`font.style` reads as nothing. */
export function attachedStyle(
  tree: TokenTree,
  element: string,
): string | undefined {
  return typeTarget(tree, `element.${element}.type`);
}

/** The style one `.type` group aliases (its `family` leaf carries the target). */
export function typeTarget(tree: TokenTree, path: string): string | undefined {
  const leaf = indexTree(tree).leaves[`${path}.family`];
  if (leaf === undefined) return undefined;
  const target = aliasTarget(leaf.value);
  if (target === null) return undefined;
  const prefix = "font.style.";
  const suffix = ".family";
  if (!target.startsWith(prefix) || !target.endsWith(suffix)) return undefined;
  const name = target.slice(prefix.length, -suffix.length);
  if (name.length === 0 || name.includes(".")) return undefined;
  return name;
}

/** Element names carrying a `.type` tuple (`family` leaf is the witness), in tree order. */
export function elementTargets(tree: TokenTree): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  for (const leaf of Object.values(indexTree(tree).leaves)) {
    const path = leaf.path;
    if (
      path.length !== 4 || path[0] !== "element" || path[2] !== "type" ||
      path[3] !== "family"
    ) continue;
    const element = path[1] as string;
    if (seen.has(element)) continue;
    seen.add(element);
    out.push(element);
  }
  return out;
}

/** Dotted `.type` group paths outside `element`/`font.style`, in tree order. */
export function referenceTargets(tree: TokenTree): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  for (const leaf of Object.values(indexTree(tree).leaves)) {
    const path = leaf.path;
    const last = path[path.length - 1];
    const second = path[path.length - 2];
    if (last !== "family" || second !== "type") continue;
    if (path[0] === "element" || path[0] === "font") continue;
    const group = path.slice(0, -1).join(".");
    if (seen.has(group)) continue;
    seen.add(group);
    out.push(group);
  }
  return out;
}

/** One leaf edit, as the document spells it: a DTCG path and the value. */
export interface StyleEdit {
  readonly path: readonly string[];
  readonly value: string;
}
