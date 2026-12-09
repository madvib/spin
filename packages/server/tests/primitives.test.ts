import { afterEach, test } from "bun:test";
import assert, { deepStrictEqual } from "node:assert/strict";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import {
  copyProjectPrimitive,
  diffProjectPrimitive,
  initProject,
  listProjectPrimitives,
  listThemes,
  readPrimitivesRegistry,
  updateProjectPrimitive,
} from "@spinjs/server/project";

const roots: string[] = [];

afterEach(async () => {
  for (const dir of roots.splice(0)) {
    await rm(dir, { recursive: true, force: true });
  }
});

async function tempProject(): Promise<string> {
  const dir = await mkdtemp(join(import.meta.dir, ".tmp-prim-"));
  roots.push(dir);
  return dir;
}

const SHIPPED = {
  alert: 'export const alert = definePrimitive("alert", { base: { display: "block" } });\n',
  badge: 'export const badge = definePrimitive("badge", { base: { display: "inline-flex" } });\n',
  button: 'export const button = definePrimitive("button", { base: { display: "inline-flex" } });\n',
};

test("initProject writes spin/styles.css and listThemes ignores primitives.json", async () => {
  const dir = await tempProject();
  const res = await initProject({ root: dir, name: "acme", language: "minimal" });
  deepStrictEqual(res.error, null);

  const styles = await readFile(join(dir, "spin/styles.css"), "utf8");
  assert(styles.includes("spin/styles.css — your global styles"));

  await copyProjectPrimitive(dir, "button", SHIPPED.button, Object.keys(SHIPPED), "0.3.0");
  const themes = await listThemes(dir);
  deepStrictEqual(themes.map((t) => t.name), ["acme"]);
});

test("copy, diff, and update track registry hashes without overwriting local edits", async () => {
  const dir = await tempProject();
  await initProject({ root: dir, name: "acme", language: "minimal" });

  const copied = await copyProjectPrimitive(dir, "button", SHIPPED.button, Object.keys(SHIPPED), "0.3.0");
  deepStrictEqual(copied.file, "spin/primitives/button.primitive.ts");
  deepStrictEqual(await readFile(join(dir, copied.file), "utf8"), SHIPPED.button);

  const registry = await readPrimitivesRegistry(dir);
  assert(registry["button"]?.sourceHash.startsWith("sha256:"));
  deepStrictEqual(registry["button"]?.version, "0.3.0");

  // User customizes local file; upstream ships a newer version.
  const custom = 'export const button = definePrimitive("button", { base: { display: "flex", gap: 2 } });\n';
  await writeFile(join(dir, "spin/primitives/button.primitive.ts"), custom, "utf8");
  const newerUpstream = 'export const button = definePrimitive("button", { base: { display: "inline-flex", gap: 4 } });\n';

  const statuses = await listProjectPrimitives(dir, { ...SHIPPED, button: newerUpstream }, "0.4.0");
  const btn = statuses.find((s) => s.name === "button")!;
  deepStrictEqual(btn.origin, "copied");
  deepStrictEqual(btn.active, true);
  deepStrictEqual(btn.modified, true);
  deepStrictEqual(btn.updateAvailable, true);
  deepStrictEqual(await readFile(join(dir, "spin/primitives/button.primitive.ts"), "utf8"), custom);

  const diff = await diffProjectPrimitive(dir, "button", newerUpstream);
  deepStrictEqual(diff.modified, true);
  deepStrictEqual(diff.updateAvailable, true);
  assert(diff.diff.includes("gap: 2"));
  assert(diff.diff.includes("gap: 4"));

  await updateProjectPrimitive(dir, "button", newerUpstream, "0.4.0");
  deepStrictEqual(await readFile(join(dir, "spin/primitives/button.primitive.ts"), "utf8"), newerUpstream);
  const updatedStatuses = await listProjectPrimitives(dir, { ...SHIPPED, button: newerUpstream }, "0.4.0");
  const updatedBtn = updatedStatuses.find((s) => s.name === "button")!;
  deepStrictEqual(updatedBtn.updateAvailable, false);
  deepStrictEqual(updatedBtn.modified, false);
});
