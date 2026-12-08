/**
 * The TSX codemod: class strings to typed ui() calls, file by file.
 *
 * Each static `class="..."` maps token by token through the .spin codemod's
 * mapper: plain utilities become declarations, breakpoint prefixes become
 * responsive maps, state prefixes nest under states, shortcuts expand to
 * their declarations inline, and `i-*` icons stay literal beside the call.
 * Anything conditional, unknown, or compound skips the file with its reason
 * rather than guessing. Snippet and markdown content is taught vocabulary,
 * converted by hand — never by this script.
 *
 *   bun scripts/tsx-codemod.ts [--write] <paths...>
 *
 * Default is a dry run: per-file converted/skipped plus every unmapped token.
 * --write applies the conversions in place.
 */
import { parseSync } from "oxc-parser";
import { readFileSync, writeFileSync } from "node:fs";
import { SPACING, STATE_MAP, mapPlain, type Decl, type EmitOut } from "./spin-codemod.ts";

export type { EmitOut };

const BREAKPOINTS = new Set(["sm", "md", "lg", "xl"]);

/** Extra state prefixes the TSX sources use beyond the .spin set. */
const STATE_EXTRA: Record<string, string> = {
  "group-hover": "groupHover",
  "group-focus": "groupFocus",
};

/** Screen-reader-only: modern clip-path shape, shared by both spellings. */
const SR_ONLY = {
  decls: [
    { prop: "position", value: `"absolute"` },
    { prop: "width", value: `1` },
    { prop: "height", value: `1` },
    { prop: "overflow", value: `"hidden"` },
    { prop: "whiteSpace", value: `"nowrap"` },
    { prop: "clipPath", value: `inset(pct(50))` },
  ],
  imports: ["inset", "pct"],
};

/** Shortcuts expanded inline, step-2 table plus the drawer one-offs. */
const SHORTCUTS: Record<string, { decls: { prop: string; value: string }[]; imports: string[] }> = {
  "stack-lg": {
    decls: [
      { prop: "display", value: `"flex"` },
      { prop: "flexDirection", value: `"column"` },
      { prop: "gap", value: `tokens.spacing[8]` },
    ],
    imports: ["tokens"],
  },
  stack: {
    decls: [
      { prop: "display", value: `"flex"` },
      { prop: "flexDirection", value: `"column"` },
      { prop: "gap", value: `tokens.spacing[4]` },
    ],
    imports: ["tokens"],
  },
  "stack-sm": {
    decls: [
      { prop: "display", value: `"flex"` },
      { prop: "flexDirection", value: `"column"` },
      { prop: "gap", value: `tokens.spacing[2]` },
    ],
    imports: ["tokens"],
  },
  "stack-xs": {
    decls: [
      { prop: "display", value: `"flex"` },
      { prop: "flexDirection", value: `"column"` },
      { prop: "gap", value: `tokens.spacing[1]` },
    ],
    imports: ["tokens"],
  },
  "row-sm": {
    decls: [
      { prop: "display", value: `"flex"` },
      { prop: "alignItems", value: `"center"` },
      { prop: "gap", value: `tokens.spacing[2]` },
    ],
    imports: ["tokens"],
  },
  row: {
    decls: [
      { prop: "display", value: `"flex"` },
      { prop: "alignItems", value: `"center"` },
      { prop: "gap", value: `tokens.spacing[4]` },
    ],
    imports: ["tokens"],
  },
  split: {
    decls: [
      { prop: "display", value: `"flex"` },
      { prop: "alignItems", value: `"center"` },
      { prop: "justifyContent", value: `"between"` },
      { prop: "gap", value: `tokens.spacing[4]` },
    ],
    imports: ["tokens"],
  },
  "drawer-scroll": {
    decls: [
      { prop: "minHeight", value: `0` },
      { prop: "minWidth", value: `0` },
      { prop: "flex", value: `1` },
    ],
    imports: [],
  },
  "drawer-flow": {
    decls: [
      { prop: "minWidth", value: `0` },
      { prop: "overflowY", value: `"visible"` },
      { prop: "flex", value: `"none"` },
    ],
    imports: [],
  },
  "sr-only": SR_ONLY,
  "visually-hidden": SR_ONLY,
};
/** Engine-new tokens the .spin mapper predates, plus custom anchor names. */
const TSX_PRE: Record<string, { decls: Decl[] }> = {
  "border-collapse": { decls: [{ prop: "borderCollapse", value: `"collapse"`, imports: [] }] },
  "break-words": { decls: [{ prop: "overflowWrap", value: `"break-word"`, imports: [] }] },
  "border-x-0": { decls: [{ prop: "borderInlineWidth", value: `0`, imports: [] }] },
  "h-screen": { decls: [{ prop: "height", value: `vh(100)`, imports: ["vh"] }] },
  "start-auto": { decls: [{ prop: "insetInlineStart", value: `"auto"`, imports: [] }] },
  "border-current": { decls: [{ prop: "borderColor", value: `"currentColor"`, imports: [] }] },
  "max-w-prose": { decls: [{ prop: "maxWidth", value: `ch(65)`, imports: ["ch"] }] },
  "max-w-sm": { decls: [{ prop: "maxWidth", value: `tokens.breakpoint.sm`, imports: ["tokens"] }] },
  "max-w-md": { decls: [{ prop: "maxWidth", value: `tokens.breakpoint.md`, imports: ["tokens"] }] },
  "max-w-lg": { decls: [{ prop: "maxWidth", value: `tokens.breakpoint.lg`, imports: ["tokens"] }] },
  "max-w-xl": { decls: [{ prop: "maxWidth", value: `tokens.breakpoint.xl`, imports: ["tokens"] }] },
  "max-w-screen-sm": { decls: [{ prop: "maxWidth", value: `tokens.breakpoint.sm`, imports: ["tokens"] }] },
  "max-w-screen-md": { decls: [{ prop: "maxWidth", value: `tokens.breakpoint.md`, imports: ["tokens"] }] },
  "max-w-screen-lg": { decls: [{ prop: "maxWidth", value: `tokens.breakpoint.lg`, imports: ["tokens"] }] },
  "max-w-screen-xl": { decls: [{ prop: "maxWidth", value: `tokens.breakpoint.xl`, imports: ["tokens"] }] },
  "start-0": { decls: [{ prop: "insetInlineStart", value: `0`, imports: [] }] },
  "end-0": { decls: [{ prop: "insetInlineEnd", value: `0`, imports: [] }] },
  "break-all": { decls: [{ prop: "wordBreak", value: `"break-all"`, imports: [] }] },
  isolate: { decls: [{ prop: "isolation", value: `"isolate"`, imports: [] }] },
  "translate-none": { decls: [{ prop: "translate", value: `"none"`, imports: [] }] },
  "transition-opacity": { decls: [{ prop: "transitionProperty", value: `"opacity"`, imports: [] }] },
  "transition-transform": { decls: [{ prop: "transitionProperty", value: `"transform"`, imports: [] }] },
  "transition-shadow": { decls: [{ prop: "transitionProperty", value: `"shadow"`, imports: [] }] },
  "whitespace-pre-wrap": { decls: [{ prop: "whiteSpace", value: `"pre-wrap"`, imports: [] }] },
  "whitespace-pre-line": { decls: [{ prop: "whiteSpace", value: `"pre-line"`, imports: [] }] },
  "anchor-release-menu": { decls: [{ prop: "anchorName", value: `"--release-menu"`, imports: [] }] },
  "position-anchor-release-menu": { decls: [{ prop: "positionAnchor", value: `"--release-menu"`, imports: [] }] },
  "position-area-top": { decls: [{ prop: "positionArea", value: `"top"`, imports: [] }] },
  "position-area-bottom-span-right": { decls: [{ prop: "positionArea", value: `"bottom span-right"`, imports: [] }] },
};

const SCROLL_MARGIN: Record<string, string> = {
  m: "scrollMargin",
  mt: "scrollMarginTop",
  mb: "scrollMarginBottom",
  ms: "scrollMarginInlineStart",
  me: "scrollMarginInlineEnd",
  mx: "scrollMarginInline",
  my: "scrollMarginBlock",
};

/** Button tones and sizes, badge/alert tones: bare words only on button-ish elements. */
const BUTTON_TONES = new Set(["primary", "secondary", "outline", "ghost", "subtle", "danger", "contrast", "bare"]);
const BUTTON_SIZES: Record<string, string> = { "s-xs": "xs", "s-sm": "sm", "s-lg": "lg" };
const BADGE_TONES = new Set(["primary", "secondary", "neutral", "accent", "success", "warning", "danger", "info"]);
const ALERT_TONES = new Set(["accent", "success", "warning", "danger", "primary", "secondary", "neutral"]);
const BUTTONISH = new Set(["button", "a", "A"]);
const BACKDROP_BLUR: Record<string, number> = { none: -1, xs: 2, sm: 4, "": 8, md: 12, lg: 16 };

/** Icon size steps spend their icon token, the preset icon rule's values. */
const ICON_SIZE = (step: string): { prop: string; value: string }[] => [
  { prop: "display", value: `"inline-block"` },
  { prop: "verticalAlign", value: `em(-0.125)` },
  { prop: "fontSize", value: `tokens.icon.${step}` },
];

/** Scale misses the audit proved: hand-written with NOTE(scale), never mapped. */
const SCALE_HAND = new Set(["min-h-32"]);
const stateOf = (prefix: string): string | null =>
  STATE_MAP[prefix] ?? STATE_EXTRA[prefix] ?? null;

/** One class string to its call: ui(), cx() with icons/primitives, kept, or skipped. */
export function emitTsxClassString(input: string, element = ""): EmitOut {
  const kept: string[] = [];
  const calls: string[] = [];
  const base = new Map<string, Decl[]>();
  const responsive = new Map<string, Map<string, string>>();
  const states = new Map<string, Map<string, Decl[]>>();
  const buttonish = BUTTONISH.has(element);
  let tone: string | null = null;
  let size: string | null = null;
  let badgeTone: string | null = null;
  let badgeMuted = false;
  let badgeBare = false;
  let alertTone: string | null = null;
  const pushDecl = (into: Map<string, Decl[]>, decl: Decl): void => {
    const list = into.get(decl.prop) ?? [];
    list.push(decl);
    into.set(decl.prop, list);
  };
  const resolveToken = (rest: string): Decl[] | null => {
    const pre = TSX_PRE[rest];
    if (pre !== undefined) return pre.decls.map((d) => ({ ...d }));
    const scroll = rest.match(/^scroll-(m|mt|mb|ms|me|mx|my)-(\d+)$/);
    if (scroll !== null) {
      const prop = SCROLL_MARGIN[scroll[1]!]!;
      const step = scroll[2]!;
      if (!SPACING.has(step)) return null;
      return [{ prop, value: `tokens.spacing[${step}]`, imports: ["tokens"] }];
    }
    const rounded = rest.match(/^rounded-(control|surface|badge)$/);
    if (rounded !== null) {
      return [{ prop: "borderRadius", value: `tokens.radius.${rounded[1]}`, imports: ["tokens"] }];
    }
    const blur = rest.match(/^backdrop-blur(?:-(none|xs|sm|md|lg))?$/);
    if (blur !== null) {
      const px = BACKDROP_BLUR[blur[1] ?? ""]!;
      if (px === -1) return [{ prop: "backdropFilter", value: `"none"`, imports: [] }];
      return [{ prop: "backdropFilter", value: `blur(${px})`, imports: ["blur"] }];
    }
    return mapPlain(rest, new Set<string>());
  };
  for (const token of input.split(/\s+/).filter(Boolean)) {
    if (SCALE_HAND.has(token)) return { skip: `${token} (NOTE(scale) by hand)` };
    const shortcut = SHORTCUTS[token];
    if (shortcut !== undefined) {
      for (const d of shortcut.decls) pushDecl(base, { ...d, imports: shortcut.imports });
      continue;
    }
    const iconStep = token.match(/^icon-(sm|md|lg)$/);
    if (iconStep !== null) {
      for (const d of ICON_SIZE(iconStep[1]!)) pushDecl(base, { ...d, imports: ["tokens", "em"] });
      continue;
    }
    if (token.startsWith("i-")) {
      kept.push(token);
      continue;
    }
    if (buttonish && BUTTON_TONES.has(token)) {
      if (tone !== null && tone !== token) return { skip: `${token} (two tones by hand)` };
      tone = token;
      continue;
    }
    const sizeHit = token.match(/^s-(xs|sm|md|lg)$/);
    if (sizeHit !== null) {
      const sizeValue = sizeHit[1]!;
      // Sizes route by element: swatch and input own theirs, badges and
      // buttons share the s- scale, anything else keeps its class for hands.
      if (element === "swatch") {
        if (!["sm", "md", "lg"].includes(sizeValue)) return { skip: token };
        calls.push(`swatch({ size: "${sizeValue}" })`);
        continue;
      }
      if (element === "input") {
        if (!["sm", "lg"].includes(sizeValue)) return { skip: token };
        calls.push(`field({ size: "${sizeValue}" })`);
        continue;
      }
      const mapped = BUTTON_SIZES[token];
      if (mapped === undefined) return { skip: token };
      if (size !== null && size !== mapped) return { skip: `${token} (two sizes by hand)` };
      size = mapped;
      continue;
    }
    if (token === "panel") {
      calls.push(`panel({})`);
      continue;
    }
    if (token === "join") {
      calls.push(`join({})`);
      continue;
    }
    if (token === "badge") {
      badgeBare = true;
      continue;
    }
    const badgeHit = token.match(/^badge-([a-z]+)(-muted)?$/);
    if (badgeHit !== null && BADGE_TONES.has(badgeHit[1]!)) {
      badgeTone = badgeHit[1]!;
      if (badgeHit[2] !== undefined) badgeMuted = true;
      continue;
    }
    const alertHit = token.match(/^alert-([a-z]+)$/);
    if (alertHit !== null && ALERT_TONES.has(alertHit[1]!)) {
      alertTone = alertHit[1]!;
      continue;
    }
    const opacity = token.match(/^([^:]+)\/(\d+)$/);
    if (opacity !== null) {
      const decls = resolveToken(opacity[1]!);
      // Fractions keep their own mapping: only color bases tint.
      const tintable = (v: string): boolean =>
        v.startsWith("tokens.color.") || v === `"currentColor"`;
      if (decls !== null && decls.every((d) => tintable(d.value))) {
        const pct = opacity[2]!;
        for (const d of decls) {
          pushDecl(base, {
            prop: d.prop,
            value: `mix(${d.value}, "transparent", ${pct})`,
            imports: [...d.imports, "mix"],
          });
        }
        continue;
      }
    }
    const parts = token.split(":");
    if (parts.length > 2) return { skip: token };
    let breakpoint: string | null = null;
    let state: string | null = null;
    let rest = token;
    if (parts.length === 2) {
      const [prefix, body] = parts as [string, string];
      if (BREAKPOINTS.has(prefix)) breakpoint = prefix;
      else {
        const mapped = stateOf(prefix);
        if (mapped === null) return { skip: token };
        state = mapped;
      }
      rest = body;
    }
    const decls = resolveToken(rest);
    if (decls === null) return { skip: token };
    if (state !== null) {
      const bucket = states.get(state) ?? new Map<string, Decl[]>();
      for (const d of decls) pushDecl(bucket, d);
      states.set(state, bucket);
    } else if (breakpoint !== null) {
      for (const d of decls) {
        const bucket = responsive.get(d.prop) ?? new Map<string, string>();
        bucket.set(breakpoint, d.value);
        responsive.set(d.prop, bucket);
      }
    } else {
      for (const d of decls) pushDecl(base, d);
    }
  }
  const badgePresent = badgeTone !== null || badgeMuted || badgeBare;
  if (size !== null && tone !== null && badgePresent) {
    return { skip: "size with two hosts by hand" };
  }
  if (size !== null && !buttonish && !badgePresent) {
    return { skip: `${size} size without host by hand` };
  }
  if (tone !== null || (size !== null && buttonish && !badgePresent)) {
    const args: string[] = [];
    if (tone !== null) args.push(`tone: "${tone}"`);
    if (size !== null) args.push(`size: "${size}"`);
    calls.push(`button({ ${args.join(", ")} })`);
  }
  if (badgePresent) {
    const args: string[] = [];
    if (badgeTone !== null) args.push(`tone: "${badgeTone}"`);
    if (badgeMuted) args.push(`style: "muted"`);
    if (size !== null) {
      if (!["sm", "lg"].includes(size)) return { skip: `badge size ${size} by hand` };
      args.push(`size: "${size}"`);
    }
    calls.push(`badge({ ${args.join(", ")} })`);
  }
  if (alertTone !== null) {
    calls.push(`alert({ tone: "${alertTone}" })`);
  }
  if (base.size === 0 && responsive.size === 0 && states.size === 0) {
    if (calls.length === 0) return kept.length === 0 ? { skip: "(empty)" } : { keep: true };
    if (kept.length === 0 && calls.length === 1) {
      return { js: calls[0]!, imports: collectedImports(calls[0]!) };
    }
  }
  const BP_ORDER = ["sm", "md", "lg", "xl"];
  const parts: string[] = [];
  const props: string[] = [...new Set([...base.keys(), ...responsive.keys()])];
  for (const prop of props) {
    const b = base.get(prop);
    const r = responsive.get(prop);
    const last = (list: Decl[] | undefined): string | null =>
      list === undefined || list.length === 0 ? null : list[list.length - 1]!.value;
    if (r === undefined) {
      parts.push(`${prop}: ${last(b)!}`);
    } else if (b === undefined) {
      const inner = [...r.entries()]
        .sort(([x], [y]) => BP_ORDER.indexOf(x) - BP_ORDER.indexOf(y))
        .map(([bp, v]) => `${bp}: ${v}`)
        .join(", ");
      parts.push(`${prop}: { ${inner} }`);
    } else {
      const inner = [...r.entries()]
        .sort(([x], [y]) => BP_ORDER.indexOf(x) - BP_ORDER.indexOf(y))
        .map(([bp, v]) => `${bp}: ${v}`)
        .join(", ");
      parts.push(`${prop}: { base: ${last(b)!}, ${inner} }`);
    }
  }
  if (states.size > 0) {
    const bodies = [...states.entries()]
      .map(([state, decls]) => {
        const inner = [...decls.entries()]
          .map(([prop, list]) => `${prop}: ${list[list.length - 1]!.value}`)
          .join(", ");
        return `${state}: { ${inner} }`;
      })
      .join(", ");
    parts.push(`states: { ${bodies} }`);
  }
  const pieces: string[] = [...kept.map((k) => `"${k}"`), ...calls];
  if (parts.length > 0) {
    pieces.push(`ui({ ${parts.join(", ")} })`);
  }
  if (pieces.length === 0) return kept.length === 0 ? { skip: "(empty)" } : { keep: true };
  if (pieces.length === 1) return { js: pieces[0]!, imports: collectedImports(pieces[0]!) };
  const cxJs = `cx(${pieces.join(", ")})`;
  return { js: cxJs, imports: collectedImports(cxJs) };
}

/** Every runtime value helper the mapper can emit. */
const KNOWN_CALLS = new Set([
  "add", "animate", "blur", "ch", "cx", "div", "em", "flex", "inset", "insetShadow",
  "linearGradient", "max", "min", "mix", "mul", "neg", "outset", "pct", "polygon",
  "rem", "scale", "side", "sub", "text", "translate", "translateX", "translateY",
  "v", "vh", "vw", "ui",
]);

/**
 * Imports read off the emitted code, never threaded: the mapper's per-decl
 * import lists are incomplete (some paths only feed the shared set), so the
 * output is the one trustworthy source.
 */
function collectedImports(js: string): string[] {
  const out = new Set<string>();
  if (js.includes("tokens.")) out.add("tokens");
  for (const match of js.matchAll(/\b([A-Za-z][\w$]*)\s*\(/g)) {
    const name = match[1]!;
    if (KNOWN_CALLS.has(name)) out.add(name);
  }
  for (const prim of ["button", "badge", "alert", "swatch", "panel", "join", "field"]) {
    if (js.includes(`${prim}({`)) out.add(prim);
  }
  return [...out].sort();
}

type Oxc = Record<string, unknown>;

/** Static class="..." spans: real JSX attributes only, never strings or templates. */
function classSpans(
  source: string,
  filename: string,
): { start: number; end: number; body: string; element: string }[] {
  const out: { start: number; end: number; body: string; element: string }[] = [];
  const ast = (parseSync(filename, source) as unknown as Oxc).program as Oxc;
  const stack: string[] = [];
  const walk = (node: unknown): void => {
    if (Array.isArray(node)) {
      for (const child of node) walk(child);
      return;
    }
    if (typeof node !== "object" || node === null) return;
    const n = node as Oxc;
    if (n.type === "JSXElement") {
      const opener = n.openingElement as Oxc | undefined;
      const tag = opener?.name as Oxc | undefined;
      const name = tag?.type === "JSXIdentifier" && typeof tag.name === "string" ? tag.name : "";
      stack.push(name);
      for (const value of Object.values(n)) walk(value);
      stack.pop();
      return;
    }
    if (
      (n.type === "JSXAttribute" || n.type === "VAttribute") &&
      (n.name as Oxc)?.type === "JSXIdentifier" &&
      ((n.name as Oxc).name === "class" || (n.name as Oxc).name === "className") &&
      (n.value as Oxc)?.type === "Literal" &&
      typeof (n.value as Oxc).value === "string" &&
      typeof (n.value as Oxc).start === "number" &&
      typeof (n.value as Oxc).end === "number"
    ) {
      out.push({
        start: (n.value as Oxc).start as number,
        end: (n.value as Oxc).end as number,
        body: (n.value as Oxc).value as string,
        element: stack.length === 0 ? "" : stack[stack.length - 1]!,
      });
    }
    for (const value of Object.values(n)) walk(value);
  };
  walk(ast);
  return out;
}

interface FileOut {
  readonly file: string;
  readonly converted: number;
  readonly kept: number;
  readonly skipped: { body: string; reason: string }[];
}

/** One file converted in memory: rewritten text plus per-span outcomes. */
export function convertFile(source: string, filename: string): { text: string; out: FileOut } {
  const spans = classSpans(source, filename);
  const edits: { start: number; end: number; text: string }[] = [];
  const needed = new Set<string>();
  let converted = 0;
  let kept = 0;
  const skipped: { body: string; reason: string }[] = [];
  for (const span of spans) {
    const emitted = emitTsxClassString(span.body, span.element);
    if ("skip" in emitted) {
      skipped.push({ body: span.body, reason: emitted.skip });
    } else if ("keep" in emitted) {
      kept += 1;
    } else {
      edits.push({ start: span.start, end: span.end, text: `{${emitted.js}}` });
      for (const i of emitted.imports) needed.add(i);
      converted += 1;
    }
  }
  if (edits.length === 0) {
    return { text: source, out: { file: filename, converted, kept, skipped } };
  }
  let text = source;
  for (const edit of edits.sort((a, b) => b.start - a.start)) {
    text = text.slice(0, edit.start) + edit.text + text.slice(edit.end);
  }
  text = mergeImports(text, needed);
  return { text, out: { file: filename, converted, kept, skipped } };
}

/** Needed names merged into the spin imports: existing lines grow, else new lines land past imports. */
function mergeImports(text: string, needed: Set<string>): string {
  const PRIMITIVES = ["button", "badge", "alert", "swatch", "panel", "join", "field"];
  const runtime = [...needed].filter((n) => n !== "tokens" && !PRIMITIVES.includes(n)).sort();
  const wantsTokens = needed.has("tokens");
  const lines = text.split("\n");
  const mergeInto = (module: string, names: string[]): boolean => {
    if (names.length === 0) return true;
    const at = lines.findIndex((l) => l.includes(`from "${module}"`));
    if (at === -1) return false;
    let start = at;
    while (start > 0 && !/^import[ (]/.test(lines[start]!)) start--;
    const block = lines.slice(start, at + 1).join("\n");
    const m = block.match(/import\s*\{([\s\S]*?)\}/);
    const have = new Set(
      (m === null ? "" : m[1]!).split(",").map((s) => s.trim()).filter(Boolean),
    );
    const missing = names.filter((n) => !have.has(n));
    if (missing.length === 0) return true;
    if (start === at) {
      lines[at] = lines[at]!.replace(
        /import\s*\{[^}]*\}/,
        `import { ${[...have, ...missing].sort().join(", ")} }`,
      );
    } else {
      lines.splice(at, 0, ...missing.map((n) => `  ${n},`));
    }
    return true;
  };
  const insertAfterImports = (line: string): void => {
    let at = 0;
    let inBlock = false;
    let i = 0;
    while (i < lines.length) {
      const text = lines[i]!;
      const trimmed = text.trim();
      if (inBlock) {
        at = i + 1;
        if (trimmed.includes("*/")) inBlock = false;
        i++;
        continue;
      }
      if (trimmed.startsWith("/*")) {
        at = i + 1;
        inBlock = !trimmed.includes("*/", 2);
        i++;
        continue;
      }
      if (/^import[ (]/.test(text)) {
        // Multi-line imports close on brace balance, not line end.
        let depth = 0;
        do {
          for (const ch of lines[i]!) {
            if (ch === "{") depth++;
            else if (ch === "}") depth--;
          }
          i++;
        } while (i < lines.length && depth > 0);
        at = i;
        continue;
      }
      if (trimmed !== "" && !text.startsWith("//")) break;
      i++;
    }
    lines.splice(at, 0, line);
  };
  if (!mergeInto("@spinjs/recipes/runtime", runtime)) {
    if (runtime.length > 0) insertAfterImports(`import { ${runtime.join(", ")} } from "@spinjs/recipes/runtime";`);
  }
  if (wantsTokens && !mergeInto("@spinjs/theme/tokens", ["tokens"])) {
    insertAfterImports(`import { tokens } from "@spinjs/theme/tokens";`);
  }
  const prims = PRIMITIVES.filter((p) => needed.has(p)).sort();
  if (prims.length > 0 && !mergeInto("@spinjs/recipes/primitives", prims)) {
    insertAfterImports(`import { ${prims.join(", ")} } from "@spinjs/recipes/primitives";`);
  }
  return lines.join("\n");
}

if (import.meta.main) {
  const args = process.argv.slice(2);
  const write = args.includes("--write");
  const paths = args.filter((a) => a !== "--write");
  let converted = 0;
  let kept = 0;
  const unmapped = new Map<string, number>();
  const skippedFiles: string[] = [];
  for (const file of paths) {
    if (file.endsWith(".md") || file.endsWith(".snippets.ts") || file.endsWith(".spin")) continue;
    const source = readFileSync(file, "utf8");
    let result: { text: string; out: FileOut };
    try {
      result = convertFile(source, file);
    } catch (error) {
      skippedFiles.push(`${file} (parse: ${String(error).slice(0, 80)})`);
      continue;
    }
    converted += result.out.converted;
    kept += result.out.kept;
    for (const s of result.out.skipped) unmapped.set(s.reason, (unmapped.get(s.reason) ?? 0) + 1);
    if (result.out.skipped.length > 0) skippedFiles.push(`${file} (${result.out.skipped.length} skipped)`);
    if (write && result.text !== source) writeFileSync(file, result.text);
  }
  console.log(write ? "wrote conversions" : "dry run");
  console.log(`converted: ${converted}, kept: ${kept}, skipped-files: ${skippedFiles.length}`);
  for (const [reason, n] of [...unmapped.entries()].sort((a, b) => b[1] - a[1])) {
    console.log(`  ${n}× ${reason}`);
  }
  for (const f of skippedFiles.slice(0, 40)) console.log(`  ${f}`);
}
