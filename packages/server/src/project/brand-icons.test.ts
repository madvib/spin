import assert, { deepStrictEqual } from "node:assert/strict";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "bun:test";
import { loadBrandMap, mergeBrandIconMaps, type BrandIconMap } from "./brand-icons.ts";

const STARTER: BrandIconMap = {
  library: "tabler",
  style: "outline",
  icons: { close: "x", menu: "menu-2" },
};

test("a brand map merges over its chain with later keys winning", async () => {
  const root = await mkdtemp(join(tmpdir(), "spin-brand-icons-"));
  try {
    await mkdir(join(root, "spin", "acme"), { recursive: true });
    await writeFile(
      join(root, "spin", "acme", "icons.json"),
      JSON.stringify({ $extends: "minimal", icons: { close: "tabler:circle-x" } }),
    );
    const map = await loadBrandMap(join(root, "spin"), "acme", STARTER);
    deepStrictEqual(map.library, "tabler");
    deepStrictEqual(map.icons["close"], "tabler:circle-x");
    deepStrictEqual(map.icons["menu"], "menu-2");
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("a local brand named minimal can extend the starter with its own icons", async () => {
  const root = await mkdtemp(join(tmpdir(), "spin-brand-icons-"));
  try {
    await mkdir(join(root, "minimal"));
    await writeFile(
      join(root, "minimal", "icons.json"),
      JSON.stringify({ $extends: "minimal", icons: { monitor: "lucide:monitor" } }),
    );
    const map = await loadBrandMap(root, "minimal", STARTER);
    deepStrictEqual(map.icons, { ...STARTER.icons, monitor: "lucide:monitor" });
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("a malformed map falls back at the top and fails in a chain", async () => {
  const root = await mkdtemp(join(tmpdir(), "spin-brand-icons-"));
  try {
    await mkdir(join(root, "spin", "bad"), { recursive: true });
    await writeFile(join(root, "spin", "bad", "icons.json"), "null");
    const map = await loadBrandMap(join(root, "spin"), "bad", STARTER);
    deepStrictEqual(map.icons, STARTER.icons);
    await mkdir(join(root, "spin", "child"), { recursive: true });
    await writeFile(
      join(root, "spin", "child", "icons.json"),
      JSON.stringify({ $extends: "bad", icons: {} }),
    );
    await assert.rejects(loadBrandMap(join(root, "spin"), "child", STARTER), /icons\.json is invalid/);
    deepStrictEqual(
      mergeBrandIconMaps([[] as unknown as Record<string, unknown>, { icons: ["x"] }], STARTER).icons,
      STARTER.icons,
    );
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("a brand without a map is the starter; a broken chain fails aloud", async () => {
  const root = await mkdtemp(join(tmpdir(), "spin-brand-icons-"));
  try {
    const map = await loadBrandMap(join(root, "spin"), "ghost", STARTER);
    deepStrictEqual(map.icons, STARTER.icons);
    await mkdir(join(root, "spin", "haunted"), { recursive: true });
    await writeFile(
      join(root, "spin", "haunted", "icons.json"),
      JSON.stringify({ $extends: "ghost", icons: {} }),
    );
    await assert.rejects(loadBrandMap(join(root, "spin"), "haunted", STARTER), /has no icons\.json at .*spin\/ghost\/icons\.json/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
