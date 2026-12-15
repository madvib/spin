/**
 * Hover map generator: one TS program (typescript 5.9.2, the last major
 * with a JS compiler API) over every snippet the docs, reference, and
 * playground surfaces display, emitting per-identifier hover text keyed by
 * a hash of the displayed text. Run `bun tooling/hover.ts` from
 * internal/kit to regenerate src/hover-map.json; docs builds run it too.
 */
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { dirname, extname, join } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import { MACHINES } from "@spinjs/runtime";
import { matchBrace } from "@spinjs/runtime/runtime";
import { formatExampleHtml, hashString, rewriteExampleImports } from "../src/code.ts";

const KIT = dirname(dirname(fileURLToPath(import.meta.url)));
const ROOT = dirname(dirname(KIT));
const OUT = join(KIT, "src", "hover-map.json");
const WORK = join(ROOT, "apps/docs/.hover-work/synth");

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
  let synth = header.endsWith("\n") ? header : `${header}\n`;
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

function sniffTs(code: string): void {
  const displayed = rewriteExampleImports(code.trim());
  if (displayed.startsWith("<")) {
    if (displayed.includes("<script")) withSpin(displayed);
    return;
  }
  whole(displayed);
}

function sniffSpinOrTs(code: string): void {
  const displayed = rewriteExampleImports(code.trim());
  if (displayed.includes("<script")) withSpin(displayed);
  else if (!displayed.startsWith("<")) whole(displayed);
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

async function enumerate(): Promise<void> {
  const contentDir = join(ROOT, "apps/docs/src/content");
  for (const name of readdirSync(contentDir).filter((n) => n.endsWith(".md"))) {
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
    const strings: string[] = [];
    await collectStrings(Object.values(mod), strings);
    for (const code of strings) sniffSpinOrTs(code);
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

  const fixtureFiles: string[] = [];
  walk(join(ROOT, "packages/primitives/src/fixtures"), /\.examples\.ts$/, fixtureFiles);
  for (const file of fixtureFiles.sort()) {
    const source = readFileSync(file, "utf8");
    const head = source.slice(0, source.indexOf("export const") === -1 ? source.length : source.indexOf("export const"));
    const imports = [...head.matchAll(/^import[\s\S]*?;\n/gm)].map((m) => m[0]).join("");
    const mod = (await import(file)) as Record<string, unknown>;
    for (const [name, value] of Object.entries(mod)) {
      if (!name.endsWith("_EXAMPLES") || !Array.isArray(value)) continue;
      for (const row of value as readonly Record<string, unknown>[]) {
        const code = typeof row.source === "string" ? row.source : typeof row.html === "string" ? row.html : "";
        if (code === "") continue;
        withHoles(rewriteExampleImports(formatExampleHtml(code)), imports);
      }
    }
  }

  const spinFiles: string[] = [];
  walk(join(ROOT, "packages/runtime/src"), /\.spin$/, spinFiles);
  for (const file of spinFiles.sort()) {
    const text = readFileSync(file, "utf8");
    sniffSpinOrTs(text);
    withSpin(rewriteExampleImports(formatExampleHtml(text.trim())));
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

function compilerPaths(): Record<string, string[]> {
  const paths: Record<string, string[]> = {
    "@spinjs/primitives": [`${ROOT}/packages/primitives/src/primitives/index.ts`],
    "@spinjs/primitives/*": [`${ROOT}/packages/primitives/src/*`],
    "@spinjs/runtime": [`${ROOT}/packages/runtime/src/index.ts`],
    "@spinjs/runtime/*": [`${ROOT}/packages/runtime/src/*`],
    "@spinjs/theme/tokens": [`${ROOT}/packages/theme/src/tokens.ts`],
    "@spinjs/theme": [`${ROOT}/packages/theme/src/index.ts`],
    "@spinjs/theme/*": [`${ROOT}/packages/theme/src/*`],
    "@spinjs/spinnaret": [`${ROOT}/packages/spinnaret/src/index.ts`],
    "@spinjs/spinnaret/*": [`${ROOT}/packages/spinnaret/src/*`],
    "@spinjs/dev/*": [`${ROOT}/packages/dev/src/*`],
    "minimal-ui/tokens": [`${ROOT}/apps/docs/spin/tokens.d.ts`],
    "minimal-ui/icons": [`${ROOT}/apps/docs/spin/icons.d.ts`],
    "minimal-ui/primitives": [`${ROOT}/packages/primitives/src/primitives/index.ts`],
    "playground-ui/tokens": [`${ROOT}/packages/theme/src/tokens.ts`],
    "playground-ui/primitives": [`${ROOT}/apps/docs/examples/primitives-barrel.ts`],
    "playground-ui/icons": [`${ROOT}/packages/spinnaret/src/runtime/index.ts`],
    "@docs/*": [`${ROOT}/apps/docs/src/*`],
  };
  for (const { id } of MACHINES) {
    const candidate = `${ROOT}/packages/runtime/src/${id}/${id}.machine.ts`;
    if (existsSync(candidate)) paths[`@spinjs/runtime/${id}`] = [candidate];
  }
  return paths;
}

const SKIP_TEXTS = new Set(["any", "unknown", "TokenRef", "string", "number", "boolean", "void", "never"]);
const BARE_TYPE_NAME = /^[A-Z][A-Za-z0-9]*$/;
const MAX_TEXT = 340;

async function main(): Promise<void> {
  const checkOnly = process.argv.includes("--check");
  await enumerate();
  const hashes = [...snippets.keys()].sort();
  const names = new Map<string, string>();
  hashes.forEach((hash, index) => {
    names.set(hash, join(WORK, `s${index}.tsx`));
  });

  const options: ts.CompilerOptions = {
    strict: true,
    skipLibCheck: true,
    noEmit: true,
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    allowImportingTsExtensions: true,
    jsx: ts.JsxEmit.Preserve,
    types: [],
    paths: compilerPaths(),
  };
  const byName = new Map<string, Snippet>();
  for (const hash of hashes) byName.set(names.get(hash)!, snippets.get(hash)!);
  const host = ts.createCompilerHost(options);
  const originalGetSourceFile = host.getSourceFile.bind(host);
  host.getSourceFile = (name, languageVersion, onError, shouldCreateNew) => {
    const snippet = byName.get(name);
    if (snippet !== undefined) return ts.createSourceFile(name, snippet.synth, languageVersion, true);
    return originalGetSourceFile(name, languageVersion, onError, shouldCreateNew);
  };
  host.fileExists = (name) => byName.has(name) || ts.sys.fileExists(name);
  host.readFile = (name) => byName.get(name)?.synth ?? ts.sys.readFile(name);

  const t0 = Date.now();
  const program = ts.createProgram([...byName.keys()], options, host);
  const checker = program.getTypeChecker();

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

  for (const hash of hashes) {
    const snippet = snippets.get(hash)!;
    const sf = program.getSourceFile(names.get(hash)!);
    if (sf === undefined) continue;
    const ranges = new Map<string, [number, number, string]>();
    const visit = (node: ts.Node): void => {
      if (ts.isIdentifier(node)) {
        const parent = node.parent;
        const inImport =
          ts.isImportSpecifier(parent) ||
          ts.isExportSpecifier(parent) ||
          (ts.isImportClause(parent) && parent.name === node);
        if (!inImport) {
          const symbol = checker.getSymbolAtLocation(node);
          if (symbol !== undefined && !symbol.name.startsWith("__")) {
            const type = checker.getTypeOfSymbolAtLocation(symbol, node);
            const calls = type.getCallSignatures();
            let text = calls.length > 0 ? `${node.text}${checker.signatureToString(calls[0]!)}` : checker.typeToString(type);
            let docs = "";
            for (const declaration of symbol.getDeclarations() ?? []) {
              const jsDocs = ts.getJSDocCommentsAndTags(declaration);
              const comment = jsDocs[0]?.comment;
              if (comment !== undefined) {
                docs = (
                  typeof comment === "string"
                    ? comment
                    : comment.map((part) => ("text" in part && typeof part.text === "string" ? part.text : "")).join("")
                ).trim();
                break;
              }
            }
            if (docs !== "") text = `${text}\n${docs}`;
            if (
              text.length <= MAX_TEXT &&
              !SKIP_TEXTS.has(text) &&
              !text.startsWith("{") &&
              !text.startsWith("[") &&
              !BARE_TYPE_NAME.test(text)
            ) {
              const start = node.getStart(sf);
              const end = node.getEnd();
              const key = `${start}:${end}`;
              const prior = ranges.get(key);
              if (prior === undefined || text.length < prior[2].length) ranges.set(key, [start, end, text]);
            }
          }
        }
      }
      node.forEachChild(visit);
    };
    visit(sf);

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
  writeFileSync(OUT, json);
  console.log(
    `hover map: ${snippets.size} snippets enumerated, ${Object.keys(byHash).length} with hovers, ${rangeCount} ranges, ${texts.length} texts, ${(json.length / 1024).toFixed(0)} KiB, program+check ${((Date.now() - t0) / 1000).toFixed(1)}s`,
  );
}

await main();
