/**
 * What a theme must declare, declared once, from `../base/roles.json`
 * (the single source of truth this module walks).
 */

import { TOKEN_TYPES } from "../pipeline/types.ts";
import type { TokenType } from "../pipeline/types.ts";
import { parseTokens } from "../pipeline/parse.ts";
import { asRecord } from "../json.ts";
import { ELEMENT_ROLES } from "./elements.ts";
import { ownedStyleFields, ownedStyleNames } from "./typography.ts";
import { minimalLanguage } from "../languages/index.ts";
import { MODES } from "../modes.ts";
import rolesDoc from "../base/roles.json" with { type: "json" };

/** A contrast requirement between two roles, in WCAG terms. */
export interface LegibilityFloor {
  readonly fg: string;
  readonly bg: string;
  /** Minimum contrast ratio. 4.5 for body text, 3 for non-text. */
  readonly min: number;
}

/** A contrast requirement for one interactive state of one primitive. */
export interface StateLegibilityFloor {
  readonly primitive: string;
  readonly variant: string;
  readonly state: "hover" | "focus-visible" | "active" | "disabled" | "checked";
  readonly fg: string;
  readonly bg: string;
  readonly min: number;
}

const TEXT_FLOOR_MIN = 4.5;
const INDICATOR_FLOOR_MIN = 3;
const PRIMARY_PAIR = { fg: "color.on-primary", bg: "color.primary" } as const;
const DISABLED_PAIR = { fg: "color.on-disabled", bg: "color.disabled" } as const;

/** One interactive-state floor; hand-declared token paths state what is owed. */
function stateFloor(
  primitive: string,
  variant: string,
  state: StateLegibilityFloor["state"],
  pair: { readonly fg: string; readonly bg: string },
  min: number = TEXT_FLOOR_MIN,
): StateLegibilityFloor {
  return { primitive, variant, state, fg: pair.fg, bg: pair.bg, min };
}

/**
 * Interactive-state contrast floors. Ghost hover paints no fill and radio
 * checked is border-only, so neither owes a floor; disabled posture is
 * variant-independent, so one entry per primitive covers every variant.
 */
export function stateLegibilityFloors(): StateLegibilityFloor[] {
  return [
    stateFloor("button", "primary", "hover", PRIMARY_PAIR),
    stateFloor("button", "primary", "active", PRIMARY_PAIR),
    stateFloor("button", "primary", "focus-visible", PRIMARY_PAIR),
    stateFloor("button", "secondary", "hover", { fg: "color.on-secondary", bg: "color.secondary" }),
    stateFloor("button", "secondary", "active", { fg: "color.on-secondary", bg: "color.secondary" }),
    stateFloor("button", "outline", "hover", { fg: "color.on-accent", bg: "color.accent" }),
    stateFloor("button", "contrast", "hover", { fg: "color.surface", bg: "color.text" }),
    stateFloor("button", "danger", "hover", { fg: "color.on-semantic-error", bg: "color.semantic.error" }),
    stateFloor("button", "*", "disabled", DISABLED_PAIR),
    stateFloor("input", "*", "focus-visible", { fg: "color.focus-ring", bg: "color.surface" }, INDICATOR_FLOOR_MIN),
    stateFloor("input", "*", "disabled", DISABLED_PAIR),
    stateFloor("checkbox", "*", "checked", PRIMARY_PAIR),
    stateFloor("checkbox", "*", "disabled", DISABLED_PAIR),
    stateFloor("switch", "*", "checked", PRIMARY_PAIR),
    stateFloor("switch", "*", "disabled", DISABLED_PAIR),
  ];
}

/** One thing a theme must declare, and everything needed to derive it. */
export interface RoleDeclaration {
  /** Dotted path, e.g. `color.semantic.error`. */
  readonly path: string;
  readonly type: TokenType;
  /** What a language writes. Valid, legible, and a finished look. */
  readonly value: string;
  readonly doc: string;
  /** Every contrast floor this role owes (one per surface it is read on). */
  readonly floors?: readonly LegibilityFloor[];
  /** Headline floor: derived as `floors[0]`. */
  readonly floor?: LegibilityFloor;
}
/** Top-level groups a mode may restate; all else is the theme's one decision. */
export const PALETTE_ROOTS: Record<string, true> = {
  color: true,
  shadow: true,
  opacity: true,
  focus: true,
};

/** Per-element `color`/`shadow` tokens a mode may restate. */
export const PALETTE_ELEMENT_PATHS: Record<string, true> = Object.fromEntries(
  ELEMENT_ROLES.filter((role) => role.type === "color" || role.type === "shadow").map(
    (role) => [role.path, true],
  ),
);

/** Whether a mode may restate `path`: under a palette root, or a named per-element ink/elevation. */
export function isPaletteTokenPath(path: string): boolean {
  if (typeof path !== "string") return false;
  const root = path.split(".")[0] as string;
  return Object.hasOwn(PALETTE_ROOTS, root) ||
    Object.hasOwn(PALETTE_ELEMENT_PATHS, path);
}

/** A raw roles.json node, as authored. */
interface RolesNode {
  readonly $type?: unknown;
  readonly $value?: unknown;
  readonly $description?: unknown;
  readonly $extensions?: unknown;
  readonly [key: string]: unknown;
}

/** The legibility floors a node declares under `$extensions.spin.floors`. */
function floorsOf(node: RolesNode): readonly LegibilityFloor[] | undefined {
  const extensions = asRecord(node.$extensions);
  if (extensions === undefined) return undefined;
  const spin = asRecord(extensions["spin"]);
  if (spin === undefined) return undefined;
  const floors = spin["floors"];
  if (!Array.isArray(floors)) return undefined;
  const out: LegibilityFloor[] = [];
  for (const floor of floors) {
    const entry = asRecord(floor);
    if (entry === undefined) continue;
    if (
      typeof entry["fg"] !== "string" || typeof entry["bg"] !== "string" ||
      typeof entry["min"] !== "number"
    ) continue;
    out.push({ fg: entry["fg"] as string, bg: entry["bg"] as string, min: entry["min"] as number });
  }
  return out.length > 0 ? out : undefined;
}

/** Every role declaration roles.json states, in the order it states them. */
function readDeclaredRoles(): ReadonlyArray<Omit<RoleDeclaration, "floor">> {
  const out: Array<Omit<RoleDeclaration, "floor">> = [];
  const walk = (node: unknown, path: string[], inherited: TokenType | undefined): void => {
    if (typeof node !== "object" || node === null || Array.isArray(node)) return;
    const record = node as RolesNode;
    const type = typeof record.$type === "string"
      ? (record.$type as TokenType)
      : inherited;
    if (Object.hasOwn(record, "$value")) {
      if (type === undefined) {
        throw new Error(`contract: role ${path.join(".")} declares no $type`);
      }
      const value = record.$value;
      if (typeof value !== "string") {
        throw new Error(`contract: role ${path.join(".")} has no string language value`);
      }
      const doc = typeof record.$description === "string"
        ? record.$description
        : path.join(".");
      const floors = floorsOf(record);
      out.push({
        path: path.join("."),
        type,
        value,
        doc,
        ...(floors === undefined ? {} : { floors }),
      });
      return;
    }
    for (const key of Object.keys(record)) {
      if (key.startsWith("$")) continue;
      walk(record[key], [...path, key], type);
    }
  };
  const root = asRecord(rolesDoc) ?? {};
  for (const key of Object.keys(root)) {
    if (key.startsWith("$")) continue;
    walk(root[key], [key], undefined);
  }
  return out;
}

/** Roles derived from `../base/roles.json` (the single source of truth). */
const DECLARED_ROLES: readonly Omit<RoleDeclaration, "floor">[] = readDeclaredRoles();

/** Declared roles, each with its headline floor derived from `floors[0]`. */
export const BASE_ROLES: readonly RoleDeclaration[] = DECLARED_ROLES.map(
  (role) => ({
    ...role,
    ...(role.floors?.[0] === undefined ? {} : { floor: role.floors[0] }),
  }),
);
/** The paths every theme must declare. */
export function requiredPaths(): readonly string[] {
  const paths = new Set(BASE_ROLES.map((role) => role.path));
  for (const scale of baselineScales()) paths.add(scale.path);
  for (const name of ownedStyleNames()) {
    for (const field of ownedStyleFields()) paths.add(`font.style.${name}.${field}`);
  }
  return [...paths];
}

/** One baseline scale step: the path, the type, and the baseline's value. */
export interface BaselineScale {
  readonly path: string;
  readonly type: TokenType;
  readonly value: unknown;
  readonly doc: string;
}

/** Root groups excluded from the baseline scales (plus `opacity`). */
const BASELINE_EXCLUDED_ROOTS: Record<string, true> = { element: true, opacity: true };

/** Dotted prefixes excluded from the baseline scales. */
const BASELINE_EXCLUDED_PREFIXES = [
  "font.style.",
  "border.style.",
  "font.size.",
  "font.weight.",
  "font.tracking.",
  "font.leading.",
] as const;

/** Exact paths excluded from the baseline scales. */
const BASELINE_EXCLUDED_PATHS: Record<string, true> = {
  "font.family.heading": true,
  "font.family.body": true,
  // Constants, not brand roles: gradient overlays and scrims may spend
  // them, but a theme that predates them still builds.
  "color.white": true,
  "color.black": true,
};

let cachedBaselineScales: readonly BaselineScale[] | undefined;

/**
 * Minimal's scale steps: the shared ruler the languages agree on. Excluded
 * here are exactly the steps `requiredPaths()` derives from this list.
 */
export function baselineScales(): readonly BaselineScale[] {
  if (cachedBaselineScales !== undefined) return cachedBaselineScales;
  const parsed = parseTokens(minimalLanguage);
  if (!parsed.ok) {
    throw new Error(
      `contract: baseline theme does not parse: ${parsed.error}`,
    );
  }
  const optionalRoots: Record<string, true> = {
    ...BASELINE_EXCLUDED_ROOTS,
    ...Object.fromEntries(ELEMENT_ROLES.map((role) => [role.group, true])),
  };
  const out: BaselineScale[] = [];
  const walk = (nodes: readonly unknown[]): void => {
    for (const node of nodes) {
      const n = node as {
        kind: string;
        name: string;
        path: readonly string[];
        type: TokenType;
        value: unknown;
        description?: string;
        children?: readonly unknown[];
      };
      const dotted = n.path.join(".");
      if (
        n.path.length > 0 &&
        (Object.hasOwn(optionalRoots, n.path[0] as string) ||
          Object.hasOwn(BASELINE_EXCLUDED_PATHS, dotted) ||
          BASELINE_EXCLUDED_PREFIXES.some((prefix) => dotted.startsWith(prefix)) ||
          n.path[n.path.length - 2] === "type")
      ) continue;
      if (n.kind === "token") {
        out.push({
          path: dotted,
          type: n.type,
          value: n.value,
          doc: n.description ?? dotted,
        });
      } else if (n.children !== undefined) {
        walk(n.children);
      }
    }
  };
  walk(parsed.tree as readonly unknown[]);
  cachedBaselineScales = out;
  return out;
}

/** Every floor any role owes, flattened. */
export function legibilityFloors(): LegibilityFloor[] {
  return BASE_ROLES.flatMap((role) => [...(role.floors ?? [])]);
}

/**
 * `on-*` foreground steps named by legibility floors: the ink a theme puts
 * on each fill. Other floor foregrounds (e.g. `color.text`) are not fills.
 */
export function inkTokens(): readonly string[] {
  const steps = legibilityFloors()
    .map((floor) => foregroundStep(floor.fg))
    .filter((step) => step !== undefined && step.startsWith("on-"));
  return [...new Set(steps)] as string[];
}

/** The last segment of a token path. */
function foregroundStep(path: string): string {
  const segments = path.split(".");
  return segments[segments.length - 1] as string;
}

/** A JSON Schema node emitted by the contract builder. */
interface JsonSchema {
  readonly type?: string;
  readonly description?: string;
  readonly additionalProperties?: boolean;
  readonly required?: readonly string[];
  readonly properties?: Record<string, JsonSchema>;
  readonly items?: JsonSchema;
  readonly enum?: readonly string[];
  readonly anyOf?: readonly JsonSchema[];
}

const TokenTypeSchema: JsonSchema = {
  type: "string",
  enum: [...TOKEN_TYPES],
};

/** One declared token: a value, optionally typed at the group level. */
function leafSchema(doc: string, allowModes: boolean): JsonSchema {
  return {
    type: "object",
    description: doc,
    additionalProperties: false,
    required: ["$value"],
    properties: {
      $value: {},
      $type: TokenTypeSchema,
      $description: { type: "string" },
      ...(allowModes
        ? {
          $modes: {
            type: "object",
            properties: Object.fromEntries(MODES.map((mode) => [mode, {}])),
            additionalProperties: false,
          },
        }
        : {}),
    },
  };
}

/** Theme document schema (JSON Schema 2020-12), built from the declarations. */
export function themeSchema(): Record<string, unknown> {
  const properties: Record<string, JsonSchema> = {};
  const requiredGroups: string[] = [];
  // Gather all path lists per group first: a group can hold several kinds
  // of token, and a group written twice would leave the second over the first.
  const groups = new Map<string, { paths: string[]; required: Set<string> }>();
  const gather = (group: string, path: string, required: boolean): void => {
    const entry = groups.get(group) ??
      { paths: [], required: new Set<string>() };
    entry.paths.push(path);
    if (required) entry.required.add(path);
    groups.set(group, entry);
  };
  for (const role of BASE_ROLES) {
    gather(role.path.split(".")[0] as string, role.path, true);
  }
  for (const scale of baselineScales()) {
    gather(scale.path.split(".")[0] as string, scale.path, true);
  }
  // Per-element groups are optional in the schema (fall back to scales).
  for (const role of ELEMENT_ROLES) gather(role.group, role.path, false);
  for (const name of ownedStyleNames()) {
    for (const field of ownedStyleFields()) {
      gather("font", `font.style.${name}.${field}`, true);
    }
  }
  for (const [group, entry] of groups) {
    const schema = groupSchema(entry.paths, entry.required);
    const must = entry.paths.some((path) => entry.required.has(path));
    if (must) requiredGroups.push(group);
    properties[group] = schema;
  }
  properties["modes"] = {
    type: "array",
    description:
      "The modes this theme serves. A mode the theme serves but does not override falls back to the base values.",
    items: {
      type: "string",
      enum: [...MODES],
    },
  };
  properties["$extends"] = {
    type: "string",
    description:
      "The document this document layers over. Tokens the document states replace the base's; tokens it omits are inherited.",
    enum: ["minimal", "editorial", "material", "neobrutalist", "neumorphic", "glassmorphic", "base"],
  };
  return {
    $schema: "https://json-schema.org/draft/2020-12/schema",
    $id: "https://spin.dev/theme.schema.json",
    title: "Spin theme",
    type: "object",
    additionalProperties: true,
    required: requiredGroups,
    properties,
  };
}

interface ShapeLeaf {
  readonly kind: "leaf";
  readonly required: boolean;
  readonly schema: JsonSchema;
}

/** A group before conversion: nested group (with its required flag) or leaf. */
interface ShapeGroup {
  readonly kind: "group";
  /** Whether the group must be declared. */
  readonly required: boolean;
  readonly children: GroupShape;
}

type GroupShape = { [segment: string]: ShapeLeaf | ShapeGroup };

const docMaps = new WeakMap<object, Map<string, { readonly doc: string }>>();

/** Path-keyed doc lookup for a declaration list, built once per list. */
function docByPath<T extends { readonly path: string; readonly doc: string }>(
  entries: readonly T[],
): ReadonlyMap<string, T> {
  let map = docMaps.get(entries) as Map<string, T> | undefined;
  if (map === undefined) {
    map = new Map(entries.map((entry) => [entry.path, entry]));
    docMaps.set(entries, map);
  }
  return map;
}

/** The nested schema for one token group, built from its role paths. */
function groupSchema(
  paths: string[],
  required: ReadonlySet<string>,
): JsonSchema {
  const byRole = docByPath(BASE_ROLES);
  const byElement = docByPath(ELEMENT_ROLES);
  const byScale = docByPath(baselineScales());
  // Which groups hold a required role: a group a theme must declare is the
  // one with something required under it.
  const holds = new Map<string, boolean>();
  for (const path of paths) {
    const segments = path.split(".");
    for (let depth = 1; depth < segments.length; depth++) {
      const prefix = segments.slice(0, depth).join(".");
      holds.set(
        prefix,
        (holds.get(prefix) ?? false) || required.has(path),
      );
    }
  }
  const shape: GroupShape = {};
  for (const path of paths) {
    const segments = path.split(".");
    let level = shape;
    for (let depth = 1; depth < segments.length - 1; depth++) {
      const segment = segments[depth] as string;
      const prefix = segments.slice(0, depth + 1).join(".");
      const child = level[segment];
      level = child !== undefined && child.kind === "group"
        ? child.children
        : (level[segment] = {
          kind: "group",
          required: holds.get(prefix) ?? false,
          children: {},
        }).children;
    }
    const role = byRole.get(path);
    const element = byElement.get(path);
    const owned = ownedDoc(path);
    const doc = role?.doc ?? element?.doc ?? owned ?? byScale.get(path)?.doc;
    if (doc === undefined) continue;
    level[segments[segments.length - 1] as string] = {
      kind: "leaf",
      required: required.has(path),
      schema: leafSchema(doc, isPaletteTokenPath(path)),
    };
  }
  acceptStyleTuples(shape);
  return toSchema(shape);
}

/** Admit the composite tuple form beside the five-child group per owned style. */
function acceptStyleTuples(shape: GroupShape): void {
  const style = shape["style"];
  if (style === undefined || style.kind !== "group") return;
  for (const name of ownedStyleNames()) {
    const tuple = style.children[name];
    if (tuple === undefined || tuple.kind !== "group") continue;
    const groupForm: JsonSchema = toSchema(tuple.children);
    const compositeForm = styleTupleSchema(name);
    style.children[name] = {
      kind: "leaf",
      required: tuple.required,
      schema: {
        description: groupForm.description ?? compositeForm.description,
        anyOf: [compositeForm, groupForm],
      },
    };
  }
}

/** Documentation for an owned style leaf, from the owned set itself. */
function ownedDoc(path: string): string | undefined {
  const segments = path.split(".");
  if (segments.length !== 4 || segments[0] !== "font" || segments[1] !== "style") {
    return undefined;
  }
  const name = segments[2] as string;
  if (!ownedStyleNames().includes(name)) return undefined;
  const field = segments[3] as string;
  return `The ${field} the ${name} style reads at.`;
}

/** Composite typography tuple schema; the parser expands it to the same leaves. */
function styleTupleSchema(style: string): JsonSchema {
  const styleFields = ownedStyleFields();
  const fields: Record<string, JsonSchema> = {};
  for (const field of styleFields) {
    fields[field] = {};
  }
  return {
    type: "object",
    description: `The ${style} style as one typography tuple.`,
    additionalProperties: false,
    required: ["$type", "$value"],
    properties: {
      $type: { type: "string", enum: ["typography"] },
      $value: {
        type: "object",
        additionalProperties: false,
        required: [...styleFields],
        properties: fields,
      },
      $description: { type: "string" },
    },
  };
}

/** Convert an assembled group into its JSON Schema object. */
function toSchema(shape: GroupShape): JsonSchema {
  const properties: Record<string, JsonSchema> = {};
  const required: string[] = [];
  for (const [key, value] of Object.entries(shape)) {
    if (value.required) required.push(key);
    properties[key] = value.kind === "leaf"
      ? value.schema
      : toSchema(value.children);
  }
  return {
    type: "object",
    additionalProperties: true,
    ...(required.length > 0 ? { required } : {}),
    properties,
  };
}
