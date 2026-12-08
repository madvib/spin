import assert, { deepStrictEqual } from "node:assert/strict";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "bun:test";
import { loadLibraryMapping, resolveBrandIcons } from "./brand-icons.ts";
import type { BrandIconMap } from "@spinjs/server/project";

const STARTER: BrandIconMap = {
  library: "tabler",
  style: "outline",
  icons: { close: "x", menu: "menu-2" },
};

const MAPPING = {
  set: "tabler",
  styles: ["outline", "filled"],
  tables: {
    outline: { close: "x", menu: "menu-2" },
    filled: { close: "circle-x-filled" },
  },
};

test("brand icons resolve names through mappings to installed glyphs", async () => {
  const root = await mkdtemp(join(tmpdir(), "spin-brand-icons-"));
  try {
    await mkdir(join(root, "spin", "acme"), { recursive: true });
    await writeFile(
      join(root, "spin", "acme", "icons.json"),
      JSON.stringify({ $extends: "minimal", icons: { menu: "tabler:dots" } }),
    );
    const out = await resolveBrandIcons({
      root,
      brands: ["acme"],
      starter: STARTER,
      mappings: { tabler: MAPPING },
      sizes: ["sm", "md"],
    });
    deepStrictEqual([...out.resolver.names].sort(), ["close", "menu"]);
    const glyph = out.resolver.glyphFor("close", "outline");
    assert.ok("svg" in glyph, `close resolves: ${JSON.stringify(glyph)}`);
    deepStrictEqual(out.resolver.stylesFor("close"), ["outline", "filled"]);
    deepStrictEqual(out.resolver.stylesFor("menu"), ["outline"]);
    assert.ok(out.dts.includes('"close" | "menu"'), "union names the set");
    assert.ok(out.dts.includes("spin/icons"), "editors get a module");
    assert.ok(out.js.includes("baseIcon"), "runtime delegates");
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("library mappings load from shipped files", async () => {
  const mapping = await loadLibraryMapping(
    new URL("../../icons/tabler.json", import.meta.url).pathname,
  );
  deepStrictEqual(mapping.set, "tabler");
  assert.ok(mapping.tables["outline"]?.["close"] === "x");
});
