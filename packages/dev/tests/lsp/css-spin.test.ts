import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "bun:test";
import assert, { deepStrictEqual } from "node:assert/strict";
import { engineAnswers } from "@spinjs/preset";
import { minimalLanguage } from "@spinjs/theme";
import {
  completionsAt,
  diagnosticsFor,
  hoverAt,
  readableLanguage,
} from "../../src/lsp/features.ts";

test("readableLanguage admits css and spin documents", () => {
  deepStrictEqual(readableLanguage("css"), true);
  deepStrictEqual(readableLanguage("spin"), true);
});

test("diagnosticsFor reports sanctioned-css diagnostics on spin/primitives/*.css at exact lines and columns", async () => {
  const root = await mkdtemp(join(tmpdir(), "spin-lsp-css-"));
  try {
    await mkdir(join(root, "spin/local"), { recursive: true });
    await writeFile(join(root, "spin/local/tokens.json"), JSON.stringify(minimalLanguage));
    const answers = engineAnswers([minimalLanguage]);
    const css = [
      "button {",
      "  outline: 0 solid #ff0000;",
      "  width: var(--does-not-exist);",
      "}",
    ].join("\n");
    const diags = await diagnosticsFor(
      `file://${root}/spin/primitives/button.css`,
      { version: 1, languageId: "css", text: css },
      answers,
    );
    deepStrictEqual(
      diags.map((d) => ({
        line: d.range.start.line + 1,
        column: d.range.start.character + 1,
        code: d.code,
      })),
      [
        { line: 2, column: 3, code: "spin/sanctioned-css" },
        { line: 3, column: 3, code: "spin/sanctioned-css" },
      ],
    );
    assert.match(diags[0]!.message, /#ff0000/);
    assert.match(diags[1]!.message, /--does-not-exist/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("diagnosticsFor lints .spin <style> blocks with source-relative lines and columns", async () => {
  const root = await mkdtemp(join(tmpdir(), "spin-lsp-spin-"));
  try {
    await mkdir(join(root, "spin/local"), { recursive: true });
    await writeFile(join(root, "spin/local/tokens.json"), JSON.stringify(minimalLanguage));
    const answers = engineAnswers([minimalLanguage]);
    const spinSrc = [
      "<button>Save</button>",
      "<style>",
      "button {",
      "  padding: 12px;",
      "  width: var(--color-primary);",
      "}",
      "</style>",
    ].join("\n");
    const diags = await diagnosticsFor(
      `file://${root}/spin/components/btn.spin`,
      { version: 1, languageId: "spin", text: spinSrc },
      answers,
    );
    deepStrictEqual(diags.length, 1);
    deepStrictEqual(diags[0]!.range.start.line + 1, 4);
    deepStrictEqual(diags[0]!.range.start.character + 1, 3);
    assert.match(diags[0]!.message, /padding: 12px/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("completionsAt inside var(-- returns active theme custom properties and hoverAt describes them", async () => {
  const root = await mkdtemp(join(tmpdir(), "spin-lsp-var-"));
  try {
    await mkdir(join(root, "spin/local"), { recursive: true });
    await writeFile(join(root, "spin/local/tokens.json"), JSON.stringify(minimalLanguage));
    const answers = engineAnswers([minimalLanguage]);
    const css = "button {\n  width: var(--color-p\n}\n";
    const uri = `file://${root}/spin/primitives/button.css`;
    const items = completionsAt(uri, css, 1, "  width: var(--color-p".length, answers);
    assert(items.some((item) => item.label === "--color-primary"));

    const hoverKnown = hoverAt(
      uri,
      "button {\n  outline: 0 solid var(--color-primary);\n}\n",
      1,
      "  outline: 0 solid var(--color-pr".length,
      answers,
    );
    assert.match(hoverKnown?.contents.value ?? "", /declared by the active theme/);

    const hoverUnknown = hoverAt(
      uri,
      "button {\n  width: var(--does-not-exist);\n}\n",
      1,
      "  width: var(--does-".length,
      answers,
    );
    assert.match(hoverUnknown?.contents.value ?? "", /unknown custom property/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
