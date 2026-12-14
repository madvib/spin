import assert, { deepStrictEqual } from "node:assert/strict";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "bun:test";
import { parseLibraryMapping, resolveBrandIcons } from "./brand-icons.ts";
import { TABLER_ICONS } from "./icon-maps.ts";
import type { BrandIconMap } from "@spinjs/server/project";

const STARTER: BrandIconMap = {
  library: "tabler",
  style: "outline",
  icons: { close: "x", menu: "menu-2" },
};

const MAPPING = {
  set: "tabler",
  styles: ["outline", "filled"],
  suffixes: { outline: "", filled: "-filled" },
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
      themesDir: join(root, "spin"),
      brands: ["acme"],
      starter: STARTER,
      mappings: { tabler: MAPPING },
      sizes: ["sm", "md"],
      specifierPrefixes: ["acme-ui"],
    });
    deepStrictEqual([...out.resolver.names].sort(), ["close", "menu"]);
    const glyph = out.resolver.glyphFor("close", "outline");
    assert.ok("svg" in glyph, `close resolves: ${JSON.stringify(glyph)}`);
    deepStrictEqual(out.resolver.stylesFor("close"), ["outline", "filled"]);
    deepStrictEqual(out.resolver.stylesFor("menu"), ["outline", "filled"]);
    assert.ok(out.dts.includes('"close" | "menu"'), "union names the set");
    assert.ok(out.dts.includes("acme-ui/icons"), "editors get a module");
    assert.ok(out.js.includes("baseIcon"), "runtime delegates");
    assert.ok(
      out.js.includes(`style: ${JSON.stringify(out.resolver.defaultStyle)}`),
      "generated module injects the brand default style the compiler emits",
    );
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("library mappings parse the shipped table", () => {
  const mapping = parseLibraryMapping(TABLER_ICONS);
  deepStrictEqual(mapping.set, "tabler");
  assert.ok(mapping.suffixes["filled"] === "-filled");
});
