import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "bun:test";
import { deepStrictEqual, ok } from "node:assert/strict";
import { editorialLanguage } from "@spinjs/theme";
import { createState, handleMessage } from "../../src/lsp/server.ts";

async function project(): Promise<string> {
  const root = await mkdtemp(join(tmpdir(), "spin-lsp-zone-"));
  await mkdir(join(root, "spin/brand"), { recursive: true });
  await mkdir(join(root, "spin/components"), { recursive: true });
  await mkdir(join(root, "src"), { recursive: true });
  await writeFile(join(root, "spin/brand/tokens.json"), JSON.stringify(editorialLanguage));
  await writeFile(
    join(root, "spin.ts"),
    `export default ${JSON.stringify({
      themes: { brand: editorialLanguage },
      utilities: ["layout", "spacing"],
    })};\n`,
  );
  return root;
}

async function diagnosticsForText(root: string, file: string, text: string) {
  const state = createState(root);
  const uri = `file://${file}`;
  const out = await handleMessage(state, {
    jsonrpc: "2.0",
    method: "textDocument/didOpen",
    params: { textDocument: { uri, languageId: "typescriptreact", version: 1, text } },
  });
  const params = out[0] as {
    params?: {
      diagnostics?: Array<{
        code: string;
        message: string;
        range: { start: { line: number; character: number } };
      }>;
    };
  };
  return params.params?.diagnostics ?? [];
}

test("LSP reports the same host ui() zone diagnostic as the compiler; components pass", async () => {
  const root = await project();
  try {
    const host = join(root, "src/Page.tsx");
    const text = [
      'import { ui } from "@spinjs/spinnaret";',
      'export const Page = () => ui({ display: "flex", color: "red" });',
      "",
    ].join("\n");
    await writeFile(host, text);
    const diagnostics = await diagnosticsForText(root, host, text);
    deepStrictEqual(diagnostics.map((diagnostic) => diagnostic.code), ["spin/closed-vocabulary"]);
    ok(diagnostics[0]?.message.includes('ui() property "color"'), diagnostics[0]?.message);
    ok(diagnostics[0]?.message.includes("skin tier"), diagnostics[0]?.message);
    deepStrictEqual(diagnostics[0]?.range.start.line, 1);
    deepStrictEqual(
      diagnostics[0]?.range.start.character,
      text.split("\n")[1]!.indexOf("color:"),
    );

    const component = join(root, "spin/components/panel.ts");
    const componentText = [
      'import { ui } from "@spinjs/spinnaret";',
      'export const Panel = () => ui({ color: "red", textStyle: "body" });',
      "",
    ].join("\n");
    await writeFile(component, componentText);
    const componentDiagnostics = await diagnosticsForText(root, component, componentText);
    deepStrictEqual(componentDiagnostics, []);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
