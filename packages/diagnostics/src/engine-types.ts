/**
 * Engine answer shapes + `fallbackAnswers`.
 *
 * Moved here at the preset's deletion: the checks and the recipe filler
 * both live diagnostics-side now, so the shapes live here too. They still
 * describe the string world the residual strings (teaching specimens,
 * consumer scaffolds) speak — families with members, primitives with
 * scopes, surfaces with declarations — filled from the frozen vocabulary
 * where the strings still need judging, silent everywhere else.
 */
import type { TokenZone } from "@spinjs/theme";

/**
 * An element above the one being read.
 *
 * The shape is the one the core already reads, so the two fit without either
 * naming the other.
 */
export interface Ancestor {
  readonly tag: string | undefined;
  readonly classes: readonly string[];
}

/**
 * What the theme puts on elements and classes.
 *
 * The surfaces are read once per project and kept: a lint run visits the
 * same elements over and over, and re-running the rules for every class
 * attribute would cost more than the lint itself.
 */
export interface Surfaces {
  /**
   * The declarations the theme puts on an element, given where it sits and
   * what it wears.
   *
   * An element inside a document column is painted differently from the same
   * element outside one, so the chain of ancestors is part of the question.
   * And an element that wears a VARIANT is painted differently from the same
   * element that does not: the variant speaks over the base, so the classes
   * the element carries are part of the question too.
   */
  element(
    tag: string,
    ancestors: readonly Ancestor[],
    classes?: readonly string[],
  ): ReadonlyMap<string, string>;
  /** The declarations a class sets. */
  utility(cls: string): ReadonlyMap<string, string>;
  /**
   * The classes among these that paint the element.
   *
   * A primitive's variants are classes an author types on its own element —
   * and some of the classes a primitive declares are not: the icon slot is a
   * class on a CHILD, so it is a class the vocabulary knows and not a
   * variant of the element. The rules are asked which is which: a variant
   * paints the element because its selector names the element.
   */
  variants(tag: string, classes: readonly string[]): readonly string[];
  /**
   * The declarations the element's own variants set on it.
   *
   * A variant is how a primitive is told to change, so what it sets is the
   * element's look and not the base's: a button that wears `bare` has no fill
   * and no edge, whatever the base said. The declarations are read from the
   * rules, so a variant cannot claim a decision its rule does not make.
   */
  worn(
    tag: string,
    ancestors: readonly Ancestor[],
    classes: readonly string[],
  ): ReadonlyMap<string, string>;
}

/**
 * Where a primitive's painting lands.
 *
 * - **global** — the element is painted wherever it is.
 * - **descendant** — the element is painted only inside the primitive's own
 *   element.
 */
export type Placement = "global" | "descendant";

/**
 * What a primitive paints, as the lint reads it.
 */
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
  /**
   * The variants the primitive declares.
   *
   * A variant is a class the author types on the primitive's OWN element —
   * the card's variants belong to the card, not to the title the card
   * paints — so the rule that names a variant asks whether the painted
   * element IS the primitive before it names one.
   */
  readonly variants: readonly string[];
}

/** One family of utilities the engine produces: the group's id and its members. */
export interface UtilityFamily {
  /** The catalog group, e.g. `background`. Tiers and decisions key off it. */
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

/**
 * What a caller states about the documents it hands over.
 *
 * Composed themes owe the full contract (the default); fragments owe
 * nothing — a documentation specimen's layer is read for what it says, not
 * for what the language beside it already declares. Callers state which.
 */
export interface SurfacesOptions {
  /** The dotted paths every document must declare. Defaults to the full contract. */
  readonly required?: readonly string[];
}

/**
 * No answers: the engine was never asked.
 *
 * A host that cannot fill the engine's answers (a unit test walking one
 * rule, a linter run before warmup) gets empty families, no primitives,
 * and silent surfaces — and the checks abstain rather than guess, the
 * same way they treat an unreadable vocabulary.
 */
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
