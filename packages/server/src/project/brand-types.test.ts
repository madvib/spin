import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "bun:test";
import { writeBrandTypes } from "./brand-types.ts";

test("brand types land in the themes directory", async () => {
  const root = await mkdtemp(join(tmpdir(), "spin-brand-types-"));
  try {
    const path = await writeBrandTypes(join(root, "spin"), 'declare module "spin/tokens" {}\n');
    assert.equal(path, join(root, "spin", "tokens.d.ts"));
    assert.equal(await readFile(path, "utf8"), 'declare module "spin/tokens" {}\n');
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
