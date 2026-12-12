// Utilities: one-off styles as typed calls. Each declaration compiles to
// one derived class shared across every call site — the atomic layer
// primitives compose out of, and .spin consumes per state key.
import {
  GROUP_STATE_PREFIX,
  HOVER_MEDIA,
  PROP_PRIORITY,
  STATE_PSEUDO,
  breakpointOrder,
  emitDeclarations,
  type CompileOptions,
} from "./compiler.ts";
import { closest, type Diagnostic } from "./diagnostics.ts";
import {
  CSS_PROPS,
  isCssProp,
  type CssProp,
  type StateKey,
  type StyleDecls,
  type StyleValue,
} from "./schema.ts";
import { isValueObject } from "./values.ts";

export type ResponsiveMap = {
  readonly [breakpoint: string]: StyleValue | undefined;
};

type UiDecls = {
  readonly [K in CssProp]?: StyleValue | ResponsiveMap;
};

export type UiProps = Omit<UiDecls, "content"> & {
  readonly textStyle?: string | ResponsiveMap;
  readonly states?: {
    readonly [S in StateKey]?: Omit<UiDecls, "content"> & {
      readonly textStyle?: string | ResponsiveMap;
    };
  };
};

/** One utility declaration: a property, a value, optional conditions. */
export interface UtilityDecl {
  readonly prop: string;
  readonly value: StyleValue;
  readonly state?: StateKey;
  readonly breakpoint?: string;
  /** Container name the breakpoint keys against; "" is the nearest container. Absent: media query. */
  readonly container?: string;
  /** True for `max-` keys: the rule applies below the breakpoint (width < bp). */
  readonly max?: boolean;
}

/**
 * A responsive key: `md` (media query), `@md` (container query on the
 * nearest container), `@sidebar.md` (named container). A `max-` prefix on
 * the breakpoint inverts it: `max-md` / `@shell.max-md` apply *below* the
 * breakpoint. Null when malformed.
 */
export function parseBreakpointKey(
  key: string,
): { breakpoint: string; container?: string; max?: boolean } | null {
  const split = (raw: string): { breakpoint: string; max?: boolean } =>
    raw.startsWith("max-")
      ? { breakpoint: raw.slice(4), max: true }
      : { breakpoint: raw };
  if (!key.startsWith("@")) return split(key);
  const rest = key.slice(1);
  if (rest === "") return null;
  const dot = rest.indexOf(".");
  if (dot === -1) return { ...split(rest), container: "" };
  const name = rest.slice(0, dot);
  const bp = rest.slice(dot + 1);
  if (name === "" || bp === "" || bp.includes(".")) return null;
  if (!/^-?[A-Za-z_][\w-]*$/.test(name)) return null;
  return { ...split(bp), container: name };
}

export interface FlattenedUi {
  readonly decls: readonly UtilityDecl[];
  readonly rejected: readonly string[];
}

const isPlainRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/**
 * A ui() argument to flat declarations. Shared by the compiler (converting
 * parsed values) and the runtime (identity): same input, same classes.
 * Anything not utility-shaped (nest, vars, unreadable values) is rejected
 * by dotted path instead of guessed.
 */
export function flattenUiProps(
  props: Record<string, unknown>,
  convert: (value: unknown) => StyleValue | null,
): FlattenedUi {
  const decls: UtilityDecl[] = [];
  const rejected: string[] = [];
  const prop = (key: string, value: unknown, state?: StateKey): void => {
    const cond = state === undefined ? {} : { state };
    if (isPlainRecord(value) && !isValueObject(value)) {
      for (const [bp, entry] of Object.entries(value)) {
        const converted = convert(entry);
        const path = state === undefined ? `${key}.${bp}` : `states.${state}.${key}.${bp}`;
        if (converted === null) {
          rejected.push(path);
          continue;
        }
        if (bp === "base") {
          decls.push({ prop: key, value: converted, ...cond });
          continue;
        }
        const parsed = parseBreakpointKey(bp);
        if (parsed === null) {
          rejected.push(path);
          continue;
        }
        decls.push({
          prop: key,
          value: converted,
          ...cond,
          breakpoint: parsed.breakpoint,
          ...(parsed.container === undefined ? {} : { container: parsed.container }),
          ...(parsed.max ? { max: true } : {}),
        });
      }
      return;
    }
    const converted = convert(value);
    if (converted === null) {
      rejected.push(state === undefined ? key : `states.${state}.${key}`);
      return;
    }
    decls.push({ prop: key, value: converted, ...cond });
  };
  for (const [key, value] of Object.entries(props)) {
    if (key === "states") {
      if (!isPlainRecord(value)) {
        rejected.push("states");
        continue;
      }
      for (const [state, decls] of Object.entries(value)) {
        if (!isPlainRecord(decls)) {
          rejected.push(`states.${state}`);
          continue;
        }
        for (const [p, v] of Object.entries(decls)) {
          if (p === "states" || p === "nest" || p === "vars") {
            rejected.push(`states.${state}.${p}`);
            continue;
          }
          prop(p, v, state as StateKey);
        }
      }
      continue;
    }
    if (key === "nest" || key === "vars") {
      rejected.push(key);
      continue;
    }
    prop(key, value);
  }
  return { decls, rejected };
}

export function stableStringify(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(",")}]`;
  if (typeof value === "object" && value !== null) {
    const record = value as Record<string, unknown>;
    return `{${Object.keys(record)
      .sort()
      .map((k) => `${JSON.stringify(k)}:${stableStringify(record[k])}`)
      .join(",")}}`;
  }
  return JSON.stringify(value) ?? "null";
}

/** Escape a class name for its selector. Names start with `u-`, so only inner characters escape. */
export function escapeClassName(name: string): string {
  return name.replace(/[^a-zA-Z0-9_-]/g, (ch) => `\\${ch}`);
}

/**
 * One raw string, safe for a class attribute.
 *
 * Spaces would split the attribute and quotes would end it, so both
 * encode — with `~`, which no other spelling introduces, keeping the
 * encoding injective: distinct strings never share a name. Order is
 * load-bearing: `~` doubles before anything introduces one.
 */
function encodeString(value: string): string {
  return value
    .replace(/~/g, "~~")
    .replace(/\\/g, "~b")
    .replace(/ /g, "~_")
    .replace(/"/g, "~dq")
    .replace(/'/g, "~sq");
}

/**
 * One style value, spelled the way it was written.
 *
 * The name is a label for the input, not the output: two spellings of one
 * color stay two classes, so a class always traces back to its call. Token
 * refs spell their path bare, constructed values spell their call — except
 * `calc`, whose op leads, and the axis helpers, which spell the call the
 * author made. Props hold no underscores, so the first `_` always splits
 * prop from value.
 */
export function serializeValue(value: StyleValue): string {
  if (typeof value === "string") return encodeString(value);
  if (typeof value === "number") return String(value);
  if (Array.isArray(value)) return (value as readonly StyleValue[]).map(serializeValue).join(",");
  if (typeof value !== "object" || value === null) return "null";
  const record = value as Record<string, unknown>;
  const keys = Object.keys(record).sort();
  if (keys.length === 1 && typeof record["token"] === "string") {
    return record["token"] as string;
  }
  if (keys.length === 1 && record["calc"] !== undefined && Array.isArray(record["calc"])) {
    const [op, ...args] = record["calc"] as readonly unknown[];
    return `${String(op)}(${(args as readonly StyleValue[]).map(serializeValue).join(",")})`;
  }
  if (keys.length === 1 && record["axisFn"] !== undefined && Array.isArray(record["axisFn"])) {
    const [axis, arg] = record["axisFn"] as readonly unknown[];
    return `${axis === "y" ? "translateY" : "translateX"}(${serializeValue(arg as StyleValue)})`;
  }
  if (keys.length === 1 && record["scaleFn"] !== undefined && Array.isArray(record["scaleFn"])) {
    return `scale(${(record["scaleFn"] as readonly StyleValue[]).map(serializeValue).join(",")})`;
  }
  if (typeof record["varRef"] === "string") {
    const fallback = record["fallback"] as StyleValue | undefined;
    const tail = fallback === undefined ? "" : `,${serializeValue(fallback)}`;
    return `v(${record["varRef"] as string}${tail})`;
  }
  if (typeof record["text"] === "string") {
    return `text(${encodeString(record["text"])})`;
  }
  if ("autoFill" in record) {
    return `autoFill(${serializeValue(record["autoFill"] as StyleValue)})`;
  }
  if ("autoFit" in record) {
    return `autoFit(${serializeValue(record["autoFit"] as StyleValue)})`;
  }
  if (keys.length === 1 && typeof record["clip"] === "object" && record["clip"] !== null) {
    const shape = record["clip"] as { kind?: unknown; args?: unknown; points?: unknown };
    const kind = typeof shape.kind === "string" ? shape.kind : "clip";
    const parts = Array.isArray(shape.args)
      ? (shape.args as readonly StyleValue[]).map(serializeValue).join(",")
      : shape.points !== undefined
        ? serializeValue(shape.points as StyleValue)
        : "";
    return `${kind}(${parts})`;
  }
  return keys
    .map((key) => {
      const inner = record[key] as unknown;
      const args = Array.isArray(inner)
        ? (inner as readonly StyleValue[]).map(serializeValue).join(",")
        : serializeValue(inner as StyleValue);
      return `${key}(${args})`;
    })
    .join(",");
}

/**
 * The class for one declaration: namespace, conditions, then `prop_value`.
 *
 * Derived, never hashed: `u-hover:backgroundColor_color.primary` reads as
 * the call that made it. Props hold no underscores and quoted strings
 * delimit themselves, so distinct declarations never share a name.
 * Compiler and runtime share it, so names agree by construction.
 */
export function utilityClassName(decl: UtilityDecl): string {
  const bpName = decl.breakpoint === undefined ? undefined : decl.max ? `max-${decl.breakpoint}` : decl.breakpoint;
  const bpAffix =
    bpName === undefined
      ? undefined
      : decl.container === undefined
        ? bpName
        : decl.container === ""
          ? `@${bpName}`
          : `@${decl.container}.${bpName}`;
  const affixes = [
    ...(bpAffix === undefined ? [] : [bpAffix]),
    ...(decl.state === undefined ? [] : [decl.state]),
  ];
  const head = affixes.length > 0 ? `${affixes.join(":")}:` : "";
  return `u-${head}${decl.prop}_${serializeValue(decl.value)}`;
}

export function ui(props: UiProps): string {
  const { decls, rejected } = flattenUiProps(props as Record<string, unknown>, (value) =>
    value === undefined ? null : (value as StyleValue),
  );
  if (rejected.length > 0) {
    throw new Error(
      `ui(): not utility-shaped: ${rejected.join(", ")} — nest and vars belong in primitives.`,
    );
  }
  return decls.map(utilityClassName).join(" ");
}

/** State cascade order: structural, interactive, then group contexts last. */
const STATE_ORDER: readonly string[] = [
  "first",
  "last",
  "hover",
  "focus",
  "focusVisible",
  "focusWithin",
  "active",
  "disabled",
  "checked",
  "indeterminate",
  "open",
  "popoverOpen",
  "modal",
  "placeholder",
  "groupHover",
  "groupFocus",
  "before",
  "after",
  "marker",
  "selection",
];

const PSEUDO_ELEMENT_STATES: ReadonlySet<string> = new Set([
  "before",
  "after",
  "marker",
  "selection",
]);

export interface UtilitiesOut {
  readonly css: string;
  readonly diagnostics: Diagnostic[];
  readonly trace?: ReadonlyMap<string, UtilityDecl>;
}

/**
 * Flat declarations to one utilities layer. Invalid props, states, and
 * breakpoints diagnose with fixes; identical declarations emit once no
 * matter how many calls produced them. Order is breakpoint, state, then
 * schema property order — deterministic, so same-specificity conflicts
 * resolve by position, not luck.
 */
export function compileUtilities(
  decls: readonly UtilityDecl[],
  breakpoints: Record<string, string>,
  tokenExists: (path: string) => boolean,
  diagnostics: Diagnostic[],
  options: CompileOptions = {},
): UtilitiesOut {
  const knownBreakpoints = breakpointOrder(breakpoints);
  const seen = new Map<string, { decl: UtilityDecl; rows: string }>();
  for (const decl of decls) {
    if (
      (!isCssProp(decl.prop) && decl.prop !== "textStyle") ||
      (decl.prop === "content" &&
        !(decl.state !== undefined && PSEUDO_ELEMENT_STATES.has(decl.state)))
    ) {
      const hint = closest(CSS_PROPS, decl.prop);
      diagnostics.push({
        code: "unknown-value",
        severity: "error",
        message: `ui(): unknown property "${decl.prop}".`,
        fix:
          hint !== null ? `Did you mean "${hint}"?` : `Valid properties: ${CSS_PROPS.join(", ")}.`,
      });
      continue;
    }
    if (
      decl.state !== undefined &&
      STATE_PSEUDO[decl.state] === undefined &&
      GROUP_STATE_PREFIX[decl.state] === undefined
    ) {
      diagnostics.push({
        code: "unknown-value",
        severity: "error",
        message: `ui(): unknown state "${decl.state}".`,
        fix: `Valid states: ${[...Object.keys(STATE_PSEUDO), ...Object.keys(GROUP_STATE_PREFIX)].join(", ")}.`,
      });
      continue;
    }
    if (decl.breakpoint !== undefined && !knownBreakpoints.includes(decl.breakpoint)) {
      diagnostics.push({
        code: "unknown-value",
        severity: "error",
        message: `ui(): unknown breakpoint "${decl.breakpoint}".`,
        fix: `Valid breakpoints: ${knownBreakpoints.join(", ") || "(none)"}.`,
      });
      continue;
    }
    const cls = utilityClassName(decl);
    if (seen.has(cls)) continue;
    const rows = emitDeclarations(
      cls,
      { [decl.prop]: decl.value } as StyleDecls,
      tokenExists,
      diagnostics,
      options,
    );
    if (rows.length === 0) continue;
    seen.set(cls, { decl, rows: rows.join(";") });
  }
  const propIndex = (decl: UtilityDecl): number => {
    const idx = CSS_PROPS.indexOf(decl.prop === "textStyle" ? "fontFamily" : decl.prop);
    return idx < 0 ? CSS_PROPS.length : idx;
  };
  const tier = (decl: UtilityDecl): number =>
    decl.breakpoint === undefined ? 0 : decl.container === undefined ? 1 : 2;
  const ordered = [...seen].sort(([, a], [, b]) => {
    const tierA = tier(a.decl);
    const tierB = tier(b.decl);
    if (tierA !== tierB) return tierA - tierB;
    const bpA =
      a.decl.breakpoint === undefined ? 0 : knownBreakpoints.indexOf(a.decl.breakpoint) + 1;
    const bpB =
      b.decl.breakpoint === undefined ? 0 : knownBreakpoints.indexOf(b.decl.breakpoint) + 1;
    if (bpA !== bpB) return bpA - bpB;
    const stA = a.decl.state === undefined ? 0 : STATE_ORDER.indexOf(a.decl.state) + 1;
    const stB = b.decl.state === undefined ? 0 : STATE_ORDER.indexOf(b.decl.state) + 1;
    if (stA !== stB) return stA - stB;
    const prA = PROP_PRIORITY[a.decl.prop as CssProp] ?? 0;
    const prB = PROP_PRIORITY[b.decl.prop as CssProp] ?? 0;
    if (prA !== prB) return prA - prB;
    return propIndex(a.decl) - propIndex(b.decl);
  });
  const rules: string[] = [];
  for (const [cls, { decl, rows }] of ordered) {
    const selector = escapeClassName(cls);
    const prefix = decl.state === undefined ? undefined : GROUP_STATE_PREFIX[decl.state];
    let rule =
      prefix !== undefined
        ? `${prefix}.${selector}{${rows}}`
        : `.${selector}${decl.state === undefined ? "" : STATE_PSEUDO[decl.state]}${`{${rows}}`}`;
    if (decl.state === "hover") rule = `${HOVER_MEDIA}{${rule}}`;
    if (decl.breakpoint !== undefined) {
      const width = breakpoints[decl.breakpoint];
      const query = decl.max ? `(width < ${width})` : `(min-width:${width})`;
      rule =
        decl.container === undefined
          ? `@media${query}{${rule}}`
          : decl.container === ""
            ? `@container${query}{${rule}}`
            : `@container ${decl.container} ${query}{${rule}}`;
    }
    rules.push(rule);
  }
  const trace =
    options.trace === true
      ? new Map([...seen].map(([cls, { decl }]) => [cls, decl] as const))
      : undefined;
  if (rules.length === 0) return { css: "", diagnostics, ...(trace ? { trace } : {}) };
  return { css: `@layer utilities{${rules.join("")}}`, diagnostics, ...(trace ? { trace } : {}) };
}
