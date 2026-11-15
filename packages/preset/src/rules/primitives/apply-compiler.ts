import { symbols, toEscapedSelector } from "@unocss/core";
import type { CSSEntry, RuleContext, Variant, VariantContext, VariantHandler, VariantHandlerContext, VariantObject } from "@unocss/core";
import type { Theme } from "@spinjs/theme/theme-types";
import type { SpinRule } from "../../utils/lookup.ts";

/** One sanctioned stylesheet, claimed for a primitive root. */
export interface PrimitiveStyleSource {
  readonly root: string;
  readonly css: string;
  readonly mode?: "sanctioned";
  /** Custom properties the consumer (not the theme) provides, `--`-prefixed. */
  readonly consumerVars?: readonly string[];
  /** Explicit trigger tokens when selectors must attach to fixed tag triggers. */
  readonly triggers?: readonly string[];
}

/** One sanctioned-CSS finding, positioned for direct LSP/diagnostic use. */
export interface SanctionedDiagnostic {
  /** 1-based line of the offending declaration. */
  readonly line: number;
  /** 1-based column where the declaration starts. */
  readonly column: number;
  /** Machine-readable kind: `utility-covered`, `unknown-property`, */
  /** `unknown-css-var`, `type-atom-read`, `raw-literal`, */
  /** `important-forbidden`, `empty-apply`, `nested-rule`, */
  /** `unsupported-at-rule`, or `malformed`. */
  readonly code: string;
  readonly message: string;
}

/**
 * Lint a sanctioned stylesheet without compiling it.
 *
 * Pure: no theme reads, no I/O. `knownVars` holds the active theme's
 * `--`-prefixed custom properties (the `themeRef(merged)` keys the factory
 * passes at construction). Returns every finding in source order, each with
 * a 1-based line and column.
 */
export function lintSanctionedCss(
  source: Pick<PrimitiveStyleSource, "root" | "css" | "consumerVars">,
  knownVars: ReadonlySet<string>,
  options?: { readonly optionalVars?: ReadonlySet<string> },
): SanctionedDiagnostic[] {
  return lintSanctioned(source, knownVars, options?.optionalVars ?? new Set());
}

/** One resolved utility entry returned by a synchronous utility resolver. */
export interface ResolvedUtility {
  readonly selector: string | undefined;
  readonly body: string;
  readonly parent?: string;
}

/** Synchronous utility resolver mirroring `ctx.generator.parseToken`. */
export type UtilityResolver = (
  util: string,
  theme: unknown,
) => readonly ResolvedUtility[] | undefined;

/** Stylesheets compiled to lazy rules, with their static inventory. */
export interface CompiledPrimitiveRule {
  readonly rules: SpinRule[];
  readonly variants: readonly string[];
  readonly utilities: readonly string[];
  readonly keyframes: readonly string[];
}

/** One selector block and the trigger token that emits it. */
interface Block {
  readonly selector: string;
  readonly parent: string | undefined;
  readonly utils: readonly string[];
  readonly raw: readonly SanctionedDecl[];
  readonly trigger: string;
  readonly classTrigger: boolean;
}

/** One lint-clean raw declaration a sanctioned block carries. */
interface SanctionedDecl {
  readonly prop: string;
  readonly value: string;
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
  options?: {
    readonly knownVars?: ReadonlySet<string>;
    readonly optionalVars?: ReadonlySet<string>;
    readonly resolveUtility?: UtilityResolver;
    readonly resolveTheme?: unknown;
    readonly skipMissing?: boolean;
  },
): CompiledPrimitiveRule {
  const knownVars = options?.knownVars ?? new Set<string>();
  const optionalVars = options?.optionalVars ?? new Set<string>();
  const rules: SpinRule[] = [];
  const variants = new Set<string>();
  const utilities = new Set<string>();
  const keyframes = new Set<string>();
  for (const source of sources) {
    const parsed = parseSanctionedSource(source, knownVars, optionalVars);
    for (const kf of parsed.keyframes) keyframes.add(kf);
    const blocks = parsed.blocks;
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
      rules.push(compiledRule(source.root, trigger, group, options));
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
    keyframes: [...keyframes],
  };
}

/** The tokens that emit a selector (one per comma branch when distinct). */
function deriveBranchTriggers(branch: string, root: string): Array<{ trigger: string; classTrigger: boolean }> {
  let classToken: string | undefined;
  let roleToken: string | undefined;
  let typeToken: string | undefined;
  let tagToken: string | undefined;
  let depth = 0;
  let quote: string | undefined;
  let boundary = true;
  for (let i = 0; i < branch.length; i++) {
    const c = branch[i]!;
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
    if (c === "[") {
      if (roleToken === undefined) {
        const role = /^\[role=["']([A-Za-z0-9_-]+)["']\]/.exec(branch.slice(i))?.[1];
        if (role !== undefined) roleToken = role;
      }
      if (typeToken === undefined) {
        const type = /^\[type=["']([A-Za-z]+)["']\]/.exec(branch.slice(i))?.[1];
        if (type !== undefined) typeToken = type;
      }
      boundary = false;
      continue;
    }
    if (c === ".") {
      const name = /^[.]([A-Za-z_][A-Za-z0-9_-]*)/.exec(branch.slice(i))?.[1];
      if (name !== undefined && (classToken === undefined || classToken === root)) {
        classToken = name;
      }
      boundary = false;
      continue;
    }
    if (boundary && tagToken === undefined && /[a-z]/.test(c)) {
      tagToken = /^[a-z][a-z0-9-]*/.exec(branch.slice(i))?.[0];
      boundary = false;
      continue;
    }
    boundary =
      c === " " || c === "\t" || c === "\n" || c === "," || c === ">" || c === "+" || c === "~";
  }
  if (classToken !== undefined) return [{ trigger: classToken, classTrigger: true }];
  if (roleToken !== undefined) return [{ trigger: roleToken, classTrigger: false }];
  if (typeToken !== undefined) return [{ trigger: typeToken, classTrigger: false }];
  if (tagToken !== undefined) return [{ trigger: tagToken, classTrigger: false }];
  const trimmed = branch.trim();
  // Extract the last top-level compound (the subject) outside parens/brackets/quotes.
  let subjectStart = 0;
  let d = 0;
  let q: string | undefined;
  for (let i = 0; i < trimmed.length; i++) {
    const ch = trimmed[i]!;
    if (q !== undefined) {
      if (ch === "\\") i++;
      else if (ch === q) q = undefined;
      continue;
    }
    if (ch === '"' || ch === "'") { q = ch; continue; }
    if (ch === "(" || ch === "[") d++;
    else if (ch === ")" || ch === "]") d = Math.max(0, d - 1);
    else if (d === 0 && (ch === " " || ch === "\t" || ch === "\n" || ch === ">" || ch === "+" || ch === "~")) {
      subjectStart = i + 1;
    }
  }
  const subject = trimmed.slice(subjectStart).trim();
  if (/^:(?:is|where)\(/.test(subject)) {
    const innerStart = subject.indexOf("(");
    const innerClose = matchParen(subject, innerStart);
    if (innerClose !== -1) {
      const inner = subject.slice(innerStart + 1, innerClose);
      const innerBranches = splitSelectorList(inner);
      const tags: Array<{ trigger: string; classTrigger: boolean }> = [];
      for (const innerBranch of innerBranches) {
        const cls = /\.([A-Za-z_][A-Za-z0-9_-]*)/.exec(innerBranch.trim());
        if (cls !== null) return [{ trigger: cls[1]!, classTrigger: true }];
        const tag = /^[a-z][a-z0-9-]*/.exec(innerBranch.trim());
        if (tag !== null) tags.push({ trigger: tag[0], classTrigger: false });
      }
      if (tags.length > 0) return tags;
    }
  }
  if (trimmed.startsWith("[aria-busy")) return [{ trigger: "aria-busy", classTrigger: false }];
  if (trimmed.startsWith("[aria-controls")) return [{ trigger: "aria-controls", classTrigger: false }];
  return [{ trigger: root, classTrigger: false }];
}

function deriveTriggers(selector: string, root: string): Array<{ trigger: string; classTrigger: boolean }> {
  const branches = splitSelectorList(selector);
  const results = branches.flatMap((branch) => deriveBranchTriggers(branch, root));
  const specific = results.filter((entry) => entry.trigger !== root || entry.classTrigger);
  const chosen = specific.length > 0 ? specific : results;
  const seen = new Set<string>();
  const deduped: Array<{ trigger: string; classTrigger: boolean }> = [];
  for (const entry of chosen) {
    if (seen.has(entry.trigger)) continue;
    seen.add(entry.trigger);
    deduped.push(entry);
  }
  return deduped;
}

interface SyncResolverContext {
  readonly resolveUtility?: UtilityResolver;
  readonly resolveTheme?: unknown;
  readonly skipMissing?: boolean;
}

function isPromiseLike(value: unknown): value is PromiseLike<unknown> {
  return typeof value === "object" && value !== null && "then" in value && typeof value.then === "function";
}

function attachResolved(
  root: string,
  block: Block,
  util: string,
  parsed: readonly ResolvedUtility[],
  buckets: Map<string, { parent: string | undefined; selector: string; bodies: string[] }>,
): void {
  const prefix = toEscapedSelector(util);
  let contributed = false;
  for (const { selector: resolved, body, parent } of parsed) {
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
    const combined = combineParent(root, block, block.parent, parent);
    // A variant suffix reaches every branch: `A, B` with `:hover`
    // emits `A:hover, B:hover`, never `A, B:hover`.
    const selector = suffix === ""
      ? block.selector
      : splitSelectorList(block.selector).map((branch) => `${branch}${suffix}`).join(", ");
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

function pushRawBlock(
  block: Block,
  buckets: Map<string, { parent: string | undefined; selector: string; bodies: string[] }>,
): void {
  if (block.raw.length === 0) return;
  const key = `${block.parent ?? ""}\n${block.selector}`;
  let bucket = buckets.get(key);
  if (bucket === undefined) {
    bucket = { parent: block.parent, selector: block.selector, bodies: [] };
    buckets.set(key, bucket);
  }
  bucket.bodies.push(`${block.raw.map((decl) => `${decl.prop}:${decl.value};`).join("")}`);
}

function canResolveSync(blocks: readonly Block[], options: SyncResolverContext): boolean {
  const resolver = options.resolveUtility;
  if (resolver === undefined) return false;
  if (options.resolveTheme === undefined || options.skipMissing === true) return true;
  for (const block of blocks) {
    for (const util of block.utils) {
      const resolved = resolver(util, options.resolveTheme);
      if (resolved !== undefined && resolved.length > 0) continue;
      return false;
    }
  }
  return true;
}

function compiledRule(
  root: string,
  trigger: string,
  blocks: readonly Block[],
  options: SyncResolverContext = {},
): SpinRule {
  const resolver = options.resolveUtility;
  if (canResolveSync(blocks, options) && resolver !== undefined) {
    return [
      new RegExp(`^${escapeRegExp(trigger)}$`),
      function* (_m, ctx) {
        if ((ctx.variantHandlers?.length ?? 0) > 0) return;
        const buckets = new Map<
          string,
          { parent: string | undefined; selector: string; bodies: string[] }
        >();
        for (const block of blocks) {
          for (const util of block.utils) {
            const parsed = resolver(util, ctx.theme);
            if (parsed === undefined || parsed.length === 0) {
              if (options.skipMissing === true) continue;
              throw new Error(
                `spin/primitives(${root}): unknown Spin utility "${util}" in "${block.selector}"`,
              );
            }
            attachResolved(root, block, util, parsed, buckets);
          }
          pushRawBlock(block, buckets);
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
          const syncParsed = resolver?.(util, ctx.theme);
          let resolvedList: readonly ResolvedUtility[] | undefined = syncParsed;
          if (resolvedList === undefined || resolvedList.length === 0) {
            const parsed = await ctx.generator.parseToken(util);
            if (parsed !== undefined && parsed !== null && parsed.length > 0) {
              resolvedList = parsed.map(([, selector, body, parent]) => ({
                selector,
                body,
                parent: parent ?? undefined,
              }));
            }
          }
          if (resolvedList === undefined || resolvedList.length === 0) {
            if (options.skipMissing === true) continue;
            throw new Error(
              `spin/primitives(${root}): unknown Spin utility "${util}" in "${block.selector}"`,
            );
          }
          attachResolved(root, block, util, resolvedList, buckets);
        }
        pushRawBlock(block, buckets);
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

/** Build a synchronous utility resolver over Spin + wind4 rules and variants. */
export function createUtilityResolver(
  rules: readonly SpinRule[],
  variants: readonly Variant<Theme>[],
): UtilityResolver {
  const staticMap = new Map<string, SpinRule>();
  const dynamicRules: SpinRule[] = [];
  for (const rule of rules) {
    if (typeof rule[0] === "string") staticMap.set(rule[0], rule);
    else dynamicRules.push(rule);
  }
  dynamicRules.reverse();

  const SYMBOLS = symbols;

  const variantObjects = variants as readonly VariantObject<Theme>[];
  type VariantMatch = [raw: string, processed: string, handlers: VariantHandler[], seen: Set<VariantObject<Theme>>];

  const matchVariants = (raw: string, theme: unknown): VariantMatch[] | undefined => {
    const context = {
      rawSelector: raw,
      theme: theme as Theme,
      generator: { config: { separators: [":", "-"] } },
    } as unknown as Readonly<VariantContext<Theme>>;
    const step = (state: VariantMatch): VariantMatch[] | undefined => {
      let applied = true;
      const [, , handlers, seen] = state;
      while (applied) {
        applied = false;
        const processed = state[1];
        for (const variant of variantObjects) {
          if (!variant.multiPass && seen.has(variant)) continue;
          if (typeof variant.match !== "function") continue;
          const matched = variant.match(processed, context);
          if (isPromiseLike(matched)) return undefined;
          if (!matched) continue;
          let handler: VariantHandler | VariantHandler[] | string = matched;
          if (typeof handler === "string") {
            if (handler === processed) continue;
            handler = { matcher: handler };
          }
          if (Array.isArray(handler)) {
            if (handler.length === 0) continue;
            if (handler.length === 1) {
              handler = handler[0]!;
            } else {
              const out: VariantMatch[] = [];
              for (const item of handler) {
                const branchSeen = new Set(seen);
                branchSeen.add(variant);
                const res = step([
                  state[0],
                  item.matcher ?? processed,
                  [item, ...handlers],
                  branchSeen,
                ]);
                if (res === undefined) return undefined;
                out.push(...res);
              }
              return out;
            }
          }
          state[1] = handler.matcher ?? processed;
          handlers.unshift(handler);
          seen.add(variant);
          applied = true;
          break;
        }
        if (handlers.length > 500) return undefined;
      }
      return [state];
    };
    return step([raw, raw, [], new Set()]);
  };

  const serializeEntries = (entries: VariantHandlerContext["entries"]): string => {
    const filtered: Array<readonly [string, unknown]> = [];
    for (let i = 0; i < entries.length; i++) {
      const [k, v] = entries[i]!;
      if (v == null || typeof v === "function") continue;
      if (k.startsWith("$$")) continue;
      filtered.push([k, v]);
    }
    const deduped = filtered.filter(([k, v], idx) => {
      for (let j = idx - 1; j >= 0; j--) {
        if (filtered[j]![0] === k && filtered[j]![1] === v) return false;
      }
      return true;
    });
    return deduped.map(([k, v]) => (k === "__body__" ? String(v) : `${k}:${String(v)};`)).join("");
  };

  const normalizeResult = (
    raw: string,
    result: unknown,
    baseHandlers: readonly VariantHandler[],
  ): ResolvedUtility[] | undefined => {
    let items: unknown[];
    if (typeof result === "string") {
      items = [result];
    } else if (Array.isArray(result)) {
      if (result.length === 0) return undefined;
      items = result.some((i) => !Array.isArray(i) || Array.isArray(i[0])) ? result : [result];
    } else if (typeof result === "object" && result !== null && Symbol.iterator in result) {
      items = Array.from(result as Iterable<unknown>).filter((i) => i != null);
      if (items.length === 0) return undefined;
    } else if (typeof result === "object" && result !== null) {
      items = [result];
    } else {
      return undefined;
    }

    const out: ResolvedUtility[] = [];
    for (const item of items) {
      if (typeof item === "string") {
        out.push({ selector: undefined, body: item });
        continue;
      }
      if (item === null || typeof item !== "object") continue;
      let handlers = [...baseHandlers];
      const pairs: CSSEntry[] = [];
      if (Array.isArray(item)) {
        for (const pair of item) {
          if (!Array.isArray(pair) || pair.length < 2) continue;
          const [k, v] = pair;
          if (k === SYMBOLS.selector) handlers = [{ selector: v }, ...handlers];
          else if (k === SYMBOLS.parent) handlers = [{ parent: v }, ...handlers];
          else if (k === SYMBOLS.variants) {
            handlers = typeof v === "function"
              ? (v(handlers) ?? handlers)
              : [...(Array.isArray(v) ? v : [v]), ...handlers];
          } else if (k === SYMBOLS.body) {
            pairs.push(["__body__", v]);
          } else if (typeof k === "string" && v != null) {
            pairs.push([k, v as CSSEntry[1]]);
          }
        }
      } else {
        const record = item as Record<string | symbol, unknown>;
        if (record[SYMBOLS.selector] !== undefined) {
          handlers = [{ selector: record[SYMBOLS.selector] as VariantHandler["selector"] }, ...handlers];
        }
        if (record[SYMBOLS.parent] !== undefined) {
          handlers = [{ parent: record[SYMBOLS.parent] as string }, ...handlers];
        }
        if (record[SYMBOLS.variants] !== undefined) {
          const v = record[SYMBOLS.variants];
          handlers = typeof v === "function"
            ? (v(handlers) ?? handlers)
            : [...(Array.isArray(v) ? v : [v]), ...handlers];
        }
        const rawBody = record[SYMBOLS.body];
        if (typeof rawBody === "string") {
          pairs.push(["__body__", rawBody]);
        }
        for (const [k, v] of Object.entries(record)) {
          if (v != null) pairs.push([k, v as CSSEntry[1]]);
        }
      }
      if (pairs.length === 0) continue;
      type Pipeline = (input: VariantHandlerContext) => VariantHandlerContext;
      const applied = handlers
        .slice()
        .sort((a, b) => (a.order || 0) - (b.order || 0))
        .reduceRight<Pipeline>(
          (prev, v) => (input) => {
            const entries = v.body?.(input.entries) || input.entries;
            const parents = Array.isArray(v.parent) ? v.parent : [v.parent, undefined];
            const selector = v.selector?.(input.selector, entries);
            return (v.handle ?? ((i, next) => next(i)))({
              ...input,
              entries,
              selector: selector || input.selector,
              parent: parents[0] || input.parent,
              parentOrder: typeof parents[1] === "number" ? parents[1] : input.parentOrder,
            }, prev);
          },
          (input) => input,
        )({
          prefix: "",
          selector: toEscapedSelector(raw),
          pseudo: "",
          entries: pairs,
        });
      const body = serializeEntries(applied.entries);
      if (body === "") continue;
      const selector = `${applied.prefix ?? ""}${applied.selector ?? ""}${applied.pseudo ?? ""}`;
      out.push({
        selector,
        body,
        ...(applied.parent !== undefined ? { parent: String(applied.parent) } : {}),
      });
    }
    return out.length > 0 ? out : undefined;
  };

  return (util: string, theme: unknown): readonly ResolvedUtility[] | undefined => {
    const branches = matchVariants(util, theme);
    if (branches === undefined) return undefined;
    const collected: ResolvedUtility[] = [];
    for (const [raw, processed, handlers] of branches) {
      const makeCtx = (): RuleContext<Theme> =>
        ({
          theme: theme as Theme,
          symbols: SYMBOLS,
          rawSelector: raw,
          currentSelector: processed,
          variantHandlers: handlers,
          variantMatch: [raw, processed, handlers],
          constructCSS: () => "",
        }) as unknown as RuleContext<Theme>;
      const staticRule = staticMap.get(processed);
      if (staticRule !== undefined && !staticRule[2]?.internal) {
        const body = staticRule[1];
        if (body !== undefined) {
          const val = typeof body === "function" ? body([processed], makeCtx()) : body;
          if (isPromiseLike(val)) return undefined;
          const normalized = normalizeResult(raw, val, handlers);
          if (normalized !== undefined) {
            collected.push(...normalized);
            continue;
          }
        }
      }
      for (const rule of dynamicRules) {
        const [matcher, handler, meta] = rule;
        if (meta?.internal) continue;
        let unprefixed = processed;
        if (meta?.prefix !== undefined) {
          const prefixes = Array.isArray(meta.prefix) ? meta.prefix : [meta.prefix];
          const prefix = prefixes.find((p) => processed.startsWith(p));
          if (prefix === undefined) continue;
          unprefixed = processed.slice(prefix.length);
        }
        const match = unprefixed.match(matcher);
        if (match === null) continue;
        if (typeof handler !== "function") continue;
        const val = handler(match, makeCtx());
        if (isPromiseLike(val)) return undefined;
        const normalized = normalizeResult(raw, val, handlers);
        if (normalized !== undefined) {
          collected.push(...normalized);
          break;
        }
      }
    }
    return collected.length > 0 ? collected : undefined;
  };
}

/* -------------------------------------------------- sanctioned CSS --
 *
 * Two lanes. `@apply` stays mandatory for utility-covered properties, so
 * the theme keeps owning paint, type, and rhythm. A small allowlist of
 * structural declarations may read theme variables directly, so widget
 * plumbing (`appearance`, grids, `background-image` fills) need not pretend
 * to be utilities. Raw lengths, colors, type atoms, and unknown variables
 * are diagnostics with a line and a column.
 */

/** Utility-covered properties and the `@apply` lane that spends each one. */
const SANCTIONED_COVERED: Record<string, string> = {
  "background-color": "bg-*",
  "border-color": "border-*",
  "box-shadow": "shadow-*",
  color: "text-*",
  "font-family": "type-*",
  "font-size": "type-*",
  "line-height": "type-*",
  "letter-spacing": "type-*",
  "font-weight": "type-*",
  padding: "p-*/px-*/py-*",
  "padding-inline-start": "ps-*",
  "padding-block-start": "pt-*",
  "padding-top": "pt-*",
  "padding-right": "pe-*",
  "padding-bottom": "pb-*",
  "padding-left": "ps-*",
  "border-radius": "rounded-*",
  "border-start-start-radius": "rounded-ss-*",
  "border-start-end-radius": "rounded-se-*",
  "border-end-start-radius": "rounded-es-*",
  "border-end-end-radius": "rounded-ee-*",
  gap: "gap-*",
  "row-gap": "gap-y-*",
  "column-gap": "gap-x-*",
  margin: "m-*",
  "margin-top": "mt-*",
  "margin-right": "me-*",
  "margin-bottom": "mb-*",
  "margin-left": "ms-*",
  "margin-inline": "mx-*",
  "margin-inline-end": "me-*",
  "margin-block": "my-*",
};

/** Structural declarations a sanctioned sheet may state raw. */
const SANCTIONED_STRUCTURAL: Record<string, true> = {
  display: true,
  position: true,
  appearance: true,
  "-webkit-appearance": true,
  "-moz-appearance": true,
  "aspect-ratio": true,
  "grid-template-columns": true,
  "grid-template-rows": true,
  "grid-column": true,
  "grid-row": true,
  "align-self": true,
  "justify-items": true,
  "align-items": true,
  "box-sizing": true,
  "vertical-align": true,
  content: true,
  cursor: true,
  "user-select": true,
  flex: true,
  "flex-direction": true,
  "flex-grow": true,
  "flex-wrap": true,
  opacity: true,
  width: true,
  height: true,
  "min-width": true,
  "min-height": true,
  "max-width": true,
  "max-height": true,
  "inline-size": true,
  "min-inline-size": true,
  "block-size": true,
  "interpolate-size": true,
  border: true,
  "border-collapse": true,
  "border-spacing": true,
  "border-top": true,
  "border-bottom": true,
  "border-inline-start": true,
  "border-inline-end": true,
  "border-block-start": true,
  "border-block-end": true,
  // The edge's weight and style: structural longhands the theme's stroke
  // drives, still literal-free under the ban below.
  "border-width": true,
  "border-style": true,
  "border-inline-start-width": true,
  "border-block-start-color": true,
  "border-inline-start-color": true,
  outline: true,
  "outline-offset": true,
  transform: true,
  "transform-origin": true,
  translate: true,
  rotate: true,
  scale: true,
  "margin-inline-start": true,
  "margin-block-start": true,
  "margin-block-end": true,
  "padding-inline": true,
  "padding-inline-end": true,
  "padding-block": true,
  "padding-block-end": true,
  inset: true,
  "inset-inline": true,
  "inset-block-start": true,
  "inset-inline-end": true,
  top: true,
  right: true,
  bottom: true,
  left: true,
  "z-index": true,
  "background-image": true,
  "background-size": true,
  "background-repeat": true,
  "clip-path": true,
  transition: true,
  "transition-behavior": true,
  "transition-delay": true,
  "transition-property": true,
  "transition-duration": true,
  "transition-timing-function": true,
  "backdrop-filter": true,
  "-webkit-backdrop-filter": true,
  animation: true,
  "font-variant-numeric": true,
  "table-layout": true,
  "overflow-wrap": true,
  "text-align": true,
  "text-decoration": true,
  "text-decoration-color": true,
  "text-decoration-line": true,
  "text-decoration-thickness": true,
  "text-underline-offset": true,
  "white-space": true,
  overflow: true,
  "overflow-x": true,
  "overflow-y": true,
  "list-style-type": true,
  "-webkit-tap-highlight-color": true,
  "touch-action": true,
  resize: true,
  "pointer-events": true,
  "scroll-behavior": true,
};
/** Length units a raw value may never spell. Zero is always allowed. */
const SANCTIONED_UNITS: Record<string, true> = {
  px: true,
  rem: true,
  em: true,
  vh: true,
  vw: true,
  pt: true,
  ch: true,
};

/** Functions whose percentage stops are geometry, not lengths. */
const SANCTIONED_GRADIENTS: Record<string, true> = {
  "linear-gradient": true,
  "radial-gradient": true,
  "conic-gradient": true,
  "repeating-linear-gradient": true,
  "repeating-radial-gradient": true,
  "color-mix": true,
  polygon: true,
};

/** The CSS color keywords a raw value may never name. */
const SANCTIONED_COLORS: Record<string, true> = Object.fromEntries(
  (
    "aliceblue antiquewhite aqua aquamarine azure beige bisque black " +
    "blanchedalmond blue blueviolet brown burlywood cadetblue chartreuse " +
    "chocolate coral cornflowerblue cornsilk crimson cyan darkblue darkcyan " +
    "darkgoldenrod darkgray darkgreen darkgrey darkkhaki darkmagenta " +
    "darkolivegreen darkorange darkorchid darkred darksalmon darkseagreen " +
    "darkslateblue darkslategray darkslategrey darkturquoise darkviolet " +
    "deeppink deepskyblue dimgray dimgrey dodgerblue firebrick floralwhite " +
    "forestgreen fuchsia gainsboro ghostwhite gold goldenrod gray green " +
    "greenyellow grey honeydew hotpink indianred indigo ivory khaki lavender " +
    "lavenderblush lawngreen lemonchiffon lightblue lightcoral lightcyan " +
    "lightgoldenrodyellow lightgray lightgreen lightgrey lightpink lightsalmon " +
    "lightseagreen lightskyblue lightslategray lightslategrey lightsteelblue " +
    "lightyellow lime limegreen linen magenta maroon mediumaquamarine " +
    "mediumblue mediumorchid mediumpurple mediumseagreen mediumslateblue " +
    "mediumspringgreen mediumturquoise mediumvioletred midnightblue mintcream " +
    "mistyrose moccasin navajowhite navy oldlace olive olivedrab orange " +
    "orangered orchid palegoldenrod palegreen paleturquoise palevioletred " +
    "papayawhip peachpuff peru pink plum powderblue purple rebeccapurple red " +
    "rosybrown royalblue saddlebrown salmon sandybrown seagreen seashell sienna " +
    "silver skyblue slateblue slategray slategrey snow springgreen steelblue tan " +
    "teal thistle tomato turquoise violet wheat white whitesmoke yellow " +
    "yellowgreen"
  )
    .split(" ")
    .map((name) => [name, true as const]),
);

/** A top-level `head { body }` block with absolute offsets for diagnostics. */
interface ScanBlock {
  readonly head: string;
  readonly headStart: number;
  readonly body: string;
  readonly bodyStart: number;
}

/** A `;`-terminated statement with the offset of its first character. */
interface ScanStatement {
  readonly text: string;
  readonly start: number;
}

/** One `var(--name[, fallback])` read with its name span for the literal scan. */
interface VarRead {
  readonly name: string;
  readonly nameStart: number;
  readonly nameEnd: number;
  readonly hasFallback: boolean;
}

/** Compile a sanctioned source: lint first, then carry the kept declarations. */
function parseSanctionedSource(
  source: PrimitiveStyleSource,
  knownVars: ReadonlySet<string>,
  optionalVars: ReadonlySet<string>,
): { blocks: Block[]; keyframes: string[] } {
  const diagnostics = lintSanctionedCss(source, knownVars, { optionalVars });
  if (diagnostics.length > 0) {
    const first = diagnostics[0]!;
    throw new Error(
      `spin/primitives(${source.root}): ${first.message} (${first.code} at ${first.line}:${first.column})`,
    );
  }
  const locals = collectSanctionedLocals(source.css, source.root);
  const blocks: Block[] = [];
  const keyframes: string[] = [];
  for (const top of scanBlocks(source.css, source.root)) {
    if (top.head.startsWith("@keyframes")) {
      const steps: string[] = [];
      for (const inner of scanBlocks(top.body, source.root, top.bodyStart)) {
        for (const block of sanctionedBlocks(source.root, inner.head, inner.body, top.head, source.root)) {
          const kept = block.raw.filter((decl) => keepSanctionedDecl(decl.value, knownVars, locals));
          if (kept.length > 0) {
            steps.push(`${block.selector} { ${kept.map((d) => `${d.prop}: ${d.value};`).join(" ")} }`);
          }
        }
      }
      if (steps.length > 0) {
        keyframes.push(`${top.head} { ${steps.join(" ")} }`);
      }
      continue;
    }
    if (top.head.startsWith("@")) {
      for (const inner of scanBlocks(top.body, source.root, top.bodyStart)) {
        blocks.push(...sanctionedBlocks(source.root, inner.head, inner.body, top.head, source.root, source.triggers));
      }
      continue;
    }
    blocks.push(...sanctionedBlocks(source.root, top.head, top.body, undefined, source.root, source.triggers));
  }
  // Theme-omitted variables without a fallback never reach the sheet: the
  // declaration drops the way the generated rules omit an unset token,
  // rather than emitting a variable the preflight never declared.
  return {
    blocks: blocks.map((block) => ({
      ...block,
      raw: block.raw.filter((decl) => keepSanctionedDecl(decl.value, knownVars, locals)),
    })),
    keyframes,
  };
}

/** Lint-clean block(s) with `@apply` tokens and kept raw declarations, one per trigger. */
function sanctionedBlocks(
  root: string,
  head: string,
  body: string,
  parent: string | undefined,
  triggerRoot: string,
  explicitTriggers?: readonly string[],
): Block[] {
  const selector = head.trim();
  const utils: string[] = [];
  const raw: SanctionedDecl[] = [];
  for (const statement of scanStatements(body, 0)) {
    const text = statement.text.trim();
    if (text === "") continue;
    if (text === "@apply" || text.startsWith("@apply ")) {
      for (const token of splitTokens(text.slice("@apply".length).trim())) utils.push(token);
      continue;
    }
    const colon = indexOfColon(text);
    raw.push({
      prop: text.slice(0, colon).trim().toLowerCase(),
      value: text.slice(colon + 1).trim(),
    });
  }
  if (parent !== undefined && parent.startsWith("@keyframes")) {
    return [{ selector, parent, utils, raw, trigger: triggerRoot, classTrigger: false }];
  }
  if (explicitTriggers !== undefined && explicitTriggers.length > 0) {
    return explicitTriggers.map((trigger) => ({
      selector,
      parent,
      utils,
      raw,
      trigger,
      classTrigger: false,
    }));
  }
  return deriveTriggers(selector, root).map(({ trigger, classTrigger }) => ({
    selector,
    parent,
    utils,
    raw,
    trigger,
    classTrigger,
  }));
}

/** Whether a declaration survives generation: every variable either resolves
 * in the active theme (or the sheet itself) or carries its own fallback. A
 * consumer variable buys lint silence but not retention — the sheet cannot
 * prove the consumer provides it, so a bare read drops while a guarded one
 * holds its fallback, the way the generated rules omit an unset token. */
function keepSanctionedDecl(
  value: string,
  knownVars: ReadonlySet<string>,
  locals: ReadonlySet<string>,
): boolean {
  for (const read of eachVar(value, 0)) {
    if (knownVars.has(read.name) || locals.has(read.name)) continue;
    if (!read.hasFallback) return false;
  }
  return true;
}


/** Run the two lanes over a sanctioned source, collecting every diagnostic. */
function lintSanctioned(
  source: Pick<PrimitiveStyleSource, "root" | "css" | "consumerVars">,
  knownVars: ReadonlySet<string>,
  optionalVars: ReadonlySet<string>,
): SanctionedDiagnostic[] {
  const diagnostics: SanctionedDiagnostic[] = [];
  const consumers = new Set(
    (source.consumerVars ?? []).map((name) => (name.startsWith("--") ? name : `--${name}`)),
  );
  const css = source.css;
  const starts = lineStarts(css);
  let top: ScanBlock[];
  let locals: Set<string>;
  try {
    top = scanBlocks(css, source.root, 0);
    locals = collectSanctionedLocals(css, source.root);
  } catch {
    return [{
      line: 1,
      column: 1,
      code: "malformed",
      message: `unbalanced braces in "${source.root}" — every { needs its }`,
    }];
  }
  const context = { root: source.root, knownVars, optionalVars, consumers, locals, diagnostics };
  for (const block of top) {
    if (block.head.startsWith("@")) {
      const name = block.head.split(/[\s(]/, 1)[0]!;
      if (name === "@keyframes") {
        const key = block.head.slice("@keyframes".length).trim();
        if (!/^[a-zA-Z-][\w-]*$/.test(key)) {
          diagnostics.push({
            ...toLineCol(starts, block.headStart),
            code: "malformed",
            message: `"@keyframes" without a name is not allowed`,
          });
          continue;
        }
        let inner: ScanBlock[];
        try {
          inner = scanBlocks(block.body, source.root, block.bodyStart);
        } catch {
          diagnostics.push({
            ...toLineCol(starts, block.bodyStart),
            code: "malformed",
            message: `unbalanced braces in "@keyframes ${key}"`,
          });
          continue;
        }
        for (const step of inner) {
          if (!/^(from|to|\d{1,3}%)$/.test(step.head.trim())) {
            diagnostics.push({
              ...toLineCol(starts, step.headStart),
              code: "keyframe-selector",
              message: `unsupported keyframe selector "${step.head.trim()}" — only from, to, and percentages are allowed`,
            });
            continue;
          }
          lintStatements(context, starts, step, block.head);
        }
        continue;
      }
      if (name === "@starting-style") {
        if (block.head.trim() !== "@starting-style") {
          diagnostics.push({
            ...toLineCol(starts, block.headStart),
            code: "malformed",
            message: `"@starting-style" takes no condition`,
          });
          continue;
        }
        let inner: ScanBlock[];
        try {
          inner = scanBlocks(block.body, source.root, block.bodyStart);
        } catch {
          diagnostics.push({
            ...toLineCol(starts, block.bodyStart),
            code: "malformed",
            message: `unbalanced braces in "${block.head}"`,
          });
          continue;
        }
        for (const step of inner) {
          if (step.head.startsWith("@")) {
            diagnostics.push({
              ...toLineCol(starts, step.headStart),
              code: "unsupported-at-rule",
              message: `unsupported at-rule "${step.head.split(/[\s(]/, 1)[0]}" — only @supports/@media/@starting-style/@keyframes and @apply are allowed`,
            });
            continue;
          }
          lintStatements(context, starts, step, "@starting-style");
        }
        continue;
      }
      if (name === "@media" || name === "@supports") {
        if (block.head === name) {
          diagnostics.push({
            ...toLineCol(starts, block.headStart),
            code: "malformed",
            message: `"${name}" without a condition is not allowed`,
          });
          continue;
        }
        let inner: ScanBlock[];
        try {
          inner = scanBlocks(block.body, source.root, block.bodyStart);
        } catch {
          diagnostics.push({
            ...toLineCol(starts, block.bodyStart),
            code: "malformed",
            message: `unbalanced braces in "${block.head}"`,
          });
          continue;
        }
        for (const step of inner) {
          if (step.head.startsWith("@")) {
            diagnostics.push({
              ...toLineCol(starts, step.headStart),
              code: "unsupported-at-rule",
              message: `unsupported at-rule "${step.head.split(/[\s(]/, 1)[0]}" — only @supports/@media/@starting-style/@keyframes and @apply are allowed`,
            });
            continue;
          }
          lintStatements(context, starts, step, block.head);
        }
        continue;
      }
      diagnostics.push({
        ...toLineCol(starts, block.headStart),
        code: "unsupported-at-rule",
        message: `unsupported at-rule "${name}" — only @supports/@media/@starting-style/@keyframes and @apply are allowed`,
      });
      continue;
    }
    if (block.head.trim() === "") {
      diagnostics.push({
        ...toLineCol(starts, block.headStart),
        code: "malformed",
        message: `a block without a selector is not allowed`,
      });
      continue;
    }
    lintStatements(context, starts, block, undefined);
  }
  return diagnostics;
}

/** Every `--name: ...` declaration in the sheet, top level and nested alike. */
function collectSanctionedLocals(css: string, root: string): Set<string> {
  const locals = new Set<string>();
  const gather = (text: string, base: number): void => {
    for (const block of scanBlocks(text, root, base)) {
      for (const statement of scanStatements(block.body, block.bodyStart)) {
        const clean = statement.text.trim();
        if (clean === "" || clean.startsWith("@")) continue;
        const colon = indexOfColon(clean);
        if (colon === -1) continue;
        const prop = clean.slice(0, colon).trim().toLowerCase();
        if (prop.startsWith("--")) locals.add(prop);
      }
      if (block.head.startsWith("@")) gather(block.body, block.bodyStart);
    }
  };
  gather(css, 0);
  return locals;
}

/** Offsets where each 1-based line starts. */
function lineStarts(css: string): number[] {
  const starts = [0];
  for (let i = 0; i < css.length; i++) {
    if (css[i] === "\n") starts.push(i + 1);
  }
  return starts;
}

/** A 1-based line and column for an absolute offset. */
function toLineCol(starts: readonly number[], offset: number): { line: number; column: number } {
  let low = 0;
  let high = starts.length - 1;
  while (low < high) {
    const mid = (low + high + 1) >> 1;
    if (starts[mid]! <= offset) low = mid;
    else high = mid - 1;
  }
  return { line: low + 1, column: offset - starts[low]! + 1 };
}

/** `head { body }` blocks with absolute offsets, comments aside. */
function scanBlocks(css: string, root: string, base = 0, strictAtRule = false): ScanBlock[] {
  const blocks: ScanBlock[] = [];
  let i = 0;
  while (true) {
    i = skipTrivia(css, i);
    if (i >= css.length) break;
    const headStart = i;
    const open = indexOfBraceClean(css, i);
    if (open === -1) {
      const tail = stripComments(css.slice(i)).trim();
      if (tail === "") break;
      if (strictAtRule && tail.startsWith("@")) {
        const at = tail.split(/[\s(;]/, 1)[0]!;
        if (at !== "@media" && at !== "@supports") {
          throw new Error(
            `spin/primitives(${root}): unsupported at-rule "${at}" — only @supports/@media and @apply are allowed`,
          );
        }
      }
      throw new Error(`spin/primitives(${root}): expected a block for "${tail}"`);
    }
    const close = matchBraceClean(css, open, root);
    blocks.push({
      head: stripComments(css.slice(i, open)).trim(),
      headStart: base + headStart,
      body: css.slice(open + 1, close),
      bodyStart: base + open + 1,
    });
    i = close + 1;
  }
  return blocks;
}

/** Whitespace, stray semicolons, and comments are not content. */
function skipTrivia(css: string, i: number): number {
  while (i < css.length) {
    const c = css[i]!;
    if (c === "/" && css[i + 1] === "*") {
      const end = css.indexOf("*/", i + 2);
      i = end === -1 ? css.length : end + 2;
      continue;
    }
    if (c === " " || c === "\t" || c === "\n" || c === "\r" || c === ";" || c === "\f") {
      i++;
      continue;
    }
    return i;
  }
  return i;
}

/** The next `{` outside strings and comments, or -1. */
function indexOfBraceClean(css: string, from: number): number {
  let quote: string | undefined;
  for (let i = from; i < css.length; i++) {
    const c = css[i]!;
    if (quote !== undefined) {
      if (c === "\\") i++;
      else if (c === quote) quote = undefined;
      continue;
    }
    if (c === '"' || c === "'") {
      quote = c;
      continue;
    }
    if (c === "/" && css[i + 1] === "*") {
      const end = css.indexOf("*/", i + 2);
      i = end === -1 ? css.length : end + 1;
      continue;
    }
    if (c === "{") return i;
  }
  return -1;
}

/** The `}` closing the `{` at `open`, strings and comments aside. */
function matchBraceClean(css: string, open: number, root: string): number {
  let depth = 0;
  let quote: string | undefined;
  for (let i = open; i < css.length; i++) {
    const c = css[i]!;
    if (quote !== undefined) {
      if (c === "\\") i++;
      else if (c === quote) quote = undefined;
      continue;
    }
    if (c === '"' || c === "'") {
      quote = c;
      continue;
    }
    if (c === "/" && css[i + 1] === "*") {
      const end = css.indexOf("*/", i + 2);
      i = end === -1 ? css.length : end + 1;
      continue;
    }
    if (c === "{") depth++;
    else if (c === "}") {
      depth--;
      if (depth === 0) return i;
    }
  }
  throw new Error(`spin/primitives(${root}): unbalanced braces`);
}

/** `;`-terminated statements with the absolute offset of each one's start. */
function scanStatements(body: string, base: number): ScanStatement[] {
  const out: ScanStatement[] = [];
  let depth = 0;
  let quote: string | undefined;
  let start = -1;
  let current = "";
  const flush = (): void => {
    if (start !== -1) out.push({ text: current, start });
    current = "";
    start = -1;
  };
  for (let i = 0; i < body.length; i++) {
    const c = body[i]!;
    if (quote === undefined && c === "/" && body[i + 1] === "*") {
      const end = body.indexOf("*/", i + 2);
      i = (end === -1 ? body.length : end + 2) - 1;
      continue;
    }
    if (quote !== undefined) {
      if (start === -1) start = base + i;
      current += c;
      if (c === "\\") {
        current += body[i + 1] ?? "";
        i++;
      } else if (c === quote) quote = undefined;
      continue;
    }
    if (c === '"' || c === "'") {
      quote = c;
      if (start === -1) start = base + i;
      current += c;
      continue;
    }
    if (c === "(" || c === "[") depth++;
    else if (c === ")" || c === "]") depth = Math.max(0, depth - 1);
    if (c === ";" && depth === 0) {
      flush();
      continue;
    }
    if (start === -1 && c !== " " && c !== "\t" && c !== "\n" && c !== "\r" && c !== "\f") {
      start = base + i;
    }
    current += c;
  }
  flush();
  return out;
}

/** The first `:` outside strings, brackets, and comments, or -1. */
function indexOfColon(text: string): number {
  let depth = 0;
  let quote: string | undefined;
  for (let i = 0; i < text.length; i++) {
    const c = text[i]!;
    if (quote === undefined && c === "/" && text[i + 1] === "*") {
      const end = text.indexOf("*/", i + 2);
      i = end === -1 ? text.length : end + 1;
      continue;
    }
    if (quote !== undefined) {
      if (c === "\\") i++;
      else if (c === quote) quote = undefined;
      continue;
    }
    if (c === '"' || c === "'") {
      quote = c;
      continue;
    }
    if (c === "(" || c === "[") depth++;
    else if (c === ")" || c === "]") depth = Math.max(0, depth - 1);
    else if (c === ":" && depth === 0) return i;
  }
  return -1;
}

/** Top-level comma branches, split outside quotes, parens, and brackets. */
function splitSelectorList(selector: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let quote: string | undefined;
  let start = 0;
  for (let i = 0; i < selector.length; i++) {
    const c = selector[i]!;
    if (quote !== undefined) {
      if (c === "\\") i++;
      else if (c === quote) quote = undefined;
      continue;
    }
    if (c === '"' || c === "'") {
      quote = c;
      continue;
    }
    if (c === "(" || c === "[") depth++;
    else if (c === ")" || c === "]") depth = Math.max(0, depth - 1);
    else if (c === "," && depth === 0) {
      parts.push(selector.slice(start, i).trim());
      start = i + 1;
    }
  }
  parts.push(selector.slice(start).trim());
  return parts.filter((part) => part !== "");
}

/** Everything one lint pass shares. */
interface LintContext {
  readonly root: string;
  readonly knownVars: ReadonlySet<string>;
  readonly optionalVars: ReadonlySet<string>;
  readonly consumers: ReadonlySet<string>;
  readonly locals: ReadonlySet<string>;
  readonly diagnostics: SanctionedDiagnostic[];
}

/** Lint every statement of one selector block or keyframe step. */
function lintStatements(
  context: LintContext,
  starts: readonly number[],
  block: ScanBlock,
  parent: string | undefined,
): void {
  const selector = block.head.trim();
  const scope = parent === undefined ? selector : `${parent} ${selector}`;
  for (const statement of scanStatements(block.body, block.bodyStart)) {
    const text = statement.text.trim();
    if (text === "") continue;
    const pos = toLineCol(starts, statement.start);
    if (/[{}]/.test(stripStrings(text))) {
      context.diagnostics.push({
        ...pos,
        code: "nested-rule",
        message: `nested rule in "${scope}" is forbidden — one selector per block`,
      });
      continue;
    }
    if (text === "@apply" || text.startsWith("@apply ")) {
      const rest = text.slice("@apply".length).trim();
      if (rest === "") {
        context.diagnostics.push({
          ...pos,
          code: "empty-apply",
          message: `empty @apply in "${scope}" — name the Spin utilities it spends`,
        });
        continue;
      }
      for (const token of splitTokens(rest)) {
        if (/[!]/.test(token.replace(/\[[^\]]*\]/g, "").replace(/\([^)]*\)/g, ""))) {
          context.diagnostics.push({
            ...pos,
            code: "important-forbidden",
            message: `!important is forbidden in @apply for "${scope}"`,
          });
          break;
        }
      }
      continue;
    }
    if (text.startsWith("@")) {
      context.diagnostics.push({
        ...pos,
        code: "unsupported-at-rule",
        message: `unsupported at-rule "${text.split(/[\s(;]/, 1)[0]}" — only @supports/@media/@keyframes and @apply are allowed`,
      });
      continue;
    }
    const colon = indexOfColon(text);
    if (colon === -1) {
      context.diagnostics.push({
        ...pos,
        code: "malformed",
        message: `expected a declaration "property: value" but found "${text}" in "${scope}"`,
      });
      continue;
    }
    const prop = text.slice(0, colon).trim().toLowerCase();
    const value = text.slice(colon + 1).trim();
    const found = lintDeclaration(context, prop, value, text, scope);
    if (found !== undefined) context.diagnostics.push({ ...pos, ...found });
  }
}

/** Lane 1, lane 2, then the literal ban: the first finding wins. */
function lintDeclaration(
  context: LintContext,
  prop: string,
  value: string,
  text: string,
  scope: string,
): Omit<SanctionedDiagnostic, "line" | "column"> | undefined {
  if (prop.startsWith("--")) return lintRawValue(context, prop, value, text, scope);
  // A track's own padding is the one raw padding: a zero reset on a drawn
  // control, never a spacing step spelled as a length.
  if (
    prop === "padding" &&
    (value === "0" ||
      (/calc\(/.test(value) && /var\(--/.test(value)) ||
      eachVar(value).some((r) => r.name.startsWith("--card-")))
  ) {
    return lintRawValue(context, prop, value, text, scope);
  }
  // Every allowance below is a case no Spin utility spells identically:
  // `text-text` is dead by design (the default ink needs no name), so the
  // `color-text` read stays raw; `link-hover` is an optional token no utility
  // may require; `normal`/`inherit`/`0`/`1`/`50%` keyword resets name no theme
  // step; `my-*`/`mx-*`/`px-0` emit physical longhands or token reads where
  // the sheet needs a logical shorthand or a bare zero; and corner-scoped
  // `0` must not become the all-corner `rounded-none` shorthand.
  const lane = SANCTIONED_COVERED[prop];
  if (lane !== undefined) {
    // Structural arithmetic from theme variables is not a spacing step.
    if (
      (prop === "margin" || prop === "margin-inline" || prop === "margin-inline-start" || prop === "margin-inline-end" || prop === "padding-inline-start") &&
      /calc\(/.test(value) &&
      /var\(--/.test(value)
    ) {
      return lintRawValue(context, prop, value, text, scope);
    }
    if (prop === "padding-block-start" && eachVar(value).some((r) => r.name.startsWith("--card-"))) {
      return lintRawValue(context, prop, value, text, scope);
    }
    if ((prop === "margin-block" || prop === "margin-inline") && value === "0") {
      return lintRawValue(context, prop, value, text, scope);
    }
    if (prop === "margin-inline" && /^var\(--[a-zA-Z0-9-_]+\)$/.test(value)) {
      return lintRawValue(context, prop, value, text, scope);
    }
    if (prop === "border-radius" && (value === "0" || value === "50%")) {
      return lintRawValue(context, prop, value, text, scope);
    }
    if ((prop === "border-end-start-radius" || prop === "border-end-end-radius") && value === "0") {
      return lintRawValue(context, prop, value, text, scope);
    }
    if (prop === "background-color") {
      // Tinted fills no utility names: `bg-transparent` and `bg-current`
      // spend the keyword cases through `color.ts`, so only the `color-mix`
      // washes stay raw.
      if (value.startsWith("color-mix(")) {
        return lintRawValue(context, prop, value, text, scope);
      }
      const reads = eachVar(value, 0);
      if (
        reads.length > 0 &&
        (reads.every((read) => context.consumers.has(read.name)) || reads[0]!.name === "--table-zebra")
      ) {
        return lintRawValue(context, prop, value, text, scope);
      }
    }
    // Keycap and pressed-fill geometry no utility shapes: the `0`-led edge,
    // the `inset` depth stacks. Flat `none` is `shadow-none` instead.
    if (
      prop === "box-shadow" &&
      ((/^0\s+var\(--/.test(value) && /var\(--/.test(value)) ||
        (/inset/i.test(value) && /calc\(/.test(value) && /var\(--/.test(value)))
    ) {
      return lintRawValue(context, prop, value, text, scope);
    }
    if (
      prop === "color" &&
      (value === "inherit" || value === "var(--color-text)" || value === "var(--color-link-hover)")
    ) {
      return lintRawValue(context, prop, value, text, scope);
    }
    if (prop === "letter-spacing" && value === "normal") return lintRawValue(context, prop, value, text, scope);
    if (prop === "font-weight" && value === "normal") return lintRawValue(context, prop, value, text, scope);
    if (prop === "font-size" && value === "inherit") return lintRawValue(context, prop, value, text, scope);
    if (prop === "line-height" && (value === "0" || value === "1" || value === "1.5")) {
      return lintRawValue(context, prop, value, text, scope);
    }
    return {
      code: "utility-covered",
      message: `raw CSS declaration "${text}" in "${scope}" is forbidden — use @apply ${lane} with Spin utilities`,
    };
  }
  if (SANCTIONED_STRUCTURAL[prop] === undefined) {
    return {
      code: "unknown-property",
      message: `raw CSS property "${prop}" in "${scope}" is not allowlisted for sanctioned CSS — use @apply or a structural declaration`,
    };
  }
  return lintRawValue(context, prop, value, text, scope);
}

/** `!important`, type atoms, unknown variables, then raw literals. */
function lintRawValue(
  context: LintContext,
  prop: string,
  value: string,
  text: string,
  scope: string,
): Omit<SanctionedDiagnostic, "line" | "column"> | undefined {
  if (/!\s*important(?![\w-])/i.test(stripStrings(value))) {
    return {
      code: "important-forbidden",
      message: `!important is forbidden in sanctioned CSS for "${scope}"`,
    };
  }
  const reads = eachVar(value, 0);
  for (const read of reads) {
    if (read.name.startsWith("--font-style-")) {
      return {
        code: "type-atom-read",
        message: `custom property "${read.name}" is a type atom — use @apply type-* instead of reading type atoms directly`,
      };
    }
  }
  for (const read of reads) {
    if (
      context.knownVars.has(read.name) ||
      context.optionalVars.has(read.name) ||
      context.consumers.has(read.name) ||
      context.locals.has(read.name)
    ) {
      continue;
    }
    return {
      code: "unknown-css-var",
      message: `unknown custom property "${read.name}" in "${scope}" — not declared by the active theme, the consumer, or this sheet`,
    };
  }
  return lintLiteral(prop, value, text, scope, reads);
}

/** The value with its string literals blanked, keeping offsets. */
function stripStrings(value: string): string {
  let out = "";
  let quote: string | undefined;
  for (let i = 0; i < value.length; i++) {
    const c = value[i]!;
    if (quote !== undefined) {
      out += " ";
      if (c === "\\") {
        out += " ";
        i++;
      } else if (c === quote) quote = undefined;
      continue;
    }
    if (c === '"' || c === "'") {
      quote = c;
      out += " ";
      continue;
    }
    out += c;
  }
  return out;
}

/** Every `var(--name[, fallback])` read, nested ones included. */
export function eachVar(value: string, base = 0): VarRead[] {
  const reads: VarRead[] = [];
  let quote: string | undefined;
  let i = 0;
  while (i < value.length) {
    const c = value[i]!;
    if (quote !== undefined) {
      if (c === "\\") i += 2;
      else {
        if (c === quote) quote = undefined;
        i++;
      }
      continue;
    }
    if (c === '"' || c === "'") {
      quote = c;
      i++;
      continue;
    }
    if ((c === "v" || c === "V") && /^var\(/i.test(value.slice(i, i + 4))) {
      const parsed = readVarCall(value, i);
      if (parsed === undefined) {
        i += 4;
        continue;
      }
      if (/^--[a-zA-Z0-9-_]+$/.test(parsed.name)) {
        reads.push({
          name: parsed.name,
          nameStart: base + parsed.nameStart,
          nameEnd: base + parsed.nameEnd,
          hasFallback: parsed.hasFallback,
        });
      }
      for (const inner of eachVar(value.slice(parsed.innerStart, parsed.close), base + parsed.innerStart)) {
        reads.push(inner);
      }
      i = parsed.close + 1;
      continue;
    }
    i++;
  }
  return reads;
}

/** The bounds of one `var(` call: its name span, fallback flag, and close. */
function readVarCall(
  value: string,
  open: number,
): { name: string; nameStart: number; nameEnd: number; hasFallback: boolean; innerStart: number; close: number } | undefined {
  let innerStart = open + 4;
  while (innerStart < value.length && /\s/.test(value[innerStart]!)) innerStart++;
  let depth = 1;
  let quote: string | undefined;
  let nameEnd = -1;
  let hasFallback = false;
  for (let k = innerStart; k < value.length; k++) {
    const c = value[k]!;
    if (quote !== undefined) {
      if (c === "\\") k++;
      else if (c === quote) quote = undefined;
      continue;
    }
    if (c === '"' || c === "'") {
      quote = c;
      continue;
    }
    if (c === "(") depth++;
    else if (c === ")") {
      depth--;
      if (depth === 0) {
        if (nameEnd === -1) nameEnd = k;
        return {
          name: value.slice(innerStart, nameEnd).trim(),
          nameStart: innerStart,
          nameEnd,
          hasFallback,
          innerStart,
          close: k,
        };
      }
    } else if (c === "," && depth === 1 && nameEnd === -1) {
      nameEnd = k;
      hasFallback = true;
    }
  }
  return undefined;
}

/** Raw lengths, hex and named colors, and non-channel rgb: the first wins. */
function lintLiteral(
  prop: string,
  value: string,
  text: string,
  scope: string,
  reads: readonly VarRead[],
): Omit<SanctionedDiagnostic, "line" | "column"> | undefined {
  if ((prop === "max-width" && value.trim() === "65ch") || (prop === "background-size" && value.trim() === "300% 100%")) {
    return undefined;
  }
  const plain = stripStrings(value);
  const skips: Array<{ from: number; to: number }> = reads.map((read) => ({
    from: read.nameStart,
    to: read.nameEnd,
  }));
  const skipped = (pos: number): number => {
    for (const span of skips) {
      if (pos >= span.from && pos < span.to) return span.to;
    }
    return -1;
  };
  const gradStack: boolean[] = [];
  let quote: string | undefined;
  let i = 0;
  while (i < plain.length) {
    const jump = skipped(i);
    if (jump !== -1) {
      i = jump;
      continue;
    }
    const c = plain[i]!;
    if (quote !== undefined) {
      if (c === "\\") i += 2;
      else {
        if (c === quote) quote = undefined;
        i++;
      }
      continue;
    }
    if (c === '"' || c === "'") {
      quote = c;
      i++;
      continue;
    }
    const fn = /^[a-zA-Z][a-zA-Z0-9-]*\(/.exec(plain.slice(i));
    if (fn !== null) {
      const name = fn[0]!.slice(0, -1).toLowerCase();
      if (name === "rgb" || name === "rgba") {
        const close = matchParen(plain, i + fn[0]!.length - 1);
        const inner = close === -1 ? plain.slice(i) : plain.slice(i, close + 1);
        if (!isChannelRgba(name, inner)) {
          return {
            code: "raw-literal",
            message: `raw literal "${inner}" in "${text}" is forbidden in sanctioned CSS — spend a token`,
          };
        }
        i = close === -1 ? plain.length : close + 1;
        continue;
      }
      if (name === "url") {
        const close = matchParen(plain, i + fn[0]!.length - 1);
        i = close === -1 ? plain.length : close + 1;
        continue;
      }
      gradStack.push(SANCTIONED_GRADIENTS[name] === true);
      i += fn[0]!.length;
      continue;
    }
    if (c === ")") {
      gradStack.pop();
      i++;
      continue;
    }
    if (c === "#") {
      const hex = /^#[0-9a-fA-F]{3,8}\b/.exec(plain.slice(i));
      if (hex !== null) {
        return {
          code: "raw-literal",
          message: `raw literal "${hex[0]}" in "${text}" is forbidden in sanctioned CSS — spend a token`,
        };
      }
      i++;
      continue;
    }
    const num = /^-?\d*\.?\d+/.exec(plain.slice(i));
    if (num !== null && (i === 0 || !/[a-zA-Z0-9-_.]/.test(plain[i - 1]!))) {
      const after = i + num[0]!.length;
      const amount = Number(num[0]);
      if (plain[after] === "%") {
        const inGeometry = gradStack.some((frame) => frame);
        if (!inGeometry && amount !== 0 && amount !== 50 && amount !== 100) {
          return {
            code: "raw-literal",
            message: `raw literal "${num[0]}%" in "${text}" is forbidden in sanctioned CSS — spend a token`,
          };
        }
        i = after + 1;
        continue;
      }
      const unit = /^[a-zA-Z]+/.exec(plain.slice(after));
      if (unit !== null) {
        const word = unit[0]!.toLowerCase();
        const fullViewport = amount === 100 && (word === "vw" || word === "vh");
        if (SANCTIONED_UNITS[word] === true && amount !== 0 && !fullViewport) {
          return {
            code: "raw-literal",
            message: `raw literal "${num[0]}${unit[0]}" in "${text}" is forbidden in sanctioned CSS — spend a token`,
          };
        }
        i = after + unit[0]!.length;
        continue;
      }
      i = after;
      continue;
    }
    const word = /^[a-zA-Z][a-zA-Z0-9-]*/.exec(plain.slice(i));
    if (word !== null && (i === 0 || !/[a-zA-Z0-9-_.]/.test(plain[i - 1]!))) {
      if (SANCTIONED_COLORS[word[0]!.toLowerCase()] === true) {
        return {
          code: "raw-literal",
          message: `raw literal "${word[0]}" in "${text}" is forbidden in sanctioned CSS — spend a token`,
        };
      }
      i += word[0]!.length;
      continue;
    }
    i++;
  }
  return undefined;
}

/** The matching `)` for the `(` at `open`, strings aside, or -1. */
function matchParen(text: string, open: number): number {
  let depth = 0;
  let quote: string | undefined;
  for (let k = open; k < text.length; k++) {
    const c = text[k]!;
    if (quote !== undefined) {
      if (c === "\\") k++;
      else if (c === quote) quote = undefined;
      continue;
    }
    if (c === '"' || c === "'") {
      quote = c;
      continue;
    }
    if (c === "(") depth++;
    else if (c === ")") {
      depth--;
      if (depth === 0) return k;
    }
  }
  return -1;
}

/** `rgba(0|255, 0|255, 0|255, ...)`: a shadow or mask channel, not a color. */
function isChannelRgba(name: string, call: string): boolean {
  if (name !== "rgba") return false;
  const inner = call.slice(call.indexOf("(") + 1, call.lastIndexOf(")"));
  const channels = inner.match(/-?\d*\.?\d+%?/g) ?? [];
  if (channels.length < 3) return false;
  return channels.slice(0, 3).every((channel) => {
    if (channel.endsWith("%")) return false;
    const amount = Number(channel);
    return amount === 0 || amount === 255;
  });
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
