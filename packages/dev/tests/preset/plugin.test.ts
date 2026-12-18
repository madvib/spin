import { test } from "bun:test";
/**
 * The specifier table — the bridge between the packages' Deno import-map
 * world and rolldown's bare-specifier world. Its contract:
 *
 * - geometry: entries point INTO the packages' source, computed from the
 *   plugin's own location;
 * - order: longest match first, so a prefix entry cannot swallow the
 *   special-case ids that ride ahead of it;
 * - shape: an entry is a find/replacement pair — a prefix capture returns
 *   the matcher's tail, not a hardcoded file;
 * - life: an entry exists only while its target exists. A package consumed
 *   from npm has no source tree for the table to point at, and the natural
 *   resolution takes over.
 */
import assert from "node:assert/strict";
import { stat } from "node:fs/promises";
import { spinAliases } from "../../src/plugin/workspace-aliases.ts";

test("the specifier table resolves spin packages to source that exists", async () => {
  const entries = await spinAliases();
  assert(entries.length > 0);

  for (const entry of entries) {
    const isPrefix = entry.replacement.includes("$1") &&
      entry.replacement.includes("/");
    if (isPrefix) {
      // A prefix entry: resolve a known subpath through it and prove the
      // capture lands on a real file.
      const probe = entry.replacement.replace("$1", "index.ts");
      const info = await stat(probe).catch(() => null);
      if (info?.isFile()) continue;
      // The spin catch-all fans out to area dirs, not a root index: probe
      // one area each consumer actually spells.
      const area = entry.replacement.replace("$1", "plugin/plugin.ts");
      const areaInfo = await stat(area);
      assert(areaInfo.isFile(), `${entry.replacement} resolves no known subpath`);
    } else {
      // An exact entry: the replacement is a file that is really there.
      const info = await stat(entry.replacement);
      assert(info.isFile, `${entry.replacement} should exist`);
    }
  }
});

test("prefix entries own subpaths and return the matcher's tail", async () => {
  const entries = await spinAliases();
  const prefixes = entries.filter(
    (entry) => entry.find instanceof RegExp && entry.replacement.includes("$1"),
  );
  assert(prefixes.length > 0, "at least one prefix entry exists");
  const spinPrefix = prefixes.find((entry) =>
    (entry.find as RegExp).test("@spinjs/dev/api/client")
  )!;
  assert(
    (spinPrefix.find as RegExp).test("@spinjs/dev/api/client"),
    "the dev prefix matches subpaths",
  );
  const themePrefix = prefixes.find((entry) =>
    (entry.find as RegExp).test("@spinjs/theme/base")
  )!;
  assert(themePrefix, "the legacy theme prefix still matches subpaths");
  // The replacement carries the capture through: `@spinjs/dev/a/b` is
  // rewritable, its tail reaching the package source.
  assert(
    spinPrefix.replacement.includes("$1"),
    "a prefix entry replays the matcher's tail, not a file",
  );
});

test("specific subpaths ride before the prefix; no bare root entry", async () => {
  const entries = await spinAliases();
  const indexOf = (
    predicate: (value: typeof entries[number]) => boolean,
  ): number => entries.findIndex(predicate);
  const designSystem = indexOf((entry) => entry.find === "@spinjs/dev/design-system");
  const spinPrefix = indexOf(
    (entry) =>
      entry.find instanceof RegExp &&
      (entry.find as RegExp).test("@spinjs/dev/api/client"),
  );
  const exact = indexOf((entry) => entry.find === "@spinjs/dev");
  assert(spinPrefix > -1);
  assert(designSystem > -1 && designSystem < spinPrefix);
  assert.strictEqual(exact, -1, "the bare @spinjs/dev specifier has no alias entry");
});

test("no npm: specifiers survive the cutover", async () => {
  // The cutover stripped every `npm:` prefix at the source, so the alias
  // table carries no strip rule: bare specifiers resolve natively.
  const entries = await spinAliases();
  const strip = entries.find(
    (entry) => entry.find instanceof RegExp && entry.replacement === "$1",
  );
  assert(!strip, "the npm: strip is gone with the last npm: import");
});

test("exports-map subpaths resolve ahead of their prefix", async () => {
  const entries = await spinAliases();
  const indexOf = (
    predicate: (value: typeof entries[number]) => boolean,
  ): number => entries.findIndex(predicate);
  const resolve = indexOf((entry) => entry.find === "@spinjs/theme/resolve");
  const themePrefix = indexOf(
    (entry) =>
      entry.find instanceof RegExp &&
      (entry.find as RegExp).test("@spinjs/theme/resolve"),
  );
  assert(resolve > -1, "the resolve subpath has an exact entry");
  assert(themePrefix > -1, "the theme prefix still exists");
  assert(resolve < themePrefix, "exact entry precedes the prefix");
  assert(
    (entries[resolve] as { replacement: string }).replacement.endsWith("pipeline/resolve.ts"),
    "resolve maps to the pipeline module, not src/resolve",
  );
});

test("primitives subpaths resolve ahead of the primitives prefix", async () => {
  const entries = await spinAliases();
  const indexOf = (
    predicate: (value: typeof entries[number]) => boolean,
  ): number => entries.findIndex(predicate);
  const prefix = indexOf((entry) => entry.find === "@spinjs/primitives");
  assert(prefix > -1, "the primitives prefix still exists");
  for (const [subpath, file] of [
    ["@spinjs/primitives/fixtures", "fixtures/index.ts"],
    ["@spinjs/primitives/definitions", "definitions.ts"],
    ["@spinjs/primitives/catalog", "catalog.ts"],
  ]) {
    const exact = indexOf((entry) => entry.find === subpath);
    assert(exact > -1, `${subpath} has an exact entry`);
    assert(exact < prefix, `${subpath} precedes the prefix`);
    assert(
      (entries[exact] as { replacement: string }).replacement.endsWith(file),
      `${subpath} maps to ${file}`,
    );
  }
});
