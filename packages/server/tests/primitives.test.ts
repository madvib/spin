import { afterEach, test } from "bun:test";
import assert, { deepStrictEqual } from "node:assert/strict";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import {
  copyProjectPrimitive,
  diffProjectPrimitive,
  expandPrimitivesEntry,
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
  alert: "alert {\n  @apply block;\n}\n",
  badge: "badge {\n  @apply inline-flex;\n}\n",
  button: "button {\n  @apply inline-flex;\n}\n",
};

test("initProject writes spin/styles.css and listThemes ignores primitives.json", async () => {
  const dir = await tempProject();
  const res = await initProject({ root: dir, name: "acme", language: "minimal" });
  deepStrictEqual(res.error, null);

  const styles = await readFile(join(dir, "spin/styles.css"), "utf8");
  assert(styles.includes('@import "@spinjs/dev/primitives.css";'));

  await copyProjectPrimitive(dir, "button", SHIPPED.button, Object.keys(SHIPPED), "0.3.0");
  const themes = await listThemes(dir);
  deepStrictEqual(themes.map((t) => t.name), ["acme"]);
});

test("expand, copy, diff, and update track registry hashes without overwriting local edits", async () => {
  const dir = await tempProject();
  await initProject({ root: dir, name: "acme", language: "minimal" });

  const expanded = await expandPrimitivesEntry(dir, Object.keys(SHIPPED));
  deepStrictEqual(expanded.expanded, true);
  const afterExpand = await readFile(join(dir, "spin/styles.css"), "utf8");
  assert(afterExpand.includes('@import "@spinjs/dev/primitives/button.css";'));
  assert(afterExpand.includes('@import "@spinjs/dev/primitives/alert.css";'));

  const copied = await copyProjectPrimitive(dir, "button", SHIPPED.button, Object.keys(SHIPPED), "0.3.0");
  deepStrictEqual(copied.file, "spin/primitives/button.css");

  const afterCopy = await readFile(join(dir, "spin/styles.css"), "utf8");
  assert(afterCopy.includes('@import "./primitives/button.css";'));

  const registry = await readPrimitivesRegistry(dir);
  assert(registry["button"]?.sourceHash.startsWith("sha256:"));
  deepStrictEqual(registry["button"]?.version, "0.3.0");

  // User customizes local file; upstream ships a newer version.
  const customCss = "button {\n  @apply inline-flex bg-primary;\n}\n";
  await writeFile(join(dir, "spin/primitives/button.css"), customCss, "utf8");
  const newerUpstream = "button {\n  @apply inline-flex gap-2;\n}\n";

  const statuses = await listProjectPrimitives(dir, { ...SHIPPED, button: newerUpstream }, "0.4.0");
  const btn = statuses.find((s) => s.name === "button")!;
  deepStrictEqual(btn.origin, "copied");
  deepStrictEqual(btn.active, true);
  deepStrictEqual(btn.modified, true);
  deepStrictEqual(btn.updateAvailable, true);
  deepStrictEqual(await readFile(join(dir, "spin/primitives/button.css"), "utf8"), customCss);

  const diff = await diffProjectPrimitive(dir, "button", newerUpstream);
  deepStrictEqual(diff.modified, true);
  deepStrictEqual(diff.updateAvailable, true);
  assert(diff.diff.includes("bg-primary"));
  assert(diff.diff.includes("gap-2"));

  await updateProjectPrimitive(dir, "button", newerUpstream, "0.4.0");
  deepStrictEqual(await readFile(join(dir, "spin/primitives/button.css"), "utf8"), newerUpstream);
  const updatedStatuses = await listProjectPrimitives(dir, { ...SHIPPED, button: newerUpstream }, "0.4.0");
  const updatedBtn = updatedStatuses.find((s) => s.name === "button")!;
  deepStrictEqual(updatedBtn.updateAvailable, false);
  deepStrictEqual(updatedBtn.modified, false);
});
