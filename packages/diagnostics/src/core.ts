/**
 * The checks' contract: facts, findings, and the normalized code view.
 *
 * Invariant: nothing here imports a linter, reads a file, or knows
 * what a theme document looks like.
 */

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

/** The typed, theme-derived facts the surviving checks read. */
export interface Facts {
  /** False means the rules abstain rather than guess. */
  readonly readable: boolean;
  /** Literal classes the project's primitives/animation layer actually name. */
  readonly utilities: ReadonlySet<string>;
  /** The classes the primitives or animation layer define themselves. */
  readonly variants: ReadonlySet<string>;
  /** The prefixes a variant carries: `hover:`, `md:`, … */
  readonly prefixes: ReadonlySet<string>;
  /** The theme's own values, by custom property name. */
  readonly values: ReadonlyMap<string, string>;
  /** The theme's token paths, by custom property name. */
  readonly paths: ReadonlyMap<string, string>;
  /** The icon collections the project declares, across its brands and config. Empty means unenforced. */
  readonly iconCollections: ReadonlySet<string>;
  /** The saved glyphs the project holds, as the `i-<collection>-<name>` classes that name them. */
  readonly savedIcons: ReadonlySet<string>;
}

/** How much semantic checking a project asks for. */
export type Strictness = "strict" | "balanced" | "lenient";

/** Which tags semantic rules would treat as semantic. */
export type SemanticTags = "all" | "native" | "spin" | "none";

/** The dial semantic rules read. */
export interface SemanticOptions {
  readonly strictness: Strictness;
  readonly semanticTags: SemanticTags;
}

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

/** One string literal, and where it sits. */
export interface LiteralFacts {
  readonly text: string;
  readonly position: Position;
}

// Every check, beside this contract in its own module.
export { checkClosedVocabulary } from "./closed-vocabulary.ts";
export { checkNoHandwrittenTokens } from "./pairing.ts";
export { coreName, replacementOf } from "./semantic.ts";
