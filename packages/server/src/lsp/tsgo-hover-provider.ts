import { spawn, type ChildProcess } from "node:child_process";
import { createHash } from "node:crypto";
import { extname } from "node:path";
import { pathToFileURL } from "node:url";
import { findIdentifiers } from "./identifiers.ts";
import { normalizeHoverValue } from "./hover-text.ts";
import { mapThroughSegments, wrapFragment } from "./fragment.ts";
import type { HoverProvider, HoverRange } from "./hover-types.ts";

interface LspRange {
  readonly start: { readonly line: number; readonly character: number };
  readonly end: { readonly line: number; readonly character: number };
}

const REQUEST_TIMEOUT_MS = 15000;

function lineStartsOf(text: string): number[] {
  const starts = [0];
  for (let i = 0; i < text.length; i += 1) {
    if (text[i] === "\n") starts.push(i + 1);
  }
  return starts;
}

function positionAt(
  starts: readonly number[],
  offset: number,
): { line: number; character: number } {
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

function hoverValueText(contents: unknown): string | null {
  if (typeof contents === "string") return contents;
  if (Array.isArray(contents)) {
    return contents
      .map((c) => (typeof c === "string" ? c : ((c as { value?: string })?.value ?? "")))
      .join("\n\n");
  }
  if (contents !== null && typeof contents === "object") {
    const v = (contents as { value?: unknown }).value;
    return typeof v === "string" ? v : null;
  }
  return null;
}

/**
 * Hover over one project's files via its own tsgo language server
 * (`tsc --lsp --stdio`). The process is per-provider; files are (re)opened
 * when their text changes. Every failure degrades to no ranges.
 */
export class TsgoHoverProvider implements HoverProvider {
  readonly #root: string;
  readonly #exe: string;
  #proc: ChildProcess | null = null;
  #start: Promise<boolean> | null = null;
  #buffer = Buffer.alloc(0);
  #pending = new Map<number, (msg: { result?: unknown }) => void>();
  #nextId = 1;
  #opened = new Map<string, string>();

  constructor(root: string, exe: string) {
    this.#root = root;
    this.#exe = exe;
  }

  async rangesFor(file: string, text: string): Promise<readonly HoverRange[]> {
    try {
      return await this.#ranges(file, text);
    } catch {
      return [];
    }
  }

  dispose(): void {
    this.#proc?.kill();
    this.#proc = null;
    this.#start = null;
    this.#opened.clear();
    this.#pending.clear();
  }

  async #ranges(file: string, text: string): Promise<HoverRange[]> {
    const wrapped = await wrapFragment(text);
    const synth = wrapped?.synth ?? text;
    const identifiers = findIdentifiers(synth, file);
    if (identifiers.length === 0) return [];
    if (!(await this.#ensureStarted())) return [];
    const uri = pathToFileURL(file).href;
    this.#open(uri, synth);
    const starts = lineStartsOf(synth);
    const bySpan = new Map<string, HoverRange>();
    for (const ident of identifiers) {
      const response = await this.#request("textDocument/hover", {
        textDocument: { uri },
        position: positionAt(starts, ident.start),
      });
      const result = response.result as
        | { contents?: unknown; range?: LspRange }
        | undefined;
      const value = hoverValueText(result?.contents);
      if (value === null) continue;
      const hoverText = normalizeHoverValue(value);
      if (hoverText === null) continue;
      const start = result?.range !== undefined ? offsetAt(starts, result.range.start) : ident.start;
      const end = result?.range !== undefined ? offsetAt(starts, result.range.end) : ident.end;
      const mapped =
        wrapped !== null ? mapThroughSegments(wrapped.segments, start, end) : ([start, end] as const);
      if (mapped === null) continue;
      const target = synth.slice(ident.start, ident.end);
      const range: HoverRange = { start: mapped[0], end: mapped[1], text: hoverText };
      const key = `${mapped[0]}:${mapped[1]}`;
      const prior = bySpan.get(key);
      const isSig = (t: string): boolean =>
        t.startsWith(`${target}(`) || t.startsWith(`${target}<`);
      if (
        prior === undefined ||
        (isSig(hoverText) && !isSig(prior.text)) ||
        (isSig(hoverText) === isSig(prior.text) && hoverText.length < prior.text.length)
      ) {
        bySpan.set(key, range);
      }
    }
    return [...bySpan.values()].sort((a, b) => a.start - b.start);
  }

  #ensureStarted(): Promise<boolean> {
    if (this.#start !== null) return this.#start;
    this.#start = this.#startServer().catch(() => {
      this.#proc?.kill();
      this.#proc = null;
      return false;
    });
    return this.#start;
  }

  async #startServer(): Promise<boolean> {
    const proc = spawn(this.#exe, ["--lsp", "--stdio"], {
      cwd: this.#root,
      stdio: ["pipe", "pipe", "ignore"],
    });
    this.#proc = proc;
    proc.stdout?.on("data", (data: Buffer) => this.#drain(data));
    const init = await this.#request(
      "initialize",
      {
        processId: null,
        rootUri: pathToFileURL(this.#root).href,
        capabilities: {
          window: { workDoneProgress: true },
          textDocument: { hover: { contentFormat: ["markdown", "plaintext"] } },
        },
      },
      30000,
    );
    if (init.result === undefined) return false;
    this.#notify("initialized", {});
    return true;
  }

  #open(uri: string, text: string): void {
    const hash = createHash("sha256").update(text).digest("hex").slice(0, 16);
    if (this.#opened.get(uri) === hash) return;
    if (this.#opened.has(uri)) {
      this.#notify("textDocument/didClose", { textDocument: { uri } });
    }
    const ext = extname(uri.split("?")[0]!);
    this.#notify("textDocument/didOpen", {
      textDocument: {
        uri,
        languageId: ext === ".tsx" || ext === ".jsx" ? "typescriptreact" : "typescript",
        version: 1,
        text,
      },
    });
    this.#opened.set(uri, hash);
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
      let msg: {
        id?: number;
        method?: string;
        params?: { items?: unknown[] };
        result?: unknown;
      };
      try {
        msg = JSON.parse(body);
      } catch {
        continue;
      }
      if (msg.id !== undefined && msg.method === undefined) {
        this.#pending.get(msg.id)?.(msg);
        this.#pending.delete(msg.id);
      } else if (msg.id !== undefined && msg.method !== undefined) {
        const result =
          msg.method === "workspace/configuration"
            ? (msg.params?.items ?? []).map(() => null)
            : null;
        this.#send({ jsonrpc: "2.0", id: msg.id, result });
      }
    }
  }

  #send(obj: unknown): void {
    const body = JSON.stringify(obj);
    this.#proc?.stdin?.write(`Content-Length: ${Buffer.byteLength(body)}\r\n\r\n${body}`);
  }

  #notify(method: string, params: unknown): void {
    this.#send({ jsonrpc: "2.0", method, params });
  }

  #request(
    method: string,
    params: unknown,
    timeoutMs = REQUEST_TIMEOUT_MS,
  ): Promise<{ result?: unknown }> {
    return Promise.race([
      new Promise<{ result?: unknown }>((resolve) => {
        const id = this.#nextId++;
        this.#pending.set(id, resolve);
        this.#send({ jsonrpc: "2.0", id, method, params });
      }),
      new Promise<{ result?: unknown }>((resolve) => setTimeout(() => resolve({}), timeoutMs)),
    ]);
  }
}
