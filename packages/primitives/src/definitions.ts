// The shipped primitive definitions, imported once: the set compileProject
// seeds every build with (projects override by name) and the catalog
// summarizes. Node-side: definition modules run at import.
import * as prims from "./primitives/index.ts";
import type { Primitive, SlotPrimitiveDef } from "@spinjs/spinnaret";

export interface PrimitiveDefinition {
  readonly name: string;
  readonly kind: "primitive" | "slot";
  readonly def: Primitive | SlotPrimitiveDef;
}

export { PRIMITIVE_REGISTRY as PRIMITIVES } from "./primitives/registry.gen.ts";
import { PRIMITIVE_REGISTRY } from "./primitives/registry.gen.ts";

let cached: readonly PrimitiveDefinition[] | undefined;

/** The shipped definitions, read lazily: `.definition` access happens here, after every module loaded. */
export function primitiveDefinitions(): readonly PrimitiveDefinition[] {
  if (cached !== undefined) return cached;
  const barrel = prims as unknown as Record<
    string,
    { readonly definition: Primitive | SlotPrimitiveDef }
  >;
  cached = PRIMITIVE_REGISTRY.map((row) => {
    const def = barrel[row.exportName]!.definition;
    return {
      name: row.name,
      kind: "slots" in def ? "slot" : "primitive",
      def,
    };
  });
  return cached;
}
