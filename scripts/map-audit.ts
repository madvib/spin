/**
 * The mapping audit: every class token the sources name, resolved against the
 * recipes engine for the spinnaret migration.
 *
 * Each token splits into variant prefixes plus a base. Prefixes check against
 * engine states and theme breakpoints; the base checks against patterns,
 * primitives, keyframes, icons, and the preset generator itself — a matched
 * rule's properties must exist in recipes, its variables in every theme, its
 * bare keywords spellable. Statuses: ok (mechanical mapping), rewrite (known
 * manual pattern), missing (engine gap or dead token).
 *
 *   bun scripts/map-audit.ts <root...>
 *
 * Exit code is always 0: this is a report, not a gate. Missing props or values
 * are phase-1 engine gaps: stop and fix the engine before converting.
 */

import { createGenerator } from "@unocss/core";
import { designLanguages } from "@spinjs/theme";
import { readdir, readFile } from "node:fs/promises";
import {
  classTokens,
  expandVariantGroups,
  parse,
} from "../packages/components/src/runtime/syntax/index.ts";
import { spinPreset } from "@spinjs/preset";
import { spinCompositions } from "../packages/dev/src/compositions.ts";
import { primitiveComponents } from "../packages/preset/src/rules/primitives/manifest.ts";
import { isCssProp, type CssProp } from "../packages/spinnaret/src/schema.ts";
import { acceptsKeyword } from "../packages/spinnaret/src/compiler.ts";
import { KEYFRAME_NAMES } from "../packages/spinnaret/src/keyframes.ts";
import { loadTheme } from "../packages/spinnaret/src/theme.ts";

export type AuditStatus = "ok" | "rewrite" | "missing";

export interface AuditRow {
  readonly token: string;
  readonly status: AuditStatus;
  readonly detail: string;
  readonly contextual?: readonly string[];
}

export interface AuditContext {
  readonly uno: Awaited<ReturnType<typeof createGenerator>>;
  readonly declaredBy: ReadonlyMap<string, ReadonlySet<string>>;
  readonly languages: readonly string[];
  readonly breakpoints: ReadonlySet<string>;
  readonly typeComposites: ReadonlyMap<string, readonly string[]>;
  readonly primitiveOf: ReadonlyMap<string, string>;
}

/** Build the oracle context once: generator, theme vars, breakpoints, tables. */
export async function buildAuditContext(): Promise<AuditContext> {
  const uno = await createGenerator({ presets: [spinPreset({ themes: designLanguages })] });
  const declaredBy = new Map<string, Set<string>>();
  const languages = Object.keys(designLanguages);
  const breakpoints = new Set<string>();
  const typeHolders = new Map<string, string[]>();
  for (const [name, doc] of Object.entries(designLanguages)) {
    const scoped = await createGenerator({ presets: [spinPreset({ themes: { [name]: doc } })] });
    const { css } = await scoped.generate("x", { preflights: true });
    for (const match of css.matchAll(/(--[\w-]+)\s*:/g)) {
      const set = declaredBy.get(match[1]!) ?? new Set<string>();
      set.add(name);
      declaredBy.set(match[1]!, set);
    }
    const theme = loadTheme(doc);
    for (const bp of Object.keys(theme.breakpoints())) breakpoints.add(bp);
    for (const style of Object.keys(theme.composites()["font.style"] ?? {})) {
      const holders = typeHolders.get(style) ?? [];
      holders.push(name);
      typeHolders.set(style, holders);
    }
  }
  const primitiveOf = new Map<string, string>();
  for (const [prim, contract] of Object.entries(primitiveComponents)) {
    for (const variant of contract.variants) primitiveOf.set(variant, prim);
  }
  return { uno, declaredBy, languages, breakpoints, typeComposites: typeHolders, primitiveOf };
}

/** Every class token a source names: attributes, bags, expressions, consts. */
export function extractTokens(source: string, ext: string): string[] {
  const out = new Set<string>();
  const add = (text: string | undefined): void => {
    for (const token of (text ?? "").split(/\s+/)) {
      if (token.length === 0 || token.includes("{") || token.includes("}")) continue;
      out.add(token);
    }
  };
  const expanded = expandVariantGroups(source);
  for (const match of expanded.matchAll(/class="([^"]*)"/g)) add(match[1]);
  for (const match of expanded.matchAll(/\b(?:base|class)\s*:\s*"([^"]*)"/g)) add(match[1]);
  for (const match of expanded.matchAll(/class=\{([^}]*)\}/g)) {
    for (const str of (match[1] ?? "").matchAll(/"([^"]*)"/g)) add(str[1]);
  }
  // Chrome constants hold class lists assigned to plain strings; array and
  // object tables (demo data, icon maps) are not class lists and stay out,
  // as do route and status strings (no class punctuation, single token).
  for (
    const match of expanded.matchAll(/(?:const|let|readonly)\s+[A-Za-z_$][\w$]*\s*=\s*"([^"]*)"/g)
  ) {
    const text = match[1] ?? "";
    if (!text.includes(" ") && !/[-:\[]/.test(text)) continue;
    add(text);
  }
  if (ext === ".spin" || ext === ".html") {
    const stripped = expanded
      .replace(/<style(\s[^>]*)?>[\s\S]*?<\/style>/g, "")
      .replace(/<!--[\s\S]*?-->/g, "")
      .replace(/<script(\s[^>]*)?>[\s\S]*?<\/script>\s*/g, "");
    for (const token of classTokens(parse(stripped))) out.add(token);
  }
  return [...out];
}

/** A token into variant prefixes plus base, splitting colons outside brackets. */
export function splitVariant(token: string): { prefixes: string[]; base: string } {
  const prefixes: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < token.length; i++) {
    const c = token[i];
    if (c === "[") depth++;
    else if (c === "]") depth--;
    else if (c === ":" && depth === 0) {
      prefixes.push(token.slice(start, i));
      start = i + 1;
    }
  }
  return { prefixes, base: token.slice(start) };
}

const OK_PREFIX = new Set([
  "hover",
  "focus-visible",
  "focus-within",
  "active",
  "disabled",
  "checked",
  "indeterminate",
  "open",
  "modal",
  "popover-open",
  "group-hover",
  "group-focus",
  "first",
  "last",
]);

const PSEUDO_PREFIX = new Set([
  "file",
  "selection",
  "marker",
  "backdrop",
  "before",
  "after",
  "first-letter",
  "first-line",
]);

const MEDIA_PREFIX = new Set([
  "print",
  "motion-safe",
  "motion-reduce",
  "portrait",
  "landscape",
  "contrast-more",
  "contrast-less",
  "forced-colors",
]);

function checkPrefix(p: string, ctx: AuditContext): { status: AuditStatus; detail: string } {
  if (OK_PREFIX.has(p) || ctx.breakpoints.has(p)) return { status: "ok", detail: "" };
  if (p === "focus") {
    return { status: "rewrite", detail: "plain :focus has no engine state; use focusVisible" };
  }
  if (p === "dark") return { status: "rewrite", detail: "theme modes via data-theme" };
  if (p === "placeholder") {
    return { status: "rewrite", detail: "placeholder styling lives in field()/component context" };
  }
  if (p.startsWith("aria-") || p.startsWith("data-")) {
    return { status: "rewrite", detail: "conditional (ternary); state is known at the call site" };
  }
  if (p === "odd" || p === "even") return { status: "missing", detail: "no nth-child state" };
  if (PSEUDO_PREFIX.has(p)) return { status: "missing", detail: "no pseudo-element states" };
  if (MEDIA_PREFIX.has(p)) return { status: "missing", detail: "no media variants" };
  return { status: "missing", detail: `unknown variant "${p}"` };
}

const S_SIZE = new Set(["s-xs", "s-sm", "s-md", "s-lg"]);

/** The pattern call one shortcut entry maps to, derived from its classes. */
function patternCall(name: string, classes: string): string {
  const gap = classes.match(/\bgap-(\d+)\b/)?.[1];
  const g = gap === undefined ? [] : [`gap: tokens.spacing[${gap}]`];
  if (name === "split") {
    return `Row({ ${['align: "center"', 'justify: "between"', ...g].join(", ")} })`;
  }
  if (name === "inline") {
    return `Box({ ${['display: "inline-flex"', 'align: "center"', ...g].join(", ")} })`;
  }
  if (name.startsWith("cluster")) {
    return `Row({ ${['align: "center"', 'wrap: "wrap"', ...g].join(", ")} })`;
  }
  if (name.startsWith("row")) return `Row({ ${['align: "center"', ...g].join(", ")} })`;
  return `Stack({ ${g.join(", ")} })`;
}

const kebabToCamel = (css: string): string => {
  const norm = css.startsWith("-") ? css.slice(1) : css;
  const camel = norm.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase());
  return css.startsWith("-") ? camel[0]!.toUpperCase() + camel.slice(1) : camel;
};

/** Preset's emitted forms back to recipes spellings (inverse of keywordCss). */
const NORMALIZE: Record<string, string> = {
  "flex-start": "start",
  "flex-end": "end",
  "space-between": "between",
  "space-around": "around",
  "space-evenly": "evenly",
};

interface Decl {
  readonly prop: string;
  readonly value: string;
}

function declarationsOf(css: string): Decl[] {
  const out: Decl[] = [];
  const flat = css.replace(/@property[^{]*\{[^}]*\}/g, "");
  for (const chunk of flat.split(/[;{}]/)) {
    const idx = chunk.indexOf(":");
    if (idx < 0) continue;
    const prop = chunk.slice(0, idx).trim();
    const value = chunk.slice(idx + 1).replace(/!important/g, "").trim();
    if (!/^[a-zA-Z-]+$/.test(prop) || value.length === 0 || prop.startsWith("--")) continue;
    out.push({ prop, value });
  }
  return out;
}

/**
 * The token's own rule bodies plus contextual selectors. The preset bakes
 * opinions into utilities (`ul.flex` resets lists), and only the own rule
 * migrates mechanically — each contextual selector needs its element
 * combination verified in the browser.
 */
function ownAndContextual(
  css: string,
  base: string,
): { own: string; contextual: string[]; exact: boolean } {
  const bodies: string[] = [];
  const contextual: string[] = [];
  const clean = css.replace(/\/\*[\s\S]*?\*\//g, "");
  for (const match of clean.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const selector = match[1]!.replace(/\\(.)/g, "$1").trim();
    if (selector === `.${base}`) bodies.push(match[2]!);
    else if (selector !== "" && !selector.startsWith("@")) {
      contextual.push(selector);
    }
  }
  if (bodies.length === 0) return { own: css, contextual, exact: false };
  return { own: bodies.join(";"), contextual, exact: true };
}

async function checkGenerated(
  base: string,
  ctx: AuditContext,
): Promise<{ status: AuditStatus; detail: string; contextual?: readonly string[] }> {
  const result = await ctx.uno.generate(base, { preflights: false });
  if (!result.matched.has(base)) {
    return { status: "missing", detail: "matches no rule (dead? verify in browser)" };
  }
  const { own, contextual, exact } = ownAndContextual(result.css, base);
  const withContext = (row: { status: AuditStatus; detail: string }) =>
    contextual.length === 0 ? row : { ...row, contextual };
  if (!exact) {
    return withContext({
      status: "rewrite",
      detail: `no .${base} rule (matched: ${contextual.join(" | ") || "at-rules only"})`,
    });
  }
  const decls = declarationsOf(own);
  if (decls.length === 0) {
    return withContext({
      status: "rewrite",
      detail: "sets custom properties (component token or explicit)",
    });
  }
  const missingProps = [
    ...new Set(
      decls.map((d) => d.prop).filter((p) => !isCssProp(kebabToCamel(p))),
    ),
  ];
  if (missingProps.length > 0) {
    return withContext({
      status: "missing",
      detail: `properties ${missingProps.join(", ")} have no recipes prop (phase-1 gap: STOP)`,
    });
  }
  for (const match of own.matchAll(/var\((--[\w-]+)\)/g)) {
    const name = match[1]!;
    if (name.startsWith("--un-") || name === "--surface-blur") continue;
    const owners = ctx.declaredBy.get(name);
    if (owners === undefined || owners.size !== ctx.languages.length) {
      const lacking = ctx.languages.filter((l) => !owners?.has(l));
      return withContext({
        status: "missing",
        detail: `var ${name} missing from ${lacking.join(", ")} (px/rem number + NOTE(scale))`,
      });
    }
  }
  for (const { prop, value } of decls) {
    if (!/^[A-Za-z][A-Za-z-]*$/.test(value)) continue;
    const spell = NORMALIZE[value] ?? value;
    if (!acceptsKeyword(kebabToCamel(prop) as CssProp, spell)) {
      return withContext({
        status: "missing",
        detail: `"${value}" not spellable for ${kebabToCamel(prop)} (phase-1 gap: STOP)`,
      });
    }
  }
  return withContext({
    status: "ok",
    detail: `utility ${[...new Set(decls.map((d) => d.prop))].join(", ")}`,
  });
}

/** One token to its audit row. */
export async function classifyToken(token: string, ctx: AuditContext): Promise<AuditRow> {
  let base = token;
  let important = false;
  if (base.startsWith("!")) {
    important = true;
    base = base.slice(1);
  }
  const { prefixes, base: bare } = splitVariant(base);
  const worse = (a: AuditStatus, b: AuditStatus): AuditStatus =>
    a === "missing" || b === "missing" ? "missing" : a === "rewrite" || b === "rewrite" ? "rewrite" : "ok";
  let status: AuditStatus = "ok";
  const details: string[] = [];
  for (const p of prefixes) {
    const r = checkPrefix(p, ctx);
    status = worse(status, r.status);
    if (r.detail !== "") details.push(`${p}: ${r.detail}`);
  }
  const prim = ctx.primitiveOf.get(bare);
  if (bare in spinCompositions) {
    const call = patternCall(bare, spinCompositions[bare as keyof typeof spinCompositions] as string);
    if (status === "ok") return { token, status: "ok", detail: `pattern ${call}` };
    return { token, status, detail: details.join("; ") };
  }
  let row: { status: AuditStatus; detail: string; contextual?: readonly string[] };
  if (S_SIZE.has(bare)) {
    row = { status: "rewrite", detail: "replicate observed computed style, then delete the token" };
  } else if (bare.startsWith("type-")) {
    const name = bare.slice("type-".length);
    const holders = ctx.typeComposites.get(name) ?? [];
    row = holders.length === 0
      ? { status: "missing", detail: `type composite "${name}" (no font.style.${name} in any language)` }
      : { status: "rewrite", detail: `textStyle: "${name}"` };
  } else if (/^i-[a-z]/.test(bare)) {
    row = { status: "ok", detail: "icons pass-through" };
  } else if (bare.startsWith("divide-")) {
    row = { status: "rewrite", detail: "gap + item borders" };
  } else if (bare.startsWith("animate-")) {
    const name = bare.slice("animate-".length);
    row = KEYFRAME_NAMES.has(name)
      ? { status: "ok", detail: `animationName: "${name}"` }
      : { status: "missing", detail: `no keyframes "${name}"` };
  } else if (prim !== undefined) {
    row = { status: "rewrite", detail: `primitive ${prim}` };
  } else {
    row = await checkGenerated(bare, ctx);
  }
  status = worse(status, row.status);
  details.push(row.detail);
  if (important && status === "ok") {
    status = "rewrite";
    details.push("loses !important; rely on cascade order");
  }
  return {
    token,
    status,
    detail: details.join("; "),
    ...(row.contextual === undefined ? {} : { contextual: row.contextual }),
  };
}

async function* walkFiles(root: string, exts: string[]): AsyncGenerator<string> {
  const entries = await readdir(root, { withFileTypes: true });
  for (const e of entries) {
    const p = `${root}/${e.name}`;
    if (e.isDirectory()) yield* walkFiles(p, exts);
    else if (e.isFile() && !e.name.includes(".test.") && exts.some((x) => e.name.endsWith(x))) {
      yield p;
    }
  }
}

const EXTS = [".spin", ".html", ".tsx", ".ts"];

if (import.meta.main) {
  const roots = process.argv.slice(2);
  if (roots.length === 0) {
    console.error("usage: bun scripts/map-audit.ts <root...>");
    process.exit(2);
  }
  const ctx = await buildAuditContext();
  const tokens = new Set<string>();
  let files = 0;
  for (const root of roots) {
    for await (const path of walkFiles(root, EXTS)) {
      files++;
      const source = await readFile(path, "utf8");
      const ext = EXTS.find((x) => path.endsWith(x)) ?? ".ts";
      for (const token of extractTokens(source, ext)) tokens.add(token);
    }
  }
  const rows: AuditRow[] = [];
  for (const token of [...tokens].sort()) rows.push(await classifyToken(token, ctx));
  const groups: Record<AuditStatus, AuditRow[]> = {
    missing: rows.filter((r) => r.status === "missing"),
    rewrite: rows.filter((r) => r.status === "rewrite"),
    ok: rows.filter((r) => r.status === "ok"),
  };
  console.log(`map-audit: ${tokens.size} tokens across ${files} files`);
  for (const status of ["missing", "rewrite", "ok"] as const) {
    console.log(`--- ${status} (${groups[status].length}) ---`);
    for (const row of groups[status]) console.log(`  ${row.token} → ${row.detail}`);
  }
  const contextual = new Map<string, string[]>();
  for (const row of rows) {
    for (const selector of row.contextual ?? []) {
      const holders = contextual.get(selector) ?? [];
      holders.push(row.token);
      contextual.set(selector, holders);
    }
  }
  console.log(`--- contextual (${contextual.size} unique; verify element combinations) ---`);
  for (const [selector, holders] of [...contextual].sort()) {
    console.log(`  ${selector} ← ${holders.join(", ")}`);
  }
}
