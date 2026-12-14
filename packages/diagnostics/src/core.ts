/**
 * The checks' contract: facts, findings, and the normalized code view.
 *
 * Invariant: nothing here imports a linter, reads a file, or knows
 * what a theme document looks like.
 */

import type { Tier } from "./tiers.ts";
import type { Decision } from "./properties.ts";
import type { Surfaces } from "./surface.ts";
import type { ScopeFact } from "./engine-types.ts";

/** Where a finding sits: the start of the node that caused it. */
export interface Position {
  readonly line: number;
  readonly column: number;
}

/**
 * A text edit in source offsets. `file` defaults to the finding's own.
 */
export interface TextEdit {
  readonly range: readonly [number, number];
  readonly text: string;
  readonly file?: string;
}

/** What a rule found. `messageId`/`data` fill the rule's message template. */
export interface Finding {
  /** The message id — the rule's public vocabulary. */
  readonly messageId: string;
  /** The values the message template interpolates. */
  readonly data: Record<string, string>;
  /** Where the finding is. */
  readonly position: Position;
  /** The edit that settles the finding, when the finding has one. */
  readonly fix?: TextEdit;
  /** The repair, in the rule's own words; not a message-template value. */
  readonly remedy?: string;
  /** Overrides the rule's default severity when present. */
  readonly severity?: "error" | "warning";
}

/** The facts the decisions are made from. A provider fills this in. */
export interface Facts {
  /** False means the rules abstain rather than guess. */
  readonly readable: boolean;
  /** Every class the vocabulary can produce. */
  readonly utilities: ReadonlySet<string>;
  /** The classes the primitives define themselves. */
  readonly variants: ReadonlySet<string>;
  /** What each primitive paints, and what it decides for each element. */
  readonly scopes: readonly ScopeFact[];
  /** The tier of each utility, by the catalog group that produces it. */
  readonly tiers: ReadonlyMap<string, Tier>;
  /** The decision each utility makes, by its name. */
  readonly paints: ReadonlyMap<string, Decision>;
  /** The prefixes a variant carries: `hover:`, `md:`, … */
  readonly prefixes: ReadonlySet<string>;
  /** The colours the themes declare. */
  readonly colors: ReadonlySet<string>;
  /** The inks among them — the colours named `on-…`. */
  readonly inks: ReadonlySet<string>;
  /** The theme's own values, by custom property name. */
  readonly values: ReadonlyMap<string, string>;
  /** The theme's token paths, by custom property name. */
  readonly paths: ReadonlyMap<string, string>;
  /** What the theme puts on elements, and what a class sets. Read by running the preset's own rules. */
  readonly surfaces: Surfaces;
  /** The project's own component tags beyond the primitives' claimed scopes. */
  readonly components: readonly string[];
  /** The icon collections the project declares, across its brands and config. Empty means unenforced. */
  readonly iconCollections: ReadonlySet<string>;
  /** The saved glyphs the project holds, as the `i-<collection>-<name>` classes that name them. */
  readonly savedIcons: ReadonlySet<string>;
}


/**
 * How much the semantic rules report.
 *
 * - `strict` — skin, structure and spacing all count as painting over the
 *   element's own decision. The default, and the strictest reading.
 * - `balanced` — only skin counts. A type size on a text element is a
 *   decision about content, and a project that wants it free says so.
 * - `lenient` — none of it counts. The rules stand down; the closed
 *   vocabulary still speaks.
 */
export type Strictness = "strict" | "balanced" | "lenient";

/**
 * Which tags the semantic rules treat as semantic.
 *
 * - `all` — every tag the markup writes. The default.
 * - `native` — only the elements HTML defines.
 * - `spin` — only spin's own elements: the tags the primitives claim that
 *   HTML does not define. A component is neither — the theme says nothing
 *   about what a component renders.
 * - `none` — no tag is semantic, and the rules say nothing.
 */
export type SemanticTags = "all" | "native" | "spin" | "none";

/** The dial the semantic rules read. */
export interface SemanticOptions {
  readonly strictness: Strictness;
  readonly semanticTags: SemanticTags;
}

/**
 * Defaults: `native`, because the lint cannot say what a component tag
 * renders. Projects opt into `spin` for their own components.
 */
export const DEFAULT_SEMANTIC_OPTIONS: SemanticOptions = {
  strictness: "strict",
  semanticTags: "native",
};

/** The classes of one element, and where it sits. */
export interface ClassFacts {
  /** The element's tag, when the attribute is on one. */
  readonly tag: string | undefined;
  /** The classes, split. */
  readonly classes: readonly string[];
  /**
   * Where each class sits in the source.
   *
   * A fix has to say WHICH text to remove, and the offsets are the only
   * thing that says so. An adapter that cannot supply them reports the
   * finding without an edit — the finding is still true, and the author can
   * still drop the class by hand.
   */
  readonly tokens?: readonly ClassToken[];
  /** Full attribute range (including leading whitespace when present), for dropping empty class attributes. */
  readonly attributeRange?: readonly [number, number];
  /**
   * The elements above this one, nearest first.
   *
   * The scope of a primitive is a place, and a place is a chain: an element
   * is inside a document column only if the column is above it. An adapter
   * that cannot see the chain says nothing about the descendants, and the
   * rule stands down rather than guess.
   */
  readonly ancestors?: readonly AncestorFacts[];
  /** Where the attribute starts. */
  readonly position: Position;
}

/** One class, and where it sits in the source's offsets. */
export interface ClassToken {
  /** The class's name. */
  readonly name: string;
  /** The class's own range in the source. */
  readonly range: readonly [number, number];
  /** Whether a space sits before the class in the list. */
  readonly spaceBefore: boolean;
  /** Whether a space sits after the class in the list. */
  readonly spaceAfter: boolean;
}

/** One element above the one being read. */
export interface AncestorFacts {
  /** The ancestor's tag, when it has one. */
  readonly tag: string | undefined;
  /** The classes the ancestor carries. */
  readonly classes: readonly string[];
}

/** One string literal, and where it sits. */
export interface LiteralFacts {
  readonly text: string;
  readonly position: Position;
}

// Every check, beside this contract in its own module.
export { checkClosedVocabulary } from "./closed-vocabulary.ts";
export { checkNoHandwrittenTokens } from "./pairing.ts";
export { coreName, replacementOf } from "./semantic.ts";
export type { Ancestor } from "./surface.ts";
export type { Placement, ScopeFact } from "./engine-types.ts";
