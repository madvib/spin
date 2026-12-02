import valueParser, { type FunctionNode, type Node as ValueNode } from "postcss-value-parser";
import selectorParser from "postcss-selector-parser";
import { COLOR_FUNCTIONS, NAMED_COLORS } from "../../utils/color.ts";
import { CSS_LENGTH_UNITS } from "../../utils/vocabulary.ts";
import {
  parsePrimitiveSheet,
  type ParsedDecl,
  type ParsedSheet,
  type ThemedCssDiagnostic,
} from "./parse-sheet.ts";
import { transformSheetToClassMode } from "./scope-check.ts";

export interface VarRead {
  readonly name: string;
  readonly hasFallback: boolean;
}

export interface ValidateOptions {
  readonly optionalVars?: ReadonlySet<string>;
}

const LENGTH_UNITS: Record<string, true> = Object.fromEntries(
  CSS_LENGTH_UNITS.map((unit) => [unit, true as const]),
);

const RAW_COLOR_FNS: Record<string, true> = Object.fromEntries(
  COLOR_FUNCTIONS.filter((fn) => fn !== "color-mix").map((fn) => [fn, true as const]),
);

const COLOR_MIX_KEYWORDS: Record<string, true> = {
  in: true,
  srgb: true,
  "srgb-linear": true,
  lab: true,
  oklab: true,
  lch: true,
  oklch: true,
  hsl: true,
  hwb: true,
  shorter: true,
  longer: true,
  increasing: true,
  decreasing: true,
  hue: true,
};

/** Every `var(--name[, fallback])` read inside a CSS value, nested ones included. */
export function eachVar(value: string): VarRead[] {
  const reads: VarRead[] = [];
  const parsed = valueParser(value);
  parsed.walk((node) => {
    if (node.type !== "function" || node.value.toLowerCase() !== "var") return;
    const meaningful = node.nodes.filter((n) => n.type !== "space" && n.type !== "comment");
    const first = meaningful[0];
    if (first === undefined || first.type !== "word") return;
    if (!/^--[a-zA-Z0-9-_]+$/.test(first.value)) return;
    const hasFallback = node.nodes.some((n) => n.type === "div" && n.value === ",");
    reads.push({ name: first.value, hasFallback });
  });
  return reads;
}

/** Whether a CSS declaration survives generation for the active theme. */
export function keepPrimitiveDecl(
  value: string,
  knownVars: ReadonlySet<string>,
  locals: ReadonlySet<string>,
): boolean {
  for (const read of eachVar(value)) {
    if (knownVars.has(read.name) || locals.has(read.name)) continue;
    if (!read.hasFallback) return false;
  }
  return true;
}

function isChannelRgb(fn: FunctionNode): boolean {
  const name = fn.value.toLowerCase();
  if (name !== "rgb" && name !== "rgba") return false;
  // Split arguments on `,` (legacy) or whitespace before `/` (modern CSS4 rgb).
  const hasCommas = fn.nodes.some((n) => n.type === "div" && n.value === ",");
  const channels: ValueNode[] = [];
  for (const n of fn.nodes) {
    if (n.type === "space" || n.type === "comment") continue;
    if (n.type === "div" && (n.value === "," || n.value === "/")) {
      if (channels.length >= 3) break;
      continue;
    }
    channels.push(n);
    if (!hasCommas && channels.length >= 3) break;
  }
  if (channels.length < 3) return false;
  return channels.slice(0, 3).every((ch) => {
    if (ch.type !== "word") return false;
    const n = Number(ch.value);
    return n === 0 || n === 255;
  });
}

function lintValueNodes(
  nodes: readonly ValueNode[],
  prop: string,
  fullValue: string,
  scope: string,
  inColorMix: boolean,
): Omit<ThemedCssDiagnostic, "line" | "column"> | undefined {
  for (const node of nodes) {
    if (
      node.type === "comment" ||
      node.type === "space" ||
      node.type === "div" ||
      node.type === "string" ||
      node.type === "unicode-range"
    ) {
      continue;
    }

    if (node.type === "function") {
      const fnName = node.value.toLowerCase();
      if (fnName === "url") continue;

      if (fnName === "var") {
        const commaIdx = node.nodes.findIndex((n) => n.type === "div" && n.value === ",");
        if (commaIdx !== -1) {
          const found = lintValueNodes(
            node.nodes.slice(commaIdx + 1),
            prop,
            fullValue,
            scope,
            inColorMix,
          );
          if (found !== undefined) return found;
        }
        continue;
      }

      if (RAW_COLOR_FNS[fnName] === true) {
        if (isChannelRgb(node)) continue;
        return {
          code: "raw-literal",
          message: `raw color "${valueParser.stringify(node)}" in "${prop}: ${fullValue}" (${scope}) is forbidden — spend a theme token`,
        };
      }

      const found = lintValueNodes(
        node.nodes,
        prop,
        fullValue,
        scope,
        inColorMix || fnName === "color-mix",
      );
      if (found !== undefined) return found;
      continue;
    }

    if (node.type === "word") {
      const word = node.value;
      if (/^#[0-9a-f]{3,8}$/i.test(word)) {
        return {
          code: "raw-literal",
          message: `raw literal "${word}" in "${prop}: ${fullValue}" (${scope}) is forbidden — spend a theme token`,
        };
      }

      const dim = valueParser.unit(word);
      if (dim !== false && dim.unit !== "") {
        const unit = dim.unit.toLowerCase();
        const amount = Number(dim.number);
        const fullViewport = amount === 100 && (unit === "vw" || unit === "vh");
        if (LENGTH_UNITS[unit] === true && amount !== 0 && !fullViewport) {
          return {
            code: "raw-literal",
            message: `raw literal "${word}" in "${prop}: ${fullValue}" (${scope}) is forbidden — spend a theme token`,
          };
        }
      }

      const lower = word.toLowerCase();
      if (inColorMix && COLOR_MIX_KEYWORDS[lower] === true) continue;
      if (NAMED_COLORS.has(lower)) {
        return {
          code: "raw-literal",
          message: `raw literal "${word}" in "${prop}: ${fullValue}" (${scope}) is forbidden — spend a theme token`,
        };
      }
    }
  }
  return undefined;
}

function lintDeclaration(
  decl: ParsedDecl,
  knownVars: ReadonlySet<string>,
  optionalVars: ReadonlySet<string>,
  consumers: ReadonlySet<string>,
  locals: ReadonlySet<string>,
): ThemedCssDiagnostic | undefined {
  if (decl.important) {
    return {
      line: decl.line,
      column: decl.column,
      code: "important-forbidden",
      message: `!important is forbidden in themed CSS for "${decl.scope}"`,
    };
  }

  const reads = eachVar(decl.value);
  for (const read of reads) {
    if (read.name.startsWith("--font-style-")) {
      return {
        line: decl.line,
        column: decl.column,
        code: "type-atom-read",
        message: `custom property "${read.name}" is a type atom — use @apply type-* instead of reading type atoms directly`,
      };
    }
  }

  for (const read of reads) {
    if (
      knownVars.has(read.name) ||
      optionalVars.has(read.name) ||
      consumers.has(read.name) ||
      locals.has(read.name)
    ) {
      continue;
    }
    return {
      line: decl.line,
      column: decl.column,
      code: "unknown-css-var",
      message: `unknown custom property "${read.name}" in "${decl.scope}" — not declared by the active theme, the consumer, or this sheet`,
    };
  }

  const literal = lintValueNodes(
    valueParser(decl.value).nodes,
    decl.prop,
    decl.value,
    decl.scope,
    false,
  );
  if (literal !== undefined) {
    return { line: decl.line, column: decl.column, ...literal };
  }

  return undefined;
}

/** Validate a parsed primitive sheet against known theme and consumer variables. */
export function validateParsedSheet(
  parsed: ParsedSheet,
  knownVars: ReadonlySet<string>,
  options?: {
    readonly optionalVars?: ReadonlySet<string>;
    readonly consumerVars?: readonly string[];
  },
): ThemedCssDiagnostic[] {
  const optionalVars = options?.optionalVars ?? new Set<string>();
  const consumers = new Set(
    (options?.consumerVars ?? []).map((name) => (name.startsWith("--") ? name : `--${name}`)),
  );
  const diagnostics: ThemedCssDiagnostic[] = [...parsed.diagnostics];

  for (const rule of parsed.rules) {
    for (const decl of rule.decls) {
      const finding = lintDeclaration(decl, knownVars, optionalVars, consumers, parsed.locals);
      if (finding !== undefined) diagnostics.push(finding);
    }
  }

  for (const kf of parsed.keyframes) {
    for (const step of kf.steps) {
      for (const decl of step.decls) {
        const finding = lintDeclaration(decl, knownVars, optionalVars, consumers, parsed.locals);
        if (finding !== undefined) diagnostics.push(finding);
      }
    }
  }

  diagnostics.sort((a, b) => a.line - b.line || a.column - b.column);
  return diagnostics;
}

export interface PrimitiveOwnershipIssue {
  readonly selector: string;
  readonly message: string;
}

function leadingCompound(branch: selectorParser.Selector): selectorParser.Node[] {
  const edge = branch.nodes.findIndex((node) => node.type === "combinator");
  return edge === -1 ? branch.nodes : branch.nodes.slice(0, edge);
}

function compoundClaims(
  compound: readonly selectorParser.Node[],
  includeUnqualified = false,
): string[] {
  const tags: string[] = [];
  const classes: string[] = [];
  const attrs: string[] = [];
  for (const node of compound) {
    if (node.type === "tag") tags.push(node.value);
    else if (node.type === "class") classes.push(`class:.${node.value}`);
    else if (
      node.type === "attribute" &&
      (node.attribute === "type" || node.attribute === "role") &&
      node.operator === "=" &&
      node.value !== undefined &&
      !node.insensitive
    ) {
      attrs.push(`[${node.attribute}=${node.value}]`);
    }
  }
  const qualifiers = attrs.sort().join("");
  return [
    ...tags.map((tag) => `tag:${tag}${qualifiers}`),
    ...(includeUnqualified && qualifiers !== "" ? tags.map((tag) => `tag:${tag}`) : []),
    ...classes,
  ];
}

function alternatives(node: selectorParser.Node): readonly selectorParser.Selector[] {
  return node.type === "pseudo" && [":is", ":where"].includes(node.value.toLowerCase())
    ? node.nodes
    : [];
}

function shippedClaims(branch: selectorParser.Selector): string[] {
  const compound = leadingCompound(branch);
  const claims = compoundClaims(compound);
  const tags = claims.filter((claim) => claim.startsWith("tag:"));
  if (tags.length > 0) return tags;
  const nested = compound.flatMap((node) => alternatives(node).flatMap(shippedClaims));
  return nested.length > 0 ? nested : claims.slice(0, 1);
}

function branchOwnsRoot(branch: selectorParser.Selector, allowed: ReadonlySet<string>): boolean {
  const compound = leadingCompound(branch);
  const edge = branch.nodes[compound.length];
  if (edge?.type === "combinator" && !["", ">"].includes(edge.value.trim())) return false;
  if (compoundClaims(compound, true).some((claim) => allowed.has(claim))) return true;
  return compound.some((node) => {
    const branches = alternatives(node);
    return branches.length > 0 && branches.every((inner) => branchOwnsRoot(inner, allowed));
  });
}

function targetsDocument(branch: selectorParser.Selector): boolean {
  return branch.nodes.some((node) =>
    (node.type === "tag" && ["html", "body"].includes(node.value.toLowerCase())) ||
    (node.type === "pseudo" && node.value.toLowerCase() === ":root") ||
    alternatives(node).some(targetsDocument),
  );
}

/** A local primitive must own a root; global document CSS is not a primitive. */
export function validatePrimitiveOwnership(
  root: string,
  css: string,
  shipped: Readonly<Record<string, { readonly css: string }>> = {},
): readonly PrimitiveOwnershipIssue[] {
  const parser = selectorParser();
  const shippedRoot = shipped[root];
  const allowed = new Set<string>();
  const shippedBranches = new Set<string>();
  if (shippedRoot === undefined) {
    allowed.add(`tag:${root}`);
    allowed.add(`class:.${root}`);
  } else {
    for (const upstream of [shippedRoot.css, transformSheetToClassMode(shippedRoot.css, root)]) {
      for (const rule of parsePrimitiveSheet(upstream, root).rules) {
        for (const branch of parser.astSync(rule.selector, { lossless: false }).nodes) {
          shippedBranches.add(branch.toString().trim());
          for (const claim of shippedClaims(branch)) allowed.add(claim);
        }
      }
    }
  }
  const issues: PrimitiveOwnershipIssue[] = [];
  for (const rule of parsePrimitiveSheet(css, root).rules) {
    const branches = parser.astSync(rule.selector, { lossless: false }).nodes;
    const unowned = branches.find((branch) =>
      !shippedBranches.has(branch.toString().trim()) &&
      (targetsDocument(branch) || !branchOwnsRoot(branch, allowed)),
    );
    if (unowned === undefined) continue;
    issues.push({
      selector: rule.selector,
      message: targetsDocument(unowned)
        ? `selector ${JSON.stringify(rule.selector)} styles the document — set site-wide colors and typography in the theme`
        : `selector ${JSON.stringify(rule.selector)} does not claim primitive root ${JSON.stringify(root)} — document and browser rules belong in reset/theme layers or utilities`,
    });
  }
  return issues;
}

/** Parse and validate primitive CSS without compiling rules. */
export function validateThemedCss(
  source: {
    readonly root: string;
    readonly css: string;
    readonly consumerVars?: readonly string[];
  },
  knownVars: ReadonlySet<string>,
  options?: ValidateOptions,
): ThemedCssDiagnostic[] {
  const parsed = parsePrimitiveSheet(source.css, source.root);
  return validateParsedSheet(parsed, knownVars, {
    optionalVars: options?.optionalVars,
    consumerVars: source.consumerVars,
  });
}
