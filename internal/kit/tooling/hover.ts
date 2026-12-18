/**
 * Hover map generator: runs twoslash (the engine Shiki wraps) over every
 * snippet the docs, reference, and playground surfaces display, emitting
 * per-identifier hover text keyed by a hash of the displayed text.
 * Run `bun tooling/hover.ts` from internal/kit to regenerate
 * src/hover-map.json; docs builds run it too.
 */
import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { dirname, extname, join } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import { createTwoslasher } from "twoslash";
import { parseSync } from "oxc-parser";
import { matchBrace } from "@spinjs/spin";
import { MACHINES } from "@spinjs/spin/machines";

const RUNTIME_NAMES = [
  ...Object.keys(await import("@spinjs/spin")),
  ...Object.keys(await import("@spinjs/spin/machines")),
];
const PRIMITIVE_NAMES = Object.keys(await import("@spinjs/primitives"));
const SPINNARET_NAMES = Object.keys(await import("@spinjs/spinnaret/runtime"));

function syntheticHeader(text: string): string {
  const used = (names: readonly string[]): string[] =>
    names.filter((n) => new RegExp(`\\b${n}\\b`).test(text));
  const parts: string[] = [];
  const rt = used(RUNTIME_NAMES);
  if (rt.length > 0) parts.push(`import { ${rt.join(", ")} } from "@spinjs/spin";`);
  const pr = used(PRIMITIVE_NAMES);
  if (pr.length > 0) parts.push(`import { ${pr.join(", ")} } from "@spinjs/primitives";`);
  const sp = used(SPINNARET_NAMES);
  if (sp.length > 0) parts.push(`import { ${sp.join(", ")} } from "@spinjs/spinnaret/runtime";`);
  if (/\btokens\b/.test(text)) parts.push(`import { tokens } from "@spinjs/theme/tokens";`);
  return parts.length > 0 ? `${parts.join("\n")}\n` : "";
}
import { formatExampleHtml, formatSpecimenSource, hashString, rewriteExampleImports } from "../src/code.ts";
import { componentExamples } from "@spinjs/primitives/fixtures";
import { designLanguages, resolveTheme } from "@spinjs/theme";
import { EXAMPLE_DESIGN_SYSTEM, primitiveExampleSource } from "../src/primitive-example.ts";

const KIT = dirname(dirname(fileURLToPath(import.meta.url)));
const ROOT = dirname(dirname(KIT));
const OUT = join(KIT, "src", "hover-map.json");
const CACHE_PATH = join(KIT, "tooling/.hover-cache.json");

interface Segment {
  readonly displayStart: number;
  readonly synthStart: number;
  readonly length: number;
}

interface Snippet {
  readonly displayed: string;
  readonly synth: string;
  readonly segments: readonly Segment[];
}

const snippets = new Map<string, Snippet>();
function addSnippet(displayed: string, synth: string, segments: readonly Segment[]): void {
  const hash = hashString(displayed);
  if (!snippets.has(hash)) snippets.set(hash, { displayed, synth, segments });
}

function whole(displayed: string): void {
  addSnippet(displayed, displayed, [{ displayStart: 0, synthStart: 0, length: displayed.length }]);
}

function withHoles(displayed: string, header: string): void {
  const holes: { expr: string; start: number }[] = [];
  for (let i = 0; i < displayed.length; i += 1) {
    if (displayed[i] === "$" && displayed[i + 1] === "{") {
      const close = matchBrace(displayed, i + 1, displayed.length);
      holes.push({ expr: displayed.slice(i + 2, close), start: i + 2 });
      i = close;
    } else if (displayed[i] === "{") {
      const close = matchBrace(displayed, i, displayed.length);
      if (close < displayed.length) {
        holes.push({ expr: displayed.slice(i + 1, close), start: i + 1 });
        i = close;
      }
    }
  }
  if (holes.length === 0) return;
  const effectiveHeader = header.trim() !== "" ? header : syntheticHeader(displayed);
  let synth = effectiveHeader.endsWith("\n") || effectiveHeader === "" ? effectiveHeader : `${effectiveHeader}\n`;
  const segments: Segment[] = [];
  for (const hole of holes) {
    segments.push({ displayStart: hole.start, synthStart: synth.length + 1, length: hole.expr.length });
    synth += `(${hole.expr});\n`;
  }
  addSnippet(displayed, synth, segments);
}

function withSpin(displayed: string): void {
  const script = /<script[^>]*>([\s\S]*?)<\/script>/.exec(displayed);
  if (script === null) return;
  const scriptStart = script.index + script[0].indexOf(script[1]!);
  let synth = script[1]!;
  const segments: Segment[] = [
    { displayStart: scriptStart, synthStart: 0, length: script[1]!.length },
  ];
  const afterScript = script.index + script[0].length;
  for (let i = afterScript; i < displayed.length; i += 1) {
    if (displayed[i] !== "{") continue;
    const close = matchBrace(displayed, i, displayed.length);
    const inner = displayed.slice(i + 1, close);
    const expr = inner.startsWith("...") ? inner.slice(3) : inner;
    const lead = inner.startsWith("...") ? 3 : 0;
    segments.push({ displayStart: i + 1 + lead, synthStart: synth.length + 2, length: expr.length });
    synth += `\n(${expr});`;
    i = close;
  }
  addSnippet(displayed, synth, segments);
}

function brandForms(code: string): string[] {
  const plain = rewriteExampleImports(code.trim());
  const branded = rewriteExampleImports(code.trim(), EXAMPLE_DESIGN_SYSTEM);
  return branded === plain ? [plain] : [plain, branded];
}

function formattedForms(code: string): string[] {
  const out = new Set<string>();
  for (const form of brandForms(code)) {
    out.add(form);
    out.add(formatSpecimenSource(form, EXAMPLE_DESIGN_SYSTEM));
  }
  return [...out];
}

function sniffTs(code: string): void {
  for (const displayed of brandForms(code)) {
    if (displayed.startsWith("<")) {
      if (displayed.includes("<script")) withSpin(displayed);
      continue;
    }
    whole(displayed);
  }
}

function sniffSpinOrTs(code: string, header = ""): void {
  const trimmed = code.trim();
  if (trimmed.includes("<script")) {
    for (const displayed of formattedForms(code)) withSpin(displayed);
  } else if (!trimmed.startsWith("<")) {
    for (const displayed of brandForms(code)) whole(displayed);
  } else {
    for (const displayed of formattedForms(code)) withHoles(displayed, header);
  }
}

function importHeaderOf(text: string): string {
  let parsed: { program?: { body?: readonly Record<string, unknown>[] } };
  try {
    parsed = parseSync("file.tsx", text, { sourceType: "module" }) as unknown as typeof parsed;
  } catch {
    return "";
  }
  const parts: string[] = [];
  for (const node of parsed.program?.body ?? []) {
    if (node.type !== "ImportDeclaration") break;
    const start = node.start;
    const end = node.end;
    if (typeof start !== "number" || typeof end !== "number") break;
    parts.push(text.slice(start, end));
  }
  return parts.length > 0 ? `${parts.join("\n")}\n` : "";
}

async function collectStrings(value: unknown, out: string[]): Promise<void> {
  if (typeof value === "string") {
    if (value.trim() !== "") out.push(value);
  } else if (Array.isArray(value)) {
    for (const item of value) await collectStrings(item, out);
  } else if (value !== null && typeof value === "object") {
    for (const item of Object.values(value)) await collectStrings(item, out);
  }
}

function walk(dir: string, names: RegExp, out: string[]): void {
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) walk(path, names, out);
    else if (names.test(entry)) out.push(path);
  }
}

const CODE_LIKE = /(^|\n)\s*(import|export|const|let|function|return|<[A-Za-z][\w-]*)|ui\(|button\(|tokens\.|class=\{|from ["']/;

function stringLiteralsOf(file: string): string[] {
  const source = readFileSync(file, "utf8");
  let parsed: { program?: unknown };
  try {
    parsed = parseSync(file, source, { sourceType: "module" }) as { program?: unknown };
  } catch {
    return [];
  }
  const out: string[] = [];
  const visit = (value: unknown): void => {
    if (Array.isArray(value)) {
      for (const item of value) visit(item);
      return;
    }
    if (value === null || typeof value !== "object") return;
    const node = value as Record<string, unknown>;
    if (node.type === "Literal" && typeof node.value === "string") {
      out.push(node.value);
    } else if (node.type === "TemplateLiteral" && Array.isArray(node.expressions) && node.expressions.length === 0) {
      const quasis = node.quasis as readonly { value?: { cooked?: string } }[] | undefined;
      const cooked = (quasis ?? []).map((q) => q.value?.cooked ?? "").join("");
      if (cooked !== "") out.push(cooked);
    }
    for (const child of Object.values(node)) visit(child);
  };
  visit(parsed.program);
  return out;
}

async function enumerate(): Promise<void> {
  const contentDir = join(ROOT, "apps/docs/src/content");
  for (const name of readdirSync(contentDir).filter((n) => n.endsWith(".md")).sort()) {
    const text = readFileSync(join(contentDir, name), "utf8");
    let lang = "";
    let body: string[] = [];
    let inFence = false;
    for (const line of text.split("\n")) {
      const fence = /^```(\S*)\s*$/.exec(line.trim());
      if (fence !== null) {
        if (inFence) {
          const code = body.join("\n");
          if (["ts", "tsx", "js", "javascript"].includes(lang)) sniffTs(code);
          else if (lang === "spin" || lang === "html") sniffSpinOrTs(code);
          body = [];
          inFence = false;
        } else {
          lang = fence[1] ?? "";
          inFence = true;
        }
        continue;
      }
      if (inFence) body.push(line);
    }
  }

  const snippetFiles: string[] = [];
  walk(join(ROOT, "apps/docs/src"), /\.snippets\.ts$/, snippetFiles);
  for (const file of snippetFiles.sort()) {
    const mod = (await import(file)) as Record<string, unknown>;
    const header = importHeaderOf(readFileSync(file, "utf8"));
    const strings: string[] = [];
    await collectStrings(Object.values(mod), strings);
    for (const code of strings) sniffSpinOrTs(code, header);
  }

  const pageFiles: string[] = [];
  walk(join(ROOT, "apps/docs/src"), /\.tsx$/, pageFiles);
  for (const file of pageFiles.sort()) {
    const text = readFileSync(file, "utf8");
    for (const match of text.matchAll(/code=\{((?:'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|`(?:\\.|[^`\\])*`))/g)) {
      const literal = match[1]!;
      if (literal.includes("${")) continue;
      try {
        const code = literal.startsWith("`") ? literal.slice(1, -1) : literal.slice(1, -1).replace(/\\'/g, "'").replace(/\\"/g, '"').replace(/\\\\/g, "\\");
        sniffTs(code);
      } catch {
        // not a plain literal; the registry pass covers authored snippets
      }
    }
  }

  const docsSourceFiles: string[] = [];
  walk(join(ROOT, "apps/docs/src"), /\.(ts|tsx)$/, docsSourceFiles);
  for (const file of docsSourceFiles.sort()) {
    const header = importHeaderOf(readFileSync(file, "utf8"));
    for (const literal of stringLiteralsOf(file)) {
      if (literal.length < 24) continue;
      if (!literal.includes("\n") && !CODE_LIKE.test(literal)) continue;
      if (!CODE_LIKE.test(literal) && !literal.trimStart().startsWith("<")) continue;
      sniffSpinOrTs(literal, header);
    }
  }

  const fixtureFiles: string[] = [];
  walk(join(ROOT, "packages/primitives/src/fixtures"), /\.examples\.ts$/, fixtureFiles);
  for (const file of fixtureFiles.sort()) {
    const source = readFileSync(file, "utf8");
    const imports = importHeaderOf(source);
    const mod = (await import(file)) as Record<string, unknown>;
    for (const [name, value] of Object.entries(mod)) {
      if (!name.endsWith("_EXAMPLES") || !Array.isArray(value)) continue;
      for (const row of value as readonly Record<string, unknown>[]) {
        const code = typeof row.source === "string" ? row.source : typeof row.html === "string" ? row.html : "";
        if (code === "") continue;
        withHoles(rewriteExampleImports(formatExampleHtml(code)), imports);
        withSpin(formatSpecimenSource(primitiveExampleSource(code), EXAMPLE_DESIGN_SYSTEM));
      }
    }
  }

  const spinFiles: string[] = [];
  walk(join(ROOT, "packages/runtime/src"), /\.spin$/, spinFiles);
  for (const file of spinFiles.sort()) {
    const text = readFileSync(file, "utf8");
    sniffSpinOrTs(text);
    withSpin(formatSpecimenSource(text.trim(), "acme-ui"));
  }

  const exampleFiles: string[] = [];
  walk(join(ROOT, "apps/docs/examples"), /\.(tsx?|vue|svelte|spin)$/, exampleFiles);
  for (const file of exampleFiles.sort()) {
    if (file.includes("/public/")) continue;
    const text = readFileSync(file, "utf8");
    if (extname(file) === ".vue" || extname(file) === ".svelte") withSpin(text);
    else if (extname(file) === ".spin") sniffSpinOrTs(text);
    else whole(text);
  }
}

function compilerOptions(): ts.CompilerOptions {
  const paths: Record<string, string[]> = {
    "@spinjs/primitives": [`${ROOT}/packages/primitives/src/primitives/index.ts`],
    "@spinjs/primitives/*": [`${ROOT}/packages/primitives/src/*`],
    "@spinjs/spin": [`${ROOT}/packages/runtime/src/index.ts`],
    "@spinjs/spin/*": [`${ROOT}/packages/runtime/src/*`],
    "@spinjs/theme/tokens": [`${ROOT}/packages/theme/src/tokens.ts`],
    "@spinjs/theme": [`${ROOT}/packages/theme/src/index.ts`],
    "@spinjs/theme/*": [`${ROOT}/packages/theme/src/*`],
    "@spinjs/spinnaret": [`${ROOT}/packages/spinnaret/src/index.ts`],
    "@spinjs/spinnaret/*": [`${ROOT}/packages/spinnaret/src/*`],
    "@spinjs/dev/*": [`${ROOT}/packages/dev/src/*`],
    "minimal-ui/tokens": [`${ROOT}/apps/docs/spin/tokens.d.ts`],
    "minimal-ui/icons": [`${ROOT}/apps/docs/spin/icons.d.ts`],
    "minimal-ui/primitives": [`${ROOT}/packages/primitives/src/primitives/index.ts`],
    [`${EXAMPLE_DESIGN_SYSTEM}/tokens`]: [`${ROOT}/packages/theme/src/tokens.ts`],
    [`${EXAMPLE_DESIGN_SYSTEM}/primitives`]: [`${ROOT}/packages/primitives/src/primitives/index.ts`],
    [`${EXAMPLE_DESIGN_SYSTEM}/icons`]: [`${ROOT}/packages/spinnaret/src/runtime/index.ts`],
    "acme-ui/tokens": [`${ROOT}/packages/theme/src/tokens.ts`],
    "acme-ui/primitives": [`${ROOT}/packages/primitives/src/primitives/index.ts`],
    "acme-ui/icons": [`${ROOT}/packages/spinnaret/src/runtime/index.ts`],
    "playground-ui/tokens": [`${ROOT}/packages/theme/src/tokens.ts`],
    "playground-ui/primitives": [`${ROOT}/apps/docs/examples/primitives-barrel.ts`],
    "playground-ui/icons": [`${ROOT}/packages/spinnaret/src/runtime/index.ts`],
    "@docs/*": [`${ROOT}/apps/docs/src/*`],
  };
  for (const { id } of MACHINES) {
    const candidate = `${ROOT}/packages/runtime/src/${id}/${id}.machine.ts`;
    if (existsSync(candidate)) paths[`@spinjs/spin/${id}`] = [candidate];
  }
  return {
    strict: true,
    skipLibCheck: true,
    noEmit: true,
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    allowImportingTsExtensions: true,
    jsx: ts.JsxEmit.Preserve,
    types: [],
    paths,
  };
}

const SKIP_TEXTS = new Set(["any", "unknown", "TokenRef", "string", "number", "boolean", "void", "never"]);
const BARE_TYPE_NAME = /^[A-Z][A-Za-z0-9]*$/;
const DOM_TYPE = /^(?:HTML|SVG)[A-Za-z]*Element\b|^(?:Document|Window|Element|Node|Event|DOMStringMap|NamedNodeMap|NodeList|HTMLCollection|CSSStyleDeclaration|DOMTokenList|FileList|File|Blob|URL|DOMRect)\b/;
const MAX_TEXT = 480;

interface HoverNodeLike {
  readonly target?: string;
  readonly type?: string;
  readonly text?: string;
  readonly docs?: string;
  readonly tags?: readonly (readonly [string, string | undefined])[];
  readonly start?: number;
  readonly length?: number;
}

function normalizeHoverText(node: HoverNodeLike): string | null {
  if (typeof node.text !== "string" || node.text.startsWith("(property)")) return null;
  let sig = node.text.replace(/\s*\n\s*/g, " ").trim();
  sig = sig.replace(/^\([^)]*\)\s*/, "");
  sig = sig.replace(/^(const|let|var|function|class|interface|type|enum|namespace)\s+/, "");
  sig = sig.replace(/\s+import [\w$]+$/, "");
  sig = sig.replace(/^([\w$][\w$.[\]"']*): \(/, "$1(");
  if (sig === "") return null;
  let earlyDocs = (node.docs ?? "").trim();
  for (const [name, text] of node.tags ?? []) {
    earlyDocs += `\n\n@${name}${text !== undefined && text !== "" ? ` ${text}` : ""}`;
  }
  const targetName = typeof node.target === "string" ? node.target : "";
  if (sig.length > MAX_TEXT || sig.includes("DefinedComponent")) {
    return earlyDocs !== "" && targetName !== "" ? `${targetName}(args)\n\n${earlyDocs.trim()}` : null;
  }
  if (sig.startsWith("import ") && !sig.includes("(")) return null;
  if (SKIP_TEXTS.has(sig) || BARE_TYPE_NAME.test(sig)) return null;
  if (/^[\w$]+: (string|number|boolean|unknown|any|void|never|object|symbol|bigint)$/.test(sig)) return null;
  if (sig.startsWith("{") || sig.startsWith("[") || /: \{\s*readonly/.test(sig)) return null;
  if (DOM_TYPE.test(sig)) return null;
  const colon = sig.indexOf(": ");
  if (colon > 0 && DOM_TYPE.test(sig.slice(colon + 2).trim())) return null;
  let docs = (node.docs ?? "").trim();
  for (const [name, text] of node.tags ?? []) {
    docs += `\n\n@${name}${text !== undefined && text !== "" ? ` ${text}` : ""}`;
  }
  return docs === "" ? sig : `${sig}\n\n${docs}`;
}

const FACTORY_NOTES = new Map<string, string>();
for (const fixture of Object.values(componentExamples)) {
  const note = fixture.note?.trim();
  if (note === undefined || note === "") continue;
  FACTORY_NOTES.set(fixture.id, note);
  const camel =
    fixture.id === "switch"
      ? "switchInput"
      : fixture.id
          .split("-")
          .map((part, index) => (index === 0 ? part : part[0]!.toUpperCase() + part.slice(1)))
          .join("");
  FACTORY_NOTES.set(camel, note);
}

const MINIMAL_LIGHT = resolveTheme(designLanguages.minimal, "light").values;

function tokenValue(path: string): string | undefined {
  let current: unknown = MINIMAL_LIGHT[path];
  for (let depth = 0; depth < 8; depth += 1) {
    if (typeof current !== "string") break;
    const alias = /^\{([^{}]+)\}$/.exec(current.trim());
    if (alias === null) break;
    current = MINIMAL_LIGHT[alias[1]!.trim()];
  }
  return current === undefined || current === null ? undefined : String(current);
}

function enrichHover(
  target: string,
  synth: string,
  start: number,
  end: number,
  text: string,
): string {
  let out = text;
  const note = FACTORY_NOTES.get(target);
  if (note !== undefined && !out.includes(note)) out += `\n\n${note}`;
  const around = synth.slice(Math.max(0, start - 48), end);
  const tokenMatch = /(tokens(?:\.[\w$]+)+)/.exec(around);
  if (tokenMatch !== null) {
    const path = tokenMatch[1]!.slice("tokens.".length);
    const value = tokenValue(path);
    if (value !== undefined) out += `\n\n--${path.replaceAll(".", "-")}: ${value} (minimal, light)`;
  }
  return out;
}

async function main(): Promise<void> {
  const checkOnly = process.argv.includes("--check");
  await enumerate();
  const hashes = [...snippets.keys()].sort();

  const twoslash = createTwoslasher({
    tsModule: ts,
    vfsRoot: ROOT,
    handbookOptions: { noErrors: true },
    compilerOptions: compilerOptions(),
  });

  const texts: string[] = [];
  const textIds = new Map<string, number>();
  const intern = (text: string): number => {
    const existing = textIds.get(text);
    if (existing !== undefined) return existing;
    const id = texts.length;
    texts.push(text);
    textIds.set(text, id);
    return id;
  };
  const byHash: Record<string, [number, number, number][]> = {};
  const t0 = Date.now();
  let requests = 0;
  const sourceHash = createHash("sha256");
  for (const dir of ["packages/runtime/src", "packages/spinnaret/src", "packages/primitives/src/primitives"]) {
    const files: string[] = [];
    walk(join(ROOT, dir), /\.tsx?$/, files);
    for (const file of files.sort()) {
      sourceHash.update(file);
      sourceHash.update(readFileSync(file, "utf8"));
    }
  }
  const cacheOptionsKey = createHash("sha256")
    .update(JSON.stringify(compilerOptions()))
    .update(sourceHash.digest("hex"))
    .digest("hex")
    .slice(0, 16);
  let cache: Record<string, HoverNodeLike[]> = {};
  try {
    cache = JSON.parse(readFileSync(CACHE_PATH, "utf8")) as Record<string, HoverNodeLike[]>;
  } catch {
    cache = {};
  }
  let cacheHits = 0;
  const cacheKeyOf = (synth: string): string =>
    createHash("sha256").update(cacheOptionsKey).update(synth).digest("hex").slice(0, 16);

  for (let h = 0; h < hashes.length; h += 1) {
    const hash = hashes[h]!;
    const snippet = snippets.get(hash)!;
    const cacheKey = cacheKeyOf(snippet.synth);
    let hovers: readonly HoverNodeLike[] = [];
    const cached = cache[cacheKey];
    if (cached !== undefined) {
      hovers = cached;
      cacheHits += 1;
    } else {
      try {
        const result = twoslash(snippet.synth, "tsx");
        hovers = result.hovers as readonly HoverNodeLike[];
        cache[cacheKey] = hovers as HoverNodeLike[];
      } catch {
        hovers = [];
      }
    }
    requests += hovers.length;
    const importSpans = [
      ...snippet.synth.matchAll(/^import[\s\S]*?from\s+["'][^"']+["'];?\n/gm),
      ...snippet.synth.matchAll(/^import\s+["'][^"']+["'];?\n/gm),
    ].map((m) => [m.index, m.index + m[0].length] as const);
    const inImport = (offset: number): boolean =>
      importSpans.some(([from, to]) => offset >= from && offset < to);
    const ranges = new Map<string, [number, number, string]>();
    for (const node of hovers) {
      if (node.start === undefined || node.length === undefined) continue;
      if (inImport(node.start)) continue;
      const normalized = normalizeHoverText(node);
      if (normalized === null) continue;
      const text = enrichHover(
        typeof node.target === "string" ? node.target : "",
        snippet.synth,
        node.start,
        node.start + node.length,
        normalized,
      );
      const start = node.start;
      const end = start + node.length;
      const key = `${start}:${end}`;
      const prior = ranges.get(key);
      const target = typeof node.target === "string" ? node.target : "";
      const isSig = (t: string): boolean =>
        t.startsWith(`${target}(`) || t.startsWith(`${target}<`);
      if (
        prior === undefined ||
        (isSig(text) && !isSig(prior[2])) ||
        (isSig(text) === isSig(prior[2]) && text.length < prior[2].length)
      ) {
        ranges.set(key, [start, end, text]);
      }
    }
    const mapped: [number, number, number][] = [];
    for (const [start, end, text] of ranges.values()) {
      const segment = snippet.segments.find(
        (s) => start >= s.synthStart && end <= s.synthStart + s.length,
      );
      if (segment === undefined) continue;
      mapped.push([
        segment.displayStart + (start - segment.synthStart),
        segment.displayStart + (end - segment.synthStart),
        intern(text),
      ]);
    }
    mapped.sort((a, b) => a[0] - b[0]);
    if (mapped.length > 0) byHash[hash] = mapped;
    if ((h + 1) % 100 === 0) {
      console.error(`hover: ${h + 1}/${hashes.length} files, ${requests} nodes, ${((Date.now() - t0) / 1000).toFixed(0)}s`);
    }
  }

  const json = `${JSON.stringify({ texts, byHash })}\n`;
  const rangeCount = Object.values(byHash).reduce((n, rs) => n + rs.length, 0);
  if (checkOnly) {
    const current = existsSync(OUT) ? readFileSync(OUT, "utf8") : "";
    if (current !== json) {
      console.error(`hover map stale: ${Object.keys(byHash).length} snippets, ${rangeCount} ranges, ${texts.length} texts`);
      process.exit(1);
    }
    console.log(`hover map current: ${Object.keys(byHash).length} snippets, ${rangeCount} ranges`);
    return;
  }
  writeFileSync(CACHE_PATH, `${JSON.stringify(cache)}\n`);
  writeFileSync(OUT, json);
  console.log(
    `hover map: ${snippets.size} snippets enumerated, ${Object.keys(byHash).length} with hovers, ${rangeCount} ranges, ${texts.length} texts, ${(json.length / 1024).toFixed(0)} KiB, ${requests} twoslash nodes (${cacheHits} cache hits), ${((Date.now() - t0) / 1000).toFixed(1)}s`,
  );
}

await main();
