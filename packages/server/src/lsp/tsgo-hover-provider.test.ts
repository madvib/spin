import { describe, expect, test } from "bun:test";
import { chmodSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { TsgoHoverProvider } from "./tsgo-hover-provider.ts";

const FAKE_SERVER = `#!/usr/bin/env bun
let buf = Buffer.alloc(0);
const docs = new Map();
const send = (obj) => {
  const body = JSON.stringify(obj);
  process.stdout.write("Content-Length: " + Buffer.byteLength(body) + "\\r\\n\\r\\n" + body);
};
function drain() {
  for (;;) {
    const headEnd = buf.indexOf("\\r\\n\\r\\n");
    if (headEnd < 0) return;
    const m = /Content-Length: (\\d+)/i.exec(buf.subarray(0, headEnd).toString());
    if (!m) { buf = buf.subarray(headEnd + 4); continue; }
    const len = Number(m[1]);
    if (buf.length < headEnd + 4 + len) return;
    const body = buf.subarray(headEnd + 4, headEnd + 4 + len).toString();
    buf = buf.subarray(headEnd + 4 + len);
    let msg;
    try { msg = JSON.parse(body); } catch { continue; }
    if (msg.method === "initialize") {
      send({ jsonrpc: "2.0", id: msg.id, result: { capabilities: {} } });
    } else if (msg.method === "textDocument/didOpen") {
      docs.set(msg.params.textDocument.uri, msg.params.textDocument.text);
    } else if (msg.method === "textDocument/hover") {
      const text = docs.get(msg.params.textDocument.uri) ?? "";
      const lines = text.split("\\n");
      const line = lines[msg.params.position.line] ?? "";
      const at = msg.params.position.character;
      const word = /^[A-Za-z_$][\\w$]*/.exec(line.slice(at))?.[0] ?? "";
      if (word === "button") {
        send({ jsonrpc: "2.0", id: msg.id, result: {
          contents: { kind: "markdown", value: "\`\`\`typescript\\n(alias) function button(sel?: { tone?: \\"primary\\" }): string\\n\`\`\`\\nStyle a native button." },
          range: { start: msg.params.position, end: { line: msg.params.position.line, character: at + word.length } },
        } });
      } else {
        send({ jsonrpc: "2.0", id: msg.id, result: null });
      }
    }
  }
}
process.stdin.on("data", (d) => { buf = Buffer.concat([buf, d]); drain(); });
`;

function fakeExe(): string {
  const dir = mkdtempSync(join(tmpdir(), "fake-lsp-"));
  const path = join(dir, "fake-lsp.ts");
  writeFileSync(path, FAKE_SERVER);
  chmodSync(path, 0o755);
  return path;
}

describe("TsgoHoverProvider", () => {
  test("whole-file hover returns the normalized range", async () => {
    const provider = new TsgoHoverProvider("/tmp", fakeExe());
    const text = "const a = button({});\nconst b = tokens.color.primary;";
    const ranges = await provider.rangesFor("/tmp/probe.ts", text);
    provider.dispose();
    expect(ranges).toHaveLength(1);
    expect(text.slice(ranges[0]!.start, ranges[0]!.end)).toBe("button");
    expect(ranges[0]!.text).toBe(
      "button(sel?: { tone?: \"primary\" }): string\n\nStyle a native button.",
    );
  });

  test("markup fragments map hover ranges back to displayed offsets", async () => {
    const provider = new TsgoHoverProvider("/tmp", fakeExe());
    const text = '<button class={button({ tone: "primary" })}>Save</button>';
    const ranges = await provider.rangesFor("/tmp/probe.ts", text);
    provider.dispose();
    expect(ranges.length).toBeGreaterThan(0);
    for (const range of ranges) {
      expect(text.slice(range.start, range.end)).toBe("button");
    }
    const callSite = text.indexOf("button({ tone:");
    expect(ranges.some((r) => r.start === callSite)).toBe(true);
  });

  test("dispose is idempotent and rangesFor after dispose still resolves", async () => {
    const provider = new TsgoHoverProvider("/tmp", fakeExe());
    await provider.rangesFor("/tmp/probe.ts", "const a = button({});");
    provider.dispose();
    provider.dispose();
    const ranges = await provider.rangesFor("/tmp/probe.ts", "const a = button({});");
    expect(Array.isArray(ranges)).toBe(true);
  });
});
