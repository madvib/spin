/**
 * Shared vocabulary for @spinjs/dev/theme: the closed `TOKEN_TYPES`
 * vocabulary, and the tree/option shapes every pipeline stage speaks.
 * `path` is a node's DTCG identity — its full dotted path from the root.
 */

/** Every `$type` a Spin token may declare. */
export const TOKEN_TYPES = [
  "color",
  "boolean",
  "dimension",
  "fontFamily",
  "fontWeight",
  "duration",
  "cubicBezier",
  "number",
  "strokeStyle",
  "border",
  "transition",
  "shadow",
  "gradient",
  "typography",
  // No DTCG counterpart; a closed keyword set validated in `validate.ts`.
  "textTransform",
  "calc",
] as const;

/** Closed set of design-token types. */
export type TokenType = (typeof TOKEN_TYPES)[number];

/** A namespace of tokens. */
export interface TokenGroup {
  kind: "group";
  /** Final path segment — `color` for the group at `['color']`. */
  name: string;
  /** Full dotted path from the document root. */
  path: string[];
  /**
   * The group's own `$type`; the default for tokens below it that declare
   * none (DTCG 2025.10 §6.7: the closest parent group with a `$type` wins).
   */
  type?: TokenType;
  description?: string;
  children: TokenNode[];
}

/** A single design token. The unit of CSS emission. */
export interface TokenLeaf {
  kind: "token";
  name: string;
  /** Full dotted path from the document root — `['color', 'brand']`. */
  path: string[];
  /** Declared `$type`. Always a member of `TOKEN_TYPES`. */
  type: TokenType;
  /** `$value`. Aliases are kept as written: `'{color.primary}'`. */
  value: unknown;
  /** Per-mode values beside the base value, keyed by mode name. */
  modes?: Record<string, unknown>;
  description?: string;
}

export type TokenNode = TokenGroup | TokenLeaf;

/** A parsed token document: its top-level groups and tokens. */
export type TokenTree = TokenNode[];

/** Parse is total — failure is returned as data, never thrown. */
export type ParseResult =
  | { ok: true; tree: TokenTree }
  | { ok: false; error: string };

/** Aliases inlined, plus what could not be. See `resolve.ts`. */
export interface ResolvedTokenTree {
  /** A deep copy of the input with every resolvable alias replaced. */
  tree: TokenTree;
  /** Each alias cycle, as the DTCG paths that form it. */
  cycles: string[][];
  /** Paths whose alias points at a token that does not exist. */
  unresolved: string[];
}

/** One thing wrong with a tree. */
export interface ValidationIssue {
  /** DTCG dotted path — `''` for the document as a whole. */
  path: string;
  message: string;
}

/** Result of `validateTokens`. */
export interface ValidationReport {
  /** True when there are no issues at all. */
  valid: boolean;
  issues: ValidationIssue[];
}

/** Options for `validateTokens`. */
export interface ValidateOptions {
  /**
   * DTCG dotted paths that must exist. An entry is satisfied by a group or
   * token at exactly that path; matching is on the full path, never a leaf name.
   */
  required?: readonly string[];
  /**
   * Modes the document serves. A served mode without an override falls back
   * to base values; a value written for an unserved mode is never shown.
   */
  modes?: readonly ("light" | "dark")[];
}

/** Options for CSS emission. */
export interface CssOptions {
  /** A partial preview sheet must inherit the full theme's mode inventory. */
  omitModeList?: boolean;
  /** Selector the base block is written under. Defaults to `:root`. */
  selector?: string;
  /** Prepended to every custom property name: prefix `p` -> `--p-color-brand`. */
  prefix?: string;
  /** One indent level. Defaults to two spaces. */
  indent?: string;
  /**
   * A theme whose variables are also written under `:root` — custom
   * properties cannot inherit upward from `[data-theme]`.
   */
  rootTheme?: string;
  /**
   * The modes each theme serves, as its root `modes` field declares them;
   * `--spin-modes` carries the declaration. Absent themes keep the
   * structural derivation.
   */
  modes?: Record<string, readonly ("light" | "dark")[]>;
  /**
   * Named palette facets, each under its own `[data-palette]` selector after
   * every `[data-theme]` block; a facet carries only the leaves it states.
   */
  palettes?: Record<string, TokenTree>;
  /** Modes each palette facet serves, parallel to `modes` for themes. */
  paletteModes?: Record<string, readonly ("light" | "dark")[]>;
  /**
   * Named spacing facets, each under its own `[data-spacing]` selector after
   * the palettes; spacing facets never carry mode blocks.
   */
  spacings?: Record<string, TokenTree>;
}

/**
 * A theme document, as authored. `Record<string, unknown>` so a parsed token
 * tree (an array) is rejected at compile time; anything `JSON.parse`
 * produces structurally fits.
 */
export type ThemeDocument = Record<string, unknown>;
