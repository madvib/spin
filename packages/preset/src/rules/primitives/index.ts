import { cssVarName, indexTree, minimalLanguage, parseTokens } from "@spinjs/theme";
import type { SpinRule } from "../../utils/lookup.ts";
import { shippedOptionalVars } from "../../utils/theme-ref.ts";
import {
  compileApplyPrimitives,
  type AsyncUtilityResolver,
  type PrimitiveStyleSource,
  type UtilityResolver,
} from "./compile-sheet.ts";
import { PRIMITIVE_SHEET_CSS } from "./sheets.ts";

const CONSUMER_VARS: Partial<Record<keyof typeof PRIMITIVE_SHEET_CSS, readonly string[]>> = {
  range: ["--range-progress"],
  swatch: ["--swatch"],
};

// Trial: prefixed variant tokens are unique per root, so no sheet needs tag
// attachment to dodge collisions; derivation alone scopes every block.
const EXPLICIT_TRIGGERS: Partial<Record<keyof typeof PRIMITIVE_SHEET_CSS, readonly string[]>> = {};

export const PRIMITIVE_SHEETS: Readonly<Record<string, PrimitiveStyleSource>> = Object.fromEntries(
  (Object.keys(PRIMITIVE_SHEET_CSS) as Array<keyof typeof PRIMITIVE_SHEET_CSS>).map((root) => [
    root,
    {
      root,
      css: PRIMITIVE_SHEET_CSS[root],
      ...(CONSUMER_VARS[root] !== undefined ? { consumerVars: CONSUMER_VARS[root] } : {}),
      ...(EXPLICIT_TRIGGERS[root] !== undefined ? { triggers: EXPLICIT_TRIGGERS[root] } : {}),
    },
  ]),
);

let cachedVars: ReadonlySet<string> | undefined;
function defaultKnownVars(): ReadonlySet<string> {
  if (cachedVars !== undefined) return cachedVars;
  const parsed = parseTokens(minimalLanguage);
  if (!parsed.ok) return new Set();
  const vars = indexTree(parsed.tree).vars;
  cachedVars = new Set(Object.values(vars).map((leaf) => cssVarName(leaf.path)));
  return cachedVars;
}

export interface PrimitiveRuleOptions {
  readonly knownVars?: ReadonlySet<string>;
  readonly optionalVars?: ReadonlySet<string>;
  readonly resolveUtility?: UtilityResolver;
  readonly resolveAsync?: AsyncUtilityResolver;
  readonly resolveTheme?: unknown;
  readonly skipMissing?: boolean;
  readonly includeProse?: boolean;
  readonly primitiveMode?: "tag" | "class";
}

export function primitiveRules(
  roots: readonly string[],
  options: PrimitiveRuleOptions = {},
): SpinRule[] {
  const includeProse = options.includeProse ?? true;
  const sources: PrimitiveStyleSource[] = [];
  for (const [name, source] of Object.entries(PRIMITIVE_SHEETS)) {
    if (name === "prose") {
      if (includeProse) sources.push(source);
      continue;
    }
    if (roots.includes(name)) sources.push(source);
  }
  if (sources.length === 0) return [];
  return compileApplyPrimitives(sources, {
    knownVars: options.knownVars ?? defaultKnownVars(),
    optionalVars: options.optionalVars ?? shippedOptionalVars(),
    ...(options.resolveUtility !== undefined ? { resolveUtility: options.resolveUtility } : {}),
    ...(options.resolveAsync !== undefined ? { resolveAsync: options.resolveAsync } : {}),
    ...(options.resolveTheme !== undefined ? { resolveTheme: options.resolveTheme } : {}),
    ...(options.skipMissing !== undefined ? { skipMissing: options.skipMissing } : {}),
    ...(options.primitiveMode !== undefined ? { primitiveMode: options.primitiveMode } : {}),
  }).rules;
}
