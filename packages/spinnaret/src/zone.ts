import { PROP_TIERS, type PropTier } from "./catalog.ts";
import {
  localsOf,
  parseSource,
  scanFile,
  scopeOf,
  type CallSite,
  type CallValue,
} from "./usage.ts";

export type TypedUtilitiesPolicy = "*" | readonly string[];

export interface TypedZoneViolation {
  readonly file: string;
  readonly line: number;
  readonly column: number;
  readonly prop: string;
  readonly tier: PropTier;
  readonly message: string;
  readonly fix: string;
}

export interface TypedZoneScanOptions {
  readonly specifierPrefix?: string | readonly string[];
}

const isRecord = (value: unknown): value is Record<string, CallValue> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

export function tierOfUiProp(prop: string): PropTier | undefined {
  if (prop === "textStyle") return "structure";
  return PROP_TIERS.get(prop);
}

export function utilitiesPolicyAllows(policy: TypedUtilitiesPolicy, tier: PropTier): boolean {
  if (policy === "*") return true;
  if (tier === "layout") return policy.includes("layout") || policy.includes("spacing");
  if (tier === "structure") return policy.includes("structure") || policy.includes("type-voice");
  return policy.includes(tier);
}

function policyText(policy: TypedUtilitiesPolicy): string {
  return policy === "*" ? '"*"' : JSON.stringify(policy);
}

function propertyNames(call: CallSite): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  const push = (name: unknown): void => {
    if (typeof name !== "string" || name === "states" || name === "nest" || name === "vars") return;
    if (seen.has(name)) return;
    seen.add(name);
    out.push(name);
  };
  for (const key of Object.keys(call.arg)) push(key);
  const states = call.arg["states"];
  if (isRecord(states)) {
    for (const state of Object.values(states)) {
      if (isRecord(state)) {
        for (const key of Object.keys(state)) push(key);
      }
    }
  }
  return out;
}

export function typedZoneViolationsForCalls(
  file: string,
  calls: readonly CallSite[],
  policy: TypedUtilitiesPolicy,
): TypedZoneViolation[] {
  if (policy === "*") return [];
  const out: TypedZoneViolation[] = [];
  for (const call of calls) {
    for (const prop of propertyNames(call)) {
      const tier = tierOfUiProp(prop);
      if (tier === undefined || utilitiesPolicyAllows(policy, tier)) continue;
      const at = call.positions?.[prop];
      out.push({
        file,
        line: at?.line ?? call.line ?? 1,
        column: at?.column ?? call.column ?? 1,
        prop,
        tier,
        message: `ui() property "${prop}" uses the ${tier} tier, which is not allowed in host files under utilities policy ${policyText(policy)}.`,
        fix:
          "Move this property into a `.spin` component or DS primitive; host files may use layout/spacing and consume primitives/components.",
      });
    }
  }
  return out;
}

export function scanUiCalls(
  source: string,
  filename: string,
  options: TypedZoneScanOptions = {},
): CallSite[] {
  const parsed = parseSource(source, filename);
  const scope = scopeOf(parsed);
  const locals = localsOf(parsed);
  const prefix =
    options.specifierPrefix === undefined
      ? []
      : typeof options.specifierPrefix === "string"
        ? [options.specifierPrefix]
        : options.specifierPrefix;
  const scanned = scanFile(parsed, scope, [], {
    prefix,
    files: [filename],
    bindings: new Map(),
    file: filename,
    locals: locals.locals,
    aliases: locals.aliases,
    sources: locals.sources,
  });
  return scanned.uiCalls;
}

export function typedZoneViolations(
  source: string,
  filename: string,
  policy: TypedUtilitiesPolicy,
  options: TypedZoneScanOptions = {},
): TypedZoneViolation[] {
  if (policy === "*") return [];
  return typedZoneViolationsForCalls(filename, scanUiCalls(source, filename, options), policy);
}
