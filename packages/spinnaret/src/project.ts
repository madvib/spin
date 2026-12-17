// Project build: discover primitive definitions, prove call-site use,
// compile, fence. Definitions parse statically — user code never
// executes at build time.
import {
  expandArg,
  localsOf,
  parseSource,
  readValue,
  primitiveBindings,
  scanFile,
  scopeOf,
  type CallOrigin,
  type CallValue,
  type ExpandedArg,
  type FileLocals,
  type MixValue,
  type Oxc,
  type ScannedFile,
} from "./usage.ts";
import { compilePattern, resolveProps } from "./patterns.ts";
import { primitiveDefinitions } from "@spinjs/primitives/definitions";
import { compileUtilities, flattenUiProps, utilityClassName, type UtilityDecl } from "./utilities.ts";
import { breakpointOrder, compilePrimitive, cssPropertyName } from "./compiler.ts";
import { tokenRefsOf } from "./catalog.ts";
import { compileIcon, type IconResolver } from "./icons.ts";
import { compileSlotPrimitive, slotVariantAxes } from "./slots.ts";
import { gate, scanSource, type FenceMode, type Violation } from "./fence.ts";
import type { CssProp, Primitive, StyleDecls, StyleValue, TransitionStep } from "./schema.ts";
import { isValueObject } from "./values.ts";
import { type Diagnostic, closest } from "./diagnostics.ts";
import { typedZoneViolationsForCalls, type TypedUtilitiesPolicy } from "./zone.ts";
import type { SlotPrimitiveDef } from "./slots.ts";
import {
  accessorMap,
  generateThemeCss,
  indexTree,
  themeModes,
  type ThemeDocument,
} from "@spinjs/theme";
import { cssVarName } from "@spinjs/theme/resolve";
import { loadTheme, pruneTokens } from "./theme.ts";
import {
  documentDefaults,
  fontFaces,
  readFonts,
  type FontDeclaration,
  type ManagedFontDeclaration,
} from "@spinjs/theme/base";
import {
  fontFaceSignature,
  fontSourceSignature,
  reachabilityFor,
  uniqueManagedFonts,
} from "./fonts.ts";
export const LAYER_ORDER = "reset,theme,primitives,patterns,utilities";

// Reset floor: box model, UA fixes, and unlayered [hidden]. Everything else proves its use.
const RESET_CSS =
  "@layer reset{*,::before,::after{box-sizing:border-box;border-width:0}body{margin:0}[aria-controls]{cursor:pointer}:is([disabled],[aria-disabled=true],fieldset[disabled] *){cursor:not-allowed} a{color:inherit;text-decoration:inherit}button,input,select,optgroup,textarea,::file-selector-button{font:inherit;font-feature-settings:inherit;font-variation-settings:inherit;letter-spacing:inherit;color:inherit;border-radius:0;background-color:transparent;opacity:1}}";
const HIDDEN_CSS = "[hidden]{display:none!important}";

// Motion floor, emitted once when any keyframe survives.
const REDUCED_MOTION_CSS =
  "@media (prefers-reduced-motion: reduce){*,::before,::after{animation-duration:0.01ms !important;animation-iteration-count:1 !important;transition-duration:0.01ms !important;scroll-behavior:auto !important}}";

export interface ProjectOut {
  readonly css: string;
  readonly diagnostics: Diagnostic[];
  readonly violations: Violation[];
  readonly fail: boolean;
  /** Keyframe names that survived to emission, sorted — the `@keyframes` to ship. */
  readonly keyframes: readonly string[];
  /** Reachable managed faces the host must resolve to served asset URLs. */
  readonly managedFonts: readonly ManagedFontDeclaration[];
}
/** A parsed call value to the compiler's style value, or null when unshaped. */
export const toStyleValue = (value: CallValue | MixValue): StyleValue | null => {
  if (typeof value === "string" || typeof value === "number") return value;
  const convertAll = (values: readonly CallValue[]): StyleValue[] | null => {
    const out: StyleValue[] = [];
    for (const element of values) {
      const converted = toStyleValue(element);
      if (converted === null) return null;
      out.push(converted);
    }
    return out;
  };
  if (Array.isArray(value)) {
    const out = convertAll(value);
    return out === null ? null : (out as StyleValue);
  }
  if (typeof value !== "object" || value === null) return null;
  const record = value as Record<string, CallValue>;
  if (typeof record["property"] === "string" && record["duration"] !== undefined) {
    return toTransitionStep(record);
  }
  if (!isValueObject(record)) return null;
  if (typeof record["token"] === "string") return { token: record["token"] } as StyleValue;
  for (const unit of ["pct", "rem", "em", "vw", "vh", "dvh", "ch"] as const) {
    if (typeof record[unit] === "number") return { [unit]: record[unit] } as StyleValue;
  }
  if (typeof record["text"] === "string") return { text: record["text"] } as StyleValue;
  if ("mix" in record) {
    if (!Array.isArray(record["mix"])) return null;
    const [a, b, percent] = record["mix"] as unknown as MixValue["mix"];
    const endpoint = (
      side: { token: string } | { varRef: string } | "transparent" | "currentColor" | undefined,
    ):
      | { token: string }
      | { varRef: string; fallback?: unknown }
      | "transparent"
      | "currentColor"
      | null => {
      if (side === "transparent" || side === "currentColor") return side;
      if (
        side !== undefined &&
        typeof side === "object" &&
        side !== null &&
        "token" in side &&
        typeof side.token === "string"
      ) {
        return { token: side.token };
      }
      if (side !== undefined && typeof side === "object" && side !== null && "varRef" in side) {
        const converted = toStyleValue(side as unknown as CallValue);
        return converted !== null && typeof converted === "object" && "varRef" in converted
          ? (converted as { varRef: string; fallback?: unknown })
          : null;
      }
      return null;
    };
    const left = endpoint(a);
    const right = endpoint(b);
    if (left === null || right === null || typeof percent !== "number") return null;
    return { mix: [left, right, percent] } as StyleValue;
  }
  for (const wrap of ["blur", "neg", "autoFill", "autoFit"] as const) {
    if (record[wrap] !== undefined) {
      const inner = toStyleValue(record[wrap] as CallValue);
      return inner === null ? null : ({ [wrap]: inner } as StyleValue);
    }
  }
  if (record["translate"] !== undefined) {
    if (!Array.isArray(record["translate"])) return null;
    const [x, y] = record["translate"] as unknown as [CallValue, CallValue];
    const cx = toStyleValue(x);
    const cy = toStyleValue(y);
    return cx === null || cy === null ? null : ({ translate: [cx, cy] } as StyleValue);
  }
  if (record["axisFn"] !== undefined) {
    if (!Array.isArray(record["axisFn"])) return null;
    const [which, v] = record["axisFn"] as unknown as [string, CallValue];
    const converted = toStyleValue(v);
    return converted === null ? null : ({ axisFn: [which, converted] } as StyleValue);
  }
  if (record["scaleFn"] !== undefined) {
    if (!Array.isArray(record["scaleFn"])) return null;
    const parts = convertAll(record["scaleFn"] as CallValue[]);
    return parts === null ? null : ({ scaleFn: parts } as unknown as StyleValue);
  }
  if (record["side"] !== undefined) {
    if (!Array.isArray(record["side"])) return null;
    const converted = convertAll(record["side"] as CallValue[]);
    return converted === null ? null : ({ side: converted } as unknown as StyleValue);
  }
  if (record["calc"] !== undefined) {
    if (!Array.isArray(record["calc"])) return null;
    const [op, ...args] = record["calc"] as unknown as [string, ...CallValue[]];
    if (typeof op !== "string") return null;
    const converted = convertAll(args);
    return converted === null ? null : ({ calc: [op, ...converted] } as StyleValue);
  }
  if (record["varRef"] !== undefined) {
    if (typeof record["varRef"] !== "string") return null;
    if (record["fallback"] === undefined) return { varRef: record["varRef"] } as StyleValue;
    const fallback = toStyleValue(record["fallback"] as CallValue);
    return fallback === null ? null : ({ varRef: record["varRef"], fallback } as StyleValue);
  }
  for (const passthrough of [
    "clip",
    "keyframes",
    "flexTriple",
    "shadowLayer",
    "gradient",
    "radialGradient",
  ] as const) {
    if (record[passthrough] !== undefined) {
      const converted = deepConvert(record[passthrough] as CallValue);
      return converted === null ? null : ({ [passthrough]: converted } as StyleValue);
    }
  }
  return null;
};

const deepConvert = (value: CallValue): unknown => {
  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean")
    return value;
  if (Array.isArray(value)) {
    const out: unknown[] = [];
    for (const element of value) {
      const converted = deepConvert(element);
      if (converted === null) return null;
      out.push(converted);
    }
    return out;
  }
  if (typeof value !== "object" || value === null) return null;
  const record = value as Record<string, CallValue>;
  if ("oneOf" in record || "dynamic" in record || "absent" in record) return null;
  if (
    isValueObject(record) ||
    (typeof record["property"] === "string" && record["duration"] !== undefined)
  ) {
    return toStyleValue(record as CallValue);
  }
  const out: Record<string, unknown> = {};
  for (const [key, entry] of Object.entries(record)) {
    const converted = deepConvert(entry);
    if (converted === null) return null;
    out[key] = converted;
  }
  return out;
};

const toTransitionStep = (record: Record<string, CallValue>): TransitionStep | null => {
  const duration = toStyleValue(record["duration"] as CallValue);
  if (duration === null) return null;
  const out: Record<string, unknown> = { property: record["property"], duration };
  for (const key of ["delay", "easing", "behavior"] as const) {
    if (record[key] !== undefined) {
      const converted = toStyleValue(record[key] as CallValue);
      if (converted === null) return null;
      out[key] = converted;
    }
  }
  return out as unknown as TransitionStep;
};

const toDecls = (node: CallValue, nested = false): StyleDecls | null => {
  if (typeof node !== "object" || node === null || Array.isArray(node) || isValueObject(node))
    return null;
  const record = node as Record<string, CallValue>;
  if (nested && (record["nest"] !== undefined || record["vars"] !== undefined)) return null;
  const out: Record<string, StyleValue> = {};
  for (const [prop, value] of Object.entries(record)) {
    if (prop === "textStyle" && typeof value === "string") {
      out[prop] = value as StyleValue;
      continue;
    }
    if (prop === "vars" && typeof value === "object" && value !== null && !Array.isArray(value)) {
      const vars: Record<string, StyleValue> = {};
      for (const [name, entry] of Object.entries(value as Record<string, CallValue>)) {
        const converted = toStyleValue(entry);
        if (
          converted === null ||
          (typeof converted !== "object" &&
            typeof converted !== "number" &&
            converted !== "transparent")
        ) {
          return null;
        }
        vars[name] = converted;
      }
      out[prop] = vars as StyleValue;
      continue;
    }
    if (prop === "nest" && typeof value === "object" && value !== null && !Array.isArray(value)) {
      const nest: Record<string, StyleDecls | StyleDecls[]> = {};
      for (const [selector, body] of Object.entries(value as Record<string, CallValue>)) {
        if (Array.isArray(body)) {
          const bodies: StyleDecls[] = [];
          for (const entry of body) {
            const converted = toDecls(entry, true);
            if (!converted) return null;
            bodies.push(converted);
          }
          nest[selector] = bodies;
          continue;
        }
        const converted = toDecls(body, true);
        if (!converted) return null;
        nest[selector] = converted;
      }
      out[prop] = nest as StyleValue;
      continue;
    }
    const converted = toStyleValue(value);
    if (converted === null) return null;
    out[prop] = converted;
  }
  return out as StyleDecls;
};

const parsePrimitiveShape = (parsed: Record<string, CallValue>): Primitive | null => {
  const variants: Record<string, Record<string, StyleDecls>> = {};
  const rawVariants = parsed["variants"];
  if (rawVariants !== undefined) {
    if (
      typeof rawVariants !== "object" ||
      rawVariants === null ||
      Array.isArray(rawVariants) ||
      "token" in (rawVariants as object)
    )
      return null;
    for (const [axis, values] of Object.entries(rawVariants as Record<string, CallValue>)) {
      if (
        typeof values !== "object" ||
        values === null ||
        Array.isArray(values) ||
        "token" in values
      )
        return null;
      variants[axis] = {};
      for (const [value, decls] of Object.entries(values as Record<string, CallValue>)) {
        const converted = toDecls(decls);
        if (!converted) return null;
        variants[axis]![value] = converted;
      }
    }
  }
  const base = parsed["base"] !== undefined ? toDecls(parsed["base"]) : undefined;
  if (parsed["base"] !== undefined && !base) return null;
  const out: Primitive = {
    ...(base ? { base } : {}),
    ...(Object.keys(variants).length > 0 ? { variants } : {}),
  };
  if (
    typeof parsed["defaultVariants"] === "object" &&
    parsed["defaultVariants"] !== null &&
    !Array.isArray(parsed["defaultVariants"])
  ) {
    (out as { defaultVariants: Record<string, string> }).defaultVariants = parsed[
      "defaultVariants"
    ] as Record<string, string>;
  }
  const compounds = parsed["compoundVariants"];
  if (compounds !== undefined) {
    if (!Array.isArray(compounds)) return null;
    const converted: NonNullable<Primitive["compoundVariants"]> = [];
    for (const entry of compounds) {
      if (typeof entry !== "object" || entry === null || Array.isArray(entry)) return null;
      const compound = entry as Record<string, CallValue>;
      const when = compound["when"];
      const apply = compound["apply"];
      if (typeof when !== "object" || when === null || Array.isArray(when) || apply === undefined)
        return null;
      const whenEntries = Object.entries(when as Record<string, CallValue>);
      if (whenEntries.some(([, v]) => typeof v !== "string")) return null;
      const body = toDecls(apply);
      if (!body) return null;
      const state = compound["state"];
      if (state !== undefined && typeof state !== "string") return null;
      converted.push({
        when: Object.fromEntries(whenEntries) as Record<string, string>,
        ...(typeof state === "string" ? { state } : {}),
        apply: body,
      } as NonNullable<Primitive["compoundVariants"]>[number]);
    }
    if (converted.length > 0) {
      (out as { compoundVariants: typeof converted }).compoundVariants = converted;
    }
  }
  const states = parsed["states"];
  if (states !== undefined) {
    if (
      typeof states !== "object" ||
      states === null ||
      Array.isArray(states) ||
      "token" in (states as object)
    )
      return null;
    const convertedStates: Record<string, StyleDecls> = {};
    for (const [state, decls] of Object.entries(states as Record<string, CallValue>)) {
      const body = toDecls(decls);
      if (!body) return null;
      convertedStates[state] = body;
    }
    (out as { states: Record<string, StyleDecls> }).states = convertedStates;
  }
  return out;
};

export type ParsedDef =
  | { readonly kind: "primitive"; readonly name: string; readonly def: Primitive }
  | { readonly kind: "slot"; readonly name: string; readonly def: SlotPrimitiveDef };

/** `definePrimitive("name", {...})` definitions, parsed. Anything dynamic reports. */
export function parseDefinitions(
  source: string,
  tokens?: (segments: string[]) => string | null,
  filename = "def.ts",
): { defs: ParsedDef[]; dynamic: boolean } {
  const defs: ParsedDef[] = [];
  let dynamic = false;
  const parsedFile = parseSource(source, filename);
  const ast = parsedFile.ast;
  const scope = scopeOf(parsedFile);
  const walk = (node: unknown): void => {
    if (Array.isArray(node)) {
      for (const child of node) walk(child);
      return;
    }
    if (typeof node !== "object" || node === null) return;
    const n = node as Oxc;
    if (n.type === "CallExpression" && (n.callee as Oxc)?.type === "Identifier") {
      const fn = (n.callee as Oxc).name as string;
      if (fn === "definePrimitive" || fn === "defineSlotPrimitive") {
        handleDefine(n, fn);
      }
    }
    for (const value of Object.values(n)) walk(value);
  };
  const handleDefine = (n: Oxc, fn: string): void => {
    const args = n.arguments as Oxc[];
    const nameNode = args[0];
    const defNode = args[1];
    if (nameNode?.type !== "Literal" || typeof nameNode.value !== "string" || !defNode) {
      dynamic = true;
      return;
    }
    const parsed = readValue(defNode as Oxc, scope, new Set(), tokens);
    if (
      parsed === null ||
      typeof parsed !== "object" ||
      Array.isArray(parsed) ||
      "token" in parsed
    ) {
      dynamic = true;
      return;
    }
    if (fn === "defineSlotPrimitive") {
      const raw = parsed as Record<string, CallValue>;
      const rawSlots = raw["slots"];
      if (typeof rawSlots !== "object" || rawSlots === null || "token" in rawSlots) {
        dynamic = true;
      } else {
        const slots: Record<string, Primitive> = {};
        for (const [slot, body] of Object.entries(rawSlots as Record<string, CallValue>)) {
          if (typeof body !== "object" || body === null || Array.isArray(body) || "token" in body) {
            dynamic = true;
            return;
          }
          const primitive = parsePrimitiveShape(body as Record<string, CallValue>);
          if (!primitive) {
            dynamic = true;
            return;
          }
          slots[slot] = primitive;
        }
        const rawDefaults = raw["defaultVariants"];
        const hasDefaults =
          typeof rawDefaults === "object" && rawDefaults !== null && !Array.isArray(rawDefaults);
        defs.push({
          kind: "slot",
          name: nameNode.value,
          def: hasDefaults
            ? { slots, defaultVariants: rawDefaults as Record<string, string> }
            : { slots },
        });
        return;
      }
    }
    const primitive = parsePrimitiveShape(parsed as Record<string, CallValue>);
    if (!primitive) {
      dynamic = true;
      return;
    }
    defs.push({ kind: "primitive", name: nameNode.value, def: primitive });
  };
  walk((ast as Oxc).program);
  return { defs, dynamic };
}

export interface TokenRead extends CallOrigin {
  readonly file: string;
  readonly token: string;
  readonly variable: string;
  readonly property: string;
  readonly utility: string;
  readonly state?: string;
  readonly breakpoint?: string;
}

export interface ProjectOptions {
  readonly onTokenRead?: (read: TokenRead) => void;
  /** Keyframe manifest check. Absent: names pass unchecked. */
  readonly animationExists?: (name: string) => boolean;
  /** Emit every theme's custom properties under `@layer theme`. */
  readonly emitTheme?: boolean;
  /** Emit the first theme's properties under `:where(:root)` defaults. Defaults to true; isolated specimens clear it so host inheritance drives the vars. */
  readonly emitRootTheme?: boolean;
  /** Emit the reset floor. Defaults to true; the plugin clears it when the manifest omits reset. */
  readonly emitReset?: boolean;
  /** Brand icon resolver. Absent: icon() calls diagnose. */
  readonly icons?: IconResolver;
  /** The design-system specifier prefix(es) imports resolve against. Absent: none accepted. */
  readonly specifierPrefix?: string | readonly string[];
  /** Host-file utilities policy. `"*"` or absent leaves host styling unrestricted. */
  readonly utilities?: TypedUtilitiesPolicy;
  /** Whether a project-relative source path is a host file rather than component/DS code. */
  readonly hostFile?: (file: string) => boolean;
}

/** cyrb53 content hash (hex). */
function contentHash(text: string): string {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < text.length; i++) {
    const ch = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (h2 >>> 0).toString(16).padStart(8, "0") + (h1 >>> 0).toString(16).padStart(8, "0");
}

/** One file's scans: locals for resolution, calls for emission. Plain data, safe to keep. */
export interface CachedScan {
  readonly hash: string;
  /** Resolution fingerprint the scan was made under: known call names, primitive bindings, and (for token users) the theme accessor map. */
  readonly context?: string;
  readonly locals: FileLocals;
  readonly scanned: ScannedFile;
}

/**
 * Per-file scans keyed by content hash and resolution context. A warm
 * compile reuses unchanged scans and must agree with a cold one.
 */
export interface ProjectCache {
  readonly scans: Map<string, CachedScan>;
  /** `.spin` to JS conversions by path: the sheet converts only what changed. */
  readonly spun: Map<string, { source: string; js: string }>;
}

const isPrimitiveFile = (file: string): boolean => file.endsWith(".primitive.ts");

/** An empty compile memory. */
export function createProjectCache(): ProjectCache {
  return { scans: new Map(), spun: new Map() };
}

/** Compile a project's styles from its sources. Pure: no disk, no execution. Themes merge union-first-wins. */
export function compileProject(
  files: Record<string, string>,
  themes: Record<string, unknown>,
  mode: FenceMode,
  options: ProjectOptions = {},
  cache?: ProjectCache,
): ProjectOut {
  files ??= {};
  themes ??= {};
  options ??= {};
  const loaded = Object.entries(themes).map(([name, doc]) => ({ name, theme: loadTheme(doc) }));
  const accessors = loaded.map(({ theme }) => accessorMap(theme.tree));
  const resolveTokens = (segments: string[]): string | null => {
    const key = segments.join(".");
    for (const map of accessors) {
      const hit = map.get(key);
      if (hit !== undefined) return hit;
    }
    return null;
  };
  const usedTokens = new Set<string>();
  const tokenExists = (path: string): boolean => {
    const ok = loaded.some(({ theme }) => theme.exists(path));
    if (ok) usedTokens.add(path);
    return ok;
  };
  const pageDefaults = options.emitTheme === true && loaded.length > 0 ? documentDefaults() : "";
  // CSS references do not pass through the typed token scanner.
  {
    const varToPath = new Map<string, string>();
    for (const { theme } of loaded) {
      for (const leaf of Object.values(indexTree(theme.tree).leaves)) {
        if (!Array.isArray(leaf.path)) continue;
        varToPath.set(cssVarName(leaf.path), leaf.path.join("."));
      }
    }
    if (varToPath.size > 0) {
      const keepReferences = (css: string): void => {
        for (const match of css.matchAll(/var\(\s*(--[A-Za-z0-9_-]+)/g)) {
          const name = match[1]!;
          const path = varToPath.get(name) ?? varToPath.get(name.toLowerCase());
          if (path !== undefined) usedTokens.add(path);
        }
      };
      keepReferences(pageDefaults);
      for (const source of Object.values(files)) keepReferences(source);
    }
  }
  const breakpoints: Record<string, string> = {};
  for (const { theme } of loaded) {
    for (const [key, value] of Object.entries(theme.breakpoints())) breakpoints[key] ??= value;
  }
  const knownBreakpoints = breakpointOrder(breakpoints);
  const composites: Record<string, Record<string, Record<string, string>>> = {};
  for (const { theme } of loaded) {
    for (const [group, table] of Object.entries(theme.composites())) {
      const out = composites[group] ?? {};
      for (const [key, value] of Object.entries(table)) out[key] ??= value;
      composites[group] = out;
    }
  }
  const usedKeyframes = new Set<string>();
  let usesMotion = false;
  const compileOptions = {
    composites,
    ...(options.animationExists === undefined ? {} : { animationExists: options.animationExists }),
    onKeyframe: (name: string): void => {
      usedKeyframes.add(name);
      usesMotion = true;
    },
    onMotion: (): void => {
      usesMotion = true;
    },
  };
  const diagnostics: Diagnostic[] = [];
  const primitives = new Map<
    string,
    {
      name: string;
      def?: Primitive | SlotPrimitiveDef;
      kind?: "primitive" | "slot";
      defFile?: string;
    }
  >();
  for (const shipped of primitiveDefinitions()) {
    primitives.set(shipped.name, { name: shipped.name, def: shipped.def, kind: shipped.kind });
  }
  for (const [file, source] of Object.entries(files)) {
    if (!isPrimitiveFile(file)) continue;
    const { defs, dynamic } = parseDefinitions(source, resolveTokens, file);
    if (dynamic) {
      diagnostics.push({
        code: "not-analyzable",
        severity: "error",
        message: `${file}: primitive definition is not statically analyzable.`,
        fix: `Define primitives as object literals with static values — no computed calls or cross-file references.`,
      });
    }
    // Definitions merge by name: a twin file replaces the whole primitive.
    // Later files (user land) win over earlier ones (the library).
    for (const def of defs) {
      const entry = primitives.get(def.name) ?? { name: def.name };
      entry.def = def.def;
      entry.kind = def.kind;
      entry.defFile = file;
      primitives.set(def.name, entry);
    }
  }
  const bindings = new Map<string, Map<string, string>>();
  for (const [file, source] of Object.entries(files)) {
    if (!isPrimitiveFile(file)) continue;
    bindings.set(file, primitiveBindings(source, file));
  }
  const fileKeys = Object.keys(files);
  const globalBindings = new Map<string, string>();
  for (const file of fileKeys) {
    for (const [name, prim] of bindings.get(file) ?? []) globalBindings.set(name, prim);
  }
  const defined = [...primitives].filter(([, p]) => p.def !== undefined);
  const names = defined.map(([name]) => name);
  // Multiword definitions bind camelCase (`fieldGroup` → `field-group`);
  // `switch` is reserved, so the barrel exports it as `switchInput`.
  const bindingAliases = new Map<string, string>();
  for (const name of names) {
    const camel = name.replace(/-([a-z])/g, (_m, c: string) => c.toUpperCase());
    if (camel !== name) bindingAliases.set(camel, name);
  }
  if (names.includes("switch") && !names.includes("switchInput"))
    bindingAliases.set("switchInput", "switch");
  const scanNames = [...names, ...bindingAliases.keys()];
  const definitionFor = (fn: string): string => bindingAliases.get(fn) ?? fn;
  // Resolved scans also depend on the module graph, primitive names, and token accessors.
  const specifierPrefixes: readonly string[] =
    options.specifierPrefix === undefined
      ? []
      : typeof options.specifierPrefix === "string"
        ? [options.specifierPrefix]
        : options.specifierPrefix;
  const scanContext = cache === undefined
    ? ""
    : contentHash(JSON.stringify([
        fileKeys,
        scanNames,
        specifierPrefixes,
        options.onTokenRead !== undefined,
        [...bindings].map(([file, entries]) => [file, [...entries]]),
        accessors.map((map) => [...map]),
      ]));
  interface FileState {
    readonly file: string;
    readonly locals: FileLocals;
    readonly scanned: ScannedFile;
  }
  if (cache !== undefined) {
    for (const key of cache.scans.keys()) {
      if (!(key in files)) cache.scans.delete(key);
    }
  }
  const states: FileState[] = [];
  for (const [file, source] of Object.entries(files)) {
    const hash = contentHash(source);
    const hit = cache?.scans.get(file);
    if (hit !== undefined && hit.hash === hash && hit.context === scanContext) {
      states.push({ file, locals: hit.locals, scanned: hit.scanned });
      continue;
    }
    const parsed = parseSource(source, file);
    const scope = scopeOf(parsed);
    const locals = localsOf(parsed);
    // Definitions hold helpers, never selections: scanning them would
    // read `side()` as a primitive call when a primitive exports `side`.
    const scanned: ScannedFile = isPrimitiveFile(file)
      ? {
          unknownPrimitives: [],
          primitiveCalls: [],
          primitiveDynamics: [],
          patternCalls: [],
          patternDynamics: [],
          uiCalls: [],
          uiDynamics: [],
          iconCalls: [],
          iconDynamics: [],
        }
      : scanFile(parsed, scope, scanNames, {
          prefix: specifierPrefixes,
          files: fileKeys,
          bindings,
          global: globalBindings,
          file,
          locals: locals.locals,
          aliases: locals.aliases,
          sources: locals.sources,
          tokens: resolveTokens,
        }, options.onTokenRead !== undefined && !file.startsWith("../") && !file.includes("node_modules/"));
    cache?.scans.set(file, { hash, context: scanContext, locals, scanned });
    states.push({ file, locals, scanned });
  }
  let primitiveCss = "";
  let patternCss = "";
  const selected = new Set<string>();
  const callsByName = new Map<string, { file: string; arg: Record<string, CallValue> }[]>();
  const reportDynamicCall = (
    file: string,
    dynamic: { readonly line: number; readonly callee: string },
    what: string,
    unproven: string,
    fix: string,
  ): void => {
    diagnostics.push({
      code: "dynamic-selection",
      severity: "error",
      message: `${file}:${dynamic.line}: ${dynamic.callee}() called with a dynamic ${what} — the compiler cannot prove which ${unproven} to emit.`,
      fix,
    });
  };
  for (const entry of states) {
    const file = entry.file;
    for (const call of entry.scanned.primitiveCalls) {
      const key = definitionFor(call.fn);
      const list = callsByName.get(key) ?? [];
      list.push({ file, arg: call.arg });
      callsByName.set(key, list);
    }
    for (const unknown of entry.scanned.unknownPrimitives) {
      diagnostics.push({
        code: "unknown-primitive",
        severity: "error",
        message: `${file}:${unknown.line}: "${unknown.name}" imported from "${unknown.source}" is not a known primitive.`,
        fix: `Import a shipped primitive name, or define "${unknown.name}" in the design system.`,
      });
    }
    for (const dynamic of entry.scanned.primitiveDynamics) {
      reportDynamicCall(
        file,
        dynamic,
        "selection",
        "variants",
        `Call ${dynamic.callee} once per variant with literal selections so every used value is proven.`,
      );
    }
  }
  const reportBareHelpers = (file: string, fn: string, bare: ExpandedArg["bare"]): void => {
    for (const hit of bare) {
      diagnostics.push({
        code: "unknown-helper",
        severity: "error",
        message: `${file}: ${fn}(): "${hit.name}" is not imported — spinnaret matches helpers by import, not by name.`,
        fix: `import { ${hit.name} } from "@spinjs/spin";`,
      });
    }
  };
  const reportDynamicValues = (file: string, fn: string, dynamic: readonly string[]): void => {
    for (const path of dynamic) {
      diagnostics.push({
        code: "dynamic-selection",
        severity: "error",
        message: `${file}: ${fn}(): dynamic value for "${path}" — the compiler proves static calls only, so every value must be known at compile time.`,
        fix: `Replace "${path}" with a literal, a ternary of literals, or a module-local const.`,
      });
    }
  };
  for (const [name, primitive] of defined) {
    const selections: Record<string, string>[] = [];
    for (const { file, arg } of callsByName.get(name) ?? []) {
      const { outcomes, dynamic, bare } = expandArg(arg);
      reportBareHelpers(file, name, bare);
      const axes = new Map<string, string[]>();
      if (primitive.kind === "slot") {
        for (const [axis, values] of slotVariantAxes(primitive.def as SlotPrimitiveDef))
          axes.set(axis, [...values]);
      } else {
        for (const [axis, values] of Object.entries((primitive.def as Primitive).variants ?? {}))
          axes.set(axis, Object.keys(values));
      }
      const expandKeys: string[] = [];
      for (const key of dynamic) {
        if (key.includes(".")) continue;
        const values = axes.get(key);
        if (values === undefined) {
          const alt = closest([...axes.keys()], key);
          diagnostics.push({
            code: "unknown-variant",
            severity: "error",
            message: `${name}: unknown variant axis "${key}".`,
            fix: alt
              ? `Did you mean "${alt}"? Valid axes: ${[...axes.keys()].join(", ")}.`
              : `Valid axes: ${[...axes.keys()].join(", ")}.`,
          });
          continue;
        }
        expandKeys.push(key);
      }
      for (const outcome of outcomes) {
        const base = Object.fromEntries(
          Object.entries(outcome).filter(([, v]) => typeof v === "string"),
        ) as Record<string, string>;
        let sels = [base];
        for (const key of expandKeys) {
          const values = axes.get(key) ?? [];
          sels = sels.flatMap((s) => values.map((v) => ({ ...s, [key]: v })));
        }
        selections.push(...sels);
      }
    }
    if (selections.length === 0) continue;
    selected.add(name);
    if (primitive.kind === "slot") {
      const out = compileSlotPrimitive(
        name,
        primitive.def as SlotPrimitiveDef,
        selections,
        tokenExists,
        compileOptions,
      );
      diagnostics.push(...out.diagnostics);
      primitiveCss += out.css;
    } else {
      const out = compilePrimitive(
        name,
        primitive.def as Primitive,
        selections,
        tokenExists,
        compileOptions,
      );
      diagnostics.push(...out.diagnostics);
      primitiveCss += out.css;
    }
  }
  const seenPatterns = new Set<string>();
  for (const entry of states) {
    const file = entry.file;
    for (const call of entry.scanned.patternCalls) {
      const { outcomes, dynamic, bare } = expandArg(call.arg);
      reportBareHelpers(file, call.fn, bare);
      reportDynamicValues(file, call.fn, dynamic);
      for (const outcome of outcomes) {
        const resolved = resolveProps(call.fn, outcome as Record<string, unknown>) as Parameters<
          typeof compilePattern
        >[0];
        const out = compilePattern(resolved, knownBreakpoints, breakpoints, tokenExists);
        for (const diagnostic of out.diagnostics) {
          diagnostics.push(
            diagnostic.message.startsWith("unknown breakpoint")
              ? { ...diagnostic, message: `${file}: ${call.fn}(): ${diagnostic.message}` }
              : diagnostic,
          );
        }
        if (!seenPatterns.has(out.cls)) {
          seenPatterns.add(out.cls);
          patternCss += out.css;
        }
      }
    }
    for (const dynamic of entry.scanned.patternDynamics) {
      reportDynamicCall(
        file,
        dynamic,
        "argument",
        "styles",
        `Call ${dynamic.callee} with a literal object, a ternary of literal objects, or a module-local const so every value is proven.`,
      );
    }
  }
  let utilityCss = "";
  {
    const uiDecls: UtilityDecl[] = [];
    const reads = options.onTokenRead && new Set<string>();
    for (const entry of states) {
      const file = entry.file;
      for (const call of entry.scanned.uiCalls) {
        if (
          options.utilities !== undefined &&
          options.utilities !== "*" &&
          options.hostFile?.(file) === true
        ) {
          for (const violation of typedZoneViolationsForCalls(file, [call], options.utilities)) {
            diagnostics.push({
              code: "zone",
              severity: "error",
              message: `${file}:${violation.line}:${violation.column}: ${violation.message}`,
              fix: violation.fix,
            });
          }
        }
        const { outcomes, dynamic, bare } = expandArg(call.arg);
        reportBareHelpers(file, call.fn, bare);
        reportDynamicValues(file, call.fn, dynamic);
        for (const outcome of outcomes) {
          const { decls, rejected } = flattenUiProps(outcome as Record<string, unknown>, (value) =>
            toStyleValue(value as CallValue),
          );
          for (const path of rejected) {
            diagnostics.push({
              code: "unknown-value",
              severity: "error",
              message: `${file}: ui() "${path}" is not utility-shaped.`,
              fix: `Utilities take flat declarations, responsive maps, and states — nest and vars belong in primitives.`,
            });
          }
          if (reads && call.origin) {
            for (const decl of decls) {
              reads.clear();
              tokenRefsOf(decl.value, reads);
              for (const token of reads) {
                if (!loaded.some(({ theme }) => theme.exists(token))) continue;
                options.onTokenRead!({
                  file, ...call.origin, token, variable: cssVarName(token.split(".")),
                  property: cssPropertyName(decl.prop as CssProp),
                  utility: utilityClassName(decl), state: decl.state, breakpoint: decl.breakpoint,
                });
              }
            }
          }
          uiDecls.push(...decls);
        }
      }
      for (const dynamic of entry.scanned.uiDynamics) {
        reportDynamicCall(
          file,
          dynamic,
          "argument",
          "utilities",
          "Call ui() with a literal object so every declaration is proven.",
        );
      }
    }
    utilityCss = compileUtilities(
      uiDecls,
      breakpoints,
      tokenExists,
      diagnostics,
      compileOptions,
    ).css;
  }
  let iconCss = "";
  {
    const seenIcons = new Set<string>();
    for (const entry of states) {
      const file = entry.file;
      for (const call of entry.scanned.iconCalls) {
        const name = call.arg["name"];
        const style = call.arg["style"];
        const size = call.arg["size"];
        if (options.icons === undefined) {
          diagnostics.push({
            code: "unknown-value",
            severity: "error",
            message: `${file}: icon() needs a brand icon map — the project serves no icons.json.`,
            fix: `Add spin/<brand>/icons.json, or pass icons explicitly.`,
          });
          continue;
        }
        const out = compileIcon(
          file,
          typeof name === "string" ? name : "",
          typeof style === "string" ? style : undefined,
          typeof size === "string" ? size : undefined,
          options.icons,
        );
        diagnostics.push(...out.diagnostics);
        if (out.css !== "" && !seenIcons.has(out.cls)) {
          seenIcons.add(out.cls);
          iconCss += out.css;
          tokenExists(`icon.${typeof size === "string" ? size : "md"}`);
        }
      }
      for (const dynamic of entry.scanned.iconDynamics) {
        reportDynamicCall(
          file,
          dynamic,
          "argument",
          "glyph",
          "Call icon() with a literal name so the glyph is proven.",
        );
      }
    }
  }
  const reachabilityCss = pageDefaults + primitiveCss + patternCss + iconCss + utilityCss;
  const fontResults =
    options.emitTheme === true
      ? Object.entries(themes).map(([name, doc]) => {
          const result = readFonts(doc as Record<string, unknown>);
          const reachable = reachabilityFor({
            document: doc as ThemeDocument,
            usedPaths: usedTokens,
            emittedCss: reachabilityCss,
          });
          return {
            name,
            result,
            fonts: result.fonts.filter((font) => reachable.declarationAllowed(font)),
          };
        })
      : [];
  for (const { result } of fontResults) {
    for (const issue of result.issues) {
      diagnostics.push({
        code: "bad-font",
        severity: "error",
        message: `theme: ${issue.path}: ${issue.message}`,
        fix: `Declare fonts as { family, src } or { family, source } entries under $extensions.spin.fonts.`,
      });
    }
  }
  const describeFontSource = (font: FontDeclaration): string =>
    "source" in font
      ? `fontsource/${font.source.id}@${font.source.release}/${font.source.file}`
      : font.src;
  const faceOwners = new Map<string, { theme: string; source: string; sourceLabel: string }>();
  for (const { name, fonts } of fontResults) {
    for (const font of fonts) {
      const face = fontFaceSignature(font);
      const source = fontSourceSignature(font);
      const sourceLabel = describeFontSource(font);
      const existing = faceOwners.get(face);
      if (existing === undefined) {
        faceOwners.set(face, { theme: name, source, sourceLabel });
        continue;
      }
      if (existing.source === source) continue;
      diagnostics.push({
        code: "font-collision",
        severity: "error",
        message: `font: "${font.family}" face (weight ${font.weight ?? "400"}, style ${
          font.style ?? "normal"
        }${font.unicodeRange === undefined ? "" : ", unicode-range set"}) is claimed by theme "${
          existing.theme
        }" (${existing.sourceLabel}) and theme "${name}" (${sourceLabel}).`,
        fix: `Use one source for that CSS face, or distinguish the faces by weight, style, subset or unicode-range.`,
      });
    }
  }
  const allFonts = fontResults.flatMap(({ fonts }) => fonts);
  const fontsCss = options.emitTheme === true ? fontFaces({ fonts: allFonts, issues: [] }) : "";
  const managedFonts = options.emitTheme === true ? uniqueManagedFonts(allFonts) : [];
  const themeCss =
    options.emitTheme === true && loaded.length > 0
      ? `@layer theme{${pageDefaults}${generateThemeCss(
          Object.fromEntries(
            loaded.map(({ name, theme }) => [name, pruneTokens(theme.tree, usedTokens)]),
          ),
          {
            rootTheme: options.emitRootTheme === false ? undefined : loaded[0]!.name,
            modes: Object.fromEntries(
              Object.entries(themes).map(([name, doc]) => [
                name,
                themeModes(doc as Record<string, unknown>),
              ]),
            ),
          },
        )}}`
      : "";
  const violations: Violation[] = diagnostics
    .filter((d) => d.severity === "violation")
    .map((d) => ({ file: "primitive", line: 0, kind: d.code, text: d.message, fix: d.fix }));
  for (const [file, source] of Object.entries(files)) {
    violations.push(...scanSource(source, file));
  }
  const result = gate(diagnostics, violations, mode);
  const motionCss = usesMotion ? REDUCED_MOTION_CSS : "";
  const floor = options.emitReset === false ? "" : RESET_CSS;
  const hidden = options.emitReset === false ? "" : HIDDEN_CSS;
  return {
    css:
      `@layer ${LAYER_ORDER};` +
      fontsCss +
      themeCss +
      floor +
      primitiveCss +
      patternCss +
      iconCss +
      utilityCss +
      motionCss +
      hidden,
    diagnostics,
    violations: result.violations,
    fail: result.fail,
    keyframes: [...usedKeyframes].sort(),
    managedFonts,
  };
}
