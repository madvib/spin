/** Engine answer shapes + `fallbackAnswers`. */
import type { TokenZone } from "@spinjs/theme";

/** An element above the one being read. */
export interface Ancestor {
  readonly tag: string | undefined;
  readonly classes: readonly string[];
}

/** What the theme puts on elements and classes. */
export interface Surfaces {
  /** Declarations the theme puts on an element in this ancestor chain, wearing these classes. */
  element(
    tag: string,
    ancestors: readonly Ancestor[],
    classes?: readonly string[],
  ): ReadonlyMap<string, string>;
  /** The declarations a class sets. */
  utility(cls: string): ReadonlyMap<string, string>;
  /** The classes among these that paint the element itself (not a child slot). */
  variants(tag: string, classes: readonly string[]): readonly string[];
  /** The declarations the element's own variants set on it. */
  worn(
    tag: string,
    ancestors: readonly Ancestor[],
    classes: readonly string[],
  ): ReadonlyMap<string, string>;
}

/** Where a primitive's painting lands: on the element itself, or only inside its own element. */
export type Placement = "global" | "descendant";

/** What a primitive paints, as the lint reads it. */
export interface ScopeFact {
  /** The primitive that paints it. */
  readonly primitive: string;
  /** The element the primitive is: the tag (or class) it claims. */
  readonly self: string;
  /** The tag of the painted element. */
  readonly tag: string;
  /** Where the painted element has to sit for the primitive to paint it. */
  readonly where: Placement;
  /** The decisions the primitive owns for it. */
  readonly owns: readonly string[];
  /** Variants declared on the primitive's own element. */
  readonly variants: readonly string[];
}

/** One family of utilities the engine produces: the group's id and its members. */
export interface UtilityFamily {
  /** The catalog group, e.g. `background`. */
  readonly id: string;
  /** Theme-derived tier for this utility family (`variants` omits it). */
  readonly tier?: TokenZone;
  /** Every utility the family produces. */
  readonly utilities: readonly string[];
}

/** The primitives the engine claims: tags, what each paints, and their variants. */
export interface ClaimedPrimitives {
  /** What each primitive paints, as the checks read it. */
  readonly scopes: readonly ScopeFact[];
  /** The classes the primitives define themselves. */
  readonly variants: ReadonlySet<string>;
}

/** Everything the checks ask the engine, answered. */
export interface EngineAnswers {
  /** The utility families the engine produces. */
  readonly families: readonly UtilityFamily[];
  /** The primitives the engine claims. */
  readonly primitives: ClaimedPrimitives;
  /** What the theme puts on elements, and what a class sets. */
  readonly surfaces: Surfaces;
  /** `--`-prefixed custom properties declared by the project's active themes. */
  readonly cssVars: ReadonlySet<string>;
  /** `--`-prefixed custom properties declared by shipped Spin themes/schema. */
  readonly optionalCssVars: ReadonlySet<string>;
}

/** What a caller states about the documents it hands over. */
export interface SurfacesOptions {
  /** The dotted paths every document must declare. Defaults to the full contract. */
  readonly required?: readonly string[];
}

/** No answers: empty families, no primitives, silent surfaces; the checks abstain. */
export function fallbackAnswers(): EngineAnswers {
  return {
    families: [],
    primitives: { scopes: [], variants: new Set() },
    surfaces: {
      element: () => new Map(),
      utility: () => new Map(),
      variants: () => [],
      worn: () => new Map(),
    },
    cssVars: new Set(),
    optionalCssVars: new Set(),
  };
}
