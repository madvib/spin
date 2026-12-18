// Slot primitives: multi-part primitives (sva-shaped). Each slot is a
// single primitive; selections validate once against the union of axes
// and apply where declared. All slots emit when the primitive is used.
import {
  compilePrimitive,
  type Compiled,
  type CompileOptions,
  type PropTrace,
} from "./compiler.ts";
import { type Diagnostic, closest } from "./diagnostics.ts";
import type { Primitive, StyleDecls } from "./schema.ts";

/** The root slot is the component itself: bare name, like a plain primitive. */
const slotName = (name: string, slot: string): string =>
  slot === "root" ? name : `${name}-${slot}`;

/** The selection entries a slot declares; undeclared axes never reach it. */
const declaredEntries = (
  def: Omit<Primitive, "defaultVariants">,
  selection: Record<string, string>,
): [string, string][] => {
  const declared = new Set(Object.keys(def.variants ?? {}));
  return Object.entries(selection).filter(([axis]) => declared.has(axis));
};

export interface SlotPrimitiveDef {
  readonly slots: Record<string, Omit<Primitive, "defaultVariants">>;
  readonly defaultVariants?: Record<string, string>;
}

export interface CompiledSlots {
  readonly css: string;
  readonly diagnostics: Diagnostic[];
  readonly slots: Record<string, string[]>;
  readonly trace: Record<string, PropTrace[]>;
}

/** Variant axes across every slot: the union selections validate against. */
export function slotVariantAxes(definition: SlotPrimitiveDef): Map<string, Set<string>> {
  const axes = new Map<string, Set<string>>();
  for (const slot of Object.values(definition.slots)) {
    for (const [axis, values] of Object.entries(slot.variants ?? {})) {
      let set = axes.get(axis);
      if (!set) {
        set = new Set();
        axes.set(axis, set);
      }
      for (const value of Object.keys(values)) set.add(value);
    }
  }
  return axes;
}

export function compileSlotPrimitive(
  name: string,
  definition: SlotPrimitiveDef,
  selections: Record<string, string>[],
  tokenExists: (path: string) => boolean,
  options: CompileOptions = {},
): CompiledSlots {
  const diagnostics: Diagnostic[] = [];
  const axes = slotVariantAxes(definition);
  const proven: Record<string, string>[] = [];
  for (const selection of selections) {
    const full: Record<string, string> = { ...definition.defaultVariants };
    let ok = true;
    for (const [axis, value] of Object.entries(selection)) {
      const values = axes.get(axis);
      if (!values) {
        const alt = closest([...axes.keys()], axis);
        diagnostics.push({
          code: "unknown-variant",
          severity: "error",
          message: `${name}: unknown variant axis "${axis}".`,
          fix: alt ? `Did you mean "${alt}"?` : `Valid axes: ${[...axes.keys()].join(", ")}.`,
        });
        ok = false;
        continue;
      }
      if (!values.has(value)) {
        const alt = closest([...values], value);
        diagnostics.push({
          code: "unknown-value",
          severity: "error",
          message: `${name}: unknown value "${value}" for "${axis}".`,
          fix: alt
            ? `Did you mean "${alt}"? Valid: ${[...values].join(", ")}.`
            : `Valid: ${[...values].join(", ")}.`,
        });
        ok = false;
        continue;
      }
      full[axis] = value;
    }
    if (ok) proven.push(full);
  }
  let css = "";
  const slots: Record<string, string[]> = {};
  const trace: Record<string, PropTrace[]> = {};
  for (const [slot, def] of Object.entries(definition.slots)) {
    const scoped = proven.map((selection) => Object.fromEntries(declaredEntries(def, selection)));
    const compiled: Compiled = compilePrimitive(
      slotName(name, slot),
      { ...def, defaultVariants: undefined },
      scoped,
      tokenExists,
      options,
    );
    diagnostics.push(...compiled.diagnostics);
    css += compiled.css;
    slots[slot] = compiled.classes;
    for (const [key, value] of Object.entries(compiled.trace)) trace[`${slot}:${key}`] = value;
  }
  return { css, diagnostics, slots, trace };
}

export type SlotClasses = Record<string, string>;

export type CallableSlotPrimitive<Selection = Record<string, string>, Classes = SlotClasses> =
  ((sel?: Selection) => Classes) & {
  readonly definition: SlotPrimitiveDef;
  readonly primitiveName: string;
};

// Distribute over slots: an axis or value may be defined on just one of them.
type Axes<Slot> = Slot extends { variants: infer V } ? keyof V : never;
type Values<Slot, Axis> = Slot extends { variants: infer V }
  ? Axis extends keyof V ? keyof V[Axis] & string : never
  : never;
type SlotSelection<Slot> = [Axes<Slot>] extends [never]
  ? Record<string, never>
  : { [Axis in Axes<Slot>]?: Values<Slot, Axis> };

export function defineSlotPrimitive<S extends SlotPrimitiveDef["slots"]>(
  name: string,
  definition: SlotPrimitiveDef & { readonly slots: S },
): CallableSlotPrimitive<SlotSelection<S[keyof S]>, Record<keyof S, string>> {
  const fn = ((sel: Record<string, string> = {}) => {
    const full = { ...definition.defaultVariants, ...sel };
    const out: Record<string, string> = {};
    for (const slot of Object.keys(definition.slots)) {
      const picked = declaredEntries(definition.slots[slot]!, full);
      out[slot] = [
        slotName(name, slot),
        ...picked.map(([axis, value]) => `${slotName(name, slot)}--${axis}-${value}`),
      ].join(" ");
    }
    return out;
  }) as CallableSlotPrimitive<SlotSelection<S[keyof S]>, Record<keyof S, string>>;
  (fn as { definition: SlotPrimitiveDef }).definition = definition;
  (fn as { primitiveName: string }).primitiveName = name;
  return fn;
}

export type { StyleDecls };
