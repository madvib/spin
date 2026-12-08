// The fence: raw-CSS escape detection with pure/migration modes.
// Pure builds fail on any escape; migration builds record them.
import type { Diagnostic } from "./diagnostics.ts";

export interface Violation {
  readonly file: string;
  readonly line: number;
  readonly kind: string;
  readonly text: string;
  readonly fix: string;
}

const HEX = /#[0-9a-fA-F]{3,8}\b/;
const HEX_FIX = "Add a token instead of inlining a color.";
const STYLE_KEY = /color|background|border|shadow|outline|fill|stroke|gradient/i;

const PATTERNS: { re: RegExp; kind: string; fix: string }[] = [
  {
    re: /var\(--/,
    kind: "raw var()",
    fix: "Values come from tokens.*; vars are compiler exhaust, never authored.",
  },
  {
    re: /<style/,
    kind: "style block",
    fix: "Primitives and patterns only; no authored stylesheets.",
  },
  {
    re: /\.css["']/,
    kind: "css import",
    fix: "No stylesheets; primitives and patterns compile the CSS.",
  },
  {
    re: /style\s*=/,
    kind: "style attribute",
    fix: "Style through primitive calls, not attributes.",
  },
  { re: /!important/, kind: "!important", fix: "Never; resolution order is fixed and documented." },
];

/** Escape attempts in one authored source, with line numbers. */
export function scanSource(source: string, file: string): Violation[] {
  const out: Violation[] = [];
  const hexStrict = file.endsWith(".primitive.ts");
  source.split("\n").forEach((line, index) => {
    HEX.lastIndex = 0;
    STYLE_KEY.lastIndex = 0;
    if (HEX.test(line) && (hexStrict || STYLE_KEY.test(line))) {
      out.push({
        file,
        line: index + 1,
        kind: "raw hex",
        text: line.trim().slice(0, 100),
        fix: HEX_FIX,
      });
    }
    for (const { re, kind, fix } of PATTERNS) {
      re.lastIndex = 0;
      if (re.test(line))
        out.push({ file, line: index + 1, kind, text: line.trim().slice(0, 100), fix });
    }
  });
  return out;
}

export type FenceMode = "pure" | "migration";

export interface GateResult {
  readonly fail: boolean;
  readonly violations: Violation[];
}

/** Pure fails on errors and escapes; migration fails on errors, records escapes. */
export function gate(
  diagnostics: Diagnostic[],
  violations: Violation[],
  mode: FenceMode,
): GateResult {
  const errors = diagnostics.filter((d) => d.severity === "error");
  const compilerViolations: Violation[] = diagnostics
    .filter((d) => d.severity === "violation")
    .map((d) => ({ file: "primitive", line: 0, kind: d.code, text: d.message, fix: d.fix }));
  const all = [...compilerViolations, ...violations];
  return { fail: errors.length > 0 || (mode === "pure" && all.length > 0), violations: all };
}
