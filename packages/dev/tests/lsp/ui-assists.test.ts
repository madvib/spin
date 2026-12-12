/**
 * Completion and hover inside typed style calls.
 *
 * The class-attribute assists answer the legacy spelling; these answer the
 * migrated one. `ui()` completes style props with their family, a primitive
 * call completes its variant axes with their values, and a pattern call
 * completes its props — ranked by use in the file, capped at 200, the same
 * contract as the class list. A `ui()` pair hovers through the compiler's
 * own emitter, so the hover shows what the build emits; a misspelled key
 * names its neighbor.
 */

import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "bun:test";
import assert, { deepStrictEqual } from "node:assert/strict";
import { editorialLanguage } from "@spinjs/theme";
import {
  braceDepth,
  callObjectAt,
  completionsAt,
  hoverAt,
  pairAtCursor,
} from "../../src/lsp/features.ts";

/** A project with a theme, holding one document with typed calls. */
async function project(
  text: string,
): Promise<{ root: string; uri: string; text: string }> {
  const root = await mkdtemp(join(tmpdir(), "spin-lsp-ui-"));
  await mkdir(`${root}/spin/spin`, { recursive: true });
  await writeFile(`${root}/spin/spin/tokens.json`, JSON.stringify(editorialLanguage));
  await mkdir(`${root}/src`);
  await writeFile(`${root}/src/app.tsx`, text);
  return { root, uri: `file://${root}/src/app.tsx`, text };
}

/** The cursor offset of a marker inside its line. */
function at(text: string, marker: string): { line: number; character: number } {
  const lines = text.split("\n");
  const line = lines.findIndex((row) => row.includes(marker));
  assert(line >= 0, `marker ${marker} in text`);
  return { line, character: (lines[line] as string).indexOf(marker) + 1 };
}

test("ui() completes style props with their family", async () => {
  const text = `export const a = ui({ back });\n`;
  const { root, uri } = await project(text);
  try {
    const { line, character } = at(text, "back");
    const completions = completionsAt(uri, text, line, character + 3);
    const labels = completions.map((c) => c.label);
    assert.ok(labels.includes("backgroundColor"), "backgroundColor completes");
    assert.ok(
      labels.every((label) => label.startsWith("back")),
      "every candidate matches the prefix",
    );
    deepStrictEqual(
      completions.find((c) => c.label === "backgroundColor")?.detail,
      "color",
    );
  } finally {
    await rm(root, { recursive: true });
  }
});

test("ui() completion ranks the file's own props first", async () => {
  const text = `export const a = ui({ padding: 1 });\nexport const b = ui({  });\n`;
  const { root, uri } = await project(text);
  try {
    const lines = text.split("\n");
    const row = lines[1] as string;
    const completions = completionsAt(uri, text, 1, row.indexOf("{") + 2);
    assert.ok(completions.length > 1, "candidates offered");
    deepStrictEqual(completions[0]?.label, "padding");
  } finally {
    await rm(root, { recursive: true });
  }
});

test("a primitive call completes its variant axes with values", async () => {
  const text = `export const a = button({ t });\n`;
  const { root, uri } = await project(text);
  try {
    const { line, character } = at(text, "t });");
    const completions = completionsAt(uri, text, line, character);
    const tone = completions.find((c) => c.label === "tone");
    assert.ok(tone !== undefined, "tone completes");
    assert.ok(tone.detail?.includes("bare"), "values ride the detail");
  } finally {
    await rm(root, { recursive: true });
  }
});

test("a pattern call completes its props", async () => {
  const text = `export const a = Stack({ g });\n`;
  const { root, uri } = await project(text);
  try {
    const { line, character } = at(text, "g });");
    const completions = completionsAt(uri, text, line, character);
    assert.ok(
      completions.some((c) => c.label === "gap"),
      "gap completes",
    );
  } finally {
    await rm(root, { recursive: true });
  }
});

test("value positions and unknown callees complete nothing typed", async () => {
  const text = `export const a = ui({ color: tokens. });\nexport const b = frobnicate({ x });\n`;
  const { root, uri } = await project(text);
  try {
    const valuePos = at(text, "tokens.");
    deepStrictEqual(
      completionsAt(uri, text, valuePos.line, valuePos.character + 6),
      [],
    );
    const unknownPos = at(text, "x });");
    deepStrictEqual(
      completionsAt(uri, text, unknownPos.line, unknownPos.character),
      [],
    );
  } finally {
    await rm(root, { recursive: true });
  }
});

test("a ui() pair hovers the CSS it emits", async () => {
  const text = `export const a = ui({ backgroundColor: tokens.color.primary });\n`;
  const { root, uri } = await project(text);
  try {
    const { line, character } = at(text, "backgroundColor");
    const hover = hoverAt(uri, text, line, character + 2)?.contents.value;
    assert.ok(hover !== undefined, "hover answers");
    assert.ok(
      hover.includes("background-color:var(--color-primary);"),
      `hover shows the emission: ${hover}`,
    );
  } finally {
    await rm(root, { recursive: true });
  }
});

test("a misspelled key names its neighbor", async () => {
  const text = `export const a = ui({ backgroudColor: "red" });\n`;
  const { root, uri } = await project(text);
  try {
    const { line, character } = at(text, "backgroudColor");
    const hover = hoverAt(uri, text, line, character + 2)?.contents.value;
    assert.ok(hover !== undefined, "hover answers");
    assert.ok(
      hover.includes("Did you mean `backgroundColor`?"),
      `hover suggests: ${hover}`,
    );
  } finally {
    await rm(root, { recursive: true });
  }
});

test("a nested pair abstains", async () => {
  const text = `export const a = ui({ states: { hover: { color: "red" } } });\n`;
  const { root, uri } = await project(text);
  try {
    const { line, character } = at(text, "color:");
    deepStrictEqual(hoverAt(uri, text, line, character + 2), undefined);
  } finally {
    await rm(root, { recursive: true });
  }
});

test("call detection ignores closed objects and braces in strings", () => {
  deepStrictEqual(
    callObjectAt(`const a = ui({ color: "red" }); const b = 1;`, 40)?.callee,
    undefined,
  );
  const open = callObjectAt(`const a = ui({ content: "{" });`, 24);
  assert.ok(open !== undefined && open.callee === "ui");
  deepStrictEqual(braceDepth(`{ "}" }`), 0);
  deepStrictEqual(
    pairAtCursor(`const a = ui({ color: "red", padding: 1 });`, 14, 20)?.key,
    "color",
  );
  deepStrictEqual(
    pairAtCursor(`const a = ui({ color: "red", padding: 1 });`, 14, 32)?.key,
    "padding",
  );
});
