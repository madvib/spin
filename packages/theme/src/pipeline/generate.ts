/**
 * Token tree -> CSS. Aliases emit as `var()` references (never inlined), so a
 * theme switch is a selector swap, not a rebuild. `$modes` overrides emit
 * under `<selector>[data-mode="<mode>"]`.
 */

import { aliasTarget, cssVarName, indexTree, lookupNode, TOKEN_REFERENCE, type TokenIndex } from "./resolve.ts";
import type { CssOptions, TokenGroup, TokenLeaf, TokenNode, TokenTree } from "./types.ts";

interface Block {
  selector: string;
  /** `[custom property, value]` in emission order. */
  declarations: [string, string][];
}

/**
 * CSS custom property for a token path.
 * `['color','brand']` with prefix `p` -> `--p-color-brand`.
 */
export { cssVarName } from "./resolve.ts";

const IDENT = /^[A-Za-z_$][\w$]*$/;
const NUMERIC = /^[0-9]+$/;
const SPIN_MODES_VAR = "--spin-modes";

/** The `--spin-modes` value: declared modes, else `light` plus `dark` when a dark block exists. */
function modesValue(declared: string | undefined, dark: Block | undefined): string {
  return declared !== undefined && declared.length > 0
    ? declared
    : dark !== undefined && dark.declarations.length > 0
      ? "light dark"
      : "light";
}

/**
 * Render a raw value — a leaf's `$value` or one of its `$modes` entries — as
 * CSS text. Same rules either way, so a token's base and its dark value are
 * indistinguishable to the stylesheet.
 */
function valueAsCss(value: unknown, index: TokenIndex, prefix?: string): string {
  const target = aliasTarget(value);
  if (target !== null) {
    const referenced = lookupNode(index, target);
    if (referenced === null) return `{${target}}`;
    return `var(${cssVarName(referenced.path, prefix)})`;
  }
  if (typeof value === "string") {
    // A formula names its inputs as references: every `{path}` inside the
    // string resolves to its variable, so renames flow through and unknown
    // paths stay visible as braces rather than silently becoming vars.
    if (!value.includes("{")) return value;
    return value.replace(TOKEN_REFERENCE, (match, path: string) => {
      const referenced = lookupNode(index, path.trim());
      if (referenced === null) return match;
      return `var(${cssVarName(referenced.path, prefix)})`;
    });
  }
  if (typeof value === "number") return String(value);
  // Booleans project as flags (`1`/`0`), never omitted: a declared `false`
  // must override an inherited truth, and only absence means undecided.
  if (typeof value === "boolean") return value ? "1" : "0";
  return JSON.stringify(value);
}

/** Split a tree into its base block and its two mode blocks. */
function collectBlocks(
  tree: TokenTree,
  selector: string,
  prefix: string | undefined,
  darkSelector: string,
  lightSelector: string,
): Block[] {
  const index = indexTree(tree);
  const base: Block = { selector, declarations: [] };
  const light: Block = { selector: lightSelector, declarations: [] };
  const dark: Block = { selector: darkSelector, declarations: [] };

  for (const node of tree) {
    collectLeaves(node, index, prefix, base, light, dark);
  }

  return [base, light, dark];
}

function collectLeaves(
  node: TokenNode,
  index: TokenIndex,
  prefix: string | undefined,
  into: Block,
  light: Block | undefined,
  dark: Block | undefined,
): void {
  if (node.kind === "token") {
    const name = cssVarName(node.path, prefix);
    into.declarations.push([name, valueAsCss(node.value, index, prefix)]);
    for (const [mode, block] of [
      ["light", light],
      ["dark", dark],
    ] as const) {
      const modeValue = node.modes?.[mode];
      if (modeValue !== undefined && block !== undefined) {
        block.declarations.push([name, valueAsCss(modeValue, index, prefix)]);
      }
    }
    return;
  }
  for (const child of node.children ?? []) {
    collectLeaves(child, index, prefix, into, light, dark);
  }
}

function renderBlock(block: Block, indent: string): string {
  const body = block.declarations
    .filter(([, value]) => value !== "")
    .map(([name, value]) => `${indent}${name}: ${value};`)
    .join("\n");
  return `${block.selector} {\n${body}\n}`;
}

/**
 * Generate the stylesheet for one token tree.
 *
 * Emits the base block under `opts.selector` (default `:root`), and beside it
 * the mode blocks: `<selector>[data-mode="light"]` for the values a token
 * restates for the light mode, `<selector>[data-mode="dark"]` for the dark
 * ones. Empty blocks are omitted, so a document that restates nothing for a
 * mode ships no block for it.
 */
export function generateCss(tree: TokenTree, opts: CssOptions = {}): string {
  const indent = opts.indent ?? "  ";
  const selector = opts.selector ?? ":root";
  const blocks = collectBlocks(
    tree,
    selector,
    opts.prefix,
    `${selector}[data-mode="dark"]`,
    `${selector}[data-mode="light"]`,
  );
  const base = blocks[0];
  if (base !== undefined) {
    base.declarations.unshift([SPIN_MODES_VAR, modesValue(undefined, blocks[2])]);
  }
  const tokenCss = blocks
    .filter((block) => block.declarations.length > 0)
    .map((block) => renderBlock(block, indent))
    .join("\n\n");
  return tokenCss;
}

/**
 * Generate one stylesheet covering several named themes. Order is the
 * contract: root defaults, themes, palette facets, then spacing facets —
 * equal-specificity axes compose only if facets come last so they win ties.
 */
export function generateThemeCss(themes: Record<string, TokenTree>, opts: CssOptions = {}): string {
  const indent = opts.indent ?? "  ";
  const chunks: string[] = [];

  // Root theme first, under `:where()` (zero specificity): a theme in force
  // must beat it, and an unoverridden mode falls back to the theme's base.
  if (opts.rootTheme !== undefined && themes[opts.rootTheme] !== undefined) {
    const names = Object.keys(themes).join(" ");
    chunks.push(`:where(:root) {\n${indent}--spin-themes: ${names};\n}`);
    for (const block of collectBlocks(
      themes[opts.rootTheme] as TokenTree,
      ":where(:root)",
      opts.prefix,
      ':where(:root[data-mode="dark"])',
      ':where(:root[data-mode="light"])',
    )) {
      if (block.declarations.length === 0) continue;
      chunks.push(renderBlock(block, indent));
    }
  }

  for (const name of Object.keys(themes)) {
    pushScopedBlocks(chunks, themes[name] as TokenTree, `[data-theme="${name}"]`, opts, indent, opts.modes?.[name]?.join(" "), true);
  }

  // Palettes next: only the leaves the facet states.
  for (const name of Object.keys(opts.palettes ?? {})) {
    pushScopedBlocks(chunks, (opts.palettes as Record<string, TokenTree>)[name] as TokenTree, `[data-palette="${name}"]`, opts, indent, opts.paletteModes?.[name]?.join(" "), true);
  }

  // Spacing last: only the leaves the facet states, and never mode blocks.
  for (const name of Object.keys(opts.spacings ?? {})) {
    const tree = (opts.spacings as Record<string, TokenTree>)[name] as TokenTree;
    const selector = `[data-spacing="${name}"]`;
    const blocks = collectBlocks(
      tree,
      selector,
      opts.prefix,
      `${selector}[data-mode="dark"]`,
      `${selector}[data-mode="light"]`,
    );
    const base = blocks[0];
    if (base !== undefined && base.declarations.length > 0) {
      chunks.push(renderBlock(base, indent));
    }
  }

  return chunks.join("\n\n");
}

/** Stamp `--spin-modes` on the base block and push every non-empty block for one scoped tree. */
function pushScopedBlocks(
  chunks: string[],
  tree: TokenTree,
  selector: string,
  opts: CssOptions,
  indent: string,
  declaredModes: string | undefined,
  descendantModes: boolean,
): void {
  const blocks = collectBlocks(
    tree,
    selector,
    opts.prefix,
    descendantModes ? `${selector}[data-mode="dark"], [data-mode="dark"] ${selector}` : `${selector}[data-mode="dark"]`,
    descendantModes ? `${selector}[data-mode="light"], [data-mode="light"] ${selector}` : `${selector}[data-mode="light"]`,
  );
  const base = blocks[0];
  if (base !== undefined) {
    base.declarations.unshift([SPIN_MODES_VAR, modesValue(declaredModes, blocks[2])]);
  }
  for (const block of blocks) {
    if (block.declarations.length === 0) continue;
    chunks.push(renderBlock(block, indent));
  }
}

/** Every token leaf in a tree in declaration order. */
function baseLeaves(tree: TokenTree): TokenLeaf[] {
  const out: TokenLeaf[] = [];
  for (const node of tree) {
    collectLeafNodes(node, out);
  }
  return out;
}

function collectLeafNodes(node: TokenNode, out: TokenLeaf[]): void {
  if (node.kind === "token") {
    out.push(node);
    return;
  }
  for (const child of node.children ?? []) collectLeafNodes(child, out);
}

/**
 * Generate TypeScript declarations for a token tree.
 *
 * Emits the nested `Theme` interface `ctx.theme` carries — every group an
 * object, every scalar leaf a `var(--...)` string, every typography tuple
 * the declaration record a rule spreads — plus the flat `ThemeTokens` map
 * and the two unions a consumer needs: the token paths themselves, and the
 * custom property names they are read through. A top-level `dark` group
 * re-declares existing tokens for dark mode rather than adding new ones, so
 * it is omitted.
 */
export function generateTypes(tree: TokenTree): string {
  const leaves = baseLeaves(tree);

  const fields = leaves.map((leaf) => {
    const literal =
      typeof leaf.value === "string" || typeof leaf.value === "number"
        ? JSON.stringify(leaf.value)
        : "unknown";
    return `  ${JSON.stringify(leaf.path.join("."))}: ${literal};`;
  });

  const paths = leaves.map((leaf) => JSON.stringify(leaf.path.join("."))).join(" | ") || "never";
  const vars = leaves.map((leaf) => JSON.stringify(cssVarName(leaf.path))).join(" | ") || "never";

  const dark = leaves.some((leaf) => leaf.modes?.["dark"] !== undefined);
  const light = leaves.some((leaf) => leaf.modes?.["light"] !== undefined);

  return [
    "// Generated by @spinjs/dev/theme. Do not edit by hand.",
    "",
    "/** Every token in the document, by DTCG path, with the value CSS resolves to. */",
    "export interface ThemeTokens {",
    ...fields,
    "}",
    ...(dark
      ? [
          "",
          "/**",
          " * These same tokens are re-declared for dark mode under",
          ' * `[data-mode="dark"]`; the path and custom property are unchanged, only',
          " * the resolved value differs.",
          " */",
        ]
      : []),
    ...(light
      ? [
          "",
          "/**",
          " * These same tokens are re-declared for light mode under",
          ' * `[data-mode="light"]`; the path and custom property are unchanged, only',
          " * the resolved value differs.",
          " */",
        ]
      : []),
    "",
    "/** DTCG paths of every token — the keys of `ThemeTokens`. */",
    `export type ThemeTokenPath = ${paths}`,
    "",
    "/** CSS custom properties every token is readable through. */",
    `export type ThemeCssVar = ${vars}`,
    "",
    ...THEME_TYPE_DECL,
    ...themeInterface(tree),
  ].join("\n");
}

/** The declaration record one typography tuple spends. Emitted once, above `Theme`. */
const THEME_TYPE_DECL: string[] = [
  "/** One typography tuple: the five declarations a rule spreads, and the five field references. */",
  "export interface ThemeType {",
  '  "font-family": string;',
  '  "font-size": string;',
  '  "font-weight": string;',
  '  "letter-spacing": string;',
  '  "line-height": string;',
  "  readonly family: string;",
  "  readonly size: string;",
  "  readonly weight: string;",
  "  readonly tracking: string;",
  "  readonly leading: string;",
  "}",
  "",
  "/** One border tuple: the three declarations a rule spreads, and the three field references. */",
  "export interface ThemeBorder {",
  '  "border-width": string;',
  '  "border-style": string;',
  '  "border-color": string;',
  "  readonly width: string;",
  "  readonly style: string;",
  "  readonly color: string;",
  "}",
  "",
];

/** The fields one typography tuple declares, with the CSS each spends. */
const TYPE_FIELDS: ReadonlyArray<readonly [field: string, property: string]> = [
  ["family", "font-family"],
  ["size", "font-size"],
  ["weight", "font-weight"],
  ["tracking", "letter-spacing"],
  ["leading", "line-height"],
];

/** The fields one border tuple declares, with the CSS each spends. */
const BORDER_FIELDS: ReadonlyArray<readonly [field: string, property: string]> = [
  ["width", "border-width"],
  ["style", "border-style"],
  ["color", "border-color"],
];

/** Whether a group is a tuple whose token children are exactly `fields`, in order. */
function isTuple(node: TokenNode, fields: typeof TYPE_FIELDS): node is TokenGroup {
  if (node.kind !== "group" || node.children.length !== fields.length) return false;
  return node.children.every((child, index) => child.kind === "token" && child.name === fields[index]?.[0]);
}

/** A property name, quoted when JS cannot carry it bare. */
function propKey(name: string): string {
  return IDENT.test(name) ? name : JSON.stringify(name);
}

/** The emitted lines of the nested `Theme` interface. */
function themeInterface(tree: TokenTree): string[] {
  const out: string[] = [
    "/** The `ctx.theme` a rule reads: every token by its nested DTCG path. */",
    "export interface Theme {",
  ];
  for (const node of tree) emitThemeNode(node, 1, out);
  // The flat keys the dynamic utilities paste onto: `theme["color-primary"]`
  // is the same reference `theme.color.primary` carries.
  out.push("  [flat: `--${string}`]: string;");
  out.push("  [key: string]: unknown;");
  out.push("}");
  out.push("");
  return out;
}

function emitThemeNode(node: TokenNode, depth: number, out: string[]): void {
  const pad = "  ".repeat(depth);
  if (node.kind === "token") {
    out.push(`${pad}${propKey(node.name)}?: string;`);
    return;
  }
  const name = node.name;
  const children = node.children;
  // Groups/tuples are optional: a partial theme omits whole groups.
  if (isTuple(node, TYPE_FIELDS)) {
    out.push(`${pad}${propKey(name)}?: ThemeType;`);
    return;
  }
  if (isTuple(node, BORDER_FIELDS)) {
    out.push(`${pad}${propKey(name)}?: ThemeBorder;`);
    return;
  }
  out.push(`${pad}${propKey(name)}?: {`);
  for (const child of children) emitThemeNode(child, depth + 1, out);
  out.push(`${pad}};`);
}

/**
 * Generate the typed `tokens` accessor for a token tree.
 *
 * The object style defs read: every group an object, every leaf a
 * `{ token }` ref carrying its DTCG path. Closed — no index signatures —
 * so a typo'd segment is a type error, not a silent `undefined`.
 */
export function generateTokens(tree: TokenTree): string {
  const out: string[] = [
    "// Generated by @spinjs/dev/theme. Do not edit by hand.",
    "",
    "/** A reference to one token: the path CSS resolves through its custom property. Open: closedness lives in property access, and app themes add paths the base union cannot name. */",
    "export interface TokenRef {",
    "  readonly token: string;",
    "}",
    "",
    "/** Every token by its nested DTCG path. Closed: a typo'd segment is a type error. */",
    "export interface Tokens {",
  ];
  emitTokensTree(tree, 1, out, false);
  out.push("}");
  out.push("");
  out.push("/** Every token by its nested DTCG path. */");
  out.push("export const tokens: Tokens = {");
  emitTokensTree(tree, 1, out, true);
  out.push("};");
  out.push("");
  return out.join("\n");
}

/**
 * The generated tokens module with its interfaces removed: runtime JS for
 * hosts that serve the module text directly (the stylesheet stage's
 * virtual `spin/tokens`, sandbox bundlers).
 */
export function stripTokenTypes(js: string): string {
  let out = "";
  let i = 0;
  while (i < js.length) {
    const at = js.indexOf("export interface", i);
    if (at === -1) {
      out += js.slice(i);
      break;
    }
    out += js.slice(i, at);
    const open = js.indexOf("{", at);
    if (open === -1) {
      out += js.slice(at);
      break;
    }
    let depth = 0;
    let j = open;
    for (; j < js.length; j += 1) {
      if (js[j] === "{") depth += 1;
      else if (js[j] === "}") {
        depth -= 1;
        if (depth === 0) {
          j += 1;
          break;
        }
      }
    }
    i = j;
  }
  return out.replace("export const tokens: Tokens", "export const tokens");
}

/** How one segment spells inside its siblings: identifier, numeric key, or brackets. */
type Accessor =
  | { readonly kind: "ident"; readonly key: string }
  | { readonly kind: "numeric" }
  | { readonly kind: "bracket" };

/**
 * One shortcut per segment, never ambiguous: literals keep their spelling,
 * numerics take numeric keys, hyphenates take underscores — and anything
 * colliding falls back to brackets, so every spelling resolves to exactly
 * one path.
 */
function assignAccessors(names: readonly string[]): Map<string, Accessor> {
  const out = new Map<string, Accessor>();
  const used = new Set<string>();
  for (const name of names) if (IDENT.test(name)) used.add(name);
  for (const name of names) {
    if (IDENT.test(name)) {
      out.set(name, { kind: "ident", key: name });
    } else if (NUMERIC.test(name)) {
      out.set(name, { kind: "numeric" });
    } else {
      let candidate = name.replace(/-/g, "_");
      if (/^[0-9]/.test(candidate)) candidate = `_${candidate}`;
      if (!IDENT.test(candidate) || used.has(candidate)) {
        out.set(name, { kind: "bracket" });
      } else {
        used.add(candidate);
        out.set(name, { kind: "ident", key: candidate });
      }
    }
  }
  return out;
}

function accessorKey(name: string, accessor: Accessor): string {
  if (accessor.kind === "ident") return accessor.key;
  if (accessor.kind === "numeric") return name;
  return JSON.stringify(name);
}

function emitTokensTree(children: readonly TokenNode[], depth: number, out: string[], values: boolean): void {
  const access = assignAccessors(children.map((child) => child.name));
  const pad = "  ".repeat(depth);
  for (const child of children) {
    const key = accessorKey(child.name, access.get(child.name) as Accessor);
    if (child.kind === "token") {
      out.push(
        values
          ? `${pad}${key}: { token: ${JSON.stringify(child.path.join("."))} },`
          : `${pad}readonly ${key}: TokenRef;`,
      );
    } else {
      out.push(values ? `${pad}${key}: {` : `${pad}readonly ${key}: {`);
      emitTokensTree(child.children ?? [], depth + 1, out, values);
      out.push(values ? `${pad}},` : `${pad}};`);
    }
  }
}

/**
 * Every accessor spelling to its true dotted path: literal spellings plus
 * shortcuts (`color.text_muted` and `color["text-muted"]` both reach
 * `color.text-muted`). The extractor resolves member chains through this
 * so generated shortcuts never need unscrambling by rule.
 */
export function accessorMap(tree: TokenTree): Map<string, string> {
  const out = new Map<string, string>();
  const walk = (nodes: readonly TokenNode[], prefix: string): void => {
    const access = assignAccessors(nodes.map((node) => node.name));
    for (const node of nodes) {
      const accessor = access.get(node.name) as Accessor;
      const spelling =
        prefix.length > 0
          ? `${prefix}.${accessorKey(node.name, accessor)}`
          : accessorKey(node.name, accessor);
      const literal = prefix.length > 0 ? `${prefix}.${node.name}` : node.name;
      if (node.kind === "token") {
        out.set(literal, node.path.join("."));
        if (spelling !== literal) out.set(spelling, node.path.join("."));
      } else {
        walk(node.children ?? [], literal);
        if (spelling !== literal) walk(node.children ?? [], spelling);
      }
    }
  };
  walk(tree, "");
  return out;
}
