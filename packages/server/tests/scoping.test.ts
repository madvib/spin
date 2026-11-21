import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "bun:test";
import assert, { deepStrictEqual } from "node:assert/strict";
import {
  clearIntegrationCache,
  foreignFiles,
  isSpinScopedPath,
  loadSpinIntegration,
  readProjectShortcutsFile,
  splitIncludeGlobs,
} from "../src/project/index.ts";

test("isSpinScopedPath governs every path when include is omitted or empty", () => {
  deepStrictEqual(isSpinScopedPath("src/App.tsx", {}), true);
  deepStrictEqual(isSpinScopedPath("src/legacy/Old.tsx", { include: [] }), true);
});

test("isSpinScopedPath opts into positive globs and refuses paths outside them", () => {
  const cfg = { include: ["src/migrated/**"] };
  deepStrictEqual(isSpinScopedPath("src/migrated/App.tsx", cfg), true);
  deepStrictEqual(isSpinScopedPath("src/migrated/deep/Card.tsx", cfg), true);
  deepStrictEqual(isSpinScopedPath("src/legacy/Old.tsx", cfg), false);
  deepStrictEqual(isSpinScopedPath("vendor/widget.ts", cfg), false);
});

test("isSpinScopedPath honors negation globs and combined include globs", () => {
  const negations = { include: ["!src/legacy/**", "!vendor/*.{ts,tsx}"] };
  deepStrictEqual(isSpinScopedPath("src/App.tsx", negations), true);
  deepStrictEqual(isSpinScopedPath("./src/ui/Button.ts", negations), true);
  deepStrictEqual(isSpinScopedPath("src/legacy/deep/Card.tsx", negations), false);
  deepStrictEqual(isSpinScopedPath("vendor/old.tsx", negations), false);

  const combined = { include: ["src/**", "!src/legacy/**"] };
  deepStrictEqual(isSpinScopedPath("src/App.tsx", combined), true);
  deepStrictEqual(isSpinScopedPath("src/legacy/Old.tsx", combined), false);
  deepStrictEqual(isSpinScopedPath("other/file.ts", combined), false);

  deepStrictEqual(splitIncludeGlobs(["src/**", "!src/legacy/**"]), {
    positives: ["src/**"],
    negatives: ["src/legacy/**"],
  });
});

test("loadSpinIntegration reads scoping declared in spin.ts", async () => {
  const root = await mkdtemp(join(tmpdir(), "spin-cfg-"));
  try {
    await writeFile(
      join(root, "spin.ts"),
      `export default { themes: {}, include: ["src/migrated/**"], primitivesDir: "spin/primitives", componentsDir: "spin/components" };\n`,
    );
    const loaded = await loadSpinIntegration(root);
    deepStrictEqual(loaded.source, "module");
    deepStrictEqual(loaded.integration.include, ["src/migrated/**"]);
    deepStrictEqual(loaded.integration.primitivesDir, "spin/primitives");
    deepStrictEqual(loaded.integration.componentsDir, "spin/components");
  } finally {
    clearIntegrationCache(root);
    await rm(root, { recursive: true, force: true });
  }
});

test("foreignFiles permits spin/components/*.{spin,ts} and spin/primitives/*.css while flagging code in spin/", async () => {
  const root = await mkdtemp(join(tmpdir(), "spin-foreign-"));
  try {
    await mkdir(join(root, "spin/components/nested"), { recursive: true });
    await mkdir(join(root, "spin/primitives"), { recursive: true });
    await mkdir(join(root, "spin/acme"), { recursive: true });
    await writeFile(join(root, "spin/components/select.spin"), "<button>x</button>");
    await writeFile(join(root, "spin/index.ts"), "export const designSystem = () => ({ themes: {} });");
    await writeFile(join(root, "spin/components/nested/helper.ts"), "export const x = 1;");
    await writeFile(join(root, "spin/primitives/button.css"), "button { @apply p-4; }");
    await writeFile(join(root, "spin/stray.ts"), "export const y = 2;");
    await writeFile(join(root, "spin/acme/hack.tsx"), "export const z = 3;");
    deepStrictEqual(foreignFiles(join(root, "spin")), ["acme/hack.tsx", "stray.ts"]);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("readProjectShortcutsFile rejects empty or whitespace shortcuts with an explicit error", async () => {
  const root = await mkdtemp(join(tmpdir(), "spin-shortcuts-"));
  try {
    await writeFile(join(root, "shortcuts.json"), JSON.stringify({ "mantine-Button-root": "" }));
    const emptyDecl = readProjectShortcutsFile(root);
    deepStrictEqual(emptyDecl.unreadable, true);
    assert.match(emptyDecl.error ?? "", /Empty shortcut "mantine-Button-root"/);

    await writeFile(join(root, "shortcuts.json"), JSON.stringify({ "tw-flex": "   " }));
    const wsDecl = readProjectShortcutsFile(root);
    deepStrictEqual(wsDecl.unreadable, true);
    assert.match(wsDecl.error ?? "", /Empty shortcut "tw-flex"/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
