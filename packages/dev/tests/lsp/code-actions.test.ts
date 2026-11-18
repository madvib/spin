/**
 * The quick fix for a class in a style bag, over the LSP boundary.
 *
 * The finding is in a bag, not a `class` attribute: its edit has to travel
 * from the lint engine through the code action into the editor's own line
 * and character coordinates, and applying it has to leave the bag's other
 * classes alone.
 */

import { test } from "bun:test";
import { deepStrictEqual } from "node:assert/strict";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { actionsFor } from "../../src/lsp/features.ts";
import shippedLanguage from "../../../theme/src/languages/editorial.json" with {
  type: "json",
};

const UNKNOWN = "zzz-parity-missing";
const TEXT = `<button {...s.Trigger({ base: "${UNKNOWN} gap-2" })}>Go</button>\n`;

test("a class in a style bag offers a quick fix that removes it", async () => {
  const root = await mkdtemp(join(tmpdir(), "spin-bag-action-"));
  try {
    await mkdir(`${root}/spin/spin`, { recursive: true });
    await writeFile(`${root}/spin/spin/tokens.json`, JSON.stringify(shippedLanguage));
    await mkdir(`${root}/src`);
    const path = `${root}/src/page.spin`;
    await writeFile(path, TEXT);
    const uri = `file://${path}`;
    const actions = await actionsFor(
      uri,
      { version: 1, languageId: "spin", text: TEXT },
      { start: { line: 0, character: 0 }, end: { line: 3, character: 0 } },
    );
    deepStrictEqual(actions.length, 1);
    const action = actions[0]!;
    deepStrictEqual(action.kind, "quickfix");
    const edits = action.edit.changes[uri] ?? [];
    deepStrictEqual(edits.length, 1);
    const edit = edits[0]!;
    deepStrictEqual(edit.newText, "");

    const line = TEXT.split("\n")[edit.range.start.line]!;
    const at = line.indexOf(UNKNOWN);
    deepStrictEqual(
      [edit.range.start.character, edit.range.end.character],
      [at, at + UNKNOWN.length + 1],
    );
    deepStrictEqual(
      line.slice(edit.range.start.character, edit.range.end.character),
      `${UNKNOWN} `,
    );
    const applied = line.slice(0, edit.range.start.character) +
      edit.newText +
      line.slice(edit.range.end.character);
    deepStrictEqual(applied, '<button {...s.Trigger({ base: "gap-2" })}>Go</button>');
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
