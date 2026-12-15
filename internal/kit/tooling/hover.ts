/**
 * Hover map generator: drives the workspace TypeScript 7 native server
 * (`tsc --lsp --stdio`) over every snippet the docs, reference, and
 * playground surfaces display, emitting per-identifier hover text keyed by
 * a hash of the displayed text. Identifier positions come from oxc.
 * Run `bun tooling/hover.ts` from internal/kit to regenerate
 * src/hover-map.json; docs builds run it too.
 */
import { spawn, type ChildProcess } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, extname, join, relative } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { parseSync } from "oxc-parser";
import { MACHINES } from "@spinjs/runtime";
import { matchBrace } from "@spinjs/runtime/runtime";
import { formatExampleHtml, hashString, rewriteExampleImports } from "../src/code.ts";

const KIT = dirname(dirname(fileURLToPath(import.meta.url)));
const ROOT = dirname(dirname(KIT));
const OUT = join(KIT, "src", "hover-map.json");
const WORK = join(ROOT, "apps/docs/.hover-work");
const SYNTH_DIR = join(WORK, "synth");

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

function sniffSpinOrTs(code: string, header = ""): void {
  const displayed = rewriteExampleImports(code.trim());
  if (displayed.includes("<script")) withSpin(displayed);
  else if (!displayed.startsWith("<")) whole(displayed);
  else if (header !== "") withHoles(displayed, header);
}

function importHeaderOf(text: string): string {
  return [...text.matchAll(/^import[\s\S]*?;\n/gm)].map((m) => m[0]).join("");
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

function tsconfigJson(): string {
  const rel = (absolute: string): string => relative(WORK, absolute).split("\\").join("/");
  const paths: Record<string, string[]> = {
    "@spinjs/primitives": [rel(`${ROOT}/packages/primitives/src/primitives/index.ts`)],
    "@spinjs/primitives/*": [rel(`${ROOT}/packages/primitives/src/*`)],
    "@spinjs/runtime": [rel(`${ROOT}/packages/runtime/src/index.ts`)],
    "@spinjs/runtime/*": [rel(`${ROOT}/packages/runtime/src/*`)],
    "@spinjs/theme/tokens": [rel(`${ROOT}/packages/theme/src/tokens.ts`)],
    "@spinjs/theme": [rel(`${ROOT}/packages/theme/src/index.ts`)],
    "@spinjs/theme/*": [rel(`${ROOT}/packages/theme/src/*`)],
    "@spinjs/spinnaret": [rel(`${ROOT}/packages/spinnaret/src/index.ts`)],
    "@spinjs/spinnaret/*": [rel(`${ROOT}/packages/spinnaret/src/*`)],
    "@spinjs/dev/*": [rel(`${ROOT}/packages/dev/src/*`)],
    "minimal-ui/tokens": [rel(`${ROOT}/apps/docs/spin/tokens.d.ts`)],
    "minimal-ui/icons": [rel(`${ROOT}/apps/docs/spin/icons.d.ts`)],
    "minimal-ui/primitives": [rel(`${ROOT}/packages/primitives/src/primitives/index.ts`)],
    "playground-ui/tokens": [rel(`${ROOT}/packages/theme/src/tokens.ts`)],
    "playground-ui/primitives": [rel(`${ROOT}/apps/docs/examples/primitives-barrel.ts`)],
    "playground-ui/icons": [rel(`${ROOT}/packages/spinnaret/src/runtime/index.ts`)],
    "@docs/*": [rel(`${ROOT}/apps/docs/src/*`)],
  };
  for (const { id } of MACHINES) {
    const candidate = `${ROOT}/packages/runtime/src/${id}/${id}.machine.ts`;
    if (existsSync(candidate)) paths[`@spinjs/runtime/${id}`] = [rel(candidate)];
  }
  return `${JSON.stringify({
    compilerOptions: {
      target: "ES2022",
      module: "ESNext",
      moduleResolution: "bundler",
      strict: true,
      skipLibCheck: true,
      noEmit: true,
      allowImportingTsExtensions: true,
      jsx: "preserve",
      types: [],
      paths,
    },
    include: ["synth/*.tsx"],
  }, null, 2)}\n`;
}

interface LspHoverResult {
  readonly contents?: unknown;
  readonly range?: {
    readonly start: { readonly line: number; readonly character: number };
    readonly end: { readonly line: number; readonly character: number };
  };
}

class LspClient {
  readonly #server: ChildProcess;
  readonly #pending = new Map<number, (msg: { result?: unknown; error?: unknown }) => void>();
  #buffer = Buffer.alloc(0);
  #nextId = 1;

  constructor(exe: string) {
    this.#server = spawn(exe, ["--lsp", "--stdio"], { cwd: WORK, stdio: ["pipe", "pipe", "ignore"] });
    this.#server.stdout?.on("data", (data: Buffer) => this.#drain(data));
  }

  #drain(data: Buffer): void {
    this.#buffer = Buffer.concat([this.#buffer, data]);
    for (;;) {
      const headEnd = this.#buffer.indexOf("\r\n\r\n");
      if (headEnd < 0) return;
      const head = this.#buffer.subarray(0, headEnd).toString();
      const match = /Content-Length: (\d+)/i.exec(head);
      if (match === null) {
        this.#buffer = this.#buffer.subarray(headEnd + 4);
        continue;
      }
      const length = Number(match[1]);
      if (this.#buffer.length < headEnd + 4 + length) return;
      const body = this.#buffer.subarray(headEnd + 4, headEnd + 4 + length).toString();
      this.#buffer = this.#buffer.subarray(headEnd + 4 + length);
      let msg: { id?: number; method?: string; params?: { items?: unknown[] }; result?: unknown };
      try {
        msg = JSON.parse(body);
      } catch {
        continue;
      }
      if (msg.id !== undefined && msg.method === undefined) {
        this.#pending.get(msg.id)?.(msg);
        this.#pending.delete(msg.id);
      } else if (msg.id !== undefined && msg.method !== undefined) {
        const result = msg.method === "workspace/configuration" ? (msg.params?.items ?? []).map(() => null) : null;
        this.#send({ jsonrpc: "2.0", id: msg.id, result });
      }
    }
  }

  #send(obj: unknown): void {
    const body = JSON.stringify(obj);
    this.#server.stdin?.write(`Content-Length: ${Buffer.byteLength(body)}\r\n\r\n${body}`);
  }

  request(method: string, params: unknown, timeoutMs = 30000): Promise<{ result?: unknown }> {
    return Promise.race([
      new Promise<{ result?: unknown }>((resolve) => {
        const id = this.#nextId++;
        this.#pending.set(id, resolve);
        this.#send({ jsonrpc: "2.0", id, method, params });
      }),
      new Promise<{ result?: unknown }>((resolve) => setTimeout(() => resolve({}), timeoutMs)),
    ]);
  }

  notify(method: string, params: unknown): void {
    this.#send({ jsonrpc: "2.0", method, params });
  }

  stop(): void {
    this.#server.kill();
  }
}

async function tsgoExe(): Promise<string> {
  const getExePath = (
    await import(pathToFileURL(join(ROOT, "node_modules/typescript/lib/getExePath.js")).href)
  ).default as () => string;
  return getExePath();
}

interface IdentifierSpan {
  readonly start: number;
  readonly end: number;
}

function identifiersOf(synth: string, filename: string): IdentifierSpan[] {
  const parsed = parseSync(filename, synth, { sourceType: "module" }) as {
    program?: unknown;
    errors?: unknown[];
  };
  const out: IdentifierSpan[] = [];
  const DECLARERS = new Set(["VariableDeclarator", "FunctionDeclaration", "FunctionExpression", "ArrowFunctionExpression"]);
  const visit = (value: unknown, parentType: string, inImport: boolean, binding: boolean, parentKey = ""): void => {
    if (Array.isArray(value)) {
      for (const item of value) visit(item, parentType, inImport, binding, parentKey);
      return;
    }
    if (value === null || typeof value !== "object") return;
    const node = value as Record<string, unknown>;
    const type = typeof node.type === "string" ? node.type : "";
    const childInImport = inImport || type === "ImportDeclaration";
    if (
      type === "Identifier" &&
      !childInImport &&
      !binding &&
      parentType !== "ImportSpecifier" &&
      parentType !== "ExportSpecifier" &&
      !(parentType === "Property" && parentKey === "key")
    ) {
      const start = node.start;
      const end = node.end;
      if (typeof start === "number" && typeof end === "number") out.push({ start, end });
    }
    for (const [key, child] of Object.entries(node)) {
      if (key === "loc") continue;
      const childBinding =
        binding ||
        (key === "id" && DECLARERS.has(type)) ||
        (key === "params" && DECLARERS.has(type));
      visit(child, type, childInImport, childBinding, key);
    }
  };
  visit(parsed.program, "", false, false);
  out.sort((a, b) => a.start - b.start);
  return out;
}

function lineStartsOf(text: string): number[] {
  const starts = [0];
  for (let i = 0; i < text.length; i += 1) {
    if (text[i] === "\n") starts.push(i + 1);
  }
  return starts;
}

function positionAt(starts: readonly number[], offset: number): { line: number; character: number } {
  let lo = 0;
  let hi = starts.length - 1;
  while (lo < hi) {
    const mid = Math.floor((lo + hi + 1) / 2);
    if (starts[mid]! <= offset) lo = mid;
    else hi = mid - 1;
  }
  return { line: lo, character: offset - starts[lo]! };
}

function offsetAt(starts: readonly number[], pos: { line: number; character: number }): number {
  return (starts[pos.line] ?? starts[starts.length - 1]!) + pos.character;
}

const SKIP_TEXTS = new Set(["any", "unknown", "TokenRef", "string", "number", "boolean", "void", "never"]);
const BARE_TYPE_NAME = /^[A-Z][A-Za-z0-9]*$/;
const MAX_TEXT = 480;

const DOM_TYPE = /^(?:HTML|SVG)[A-Za-z]*Element$|^(?:Document|Window|Element|Node|Event|DOMStringMap|NamedNodeMap|NodeList|HTMLCollection|CSSStyleDeclaration|DOMTokenList|FileList|File|Blob|URL|DOMRect)$/;

function cleanDocs(docs: string): string {
  return docs
    .replace(/\[([^\]]+)\]\((https?:[^)]+)\)/g, "$1")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 300);
}

function normalizeHover(value: string): string | null {
  const fenced = /^```\w*\n([\s\S]*?)```\n?([\s\S]*)$/.exec(value.trim());
  const paragraphs = fenced !== null ? [fenced[1]!, fenced[2] ?? ""] : value.split(/\n\n+/);
  let sig = (paragraphs[0] ?? "").replace(/\s*\n\s*/g, " ").trim();
  sig = sig.replace(/^\([^)]*\)\s*/, "");
  sig = sig.replace(/^(const|let|var|function|class|interface|type|enum|namespace)\s+/, "");
  sig = sig.replace(/^([\w$][\w$.[\]"']*): \(/, "$1(");
  if (sig === "" || sig.length > MAX_TEXT) return null;
  if (SKIP_TEXTS.has(sig) || BARE_TYPE_NAME.test(sig)) return null;
  if (/^[\w$]+: (string|number|boolean|unknown|any|void|never|object|symbol|bigint)$/.test(sig)) return null;
  if (sig.startsWith("{") || sig.startsWith("[") || /: \{\s*readonly/.test(sig)) return null;
  const colon = sig.indexOf(": ");
  if (colon > 0 && DOM_TYPE.test(sig.slice(colon + 2).trim())) return null;
  const docs = cleanDocs(paragraphs.slice(1).join("\n\n"));
  return docs === "" ? sig : `${sig}\n${docs}`;
}

function hoverTextOf(result: unknown): string | null {
  if (result === null || typeof result !== "object") return null;
  const contents = (result as LspHoverResult).contents;
  if (typeof contents === "string") return normalizeHover(contents);
  if (Array.isArray(contents)) {
    const joined = contents.map((c) => (typeof c === "string" ? c : ((c as { value?: string })?.value ?? ""))).join("\n\n");
    return normalizeHover(joined);
  }
  if (contents !== null && typeof contents === "object") {
    const v = (contents as { value?: string }).value;
    return typeof v === "string" ? normalizeHover(v) : null;
  }
  return null;
}

async function main(): Promise<void> {
  const checkOnly = process.argv.includes("--check");
  await enumerate();
  const hashes = [...snippets.keys()].sort();

  rmSync(SYNTH_DIR, { recursive: true, force: true });
  mkdirSync(SYNTH_DIR, { recursive: true });
  writeFileSync(join(WORK, "tsconfig.json"), tsconfigJson());
  const fileOf = new Map<string, string>();
  hashes.forEach((hash, index) => {
    const path = join(SYNTH_DIR, `s${index}.tsx`);
    fileOf.set(hash, path);
    writeFileSync(path, snippets.get(hash)!.synth);
  });

  const exe = await tsgoExe();
  const client = new LspClient(exe);
  const t0 = Date.now();
  const rootUri = pathToFileURL(WORK).href;
  await client.request("initialize", {
    processId: null,
    rootUri,
    capabilities: {
      window: { workDoneProgress: true },
      textDocument: { hover: { contentFormat: ["markdown", "plaintext"] } },
    },
  });
  client.notify("initialized", {});
  for (const hash of hashes) {
    const path = fileOf.get(hash)!;
    client.notify("textDocument/didOpen", {
      textDocument: {
        uri: pathToFileURL(path).href,
        languageId: "typescriptreact",
        version: 1,
        text: snippets.get(hash)!.synth,
      },
    });
  }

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
  let requests = 0;

  for (let h = 0; h < hashes.length; h += 1) {
    const hash = hashes[h]!;
    const snippet = snippets.get(hash)!;
    const path = fileOf.get(hash)!;
    const uri = pathToFileURL(path).href;
    const starts = lineStartsOf(snippet.synth);
    const identifiers = identifiersOf(snippet.synth, path);
    const ranges = new Map<string, [number, number, string]>();
    for (const ident of identifiers) {
      const position = positionAt(starts, ident.start);
      requests += 1;
      const response = await client.request("textDocument/hover", {
        textDocument: { uri },
        position,
      });
      const result = response.result as LspHoverResult | undefined;
      const text = hoverTextOf(result);
      if (text === null || result?.range === undefined) continue;
      const start = offsetAt(starts, result.range.start);
      const end = offsetAt(starts, result.range.end);
      const key = `${start}:${end}`;
      const prior = ranges.get(key);
      if (prior === undefined || text.length < prior[2].length) ranges.set(key, [start, end, text]);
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
      console.error(`hover: ${h + 1}/${hashes.length} files, ${requests} requests, ${((Date.now() - t0) / 1000).toFixed(0)}s`);
    }
  }
  client.stop();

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
    `hover map: ${snippets.size} snippets enumerated, ${Object.keys(byHash).length} with hovers, ${rangeCount} ranges, ${texts.length} texts, ${(json.length / 1024).toFixed(0)} KiB, ${requests} hover requests, ${((Date.now() - t0) / 1000).toFixed(1)}s`,
  );
}

await main();
