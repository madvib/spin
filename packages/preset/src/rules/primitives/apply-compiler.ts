import { toEscapedSelector } from "@unocss/core";
import type { RuleContext } from "@unocss/core";
import type { Theme } from "@spinjs/theme/theme-types";
import type { SpinRule } from "../../utils/lookup.ts";
import { isComponentStep } from "../component.ts";

/** One `@apply`-only stylesheet, claimed for a primitive root. */
export interface PrimitiveStyleSource {
  readonly root: string;
  readonly css: string;
}

/** Stylesheets compiled to lazy rules, with their static inventory. */
export interface CompiledPrimitiveRule {
  readonly rules: SpinRule[];
  readonly variants: readonly string[];
  readonly utilities: readonly string[];
}

/** One selector block and the trigger token that emits it. */
interface Block {
  readonly selector: string;
  readonly parent: string | undefined;
  readonly utils: readonly string[];
  readonly trigger: string;
  readonly classTrigger: boolean;
}

/**
 * `@apply`-only stylesheets, compiled to lazy rules.
 *
 * Each selector block becomes part of the one rule its trigger token matches,
 * so an unused variant emits nothing. The matcher resolves every `@apply`
 * token through the generator and re-attaches the result to the authored
 * selector — the utilities are spent, never restated.
 */
export function compileApplyPrimitives(
  sources: readonly PrimitiveStyleSource[],
): CompiledPrimitiveRule {
  const rules: SpinRule[] = [];
  const variants = new Set<string>();
  const utilities = new Set<string>();
  for (const source of sources) {
    const blocks = parseSource(source);
    const triggers = new Set(blocks.map((block) => block.trigger));
    for (const block of blocks) {
      for (const util of block.utils) {
        const core = util.split(":").find((segment) => triggers.has(segment));
        if (core !== undefined) {
          throw new Error(
            `spin/primitives(${source.root}): @apply of "${util}" in "${block.selector}" is cyclic — a primitive cannot apply its own "${core}" trigger`,
          );
        }
      }
    }
    const byTrigger = new Map<string, Block[]>();
    for (const block of blocks) {
      const group = byTrigger.get(block.trigger);
      if (group === undefined) byTrigger.set(block.trigger, [block]);
      else group.push(block);
    }
    for (const [trigger, group] of byTrigger) {
      rules.push(compiledRule(source.root, trigger, group));
      if (group.some((block) => block.classTrigger)) variants.add(trigger);
      for (const block of group) {
        for (const util of block.utils) utilities.add(util);
      }
    }
  }
  return {
    rules,
    variants: [...variants].sort(),
    utilities: [...utilities].sort(),
  };
}

function parseSource(source: PrimitiveStyleSource): Block[] {
  const blocks: Block[] = [];
  for (const { head, body } of splitBlocks(source.css, source.root)) {
    if (head.startsWith("@")) {
      const at = head.split(/[\s(]/, 1)[0]!;
      if (at !== "@media" && at !== "@supports") {
        throw new Error(
          `spin/primitives(${source.root}): unsupported at-rule "${at}" — only @supports/@media and @apply are allowed`,
        );
      }
      if (head === at) {
        throw new Error(
          `spin/primitives(${source.root}): "${at}" without a condition is not allowed`,
        );
      }
      for (const inner of splitBlocks(body, source.root)) {
        if (inner.head.startsWith("@")) {
          throw new Error(
            `spin/primitives(${source.root}): unsupported at-rule "${inner.head.split(/[\s(]/, 1)[0]}" — only @supports/@media and @apply are allowed`,
          );
        }
        blocks.push(parseBlock(source.root, inner.head, inner.body, head));
      }
      continue;
    }
    blocks.push(parseBlock(source.root, head, body, undefined));
  }
  return blocks;
}

function parseBlock(root: string, head: string, body: string, parent: string | undefined): Block {
  const selector = head.trim();
  if (selector === "") {
    throw new Error(`spin/primitives(${root}): a block without a selector is not allowed`);
  }
  if (braced(body)) {
    throw new Error(
      `spin/primitives(${root}): nested rule in "${selector}" is forbidden — one selector per block, @apply only`,
    );
  }
  const utils: string[] = [];
  for (const statement of splitStatements(body)) {
    const text = statement.trim();
    if (text === "") continue;
    if (text === "@apply" || text.startsWith("@apply ")) {
      const rest = text.slice("@apply".length).trim();
      if (rest === "") {
        throw new Error(
          `spin/primitives(${root}): empty @apply in "${selector}" — name the Spin utilities it spends`,
        );
      }
      for (const token of splitTokens(rest)) {
        if (/[!]/.test(token.replace(/\[[^\]]*\]/g, "").replace(/\([^)]*\)/g, ""))) {
          throw new Error(
            `spin/primitives(${root}): !important is forbidden in @apply for "${selector}"`,
          );
        }
        utils.push(token);
      }
      continue;
    }
    if (text.startsWith("@")) {
      throw new Error(
        `spin/primitives(${root}): unsupported at-rule "${text.split(/[\s(;]/, 1)[0]}" — only @supports/@media and @apply are allowed`,
      );
    }
    throw new Error(
      `spin/primitives(${root}): raw CSS declaration "${text}" in "${selector}" is forbidden — use @apply with Spin utilities`,
    );
  }
  const { trigger, classTrigger } = deriveTrigger(selector, root);
  return { selector, parent, utils, trigger, classTrigger };
}

/** The token that emits a selector: its class, its type, its tag, else its root. */
function deriveTrigger(selector: string, root: string): { trigger: string; classTrigger: boolean } {
  let classToken: string | undefined;
  let typeToken: string | undefined;
  let tagToken: string | undefined;
  let depth = 0;
  let quote: string | undefined;
  let boundary = true;
  for (let i = 0; i < selector.length; i++) {
    const c = selector[i]!;
    if (quote !== undefined) {
      if (c === "\\") i++;
      else if (c === quote) quote = undefined;
      boundary = false;
      continue;
    }
    if (c === '"' || c === "'") {
      quote = c;
      boundary = false;
      continue;
    }
    if (c === "(") {
      depth++;
      boundary = false;
      continue;
    }
    if (c === ")") {
      depth = Math.max(0, depth - 1);
      boundary = false;
      continue;
    }
    if (depth > 0) {
      boundary = false;
      continue;
    }
    if (c === "[" && typeToken === undefined) {
      const type = /\[type=["']([A-Za-z]+)["']\]/.exec(selector.slice(i))?.[1];
      if (type !== undefined) typeToken = type;
      boundary = false;
      continue;
    }
    if (c === "." && classToken === undefined) {
      const name = /[.]([A-Za-z_][A-Za-z0-9_-]*)/.exec(selector.slice(i))?.[1];
      if (name !== undefined) classToken = name;
      boundary = false;
      continue;
    }
    if (boundary && tagToken === undefined && /[a-z]/.test(c)) {
      tagToken = /[a-z][a-z0-9-]*/.exec(selector.slice(i))?.[0];
      boundary = false;
      continue;
    }
    boundary =
      c === " " || c === "\t" || c === "\n" || c === "," || c === ">" || c === "+" || c === "~";
  }
  if (classToken !== undefined) return { trigger: classToken, classTrigger: true };
  if (typeToken !== undefined) return { trigger: typeToken, classTrigger: false };
  if (tagToken !== undefined) return { trigger: tagToken, classTrigger: false };
  return { trigger: root, classTrigger: false };
}

function compiledRule(root: string, trigger: string, blocks: readonly Block[]): SpinRule {
  return [
    new RegExp(`^${escapeRegExp(trigger)}$`),
    async function* (_m, ctx) {
      if ((ctx.variantHandlers?.length ?? 0) > 0) return;
      const buckets = new Map<
        string,
        { parent: string | undefined; selector: string; bodies: string[] }
      >();
      for (const block of blocks) {
        for (const util of block.utils) {
          const parsed = await ctx.generator.parseToken(util);
          if (parsed === undefined || parsed === null || parsed.length === 0) {
            if (await skippable(ctx, root, util)) continue;
            throw new Error(
              `spin/primitives(${root}): unknown Spin utility "${util}" in "${block.selector}"`,
            );
          }
          const prefix = toEscapedSelector(util);
          let contributed = false;
          for (const [, resolved, body, parent] of parsed) {
            if (resolved === undefined) {
              throw new Error(
                `spin/primitives(${root}): utility "${util}" in "${block.selector}" emits CSS without a selector that @apply cannot attach`,
              );
            }
            if (resolved !== prefix && !resolved.startsWith(prefix)) continue;
            const suffix = resolved.slice(prefix.length);
            if (suffix !== "" && !suffix.startsWith(":") && !suffix.startsWith("[")) continue;
            if (suffix !== "" && reachesPast(suffix)) continue;
            contributed = true;
            const combined = combineParent(root, block, block.parent, parent ?? undefined);
            const selector = `${block.selector}${suffix}`;
            const key = `${combined ?? ""}\n${selector}`;
            let bucket = buckets.get(key);
            if (bucket === undefined) {
              bucket = { parent: combined, selector, bodies: [] };
              buckets.set(key, bucket);
            }
            if (body !== "") bucket.bodies.push(body);
          }

          if (!contributed) {
            throw new Error(
              `spin/primitives(${root}): utility "${util}" in "${block.selector}" only styles descendants and cannot be @applied to an element`,
            );
          }
        }
      }
      for (const bucket of buckets.values()) {
        if (bucket.bodies.length === 0) continue;
        yield {
          [ctx.symbols.selector]: () => bucket.selector,
          ...(bucket.parent !== undefined ? { [ctx.symbols.parent]: bucket.parent } : {}),
          [ctx.symbols.body]: bucket.bodies.join(""),
        };
      }
    },
    { layer: "primitives", autocomplete: trigger },
  ];
}

/** A component step the theme omits is skipped; any other miss is a typo. */
async function skippable(ctx: RuleContext<Theme>, root: string, util: string): Promise<boolean> {
  const matched = await ctx.generator.matchVariants(util);
  const stripped = matched.length > 0 ? matched[matched.length - 1]![1] : util;
  if (stripped === root || !stripped.startsWith(`${root}-`)) return false;
  if (!isComponentStep(root, stripped.slice(root.length + 1))) return false;
  return matchesKnownPattern(ctx, stripped);
}

function matchesKnownPattern(ctx: RuleContext<Theme>, stripped: string): boolean {
  for (const rule of ctx.generator.config.rules) {
    const pattern = rule[0];
    if (typeof pattern === "string") {
      if (pattern === stripped) return true;
    } else if (
      new RegExp(pattern.source, pattern.flags.replace("g", "").replace("y", "")).test(stripped)
    ) {
      return true;
    }
  }
  const shortcuts = ctx.generator.config.shortcuts as
    | ReadonlyArray<readonly [string | RegExp, ...unknown[]]>
    | Record<string, unknown>
    | undefined;
  if (Array.isArray(shortcuts)) {
    for (const shortcut of shortcuts) {
      const pattern = shortcut[0];
      if (typeof pattern === "string") {
        if (pattern === stripped) return true;
      } else if (
        new RegExp(pattern.source, pattern.flags.replace("g", "").replace("y", "")).test(stripped)
      ) {
        return true;
      }
    }
  } else if (shortcuts !== undefined) {
    if (Object.hasOwn(shortcuts, stripped)) return true;
  }
  return false;
}

function combineParent(
  root: string,
  block: Block,
  outer: string | undefined,
  inner: string | undefined,
): string | undefined {
  if (outer === undefined) return inner;
  if (inner === undefined || inner === outer) return outer;
  throw new Error(
    `spin/primitives(${root}): cannot apply a variant that wraps "${inner}" inside "${outer}" in "${block.selector}" — move one condition to the selector`,
  );
}

/** Whether a selector suffix reaches past the element itself. */
function reachesPast(suffix: string): boolean {
  let scrubbed = "";
  let quote: string | undefined;
  let depth = 0;
  for (let i = 0; i < suffix.length; i++) {
    const c = suffix[i]!;
    if (quote !== undefined) {
      if (c === "\\") i++;
      else if (c === quote) quote = undefined;
      continue;
    }
    if (c === '"' || c === "'") {
      quote = c;
      continue;
    }
    if (c === "(" || c === "[") {
      depth++;
      continue;
    }
    if (c === ")" || c === "]") {
      depth = Math.max(0, depth - 1);
      continue;
    }
    if (depth === 0) scrubbed += c;
  }
  return /[\s>+~]/.test(scrubbed);
}

/** Whether a body holds a nested block, outside its strings. */
function braced(body: string): boolean {
  let quote: string | undefined;
  for (let i = 0; i < body.length; i++) {
    const c = body[i]!;
    if (quote !== undefined) {
      if (c === "\\") i++;
      else if (c === quote) quote = undefined;
      continue;
    }
    if (c === '"' || c === "'") quote = c;
    else if (c === "{" || c === "}") return true;
  }
  return false;
}

/** Top-level `head { body }` blocks, comments aside. */
function splitBlocks(css: string, root: string): Array<{ head: string; body: string }> {
  const source = stripComments(css);
  const blocks: Array<{ head: string; body: string }> = [];
  let i = 0;
  while (i < source.length) {
    while (i < source.length && /[\s;]/.test(source[i]!)) i++;
    if (i >= source.length) break;
    const open = indexOfBrace(source, i);
    if (open === -1) {
      const tail = source.slice(i).trim();
      if (tail === "") break;
      if (tail.startsWith("@")) {
        const at = tail.split(/[\s(;]/, 1)[0]!;
        if (at !== "@media" && at !== "@supports") {
          throw new Error(
            `spin/primitives(${root}): unsupported at-rule "${at}" — only @supports/@media and @apply are allowed`,
          );
        }
      }
      throw new Error(`spin/primitives(${root}): expected a block for "${tail}"`);
    }
    const close = matchBrace(source, open, root);
    blocks.push({ head: source.slice(i, open).trim(), body: source.slice(open + 1, close) });
    i = close + 1;
  }
  return blocks;
}

function stripComments(css: string): string {
  let out = "";
  let i = 0;
  let quote: string | undefined;
  while (i < css.length) {
    const c = css[i]!;
    if (quote !== undefined) {
      out += c;
      if (c === "\\") {
        out += css[i + 1] ?? "";
        i += 2;
        continue;
      }
      if (c === quote) quote = undefined;
      i++;
      continue;
    }
    if (c === '"' || c === "'") {
      quote = c;
      out += c;
      i++;
      continue;
    }
    if (c === "/" && css[i + 1] === "*") {
      const end = css.indexOf("*/", i + 2);
      i = end === -1 ? css.length : end + 2;
      continue;
    }
    out += c;
    i++;
  }
  return out;
}

/** The next `{` outside a string, or -1. */
function indexOfBrace(source: string, from: number): number {
  let quote: string | undefined;
  for (let i = from; i < source.length; i++) {
    const c = source[i]!;
    if (quote !== undefined) {
      if (c === "\\") i++;
      else if (c === quote) quote = undefined;
      continue;
    }
    if (c === '"' || c === "'") quote = c;
    else if (c === "{") return i;
  }
  return -1;
}

/** The `}` closing the `{` at `open`. */
function matchBrace(source: string, open: number, root: string): number {
  let depth = 0;
  let quote: string | undefined;
  for (let i = open; i < source.length; i++) {
    const c = source[i]!;
    if (quote !== undefined) {
      if (c === "\\") i++;
      else if (c === quote) quote = undefined;
      continue;
    }
    if (c === '"' || c === "'") quote = c;
    else if (c === "{") depth++;
    else if (c === "}") {
      depth--;
      if (depth === 0) return i;
    }
  }
  throw new Error(`spin/primitives(${root}): unbalanced braces`);
}

/** `;`-terminated statements, outside parentheses and strings. */
function splitStatements(body: string): string[] {
  const statements: string[] = [];
  let depth = 0;
  let quote: string | undefined;
  let start = 0;
  for (let i = 0; i < body.length; i++) {
    const c = body[i]!;
    if (quote !== undefined) {
      if (c === "\\") i++;
      else if (c === quote) quote = undefined;
      continue;
    }
    if (c === '"' || c === "'") quote = c;
    else if (c === "(" || c === "[") depth++;
    else if (c === ")" || c === "]") depth = Math.max(0, depth - 1);
    else if (c === ";" && depth === 0) {
      statements.push(body.slice(start, i));
      start = i + 1;
    }
  }
  statements.push(body.slice(start));
  return statements;
}

/** Whitespace-separated tokens, outside brackets, parentheses and strings. */
function splitTokens(rest: string): string[] {
  const tokens: string[] = [];
  let depth = 0;
  let quote: string | undefined;
  let start = -1;
  const flush = (end: number) => {
    if (start !== -1) {
      tokens.push(rest.slice(start, end));
      start = -1;
    }
  };
  for (let i = 0; i < rest.length; i++) {
    const c = rest[i]!;
    if (quote !== undefined) {
      if (c === "\\") i++;
      else if (c === quote) quote = undefined;
      continue;
    }
    if (c === '"' || c === "'") {
      quote = c;
      if (start === -1) start = i;
      continue;
    }
    if (c === "(" || c === "[") {
      depth++;
      if (start === -1) start = i;
      continue;
    }
    if (c === ")" || c === "]") {
      depth = Math.max(0, depth - 1);
      continue;
    }
    if ((c === " " || c === "\t" || c === "\n" || c === "\r") && depth === 0) {
      flush(i);
      continue;
    }
    if (start === -1) start = i;
  }
  flush(rest.length);
  return tokens;
}

function escapeRegExp(token: string): string {
  return token.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
