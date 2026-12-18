import { test } from "bun:test";
/**
 * The project's saved icons, over a real directory.
 *
 * Every test writes to a temp root and reads it back: the contract is what a
 * consumer observes — a file that is there, an icon that reads as it was
 * written, a refusal that names its reason — so the tests are about the
 * disk, not about the code that reaches it.
 */

import assert, { deepStrictEqual } from "node:assert/strict";
import { mkdir, mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { listIcons, readIcon, removeIcon, writeIcon } from "@spinjs/server/project";

/** A root nothing has been written to. */
async function root(): Promise<string> {
  return await mkdtemp(join(tmpdir(), "spin-icons-"));
}

/** The markup of a glyph, as it is saved. */
const MARKUP =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M5 12h14"/></svg>';

/** Where a glyph came from. */
const SOURCE = {
  collection: "lucide",
  author: "Lucide Contributors",
  license: "ISC",
};

test("a saved icon reads back as it was written", async () => {
  const dir = await root();

  const written = await writeIcon(dir, "arrow-up", {
    markup: MARKUP,
    attribution: SOURCE,
  });
  deepStrictEqual(written.error, null);

  const read = await readIcon(dir, "arrow-up");
  deepStrictEqual(read.icon?.name, "arrow-up");
  deepStrictEqual(read.icon?.markup, MARKUP);
  deepStrictEqual(read.icon?.attribution, SOURCE);
});

test("the library names the icons the project holds", async () => {
  const dir = await root();
  await writeIcon(dir, "arrow-up", {
    markup: MARKUP,
    attribution: SOURCE,
  });
  await writeIcon(dir, "close", {
    markup: MARKUP,
    attribution: SOURCE,
  });

  const listed = await listIcons(dir);
  deepStrictEqual(listed.map((icon) => icon.name), ["arrow-up", "close"]);
});

test("a save creates the library the project did not have", async () => {
  const dir = await root();

  const written = await writeIcon(dir, "arrow-up", {
    markup: MARKUP,
    attribution: SOURCE,
  });
  deepStrictEqual(written.error, null);

  const listed = await listIcons(dir);
  deepStrictEqual(listed.map((icon) => icon.name), ["arrow-up"]);
});

test("an icon saved without a source reads with nothing said about it", async () => {
  const dir = await root();
  await writeIcon(dir, "drawn", {
    markup: MARKUP,
    attribution: { collection: null, author: null, license: null },
  });

  const read = await readIcon(dir, "drawn");
  deepStrictEqual(read.icon?.attribution, {
    collection: null,
    author: null,
    license: null,
  });
});

test("a removed icon is no longer in the library", async () => {
  const dir = await root();
  await writeIcon(dir, "arrow-up", {
    markup: MARKUP,
    attribution: SOURCE,
  });

  const removed = await removeIcon(dir, "arrow-up");
  deepStrictEqual(removed.error, null);

  deepStrictEqual(await listIcons(dir), []);
  deepStrictEqual((await readIcon(dir, "arrow-up")).icon, null);
});

test("a name that is not a file stem is refused", async () => {
  const dir = await root();

  const written = await writeIcon(dir, "arrow up!", {
    markup: MARKUP,
    attribution: SOURCE,
  });
  assert(
    written.error !== null && written.error.includes("arrow up!"),
    `the refusal names the name: ${written.error}`,
  );

  deepStrictEqual(await listIcons(dir), []);
});

test("a file that carries no markup is not an icon", async () => {
  const dir = await root();
  await mkdir(join(dir, "spin", "icons"), { recursive: true });
  await writeFile(
    join(dir, "spin", "icons", "notes.json"),
    '{"note":"not an icon"}',
    "utf8",
  );

  deepStrictEqual(await listIcons(dir), []);
  deepStrictEqual((await readIcon(dir, "notes")).icon, null);
});

test("an operation about one root leaves another root alone", async () => {
  const mine = await root();
  const yours = await root();
  await writeIcon(mine, "arrow-up", {
    markup: MARKUP,
    attribution: SOURCE,
  });

  deepStrictEqual(await listIcons(yours), []);
  deepStrictEqual((await readIcon(yours, "arrow-up")).icon, null);
});

test("a project that holds no icons holds an empty library", async () => {
  const dir = await root();
  await mkdir(join(dir, "spin"), { recursive: true });

  deepStrictEqual(await listIcons(dir), []);
});

test("consumer roots cannot write or remove saved icons; owners and app-local roots can", async () => {
  const owner = await root();
  await mkdir(join(owner, "spin", "acme"), { recursive: true });
  await writeFile(
    join(owner, "spin", "acme", "tokens.json"),
    JSON.stringify({ color: { primary: { $value: "#123456" } } }),
  );
  const app = await root();
  const consumer = await root();
  await mkdir(join(consumer, "spin", "icons"), { recursive: true });
  const original = '{"markup":"<svg/>","attribution":{"collection":null,"author":null,"license":null}}\n';
  const consumerFile = join(consumer, "spin", "icons", "arrow-up.json");
  await writeFile(consumerFile, original, "utf8");
  await writeFile(
    join(consumer, "spin.ts"),
    `export default ${JSON.stringify({ themes: {}, dsRoot: join(owner, "spin") })};\n`,
  );

  const ownerWrite = await writeIcon(owner, "arrow-up", { markup: MARKUP, attribution: SOURCE });
  deepStrictEqual(ownerWrite.error, null);
  const ownerRemove = await removeIcon(owner, "arrow-up");
  deepStrictEqual(ownerRemove.error, null);

  const appWrite = await writeIcon(app, "arrow-up", { markup: MARKUP, attribution: SOURCE });
  deepStrictEqual(appWrite.error, null);
  const appRemove = await removeIcon(app, "arrow-up");
  deepStrictEqual(appRemove.error, null);

  const blockedWrite = await writeIcon(consumer, "arrow-up", { markup: MARKUP, attribution: SOURCE });
  assert(
    blockedWrite.error !== null && blockedWrite.error.includes("consumes the design system"),
    `write is refused with the owner remedy: ${blockedWrite.error}`,
  );
  assert(
    blockedWrite.error !== null && blockedWrite.error.includes("edit that owner"),
    `write names the owner: ${blockedWrite.error}`,
  );
  const blockedRemove = await removeIcon(consumer, "arrow-up");
  assert(
    blockedRemove.error !== null && blockedRemove.error.includes("consumes the design system"),
    `remove is refused with the owner remedy: ${blockedRemove.error}`,
  );
  const { readFile } = await import("node:fs/promises");
  deepStrictEqual(await readFile(consumerFile, "utf8"), original);
});
