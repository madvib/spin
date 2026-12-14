/** The engine: rules over a tree, findings out as data (the caller writes them). */

import { parseSync } from "oxc-parser";
import type {
  AttrValue,
  ComponentIr,
  Node as SyntaxNode,
} from "@spinjs/runtime/runtime";
import {
  classSiteRemovalOf,
  classSitesOf,
  type ClassSite,
  type ClassSiteToken,
} from "./class-sites.ts";
import { checkClosedVocabulary } from "./closed-vocabulary.ts";
import type {
  AncestorFacts,
  ClassFacts,
  Position,
  SemanticOptions,
  TextEdit,
} from "./core.ts";
import type { EngineAnswers } from "./engine-types.ts";
import { PARSE_BUDGET_MS, ParseBudgetError } from "./generated.ts";
import { factsForFile } from "./provider.ts";
import { THEME_STYLE_PROPERTIES } from "./vocabulary.ts";
import {
  collectExpressionBranches,
  type GateContext,
  type GateNode,
  renderMessage,
  type RuleName,
  RULES,
} from "./rules.ts";
import { walk, type WalkNode } from "./walk.ts";

/** One finding, as the engine reports it. */
export interface Diagnostic {
  /** The file the finding is in. */
  readonly file: string;
  /** The line, counted from one. */
  readonly line: number;
  /** The column, counted from one — the convention every linter prints. */
  readonly column: number;
  /** The rule's name, as a configuration writes it. */
  readonly ruleId: string;
  /** The message id the rule reported under. */
  readonly messageId: string;
  /** The sentence the message id stands for. */
  readonly message: string;
  /** What to do about the finding, in the rule's own words. */
  readonly remedy?: string;
  /** How bad it is: the rule's own stance. */
  readonly severity: "error" | "warning";
  /** The edit that settles the finding, when the finding has one. */
  readonly fix?: TextEdit;
}

/**
 * The rules that run, and the dials they read.
 *
 * Resolved: the service answers with these, the engine runs them.
 */
export interface RuleRun {
  /** The rules to run. */
  readonly rules: readonly RuleName[];
  /** The dials the semantic rules read. */
  readonly semantic: SemanticOptions;
  /** What the style engine answers. The caller fills it; the engine owns the filling. */
  readonly answers: EngineAnswers;
}

/**
 * The tree of a file, as the rules read it. The parser is Babel's, not a
 * TypeScript-API parser: it reads the same TS/JSX without loading the
 * project's TypeScript, and its nodes carry ESTree names where rules read.
 */
function lineStarts(code: string): number[] {
  const starts = [0];
  for (let i = 0; i < code.length; i++) {
    if (code.charCodeAt(i) === 10) starts.push(i + 1);
  }
  return starts;
}

function locationAt(
  starts: readonly number[],
  offset: number,
): { line: number; column: number } {
  let lo = 0;
  let hi = starts.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if ((starts[mid] as number) <= offset) lo = mid + 1;
    else hi = mid - 1;
  }
  const lineIdx = Math.max(0, lo - 1);
  const safeOffset = Math.max(0, offset);
  return { line: lineIdx + 1, column: safeOffset - (starts[lineIdx] as number) };
}

function attachLocations(value: unknown, starts: readonly number[]): unknown {
  if (Array.isArray(value)) {
    for (const item of value) attachLocations(item, starts);
    return value;
  }
  if (typeof value !== "object" || value === null) return value;
  const node = value as Record<string, unknown>;
  const start = node["start"];
  if (typeof start === "number" && node["loc"] === undefined) {
    node["loc"] = { start: locationAt(starts, start) };
  }
  for (const key of Object.keys(node)) {
    if (key === "loc" || key === "range") continue;
    attachLocations(node[key], starts);
  }
  return value;
}

export function parseFile(code: string, filename: string): WalkNode {
  const lang = filename.endsWith(".tsx")
    ? "tsx"
    : filename.endsWith(".jsx")
      ? "jsx"
      : filename.endsWith(".js") || filename.endsWith(".mjs") || filename.endsWith(".cjs")
        ? "js"
        : "ts";
  const parsed = parseSync(filename, code, {
    lang,
    sourceType: "module",
    range: true,
  });
  if (parsed?.errors?.length) {
    throw new SyntaxError(parsed.errors[0]?.message ?? "Unable to parse file");
  }
  if (parsed?.program === undefined) {
    throw new SyntaxError("Unable to parse file");
  }
  return attachLocations(parsed.program, lineStarts(code)) as WalkNode;
}

/** The findings in one tree, each rule given its own context. */
export function lintTree(
  filename: string,
  ast: WalkNode,
  run: RuleRun,
  code?: string,
): Diagnostic[] {
  const findings: Diagnostic[] = [];
  const visitors = new Map<string, ((node: GateNode) => void)[]>();

  for (const name of run.rules) {
    const rule = RULES[name];
    if (rule === undefined) continue;
    const context: GateContext = {
      filename,
      options: [run.semantic],
      answers: run.answers,
      ...(code === undefined ? {} : { sourceCode: { text: code } }),
      report(descriptor) {
        let fix: TextEdit | undefined;
        try {
          fix = descriptor.fix?.();
        } catch {
          fix = undefined;
        }
        const position = {
          line: descriptor.node.loc?.start.line ?? 0,
          column: descriptor.node.loc?.start.column ?? 0,
        };
        const remedy = descriptor.remedy;
        findings.push({
          file: filename,
          line: position.line,
          column: position.column + 1,
          ruleId: `spin/${name}`,
          messageId: descriptor.messageId,
          message: renderMessage(rule.meta, {
            messageId: descriptor.messageId,
            data: descriptor.data ?? {},
            position,
          }),
          ...(remedy === undefined ? {} : { remedy }),
          severity: descriptor.severity ??
            (rule.meta.type === "problem" ? "error" : "warning"),
          ...(fix === undefined ? {} : { fix }),
        });
      },
    };
    let created: Record<string, (node: GateNode) => void>;
    try {
      created = rule.create(context);
    } catch {
      continue;
    }
    for (const [type, visitor] of Object.entries(created ?? {})) {
      if (typeof visitor !== "function") continue;
      const list = visitors.get(type) ?? [];
      list.push(visitor);
      visitors.set(type, list);
    }
  }

  walk(ast, (node) => {
    for (const visitor of visitors.get(node.type) ?? []) {
      try {
        visitor(node);
      } catch {
        // One rule choking on a malformed node must not kill the lint.
      }
    }
  });
  // Rules get the same end-of-file visit ESLint/oxlint dispatch natively.
  for (const visitor of visitors.get("Program:exit") ?? []) {
    try {
      visitor(ast as GateNode);
    } catch {
      // As above: a malformed tree must not kill the lint.
    }
  }
  return findings;
}

/** Findings in markup no parser reads; unparseable fragments fall back to a text walk. */
export async function lintMarkup(
  filename: string,
  code: string,
  run: RuleRun,
): Promise<Diagnostic[]> {
  const blank = (match: string): string => match.replace(/[^\n]/g, " ");
  const out: Diagnostic[] = [];
  if (run.rules.includes("no-handwritten-tokens")) {
    out.push(...styleTagFindings(filename, code));
  }
  const runtime = await import("@spinjs/runtime/runtime").catch(() => undefined);
  let prepared = code;
  if (filename.endsWith(".astro")) {
    prepared = prepared.replace(/^---[\s\S]*?---/, blank);
  }
  prepared = prepared
    .replace(/<!--[\s\S]*?-->/g, blank)
    .replace(/<script(\s[^>]*)?>[\s\S]*?<\/script>/g, blank)
    .replace(/<style(\s[^>]*)?>[\s\S]*?<\/style>/g, blank)
    .replace(/<scope>[\s\S]*?<\/scope>/g, blank);
  if (filename.endsWith(".vue")) {
    prepared = prepared
      .replace(/<\/?template(\s[^>]*)?>/g, blank)
      .replace(/(?:v-bind)?:class\s*=\s*"([^"]*)"/g, "class={$1}")
      .replace(/(?:v-bind)?:class\s*=\s*'([^']*)'/g, "class={$1}");
  }
  if (filename.endsWith(".svelte")) {
    prepared = prepared
      .replace(/\{[#/:@][a-zA-Z][^}]*\}/g, blank)
      .replace(/\bclass:([a-zA-Z0-9_:/-]+)=\{([^}]+)\}/g, 'class={$2 ? "$1" : ""}')
      .replace(/(?<=\s)class:([a-zA-Z_$][a-zA-Z0-9_$]*)(?=\s|\/?>)/g, 'class={$1 ? "$1" : ""}');
  }
  if (runtime === undefined) {
    return [...out, ...lintMarkupText(filename, prepared, run)];
  }
  const stripped = runtime.expandVariantGroups(prepared);
  try {
    return [...out, ...lintComponentIr(filename, stripped, code, run, runtime)];
  } catch {
    return [...out, ...lintMarkupText(filename, prepared, run)];
  }
}

/** `<style>` findings, before the strip blanks them. Document shells and framework-owned (`id`) blocks are exempt. */
function styleTagFindings(filename: string, code: string): Diagnostic[] {
  if (/<!doctype html/i.test(code) && /<html[\s>]/.test(code)) return [];
  const out: Diagnostic[] = [];
  const pattern = /<style(\s[^>]*)?>/g;
  const positionOf = makePositioner(code);
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(code)) !== null) {
    const attrs = match[1] ?? "";
    if (/\bid\s*=/.test(attrs)) continue;
    pushFindings(out, filename, "no-handwritten-tokens", positionOf(match.index), [
      {
        messageId: "styleTag",
        data: {},
        remedy: "Move styles into theme tokens or utility classes.",
      },
    ]);
  }
  return out;
}

/** Theme-owned properties an inline `style` value sets (CSS spelling, lowercased). */
function inlineThemeProps(value: string): string[] {
  const out: string[] = [];
  for (const declaration of value.split(";")) {
    const colon = declaration.indexOf(":");
    if (colon < 0) continue;
    const name = declaration.slice(0, colon).trim().toLowerCase();
    if (name !== "" && THEME_STYLE_PROPERTIES.has(name)) out.push(name);
  }
  return out;
}

type AncestorFrame = { readonly tag?: string; readonly classes: string[] };

/** A 1-based position lookup over one source, built once per lint. */
function makePositioner(code: string): (offset: number) => Position {
  const starts = lineStarts(code);
  return (offset: number): Position => {
    const { line, column } = locationAt(starts, offset);
    return { line, column: column + 1 };
  };
}

/** A finding on its way out as a diagnostic. */
type PushedFinding = {
  readonly messageId: string;
  readonly data: Record<string, string>;
  readonly remedy?: string;
  readonly severity?: "error" | "warning";
  readonly fix?: TextEdit;
};

/** Push one diagnostic per finding, at the element's own position. */
function pushFindings(
  out: Diagnostic[],
  filename: string,
  ruleId: RuleName,
  position: Position,
  findings: readonly PushedFinding[],
): void {
  const meta = RULES[ruleId].meta;
  for (const finding of findings) {
    const remedy = finding.remedy;
    out.push({
      file: filename,
      line: position.line,
      column: position.column,
      ruleId: `spin/${ruleId}`,
      messageId: finding.messageId,
      message: renderMessage(meta, {
        messageId: finding.messageId,
        data: finding.data ?? {},
        position,
      }),
      ...(remedy === undefined ? {} : { remedy }),
      severity: finding.severity ??
        (meta.type === "problem" ? "error" : "warning"),
      ...(finding.fix === undefined ? {} : { fix: finding.fix }),
    });
  }
}

/** The token naming a class, preferring a site inside the current element. */
function classTokenFor(
  sites: readonly ClassSite[],
  span: { readonly start: number; readonly end: number } | undefined,
  cls: string,
  runtime: typeof import("@spinjs/runtime/runtime"),
): ClassSiteToken | undefined {
  let fallback: ClassSiteToken | undefined;
  for (const site of sites) {
    const token = site.tokens.find((candidate) =>
      runtime.expandVariantGroups(candidate.value).split(/\s+/).includes(cls),
    );
    if (token === undefined) continue;
    if (span !== undefined && site.range[0] >= span.start && site.range[1] <= span.end) {
      return token;
    }
    fallback ??= token;
  }
  return fallback;
}

/** Walk a component IR, asking every enabled rule at each element. */
function lintComponentIr(
  filename: string,
  stripped: string,
  code: string,
  run: RuleRun,
  runtime: typeof import("@spinjs/runtime/runtime"),
): Diagnostic[] {
  const parseStart = Date.now();
  const ir: ComponentIr = runtime.parse(stripped);
  if (Date.now() - parseStart > PARSE_BUDGET_MS) throw new ParseBudgetError(filename);
  const positionOf = makePositioner(code);
  const facts = factsForFile(filename, run.answers);
  const out: Diagnostic[] = [];
  const sites = classSitesOf(filename, code);
  const ancestors: AncestorFrame[] = [];
  const visit = (node: SyntaxNode): void => {
    if (node.kind === "text") return;
    if (node.kind === "for") {
      for (const child of node.body ?? []) visit(child);
      return;
    }
    const classAttrs = (node.attrs ?? []).filter(
      (attr) =>
        attr.name === "class" ||
        attr.name === "className" ||
        attr.name === "classList",
    );
    const classResting: string[] = [];
    const conditional: string[][] = [];
    const elementGuarded = new Map<string, string[]>();
    const collectExpr = (expr: string, fallback: readonly string[]): void => {
      try {
        const parsed = parseSync("expr.ts", `(${expr})`, {
          lang: "ts",
          sourceType: "module",
        });
        const stmt = parsed.program.body[0] as { expression?: unknown } | undefined;
        collectExpressionBranches(
          stmt?.expression,
          classResting,
          conditional,
          true,
          elementGuarded,
        );
      } catch {
        classResting.push(...fallback);
      }
    };
    for (const attr of classAttrs) {
      const val = (attr as { readonly value: AttrValue }).value;
      if (val?.kind === "static") {
        classResting.push(...runtime.classTokensOf(val));
        continue;
      }
      if (val?.kind === "expr") collectExpr(val.expr, runtime.classTokensOf(val));
    }
    for (const spread of node.spreads ?? []) {
      for (const entry of runtime.spreadStyleEntries(spread.expr)) {
        if (entry.key === "base") {
          collectExpr(entry.expr, entry.tokens);
        } else if (entry.tokens.length > 0) {
          conditional.push([...entry.tokens]);
        }
      }
    }
    const resting: string[] = [...classResting];
    const all: string[] = [];
    const seenAll = new Set<string>();
    for (const cls of [...classResting, ...conditional.flat()]) {
      if (seenAll.has(cls)) continue;
      seenAll.add(cls);
      all.push(cls);
    }
    const parsedBranches = { resting, conditional, all };
    const position = positionOf(node.span?.start ?? 0);
    const push = (ruleId: RuleName, findings: readonly PushedFinding[]): void => {
      pushFindings(out, filename, ruleId, position, findings.map((finding) => {
        if (finding.fix !== undefined) return finding;
        const cls = finding.data["cls"];
        const token = cls === undefined
          ? undefined
          : classTokenFor(sites, node.span, cls, runtime);
        return token === undefined ? finding : { ...finding, fix: classSiteRemovalOf(token) };
      }));
    };
    if (run.rules.includes("no-handwritten-tokens")) {
      const style = node.attrs.find((attr) => attr.name === "style");
      if (style !== undefined && style.value.kind === "static") {
        for (const property of inlineThemeProps(style.value.value)) {
          push("no-handwritten-tokens", [
            {
              messageId: "inlineStyle",
              data: { property },
              remedy: "Replace inline theme values with Spin utility classes.",
            },
          ]);
        }
      }
    }
    if (parsedBranches.all.length > 0) {
      const ancestorFacts = ancestors.map((frame): AncestorFacts => ({
        tag: frame.tag,
        classes: frame.classes,
      }));
      const allNode: ClassFacts = {
        tag: node.tag,
        classes: parsedBranches.all,
        position,
        ancestors: ancestorFacts,
      };
      if (run.rules.includes("closed-vocabulary") && parsedBranches.all.length > 0) {
        push("closed-vocabulary", checkClosedVocabulary(facts, allNode));
      }
    }
    const frame: AncestorFrame = {
      tag: node.tag,
      classes: parsedBranches.resting,
    };
    ancestors.push(frame);
    for (const child of node.children ?? []) visit(child);
    ancestors.pop();
  };
  for (const node of ir.nodes) visit(node);
  return out;
}

/** Closed-vocabulary findings read straight from `class="…"` text; no tree, so no edits. */
function lintMarkupText(
  filename: string,
  code: string,
  run: RuleRun,
): Diagnostic[] {
  if (!run.rules.includes("closed-vocabulary")) return [];
  const out: Diagnostic[] = [];
  const facts = factsForFile(filename, run.answers);
  const positionOf = makePositioner(code);
  const pattern = /class\s*=\s*("([^"]*)"|'([^']*)')/g;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(code)) !== null) {
    const list = match[2] ?? match[3] ?? "";
    const classes = list.split(/\s+/).filter(Boolean);
    if (classes.length === 0) continue;
    const position = positionOf(match.index);
    const node = { tag: undefined, classes, position };
    // No token offsets without a tree: strip any fix a finding carries.
    pushFindings(
      out,
      filename,
      "closed-vocabulary",
      position,
      checkClosedVocabulary(facts, node).map((finding) => ({ ...finding, fix: undefined })),
    );
  }
  return out;
}

/** Apply edits left to right; overlapping or malformed ranges are skipped, first edit wins. */
export function applyFixes(
  code: string,
  fixes: readonly TextEdit[],
): { code: string; applied: number } {
  const sorted = [...fixes].toSorted((a, b) => a.range[0] - b.range[0]);
  let out = "";
  let cursor = 0;
  let applied = 0;
  for (const fix of sorted) {
    const [start, end] = fix.range;
    if (!Number.isFinite(start) || !Number.isFinite(end) || end < start || start < 0) continue;
    if (start < cursor) continue;
    out += code.slice(cursor, fix.range[0]) + fix.text;
    cursor = fix.range[1];
    applied += 1;
  }
  return { code: out + code.slice(cursor), applied };
}
