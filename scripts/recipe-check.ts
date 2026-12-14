/**
 * Recipe check: structural traps class-check cannot see — dead hooks,
 * unknown machine members, var(-- in markup, spread/static-style and
 * form-button traps, testids in examples. Exit code is the contract.
 *   bun run scripts/recipe-check.ts
 */

import { readdir, readFile } from "node:fs/promises";
import { readdirSync, readFileSync, type Dirent } from "node:fs";
import {
  extractStyle,
  matchBrace,
  spreadStyleEntries,
} from "../packages/runtime/src/runtime/syntax/index.ts";
import * as components from "../packages/runtime/src/index.ts";

const ROOT = "packages/runtime/src";
const VOID_TAGS = new Set(["input", "img", "br", "hr", "meta", "link"]);
const problems: string[] = [];
const APP_COMPONENTS = ["apps/studio/spin/components", "apps/docs/spin/components"];
async function* walkFiles(
  root: string,
  exts: string[],
): AsyncGenerator<{ path: string; isFile: boolean }> {
  const entries = await readdir(root, { withFileTypes: true }).catch(() => []);
  for (const e of entries) {
    const p = `${root}/${e.name}`;
    if (e.isDirectory()) yield* walkFiles(p, exts);
    else if (e.isFile() && exts.some((x) => e.name.endsWith(x))) yield { path: p, isFile: true };
  }
}
type Manifest = {
  readonly parts: readonly string[];
  readonly slots: readonly string[];
  readonly readers: readonly string[];
  readonly methods: readonly string[];
  readonly commands: readonly string[];
};

const cap = (name: string): string =>
  name.length === 0 ? name : name[0]!.toUpperCase() + name.slice(1);

/** Every callable/readable member an example may touch on the machine. */
function membersOf(manifest: Manifest): Set<string> {
  const out = new Set<string>([
    ...(manifest.readers ?? []),
    ...(manifest.methods ?? []),
    ...(manifest.commands ?? []),
  ]);
  for (const part of [...(manifest.parts ?? []), ...(manifest.slots ?? [])]) {
    out.add(cap(part));
  }
  for (const slot of manifest.slots ?? []) out.add(`get${cap(slot)}Indexes`);
  return out;
}

/** Reader checking: `binding.member` must name a real reader, method,
 * channel, or derived bag getter. A misspelled reader renders empty and
 * nothing fails — this is the check that fails instead. For-bound rows
 * (`as={row}`) carry view data, not machine state, so `row.*` is out of
 * scope; bare identifiers are script bindings or row passthrough. */
async function readersOf(path: string, source: string): Promise<void> {
  const script = /<script(\s[^>]*)?>([\s\S]*?)<\/script>/.exec(source);
  if (script === null) return;
  const body = script[2] ?? "";
  // Factory name -> its module specifier, so a file outside the catalog
  // (a studio element naming its own machine) resolves beside itself.
  const specifiers = new Map<string, string>();
  for (const match of body.matchAll(/import\s*\{([^}]*)\}\s*from\s*["']([^"']+)["']/g)) {
    for (const name of (match[1] ?? "").split(",")) {
      const trimmed =
        name
          .trim()
          .split(/\s+as\s+/)
          .pop() ?? "";
      if (trimmed.length > 0) specifiers.set(trimmed, match[2] ?? "");
    }
  }
  for (const match of body.matchAll(/const\s+(\w+)\s*=\s*(\w+)\s*\(/g)) {
    const binding = match[1] ?? "";
    const factory = match[2] ?? "";
    if (factory === "consume") continue;
    // Style and prop helpers are bags, not machine factories; their calls
    // are validated by the compiler and class-check, not by manifests.
    if (factory === "ui" || factory === "props" || factory === "cx") continue;
    // Controllers and hand-rolled bridges export a sibling `<name>Manifest`.
    const ns = components as Record<string, unknown>;
    const handle = ns[factory] as { readonly manifest?: Manifest } | undefined;
    const sibling = ns[`${factory}Manifest`] as Manifest | undefined;
    let manifest = handle?.manifest ?? sibling;
    if (manifest === undefined) {
      // Not the catalog: resolve the factory's own module beside the file.
      const spec = specifiers.get(factory);
      if (spec !== undefined && (spec.startsWith("./") || spec.startsWith("../"))) {
        try {
          const url = new URL(spec, `file://${process.cwd()}/${path}`).href;
          const mod = (await import(url)) as Record<string, unknown>;
          const named = mod[factory] as { readonly manifest?: Manifest } | undefined;
          manifest = named?.manifest;
        } catch {
          // Unresolvable here; the unknown-factory finding below says so.
        }
      }
    }
    if (manifest === undefined) {
      problems.push(`${path}: unknown script factory \`${factory}\``);
      continue;
    }
    const valid = membersOf(manifest);
    const expressions: string[] = [];
    const markup = source
      .replace(/<script(\s[^>]*)?>[\s\S]*?<\/script>/g, "")
      .replace(/<style(\s[^>]*)?>[\s\S]*?<\/style>/g, "");
    for (let i = 0; i < markup.length; i++) {
      if (markup[i] !== "{") continue;
      const close = matchBrace(markup, i, markup.length);
      if (close < markup.length) {
        expressions.push(markup.slice(i + 1, close));
        i = close;
      }
    }
    const refs = expressions.join("\n");
    const pattern = new RegExp(`(?<![a-zA-Z])${binding}\\.([a-zA-Z][a-zA-Z0-9_]*)`, "g");
    for (const m of refs.matchAll(pattern)) {
      const member = m[1] ?? "";
      if (!valid.has(member)) {
        problems.push(`${path}: unknown member \`${binding}.${member}\``);
      }
    }
  }
}

/** Attributes written: declared facts plus spelled part attributes. */
function writtenHooks(dir: string): Set<string> {
  const hooks = new Set<string>();
  let entries: Dirent[];
  try {
    entries = readdirSync(dir, { withFileTypes: true });
  } catch {
    return hooks;
  }
  for (const entry of entries) {
    if (!entry.isFile()) continue;
    if (!/\.machine\.ts$/.test(entry.name)) continue;
    const source = readFileSync(`${dir}/${entry.name}`, "utf8");
    // the facts the component declares
    const facts = /export const facts = \{([\s\S]*?)\n\};/.exec(source);
    if (facts) {
      for (const match of (facts[1] ?? "").matchAll(/^ {2}(?:"([^"]+)"|([a-zA-Z_$][\w$]*)):/gm)) {
        hooks.add(`data-${match[1] ?? match[2] ?? ""}`);
      }
    }
    // the attributes the parts spell, in either form: a bag entry
    // (`"data-x": value`) or an assignment (`attrs["data-x"] = value`)
    for (const match of source.matchAll(/"(data-[a-z-]+)"\s*[:\]]/g)) {
      hooks.add(match[1] ?? "");
    }
  }
  return hooks;
}

/** The class hooks: a `data-[name]` variant names an attribute the
 * component writes. A name it does not write is a dead rule — the style
 * never applies, and nothing says so. */
function hooksOf(path: string, source: string): void {
  const at = path.indexOf("/examples/");
  if (at < 0) return;
  const dir = path.slice(0, at);
  const hooks = writtenHooks(dir);
  if (hooks.size === 0) return;
  for (const match of source.matchAll(/data-\[([a-z][a-z0-9-]*)(?:=([^\]]*))?\]/g)) {
    const name = `data-${match[1] ?? ""}`;
    if (!hooks.has(name)) {
      problems.push(`${path}: \`${name}\` — the component never writes it`);
    }
    const value = match[2];
    if (value === undefined) continue;
    // An attribute selector's unquoted value must be an identifier: a
    // number is not one, and the minifier rejects the whole sheet.
    if (/^['"].*['"]$/.test(value)) continue;
    if (!/^-?[A-Za-z_][\w-]*$/.test(value)) {
      problems.push(
        `${path}: \`data-[${
          match[1]
        }=${value}]\` — an unquoted attribute value must be an identifier`,
      );
    }
  }
}

/** No example ships a `data-testid`: it would copy into user projects. */
function testidsOf(path: string, source: string): void {
  const at = path.indexOf("/examples/");
  if (at < 0) return;
  const match = /data-testid="([^"]*)"/.exec(source);
  if (match !== null) {
    problems.push(
      `${path}: \`data-testid="${match[1] ?? ""}"\` — select by part or mount tag instead`,
    );
  }
}

/** Every element's literal class list and attribute text, per recipe. */
function elementsOf(path: string, source: string): void {
  // Form depth: a `<form>` ancestor is the only place a button's type matters.
  let formDepth = 0;
  const tagPattern = /<(\/)?([a-z][a-z0-9-]*)((?:"[^"]*"|[^>"'])*?)(\/)?>/gi;
  for (const match of source.matchAll(tagPattern)) {
    const closing = match[1] === "/";
    const tag = match[2] ?? "?";
    const attrs = match[3] ?? "";
    const selfClosing = match[4] === "/" || VOID_TAGS.has(tag);
    if (tag === "form" && !selfClosing) formDepth += closing ? -1 : 1;
    if (closing) continue;
    const classAttr = attrs.match(/class="([^"]*)"/)?.[1] ?? "";
    const classes = classAttr.split(/\s+/).filter((token) => token.length > 0);
    const hasSpread = /\{\.\.\.[^}]+\}/.test(attrs);
    const hasClassAttr = /\bclass\s*=/.test(attrs);
    if (hasClassAttr && attrs.includes("{...")) {
      for (const m of attrs.matchAll(/\{\.\.\./g)) {
        const open = (m.index ?? 0) + 3;
        const close = matchBrace(attrs, m.index ?? 0, attrs.length);
        if (close < attrs.length && spreadStyleEntries(attrs.slice(open, close)).length > 0) {
          problems.push(
            `${path}: <${tag}> mixes class= with a styled part spread — put all part classes inside the spread style config`,
          );
        }
      }
    }
    // var(--x) is framework transport (defs/actions), never author markup.
    const varUse = attrs.match(/var\(--[a-z0-9-]+/)?.[0];
    if (varUse !== undefined) {
      problems.push(
        `${path}: <${tag}> ${varUse} in authored markup — vars live in defs/actions, not recipes`,
      );
    }
    // The bag owns `type` on spread elements; a static one never fires.
    // Off-spread, the attr only matters inside a form (submit default).
    if (tag === "button") {
      const staticType = attrs.match(/type="([^"]*)"/)?.[1];
      if (hasSpread && staticType !== undefined) {
        problems.push(`${path}: <button> static type is dead — the bag owns it`);
      }
      if (!hasSpread && staticType === undefined && formDepth > 0) {
        problems.push(`${path}: <button> in a form without type= submits by default`);
      }
    }
  }
}
function classObjectsOf(path: string, source: string): void {
  if (source.includes("data:image/")) {
    problems.push(
      `${path}: inline data:image/ URI in authored example — use token-driven markup or initials instead`,
    );
  }
}

// Call validity is class-check's job (compileProject truth, every design
// language). This file keeps the structural traps only.
const checkSpinFile = async (path: string, exampleOnly: boolean): Promise<void> => {
  const source = await readFile(path, "utf8");
  if (extractStyle(source) !== null) {
    problems.push(`${path}: <style> blocks are banned in .spin components`);
  }
  if (/\bget[A-Z]\w*Props\b/.test(source)) {
    problems.push(`${path}: legacy get*Props call — use noun-first s.Part({...})`);
  }
  elementsOf(path, source);
  await readersOf(path, source);
  classObjectsOf(path, source);
  if (exampleOnly) {
    hooksOf(path, source);
    testidsOf(path, source);
  }
};
for await (const entry of walkFiles(ROOT, [".spin"])) {
  await checkSpinFile(entry.path, true);
}
for (const dir of APP_COMPONENTS) {
  for await (const entry of walkFiles(dir, [".spin"])) {
    await checkSpinFile(entry.path, false);
  }
}

// Binding text invariants: no channels apparatus, JSON.parse, global
// document., or emitted var(--. Block/line comments stripped first.
for await (const entry of walkFiles(ROOT, [".ts"])) {
  if (!/\.presentation\.ts$/.test(entry.path)) continue;
  const source = await readFile(entry.path, "utf8");
  // The scan is over CODE: a comment that says "never the global
  // document" is not a document access. The block comments are stripped
  // first, then the line comments — a `//` inside a string is neither.
  const withoutBlocks = source.replace(/\/\*[\s\S]*?\*\//g, (block) =>
    block.replace(/[^\n]/g, " "),
  );
  const lines = withoutBlocks.split("\n").map((line) => {
    const at = line.indexOf("//");
    if (at < 0) return line;
    const before = line.slice(0, at);
    const quotes = (before.match(/["'`]/g) ?? []).length;
    return quotes % 2 === 0 ? before : line;
  });
  const lineRules: [RegExp, string][] = [
    [/\bchannels\s*:\s*\{/, "channels apparatus in the bindings"],
    [/JSON\.parse/, "JSON.parse in the bindings"],
    [/var\(--/, "var(-- emitted from the bindings"],
  ];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!;
    for (const [re, label] of lineRules) {
      if (re.test(line)) problems.push(`${entry.path}:${i + 1}: ${label}`);
    }
    // document.: the platform's activeElement/hasFocus/querySelector are allowed.
    if (!/\bdocument\./.test(line)) continue;
    if (/\bdocument\.(activeElement|hasFocus)\b/.test(line)) continue;
    if (/\bdocument\.querySelector(All)?\(/.test(line)) continue;
    problems.push(`${entry.path}:${i + 1}: document. in the bindings`);
  }
}

if (problems.length > 0) {
  console.error(`recipe: ${problems.length} violation(s):`);
  for (const problem of problems) console.error(`  ${problem}`);
  process.exit(1);
}
console.log("recipe: all clear");
