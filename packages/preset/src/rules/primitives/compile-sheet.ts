import { symbols, toEscapedSelector } from "@unocss/core";
import type {
  CSSEntry,
  RuleContext,
  Variant,
  VariantContext,
  VariantHandler,
  VariantHandlerContext,
  VariantObject,
} from "@unocss/core";
import type { Theme } from "@spinjs/theme/theme-types";
import type { SpinRule } from "../../utils/lookup.ts";
import { parsePrimitiveSheet } from "./parse-sheet.ts";
import {
  checkSheetCollisions,
  deriveTriggers,
  reachesPast,
  splitSelectorList,
  transformSelectorToClassMode,
  type ClaimedSheetSelectors,
} from "./scope-check.ts";
import { keepPrimitiveDecl, validateParsedSheet } from "./validate-sheet.ts";

/** One primitive stylesheet, claimed for a primitive root. */
export interface PrimitiveStyleSource {
  readonly root: string;
  readonly css: string;
  /** Custom properties the consumer (not the theme) provides, `--`-prefixed. */
  readonly consumerVars?: readonly string[];
  /** Explicit trigger tokens when selectors must attach to fixed tag triggers. */
  readonly triggers?: readonly string[];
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

interface RawDecl {
  readonly prop: string;
  readonly value: string;
}

interface CompiledBlock {
  readonly selector: string;
  readonly parent: string | undefined;
  readonly utils: readonly string[];
  readonly raw: readonly RawDecl[];
  readonly trigger: string;
  readonly classTrigger: boolean;
}

export type AsyncUtilityResolver = (
  util: string,
) => Promise<readonly ResolvedUtility[] | undefined>;

interface SyncResolverContext {
  readonly resolveUtility?: UtilityResolver;
  readonly resolveAsync?: AsyncUtilityResolver;
  readonly resolveTheme?: unknown;
  readonly skipMissing?: boolean;
}

function escapeRegExp(token: string): string {
  return token.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function isPromiseLike(value: unknown): value is PromiseLike<unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    "then" in value &&
    typeof value.then === "function"
  );
}

function combineParent(
  root: string,
  block: CompiledBlock,
  outer: string | undefined,
  inner: string | undefined,
): string | undefined {
  if (outer === undefined) return inner;
  if (inner === undefined || inner === outer) return outer;
  throw new Error(
    `spin/primitives(${root}): cannot apply a variant that wraps "${inner}" inside "${outer}" in "${block.selector}" — move one condition to the selector`,
  );
}

function parseSource(
  source: PrimitiveStyleSource,
  knownVars: ReadonlySet<string>,
  optionalVars: ReadonlySet<string>,
  primitiveMode: "tag" | "class" = "tag",
): { blocks: CompiledBlock[]; keyframes: string[]; claimedSelectors: string[] } {
  const parsed = parsePrimitiveSheet(source.css, source.root);
  const diagnostics = validateParsedSheet(parsed, knownVars, {
    optionalVars,
    consumerVars: source.consumerVars,
  });
  if (diagnostics.length > 0) {
    const first = diagnostics[0]!;
    throw new Error(
      `spin/primitives(${source.root}): ${first.message} (${first.code} at ${first.line}:${first.column})`,
    );
  }

  const keyframes: string[] = [];
  for (const kf of parsed.keyframes) {
    const steps: string[] = [];
    for (const step of kf.steps) {
      const kept = step.decls.filter((decl) =>
        keepPrimitiveDecl(decl.value, knownVars, parsed.locals),
      );
      if (kept.length > 0) {
        steps.push(
          `${step.selector} { ${kept.map((d) => `${d.prop}: ${d.value};`).join(" ")} }`,
        );
      }
    }
    if (steps.length > 0) {
      keyframes.push(`${kf.header} { ${steps.join(" ")} }`);
    }
  }

  const blocks: CompiledBlock[] = [];
  const claimedSelectors: string[] = [];
  for (const rule of parsed.rules) {
    const raw = rule.decls
      .filter((decl) => keepPrimitiveDecl(decl.value, knownVars, parsed.locals))
      .map((decl) => ({ prop: decl.prop, value: decl.value }));

    let selector = rule.selector;
    if (primitiveMode === "class") {
      selector = transformSelectorToClassMode(selector, source.root);
      if (selector === "") continue;
    }
    claimedSelectors.push(selector);

    if (primitiveMode !== "class" && source.triggers !== undefined && source.triggers.length > 0) {
      for (const trigger of source.triggers) {
        blocks.push({
          selector,
          parent: rule.parent,
          utils: rule.utils,
          raw,
          trigger,
          classTrigger: false,
        });
      }
      continue;
    }

    for (const { trigger, classTrigger } of deriveTriggers(selector, source.root)) {
      blocks.push({
        selector,
        parent: rule.parent,
        utils: rule.utils,
        raw,
        trigger,
        classTrigger,
      });
    }
  }
  return { blocks, keyframes, claimedSelectors };
}

function attachResolved(
  root: string,
  block: CompiledBlock,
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
  block: CompiledBlock,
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

function canResolveSync(blocks: readonly CompiledBlock[], options: SyncResolverContext): boolean {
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
  blocks: readonly CompiledBlock[],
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
            resolvedList = await options.resolveAsync?.(util);
          }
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

/**
 * Compile primitive/component CSS into lazy Uno rules.
 *
 * Each selector block attaches to the rule its trigger token matches; `@apply`
 * resolves through the active utility resolver against the authored selector.
 */
export function compileApplyPrimitives(
  sources: readonly PrimitiveStyleSource[],
  options?: {
    readonly knownVars?: ReadonlySet<string>;
    readonly optionalVars?: ReadonlySet<string>;
    readonly resolveUtility?: UtilityResolver;
    readonly resolveAsync?: AsyncUtilityResolver;
    readonly resolveTheme?: unknown;
    readonly skipMissing?: boolean;
    readonly primitiveMode?: "tag" | "class";
  },
): CompiledPrimitiveRule {
  const knownVars = options?.knownVars ?? new Set<string>();
  const optionalVars = options?.optionalVars ?? new Set<string>();
  const primitiveMode = options?.primitiveMode ?? "tag";
  const rules: SpinRule[] = [];
  const variants = new Set<string>();
  const utilities = new Set<string>();
  const keyframes = new Set<string>();
  const claimedSheets: ClaimedSheetSelectors[] = [];

  for (const source of sources) {
    const parsed = parseSource(source, knownVars, optionalVars, primitiveMode);
    claimedSheets.push({ root: source.root, selectors: parsed.claimedSelectors });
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

    const byTrigger = new Map<string, CompiledBlock[]>();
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
  checkSheetCollisions(claimedSheets);
  return {
    rules,
    variants: [...variants].sort(),
    utilities: [...utilities].sort(),
    keyframes: [...keyframes],
  };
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
  type VariantMatch = [
    raw: string,
    processed: string,
    handlers: VariantHandler[],
    seen: Set<VariantObject<Theme>>,
  ];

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
    return deduped
      .map(([k, v]) => (k === "__body__" ? String(v) : `${k}:${String(v)};`))
      .join("");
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
      items = result.some((i) => !Array.isArray(i) || Array.isArray(i[0]))
        ? result
        : [result];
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
          handlers = [
            { selector: record[SYMBOLS.selector] as VariantHandler["selector"] },
            ...handlers,
          ];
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
            return (v.handle ?? ((i, next) => next(i)))(
              {
                ...input,
                entries,
                selector: selector || input.selector,
                parent: parents[0] || input.parent,
                parentOrder: typeof parents[1] === "number" ? parents[1] : input.parentOrder,
              },
              prev,
            );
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
