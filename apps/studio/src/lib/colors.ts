/**
 * The colours page's reading of a theme: families, roles, and each role's
 * worth per mode. Roles and docs come from the theme contract
 * (`BASE_ROLES`); hex comes from `toHex`, whatever spelling the value uses.
 */

import {
  aliasTarget,
  BASE_ROLES,
  contrastRatio,
  indexTree,
  toHex,
  valuesInMode,
} from "@spinjs/theme";
import type { TokenLeaf, TokenTree } from "@spinjs/theme";
import { tokenValue } from "./overview.ts";

/** The three families a theme's colours fall into. */
export type Family = "brand" | "neutral" | "status";

/** The families, in the order the page shows them. */
export const FAMILIES: readonly Family[] = ["brand", "neutral", "status"];

/** What each family is called on the page. */
export const FAMILY_TITLES: Readonly<Record<Family, string>> = {
  brand: "Brand",
  neutral: "Neutral",
  status: "Status",
};

/** The contract's own words for a role, keyed by the path it declares. */
const DOCS = new Map(BASE_ROLES.map((role) => [role.path, role.doc]));

/** Fills a theme picks; their inks travel with them into the brand family. */
const PICKS = ["primary", "secondary", "accent", "link"] as const;
const BRAND_INKS = ["on-primary", "on-secondary", "on-accent"] as const;

/** Fallback inks when a paint has no declared on-colour. */
const FALLBACK_WHITE = "#ffffff";
const FALLBACK_TEXT = "#111111";

/** The order each family reads in: what a palette is read by. */
const ORDER: Readonly<Record<Family, readonly string[]>> = {
  brand: [...PICKS, ...BRAND_INKS],
  neutral: [
    "surface",
    "surface-raised",
    "surface-sunken",
    "field",
    "border",
    "border-strong",
    "text",
    "text-muted",
    "focus-ring",
    "disabled",
    "on-disabled",
  ],
  status: [
    "semantic.success",
    "semantic.warning",
    "semantic.error",
    "semantic.info",
    "on-semantic-success",
    "on-semantic-warning",
    "on-semantic-error",
    "on-semantic-info",
  ],
};

/** One slot's value for one role. */
export interface RoleValue {
  /** The value as the document holds it: a literal, or a reference. */
  readonly raw: string;
  /** Whether the value points at another token. */
  readonly computed: boolean;
  /** The token it points at, when it points at one. */
  readonly reference: string | null;
  /** The colour it resolves to. */
  readonly value: string | null;
  /** The colour as hex — the spelling an author copies. */
  readonly hex: string | null;
}

/** One role: a job the interface has, and what it is worth. */
export interface Role {
  /** The dotted path the theme declares it by. */
  readonly path: string;
  /** The name of the role, as the path spells it below `color`. */
  readonly name: string;
  /** What the role is for. */
  readonly doc: string;
  /** The family the role belongs to. */
  readonly family: Family;
  /** The light value, when the theme serves a light mode. */
  readonly light: RoleValue | null;
  /** The dark value, when the theme serves a dark mode. */
  readonly dark: RoleValue | null;
  /** The mode `$value` is written in (dark-base themes restate light). */
  readonly baseSlot: "light" | "dark";
  /** Whether the theme restates this role for a non-base mode. */
  readonly restated: boolean;
  /** The `$value` slot's value. */
  readonly base: RoleValue;
}

/**
 * Every role the theme declares, in page order. Ramp steps are excluded
 * (shown as the ramp); slots follow the theme's declared modes, never an
 * assumed light base.
 */
export function colorRoles(
  tree: TokenTree,
  modes: readonly ("light" | "dark")[],
): Role[] {
  const roles: Role[] = [];
  for (const leaf of colorLeaves(tree)) {
    if (isRampStep(leaf.path)) continue;
    const path = leaf.path.join(".");
    const baseSlot: "light" | "dark" = baseSlotOf(leaf, modes);
    const light = modes.includes("light") ? slotValue(tree, leaf, "light") : null;
    const dark = modes.includes("dark") ? slotValue(tree, leaf, "dark") : null;
    const base = baseSlot === "light" ? light ?? dark : dark ?? light;
    if (base === null) continue;
    roles.push({
      path,
      name: leaf.path.slice(1).join("."),
      doc: DOCS.get(path) ?? leaf.description ?? "",
      family: familyOf(leaf.path),
      light,
      dark,
      baseSlot,
      base,
      restated: modes.some(
        (mode) => mode !== baseSlot && leaf.modes?.[mode] !== undefined,
      ),
    });
  }
  return roles.sort(byFamily);
}

/** Base mode: a `$modes.light` restatement, or dark-only modes, mean dark. */
function baseSlotOf(
  leaf: TokenLeaf,
  modes: readonly ("light" | "dark")[],
): "light" | "dark" {
  if (leaf.modes?.["light"] !== undefined) return "dark";
  if (!modes.includes("light") && modes.includes("dark")) return "dark";
  return "light";
}

/** The roles of one family, in the order the family reads. */
function rolesOf(
  roles: readonly Role[],
  family: Family,
): readonly Role[] {
  return roles.filter((role) => role.family === family);
}

/** A token a role can point at. */
export interface Target {
  /** The dotted path the theme declares it by. */
  readonly path: string;
  /** The name of the token, as the path spells it below `color`. */
  readonly name: string;
  /** The colour it is worth in the mode being looked at. */
  readonly hex: string | null;
  /** Whether it is a step of the neutral ramp. */
  readonly ramp: boolean;
}

/** Every colour token a role can point at: roles plus ramp steps. */
export function colorTargets(
  tree: TokenTree,
  mode: string,
): Target[] {
  const out: Target[] = [];
  for (const leaf of colorLeaves(tree)) {
    const path = leaf.path.join(".");
    out.push({
      path,
      name: leaf.path.slice(1).join("."),
      hex: toHex(tokenValue(tree, mode, path)) ?? null,
      ramp: isRampStep(leaf.path),
    });
  }
  return out;
}

/**
 * A path as words (`color.on-primary` → `On Primary`); `semantic` segments
 * drop out. Non-`color.*` paths pass through untouched.
 */
export function humanName(path: string): string {
  if (!path.startsWith("color.")) return path;
  const words = path
    .slice("color.".length)
    .split(".")
    .filter((segment) => segment !== "semantic")
    .flatMap((segment) => segment.split("-"))
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1));
  // `on-semantic-*` leaves: drop the filing word too.
  if (words.length >= 3 && words[0] === "On" && words[1] === "Semantic") {
    words.splice(1, 1);
  }
  return words.join(" ");
}
/** Whichever fallback ink contrasts more on `paint`; undefined if no paint or not a colour. */
export function contrastInk(paint: string | null): string | undefined {
  if (paint === null || toHex(paint) === undefined) return undefined;
  return contrastRatio(FALLBACK_WHITE, paint) >=
      contrastRatio(FALLBACK_TEXT, paint)
    ? FALLBACK_WHITE
    : FALLBACK_TEXT;
}

/** An `on-*` role reads on its fill; every other role reads on itself. */
export function pairGround(path: string, fill: string): string {
  const leaf = path.split(".").pop() ?? "";
  if (leaf.startsWith("on-")) return fill;
  return path;
}

/** The visual job a role plays on a card. */
export type RoleKind = "fill" | "surface" | "ink" | "stroke" | "on-ink";

const SURFACES = new Set([
  "color.surface",
  "color.surface-raised",
  "color.surface-sunken",
  "color.field",
]);

const INKS = new Set([
  "color.text",
  "color.text-muted",
  "color.link",
]);

const STROKES = new Set([
  "color.border",
  "color.border-strong",
  "color.focus-ring",
]);

export function roleKind(path: string): RoleKind {
  const leaf = path.split(".").pop() ?? "";
  if (leaf.startsWith("on-")) return "on-ink";
  if (SURFACES.has(path)) return "surface";
  if (INKS.has(path)) return "ink";
  if (STROKES.has(path)) return "stroke";
  return "fill";
}

/** Fills that carry a paired `on-*` ink. */
const PAIRED_FILLS = [
  "primary",
  "secondary",
  "accent",
  "disabled",
  "selected",
  "contrast",
] as const;

/** The `on-*` ink token paired with a fill role, when the contract defines one. */
export function pairedInkPath(path: string): string | null {
  if (!path.startsWith("color.")) return null;
  const rest = path.slice("color.".length);
  if (rest.startsWith("semantic.")) {
    return `color.on-semantic-${rest.slice("semantic.".length)}`;
  }
  if ((PAIRED_FILLS as readonly string[]).includes(rest)) {
    return `color.on-${rest}`;
  }
  return null;
}

/** The fill role an `on-*` ink sits on. */
export function pairedFillPath(path: string): string | null {
  if (!path.startsWith("color.on-")) return null;
  const rest = path.slice("color.on-".length);
  if (rest.startsWith("semantic-")) {
    return `color.semantic.${rest.slice("semantic-".length)}`;
  }
  return `color.${rest}`;
}

/** A card in a family grid: a primary role and its paired `on-*` ink when present. */
export interface RoleCard {
  readonly role: Role;
  readonly ink: Role | null;
}

/**
 * Family cards: paired `on-*` roles fold into their fill's card; an
 * `on-*` role whose fill is absent still renders its own card.
 */
export function familyCards(
  roles: readonly Role[],
  family: Family,
): readonly RoleCard[] {
  const byPath = new Map(roles.map((role) => [role.path, role]));
  const inFamily = rolesOf(roles, family);
  const out: RoleCard[] = [];
  for (const role of inFamily) {
    const fillPath = pairedFillPath(role.path);
    if (fillPath !== null && byPath.has(fillPath)) continue;
    if (
      role.path === "color.on-danger" ||
      role.path.endsWith("-hover") ||
      role.path.endsWith("-active") ||
      role.path.endsWith("-visited")
    ) {
      continue;
    }
    const inkPath = pairedInkPath(role.path);
    const ink = inkPath !== null ? (byPath.get(inkPath) ?? null) : null;
    out.push({ role, ink });
  }
  return out;
}

/**
 * Roles reaching each ramp step in `mode`, by reference or by equal value.
 * An unreached step maps to `[]`.
 */
export function stepConsumers(
  tree: TokenTree,
  mode: string,
): ReadonlyMap<string, readonly string[]> {
  const values = valuesInMode(tree, mode);
  const steps = new Map<string, string | null>();
  const roles: { path: string; value: string | null }[] = [];
  for (const leaf of colorLeaves(tree)) {
    const path = leaf.path.join(".");
    const value = resolve(values, path);
    if (isRampStep(leaf.path)) steps.set(path, value);
    else roles.push({ path, value });
  }
  const out = new Map<string, readonly string[]>();
  for (const [step, value] of steps) {
    if (value === null) {
      out.set(step, []);
      continue;
    }
    out.set(
      step,
      roles
        .filter((role) => role.value === value)
        .map((role) => humanName(role.path))
        .sort(),
    );
  }
  return out;
}

/**
 * One step of the neutral ramp.
 */
export interface RampStep {
  /** The dotted path the theme declares it by. */
  readonly path: string;
  /** The step's own name: the number the ramp is written in. */
  readonly step: string;
  /** The colour it is worth in the light mode. */
  readonly light: string | null;
  /** The colour it is worth in the dark mode, when the theme restates it. */
  readonly dark: string | null;
}

/** The neutral ramp, in the order the ramp reads. */
export function neutralRamp(
  tree: TokenTree,
): RampStep[] {
  const steps: RampStep[] = [];
  for (const leaf of colorLeaves(tree)) {
    if (!isRampStep(leaf.path)) continue;
    const path = leaf.path.join(".");
    steps.push({
      path,
      step: leaf.path[2] as string,
      light: toHex(tokenValue(tree, "light", path)) ?? null,
      dark: leaf.modes?.["dark"] === undefined
        ? null
        : toHex(tokenValue(tree, "dark", path)) ?? null,
    });
  }
  return steps;
}

/** True for a step of the neutral ramp: a number under `color.neutral`. */
function isRampStep(path: readonly string[]): boolean {
  return path.length === 3 && path[0] === "color" && path[1] === "neutral" &&
    /^\d+$/.test(path[2] ?? "");
}

/** Every colour leaf the tree indexes, in tree order. */
function colorLeaves(tree: TokenTree): TokenLeaf[] {
  return Object.values(indexTree(tree).leaves).filter((leaf) =>
    leaf.path[0] === "color"
  );
}

/** The family a role belongs to, by the shape of its name. */
function familyOf(path: readonly string[]): Family {
  const leaf = path[path.length - 1] ?? "";
  if (path[1] === "semantic" || leaf.startsWith("on-semantic-")) {
    return "status";
  }
  if (
    (PICKS as readonly string[]).includes(leaf) ||
    (BRAND_INKS as readonly string[]).includes(leaf)
  ) {
    return "brand";
  }
  return "neutral";
}

/** The order the families read in, and the order each family reads in. */
function byFamily(a: Role, b: Role): number {
  const family = FAMILIES.indexOf(a.family) - FAMILIES.indexOf(b.family);
  if (family !== 0) return family;
  const order = ORDER[a.family];
  const mine = order.indexOf(a.name);
  const theirs = order.indexOf(b.name);
  // Unlisted roles keep theme order, after listed ones.
  if (mine === -1 && theirs === -1) return 0;
  if (mine === -1) return 1;
  if (theirs === -1) return -1;
  return mine - theirs;
}

/** A scalar token value as text; anything else has no text worth reading. */
function scalarText(value: unknown): string | null {
  return typeof value === "string" || typeof value === "number"
    ? String(value)
    : null;
}

/** One slot's value, resolved against that mode's values. */
function slotValue(
  tree: TokenTree,
  leaf: TokenLeaf,
  slot: "light" | "dark",
): RoleValue {
  const path = leaf.path.join(".");
  const raw = leaf.modes?.[slot] ?? leaf.value;
  const text = scalarText(raw) ?? "";
  const reference = aliasTarget(text);
  const resolved = resolve(valuesInMode(tree, slot), path);
  return {
    raw: text,
    computed: reference !== null,
    reference,
    value: resolved,
    hex: toHex(resolved) ?? null,
  };
}

/** What a slot is worth at a path, references followed. */
function resolve(
  values: Map<string, unknown>,
  path: string,
): string | null {
  const seen = new Set<string>();
  let cursor = path;
  for (;;) {
    if (seen.has(cursor)) return null;
    seen.add(cursor);
    const raw = values.get(cursor);
    if (raw === undefined) return null;
    const text = scalarText(raw);
    if (text === null) return null;
    const target = aliasTarget(text);
    if (target === null) return text;
    cursor = target;
  }
}
