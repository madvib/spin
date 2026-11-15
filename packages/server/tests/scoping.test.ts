import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "bun:test";
import assert, { deepStrictEqual } from "node:assert/strict";
import {
  configIn,
  foreignFiles,
  isSpinScopedPath,
  readProjectShortcutsFile,
} from "../src/project/index.ts";

test("isSpinScopedPath evaluates exclude over include and flat braces", () => {
  const cfg = {
    include: ["src/**/*.{ts,tsx}"],
    exclude: ["src/legacy/**"],
  };
  deepStrictEqual(isSpinScopedPath("src/App.tsx", cfg), true);
  deepStrictEqual(isSpinScopedPath("src/ui/Button.ts", cfg), true);
  deepStrictEqual(isSpinScopedPath("src/legacy/MantineWidget.tsx", cfg), false);
  deepStrictEqual(isSpinScopedPath("src/legacy/deep/Card.tsx", cfg), false);
  deepStrictEqual(isSpinScopedPath("other/file.tsx", cfg), false);
  deepStrictEqual(isSpinScopedPath("src/App.tsx", { exclude: ["src/legacy/**"] }), true);
  deepStrictEqual(isSpinScopedPath("src/legacy/MantineWidget.tsx", { exclude: ["src/legacy/**"] }), false);
});

test("configIn parses include, exclude, and primitivesDir from spin/config.json", async () => {
  const root = await mkdtemp(join(tmpdir(), "spin-cfg-"));
  try {
    await mkdir(join(root, "spin"), { recursive: true });
    await writeFile(
      join(root, "spin/config.json"),
      JSON.stringify({
        brand: "acme",
        componentsDir: "spin/components",
        primitivesDir: "spin/primitives",
        include: ["src/**"],
        exclude: ["src/legacy/**"],
      }),
    );
    deepStrictEqual(configIn(root), {
      brand: "acme",
      componentsDir: "spin/components",
      primitivesDir: "spin/primitives",
      include: ["src/**"],
      exclude: ["src/legacy/**"],
    });
  } finally {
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
