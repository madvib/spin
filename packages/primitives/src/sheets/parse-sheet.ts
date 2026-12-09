import postcss, { type AtRule, type Container } from "postcss";
import { combineNestedSelector } from "./scope-check.ts";

export interface ThemedCssDiagnostic {
  readonly line: number;
  readonly column: number;
  readonly code: string;
  readonly message: string;
}

export interface ParsedDecl {
  readonly prop: string;
  readonly value: string;
  readonly important: boolean;
  readonly line: number;
  readonly column: number;
  readonly scope: string;
}

export interface ParsedRule {
  readonly selector: string;
  readonly parent: string | undefined;
  readonly utils: readonly string[];
  readonly decls: readonly ParsedDecl[];
}

export interface ParsedKeyframeStep {
  readonly selector: string;
  readonly decls: readonly ParsedDecl[];
}

export interface ParsedKeyframe {
  readonly header: string;
  readonly steps: readonly ParsedKeyframeStep[];
}

export interface ParsedSheet {
  readonly rules: readonly ParsedRule[];
  readonly keyframes: readonly ParsedKeyframe[];
  readonly locals: ReadonlySet<string>;
  readonly diagnostics: readonly ThemedCssDiagnostic[];
}

function posOf(node: { source?: { start?: { line?: number; column?: number } } }): {
  line: number;
  column: number;
} {
  return {
    line: node.source?.start?.line ?? 1,
    column: node.source?.start?.column ?? 1,
  };
}

function splitApplyTokens(params: string): string[] {
  const tokens: string[] = [];
  let depth = 0;
  let quote: string | undefined;
  let start = -1;

  const flush = (end: number): void => {
    if (start !== -1) {
      tokens.push(params.slice(start, end));
      start = -1;
    }
  };

  for (let i = 0; i < params.length; i++) {
    const c = params[i]!;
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
    if (depth === 0 && (c === " " || c === "\t" || c === "\n" || c === "\r")) {
      flush(i);
      continue;
    }
    if (start === -1) start = i;
  }
  flush(params.length);
  return tokens;
}

function hasBangOutsideArbitrary(token: string): boolean {
  const stripped = token.replace(/\[[^\]]*\]/g, "").replace(/\([^)]*\)/g, "");
  return stripped.includes("!");
}

function isKeyframeStep(selector: string): boolean {
  const parts = selector.split(",").map((s) => s.trim());
  return parts.length > 0 && parts.every((part) => /^(from|to|\d+(?:\.\d+)?%)$/.test(part));
}

function parseKeyframes(
  atRule: AtRule,
  diagnostics: ThemedCssDiagnostic[],
  locals: Set<string>,
): ParsedKeyframe | undefined {
  const name = atRule.params.trim();
  if (!/^[a-zA-Z-][\w-]*$/.test(name)) {
    diagnostics.push({
      ...posOf(atRule),
      code: "malformed",
      message: `"@${atRule.name}" without a name is not allowed`,
    });
    return undefined;
  }

  const header = `@${atRule.name.toLowerCase()} ${name}`;
  const steps: ParsedKeyframeStep[] = [];

  for (const child of atRule.nodes ?? []) {
    if (child.type === "comment") continue;
    if (child.type !== "rule") {
      diagnostics.push({
        ...posOf(child),
        code: "malformed",
        message: `unexpected statement inside "${header}"`,
      });
      continue;
    }
    const stepSelector = child.selector.trim();
    if (!isKeyframeStep(stepSelector)) {
      diagnostics.push({
        ...posOf(child),
        code: "keyframe-selector",
        message: `unsupported keyframe selector "${stepSelector}" — only from, to, and percentages are allowed`,
      });
      continue;
    }
    const scope = `${header} ${stepSelector}`;
    const decls: ParsedDecl[] = [];
    for (const inner of child.nodes ?? []) {
      if (inner.type === "comment") continue;
      if (inner.type === "atrule") {
        diagnostics.push({
          ...posOf(inner),
          code: "unsupported-at-rule",
          message: `unsupported at-rule "@${inner.name}" inside "${scope}"`,
        });
        continue;
      }
      if (inner.type !== "decl") continue;
      const prop = inner.prop.trim().toLowerCase();
      if (prop.startsWith("--")) locals.add(prop);
      decls.push({
        prop,
        value: inner.value.trim(),
        important: inner.important,
        ...posOf(inner),
        scope,
      });
    }
    steps.push({ selector: stepSelector, decls });
  }

  return { header, steps };
}

function walkContainer(
  container: Container,
  outerSelector: string | undefined,
  parentAt: string | undefined,
  rules: ParsedRule[],
  keyframes: ParsedKeyframe[],
  locals: Set<string>,
  diagnostics: ThemedCssDiagnostic[],
): void {
  const directUtils: string[] = [];
  const directDecls: ParsedDecl[] = [];
  const scope = outerSelector === undefined
    ? parentAt ?? ""
    : parentAt === undefined
      ? outerSelector
      : `${parentAt} ${outerSelector}`;

  for (const node of container.nodes ?? []) {
    if (node.type === "comment") continue;

    if (node.type === "decl") {
      if (outerSelector === undefined) {
        diagnostics.push({
          ...posOf(node),
          code: "malformed",
          message: `declaration "${node.prop}: ${node.value}" must live inside a selector block`,
        });
        continue;
      }
      const prop = node.prop.trim().toLowerCase();
      if (prop.startsWith("--")) locals.add(prop);
      directDecls.push({
        prop,
        value: node.value.trim(),
        important: node.important,
        ...posOf(node),
        scope,
      });
      continue;
    }

    if (node.type === "atrule") {
      const name = node.name.toLowerCase();

      if (name === "import") {
        diagnostics.push({
          ...posOf(node),
          code: "unsupported-import",
          message: `@import is not allowed inside a primitive sheet — import sheets from spin/styles.css instead`,
        });
        continue;
      }

      if (name === "apply") {
        if (outerSelector === undefined) {
          diagnostics.push({
            ...posOf(node),
            code: "unsupported-at-rule",
            message: `@apply must live inside a selector block`,
          });
          continue;
        }
        const tokens = splitApplyTokens(node.params.trim());
        if (tokens.length === 0) {
          diagnostics.push({
            ...posOf(node),
            code: "empty-apply",
            message: `empty @apply in "${scope}" — name the Spin utilities it spends`,
          });
          continue;
        }
        if (tokens.some(hasBangOutsideArbitrary)) {
          diagnostics.push({
            ...posOf(node),
            code: "important-forbidden",
            message: `!important is forbidden in @apply for "${scope}"`,
          });
          continue;
        }
        directUtils.push(...tokens);
        continue;
      }

      if (name === "keyframes" || name === "-webkit-keyframes") {
        if (outerSelector !== undefined || parentAt !== undefined) {
          diagnostics.push({
            ...posOf(node),
            code: "unsupported-at-rule",
            message: `@${name} must be top-level`,
          });
          continue;
        }
        const parsedKf = parseKeyframes(node, diagnostics, locals);
        if (parsedKf !== undefined) keyframes.push(parsedKf);
        continue;
      }

      if (name === "starting-style") {
        if (node.params.trim() !== "") {
          diagnostics.push({
            ...posOf(node),
            code: "malformed",
            message: `"@starting-style" takes no condition`,
          });
          continue;
        }
        if (parentAt !== undefined) {
          diagnostics.push({
            ...posOf(node),
            code: "unsupported-at-rule",
            message: `nested at-rule "@starting-style" inside "${parentAt}" is unsupported`,
          });
          continue;
        }
        walkContainer(node, outerSelector, "@starting-style", rules, keyframes, locals, diagnostics);
        continue;
      }

      if (name === "media" || name === "supports") {
        const params = node.params.trim();
        if (params === "") {
          diagnostics.push({
            ...posOf(node),
            code: "malformed",
            message: `"@${name}" without a condition is not allowed`,
          });
          continue;
        }
        if (parentAt !== undefined) {
          diagnostics.push({
            ...posOf(node),
            code: "unsupported-at-rule",
            message: `nested at-rule "@${name}" inside "${parentAt}" is unsupported`,
          });
          continue;
        }
        walkContainer(node, outerSelector, `@${name} ${params}`, rules, keyframes, locals, diagnostics);
        continue;
      }

      diagnostics.push({
        ...posOf(node),
        code: "unsupported-at-rule",
        message: `unsupported at-rule "@${node.name}" — only @supports/@media/@starting-style/@keyframes and @apply are allowed`,
      });
      continue;
    }

    if (node.type === "rule") {
      const rawSel = node.selector.trim();
      if (rawSel === "") {
        diagnostics.push({
          ...posOf(node),
          code: "malformed",
          message: `a block without a selector is not allowed`,
        });
        continue;
      }
      let resolved: string;
      try {
        resolved = outerSelector === undefined
          ? rawSel
          : combineNestedSelector(outerSelector, rawSel);
      } catch {
        diagnostics.push({
          ...posOf(node),
          code: "malformed",
          message: `invalid selector "${rawSel}"`,
        });
        continue;
      }
      walkContainer(node, resolved, parentAt, rules, keyframes, locals, diagnostics);
    }
  }

  if (outerSelector !== undefined && (directUtils.length > 0 || directDecls.length > 0)) {
    rules.push({
      selector: outerSelector,
      parent: parentAt,
      utils: directUtils,
      decls: directDecls,
    });
  }
}

/** Parse primitive/component CSS using PostCSS, preserving nesting and positions. */
export function parsePrimitiveSheet(css: string, root: string): ParsedSheet {
  const rules: ParsedRule[] = [];
  const keyframes: ParsedKeyframe[] = [];
  const locals = new Set<string>();
  const diagnostics: ThemedCssDiagnostic[] = [];

  let ast: postcss.Root;
  try {
    ast = postcss.parse(css, { from: root });
  } catch (err) {
    const syntax = err as { name?: string; line?: number; column?: number; reason?: string; message?: string };
    return {
      rules,
      keyframes,
      locals,
      diagnostics: [{
        line: syntax.line ?? 1,
        column: syntax.column ?? 1,
        code: "malformed",
        message: syntax.reason ?? syntax.message ?? `malformed CSS in "${root}"`,
      }],
    };
  }

  walkContainer(ast, undefined, undefined, rules, keyframes, locals, diagnostics);

  return { rules, keyframes, locals, diagnostics };
}
