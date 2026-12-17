/**
 * Explode multi-property ui({...}) calls inside docs snippet strings.
 *
 * Snippets are template literals the formatter cannot see, so they drift
 * into single-line ui({...}) blobs. This pass parses each string as TSX,
 * finds ui() calls spanning multiple properties, and rewrites them one
 * property per line. Interpolated templates and escaped raw strings are
 * skipped. Usage: bun tooling/format-snippets.ts [--write] [files...]
 */
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { parseSync } from "oxc-parser";

const docs = resolve(import.meta.dirname, "..");
const write = process.argv.includes("--write");
const explicit = process.argv
  .slice(2)
  .filter((a) => a.endsWith(".ts") || a.endsWith(".tsx") || a.endsWith(".md"));

interface Span {
  start: number;
  end: number;
}

function collectFiles(): string[] {
  if (explicit.length > 0) return explicit.map((f) => resolve(f));
  const out: string[] = [];
  const walk = (dir: string): void => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) walk(path);
      else if (/\.snippets\.ts$/.test(entry.name) || entry.name.endsWith(".tsx")) out.push(path);
      else if (entry.name.endsWith(".md")) out.push(path);
    }
  };
  walk(resolve(docs, "src"));
  return out.sort();
}

function lineIndentOf(text: string, pos: number): string {
  const lineStart = text.lastIndexOf("\n", pos - 1) + 1;
  const m = /^[ \t]*/.exec(text.slice(lineStart, pos));
  return m?.[0] ?? "";
}

interface UiCall extends Span {
  props: Span[];
}

function findUiCalls(content: string): UiCall[] {
  let ast: ReturnType<typeof parseSync>;
  try {
    ast = parseSync("snippet.tsx", content, { sourceType: "module", lang: "tsx" });
  } catch {
    return [];
  }
  if (ast.errors.length > 0) return [];
  const calls: UiCall[] = [];
  const visit = (node: unknown): void => {
    if (typeof node !== "object" || node === null) return;
    const record = node as Record<string, unknown>;
    if (record.type === "CallExpression") {
      const callee = record.callee as Record<string, unknown> | undefined;
      const arg = (record.arguments as unknown[] | undefined)?.[0] as Record<string, unknown> | undefined;
      if (
        callee?.type === "Identifier" &&
        callee.name === "ui" &&
        arg?.type === "ObjectExpression" &&
        Array.isArray(arg.properties)
      ) {
        calls.push({
          start: record.start as number,
          end: record.end as number,
          props: (arg.properties as Record<string, unknown>[]).map((p) => ({
            start: p.start as number,
            end: p.end as number,
          })),
        });
      }
    }
    for (const value of Object.values(record)) {
      if (Array.isArray(value)) for (const item of value) visit(item);
      else visit(value);
    }
  };
  visit(ast.program);
  return calls;
}

function explodeOnce(content: string): { text: string; changed: number } {
  const calls = findUiCalls(content).filter((c) => {
    const len = c.end - c.start;
    return (c.props.length >= 2 && len > 48) || len > 90;
  });
  // Outermost qualifying calls only this pass; nested ones next pass.
  const outer = calls.filter(
    (c, _i, all) => !all.some((o) => o !== c && o.start <= c.start && c.end <= o.end),
  );
  if (outer.length === 0) return { text: content, changed: 0 };
  let text = content;
  for (const call of [...outer].sort((a, b) => b.start - a.start)) {
    const indent = lineIndentOf(content, call.start);
    const propIndent = `${indent}  `;
    const body = call.props
      .map((p) => `${propIndent}${content.slice(p.start, p.end)},`)
      .join("\n");
    text = `${text.slice(0, call.start)}ui({\n${body}\n${indent}})${text.slice(call.end)}`;
  }
  return { text, changed: outer.length };
}

function explode(content: string): string {
  let current = content;
  for (let pass = 0; pass < 4; pass += 1) {
    const { text, changed } = explodeOnce(current);
    if (changed === 0) return current;
    current = text;
  }
  return current;
}

interface Quasi extends Span {
  innerStart: number;
  innerEnd: number;
}

function templateQuasis(source: string): Quasi[] {
  const ast = parseSync("file.tsx", source, { sourceType: "module", lang: "tsx" });
  if (ast.errors.length > 0) return [];
  const out: Quasi[] = [];
  const visit = (node: unknown): void => {
    if (typeof node !== "object" || node === null) return;
    const record = node as Record<string, unknown>;
    if (record.type === "TemplateLiteral" && Array.isArray(record.quasis) && (record.expressions as unknown[]).length === 0) {
      const quasi = record.quasis[0] as Record<string, unknown>;
      const start = quasi.start as number;
      const end = quasi.end as number;
      const raw = source.slice(start, end);
      if (!raw.includes("\\")) {
        out.push({ start, end, innerStart: start + 1, innerEnd: end - 1 });
      }
    }
    for (const value of Object.values(record)) {
      if (Array.isArray(value)) for (const item of value) visit(item);
      else visit(value);
    }
  };
  visit(ast.program);
  return out;
}

function processTsFile(path: string): number {
  const source = readFileSync(path, "utf8");
  const quasis = templateQuasis(source).sort((a, b) => b.innerStart - a.innerStart);
  let text = source;
  let changed = 0;
  for (const quasi of quasis) {
    const inner = text.slice(quasi.innerStart, quasi.innerEnd);
    if (!inner.includes("ui({")) continue;
    const exploded = explode(inner);
    if (exploded !== inner) {
      text = `${text.slice(0, quasi.innerStart)}${exploded}${text.slice(quasi.innerEnd)}`;
      changed += 1;
    }
  }
  if (changed > 0 && write) writeFileSync(path, text, "utf8");
  return changed;
}

function processMdFile(path: string): number {
  const source = readFileSync(path, "utf8");
  const fence = /^```(ts|tsx|typescript|js|jsx)(?:[ \t]+[^\n]*)?\n([\s\S]*?)^```/gm;
  let text = source;
  let changed = 0;
  let offset = 0;
  for (const match of text.matchAll(fence)) {
    const body = match[2] ?? "";
    if (!body.includes("ui({")) continue;
    const exploded = explode(body);
    if (exploded === body) continue;
    const start = (match.index ?? 0) + match[0].indexOf(body) + offset;
    text = `${text.slice(0, start)}${exploded}${text.slice(start + body.length)}`;
    offset += exploded.length - body.length;
    changed += 1;
  }
  if (changed > 0 && write) writeFileSync(path, text, "utf8");
  return changed;
}

let total = 0;
for (const file of collectFiles()) {
  const changed = file.endsWith(".md") ? processMdFile(file) : processTsFile(file);
  if (changed > 0) {
    console.log(`${write ? "formatted" : "would format"}: ${file.replace(`${docs}/`, "")} (${changed} snippet${changed === 1 ? "" : "s"})`);
    total += changed;
  }
}
console.log(`${write ? "formatted" : "dry-run"} ${total} snippet strings. Pass --write to apply.`);
